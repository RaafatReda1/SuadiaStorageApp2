export type SetupLaunchMode = 'app' | 'installer' | 'uninstall';

export interface ExistingInstallInfo {
  isInstalled: boolean;
  installDir: string | null;
  version: string | null;
  hasUserData: boolean;
  userDataDir: string;
  backupDir: string | null;
}

export interface ImportCompatibilityResult {
  valid: boolean;
  kind: 'excel' | 'sqlite_db' | 'backup_folder';
  fileName: string;
  filePath: string;
  summaryAr: string;
  counts?: {
    boards?: number;
    stockIn?: number;
    stockOut?: number;
    sheets?: number;
    rows?: number;
  };
  errorAr?: string;
}

export interface InstallerDefaults {
  installDir: string;
  backupDir: string;
  existing: ExistingInstallInfo;
}

export interface InstallerOptionsPayload {
  installDir: string;
  backupDir: string;
  companyName: string;
  companyPhone: string;
  defaultTheme: 'light' | 'dark';
  autoBackupOnExit: boolean;
  createDesktopShortcut: boolean;
  createStartMenuShortcut: boolean;
  runAtStartup: boolean;
  launchAfterInstall: boolean;
  validatedImport?: ImportCompatibilityResult | null;
}

export interface InstallerProgressEvent {
  pct: number;
  stepAr: string;
}

export interface AppPreferences {
  companyName: string;
  companyPhone: string;
  backupDir: string;
  defaultTheme: 'light' | 'dark';
  autoBackupOnExit: boolean;
  firstSetupDone: boolean;
}

export interface PendingImportRecord {
  kind: 'excel' | 'sqlite_db' | 'backup_folder';
  stagedPath: string;
  originalName: string;
  summaryAr: string;
  createdAt: string;
}
