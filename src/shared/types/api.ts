import type {
  CreateStaffPayload,
  LoginPayload,
  StaffUser,
  UpdateStaffPayload,
} from './auth';
import type {
  BackupManifest,
  BackupModeState,
  CreateBackupPayload,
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
  MaterialType,
  Supplier,
} from './inventory';
import type {
  BoardHistoryEntry,
  CreateStockInPayload,
  CreateStockOutPayload,
  StockInRecord,
  StockOutRecord,
} from './movements';
import type {
  DashboardSummary,
  ExportResult,
  InquiryFilter,
  InquiryResult,
  ReportFilter,
  ReportPayload,
} from './reports';

export interface AuditLogRow {
  id: number;
  staffId: number | null;
  staffName: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summaryAr: string;
  createdAt: string;
}

export interface DevStats {
  activeDbPath: string;
  defaultBackupsDir: string;
  isBackupMode: boolean;
  tableCounts: Record<string, number>;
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
    pickSwatchImage: () => Promise<string | null>;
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
    listStockOut: () => Promise<StockOutRecord[]>;
    recordStockOut: (payload: CreateStockOutPayload) => Promise<StockOutRecord[]>;
  };
  reports: {
    preview: (filter: ReportFilter) => Promise<ReportPayload>;
    exportExcel: (filter: ReportFilter) => Promise<ExportResult>;
    exportPdf: (filter: ReportFilter) => Promise<ExportResult>;
  };
  backups: {
    getDefaultPath: () => Promise<string>;
    listDefault: () => Promise<BackupManifest[]>;
    pickFolder: () => Promise<string | null>;
    create: (payload: CreateBackupPayload) => Promise<BackupManifest>;
    openPreview: (folderPath: string) => Promise<BackupModeState>;
    closePreview: () => Promise<BackupModeState>;
    getState: () => Promise<BackupModeState>;
  };
  dev: {
    getStats: () => Promise<DevStats>;
    listAuditLogs: () => Promise<AuditLogRow[]>;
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
    showInFolder: (filePath: string) => Promise<void>;
  };
}
