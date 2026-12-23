export type MaterialType = 'marble' | 'wood' | 'other';

export type PatternType =
  | 'solid'
  | 'linear_grain'
  | 'light_veins'
  | 'bold_veins'
  | 'speckled_mosaic'
  | 'quartz'
  | 'dual_core'
  | 'custom_image';

export type StockStatus = 'متوفر' | 'منخفض - اطلب' | 'نفذ';
export type PieceStatus = 'partial' | 'consumed' | 'scrap';
export type ClientType = 'client' | 'project' | 'workshop';

export interface Category {
  id: number;
  name: string;
  materialType: MaterialType;
  createdAt: string;
}

export interface ColorSurface {
  id: number;
  primaryName: string;
  baseHex: string;
  patternType: PatternType;
  secondaryHex: string | null;
  accentHex: string | null;
  variantsJson: string | null;
  swatchImagePath: string | null;
  createdAt: string;
}

export interface Supplier {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  createdAt: string;
}

export interface Client {
  id: number;
  name: string;
  clientType: ClientType;
  phone: string | null;
  email: string | null;
  notes: string | null;
  createdAt: string;
}

export interface BoardCatalogItem {
  id: number;
  skuCode: string;
  name: string;
  materialType: MaterialType;
  categoryId: number | null;
  colorId: number | null;
  primarySupplierId: number | null;
  lengthCm: number;
  widthCm: number;
  thicknessCm: number;
  defaultCost: number;
  defaultSellingPrice: number;
  pricePerMeter1d: number | null;
  pricePerSqm2d: number | null;
  openingBalance: number;
  wholeQty: number;
  reorderLevel: number;
  createdAt: string;
}

export interface BoardPiece {
  id: number;
  boardId: number;
  pieceCode: string;
  originalLengthCm: number;
  originalWidthCm: number;
  remainingLengthCm: number;
  remainingWidthCm: number;
  isPartial: boolean;
  status: PieceStatus;
  parentPieceId: number | null;
  batchNumber: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BoardWithStock extends BoardCatalogItem {
  categoryName: string;
  color: ColorSurface | null;
  supplierName: string;
  partialPieces: BoardPiece[];
  partialCount: number;
  totalAvailableSqm: number;
  totalAvailableMeters1d: number;
  totalIn: number;
  totalOut: number;
  status: StockStatus;
  inventoryValue: number;
}

export interface CreateColorPayload {
  primaryName: string;
  baseHex: string;
  patternType: PatternType;
  secondaryHex?: string | null;
  accentHex?: string | null;
  variantsJson?: string | null;
  swatchImageSourcePath?: string | null;
}

export interface CreateBoardPayload {
  skuCode: string;
  name: string;
  materialType: MaterialType;
  categoryId: number | null;
  colorId: number | null;
  primarySupplierId: number | null;
  lengthCm: number;
  widthCm: number;
  thicknessCm: number;
  defaultCost: number;
  defaultSellingPrice: number;
  pricePerMeter1d?: number | null;
  pricePerSqm2d?: number | null;
  openingBalance?: number;
  reorderLevel?: number;
}
