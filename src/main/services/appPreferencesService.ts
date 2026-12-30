import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import type { AppPreferences, PendingImportRecord } from '../../shared/types/installer';

const PREFS_FILE = 'sdn-preferences.json';
const STAGING_DIR = 'installer-staging';
const PENDING_FILE = 'pending-import.json';

function getUserDataDir(): string {
  return app.getPath('userData');
}

export function getDefaultAppPreferences(fallbackBackupDir = ''): AppPreferences {
  return {
    companyName: '',
    companyPhone: '',
    backupDir: fallbackBackupDir,
    defaultTheme: 'light',
    autoBackupOnExit: false,
    firstSetupDone: false,
  };
}

export function getAppPreferences(fallbackBackupDir = ''): AppPreferences {
  const file = path.join(getUserDataDir(), PREFS_FILE);
  const base = getDefaultAppPreferences(fallbackBackupDir);
  if (!fs.existsSync(file)) return base;
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf-8')) as Partial<AppPreferences>;
    return {
      companyName: typeof raw.companyName === 'string' ? raw.companyName : '',
      companyPhone: typeof raw.companyPhone === 'string' ? raw.companyPhone : '',
      backupDir: typeof raw.backupDir === 'string' && raw.backupDir.trim() ? raw.backupDir : fallbackBackupDir,
      defaultTheme: raw.defaultTheme === 'dark' ? 'dark' : 'light',
      autoBackupOnExit: Boolean(raw.autoBackupOnExit),
      firstSetupDone: Boolean(raw.firstSetupDone),
    };
  } catch {
    return base;
  }
}

export function saveAppPreferences(patch: Partial<AppPreferences>, fallbackBackupDir = ''): AppPreferences {
  const dir = getUserDataDir();
  fs.mkdirSync(dir, { recursive: true });
  const merged = { ...getAppPreferences(fallbackBackupDir), ...patch };
  fs.writeFileSync(path.join(dir, PREFS_FILE), JSON.stringify(merged, null, 2), 'utf-8');
  return merged;
}

export function resolveConfiguredBackupsDir(fallbackDir: string): string {
  const prefs = getAppPreferences(fallbackDir);
  const chosen = prefs.backupDir?.trim();
  if (!chosen) return fallbackDir;
  try {
    fs.mkdirSync(chosen, { recursive: true });
    return chosen;
  } catch {
    return fallbackDir;
  }
}

export function stagePendingImport(srcPath: string, record: Omit<PendingImportRecord, 'stagedPath'>): PendingImportRecord {
  const stageDir = path.join(getUserDataDir(), STAGING_DIR);
  fs.rmSync(stageDir, { recursive: true, force: true });
  fs.mkdirSync(stageDir, { recursive: true });
  const dest = path.join(stageDir, path.basename(srcPath));
  fs.cpSync(srcPath, dest, { recursive: true });
  const full: PendingImportRecord = { ...record, stagedPath: dest };
  fs.writeFileSync(path.join(stageDir, PENDING_FILE), JSON.stringify(full, null, 2), 'utf-8');
  return full;
}

export function getPendingImport(): PendingImportRecord | null {
  const file = path.join(getUserDataDir(), STAGING_DIR, PENDING_FILE);
  if (!fs.existsSync(file)) return null;
  try {
    const rec = JSON.parse(fs.readFileSync(file, 'utf-8')) as PendingImportRecord;
    if (!rec?.stagedPath || !fs.existsSync(rec.stagedPath)) return null;
    return rec;
  } catch {
    return null;
  }
}

export function clearPendingImport(): void {
  try {
    fs.rmSync(path.join(getUserDataDir(), STAGING_DIR), { recursive: true, force: true });
  } catch {
    // ignore cleanup errors
  }
}
