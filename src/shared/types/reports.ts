import type { BoardWithStock, MaterialType, StockStatus } from './inventory';
import type { StockInRecord, StockOutRecord } from './movements';

export interface CategorySummaryRow {
  categoryId: number | null;
  categoryName: string;
  skuCount: number;
  wholeBoards: number;
  partialPieces: number;
  inventoryValue: number;
}

export interface MonthlyMovementRow {
  month: string;
  totalInQty: number;
  totalOutQty: number;
  totalInValue: number;
  totalOutValue: number;
}

export interface DashboardSummary {
  totalSkus: number;
  totalWholeBoards: number;
  totalPartialPieces: number;
  totalInventoryValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  categorySummary: CategorySummaryRow[];
  monthlyMovements: MonthlyMovementRow[];
  lowStockBoards: BoardWithStock[];
  recentIn: StockInRecord[];
  recentOut: StockOutRecord[];
}

export interface InquiryFilter {
  text?: string;
  materialType?: MaterialType | 'all';
  categoryId?: number | 'all';
  status?: StockStatus | 'all';
  minLengthCm?: number;
  minWidthCm?: number;
  stockKind?: 'all' | 'whole' | 'partial';
}

export interface InquiryResult {
  boards: BoardWithStock[];
  totalWholeBoards: number;
  totalPartialPieces: number;
  totalMeters1d: number;
  totalSqm: number;
  totalValue: number;
  summaryAr: string;
}

export type ReportType =
  | 'inventory_catalog'
  | 'stock_in'
  | 'stock_out'
  | 'partial_remnants'
  | 'low_stock'
  | 'category_summary';

export interface ReportFilter {
  reportType: ReportType;
  fromDate?: string;
  toDate?: string;
  materialType?: MaterialType | 'all';
  categoryId?: number | 'all';
  status?: StockStatus | 'all';
  supplierId?: number | 'all';
  clientId?: number | 'all';
  searchText?: string;
}

export interface ReportKpi {
  labelAr: string;
  valueAr: string;
  tone?: 'lime' | 'ok' | 'warn' | 'err' | 'neutral';
}

export interface ReportRowMeta {
  tone?: 'ok' | 'warn' | 'err' | 'info';
}

export interface ReportPayload {
  titleAr: string;
  subtitleAr: string;
  kpis: ReportKpi[];
  columns: { key: string; labelAr: string; type?: 'text' | 'number' | 'currency' | 'status' }[];
  rows: Record<string, string | number>[];
  rowMeta?: ReportRowMeta[];
  totals?: Record<string, string | number>;
}

export interface ExportResult {
  saved: boolean;
  filePath?: string;
}
