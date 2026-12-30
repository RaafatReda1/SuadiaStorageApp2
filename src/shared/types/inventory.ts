export type MaterialType = 'marble' | 'wood' | 'other';

export type BuiltInPatternType =
  | 'solid'
  | 'linear_grain'
  | 'light_veins'
  | 'bold_veins'
  | 'speckled_mosaic'
  | 'quartz'
  | 'dual_core'
  | 'custom_image';

export type PatternType = BuiltInPatternType | (string & {});

export type CustomPatternBaseStyle =
  | 'diagonal_veins'
  | 'wavy_veins'
  | 'calacatta_crack'
  | 'cloudy_onyx'
  | 'travertine_bands'
  | 'terrazzo'
  | 'wood_rings'
  | 'fluted_slats'
  | 'herringbone'
  | 'chevron'
  | 'stripes'
  | 'dual_band'
  | 'crosshatch'
  | 'diamond_grid'
  | 'hexagon'
  | 'brick_bond'
  | 'quartz_sparkle'
  | 'dots';

export interface CustomPatternDef {
  id: string;
  nameAr: string;
  baseStyle: CustomPatternBaseStyle;
  angleDeg: number;
  density: 1 | 2 | 3;
  intensity: number;
}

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

export interface ShapeRect {
  x: number;
  y: number;
  lengthCm: number;
  widthCm: number;
  labelAr?: string;
}

export interface PieceShapeMeta {
  boardLengthCm: number;
  boardWidthCm: number;
  pieceRect: ShapeRect;
  voids: ShapeRect[];
  cutGroupId?: string;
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
  shapeMeta?: PieceShapeMeta | null;
  createdAt: string;
  updatedAt: string;
}

export interface BoardVariantStock {
  id: number;
  boardId: number;
  colorId: number | null;
  color: ColorSurface | null;
  variantName: string;
  totalMeters: number;
  reorderMeters: number;
  isLowStock: boolean;
  wholeBoardsEquiv: number;
  remainderMeters: number;
}

export interface BoardWithStock extends BoardCatalogItem {
  categoryName: string;
  color: ColorSurface | null;
  supplierName: string;
  variants: BoardVariantStock[];
  partialPieces: BoardPiece[];
  partialCount: number;
  lowStockVariantsCount: number;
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

export interface BoardVariantInput {
  id?: number;
  variantName: string;
  colorId?: number | null;
  baseHex?: string;
  totalMeters: number;
  reorderMeters?: number;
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
  variants?: BoardVariantInput[];
}
