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
