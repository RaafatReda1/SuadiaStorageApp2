import type { MaterialType } from './inventory';

export interface BackupFilter {
  fromDate?: string;
  toDate?: string;
  boardIds?: number[];
  materialTypes?: MaterialType[];
  categoryIds?: number[];
  includeAuditLogs?: boolean;
}

export interface CreateBackupPayload {
  folderName: string;
  useDefaultPath: boolean;
  customBasePath?: string;
  notes?: string;
  filter: BackupFilter;
}

export interface BackupManifest {
  backupId: string;
  folderName: string;
  folderPath: string;
  dbFileName: string;
  createdAt: string;
  createdByName: string;
  notes: string;
  filterSummaryAr: string;
  filter: BackupFilter;
  counts: {
    boards: number;
    boardPieces: number;
    stockIn: number;
    stockOut: number;
  };
}

export interface BackupModeState {
  isActive: boolean;
  manifest: BackupManifest | null;
}

export type BusinessImportMode = 'merge' | 'replace';

export type SmartSheetEntity =
  | 'grouped_inventory'
  | 'boards'
  | 'stock_in'
  | 'stock_out'
  | 'clients'
  | 'suppliers'
  | 'colors'
  | 'ignore';

export type SmartFieldKey =
  | 'skuCode'
  | 'name'
  | 'category'
  | 'materialType'
  | 'color'
  | 'supplier'
  | 'client'
  | 'lengthCm'
  | 'widthCm'
  | 'thicknessCm'
  | 'dimensions'
  | 'qty'
  | 'openingBalance'
  | 'reorderLevel'
  | 'cost'
  | 'sellingPrice'
  | 'price1d'
  | 'price2d'
  | 'unitPrice'
  | 'total'
  | 'date'
  | 'movementCode'
  | 'invoiceNo'
  | 'batchNumber'
  | 'outType'
  | 'phone'
  | 'email'
  | 'notes';

export interface SmartSheetPreview {
  name: string;
  rowCount: number;
  headerRowIndex: number;
  detectedEntity: SmartSheetEntity;
  headers: string[];
  sampleRows: string[][];
  columnMap: Record<number, SmartFieldKey | ''>;
}

export interface ExcelImportInspection {
  sourcePath: string;
  fileName: string;
  sheets: SmartSheetPreview[];
}

export interface SmartSheetImportConfig {
  name: string;
  entity: SmartSheetEntity;
  headerRowIndex: number;
  columnMap: Record<number, SmartFieldKey | ''>;
}

export interface DbImportPreview {
  sourcePath: string;
  sourceName: string;
  sourceKind: 'backup_folder' | 'sqlite_db';
  counts: {
    categories: number;
    colors: number;
    suppliers: number;
    clients: number;
    boards: number;
    boardPieces: number;
    stockIn: number;
    stockOut: number;
  };
  manifest?: BackupManifest | null;
}

export interface SmartImportExecutionResult {
  mode: BusinessImportMode;
  safetyBackupName?: string;
  categoriesAdded: number;
  colorsAdded: number;
  suppliersAdded: number;
  clientsAdded: number;
  boardsAdded: number;
  piecesAdded: number;
  stockInAdded: number;
  stockOutAdded: number;
  skippedDuplicates: number;
}
