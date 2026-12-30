import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import type { ImportCompatibilityResult } from '../../shared/types/installer';
import { inspectAnyExcelWorkbook } from './smartExcelService';

const COMPAT_TABLES = new Set([
  'boards', 'stock_in', 'stock_out', 'suppliers', 'clients', 'categories', 'colors',
]);

function countSafe(sqlite: Database.Database, table: string, tables: Set<string>): number {
  if (!tables.has(table)) return 0;
  try {
    const row = sqlite.prepare(`SELECT COUNT(*) AS c FROM "${table}"`).get() as { c?: number } | undefined;
    return Number(row?.c ?? 0);
  } catch {
    return 0;
  }
}

export function validateDbCompatibility(
  targetPath: string,
  kind: 'sqlite_db' | 'backup_folder',
): ImportCompatibilityResult {
  const fileName = path.basename(targetPath);
  const dbFile = kind === 'backup_folder' ? findBackupDbFile(targetPath) : targetPath;
  if (!dbFile || !fs.existsSync(dbFile)) {
    return {
      valid: false, kind, fileName, filePath: targetPath,
      summaryAr: '', errorAr: 'لم يتم العثور على ملف قاعدة بيانات صالح في المسار المحدد.',
    };
  }
  const head = Buffer.alloc(16);
  const fd = fs.openSync(dbFile, 'r');
  try { fs.readSync(fd, head, 0, 16, 0); } finally { fs.closeSync(fd); }
  if (head.subarray(0, 15).toString('ascii') !== 'SQLite format 3') {
    return {
      valid: false, kind, fileName, filePath: targetPath, summaryAr: '',
      errorAr: 'الملف المحدد ليس قاعدة بيانات SQLite صالحة وتم رفضه لحماية التطبيق.',
    };
  }
  let sqlite: Database.Database | null = null;
  try {
    sqlite = new Database(dbFile, { readonly: true, fileMustExist: true });
    const chk = sqlite.pragma('quick_check') as Array<Record<string, unknown>>;
    if (String(Object.values(chk[0] ?? {})[0] ?? '') !== 'ok') {
      return { valid: false, kind, fileName, filePath: targetPath, summaryAr: '', errorAr: 'ملف قاعدة البيانات تالف (فشل فحص السلامة).' };
    }
    const rawTables = sqlite.prepare(`SELECT name FROM sqlite_master WHERE type='table'`).all() as Array<{ name: string }>;
    const tableSet = new Set(rawTables.map((t) => t.name.toLowerCase()));
    const hasMatch = [...COMPAT_TABLES].some((t) => tableSet.has(t));
    if (!hasMatch) {
      return {
        valid: false, kind, fileName, filePath: targetPath, summaryAr: '',
        errorAr: 'بنية الجداول في هذا الملف لا تتوافق مع معمارية نظام سدن وتم رفضه تلقائياً.',
      };
    }
    const boards = countSafe(sqlite, 'boards', tableSet);
    const stockIn = countSafe(sqlite, 'stock_in', tableSet);
    const stockOut = countSafe(sqlite, 'stock_out', tableSet);
    return {
      valid: true, kind, fileName, filePath: targetPath,
      counts: { boards, stockIn, stockOut },
      summaryAr: `قاعدة بيانات متوافقة وسليمة (${boards} صنف • ${stockIn} وارد • ${stockOut} منصرف)`,
    };
  } catch {
    return {
      valid: false, kind, fileName, filePath: targetPath, summaryAr: '',
      errorAr: 'تعذر قراءة قاعدة البيانات — قد يكون الملف مقفولاً أو غير متوافق.',
    };
  } finally {
    try { sqlite?.close(); } catch { /* ignore */ }
  }
}

function findBackupDbFile(folderPath: string): string | null {
  const manifestPath = path.join(folderPath, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    try {
      const m = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as { dbFileName?: string };
      if (m.dbFileName) return path.join(folderPath, m.dbFileName);
    } catch { /* fallback below */ }
  }
  const files = fs.existsSync(folderPath) ? fs.readdirSync(folderPath) : [];
  const db = files.find((f) => /\.(db|sqlite|sqlite3)$/i.test(f));
  return db ? path.join(folderPath, db) : null;
}

export async function validateExcelCompatibility(filePath: string): Promise<ImportCompatibilityResult> {
  const fileName = path.basename(filePath);
  try {
    const stat = fs.statSync(filePath);
    if (stat.size === 0 || stat.size > 25 * 1024 * 1024) {
      return { valid: false, kind: 'excel', fileName, filePath, summaryAr: '', errorAr: 'حجم ملف Excel غير مدعوم (يجب أن يكون أقل من 25 ميجابايت).' };
    }
    const inspected = await inspectAnyExcelWorkbook(filePath);
    const usefulSheets = inspected.sheets.filter((s) => s.rowCount > 0 && Object.keys(s.columnMap).length > 0);
    if (usefulSheets.length === 0) {
      return {
        valid: false, kind: 'excel', fileName, filePath, summaryAr: '',
        errorAr: 'لم يتم العثور على أوراق تحتوي على أعمدة متوافقة مع المخزون أو الشركاء.',
      };
    }
    const rows = usefulSheets.reduce((acc, s) => acc + s.rowCount, 0);
    return {
      valid: true, kind: 'excel', fileName, filePath,
      counts: { sheets: usefulSheets.length, rows },
      summaryAr: `ملف Excel متوافق (${usefulSheets.length} أوراق مقروءة • ${rows} صف بيانات)`,
    };
  } catch {
    return {
      valid: false, kind: 'excel', fileName, filePath, summaryAr: '',
      errorAr: 'تعذر قراءة ملف Excel (قد يكون تالفاً أو محمياً بكلمة مرور).',
    };
  }
}

export async function validateUserImportSource(targetPath: string): Promise<ImportCompatibilityResult> {
  if (!targetPath || !fs.existsSync(targetPath)) {
    return { valid: false, kind: 'excel', fileName: '', filePath: targetPath, summaryAr: '', errorAr: 'المسار المحدد غير موجود.' };
  }
  const st = fs.statSync(targetPath);
  if (st.isDirectory()) return validateDbCompatibility(targetPath, 'backup_folder');
  if (/\.(db|sqlite|sqlite3)$/i.test(targetPath)) return validateDbCompatibility(targetPath, 'sqlite_db');
  if (/\.(xlsx|xlsm|xls)$/i.test(targetPath)) return validateExcelCompatibility(targetPath);
  return {
    valid: false, kind: 'excel', fileName: path.basename(targetPath), filePath: targetPath,
    summaryAr: '', errorAr: 'صيغة غير مدعومة — يُسمح فقط بملفات Excel أو SQLite (.db) أو مجلد نسخة سدن.',
  };
}
