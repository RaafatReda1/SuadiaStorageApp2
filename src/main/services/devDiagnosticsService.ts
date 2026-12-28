import fs from 'node:fs';
import path from 'node:path';
import { and, desc, eq } from 'drizzle-orm';
import {
  exitBackupMode,
  getActiveDbPath,
  getBackupModeState,
  getLiveDb,
  getLiveSqlite,
  getReadDb,
  getReadSqlite,
} from '../db/connection';
import { runMigrations } from '../db/migrations';
import { clearBusinessTablesOnly, createSafetyBackup } from './businessImportService';
import { writeAuditLog } from '../db/helpers';
import {
  appErrors,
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
import type {
  AppErrorRow,
  AppErrorSeverity,
  AppErrorSource,
  DbMaintenanceAction,
  DbMaintenanceResult,
  ReportClientErrorPayload,
  SystemRuntimeInfo,
} from '../../shared/types/api';

const VALID_SEVERITIES = new Set<AppErrorSeverity>(['crash', 'error', 'warning']);
const VALID_SOURCES = new Set<AppErrorSource>([
  'main',
  'renderer',
  'ipc',
  'react',
  'database',
]);

function safeStatSize(filePath: string): number {
  try {
    return filePath && fs.existsSync(filePath) ? fs.statSync(filePath).size : 0;
  } catch {
    return 0;
  }
}

function roundMb(bytes: number): number {
  return Math.round((bytes / (1024 * 1024)) * 10) / 10;
}

function toAppErrorRow(row: typeof appErrors.$inferSelect): AppErrorRow {
  return {
    id: row.id,
    severity: VALID_SEVERITIES.has(row.severity as AppErrorSeverity)
      ? (row.severity as AppErrorSeverity)
      : 'error',
    source: VALID_SOURCES.has(row.source as AppErrorSource)
      ? (row.source as AppErrorSource)
      : 'renderer',
    code: row.code,
    message: row.message,
    stack: row.stack,
    contextJson: row.contextJson,
    occurrences: row.occurrences,
    status: row.status === 'resolved' ? 'resolved' : 'open',
    lastSeenAt: row.lastSeenAt,
    createdAt: row.createdAt,
  };
}

function safeJsonString(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  try {
    return JSON.stringify(value, null, 2).slice(0, 12000);
  } catch {
    return String(value).slice(0, 2000);
  }
}

export function recordAppError(
  payload: ReportClientErrorPayload,
): AppErrorRow | null {
  try {
    const db = getLiveDb();
    const severity: AppErrorSeverity = VALID_SEVERITIES.has(payload.severity)
      ? payload.severity
      : 'error';
    const source: AppErrorSource = VALID_SOURCES.has(payload.source)
      ? payload.source
      : 'renderer';
    const code = String(payload.code || 'UNKNOWN').slice(0, 120);
    const message = String(payload.message || 'خطأ غير محدد').slice(0, 1000);
    const stack = payload.stack ? String(payload.stack).slice(0, 16000) : null;
    const contextJson = safeJsonString(payload.context);
    const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

    const existing = db
      .select()
      .from(appErrors)
      .where(
        and(
          eq(appErrors.status, 'open'),
          eq(appErrors.source, source),
          eq(appErrors.code, code),
          eq(appErrors.message, message),
        ),
      )
      .get();

    if (existing) {
      db.update(appErrors)
        .set({
          occurrences: existing.occurrences + 1,
          lastSeenAt: nowIso,
          stack: stack ?? existing.stack,
          contextJson: contextJson ?? existing.contextJson,
        })
        .where(eq(appErrors.id, existing.id))
        .run();
      const updated = db
        .select()
        .from(appErrors)
        .where(eq(appErrors.id, existing.id))
        .get();
      return updated ? toAppErrorRow(updated) : null;
    }

    const inserted = db
      .insert(appErrors)
      .values({
        severity,
        source,
        code,
        message,
        stack,
        contextJson,
        occurrences: 1,
        status: 'open',
        lastSeenAt: nowIso,
        createdAt: nowIso,
      })
      .returning()
      .get();
    return toAppErrorRow(inserted);
  } catch {
    return null;
  }
}

export function listAppErrors(): AppErrorRow[] {
  const rows = getLiveDb()
    .select()
    .from(appErrors)
    .orderBy(desc(appErrors.lastSeenAt), desc(appErrors.id))
    .limit(200)
    .all();
  return rows
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
      return b.lastSeenAt.localeCompare(a.lastSeenAt) || b.id - a.id;
    })
    .map(toAppErrorRow);
}

export function resolveAppError(id: number): void {
  getLiveDb()
    .update(appErrors)
    .set({ status: 'resolved' })
    .where(eq(appErrors.id, id))
    .run();
}

export function clearResolvedErrors(): number {
  const res = getLiveSqlite()
    .prepare("DELETE FROM app_errors WHERE status = 'resolved'")
    .run();
  return res.changes;
}

export function getErrorCounts(): {
  openCrashes: number;
  openErrors: number;
  openWarnings: number;
  resolvedTotal: number;
} {
  const rows = getLiveDb()
    .select({ severity: appErrors.severity, status: appErrors.status })
    .from(appErrors)
    .all();
  let openCrashes = 0;
  let openErrors = 0;
  let openWarnings = 0;
  let resolvedTotal = 0;
  for (const r of rows) {
    if (r.status === 'resolved') {
      resolvedTotal += 1;
    } else if (r.severity === 'crash') {
      openCrashes += 1;
    } else if (r.severity === 'warning') {
      openWarnings += 1;
    } else {
      openErrors += 1;
    }
  }
  return { openCrashes, openErrors, openWarnings, resolvedTotal };
}

export function getTableCounts(): Record<string, number> {
  const db = getReadDb();
  const live = getLiveDb();
  return {
    boards: db.select().from(boards).all().length,
    board_pieces: db.select().from(boardPieces).all().length,
    stock_in: db.select().from(stockIn).all().length,
    stock_out: db.select().from(stockOut).all().length,
    categories: db.select().from(categories).all().length,
    colors: db.select().from(colors).all().length,
    suppliers: db.select().from(suppliers).all().length,
    clients: db.select().from(clients).all().length,
    staff: live.select().from(staff).all().length,
    audit_logs: live.select().from(auditLogs).all().length,
  };
}

export function getSystemRuntimeInfo(appVersion: string): SystemRuntimeInfo {
  const activeDbPath = getActiveDbPath();
  const mem = process.memoryUsage();
  const sqlite = getReadSqlite();
  let journalMode = 'unknown';
  let integrityOk = true;
  try {
    const jm = sqlite.pragma('journal_mode', { simple: true });
    journalMode = typeof jm === 'string' ? jm : String(jm ?? 'unknown');
  } catch {
    journalMode = 'unknown';
  }
  try {
    const qc = sqlite.pragma('quick_check', { simple: true });
    integrityOk = qc === 'ok';
  } catch {
    integrityOk = false;
  }

  return {
    appVersion,
    electronVersion: process.versions.electron ?? 'N/A',
    nodeVersion: process.versions.node ?? 'N/A',
    chromeVersion: process.versions.chrome ?? 'N/A',
    v8Version: process.versions.v8 ?? 'N/A',
    platform: process.platform,
    arch: process.arch,
    uptimeSec: Math.floor(process.uptime()),
    memoryRssMb: roundMb(mem.rss),
    memoryHeapUsedMb: roundMb(mem.heapUsed),
    memoryHeapTotalMb: roundMb(mem.heapTotal),
    dbSizeBytes: safeStatSize(activeDbPath),
    walSizeBytes: safeStatSize(`${activeDbPath}-wal`),
    journalMode,
    integrityOk,
  };
}

export function runDbMaintenance(
  action: DbMaintenanceAction,
  staffId: number,
): DbMaintenanceResult {
  const sqlite = getLiveSqlite();
  const start = Date.now();
  let ok = true;
  let messageAr = '';
  let details = '';

  if (action === 'integrity_check') {
    const rows = sqlite.pragma('integrity_check') as Array<Record<string, unknown>>;
    const results = rows.map((r) => String(Object.values(r)[0] ?? ''));
    ok = results.length === 1 && results[0] === 'ok';
    details = results.join('\n');
    messageAr = ok
      ? 'فحص سلامة قاعدة البيانات ناجح (لا توجد أخطاء أو تلف)'
      : 'تم اكتشاف ملاحظات أثناء فحص سلامة قاعدة البيانات';
  } else if (action === 'vacuum') {
    sqlite.exec('VACUUM');
    messageAr = 'تم ضغط قاعدة البيانات وإعادة تنظيم الصفحات بنجاح';
    details = 'VACUUM completed';
  } else {
    const rows = sqlite.pragma('wal_checkpoint(TRUNCATE)') as Array<
      Record<string, unknown>
    >;
    details = JSON.stringify(rows[0] ?? {});
    messageAr = 'تم دمج وتفريغ ملف السجل المؤقت (WAL) بنجاح';
  }

  const durationMs = Date.now() - start;
  writeAuditLog({
    staffId,
    action: 'db_maintenance',
    entityType: 'database',
    entityId: action,
    summaryAr: `صيانة قاعدة البيانات (${action}): ${messageAr}`,
    payload: { action, ok, durationMs, details },
  });
  return { action, ok, durationMs, messageAr, details };
}

export function exportDiagnosticsBundle(params: {
  appVersion: string;
  defaultBackupsDir: string;
  diagnosticsDir: string;
  staffId: number;
}): { filePath: string; errorCount: number; auditCount: number } {
  fs.mkdirSync(params.diagnosticsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filePath = path.join(
    params.diagnosticsDir,
    `sdn-diagnostics-${stamp}.json`,
  );

  const live = getLiveDb();
  const staffMap = new Map(
    live.select().from(staff).all().map((u) => [u.id, u.fullName]),
  );
  const errors = listAppErrors().slice(0, 100);
  const audits = live
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.id))
    .limit(150)
    .all()
    .map((l) => ({
      id: l.id,
      staffName: l.staffId ? staffMap.get(l.staffId) ?? 'غير معروف' : 'النظام',
      action: l.action,
      entityType: l.entityType,
      entityId: l.entityId,
      summaryAr: l.summaryAr,
      createdAt: l.createdAt,
    }));

  const bundle = {
    generatedAt: new Date().toISOString(),
    activeDbPath: getActiveDbPath(),
    defaultBackupsDir: params.defaultBackupsDir,
    runtime: getSystemRuntimeInfo(params.appVersion),
    errorCounts: getErrorCounts(),
    tableCounts: getTableCounts(),
    recentErrors: errors,
    recentAuditLogs: audits,
  };
  fs.writeFileSync(filePath, JSON.stringify(bundle, null, 2), 'utf-8');

  writeAuditLog({
    staffId: params.staffId,
    action: 'diagnostics_export',
    entityType: 'system',
    entityId: path.basename(filePath),
    summaryAr: `تصدير حزمة تشخيص النظام (${errors.length} خطأ، ${audits.length} حدث)`,
    payload: { filePath, errorCount: errors.length, auditCount: audits.length },
  });

  return { filePath, errorCount: errors.length, auditCount: audits.length };
}

export function simulateTestError(severity: AppErrorSeverity): AppErrorRow {
  const samples: Record<AppErrorSeverity, ReportClientErrorPayload> = {
    crash: {
      severity: 'crash',
      source: 'renderer',
      code: 'SIMULATED_RENDER_CRASH',
      message: 'انهيار تجريبي للواجهة (لأغراض اختبار معاينة التقارير فقط)',
      stack: [
        'Error: Simulated render crash inside SlabViewport',
        '    at SlabViewport (src/renderer/pages/VisualExplorerPage/SlabViewport.tsx:42:13)',
        '    at renderWithHooks (react-dom.development.js:15486:18)',
        '    at mountIndeterminateComponent (react-dom.development.js:20103:13)',
      ].join('\n'),
      context: { simulated: true, route: 'explorer', boardSku: 'MR-202', viewport: '1420x900' },
    },
    error: {
      severity: 'error',
      source: 'ipc',
      code: 'SIMULATED_IPC_ERROR',
      message: 'خطأ تجريبي في قناة IPC (لأغراض اختبار لوحة المطور)',
      stack: [
        'SqliteError: UNIQUE constraint failed: test_probe.code',
        '    at recordProbe (src/main/services/devDiagnosticsService.ts:118:9)',
        '    at IpcMainImpl.<anonymous> (src/main/ipc/registerIpc.ts:244:14)',
      ].join('\n'),
      context: { simulated: true, channel: 'sdn:dev:probe', retryAttempt: 1 },
    },
    warning: {
      severity: 'warning',
      source: 'database',
      code: 'SIMULATED_SLOW_QUERY',
      message: 'تحذير تجريبي: استعلام استغرق وقتاً أطول من المعتاد (340ms)',
      stack: 'Warning: Query execution exceeded 250ms threshold on audit_logs scan',
      context: { simulated: true, durationMs: 340, thresholdMs: 250 },
    },
  };
  const created = recordAppError(samples[severity]);
  if (!created) throw new Error('تعذر تسجيل الخطأ التجريبي');
  return created;
}

export function clearAllBusinessData(
  defaultBackupsDir: string,
  actor: { id: number | null; fullName: string },
): { safetyBackupName: string } {
  const safetyBackupName = createSafetyBackup(defaultBackupsDir, actor);
  const sqlite = getLiveSqlite();
  sqlite.transaction(() => {
    clearBusinessTablesOnly();
    writeAuditLog({
      staffId: actor.id,
      action: 'clear_business_data',
      entityType: 'system',
      summaryAr: `تفريغ جميع بيانات العمل مع الاحتفاظ بحسابات الموظفين والإعدادات (نسخة أمان: ${safetyBackupName})`,
    });
  })();
  return { safetyBackupName };
}

export function quickRepairApp(staffId: number | null): {
  ok: boolean;
  fixedItems: number;
  integrityOk: boolean;
  messageAr: string;
} {
  const sqlite = getLiveSqlite();
  const db = getLiveDb();
  let fixedItems = 0;

  if (getBackupModeState().isActive) {
    exitBackupMode();
    fixedItems += 1;
  }

  runMigrations(sqlite);
  try {
    sqlite.pragma('wal_checkpoint(TRUNCATE)');
  } catch {
    /* ignore */
  }

  const negBoards = sqlite.prepare('UPDATE boards SET whole_qty = 0 WHERE whole_qty < 0').run();
  fixedItems += negBoards.changes;

  const deadPieces = sqlite
    .prepare(
      "UPDATE board_pieces SET status = 'consumed', remaining_length_cm = 0, remaining_width_cm = 0 WHERE status = 'partial' AND (remaining_length_cm <= 0.1 OR remaining_width_cm <= 0.1)",
    )
    .run();
  fixedItems += deadPieces.changes;

  const resolvedErrs = db
    .update(appErrors)
    .set({ status: 'resolved' })
    .where(eq(appErrors.status, 'open'))
    .run();
  fixedItems += resolvedErrs.changes;

  let integrityOk = true;
  try {
    const chk = sqlite.pragma('integrity_check', { simple: true });
    integrityOk = chk === 'ok';
  } catch {
    integrityOk = false;
  }

  writeAuditLog({
    staffId,
    action: 'quick_repair',
    entityType: 'system',
    summaryAr: `إصلاح سريع للتطبيق (${fixedItems} عنصر تم تصحيحه • سلامة القاعدة: ${integrityOk ? 'سليمة' : 'تحتاج مراجعة'})`,
  });

  return {
    ok: integrityOk,
    fixedItems,
    integrityOk,
    messageAr: integrityOk
      ? `تم فحص وإصلاح التطبيق بنجاح (${fixedItems} عنصر)`
      : 'تم الإصلاح الجزئي ولكن فحص سلامة القاعدة يحتاج مراجعة',
  };
}
