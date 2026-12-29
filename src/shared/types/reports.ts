import type { BoardWithStock, MaterialType, StockStatus } from './inventory';
import type { StockInRecord, StockOutRecord } from './movements';

export interface CategorySummaryRow {
  categoryId: number | null;
  categoryName: string;
  skuCount: number;
  wholeBoards: number;
  partialPieces: number;
  inventoryValue: number;
  sellingValue: number;
}

export interface BoardSaleEvent {
  date: string;
  boardId: number;
  skuCode: string;
  name: string;
  revenue: number;
  cost: number;
  profit: number;
  qtySold: number;
}

export interface MonthlyMovementRow {
  month: string;
  totalInQty: number;
  totalOutQty: number;
  totalInValue: number;
  totalOutValue: number;
}

export interface CashflowPoint {
  date: string;
  labelAr: string;
  inValue: number;
  outValue: number;
  profit: number;
  netCashflow: number;
  cumCashflow: number;
  inQty: number;
  outQty: number;
}

export interface BoardProfitRow {
  boardId: number;
  skuCode: string;
  name: string;
  revenue: number;
  cost: number;
  profit: number;
  qtySold: number;
}

export interface PartyMetricRow {
  name: string;
  totalValue: number;
  count: number;
}

export interface DashboardSummary {
  totalSkus: number;
  totalWholeBoards: number;
  totalPartialPieces: number;
  totalInventoryValue: number;
  totalInventorySellingValue: number;
  predictedInventoryProfit: number;
  predictedInventoryMarginPct: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalRevenue: number;
  totalPurchases: number;
  totalCogs: number;
  totalProfit: number;
  profitMarginPct: number;
  netCashflow: number;
  totalInQty: number;
  totalOutQty: number;
  categorySummary: CategorySummaryRow[];
  monthlyMovements: MonthlyMovementRow[];
  cashflowSeries: CashflowPoint[];
  topBoardsProfit: BoardProfitRow[];
  boardSalesEvents: BoardSaleEvent[];
  topClients: PartyMetricRow[];
  lowStockBoards: BoardWithStock[];
  recentIn: StockInRecord[];
  recentOut: StockOutRecord[];
  allIn?: StockInRecord[];
  allOut?: StockOutRecord[];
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
  | 'category_summary'
  | 'clients_summary'
  | 'suppliers_summary';

export type PartnerPresetFilter =
  | 'all'
  | 'top_value'
  | 'big_invoice'
  | 'most_frequent'
  | 'has_cuts'
  | 'high_profit'
  | 'multi_sku'
  | 'low_cost'
  | 'inactive';

export type PartnerSortBy =
  | 'total'
  | 'max_invoice'
  | 'count'
  | 'recent'
  | 'profit'
  | 'unit_cost';

export interface ClientAnalyticsRow {
  id: number;
  name: string;
  clientType: 'client' | 'project' | 'workshop';
  phone: string | null;
  email: string | null;
  notes: string | null;
  totalSpent: number;
  estimatedProfit: number;
  profitMarginPct: number;
  invoiceCount: number;
  totalQty: number;
  cutOrdersCount: number;
  maxInvoiceValue: number;
  avgInvoiceValue: number;
  lastOrderDate: string | null;
  favoriteBoardName: string | null;
  tier: 'vip' | 'active' | 'normal' | 'inactive';
}

export interface SupplierAnalyticsRow {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  totalSuppliedValue: number;
  shipmentCount: number;
  totalBoardsSupplied: number;
  linkedSkuCount: number;
  maxShipmentValue: number;
  avgShipmentValue: number;
  avgUnitCost: number;
  lastSupplyDate: string | null;
  topBoardName: string | null;
  tier: 'primary' | 'active' | 'normal' | 'inactive';
}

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
  partnerPreset?: PartnerPresetFilter;
  clientType?: 'all' | 'client' | 'project' | 'workshop';
  minInvoiceValue?: number;
  sortBy?: PartnerSortBy;
  outMode?: 'all' | 'whole' | 'cut' | 'workshop';
  minRemnantLengthCm?: number;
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
