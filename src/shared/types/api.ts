import type {
  CreateStaffPayload,
  LoginPayload,
  StaffUser,
  UpdateStaffPayload,
} from './auth';
import type {
  BackupManifest,
  BackupModeState,
  BusinessImportMode,
  CreateBackupPayload,
  DbImportPreview,
  ExcelImportInspection,
  SmartImportExecutionResult,
  SmartSheetImportConfig,
} from './backup';
import type {
  BoardPiece,
  BoardWithStock,
  Category,
  Client,
  ClientType,
  ColorSurface,
  CreateBoardPayload,
  CreateColorPayload,
  CustomPatternDef,
  MaterialType,
  Supplier,
} from './inventory';
import type {
  BoardHistoryEntry,
  CreateStockInPayload,
  CreateStockOutPayload,
  StockInRecord,
  StockOutRecord,
  UpdateStockInPayload,
  UpdateStockOutPayload,
} from './movements';
import type {
  ClientAnalyticsRow,
  DashboardSummary,
  ExportResult,
  InquiryFilter,
  InquiryResult,
  ReportFilter,
  ReportPayload,
  SupplierAnalyticsRow,
} from './reports';

export type AppErrorSeverity = 'crash' | 'error' | 'warning';
export type AppErrorSource = 'main' | 'renderer' | 'ipc' | 'react' | 'database';
export type DbMaintenanceAction = 'integrity_check' | 'vacuum' | 'wal_checkpoint';

export interface AuditLogRow {
  id: number;
  staffId: number | null;
  staffName: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summaryAr: string;
  payloadJson: string | null;
  createdAt: string;
}

export interface AppErrorRow {
  id: number;
  severity: AppErrorSeverity;
  source: AppErrorSource;
  code: string;
  message: string;
  stack: string | null;
  contextJson: string | null;
  occurrences: number;
  status: 'open' | 'resolved';
  lastSeenAt: string;
  createdAt: string;
}

export interface ReportClientErrorPayload {
  severity: AppErrorSeverity;
  source: AppErrorSource;
  code: string;
  message: string;
  stack?: string;
  context?: unknown;
}

export interface DbMaintenanceResult {
  action: DbMaintenanceAction;
  ok: boolean;
  durationMs: number;
  messageAr: string;
  details?: string;
}

export interface SystemRuntimeInfo {
  appVersion: string;
  electronVersion: string;
  nodeVersion: string;
  chromeVersion: string;
  v8Version: string;
  platform: string;
  arch: string;
  uptimeSec: number;
  memoryRssMb: number;
  memoryHeapUsedMb: number;
  memoryHeapTotalMb: number;
  dbSizeBytes: number;
  walSizeBytes: number;
  journalMode: string;
  integrityOk: boolean;
}

export interface DevStats {
  activeDbPath: string;
  defaultBackupsDir: string;
  isBackupMode: boolean;
  tableCounts: Record<string, number>;
  runtime: SystemRuntimeInfo;
  errorCounts: {
    openCrashes: number;
    openErrors: number;
    openWarnings: number;
    resolvedTotal: number;
  };
}

export interface ExcelImportResult {
  categoriesAdded: number;
  colorsAdded: number;
  suppliersAdded: number;
  clientsAdded: number;
  boardsImported: number;
  stockInImported: number;
  stockOutImported: number;
  totalWholeQty: number;
  totalValue: number;
}

export interface SdnApi {
  auth: {
    login: (payload: LoginPayload) => Promise<StaffUser>;
    logout: () => Promise<void>;
    getCurrentUser: () => Promise<StaffUser | null>;
    listStaff: () => Promise<StaffUser[]>;
    createStaff: (payload: CreateStaffPayload) => Promise<StaffUser>;
    updateStaff: (payload: UpdateStaffPayload) => Promise<StaffUser>;
    pickAvatarImage: () => Promise<string | null>;
    updateMyAvatar: (avatarData: string | null) => Promise<StaffUser>;
  };
  dashboard: {
    getSummary: () => Promise<DashboardSummary>;
  };
  inventory: {
    listBoards: () => Promise<BoardWithStock[]>;
    query: (filter: InquiryFilter) => Promise<InquiryResult>;
    getBoardHistory: (boardId: number) => Promise<{
      entries: BoardHistoryEntry[];
      pieces: BoardPiece[];
    }>;
    createBoard: (payload: CreateBoardPayload) => Promise<BoardWithStock>;
    updateBoard: (
      id: number,
      payload: Partial<CreateBoardPayload>,
    ) => Promise<BoardWithStock>;
    listCategories: () => Promise<Category[]>;
    createCategory: (name: string, materialType: MaterialType) => Promise<Category>;
    listColors: () => Promise<ColorSurface[]>;
    createColor: (payload: CreateColorPayload) => Promise<ColorSurface>;
    listCustomPatterns: () => Promise<CustomPatternDef[]>;
    saveCustomPattern: (
      pattern: Omit<CustomPatternDef, 'id'> & { id?: string },
    ) => Promise<CustomPatternDef[]>;
    pickSwatchImage: () => Promise<string | null>;
    saveProcessedSwatch: (dataUrl: string) => Promise<{ swatchUrl: string; filePath: string }>;
    listSuppliers: () => Promise<Supplier[]>;
    createSupplier: (data: {
      name: string;
      phone?: string;
      email?: string;
      notes?: string;
    }) => Promise<Supplier>;
    listClients: () => Promise<Client[]>;
    createClient: (data: {
      name: string;
      clientType: ClientType;
      phone?: string;
      email?: string;
      notes?: string;
    }) => Promise<Client>;
    markPieceScrap: (pieceId: number) => Promise<void>;
  };
  movements: {
    listStockIn: () => Promise<StockInRecord[]>;
    recordStockIn: (payload: CreateStockInPayload) => Promise<StockInRecord>;
    updateStockIn: (payload: UpdateStockInPayload) => Promise<StockInRecord>;
    updateStockInGroup: (payload: import('./movements').UpdateStockInGroupPayload) => Promise<StockInRecord>;
    deleteStockIn: (id: number) => Promise<void>;
    deleteStockInGroup: (ids: number[]) => Promise<void>;
    listStockOut: () => Promise<StockOutRecord[]>;
    recordStockOut: (payload: CreateStockOutPayload) => Promise<StockOutRecord[]>;
    updateStockOut: (payload: UpdateStockOutPayload) => Promise<StockOutRecord>;
    deleteStockOut: (id: number) => Promise<void>;
  };
  reports: {
    preview: (filter: ReportFilter) => Promise<ReportPayload>;
    exportExcel: (filter: ReportFilter) => Promise<ExportResult>;
    exportPdf: (filter: ReportFilter) => Promise<ExportResult>;
  };
  partners: {
    getClientAnalytics: (filter?: {
      fromDate?: string;
      toDate?: string;
    }) => Promise<ClientAnalyticsRow[]>;
    getSupplierAnalytics: (filter?: {
      fromDate?: string;
      toDate?: string;
    }) => Promise<SupplierAnalyticsRow[]>;
  };
  backups: {
    getDefaultPath: () => Promise<string>;
    listDefault: () => Promise<BackupManifest[]>;
    pickFolder: () => Promise<string | null>;
    create: (payload: CreateBackupPayload) => Promise<BackupManifest>;
    openPreview: (folderPath: string) => Promise<BackupModeState>;
    closePreview: () => Promise<BackupModeState>;
    getState: () => Promise<BackupModeState>;
    deleteBackup: (folderPath: string) => Promise<void>;
    pickBusinessDbSource: (kind: 'folder' | 'file') => Promise<DbImportPreview | null>;
    executeBusinessDbImport: (payload: {
      sourcePath: string;
      mode: BusinessImportMode;
    }) => Promise<SmartImportExecutionResult>;
    pickSmartExcelFile: () => Promise<ExcelImportInspection | null>;
    executeSmartExcelImport: (payload: {
      sourcePath: string;
      mode: BusinessImportMode;
      sheets: SmartSheetImportConfig[];
    }) => Promise<SmartImportExecutionResult>;
  };
  dev: {
    getStats: () => Promise<DevStats>;
    listAuditLogs: () => Promise<AuditLogRow[]>;
    listErrors: () => Promise<AppErrorRow[]>;
    reportClientError: (payload: ReportClientErrorPayload) => Promise<void>;
    resolveError: (id: number) => Promise<void>;
    clearResolvedErrors: () => Promise<number>;
    runMaintenance: (action: DbMaintenanceAction) => Promise<DbMaintenanceResult>;
    exportDiagnostics: () => Promise<{
      filePath: string;
      errorCount: number;
      auditCount: number;
    }>;
    simulateTestError: (severity: AppErrorSeverity) => Promise<AppErrorRow>;
    clearBusinessData: () => Promise<{ safetyBackupName: string }>;
    importExcelFile: (options?: {
      useBundledTestFile?: boolean;
      replaceExisting?: boolean;
    }) => Promise<ExcelImportResult>;
  };
  settings: {
    getTheme: () => Promise<'light' | 'dark'>;
    setTheme: (theme: 'light' | 'dark') => Promise<void>;
    getOnboardingSeen: () => Promise<boolean>;
    setOnboardingSeen: (seen: boolean) => Promise<void>;
  };
  system: {
    openPath: (filePath: string) => Promise<void>;
    openExternal?: (url: string) => Promise<void>;
    showInFolder: (filePath: string) => Promise<void>;
    quickRepair: () => Promise<{ ok: boolean; fixedItems: number; integrityOk: boolean; messageAr: string }>;
    getSupportLogsSummary?: () => Promise<{
      appVersion: string;
      platform: string;
      openErrors: number;
      openCrashes: number;
      recentLines: string[];
    }>;
    exportSupportDiagnostics?: () => Promise<{
      filePath: string;
      errorCount: number;
      auditCount: number;
    }>;
    getBootStatus: () => Promise<{
      progress: number; currentAr: string; error: string | null;
      steps: { id: string; labelAr: string; status: 'pending' | 'running' | 'done' | 'error'; ms?: number; error?: string }[];
    }>;
  };
  preferences: {
    get: () => Promise<import('./installer').AppPreferences>;
    save: (patch: Partial<import('./installer').AppPreferences>) => Promise<import('./installer').AppPreferences>;
    pickBackupDir: () => Promise<string | null>;
    getPendingImport: () => Promise<import('./installer').PendingImportRecord | null>;
    inspectPendingImport: () => Promise<
      | { kind: 'excel'; excel: ExcelImportInspection; pending: import('./installer').PendingImportRecord }
      | { kind: 'db'; db: DbImportPreview; pending: import('./installer').PendingImportRecord }
      | null
    >;
    dismissPendingImport: () => Promise<void>;
  };
  installer: {
    getDefaults: () => Promise<import('./installer').InstallerDefaults>;
    pickFolder: (defaultPath?: string) => Promise<string | null>;
    pickImportSource: (pickMode: 'file' | 'folder') => Promise<import('./installer').ImportCompatibilityResult | null>;
    validateImport: (targetPath: string) => Promise<import('./installer').ImportCompatibilityResult>;
    install: (payload: import('./installer').InstallerOptionsPayload) => Promise<void>;
    uninstall: (opts: { installDir: string; keepData: boolean }) => Promise<void>;
    finish: (installDir: string, launchApp: boolean) => Promise<void>;
    windowControl: (action: 'minimize' | 'close') => Promise<void>;
    onProgress: (cb: (ev: import('./installer').InstallerProgressEvent) => void) => () => void;
  };
  updater: {
    checkNow: () => Promise<AppUpdateCheckResult>;
    startInstall: () => Promise<void>;
    onEvent: (cb: (ev: AppUpdateProgressEvent) => void) => () => void;
  };
}

export interface AppUpdateInfo {
  currentVersion: string;
  latestVersion: string;
  tagName: string;
  releaseUrl: string;
  downloadUrl: string;
  assetName: string;
  assetSizeBytes: number;
  publishedAt: string;
  notes: string;
  canAutoInstall: boolean;
}

export interface AppUpdateCheckResult {
  status: 'available' | 'up_to_date' | 'offline';
  info?: AppUpdateInfo;
  messageAr: string;
}

export interface AppUpdateProgressEvent {
  phase: 'available' | 'backing_up' | 'downloading' | 'ready' | 'error';
  pct: number;
  messageAr: string;
  info?: AppUpdateInfo;
  error?: string;
}
