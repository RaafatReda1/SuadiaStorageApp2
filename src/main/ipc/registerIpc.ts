import fs from 'node:fs';
import path from 'node:path';
import { app, dialog, ipcMain, shell } from 'electron';
import { desc, eq } from 'drizzle-orm';
import {
  enterBackupMode,
  exitBackupMode,
  getActiveDbPath,
  getBackupModeState,
  getLiveDb,
  getReadDb,
  getWriteDb,
} from '../db/connection';
import {
  appSettings,
  auditLogs,
  boardPieces,
  boards,
  categories,
  clients,
  colors,
  staff,
  stockIn,
  stockOut,
  suppliers,
} from '../db/schema';
import {
  createStaff,
  getCurrentUser,
  listStaff,
  login,
  logout,
  requireAuth,
  requireRole,
  updateStaff,
} from '../services/authService';
import {
  createBoard,
  createCategory,
  createClient,
  createColor,
  createSupplier,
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
} from '../services/inventoryService';
import { getDashboardSummary } from '../services/dashboardService';
import {
  buildReportData,
  exportExcelReport,
  exportPdfReport,
} from '../services/exportService';
import {
  createFilteredBackup,
  listBackupsInDir,
  resolveDefaultBackupsDir,
} from '../services/backupService';
import { importExcelWorkbook } from '../services/excelImportService';
import type { AuditLogRow, DevStats } from '../../shared/types/api';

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
  const swatchesDir = path.join(app.getPath('userData'), 'swatches');
  const defaultBackupsDir = resolveDefaultBackupsDir(
    getAppBaseDir(),
    app.getPath('userData'),
  );

  // Auth
  ipcMain.handle('sdn:auth:login', (_e, payload) => login(payload));
  ipcMain.handle('sdn:auth:logout', () => logout());
  ipcMain.handle('sdn:auth:getCurrentUser', () => getCurrentUser());
  ipcMain.handle('sdn:auth:listStaff', () => listStaff());
  ipcMain.handle('sdn:auth:createStaff', (_e, payload) => createStaff(payload));
  ipcMain.handle('sdn:auth:updateStaff', (_e, payload) => updateStaff(payload));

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
  ipcMain.handle('sdn:inventory:pickSwatchImage', async () => {
    requireRole(['developer', 'admin', 'data_entry']);
    const res = await dialog.showOpenDialog({
      title: 'اختر صورة الخامة أو اللون',
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
    });
    return res.canceled ? null : res.filePaths[0] ?? null;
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
  ipcMain.handle('sdn:movements:listStockIn', () => {
    requireRole(['developer', 'admin', 'viewer', 'data_entry']);
    return listStockIn();
  });
  ipcMain.handle('sdn:movements:recordStockIn', (_e, payload) => {
    const user = requireRole(['developer', 'admin', 'data_entry']);
    return recordStockIn(payload, user.id, swatchesDir);
  });
  ipcMain.handle('sdn:movements:listStockOut', () => {
    requireRole(['developer', 'admin', 'viewer', 'data_entry']);
    return listStockOut();
  });
  ipcMain.handle('sdn:movements:recordStockOut', (_e, payload) => {
    const user = requireRole(['developer', 'admin', 'data_entry']);
    return recordStockOut(payload, user.id);
  });

  // Reports & Exports (blocked for data_entry)
  ipcMain.handle('sdn:reports:preview', (_e, filter) => {
    requireRole(['developer', 'admin', 'viewer']);
    return buildReportData(filter);
  });
  ipcMain.handle('sdn:reports:exportExcel', (_e, filter) => {
    requireRole(['developer', 'admin', 'viewer']);
    return exportExcelReport(filter);
  });
  ipcMain.handle('sdn:reports:exportPdf', (_e, filter) => {
    requireRole(['developer', 'admin', 'viewer']);
    return exportPdfReport(filter);
  });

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

  // Developer tools
  ipcMain.handle('sdn:dev:getStats', (): DevStats => {
    requireRole(['developer']);
    const db = getReadDb();
    return {
      activeDbPath: getActiveDbPath(),
      defaultBackupsDir,
      isBackupMode: getBackupModeState().isActive,
      tableCounts: {
        boards: db.select().from(boards).all().length,
        board_pieces: db.select().from(boardPieces).all().length,
        stock_in: db.select().from(stockIn).all().length,
        stock_out: db.select().from(stockOut).all().length,
        categories: db.select().from(categories).all().length,
        colors: db.select().from(colors).all().length,
        suppliers: db.select().from(suppliers).all().length,
        clients: db.select().from(clients).all().length,
        staff: getLiveDb().select().from(staff).all().length,
        audit_logs: getLiveDb().select().from(auditLogs).all().length,
      },
    };
  });

  ipcMain.handle('sdn:dev:listAuditLogs', (): AuditLogRow[] => {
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
        createdAt: l.createdAt,
      }));
  });

  ipcMain.handle(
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
    return row?.value === 'dark' ? 'dark' : 'light';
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
    void getWriteDb;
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

  ipcMain.handle('sdn:system:openPath', async (_e, filePath: string) => {
    requireAuth();
    if (filePath) await shell.openPath(filePath);
  });

  ipcMain.handle('sdn:system:showInFolder', (_e, filePath: string) => {
    requireAuth();
    if (filePath) shell.showItemInFolder(filePath);
  });
}
