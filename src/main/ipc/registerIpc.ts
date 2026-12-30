import fs from 'node:fs';
import path from 'node:path';
import { app, BrowserWindow, dialog, ipcMain, nativeImage, shell } from 'electron';
import { desc, eq } from 'drizzle-orm';
import {
  enterBackupMode,
  exitBackupMode,
  getActiveDbPath,
  getBackupModeState,
  getLiveDb,
  getWriteDb,
} from '../db/connection';
import {
  appSettings,
  auditLogs,
  staff,
} from '../db/schema';
import { createStaff, getCurrentUser, listStaff, login, logout, requireAuth, requireRole, updateMyAvatar, updateStaff } from '../services/authService';
import { checkForUpdates, downloadAndInstallUpdate } from '../services/appUpdateService';
import { resolveSwatchesDir, saveProcessedSwatchDataUrl } from '../services/swatchStorageService';
import {
  createBoard,
  createCategory,
  createClient,
  createColor,
  createSupplier,
  deleteStockIn,
  deleteStockInGroup,
  deleteStockOut,
  getBoardHistory,
  listBoards,
  listCategories,
  listClients,
  listColors,
  listStockIn,
  listStockOut,
  listSuppliers,
  markPieceScrap,
  queryInventory,
  recordStockIn,
  recordStockOut,
  updateBoard,
  updateStockIn,
  updateStockInGroup,
  updateStockOut,
} from '../services/inventoryService';
import { getDashboardSummary } from '../services/dashboardService';
import {
  buildReportData,
  exportExcelReport,
  exportPdfReport,
} from '../services/exportService';
import {
  getClientAnalytics,
  getSupplierAnalytics,
} from '../services/partnerAnalyticsService';
import {
  createFilteredBackup,
  deleteBackupFolder,
  listBackupsInDir,
  resolveDefaultBackupsDir,
} from '../services/backupService';
import {
  importBusinessDataFromDb,
  inspectBusinessDb,
} from '../services/businessImportService';
import {
  executeSmartExcelImport,
  inspectAnyExcelWorkbook,
} from '../services/smartExcelService';
import { importExcelWorkbook } from '../services/excelImportService';
import {
  clearAllBusinessData,
  clearResolvedErrors,
  exportDiagnosticsBundle,
  getErrorCounts,
  getSystemRuntimeInfo,
  getTableCounts,
  listAppErrors,
  quickRepairApp,
  recordAppError,
  resolveAppError,
  runDbMaintenance,
  simulateTestError,
} from '../services/devDiagnosticsService';
import { getBootStatusSnapshot } from '../services/bootStatus';
import {
  clearPendingImport,
  getAppPreferences,
  getPendingImport,
  resolveConfiguredBackupsDir,
  saveAppPreferences,
} from '../services/appPreferencesService';
import type { AppPreferences } from '../../shared/types/installer';
import type {
  AppErrorSeverity,
  AuditLogRow,
  DbMaintenanceAction,
  DevStats,
  ReportClientErrorPayload,
} from '../../shared/types/api';
import type {
  CreateStockInPayload,
  CreateStockOutPayload,
  UpdateStockInGroupPayload,
  UpdateStockInPayload,
  UpdateStockOutPayload,
} from '../../shared/types/movements';
import type {
  BusinessImportMode,
  SmartSheetImportConfig,
} from '../../shared/types/backup';
import type { CustomPatternDef } from '../../shared/types/inventory';
import type { ReportFilter } from '../../shared/types/reports';

const EXPECTED_ERROR_PATTERN =
  /(غير مصرح|غير موجود|غير كاف|مطلوب|تم إلغاء|قراءة فقط|كلمة المرور|اسم المستخدم|مستخدم بالفعل|بيانات الدخول|حسابك)/;

function handleSafe<TArgs extends unknown[], TResult>(
  channel: string,
  handler: (event: Electron.IpcMainInvokeEvent, ...args: TArgs) => TResult | Promise<TResult>,
): void {
  ipcMain.handle(channel, async (event, ...args) => {
    try {
      return await handler(event, ...(args as TArgs));
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      const isExpected = EXPECTED_ERROR_PATTERN.test(e.message);
      recordAppError({
        severity: isExpected ? 'warning' : 'error',
        source: 'ipc',
        code: channel,
        message: e.message,
        stack: e.stack,
        context: { channel, errorName: e.name },
      });
      throw err;
    }
  });
}

function getAppBaseDir(): string {
  if (app.isPackaged) {
    return path.dirname(app.getPath('exe'));
  }
  return process.cwd();
}

function getBundledExcelPath(): string | null {
  const candidates = [
    path.join(process.resourcesPath ?? '', 'MainAppFormula..xlsx'),
    path.join(process.cwd(), 'MainAppFormula..xlsx'),
  ];
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return null;
}

export function registerIpcHandlers(): void {
  const swatchesDir = resolveSwatchesDir();
  const defaultBackupsDir = resolveConfiguredBackupsDir(
    resolveDefaultBackupsDir(getAppBaseDir(), app.getPath('userData')),
  );

  // Auth
  ipcMain.handle('sdn:auth:login', (_e, payload) => login(payload));
  ipcMain.handle('sdn:auth:logout', () => logout());
  ipcMain.handle('sdn:auth:getCurrentUser', () => getCurrentUser());
  ipcMain.handle('sdn:auth:listStaff', () => listStaff());
  ipcMain.handle('sdn:auth:createStaff', (_e, payload) => createStaff(payload));
  ipcMain.handle('sdn:auth:updateStaff', (_e, payload) => updateStaff(payload));
  handleSafe('sdn:auth:pickAvatarImage', async () => {
    requireAuth();
    const res = await dialog.showOpenDialog({
      title: 'اختر صورة الملف الشخصي',
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
    });
    const filePath = res.canceled ? null : res.filePaths[0] ?? null;
    if (!filePath) return null;
    let img = nativeImage.createFromPath(filePath);
    if (img.isEmpty()) throw new Error('تعذر قراءة الصورة المختارة');
    const { width, height } = img.getSize();
    const side = Math.min(width, height);
    if (side > 0 && width !== height) {
      img = img.crop({
        x: Math.floor((width - side) / 2),
        y: Math.floor((height - side) / 2),
        width: side,
        height: side,
      });
    }
    if (side > 256) {
      img = img.resize({ width: 256, height: 256, quality: 'best' });
    }
    return `data:image/jpeg;base64,${img.toJPEG(86).toString('base64')}`;
  });
  handleSafe('sdn:auth:updateMyAvatar', (_e, avatarData: string | null) =>
    updateMyAvatar(avatarData),
  );

  // Dashboard (blocked for data_entry)
  ipcMain.handle('sdn:dashboard:getSummary', () => {
    requireRole(['developer', 'admin', 'viewer']);
    return getDashboardSummary();
  });

  // Inventory reads
  ipcMain.handle('sdn:inventory:listBoards', () => {
    requireAuth();
    return listBoards();
  });
  ipcMain.handle('sdn:inventory:query', (_e, filter) => {
    requireRole(['developer', 'admin', 'viewer', 'data_entry']);
    return queryInventory(filter);
  });
  ipcMain.handle('sdn:inventory:getBoardHistory', (_e, boardId: number) => {
    requireRole(['developer', 'admin', 'viewer']);
    return getBoardHistory(boardId);
  });
  ipcMain.handle('sdn:inventory:listCategories', () => {
    requireAuth();
    return listCategories();
  });
  ipcMain.handle('sdn:inventory:listColors', () => {
    requireAuth();
    return listColors();
  });
  ipcMain.handle('sdn:inventory:listSuppliers', () => {
    requireAuth();
    return listSuppliers();
  });
  ipcMain.handle('sdn:inventory:listClients', () => {
    requireAuth();
    return listClients();
  });

  // Inventory writes
  ipcMain.handle('sdn:inventory:createBoard', (_e, payload) => {
    const user = requireRole(['developer', 'admin', 'data_entry']);
    return createBoard(payload, user.id);
  });
  ipcMain.handle('sdn:inventory:updateBoard', (_e, id: number, payload) => {
    const user = requireRole(['developer', 'admin']);
    return updateBoard(id, payload, user.id);
  });
  ipcMain.handle(
    'sdn:inventory:createCategory',
    (_e, name: string, materialType) => {
      requireRole(['developer', 'admin', 'data_entry']);
      return createCategory(name, materialType);
    },
  );
  ipcMain.handle('sdn:inventory:createColor', (_e, payload) => {
    requireRole(['developer', 'admin', 'data_entry']);
    return createColor(payload, swatchesDir);
  });
  ipcMain.handle('sdn:inventory:listCustomPatterns', (): CustomPatternDef[] => {
    requireAuth();
    const row = getLiveDb()
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, 'custom_patterns'))
      .get();
    if (!row?.value) return [];
    try {
      const parsed = JSON.parse(row.value) as CustomPatternDef[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  ipcMain.handle(
    'sdn:inventory:saveCustomPattern',
    (_e, pattern: Omit<CustomPatternDef, 'id'> & { id?: string }): CustomPatternDef[] => {
      requireRole(['developer', 'admin', 'data_entry']);
      const nameAr = String(pattern?.nameAr ?? '').trim();
      if (!nameAr) throw new Error('اسم النمط مطلوب');
      const db = getLiveDb();
      const row = db
        .select()
        .from(appSettings)
        .where(eq(appSettings.key, 'custom_patterns'))
        .get();
      let current: CustomPatternDef[] = [];
      if (row?.value) {
        try {
          const parsed = JSON.parse(row.value) as CustomPatternDef[];
          if (Array.isArray(parsed)) current = parsed;
        } catch {
          current = [];
        }
      }
      const nextDef: CustomPatternDef = {
        id: pattern.id || `custom_${Date.now()}`,
        nameAr,
        baseStyle: pattern.baseStyle,
        angleDeg: Math.max(0, Math.min(180, Number(pattern.angleDeg) || 0)),
        density: (pattern.density === 1 || pattern.density === 3 ? pattern.density : 2),
        intensity: Math.max(20, Math.min(100, Number(pattern.intensity) || 65)),
      };
      const idx = current.findIndex((p) => p.id === nextDef.id);
      if (idx >= 0) current[idx] = nextDef;
      else current.push(nextDef);
      db.insert(appSettings)
        .values({ key: 'custom_patterns', value: JSON.stringify(current) })
        .onConflictDoUpdate({
          target: appSettings.key,
          set: { value: JSON.stringify(current) },
        })
        .run();
      return current;
    },
  );
  ipcMain.handle('sdn:inventory:pickSwatchImage', async () => {
    requireRole(['developer', 'admin', 'data_entry']);
    const res = await dialog.showOpenDialog({
      title: 'اختر صورة الخامة أو اللون',
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
    });
    return res.canceled ? null : res.filePaths[0] ?? null;
  });
  handleSafe('sdn:inventory:saveProcessedSwatch', (_e, dataUrl: string) => {
    requireRole(['developer', 'admin', 'data_entry']);
    return saveProcessedSwatchDataUrl(dataUrl);
  });
  ipcMain.handle('sdn:inventory:createSupplier', (_e, data) => {
    requireRole(['developer', 'admin', 'data_entry']);
    return createSupplier(data);
  });
  ipcMain.handle('sdn:inventory:createClient', (_e, data) => {
    requireRole(['developer', 'admin', 'data_entry']);
    return createClient(data);
  });
  ipcMain.handle('sdn:inventory:markPieceScrap', (_e, pieceId: number) => {
    const user = requireRole(['developer', 'admin', 'data_entry']);
    return markPieceScrap(pieceId, user.id);
  });

  // Movements
  handleSafe('sdn:movements:listStockIn', () => {
    requireRole(['developer', 'admin', 'viewer', 'data_entry']);
    return listStockIn();
  });
  handleSafe('sdn:movements:recordStockIn', (_e, payload: CreateStockInPayload) => {
    const user = requireRole(['developer', 'admin', 'data_entry']);
    return recordStockIn(payload, user.id, swatchesDir);
  });
  handleSafe('sdn:movements:updateStockIn', (_e, payload: UpdateStockInPayload) => {
    const user = requireRole(['developer', 'admin']);
    return updateStockIn(payload, user.id);
  });
  handleSafe('sdn:movements:updateStockInGroup', (_e, payload: UpdateStockInGroupPayload) => {
    const user = requireRole(['developer', 'admin']);
    return updateStockInGroup(payload, user.id);
  });
  handleSafe('sdn:movements:deleteStockIn', (_e, id: number) => {
    const user = requireRole(['developer', 'admin']);
    return deleteStockIn(Number(id), user.id);
  });
  handleSafe('sdn:movements:deleteStockInGroup', (_e, ids: number[]) => {
    const user = requireRole(['developer', 'admin']);
    return deleteStockInGroup(ids.map(Number), user.id);
  });
  handleSafe('sdn:movements:listStockOut', () => {
    requireRole(['developer', 'admin', 'viewer', 'data_entry']);
    return listStockOut();
  });
  handleSafe('sdn:movements:recordStockOut', (_e, payload: CreateStockOutPayload) => {
    const user = requireRole(['developer', 'admin', 'data_entry']);
    return recordStockOut(payload, user.id);
  });
  handleSafe('sdn:movements:updateStockOut', (_e, payload: UpdateStockOutPayload) => {
    const user = requireRole(['developer', 'admin']);
    return updateStockOut(payload, user.id);
  });
  handleSafe('sdn:movements:deleteStockOut', (_e, id: number) => {
    const user = requireRole(['developer', 'admin']);
    return deleteStockOut(Number(id), user.id);
  });

  // Reports & Exports (blocked for data_entry)
  handleSafe('sdn:reports:preview', (_e, filter: ReportFilter) => {
    requireRole(['developer', 'admin', 'viewer']);
    return buildReportData(filter);
  });
  handleSafe('sdn:reports:exportExcel', (_e, filter: ReportFilter) => {
    requireRole(['developer', 'admin', 'viewer']);
    return exportExcelReport(filter);
  });
  handleSafe('sdn:reports:exportPdf', (_e, filter: ReportFilter) => {
    requireRole(['developer', 'admin', 'viewer']);
    return exportPdfReport(filter);
  });

  // Partner Analytics (Clients & Suppliers)
  handleSafe(
    'sdn:partners:getClientAnalytics',
    (_e, filter?: { fromDate?: string; toDate?: string }) => {
      requireRole(['developer', 'admin', 'viewer']);
      return getClientAnalytics(filter);
    },
  );
  handleSafe(
    'sdn:partners:getSupplierAnalytics',
    (_e, filter?: { fromDate?: string; toDate?: string }) => {
      requireRole(['developer', 'admin', 'viewer']);
      return getSupplierAnalytics(filter);
    },
  );

  // Backups
  ipcMain.handle('sdn:backups:getDefaultPath', () => {
    requireRole(['developer', 'admin', 'viewer']);
    return defaultBackupsDir;
  });
  ipcMain.handle('sdn:backups:listDefault', () => {
    requireRole(['developer', 'admin', 'viewer']);
    return listBackupsInDir(defaultBackupsDir);
  });
  ipcMain.handle('sdn:backups:pickFolder', async () => {
    requireRole(['developer', 'admin', 'viewer']);
    const res = await dialog.showOpenDialog({
      title: 'اختر مجلد النسخ الاحتياطي',
      properties: ['openDirectory', 'createDirectory'],
    });
    return res.canceled ? null : res.filePaths[0] ?? null;
  });
  ipcMain.handle('sdn:backups:create', (_e, payload) => {
    const user = requireRole(['developer', 'admin']);
    return createFilteredBackup(payload, defaultBackupsDir, {
      id: user.id,
      fullName: user.fullName,
    });
  });
  ipcMain.handle('sdn:backups:openPreview', (_e, folderPath: string) => {
    requireRole(['developer', 'admin', 'viewer']);
    return enterBackupMode(folderPath);
  });
  ipcMain.handle('sdn:backups:closePreview', () => {
    requireAuth();
    return exitBackupMode();
  });
  ipcMain.handle('sdn:backups:getState', () => getBackupModeState());
  handleSafe('sdn:backups:delete', (_e, folderPath: string) => {
    const user = requireRole(['developer', 'admin']);
    return deleteBackupFolder(folderPath, user.id);
  });
  handleSafe('sdn:backups:pickBusinessDbSource', async (_e, kind: 'folder' | 'file') => {
    requireRole(['developer', 'admin']);
    const res = kind === 'folder'
      ? await dialog.showOpenDialog({ title: 'اختر مجلد النسخة الاحتياطية', properties: ['openDirectory'] })
      : await dialog.showOpenDialog({
          title: 'اختر ملف قاعدة البيانات (.db / .sqlite)',
          properties: ['openFile'],
          filters: [{ name: 'SQLite Database', extensions: ['db', 'sqlite', 'sqlite3'] }],
        });
    if (res.canceled || !res.filePaths[0]) return null;
    return inspectBusinessDb(res.filePaths[0]);
  });
  handleSafe(
    'sdn:backups:executeBusinessDbImport',
    (_e, payload: { sourcePath: string; mode: BusinessImportMode }) => {
      const user = requireRole(['developer', 'admin']);
      return importBusinessDataFromDb(payload.sourcePath, payload.mode, defaultBackupsDir, {
        id: user.id,
        fullName: user.fullName,
      });
    },
  );
  handleSafe('sdn:backups:pickSmartExcelFile', async () => {
    requireRole(['developer', 'admin']);
    const res = await dialog.showOpenDialog({
      title: 'اختر أي ملف Excel لاستيراد البيانات بذكاء',
      properties: ['openFile'],
      filters: [{ name: 'Excel Workbook', extensions: ['xlsx'] }],
    });
    if (res.canceled || !res.filePaths[0]) return null;
    return inspectAnyExcelWorkbook(res.filePaths[0]);
  });
  handleSafe(
    'sdn:backups:executeSmartExcelImport',
    (
      _e,
      payload: {
        sourcePath: string;
        mode: BusinessImportMode;
        sheets: SmartSheetImportConfig[];
      },
    ) => {
      const user = requireRole(['developer', 'admin']);
      return executeSmartExcelImport(payload, defaultBackupsDir, {
        id: user.id,
        fullName: user.fullName,
      });
    },
  );

  // Developer tools
  handleSafe('sdn:dev:getStats', (): DevStats => {
    requireRole(['developer']);
    return {
      activeDbPath: getActiveDbPath(),
      defaultBackupsDir,
      isBackupMode: getBackupModeState().isActive,
      tableCounts: getTableCounts(),
      runtime: getSystemRuntimeInfo(app.getVersion()),
      errorCounts: getErrorCounts(),
    };
  });

  handleSafe('sdn:dev:listAuditLogs', (): AuditLogRow[] => {
    requireRole(['developer']);
    const db = getLiveDb();
    const staffMap = new Map(
      db.select().from(staff).all().map((u) => [u.id, u.fullName]),
    );
    return db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.id))
      .limit(200)
      .all()
      .map((l) => ({
        id: l.id,
        staffId: l.staffId,
        staffName: l.staffId ? staffMap.get(l.staffId) ?? 'غير معروف' : 'النظام',
        action: l.action,
        entityType: l.entityType,
        entityId: l.entityId,
        summaryAr: l.summaryAr,
        payloadJson: l.payloadJson,
        createdAt: l.createdAt,
      }));
  });

  handleSafe('sdn:dev:listErrors', () => {
    requireRole(['developer']);
    return listAppErrors();
  });

  ipcMain.handle(
    'sdn:dev:reportClientError',
    (_e, payload: ReportClientErrorPayload) => {
      if (!payload || typeof payload.message !== 'string') return;
      recordAppError({
        severity: payload.severity,
        source: payload.source,
        code: String(payload.code ?? 'CLIENT_ERROR'),
        message: payload.message,
        stack: typeof payload.stack === 'string' ? payload.stack : undefined,
        context: payload.context,
      });
    },
  );

  handleSafe('sdn:dev:resolveError', (_e, id: number) => {
    requireRole(['developer']);
    resolveAppError(Number(id));
  });

  handleSafe('sdn:dev:clearResolvedErrors', () => {
    requireRole(['developer']);
    return clearResolvedErrors();
  });

  handleSafe('sdn:dev:runMaintenance', (_e, action: DbMaintenanceAction) => {
    const user = requireRole(['developer']);
    return runDbMaintenance(action, user.id);
  });

  handleSafe('sdn:dev:exportDiagnostics', () => {
    const user = requireRole(['developer']);
    return exportDiagnosticsBundle({
      appVersion: app.getVersion(),
      defaultBackupsDir,
      diagnosticsDir: path.join(getAppBaseDir(), 'diagnostics'),
      staffId: user.id,
    });
  });

  handleSafe('sdn:dev:simulateTestError', (_e, severity: AppErrorSeverity) => {
    requireRole(['developer']);
    return simulateTestError(severity);
  });

  handleSafe(
    'sdn:dev:importExcelFile',
    async (
      _e,
      options?: { useBundledTestFile?: boolean; replaceExisting?: boolean },
    ) => {
      const user = requireRole(['developer', 'admin']);
      let targetPath: string | null = null;
      if (options?.useBundledTestFile) {
        targetPath = getBundledExcelPath();
        if (!targetPath) {
          throw new Error('لم يتم العثور على ملف MainAppFormula..xlsx المرفق');
        }
      } else {
        const res = await dialog.showOpenDialog({
          title: 'اختر ملف Excel للاستيراد',
          properties: ['openFile'],
          filters: [{ name: 'Excel Workbook', extensions: ['xlsx'] }],
        });
        if (res.canceled || !res.filePaths[0]) {
          throw new Error('تم إلغاء اختيار الملف');
        }
        targetPath = res.filePaths[0];
      }
      return importExcelWorkbook(targetPath, {
        replaceExisting: options?.replaceExisting ?? false,
        staffId: user.id,
      });
    },
  );

  // Settings (Theme)
  ipcMain.handle('sdn:settings:getTheme', () => {
    const row = getLiveDb()
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, 'theme'))
      .get();
    if (row?.value === 'dark' || row?.value === 'light') return row.value;
    return getAppPreferences(defaultBackupsDir).defaultTheme;
  });

  ipcMain.handle('sdn:settings:setTheme', (_e, theme: 'light' | 'dark') => {
    const val = theme === 'dark' ? 'dark' : 'light';
    getLiveDb()
      .insert(appSettings)
      .values({ key: 'theme', value: val })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { value: val },
      })
      .run();
    saveAppPreferences({ defaultTheme: val }, defaultBackupsDir);
    void getWriteDb;
  });

  handleSafe('sdn:preferences:get', () => {
    requireAuth();
    return getAppPreferences(defaultBackupsDir);
  });

  handleSafe('sdn:preferences:save', (_e, patch: Partial<AppPreferences>) => {
    requireRole(['developer', 'admin']);
    return saveAppPreferences(patch, defaultBackupsDir);
  });

  handleSafe('sdn:preferences:pickBackupDir', async () => {
    requireRole(['developer', 'admin']);
    const res = await dialog.showOpenDialog({
      defaultPath: getAppPreferences(defaultBackupsDir).backupDir || defaultBackupsDir,
      properties: ['openDirectory', 'createDirectory'],
    });
    return res.canceled ? null : (res.filePaths[0] ?? null);
  });

  handleSafe('sdn:preferences:getPendingImport', () => {
    requireAuth();
    return getPendingImport();
  });

  handleSafe('sdn:preferences:inspectPendingImport', async () => {
    const pending = getPendingImport();
    if (!pending) return null;
    if (pending.kind === 'excel') {
      return { kind: 'excel' as const, excel: await inspectAnyExcelWorkbook(pending.stagedPath), pending };
    }
    return {
      kind: 'db' as const,
      db: inspectBusinessDb(pending.stagedPath),
      pending,
    };
  });

  handleSafe('sdn:preferences:dismissPendingImport', () => {
    requireAuth();
    clearPendingImport();
  });

  ipcMain.handle('sdn:settings:getOnboardingSeen', () => {
    const row = getLiveDb()
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, 'onboarding_seen'))
      .get();
    return row?.value === '1';
  });

  ipcMain.handle('sdn:settings:setOnboardingSeen', (_e, seen: boolean) => {
    getLiveDb()
      .insert(appSettings)
      .values({ key: 'onboarding_seen', value: seen ? '1' : '0' })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { value: seen ? '1' : '0' },
      })
      .run();
  });

  handleSafe('sdn:dev:clearBusinessData', () => {
    const user = requireRole(['developer']);
    return clearAllBusinessData(defaultBackupsDir, {
      id: user.id,
      fullName: user.fullName,
    });
  });

  ipcMain.handle('sdn:system:openPath', async (_e, filePath: string) => {
    requireAuth();
    if (filePath) await shell.openPath(filePath);
  });

  ipcMain.handle('sdn:system:openExternal', async (_e, url: string) => {
    requireAuth();
    if (url && /^(https?:|mailto:|tel:)/i.test(url)) await shell.openExternal(url);
  });

  ipcMain.handle('sdn:system:showInFolder', (_e, filePath: string) => {
    requireAuth();
    if (filePath) shell.showItemInFolder(filePath);
  });

  handleSafe('sdn:system:quickRepair', () => {
    const user = getCurrentUser();
    return quickRepairApp(user?.id ?? null);
  });

  handleSafe('sdn:system:getSupportLogsSummary', () => {
    requireAuth();
    const counts = getErrorCounts();
    const rt = getSystemRuntimeInfo(app.getVersion());
    const recentLines = listAppErrors()
      .slice(0, 6)
      .map((e) => `[${e.lastSeenAt}] (${e.source}/${e.code}) ${e.message.slice(0, 140)}`);
    return {
      appVersion: rt.appVersion,
      platform: `${rt.platform} ${rt.arch}`,
      openErrors: counts.openErrors,
      openCrashes: counts.openCrashes,
      recentLines,
    };
  });

  handleSafe('sdn:system:exportSupportDiagnostics', () => {
    const user = requireAuth();
    return exportDiagnosticsBundle({
      appVersion: app.getVersion(),
      defaultBackupsDir,
      diagnosticsDir: path.join(getAppBaseDir(), 'diagnostics'),
      staffId: user.id,
    });
  });

  ipcMain.handle('sdn:system:getBootStatus', () => getBootStatusSnapshot());

  handleSafe('sdn:updater:checkNow', () => {
    requireAuth();
    return checkForUpdates(5500);
  });

  handleSafe('sdn:updater:startInstall', (e) => {
    const user = requireRole(['developer', 'admin']);
    const win = BrowserWindow.fromWebContents(e.sender);
    return downloadAndInstallUpdate(win, defaultBackupsDir, {
      id: user.id,
      fullName: user.fullName,
    });
  });
}
