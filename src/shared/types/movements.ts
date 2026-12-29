import type { CreateBoardPayload, CreateColorPayload } from './inventory';

export type CutMode = 'whole' | 'meters' | '1d' | '2d';
export type CutDirection = 'length_first' | 'width_first';
export type OutType = 'sale' | 'workshop';
export type PricingSource = 'meter_1d' | 'sqm_2d' | 'whole_board' | 'manual';

export interface StockInRecord {
  id: number;
  movementCode: string;
  movementDate: string;
  invoiceNumber: string | null;
  boardId: number;
  boardName: string;
  boardSku: string;
  variantId?: number | null;
  variantName?: string | null;
  variantHex?: string | null;
  supplierId: number | null;
  supplierName: string;
  qty: number;
  metersQty?: number | null;
  cost: number;
  sellingPrice: number;
  pricePerMeter1d: number | null;
  pricePerSqm2d: number | null;
  totalCost: number;
  batchNumber: string | null;
  notes: string | null;
  createdBy: number | null;
  createdByName: string;
  createdAt: string;
}

export interface StockInVariantEntry {
  variantId?: number | null;
  variantName?: string;
  colorId?: number | null;
  newColor?: CreateColorPayload;
  qty?: number;
  metersQty?: number;
}

export interface CreateStockInPayload {
  movementDate: string;
  invoiceNumber?: string;
  boardId?: number;
  variantId?: number | null;
  variantName?: string;
  variants?: StockInVariantEntry[];
  newBoard?: CreateBoardPayload;
  newColor?: CreateColorPayload;
  supplierId: number | null;
  qty: number;
  metersQty?: number;
  cost: number;
  sellingPrice: number;
  pricePerMeter1d?: number | null;
  pricePerSqm2d?: number | null;
  batchNumber?: string;
  notes?: string;
}

export interface StockOutRecord {
  id: number;
  movementCode: string;
  movementDate: string;
  invoiceOrWoNumber: string | null;
  boardId: number;
  boardName: string;
  boardSku: string;
  variantId?: number | null;
  variantName?: string | null;
  variantHex?: string | null;
  clientId: number | null;
  clientName: string;
  outType: OutType;
  isPartial: boolean;
  cutMode: CutMode;
  cutLengthCm: number | null;
  cutWidthCm: number | null;
  sourcePieceId: number | null;
  createdPieceIdsJson: string | null;
  qty: number;
  metersQty?: number | null;
  unitPrice: number;
  totalPrice: number;
  pricingSource: PricingSource;
  notes: string | null;
  createdBy: number | null;
  createdByName: string;
  createdAt: string;
}

export interface CreateStockOutPayload {
  movementDate: string;
  invoiceOrWoNumber?: string;
  boardId: number;
  variantId?: number | null;
  clientId: number | null;
  outType: OutType;
  cutMode: CutMode;
  wholeQtyToSell: number;
  wholeUnitPrice?: number;
  metersToDeduct?: number;
  sourcePieceId?: number | null;
  cutLengthCm?: number;
  cutWidthCm?: number;
  cutDirection?: CutDirection;
  markRemainderScrap?: boolean;
  manualPiecePrice?: number;
  notes?: string;
}

export interface UpdateStockInPayload {
  id: number;
  movementCode?: string;
  movementDate?: string;
  invoiceNumber?: string | null;
  boardId?: number;
  supplierId?: number | null;
  qty?: number;
  cost?: number;
  sellingPrice?: number;
  pricePerMeter1d?: number | null;
  pricePerSqm2d?: number | null;
  totalCost?: number;
  batchNumber?: string | null;
  notes?: string | null;
}

export interface UpdateStockInGroupPayload {
  movementDate?: string;
  invoiceNumber: string;
  batchNumber: string;
  boardId?: number;
  supplierId?: number | null;
  cost?: number;
  sellingPrice?: number;
  pricePerMeter1d?: number | null;
  pricePerSqm2d?: number | null;
  notes?: string | null;
  lines: { id: number; qty: number }[];
}

export interface UpdateStockOutPayload {
  id: number;
  movementCode?: string;
  movementDate?: string;
  invoiceOrWoNumber?: string | null;
  boardId?: number;
  clientId?: number | null;
  outType?: OutType;
  cutMode?: CutMode;
  cutLengthCm?: number | null;
  cutWidthCm?: number | null;
  qty?: number;
  unitPrice?: number;
  totalPrice?: number;
  notes?: string | null;
}

export type OperationTarget =
  | { kind: 'in'; record: StockInRecord; groupRecords?: StockInRecord[] }
  | { kind: 'out'; record: StockOutRecord };

export interface BoardHistoryEntry {
  kind: 'stock_in' | 'stock_out';
  id: number;
  movementCode: string;
  movementDate: string;
  partyName: string;
  qty: number;
  isPartial: boolean;
  cutMode?: CutMode;
  cutLengthCm?: number | null;
  cutWidthCm?: number | null;
  amount: number;
  notes: string | null;
}
