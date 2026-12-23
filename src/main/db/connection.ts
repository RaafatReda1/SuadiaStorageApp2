import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';
import { runMigrations } from './migrations';
import type { BackupManifest, BackupModeState } from '../../shared/types/backup';

export type AppDb = BetterSQLite3Database<typeof schema>;

let liveSqlite: Database.Database | null = null;
let liveDb: AppDb | null = null;
let liveDbPath = '';

let backupSqlite: Database.Database | null = null;
let backupDb: AppDb | null = null;
let backupManifest: BackupManifest | null = null;

export function initLiveDatabase(dbFilePath: string): AppDb {
  if (liveDb && liveDbPath === dbFilePath) return liveDb;
  if (liveSqlite) {
    liveSqlite.close();
  }
  fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });
  liveSqlite = new Database(dbFilePath);
  runMigrations(liveSqlite);
  liveDb = drizzle(liveSqlite, { schema });
  liveDbPath = dbFilePath;
  return liveDb;
}

export function getLiveSqlite(): Database.Database {
  if (!liveSqlite) throw new Error('قاعدة البيانات الرئيسية غير مهيأة');
  return liveSqlite;
}

export function getLiveDb(): AppDb {
  if (!liveDb) throw new Error('قاعدة البيانات الرئيسية غير مهيأة');
  return liveDb;
}

export function getActiveDbPath(): string {
  if (backupManifest) {
    return path.join(backupManifest.folderPath, backupManifest.dbFileName);
  }
  return liveDbPath;
}

export function getReadDb(): AppDb {
  if (backupDb) return backupDb;
  return getLiveDb();
}

export function getReadSqlite(): Database.Database {
  if (backupSqlite) return backupSqlite;
  return getLiveSqlite();
}

export function getWriteDb(): AppDb {
  if (backupManifest) {
    throw new Error(
      'أنت الآن في وضع استعراض نسخة احتياطية للقراءة فقط. عد إلى التطبيق الرئيسي لإجراء التعديلات.',
    );
  }
  return getLiveDb();
}

export function getWriteSqlite(): Database.Database {
  if (backupManifest) {
    throw new Error(
      'أنت الآن في وضع استعراض نسخة احتياطية للقراءة فقط. عد إلى التطبيق الرئيسي لإجراء التعديلات.',
    );
  }
  return getLiveSqlite();
}

export function getBackupModeState(): BackupModeState {
  return {
    isActive: Boolean(backupManifest),
    manifest: backupManifest,
  };
}

export function enterBackupMode(folderPath: string): BackupModeState {
  const manifestPath = path.join(folderPath, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error('المجلد المحدد لا يحتوي على ملف manifest.json صالح');
  }
  const parsed = JSON.parse(
    fs.readFileSync(manifestPath, 'utf-8'),
  ) as BackupManifest;
  const dbPath = path.join(folderPath, parsed.dbFileName || 'snapshot.db');
  if (!fs.existsSync(dbPath)) {
    throw new Error('ملف قاعدة البيانات snapshot.db غير موجود داخل النسخة');
  }

  if (backupSqlite) {
    backupSqlite.close();
    backupSqlite = null;
    backupDb = null;
  }

  backupSqlite = new Database(dbPath, { readonly: true });
  backupDb = drizzle(backupSqlite, { schema });
  backupManifest = {
    ...parsed,
    folderPath,
  };
  return getBackupModeState();
}

export function exitBackupMode(): BackupModeState {
  if (backupSqlite) {
    backupSqlite.close();
    backupSqlite = null;
    backupDb = null;
  }
  backupManifest = null;
  return getBackupModeState();
}

export function closeAllDatabases(): void {
  exitBackupMode();
  if (liveSqlite) {
    liveSqlite.close();
    liveSqlite = null;
    liveDb = null;
    liveDbPath = '';
  }
}
