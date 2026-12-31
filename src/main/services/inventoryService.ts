import fs from 'node:fs';
import { desc, eq } from 'drizzle-orm';
import { getLiveDb, getReadDb, getWriteDb, getWriteSqlite } from '../db/connection';
import {
  boardPieces,
  boardVariants,
  boards,
  categories,
  clients,
  colors,
  staff,
  stockIn,
  stockOut,
  suppliers,
} from '../db/schema';
import { writeAuditLog } from '../db/helpers';
import { SWATCH_PROTOCOL, copyExternalFileToSwatch } from './swatchStorageService';
import {
  adjustVariantMeters,
  ensureDefaultVariant,
  findOrCreateVariant,
  syncBoardWholeFromVariants,
} from './boardVariantHelpers';
import type {
  BoardPiece,
  BoardVariantStock,
  BoardWithStock,
  Category,
  Client,
  ClientType,
  ColorSurface,
  CreateBoardPayload,
  CreateColorPayload,
  MaterialType,
  PatternType,
  PieceShapeMeta,
  PieceStatus,
  ShapeRect,
  StockStatus,
  Supplier,
} from '../../shared/types/inventory';
import type {
  BoardHistoryEntry,
  CreateStockInPayload,
  CreateStockOutPayload,
  CutMode,
  OutType,
  PricingSource,
  StockInRecord,
  StockOutRecord,
  UpdateStockInGroupPayload,
  UpdateStockInPayload,
  UpdateStockOutPayload,
} from '../../shared/types/movements';
import type { InquiryFilter, InquiryResult } from '../../shared/types/reports';

function computeStatus(wholeQty: number, partialCount: number, totalMeters: number, reorderMeters: number): StockStatus {
  if (wholeQty + partialCount <= 0 && totalMeters <= 0.01) return 'نفذ';
  if (totalMeters <= reorderMeters + 1e-6) return 'منخفض - اطلب';
  return 'متوفر';
}

function mapVariant(
  row: typeof boardVariants.$inferSelect,
  boardLengthCm: number,
  boardReorderLevel: number,
  colorMap: Map<number, ColorSurface>,
): BoardVariantStock {
  const singleM = boardLengthCm / 100;
  const totalMeters = Number(Math.max(0, row.totalMeters).toFixed(2));
  const reorderMeters = Number(Math.max(0, row.reorderLevelMeters ?? boardReorderLevel ?? 5).toFixed(2));
  const isLowStock = totalMeters <= reorderMeters + 1e-6;
  const wholeBoardsEquiv = singleM > 0 ? Math.floor((totalMeters + 1e-6) / singleM) : 0;
  const remainderMeters = singleM > 0 ? Number(Math.max(0, totalMeters - wholeBoardsEquiv * singleM).toFixed(2)) : totalMeters;
  return {
    id: row.id,
    boardId: row.boardId,
    colorId: row.colorId,
    color: row.colorId ? colorMap.get(row.colorId) ?? null : null,
    variantName: row.variantName,
    totalMeters,
    reorderMeters,
    isLowStock,
    wholeBoardsEquiv,
    remainderMeters,
  };
}

function parseShapeMeta(raw: string | null): PieceShapeMeta | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PieceShapeMeta;
  } catch {
    return null;
  }
}

function mapPiece(row: typeof boardPieces.$inferSelect): BoardPiece {
  return {
    id: row.id,
    boardId: row.boardId,
    pieceCode: row.pieceCode,
    originalLengthCm: row.originalLengthCm,
    originalWidthCm: row.originalWidthCm,
    remainingLengthCm: row.remainingLengthCm,
    remainingWidthCm: row.remainingWidthCm,
    isPartial: row.isPartial === 1,
    status: row.status as PieceStatus,
    parentPieceId: row.parentPieceId,
    batchNumber: row.batchNumber,
    notes: row.notes,
    shapeMeta: parseShapeMeta(row.shapeJson),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapColor(row: typeof colors.$inferSelect): ColorSurface {
  return {
    id: row.id,
    primaryName: row.primaryName,
    baseHex: row.baseHex,
    patternType: row.patternType as PatternType,
    secondaryHex: row.secondaryHex,
    accentHex: row.accentHex,
    variantsJson: row.variantsJson,
    swatchImagePath: row.swatchImagePath,
    createdAt: row.createdAt,
  };
}

function normArSearch(s: string): string {
  return s
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '')
    .trim();
}

function generateMovementCode(prefix: 'IN' | 'OUT', table: 'in' | 'out'): string {
  const db = getWriteDb();
  const rows =
    table === 'in'
      ? db.select({ id: stockIn.id, code: stockIn.movementCode }).from(stockIn).all()
      : db.select({ id: stockOut.id, code: stockOut.movementCode }).from(stockOut).all();
  const used = new Set(rows.map((r) => r.code.toUpperCase()));
  let num = rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
  while (used.has(`${prefix}-${String(num).padStart(3, '0')}`.toUpperCase())) num += 1;
  return `${prefix}-${String(num).padStart(3, '0')}`;
}

function generatePieceCode(boardSku: string): string {
  const suffix = `${Date.now().toString(36).slice(-4)}${Math.floor(Math.random() * 90 + 10)}`;
  return `P-${boardSku}-${suffix}`.toUpperCase();
}

export function listBoards(): BoardWithStock[] {
  const db = getReadDb();
  const allBoards = db.select().from(boards).all();
  const allCats = db.select().from(categories).all();
  const allColors = db.select().from(colors).all();
  const allSups = db.select().from(suppliers).all();
  const allVariants = db.select().from(boardVariants).all();
  const allPieces = db.select().from(boardPieces).all();
  const allIn = db.select().from(stockIn).all();
  const allOut = db.select().from(stockOut).all();

  const catMap = new Map(allCats.map((c) => [c.id, c.name]));
  const colorMap = new Map(allColors.map((c) => [c.id, mapColor(c)]));
  const supMap = new Map(allSups.map((s) => [s.id, s.name]));

  return allBoards.map((b) => {
    const partialPieces = allPieces
      .filter((p) => p.boardId === b.id && p.status === 'partial')
      .map(mapPiece);
    const variants = allVariants
      .filter((v) => v.boardId === b.id)
      .map((v) => mapVariant(v, b.lengthCm, b.reorderLevel, colorMap));
    const totalIn = allIn
      .filter((r) => r.boardId === b.id)
      .reduce((acc, r) => acc + r.qty, 0);
    const totalOut = allOut
      .filter((r) => r.boardId === b.id)
      .reduce((acc, r) => acc + r.qty, 0);
    const singleLengthM = b.lengthCm / 100;
    const wholeAreaSqm = (b.lengthCm * b.widthCm) / 10000;
    const partialAreaSqm = partialPieces.reduce(
      (acc, p) => acc + (p.remainingLengthCm * p.remainingWidthCm) / 10000,
      0,
    );
    const partialMeters = partialPieces.reduce(
      (acc, p) => acc + p.remainingLengthCm / 100,
      0,
    );
    const variantMetersSum = variants.reduce((acc, v) => acc + v.totalMeters, 0);
    const wholeQtyComputed =
      variants.length > 0
        ? variants.reduce((acc, v) => acc + v.wholeBoardsEquiv, 0)
        : b.wholeQty;
    const totalAvailableMeters1d =
      variants.length > 0
        ? Number(variantMetersSum.toFixed(2))
        : Number((b.wholeQty * singleLengthM + partialMeters).toFixed(2));
    const totalAvailableSqm =
      variants.length > 0
        ? Number(((variantMetersSum * b.widthCm) / 100 + partialAreaSqm).toFixed(2))
        : Number((b.wholeQty * wholeAreaSqm + partialAreaSqm).toFixed(2));
    const inventoryValue =
      singleLengthM > 0
        ? Number(((totalAvailableMeters1d / singleLengthM) * b.defaultCost).toFixed(2))
        : Number((wholeQtyComputed * b.defaultCost).toFixed(2));
    const baseColor = b.colorId ? colorMap.get(b.colorId) ?? null : null;
    const sameNamedPhoto = baseColor && baseColor.patternType !== 'custom_image'
      ? variants.find((v) => v.color?.patternType === 'custom_image' && v.color.swatchImagePath && normArSearch(v.variantName) === normArSearch(baseColor.primaryName))?.color ?? null
      : null;
    return {
      ...b,
      wholeQty: wholeQtyComputed,
      materialType: b.materialType as MaterialType,
      categoryName: b.categoryId ? catMap.get(b.categoryId) ?? 'غير مصنف' : 'غير مصنف',
      color: sameNamedPhoto ?? baseColor ?? variants[0]?.color ?? null,
      supplierName: b.primarySupplierId
        ? supMap.get(b.primarySupplierId) ?? 'غير محدد'
        : 'غير محدد',
      variants,
      partialPieces,
      partialCount: partialPieces.length,
      lowStockVariantsCount: variants.filter((v) => v.isLowStock).length,
      totalAvailableSqm,
      totalAvailableMeters1d,
      totalIn,
      totalOut,
      status: computeStatus(wholeQtyComputed, partialPieces.length, totalAvailableMeters1d, b.reorderLevel),
      inventoryValue,
    };
  });
}

export function queryInventory(filter: InquiryFilter): InquiryResult {
  const all = listBoards();
  const q = normArSearch(filter.text ?? '');

  const filtered = all.filter((b) => {
    if (
      filter.materialType &&
      filter.materialType !== 'all' &&
      b.materialType !== filter.materialType
    ) {
      return false;
    }
    if (
      filter.categoryId &&
      filter.categoryId !== 'all' &&
      b.categoryId !== filter.categoryId
    ) {
      return false;
    }
    if (filter.status && filter.status !== 'all' && b.status !== filter.status) {
      return false;
    }
    if (q) {
      const hay = normArSearch([
        b.skuCode,
        b.name,
        b.categoryName,
        b.supplierName,
        b.color?.primaryName ?? '',
        b.color?.patternType ?? '',
        ...b.variants.map((v) => v.variantName),
        ...b.partialPieces.map((p) => p.pieceCode),
        b.materialType === 'marble' ? 'رخام' : 'خشب',
      ].join(' '));
      const tokens = q.split(/\s+/).filter(Boolean);
      const matchesAll = tokens.every((t) => hay.includes(t));
      if (!matchesAll) return false;
    }
    const minL = filter.minLengthCm ?? 0;
    const minW = filter.minWidthCm ?? 0;
    const hasQualifyingWhole =
      (b.wholeQty > 0 && b.lengthCm >= minL && b.widthCm >= minW) ||
      b.variants.some((v) => v.totalMeters * 100 >= minL && b.widthCm >= minW);
    const hasQualifyingPartial = b.partialPieces.some(
      (p) => p.remainingLengthCm >= minL && p.remainingWidthCm >= minW,
    );

    if (filter.stockKind === 'whole') return hasQualifyingWhole;
    if (filter.stockKind === 'partial') return hasQualifyingPartial;
    if (minL > 0 || minW > 0) return hasQualifyingWhole || hasQualifyingPartial;
    return true;
  });

  const totalWholeBoards = filtered.reduce((s, b) => s + b.wholeQty, 0);
  const totalPartialPieces = filtered.reduce((s, b) => s + b.partialCount, 0);
  const totalMeters1d = Number(
    filtered.reduce((s, b) => s + b.totalAvailableMeters1d, 0).toFixed(2),
  );
  const totalSqm = Number(
    filtered.reduce((s, b) => s + b.totalAvailableSqm, 0).toFixed(2),
  );
  const totalValue = Number(
    filtered.reduce((s, b) => s + b.inventoryValue, 0).toFixed(2),
  );

  const summaryAr =
    filtered.length === 0
      ? 'لا توجد ألواح مطابقة لشروط البحث الحالية'
      : `متوفر ${totalWholeBoards} لوح كامل و ${totalPartialPieces} بواقي مقصوصة عبر ${filtered.length} صنف — إجمالي ${totalMeters1d} م طولي (${totalSqm} م²)`;

  return {
    boards: filtered,
    totalWholeBoards,
    totalPartialPieces,
    totalMeters1d,
    totalSqm,
    totalValue,
    summaryAr,
  };
}

export function getBoardHistory(boardId: number): {
  entries: BoardHistoryEntry[];
  pieces: BoardPiece[];
} {
  const db = getReadDb();
  const supMap = new Map(db.select().from(suppliers).all().map((s) => [s.id, s.name]));
  const cliMap = new Map(db.select().from(clients).all().map((c) => [c.id, c.name]));

  const ins = db.select().from(stockIn).where(eq(stockIn.boardId, boardId)).all();
  const outs = db.select().from(stockOut).where(eq(stockOut.boardId, boardId)).all();
  const pieces = db
    .select()
    .from(boardPieces)
    .where(eq(boardPieces.boardId, boardId))
    .orderBy(desc(boardPieces.id))
    .all()
    .map(mapPiece);

  const entries: BoardHistoryEntry[] = [
    ...ins.map((r) => ({
      kind: 'stock_in' as const,
      id: r.id,
      movementCode: r.movementCode,
      movementDate: r.movementDate,
      partyName: r.supplierId ? supMap.get(r.supplierId) ?? 'غير محدد' : 'غير محدد',
      qty: r.qty,
      isPartial: false,
      amount: r.totalCost,
      notes: r.notes,
    })),
    ...outs.map((r) => ({
      kind: 'stock_out' as const,
      id: r.id,
      movementCode: r.movementCode,
      movementDate: r.movementDate,
      partyName: r.clientId ? cliMap.get(r.clientId) ?? 'عميل' : 'عميل',
      qty: r.qty,
      isPartial: r.isPartial === 1,
      cutMode: r.cutMode as CutMode,
      cutLengthCm: r.cutLengthCm,
      cutWidthCm: r.cutWidthCm,
      amount: r.totalPrice,
      notes: r.notes,
    })),
  ].sort((a, b) => b.movementDate.localeCompare(a.movementDate) || b.id - a.id);

  return { entries, pieces };
}

export function listCategories(): Category[] {
  return getReadDb()
    .select()
    .from(categories)
    .all()
    .map((c) => ({ ...c, materialType: c.materialType as MaterialType }));
}

export function createCategory(name: string, materialType: MaterialType): Category {
  const db = getWriteDb();
  const clean = name.trim();
  if (!clean) throw new Error('يرجى إدخال اسم الفئة');
  const inserted = db
    .insert(categories)
    .values({ name: clean, materialType })
    .returning()
    .get();
  return { ...inserted, materialType: inserted.materialType as MaterialType };
}

export function listColors(): ColorSurface[] {
  return getReadDb().select().from(colors).all().map(mapColor);
}

export function createColor(
  payload: CreateColorPayload,
  swatchesDir: string,
): ColorSurface {
  const db = getWriteDb();
  const cleanName = payload.primaryName.trim();
  let savedPath: string | null = null;
  const src = payload.swatchImageSourcePath?.trim();
  if (src) {
    if (src.startsWith(`${SWATCH_PROTOCOL}://`)) {
      savedPath = src;
    } else if (fs.existsSync(src)) {
      savedPath = copyExternalFileToSwatch(src, swatchesDir);
    }
  }
  const existing = db
    .select()
    .from(colors)
    .all()
    .find((c) => normArSearch(c.primaryName) === normArSearch(cleanName));
  if (existing) {
    const updated = db
      .update(colors)
      .set({
        baseHex: payload.baseHex || existing.baseHex,
        patternType: payload.patternType || existing.patternType,
        secondaryHex: payload.secondaryHex !== undefined ? payload.secondaryHex : existing.secondaryHex,
        accentHex: payload.accentHex !== undefined ? payload.accentHex : existing.accentHex,
        variantsJson: payload.variantsJson !== undefined ? payload.variantsJson : existing.variantsJson,
        swatchImagePath: savedPath ?? (payload.patternType === 'custom_image' ? existing.swatchImagePath : null),
      })
      .where(eq(colors.id, existing.id))
      .returning()
      .get();
    return mapColor(updated);
  }
  const row = db
    .insert(colors)
    .values({
      primaryName: cleanName,
      baseHex: payload.baseHex,
      patternType: payload.patternType,
      secondaryHex: payload.secondaryHex ?? null,
      accentHex: payload.accentHex ?? null,
      variantsJson: payload.variantsJson ?? null,
      swatchImagePath: savedPath,
    })
    .returning()
    .get();
  return mapColor(row);
}

export function listSuppliers(): Supplier[] {
  return getReadDb().select().from(suppliers).all();
}

export function createSupplier(data: {
  name: string;
  phone?: string;
  email?: string;
  notes?: string;
}): Supplier {
  const clean = data.name.trim();
  if (!clean) throw new Error('يرجى إدخال اسم المورد');
  return getWriteDb()
    .insert(suppliers)
    .values({
      name: clean,
      phone: data.phone || null,
      email: data.email || null,
      notes: data.notes || null,
    })
    .returning()
    .get();
}

export function listClients(): Client[] {
  return getReadDb()
    .select()
    .from(clients)
    .all()
    .map((c) => ({ ...c, clientType: c.clientType as ClientType }));
}

export function createClient(data: {
  name: string;
  clientType: ClientType;
  phone?: string;
  email?: string;
  notes?: string;
}): Client {
  const clean = data.name.trim();
  if (!clean) throw new Error('يرجى إدخال اسم العميل أو المشروع');
  const row = getWriteDb()
    .insert(clients)
    .values({
      name: clean,
      clientType: data.clientType,
      phone: data.phone || null,
      email: data.email || null,
      notes: data.notes || null,
    })
    .returning()
    .get();
  return { ...row, clientType: row.clientType as ClientType };
}

function applyBoardVariantsInput(
  db: ReturnType<typeof getWriteDb>,
  sqlite: ReturnType<typeof getWriteSqlite>,
  boardId: number,
  variantsInput: import('../../shared/types/inventory').BoardVariantInput[],
): void {
  const existing = db.select().from(boardVariants).where(eq(boardVariants.boardId, boardId)).all();
  const allColors = db.select().from(colors).all();
  const keepIds = new Set(variantsInput.map((v) => v.id).filter((x): x is number => typeof x === 'number' && x > 0));

  for (const old of existing) {
    if (!keepIds.has(old.id)) {
      sqlite.prepare('UPDATE stock_in SET variant_id = NULL WHERE variant_id = ?').run(old.id);
      sqlite.prepare('UPDATE stock_out SET variant_id = NULL WHERE variant_id = ?').run(old.id);
      db.delete(boardVariants).where(eq(boardVariants.id, old.id)).run();
    }
  }

  const parentReorder =
    db.select({ reorderLevel: boards.reorderLevel }).from(boards).where(eq(boards.id, boardId)).get()?.reorderLevel ?? 5;
  for (const item of variantsInput) {
    const cleanName = item.variantName.trim();
    if (!cleanName) continue;
    const meters = Math.max(0, Number((Number(item.totalMeters) || 0).toFixed(2)));
    const reorder = Math.max(0, Number((Number(item.reorderMeters ?? parentReorder) || 0).toFixed(2)));
    let colId = item.colorId ?? null;
    if (!colId) {
      const matched = allColors.find((c) => normArSearch(c.primaryName) === normArSearch(cleanName));
      if (matched) {
        colId = matched.id;
      } else {
        const created = db
          .insert(colors)
          .values({ primaryName: cleanName, baseHex: item.baseHex && /^#[0-9a-f]{6}$/i.test(item.baseHex) ? item.baseHex : '#d8dad3', patternType: 'solid' })
          .returning()
          .get();
        allColors.push(created);
        colId = created.id;
      }
    } else if (item.baseHex && /^#[0-9a-f]{6}$/i.test(item.baseHex)) {
      db.update(colors).set({ baseHex: item.baseHex }).where(eq(colors.id, colId)).run();
    }
    if (item.id && keepIds.has(item.id)) {
      db.update(boardVariants)
        .set({ variantName: cleanName, colorId: colId, totalMeters: meters, reorderLevelMeters: reorder, updatedAt: new Date().toISOString() })
        .where(eq(boardVariants.id, item.id))
        .run();
    } else {
      db.insert(boardVariants)
        .values({ boardId, colorId: colId, variantName: cleanName, totalMeters: meters, reorderLevelMeters: reorder })
        .run();
    }
  }
  syncBoardWholeFromVariants(db, boardId);
}

export function createBoard(
  payload: CreateBoardPayload,
  staffId: number | null,
): BoardWithStock {
  if (!payload.skuCode?.trim() || !payload.name?.trim()) {
    throw new Error('كود الصنف واسم الصنف مطلوبان');
  }
  if ((payload.lengthCm ?? 0) <= 0 || (payload.widthCm ?? 0) <= 0) {
    throw new Error('الطول والعرض يجب أن يكونا أكبر من صفر');
  }
  if (!Number.isFinite(payload.defaultCost) || payload.defaultCost < 0) {
    throw new Error('سعر التكلفة لا يمكن أن يكون سالباً');
  }
  const effSell = payload.defaultSellingPrice > 0
    ? payload.defaultSellingPrice
    : (payload.pricePerMeter1d && payload.pricePerMeter1d > 0 ? Number((payload.pricePerMeter1d * (payload.lengthCm / 100)).toFixed(2)) : 0);
  if (effSell < 0) {
    throw new Error('سعر البيع لا يمكن أن يكون سالباً');
  }
  const db = getWriteDb();
  const sqlite = getWriteSqlite();
  let createdId = 0;

  sqlite.transaction(() => {
    const inserted = db
      .insert(boards)
      .values({
        skuCode: payload.skuCode.trim().toUpperCase(),
        name: payload.name.trim(),
        materialType: payload.materialType,
        categoryId: payload.categoryId,
        colorId: payload.colorId,
        primarySupplierId: payload.primarySupplierId,
        lengthCm: payload.lengthCm,
        widthCm: payload.widthCm,
        thicknessCm: payload.thicknessCm,
        defaultCost: payload.defaultCost,
        defaultSellingPrice: effSell,
        pricePerMeter1d: payload.pricePerMeter1d ?? null,
        pricePerSqm2d: payload.pricePerSqm2d ?? null,
        openingBalance: payload.openingBalance ?? 0,
        wholeQty: payload.openingBalance ?? 0,
        reorderLevel: payload.reorderLevel ?? 5,
      })
      .returning()
      .get();
    createdId = inserted.id;

    if (payload.variants && payload.variants.some((v) => v.variantName.trim())) {
      applyBoardVariantsInput(db, sqlite, inserted.id, payload.variants);
    } else {
      ensureDefaultVariant(db, inserted.id);
    }

    writeAuditLog({
      staffId,
      action: 'board_create',
      entityType: 'boards',
      entityId: inserted.id,
      summaryAr: `إضافة صنف جديد: ${inserted.name} (${inserted.skuCode})`,
    });
  })();

  const found = listBoards().find((b) => b.id === createdId);
  if (!found) throw new Error('تعذر تحميل الصنف بعد إنشائه');
  return found;
}

export function updateBoard(
  id: number,
  payload: Partial<CreateBoardPayload>,
  staffId: number | null,
): BoardWithStock {
  const db = getWriteDb();
  const sqlite = getWriteSqlite();
  const updates: Partial<typeof boards.$inferInsert> = {};
  if (payload.skuCode !== undefined) updates.skuCode = payload.skuCode.trim().toUpperCase();
  if (payload.name !== undefined) updates.name = payload.name.trim();
  if (payload.materialType !== undefined) updates.materialType = payload.materialType;
  if (payload.categoryId !== undefined) updates.categoryId = payload.categoryId;
  if (payload.colorId !== undefined) updates.colorId = payload.colorId;
  if (payload.primarySupplierId !== undefined) updates.primarySupplierId = payload.primarySupplierId;
  if (payload.lengthCm !== undefined) updates.lengthCm = payload.lengthCm;
  if (payload.widthCm !== undefined) updates.widthCm = payload.widthCm;
  if (payload.thicknessCm !== undefined) updates.thicknessCm = payload.thicknessCm;
  if (payload.defaultCost !== undefined) updates.defaultCost = payload.defaultCost;
  if (payload.defaultSellingPrice !== undefined) updates.defaultSellingPrice = payload.defaultSellingPrice;
  if (payload.pricePerMeter1d !== undefined) updates.pricePerMeter1d = payload.pricePerMeter1d;
  if (payload.pricePerSqm2d !== undefined) updates.pricePerSqm2d = payload.pricePerSqm2d;
  if (payload.reorderLevel !== undefined) updates.reorderLevel = payload.reorderLevel;

  sqlite.transaction(() => {
    if (Object.keys(updates).length > 0) {
      db.update(boards).set(updates).where(eq(boards.id, id)).run();
    }
    if (payload.variants !== undefined) {
      applyBoardVariantsInput(db, sqlite, id, payload.variants);
    } else if (payload.lengthCm !== undefined) {
      syncBoardWholeFromVariants(db, id);
    }
    writeAuditLog({
      staffId,
      action: 'board_update',
      entityType: 'boards',
      entityId: id,
      summaryAr: `تعديل بيانات الصنف رقم ${id}`,
    });
  })();
  const found = listBoards().find((b) => b.id === id);
  if (!found) throw new Error('الصنف غير موجود');
  return found;
}

export function markPieceScrap(pieceId: number, staffId: number | null): void {
  const db = getWriteDb();
  db.update(boardPieces)
    .set({ status: 'scrap', updatedAt: new Date().toISOString() })
    .where(eq(boardPieces.id, pieceId))
    .run();
  writeAuditLog({
    staffId,
    action: 'piece_scrap',
    entityType: 'board_pieces',
    entityId: pieceId,
    summaryAr: `تحويل الباقي رقم ${pieceId} إلى هالك`,
  });
}

export function listStockIn(): StockInRecord[] {
  const db = getReadDb();
  const rows = db.select().from(stockIn).orderBy(desc(stockIn.movementDate), desc(stockIn.id)).all();
  const boardMap = new Map(db.select().from(boards).all().map((b) => [b.id, b]));
  const varMap = new Map(db.select().from(boardVariants).all().map((v) => [v.id, v]));
  const colorMap = new Map(db.select().from(colors).all().map((c) => [c.id, c.baseHex]));
  const supMap = new Map(db.select().from(suppliers).all().map((s) => [s.id, s.name]));
  const staffMap = new Map(getLiveDb().select().from(staff).all().map((u) => [u.id, u.fullName]));

  return rows.map((r) => {
    const b = boardMap.get(r.boardId);
    const v = r.variantId ? varMap.get(r.variantId) : undefined;
    const vHex = v?.colorId ? colorMap.get(v.colorId) : b?.colorId ? colorMap.get(b.colorId) : undefined;
    return {
      ...r,
      boardName: b?.name ?? 'صنف محذوف',
      boardSku: b?.skuCode ?? '',
      variantName: v?.variantName ?? null,
      variantHex: vHex ?? null,
      supplierName: r.supplierId ? supMap.get(r.supplierId) ?? 'غير محدد' : 'غير محدد',
      createdByName: r.createdBy ? staffMap.get(r.createdBy) ?? 'النظام' : 'النظام',
    };
  });
}

export function recordStockIn(
  payload: CreateStockInPayload,
  staffId: number | null,
  swatchesDir: string,
): StockInRecord {
  const db = getWriteDb();
  const sqlite = getWriteSqlite();

  const entries = payload.variants && payload.variants.length > 0
    ? payload.variants
    : [{
        variantId: payload.variantId ?? null,
        variantName: payload.variantName,
        colorId: payload.newBoard?.colorId ?? null,
        newColor: payload.newColor,
        qty: payload.qty,
        metersQty: payload.metersQty,
      }];

  if (entries.every((e) => (e.qty ?? 0) <= 0 && (e.metersQty ?? 0) <= 0)) {
    throw new Error('يجب أن تكون الكمية الواردة أكبر من صفر');
  }
  if (!payload.movementDate?.trim() || !payload.invoiceNumber?.trim() || !payload.batchNumber?.trim()) {
    throw new Error('تاريخ التوريد ورقم الفاتورة ورقم التشغيلة مطلوبة لإتمام حركة الوارد');
  }
  if (!payload.supplierId) {
    throw new Error('يرجى اختيار المورد أو إضافته لإتمام حركة الوارد');
  }
  if (!Number.isFinite(payload.cost) || payload.cost < 0) {
    throw new Error('تكلفة اللوح لا يمكن أن تكون سالبة');
  }

  let createdRecordId = 0;

  sqlite.transaction(() => {
    let targetBoardId = payload.boardId;

    if (!targetBoardId && payload.newBoard) {
      let colorId = payload.newBoard.colorId;
      const firstColor = entries[0]?.newColor ?? payload.newColor;
      if (!colorId && firstColor) {
        const createdColor = createColor(firstColor, swatchesDir);
        colorId = createdColor.id;
      }
      const createdBoard = db
        .insert(boards)
        .values({
          skuCode: payload.newBoard.skuCode.trim().toUpperCase(),
          name: payload.newBoard.name.trim(),
          materialType: payload.newBoard.materialType,
          categoryId: payload.newBoard.categoryId,
          colorId,
          primarySupplierId: payload.supplierId ?? payload.newBoard.primarySupplierId,
          lengthCm: payload.newBoard.lengthCm,
          widthCm: payload.newBoard.widthCm,
          thicknessCm: payload.newBoard.thicknessCm,
          defaultCost: payload.cost,
          defaultSellingPrice: payload.sellingPrice,
          pricePerMeter1d: payload.pricePerMeter1d ?? payload.newBoard.pricePerMeter1d ?? null,
          pricePerSqm2d: payload.pricePerSqm2d ?? payload.newBoard.pricePerSqm2d ?? null,
          openingBalance: 0,
          wholeQty: 0,
          reorderLevel: payload.newBoard.reorderLevel ?? 5,
        })
        .returning()
        .get();
      targetBoardId = createdBoard.id;
    }

    if (!targetBoardId) {
      throw new Error('يرجى اختيار صنف أو إنشاء صنف جديد');
    }

    const boardRow = db.select().from(boards).where(eq(boards.id, targetBoardId)).get();
    if (!boardRow) throw new Error('الصنف المختار غير موجود');
    const singleM = boardRow.lengthCm / 100;
    const effSellIn = payload.sellingPrice > 0
      ? payload.sellingPrice
      : (payload.pricePerMeter1d && payload.pricePerMeter1d > 0 && singleM > 0 ? Number((payload.pricePerMeter1d * singleM).toFixed(2)) : boardRow.defaultSellingPrice);
    if (effSellIn < 0) {
      throw new Error('سعر البيع لا يمكن أن يكون سالباً');
    }
    const baseOpCode = generateMovementCode('IN', 'in');
    let lineIndex = 0;

    for (const entry of entries) {
      const metersAdded = entry.metersQty && entry.metersQty > 0
        ? Number(entry.metersQty.toFixed(2))
        : Number(((entry.qty ?? 0) * singleM).toFixed(2));
      if (metersAdded <= 0) continue;

      lineIndex += 1;
      const qtyBoards = entry.qty && entry.qty > 0
        ? Math.round(entry.qty)
        : Math.max(1, Math.round(metersAdded / (singleM || 1)));

      const variant = findOrCreateVariant(db, {
        boardId: targetBoardId,
        variantId: entry.variantId,
        variantName: entry.variantName,
        colorId: entry.colorId ?? (entries[0] === entry ? boardRow.colorId : null),
        newColor: entry.newColor,
        createColorFn: createColor,
        swatchesDir,
      });

      adjustVariantMeters(db, variant.id, metersAdded);

      const moveCode = lineIndex === 1 ? baseOpCode : `${baseOpCode}-${lineIndex}`;
      const totalCost = entry.metersQty && entry.metersQty > 0 && singleM > 0
        ? Number(((metersAdded / singleM) * payload.cost).toFixed(2))
        : Number((qtyBoards * payload.cost).toFixed(2));

      const inserted = db
        .insert(stockIn)
        .values({
          movementCode: moveCode,
          movementDate: payload.movementDate,
          invoiceNumber: payload.invoiceNumber?.trim() || null,
          boardId: targetBoardId,
          variantId: variant.id,
          supplierId: payload.supplierId,
          qty: qtyBoards,
          metersQty: metersAdded,
          cost: payload.cost,
          sellingPrice: payload.sellingPrice,
          pricePerMeter1d: payload.pricePerMeter1d ?? null,
          pricePerSqm2d: payload.pricePerSqm2d ?? null,
          totalCost,
          batchNumber: payload.batchNumber?.trim() || null,
          notes: payload.notes?.trim() || null,
          createdBy: staffId,
        })
        .returning()
        .get();

      if (!createdRecordId) createdRecordId = inserted.id;
      writeAuditLog({
        staffId,
        action: 'stock_in',
        entityType: 'stock_in',
        entityId: inserted.id,
        summaryAr: `توريد ${metersAdded} م (${qtyBoards} لوح) لون «${variant.variantName}» من ${boardRow.name} (${inserted.movementCode})`,
      });
    }

    syncBoardWholeFromVariants(db, targetBoardId);

    const effectiveSell = payload.sellingPrice > 0 ? payload.sellingPrice : boardRow.defaultSellingPrice;
    const derived1d = effectiveSell > 0 && singleM > 0 ? Number((effectiveSell / singleM).toFixed(2)) : null;
    const boardUpdates: Partial<typeof boards.$inferInsert> = {
      defaultCost: payload.cost > 0 ? payload.cost : boardRow.defaultCost,
      defaultSellingPrice: effectiveSell,
    };
    if (payload.pricePerMeter1d !== undefined && payload.pricePerMeter1d !== null) {
      boardUpdates.pricePerMeter1d = payload.pricePerMeter1d;
    } else if (boardRow.pricePerMeter1d === null && derived1d !== null) {
      boardUpdates.pricePerMeter1d = derived1d;
    }
    if (payload.pricePerSqm2d !== undefined && payload.pricePerSqm2d !== null) {
      boardUpdates.pricePerSqm2d = payload.pricePerSqm2d;
    }
    if (payload.supplierId && !boardRow.primarySupplierId) {
      boardUpdates.primarySupplierId = payload.supplierId;
    }

    db.update(boards).set(boardUpdates).where(eq(boards.id, targetBoardId)).run();
  })();

  const found = listStockIn().find((r) => r.id === createdRecordId);
  if (!found) throw new Error('تعذر تحميل سجل الوارد');
  return found;
}

export function listStockOut(): StockOutRecord[] {
  const db = getReadDb();
  const rows = db.select().from(stockOut).orderBy(desc(stockOut.movementDate), desc(stockOut.id)).all();
  const boardMap = new Map(db.select().from(boards).all().map((b) => [b.id, b]));
  const varMap = new Map(db.select().from(boardVariants).all().map((v) => [v.id, v]));
  const colorMap = new Map(db.select().from(colors).all().map((c) => [c.id, c.baseHex]));
  const cliMap = new Map(db.select().from(clients).all().map((c) => [c.id, c.name]));
  const staffMap = new Map(getLiveDb().select().from(staff).all().map((u) => [u.id, u.fullName]));

  return rows.map((r) => {
    const b = boardMap.get(r.boardId);
    const v = r.variantId ? varMap.get(r.variantId) : undefined;
    const vHex = v?.colorId ? colorMap.get(v.colorId) : b?.colorId ? colorMap.get(b.colorId) : undefined;
    return {
      ...r,
      boardName: b?.name ?? 'صنف محذوف',
      boardSku: b?.skuCode ?? '',
      variantName: v?.variantName ?? null,
      variantHex: vHex ?? null,
      clientName: r.clientId ? cliMap.get(r.clientId) ?? 'عميل' : 'عميل',
      outType: r.outType as OutType,
      isPartial: r.isPartial === 1,
      cutMode: r.cutMode as CutMode,
      pricingSource: r.pricingSource as PricingSource,
      createdByName: r.createdBy ? staffMap.get(r.createdBy) ?? 'النظام' : 'النظام',
    };
  });
}

export function recordStockOut(
  payload: CreateStockOutPayload,
  staffId: number | null,
): StockOutRecord[] {
  const db = getWriteDb();
  const sqlite = getWriteSqlite();
  const createdIds: number[] = [];

  if (!payload.invoiceOrWoNumber?.trim()) {
    throw new Error('رقم الفاتورة أو أمر العمل مطلوب لإتمام حركة المنصرف');
  }
  if (!payload.clientId) {
    throw new Error('يرجى اختيار العميل أو الورشة المستلمة لإتمام حركة المنصرف');
  }

  sqlite.transaction(() => {
    const boardRow = db.select().from(boards).where(eq(boards.id, payload.boardId)).get();
    if (!boardRow) throw new Error('الصنف المختار غير موجود');

    let currentWholeQty = boardRow.wholeQty;
    const singleM = boardRow.lengthCm / 100;

    // 0. Direct meter-pool deduction (e.g., 4m from Blue variant)
    if (payload.cutMode === 'meters') {
      const meters = Number(
        payload.metersToDeduct ?? (payload.cutLengthCm ? payload.cutLengthCm / 100 : 0),
      );
      if (!Number.isFinite(meters) || meters <= 0) {
        throw new Error('يرجى إدخال الطول المطلوب بالمتر');
      }
      const boardVars = db
        .select()
        .from(boardVariants)
        .where(eq(boardVariants.boardId, boardRow.id))
        .all();
      const chosenVariant = payload.variantId
        ? boardVars.find((v) => v.id === payload.variantId)
        : boardVars.find((v) => v.totalMeters + 0.001 >= meters) ?? boardVars[0];
      const targetVar = chosenVariant ?? ensureDefaultVariant(db, boardRow.id);

      adjustVariantMeters(db, targetVar.id, -meters);
      currentWholeQty = syncBoardWholeFromVariants(db, boardRow.id);

      let totalPrice = 0;
      let pricingSource: PricingSource = 'manual';
      if (payload.manualPiecePrice !== undefined && payload.manualPiecePrice >= 0) {
        totalPrice = Number(payload.manualPiecePrice.toFixed(2));
        pricingSource = 'manual';
      } else if (payload.wholeUnitPrice !== undefined && payload.wholeUnitPrice >= 0) {
        totalPrice = Number((meters * payload.wholeUnitPrice).toFixed(2));
        pricingSource = 'manual';
      } else if (boardRow.pricePerMeter1d !== null) {
        totalPrice = Number((meters * boardRow.pricePerMeter1d).toFixed(2));
        pricingSource = 'meter_1d';
      } else if (boardRow.defaultSellingPrice > 0 && singleM > 0) {
        totalPrice = Number(((meters / singleM) * boardRow.defaultSellingPrice).toFixed(2));
        pricingSource = 'meter_1d';
      } else {
        throw new Error('سعر المتر الطولي غير محدد لهذا الصنف؛ يرجى إدخال السعر يدوياً.');
      }
      if (!Number.isFinite(totalPrice) || totalPrice <= 0) {
        throw new Error('سعر البيع الإجمالي يجب أن يكون أكبر من صفر ر.س');
      }

      const qtyEquiv = singleM > 0 ? Number((meters / singleM).toFixed(3)) : meters;
      const moveCode = generateMovementCode('OUT', 'out');
      const inserted = db
        .insert(stockOut)
        .values({
          movementCode: moveCode,
          movementDate: payload.movementDate,
          invoiceOrWoNumber: payload.invoiceOrWoNumber?.trim() || null,
          boardId: boardRow.id,
          variantId: targetVar.id,
          clientId: payload.clientId,
          outType: payload.outType,
          isPartial: 1,
          cutMode: 'meters',
          cutLengthCm: Number((meters * 100).toFixed(2)),
          cutWidthCm: null,
          qty: qtyEquiv,
          metersQty: Number(meters.toFixed(2)),
          unitPrice: meters > 0 ? Number((totalPrice / meters).toFixed(2)) : totalPrice,
          totalPrice,
          pricingSource,
          notes: payload.notes?.trim() || null,
          createdBy: staffId,
        })
        .returning()
        .get();
      createdIds.push(inserted.id);
      writeAuditLog({
        staffId,
        action: 'stock_out_meters',
        entityType: 'stock_out',
        entityId: inserted.id,
        summaryAr: `صرف ${meters} م من لون «${targetVar.variantName}» (${boardRow.name} - ${moveCode})`,
      });
    }

    // 1. Whole boards deduction if requested
    if (payload.cutMode !== 'meters' && payload.wholeQtyToSell > 0) {
      const qtyWhole = Math.round(payload.wholeQtyToSell);
      const metersNeeded = Number((qtyWhole * singleM).toFixed(2));
      const boardVars = db
        .select()
        .from(boardVariants)
        .where(eq(boardVariants.boardId, boardRow.id))
        .all();

      let usedVariantId: number | null = null;
      if (boardVars.length > 0) {
        if (payload.variantId) {
          const tv = boardVars.find((v) => v.id === payload.variantId);
          if (!tv) throw new Error('المتغير اللوني المختار غير موجود');
          adjustVariantMeters(db, tv.id, -metersNeeded);
          usedVariantId = tv.id;
        } else {
          const totalPool = boardVars.reduce((s, v) => s + v.totalMeters, 0);
          if (totalPool + 0.001 < metersNeeded) {
            throw new Error(`الكمية المطلوبة (${qtyWhole} لوح = ${metersNeeded} م) أكبر من المتوفر (${totalPool.toFixed(2)} م)`);
          }
          const singleFit = boardVars.find((v) => v.totalMeters + 0.001 >= metersNeeded);
          if (singleFit) {
            adjustVariantMeters(db, singleFit.id, -metersNeeded);
            usedVariantId = singleFit.id;
          } else {
            let rem = metersNeeded;
            for (const v of boardVars) {
              if (rem <= 0.001 || v.totalMeters <= 0) continue;
              const take = Math.min(rem, v.totalMeters);
              adjustVariantMeters(db, v.id, -take);
              rem = Number((rem - take).toFixed(2));
              if (!usedVariantId) usedVariantId = v.id;
            }
          }
        }
        currentWholeQty = syncBoardWholeFromVariants(db, boardRow.id);
      } else {
        if (qtyWhole > currentWholeQty) {
          throw new Error(
            `الكمية المطلوبة (${qtyWhole}) أكبر من الألواح الكاملة المتوفرة (${currentWholeQty})`,
          );
        }
        currentWholeQty -= qtyWhole;
        db.update(boards)
          .set({ wholeQty: currentWholeQty })
          .where(eq(boards.id, boardRow.id))
          .run();
      }

      const unitPrice = payload.wholeUnitPrice ?? boardRow.defaultSellingPrice;
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        throw new Error('سعر اللوح مطلوب ويجب أن يكون أكبر من صفر ر.س');
      }
      const moveCode = generateMovementCode('OUT', 'out');
      const inserted = db
        .insert(stockOut)
        .values({
          movementCode: moveCode,
          movementDate: payload.movementDate,
          invoiceOrWoNumber: payload.invoiceOrWoNumber?.trim() || null,
          boardId: boardRow.id,
          variantId: usedVariantId,
          clientId: payload.clientId,
          outType: payload.outType,
          isPartial: 0,
          cutMode: 'whole',
          qty: qtyWhole,
          metersQty: metersNeeded,
          unitPrice,
          totalPrice: Number((qtyWhole * unitPrice).toFixed(2)),
          pricingSource:
            payload.wholeUnitPrice !== undefined &&
            payload.wholeUnitPrice !== boardRow.defaultSellingPrice
              ? 'manual'
              : 'whole_board',
          notes: payload.notes?.trim() || null,
          createdBy: staffId,
        })
        .returning()
        .get();
      createdIds.push(inserted.id);
      writeAuditLog({
        staffId,
        action: 'stock_out_whole',
        entityType: 'stock_out',
        entityId: inserted.id,
        summaryAr: `صرف ${qtyWhole} لوح كامل من ${boardRow.name} (${moveCode})`,
      });
    }

    // 2. Partial cut (1D or 2D)
    if (payload.cutMode === '1d' || payload.cutMode === '2d') {
      const cutL = Number(payload.cutLengthCm ?? 0);
      if (cutL <= 0) throw new Error('يرجى إدخال طول القص المطلوب بالسنتيمتر');

      let sourceLength = boardRow.lengthCm;
      let sourceWidth = boardRow.widthCm;
      let parentPieceId: number | null = null;
      let sourcePieceRow: typeof boardPieces.$inferSelect | undefined;

      if (payload.sourcePieceId) {
        sourcePieceRow = db
          .select()
          .from(boardPieces)
          .where(eq(boardPieces.id, payload.sourcePieceId))
          .get();
        if (!sourcePieceRow || sourcePieceRow.status !== 'partial') {
          throw new Error('الباقي المقصوص المختار غير متوفر');
        }
        sourceLength = sourcePieceRow.remainingLengthCm;
        sourceWidth = sourcePieceRow.remainingWidthCm;
        parentPieceId = sourcePieceRow.id;
      } else {
        if (currentWholeQty < 1) {
          throw new Error('لا يوجد لوح كامل متوفر للقص منه');
        }
      }

      const cutW =
        payload.cutMode === '1d' ? sourceWidth : Number(payload.cutWidthCm ?? 0);

      if (cutL > sourceLength + 0.001) {
        throw new Error(
          `طول القص (${cutL} سم) أكبر من الطول المتاح (${sourceLength} سم)`,
        );
      }
      if (cutW <= 0 || cutW > sourceWidth + 0.001) {
        throw new Error(
          `عرض القص (${cutW} سم) غير صالح مقارنة بالعرض المتاح (${sourceWidth} سم)`,
        );
      }

      // Compute price strictly according to user rules:
      // Use stock-in/board 1D meter price or 2D sqm price; if missing, require manualPiecePrice.
      let totalPrice = 0;
      let pricingSource: PricingSource = 'manual';
      const cutMeters = cutL / 100;
      const cutSqm = (cutL * cutW) / 10000;

      if (payload.manualPiecePrice !== undefined && payload.manualPiecePrice >= 0) {
        totalPrice = Number(payload.manualPiecePrice.toFixed(2));
        pricingSource = 'manual';
      } else if (payload.cutMode === '1d' && boardRow.pricePerMeter1d !== null) {
        totalPrice = Number((cutMeters * boardRow.pricePerMeter1d).toFixed(2));
        pricingSource = 'meter_1d';
      } else if (payload.cutMode === '2d' && boardRow.pricePerSqm2d !== null) {
        totalPrice = Number((cutSqm * boardRow.pricePerSqm2d).toFixed(2));
        pricingSource = 'sqm_2d';
      } else {
        throw new Error(
          payload.cutMode === '1d'
            ? 'سعر المتر الطولي غير محدد لهذا الصنف؛ يرجى إدخال سعر القطعة يدوياً.'
            : 'سعر المتر المربع غير محدد لهذا الصنف؛ يرجى إدخال سعر القطعة يدوياً.',
        );
      }

      const createdPieceIds: number[] = [];
      const remainderStatus: PieceStatus = payload.markRemainderScrap
        ? 'scrap'
        : 'partial';

      const remainL = Number((sourceLength - cutL).toFixed(2));
      const remainW = Number((sourceWidth - cutW).toFixed(2));
      const prevShape = sourcePieceRow ? parseShapeMeta(sourcePieceRow.shapeJson) : null;
      const boardL = prevShape?.boardLengthCm ?? boardRow.lengthCm;
      const boardW = prevShape?.boardWidthCm ?? boardRow.widthCm;
      const baseX = prevShape?.pieceRect.x ?? 0;
      const baseY = prevShape?.pieceRect.y ?? 0;
      const cutGroupId = prevShape?.cutGroupId ?? `G-${Date.now().toString(36)}`;
      const nextVoids: ShapeRect[] = [
        ...(prevShape?.voids ?? []),
        {
          x: baseX,
          y: baseY,
          lengthCm: cutL,
          widthCm: payload.cutMode === '1d' ? sourceWidth : cutW,
          labelAr: 'فراغ مقصوص',
        },
      ];
      const makeShapeJson = (x: number, y: number, l: number, w: number) =>
        JSON.stringify({
          boardLengthCm: boardL,
          boardWidthCm: boardW,
          pieceRect: { x, y, lengthCm: l, widthCm: w },
          voids: nextVoids,
          cutGroupId,
        } satisfies PieceShapeMeta);

      if (payload.cutMode === '1d') {
        if (sourcePieceRow) {
          if (remainL <= 0.1) {
            db.update(boardPieces)
              .set({
                remainingLengthCm: 0,
                status: 'consumed',
                updatedAt: new Date().toISOString(),
              })
              .where(eq(boardPieces.id, sourcePieceRow.id))
              .run();
          } else {
            db.update(boardPieces)
              .set({
                remainingLengthCm: remainL,
                isPartial: 1,
                status: remainderStatus,
                shapeJson: makeShapeJson(baseX + cutL, baseY, remainL, sourceWidth),
                updatedAt: new Date().toISOString(),
              })
              .where(eq(boardPieces.id, sourcePieceRow.id))
              .run();
            createdPieceIds.push(sourcePieceRow.id);
          }
        } else {
          currentWholeQty -= 1;
          db.update(boards)
            .set({ wholeQty: currentWholeQty })
            .where(eq(boards.id, boardRow.id))
            .run();
          if (remainL > 0.1) {
            const p = db
              .insert(boardPieces)
              .values({
                boardId: boardRow.id,
                pieceCode: generatePieceCode(boardRow.skuCode),
                originalLengthCm: boardRow.lengthCm,
                originalWidthCm: boardRow.widthCm,
                remainingLengthCm: remainL,
                remainingWidthCm: sourceWidth,
                isPartial: 1,
                status: remainderStatus,
                parentPieceId: null,
                notes: `متبقي من قص طولي ${cutL} سم`,
                shapeJson: makeShapeJson(cutL, 0, remainL, sourceWidth),
              })
              .returning()
              .get();
            createdPieceIds.push(p.id);
          }
        }
      } else {
        // 2D guillotine cut: consumes source (whole or remnant) and produces up to 2 remnants
        const dir = payload.cutDirection ?? 'length_first';
        const candidates: { l: number; w: number; x: number; y: number; note: string }[] = [];
        if (dir === 'length_first') {
          if (remainL > 0.1) {
            candidates.push({
              l: remainL,
              w: sourceWidth,
              x: baseX + cutL,
              y: baseY,
              note: `متبقي طولي من قص ثنائي ${cutL}×${cutW} سم`,
            });
          }
          if (remainW > 0.1) {
            candidates.push({
              l: cutL,
              w: remainW,
              x: baseX,
              y: baseY + cutW,
              note: `متبقي عرضي من قص ثنائي ${cutL}×${cutW} سم`,
            });
          }
        } else {
          if (remainW > 0.1) {
            candidates.push({
              l: sourceLength,
              w: remainW,
              x: baseX,
              y: baseY + cutW,
              note: `متبقي عرضي كامل من قص ثنائي ${cutL}×${cutW} سم`,
            });
          }
          if (remainL > 0.1) {
            candidates.push({
              l: remainL,
              w: cutW,
              x: baseX + cutL,
              y: baseY,
              note: `متبقي طولي جانبي من قص ثنائي ${cutL}×${cutW} سم`,
            });
          }
        }

        if (sourcePieceRow) {
          db.update(boardPieces)
            .set({
              remainingLengthCm: 0,
              remainingWidthCm: 0,
              status: 'consumed',
              updatedAt: new Date().toISOString(),
            })
            .where(eq(boardPieces.id, sourcePieceRow.id))
            .run();
        } else {
          currentWholeQty -= 1;
          db.update(boards)
            .set({ wholeQty: currentWholeQty })
            .where(eq(boards.id, boardRow.id))
            .run();
        }

        for (const c of candidates) {
          const p = db
            .insert(boardPieces)
            .values({
              boardId: boardRow.id,
              pieceCode: generatePieceCode(boardRow.skuCode),
              originalLengthCm: boardRow.lengthCm,
              originalWidthCm: boardRow.widthCm,
              remainingLengthCm: c.l,
              remainingWidthCm: c.w,
              isPartial: 1,
              status: remainderStatus,
              parentPieceId,
              notes: c.note,
              shapeJson: makeShapeJson(c.x, c.y, c.l, c.w),
            })
            .returning()
            .get();
          createdPieceIds.push(p.id);
        }
      }

      if (prevShape?.cutGroupId) {
        const siblings = db
          .select()
          .from(boardPieces)
          .where(eq(boardPieces.boardId, boardRow.id))
          .all();
        for (const sib of siblings) {
          if (sib.status !== 'partial' || sib.id === sourcePieceRow?.id) continue;
          const sibShape = parseShapeMeta(sib.shapeJson);
          if (sibShape?.cutGroupId === prevShape.cutGroupId) {
            db.update(boardPieces)
              .set({
                shapeJson: JSON.stringify({ ...sibShape, voids: nextVoids }),
                updatedAt: new Date().toISOString(),
              })
              .where(eq(boardPieces.id, sib.id))
              .run();
          }
        }
      }

      const qtyFraction =
        boardRow.lengthCm * boardRow.widthCm > 0
          ? Number(
              ((cutL * cutW) / (boardRow.lengthCm * boardRow.widthCm)).toFixed(3),
            )
          : 1;

      const moveCode = generateMovementCode('OUT', 'out');
      const inserted = db
        .insert(stockOut)
        .values({
          movementCode: moveCode,
          movementDate: payload.movementDate,
          invoiceOrWoNumber: payload.invoiceOrWoNumber?.trim() || null,
          boardId: boardRow.id,
          clientId: payload.clientId,
          outType: payload.outType,
          isPartial: 1,
          cutMode: payload.cutMode,
          cutLengthCm: cutL,
          cutWidthCm: cutW,
          sourcePieceId: parentPieceId,
          createdPieceIdsJson: JSON.stringify(createdPieceIds),
          qty: qtyFraction,
          unitPrice: totalPrice,
          totalPrice,
          pricingSource,
          notes: payload.notes?.trim() || null,
          createdBy: staffId,
        })
        .returning()
        .get();
      createdIds.push(inserted.id);

      writeAuditLog({
        staffId,
        action: 'stock_out_cut',
        entityType: 'stock_out',
        entityId: inserted.id,
        summaryAr: `قص ${payload.cutMode === '1d' ? 'طولي' : 'ثنائي'} (${cutL}×${cutW} سم) من ${boardRow.name} (${moveCode})`,
      });
    }
  })();

  if (createdIds.length === 0) {
    throw new Error('لم يتم تحديد أي كمية كاملة أو مقاس قص للصرف');
  }
  const allOut = listStockOut();
  return allOut.filter((r) => createdIds.includes(r.id));
}

export function updateStockIn(
  payload: UpdateStockInPayload,
  staffId: number,
): StockInRecord {
  const db = getWriteDb();
  const sqlite = getWriteSqlite();

  sqlite.transaction(() => {
    const existing = db.select().from(stockIn).where(eq(stockIn.id, payload.id)).get();
    if (!existing) throw new Error('حركة الوارد غير موجودة');

    const oldBoard = db.select().from(boards).where(eq(boards.id, existing.boardId)).get();
    if (!oldBoard) throw new Error('الصنف المرتبط غير موجود');

    const nextBoardId = payload.boardId ?? existing.boardId;
    const newBoard = nextBoardId === oldBoard.id
      ? oldBoard
      : db.select().from(boards).where(eq(boards.id, nextBoardId)).get();
    if (!newBoard) throw new Error('الصنف الجديد المختار غير موجود');

    let nextCode = existing.movementCode;
    if (payload.movementCode !== undefined) {
      const cleanCode = payload.movementCode.trim().toUpperCase();
      if (!cleanCode) throw new Error('كود الحركة مطلوب');
      if (cleanCode !== existing.movementCode) {
        const dup = db.select().from(stockIn).where(eq(stockIn.movementCode, cleanCode)).get();
        if (dup && dup.id !== existing.id) throw new Error('كود الحركة مستخدم بالفعل');
        nextCode = cleanCode;
      }
    }

    const newQty = payload.qty !== undefined ? Math.round(Number(payload.qty)) : existing.qty;
    if (!Number.isFinite(newQty) || newQty <= 0) {
      throw new Error('الكمية يجب أن تكون أكبر من صفر');
    }

    const oldMeters = existing.metersQty ?? Number(((existing.qty * oldBoard.lengthCm) / 100).toFixed(2));
    const newMeters = Number(((newQty * newBoard.lengthCm) / 100).toFixed(2));

    if (newBoard.id !== oldBoard.id) {
      if (existing.variantId) {
        adjustVariantMeters(db, existing.variantId, -oldMeters);
        syncBoardWholeFromVariants(db, oldBoard.id);
      } else {
        if (oldBoard.wholeQty < existing.qty) {
          throw new Error(`لا يمكن نقل الحركة لأن رصيد (${oldBoard.name}) الحالي (${oldBoard.wholeQty}) أقل من كمية الوارد (${existing.qty})`);
        }
        db.update(boards).set({ wholeQty: oldBoard.wholeQty - existing.qty }).where(eq(boards.id, oldBoard.id)).run();
      }
      const targetVar = ensureDefaultVariant(db, newBoard.id);
      adjustVariantMeters(db, targetVar.id, newMeters);
      syncBoardWholeFromVariants(db, newBoard.id);
    } else {
      const deltaQty = newQty - existing.qty;
      if (existing.variantId) {
        adjustVariantMeters(db, existing.variantId, newMeters - oldMeters);
        syncBoardWholeFromVariants(db, oldBoard.id);
      } else {
        const nextWhole = oldBoard.wholeQty + deltaQty;
        if (nextWhole < 0) {
          throw new Error(`لا يمكن تقليل الكمية لأن الرصيد المتوفر حالياً (${oldBoard.wholeQty}) أقل من الفرق المطلوب`);
        }
        if (deltaQty !== 0) {
          db.update(boards).set({ wholeQty: nextWhole }).where(eq(boards.id, oldBoard.id)).run();
        }
      }
    }

    const newCost = payload.cost !== undefined ? Number(payload.cost) : existing.cost;
    const newSell = payload.sellingPrice !== undefined ? Number(payload.sellingPrice) : existing.sellingPrice;
    const next1d = payload.pricePerMeter1d !== undefined ? payload.pricePerMeter1d : existing.pricePerMeter1d;
    const newTotal = payload.totalCost !== undefined
      ? Number(Number(payload.totalCost).toFixed(2))
      : Number((newQty * newCost).toFixed(2));
    if (newCost <= 0 || newTotal <= 0 || (newSell <= 0 && !(next1d && next1d > 0))) {
      throw new Error('التكلفة والإجمالي وسعر البيع أو 1D يجب أن تكون أكبر من صفر');
    }

    const nextInvoice = payload.invoiceNumber !== undefined ? payload.invoiceNumber?.trim() : existing.invoiceNumber?.trim();
    const nextBatch = payload.batchNumber !== undefined ? payload.batchNumber?.trim() : existing.batchNumber?.trim();
    if (!nextInvoice || !nextBatch) throw new Error('رقم الفاتورة ورقم التشغيلة مطلوبان لحفظ التعديل');

    db.update(stockIn)
      .set({
        movementCode: nextCode,
        movementDate: payload.movementDate ?? existing.movementDate,
        invoiceNumber: nextInvoice,
        boardId: newBoard.id,
        supplierId: payload.supplierId !== undefined ? payload.supplierId : existing.supplierId,
        qty: newQty,
        metersQty: newMeters,
        cost: newCost,
        sellingPrice: newSell,
        pricePerMeter1d: payload.pricePerMeter1d !== undefined ? payload.pricePerMeter1d : existing.pricePerMeter1d,
        pricePerSqm2d: payload.pricePerSqm2d !== undefined ? payload.pricePerSqm2d : existing.pricePerSqm2d,
        totalCost: newTotal,
        batchNumber: nextBatch,
        notes: payload.notes !== undefined ? (payload.notes?.trim() || null) : existing.notes,
      })
      .where(eq(stockIn.id, existing.id))
      .run();

    writeAuditLog({
      staffId,
      action: 'stock_in_update',
      entityType: 'stock_in',
      entityId: existing.id,
      summaryAr: `تعديل حركة وارد (${nextCode}) — ${newBoard.name} (${existing.qty} ← ${newQty})`,
      payload: {
        before: { movementCode: existing.movementCode, boardId: existing.boardId, qty: existing.qty, cost: existing.cost, totalCost: existing.totalCost, supplierId: existing.supplierId },
        after: { movementCode: nextCode, boardId: newBoard.id, qty: newQty, cost: newCost, totalCost: newTotal, supplierId: payload.supplierId ?? existing.supplierId },
      },
    });
  })();

  const updated = listStockIn().find((r) => r.id === payload.id);
  if (!updated) throw new Error('تعذر جلب حركة الوارد بعد التعديل');
  return updated;
}

export function deleteStockIn(id: number, staffId: number): void {
  const db = getWriteDb();
  const sqlite = getWriteSqlite();

  sqlite.transaction(() => {
    const existing = db.select().from(stockIn).where(eq(stockIn.id, id)).get();
    if (!existing) throw new Error('حركة الوارد غير موجودة');

    const boardRow = db.select().from(boards).where(eq(boards.id, existing.boardId)).get();
    if (boardRow) {
      if (existing.variantId) {
        const revMeters = existing.metersQty ?? Number(((existing.qty * boardRow.lengthCm) / 100).toFixed(2));
        adjustVariantMeters(db, existing.variantId, -revMeters);
        syncBoardWholeFromVariants(db, boardRow.id);
      } else {
        if (boardRow.wholeQty < existing.qty) {
          throw new Error(`لا يمكن حذف حركة الوارد لأن الرصيد المتاح حالياً (${boardRow.wholeQty}) أقل من كمية الشحنة (${existing.qty})`);
        }
        db.update(boards).set({ wholeQty: boardRow.wholeQty - existing.qty }).where(eq(boards.id, boardRow.id)).run();
      }
    }

    db.delete(stockIn).where(eq(stockIn.id, id)).run();
    writeAuditLog({
      staffId,
      action: 'stock_in_delete',
      entityType: 'stock_in',
      entityId: id,
      summaryAr: `حذف حركة وارد (${existing.movementCode}) — ${boardRow?.name ?? ''} (${existing.qty} لوح)`,
    });
  })();
}

export function updateStockInGroup(
  payload: UpdateStockInGroupPayload,
  staffId: number,
): StockInRecord {
  const db = getWriteDb();
  const sqlite = getWriteSqlite();
  const nextInvoice = payload.invoiceNumber?.trim();
  const nextBatch = payload.batchNumber?.trim();
  if (!nextInvoice || !nextBatch) {
    throw new Error('رقم الفاتورة ورقم التشغيلة مطلوبان لحفظ التعديل');
  }
  if (!payload.lines || payload.lines.length === 0) {
    throw new Error('لا توجد صفوف وارد لتعديلها');
  }

  sqlite.transaction(() => {
    const affectedBoards = new Set<number>();
    for (const line of payload.lines) {
      const existing = db.select().from(stockIn).where(eq(stockIn.id, line.id)).get();
      if (!existing) throw new Error('أحد صفوف الوارد غير موجود');
      const boardRow = db.select().from(boards).where(eq(boards.id, existing.boardId)).get();
      if (!boardRow) throw new Error('الصنف المرتبط غير موجود');
      affectedBoards.add(boardRow.id);

      const singleM = boardRow.lengthCm / 100;
      const newQty = Math.max(1, Math.round(Number(line.qty)));
      const newMeters = Number((newQty * singleM).toFixed(2));
      const oldMeters = existing.metersQty ?? Number(((existing.qty * boardRow.lengthCm) / 100).toFixed(2));
      if (existing.variantId) {
        adjustVariantMeters(db, existing.variantId, Number((newMeters - oldMeters).toFixed(2)));
      }
      const newCost = payload.cost !== undefined ? Number(payload.cost) : existing.cost;
      const newSell = payload.sellingPrice !== undefined ? Number(payload.sellingPrice) : existing.sellingPrice;
      const next1d = payload.pricePerMeter1d !== undefined ? payload.pricePerMeter1d : existing.pricePerMeter1d;
      const newTotal = Number((newQty * newCost).toFixed(2));
      if (newCost <= 0 || newTotal <= 0 || (newSell <= 0 && !(next1d && next1d > 0))) {
        throw new Error('التكلفة والإجمالي وسعر البيع أو 1D يجب أن تكون أكبر من صفر');
      }
      db.update(stockIn)
        .set({
          movementDate: payload.movementDate ?? existing.movementDate,
          invoiceNumber: nextInvoice,
          batchNumber: nextBatch,
          supplierId: payload.supplierId !== undefined ? payload.supplierId : existing.supplierId,
          qty: newQty,
          metersQty: newMeters,
          cost: newCost,
          sellingPrice: newSell,
          pricePerMeter1d: payload.pricePerMeter1d !== undefined ? payload.pricePerMeter1d : existing.pricePerMeter1d,
          pricePerSqm2d: payload.pricePerSqm2d !== undefined ? payload.pricePerSqm2d : existing.pricePerSqm2d,
          totalCost: newTotal,
          notes: payload.notes !== undefined ? (payload.notes?.trim() || null) : existing.notes,
        })
        .where(eq(stockIn.id, existing.id))
        .run();
    }
    for (const bid of affectedBoards) syncBoardWholeFromVariants(db, bid);
    writeAuditLog({
      staffId,
      action: 'stock_in_group_update',
      entityType: 'stock_in',
      entityId: payload.lines[0].id,
      summaryAr: `تعديل فاتورة وارد موحدة (${nextInvoice}) — ${payload.lines.length} ألوان`,
    });
  })();

  const updated = listStockIn().find((r) => r.id === payload.lines[0].id);
  if (!updated) throw new Error('تعذر جلب حركة الوارد بعد التعديل');
  return updated;
}

export function deleteStockInGroup(ids: number[], staffId: number): void {
  const db = getWriteDb();
  const sqlite = getWriteSqlite();
  sqlite.transaction(() => {
    const affectedBoards = new Set<number>();
    for (const id of ids) {
      const existing = db.select().from(stockIn).where(eq(stockIn.id, id)).get();
      if (!existing) continue;
      const boardRow = db.select().from(boards).where(eq(boards.id, existing.boardId)).get();
      if (boardRow) {
        affectedBoards.add(boardRow.id);
        if (existing.variantId) {
          const revMeters = existing.metersQty ?? Number(((existing.qty * boardRow.lengthCm) / 100).toFixed(2));
          adjustVariantMeters(db, existing.variantId, -revMeters);
        } else {
          db.update(boards).set({ wholeQty: Math.max(0, boardRow.wholeQty - existing.qty) }).where(eq(boards.id, boardRow.id)).run();
        }
      }
      db.delete(stockIn).where(eq(stockIn.id, id)).run();
    }
    for (const bid of affectedBoards) syncBoardWholeFromVariants(db, bid);
    writeAuditLog({
      staffId,
      action: 'stock_in_group_delete',
      entityType: 'stock_in',
      entityId: ids[0] ?? 0,
      summaryAr: `حذف فاتورة وارد موحدة (${ids.length} ألوان)`,
    });
  })();
}

export function updateStockOut(
  payload: UpdateStockOutPayload,
  staffId: number,
): StockOutRecord {
  const db = getWriteDb();
  const sqlite = getWriteSqlite();

  sqlite.transaction(() => {
    const existing = db.select().from(stockOut).where(eq(stockOut.id, payload.id)).get();
    if (!existing) throw new Error('حركة المنصرف غير موجودة');

    const oldBoard = db.select().from(boards).where(eq(boards.id, existing.boardId)).get();
    if (!oldBoard) throw new Error('الصنف المرتبط غير موجود');

    const nextBoardId = existing.isPartial === 0 ? (payload.boardId ?? existing.boardId) : existing.boardId;
    const newBoard = nextBoardId === oldBoard.id
      ? oldBoard
      : db.select().from(boards).where(eq(boards.id, nextBoardId)).get();
    if (!newBoard) throw new Error('الصنف الجديد المختار غير موجود');

    let nextCode = existing.movementCode;
    if (payload.movementCode !== undefined) {
      const cleanCode = payload.movementCode.trim().toUpperCase();
      if (!cleanCode) throw new Error('كود الحركة مطلوب');
      if (cleanCode !== existing.movementCode) {
        const dup = db.select().from(stockOut).where(eq(stockOut.movementCode, cleanCode)).get();
        if (dup && dup.id !== existing.id) throw new Error('كود الحركة مستخدم بالفعل');
        nextCode = cleanCode;
      }
    }

    let newQty = existing.qty;
    let newMeters = existing.metersQty ?? null;
    let nextCutMode = existing.cutMode;
    let nextCutL = existing.cutLengthCm;
    let nextCutW = existing.cutWidthCm;

    if (existing.cutMode === 'meters' && existing.variantId) {
      const oldM = existing.metersQty ?? (existing.cutLengthCm ? existing.cutLengthCm / 100 : 0);
      const reqM = payload.cutLengthCm != null ? payload.cutLengthCm / 100 : payload.qty !== undefined ? (Number(payload.qty) * oldBoard.lengthCm) / 100 : oldM;
      if (!Number.isFinite(reqM) || reqM <= 0) throw new Error('الطول يجب أن يكون أكبر من صفر');
      adjustVariantMeters(db, existing.variantId, oldM - reqM);
      syncBoardWholeFromVariants(db, oldBoard.id);
      newMeters = Number(reqM.toFixed(2));
      nextCutL = Number((reqM * 100).toFixed(2));
      newQty = oldBoard.lengthCm > 0 ? Number((reqM / (oldBoard.lengthCm / 100)).toFixed(3)) : reqM;
    } else if (existing.isPartial === 0) {
      const requested = payload.qty !== undefined ? Math.round(Number(payload.qty)) : existing.qty;
      if (!Number.isFinite(requested) || requested <= 0) {
        throw new Error('الكمية يجب أن تكون أكبر من صفر');
      }
      if (newBoard.id !== oldBoard.id) {
        const oldM = existing.metersQty ?? Number(((existing.qty * oldBoard.lengthCm) / 100).toFixed(2));
        const newM = Number(((requested * newBoard.lengthCm) / 100).toFixed(2));
        if (existing.variantId) {
          adjustVariantMeters(db, existing.variantId, oldM);
          syncBoardWholeFromVariants(db, oldBoard.id);
        } else {
          db.update(boards).set({ wholeQty: oldBoard.wholeQty + existing.qty }).where(eq(boards.id, oldBoard.id)).run();
        }
        const tv = ensureDefaultVariant(db, newBoard.id);
        adjustVariantMeters(db, tv.id, -newM);
        syncBoardWholeFromVariants(db, newBoard.id);
        newMeters = newM;
      } else {
        const deltaQty = requested - existing.qty;
        if (existing.variantId) {
          const deltaM = Number(((deltaQty * oldBoard.lengthCm) / 100).toFixed(2));
          adjustVariantMeters(db, existing.variantId, -deltaM);
          syncBoardWholeFromVariants(db, oldBoard.id);
          newMeters = Number(((requested * oldBoard.lengthCm) / 100).toFixed(2));
        } else {
          const nextWhole = oldBoard.wholeQty - deltaQty;
          if (nextWhole < 0) {
            throw new Error(`الكمية المطلوبة أكبر من المتاح حالياً (${oldBoard.wholeQty} لوح إضافي غير متوفر)`);
          }
          if (deltaQty !== 0) {
            db.update(boards).set({ wholeQty: nextWhole }).where(eq(boards.id, oldBoard.id)).run();
          }
        }
      }
      newQty = requested;
    } else {
      if (payload.cutMode) nextCutMode = payload.cutMode;
      if (payload.cutLengthCm !== undefined) nextCutL = payload.cutLengthCm;
      if (payload.cutWidthCm !== undefined) nextCutW = payload.cutWidthCm;
      const area = oldBoard.lengthCm * oldBoard.widthCm;
      if (area > 0 && nextCutL && nextCutW) {
        newQty = Number(((nextCutL * nextCutW) / area).toFixed(3));
      }
    }

    let newTotal = existing.totalPrice;
    let newUnit = existing.unitPrice;
    if (payload.totalPrice !== undefined) {
      newTotal = Number(Number(payload.totalPrice).toFixed(2));
      newUnit = newQty > 0 ? Number((newTotal / newQty).toFixed(2)) : newTotal;
    } else if (payload.unitPrice !== undefined) {
      newUnit = Number(Number(payload.unitPrice).toFixed(2));
      newTotal = existing.isPartial === 1 ? newUnit : Number((newQty * newUnit).toFixed(2));
    } else if (existing.isPartial === 0 && newQty !== existing.qty) {
      newTotal = Number((newQty * existing.unitPrice).toFixed(2));
    }

    const nextOutRef = payload.invoiceOrWoNumber !== undefined ? payload.invoiceOrWoNumber?.trim() : existing.invoiceOrWoNumber?.trim();
    if (!nextOutRef) throw new Error('رقم الفاتورة أو أمر العمل مطلوب لحفظ التعديل');
    if (newUnit <= 0 || newTotal <= 0) throw new Error('سعر الوحدة والإجمالي يجب أن يكونا أكبر من صفر');

    db.update(stockOut)
      .set({
        movementCode: nextCode,
        movementDate: payload.movementDate ?? existing.movementDate,
        invoiceOrWoNumber: nextOutRef,
        boardId: newBoard.id,
        clientId: payload.clientId !== undefined ? payload.clientId : existing.clientId,
        outType: payload.outType ?? existing.outType,
        cutMode: nextCutMode,
        cutLengthCm: nextCutL,
        cutWidthCm: nextCutW,
        qty: newQty,
        metersQty: newMeters,
        unitPrice: newUnit,
        totalPrice: newTotal,
        notes: payload.notes !== undefined ? (payload.notes?.trim() || null) : existing.notes,
      })
      .where(eq(stockOut.id, existing.id))
      .run();

    writeAuditLog({
      staffId,
      action: 'stock_out_update',
      entityType: 'stock_out',
      entityId: existing.id,
      summaryAr: `تعديل حركة منصرف (${nextCode}) — ${newBoard.name} (${existing.totalPrice} ← ${newTotal} ر.س)`,
      payload: {
        before: { movementCode: existing.movementCode, boardId: existing.boardId, qty: existing.qty, totalPrice: existing.totalPrice, clientId: existing.clientId },
        after: { movementCode: nextCode, boardId: newBoard.id, qty: newQty, totalPrice: newTotal, clientId: payload.clientId ?? existing.clientId },
      },
    });
  })();

  const updated = listStockOut().find((r) => r.id === payload.id);
  if (!updated) throw new Error('تعذر جلب حركة المنصرف بعد التعديل');
  return updated;
}

export function deleteStockOut(id: number, staffId: number): void {
  const db = getWriteDb();
  const sqlite = getWriteSqlite();

  sqlite.transaction(() => {
    const existing = db.select().from(stockOut).where(eq(stockOut.id, id)).get();
    if (!existing) throw new Error('حركة المنصرف غير موجودة');

    const boardRow = db.select().from(boards).where(eq(boards.id, existing.boardId)).get();
    if (existing.cutMode === 'meters' && existing.variantId) {
      const addBack = existing.metersQty ?? (existing.cutLengthCm ? existing.cutLengthCm / 100 : 0);
      if (addBack > 0) adjustVariantMeters(db, existing.variantId, addBack);
      if (boardRow) syncBoardWholeFromVariants(db, boardRow.id);
    } else if (existing.isPartial === 0) {
      if (existing.variantId && boardRow) {
        const addBack = existing.metersQty ?? Number(((existing.qty * boardRow.lengthCm) / 100).toFixed(2));
        adjustVariantMeters(db, existing.variantId, addBack);
        syncBoardWholeFromVariants(db, boardRow.id);
      } else if (boardRow) {
        db.update(boards).set({ wholeQty: boardRow.wholeQty + Math.round(existing.qty) }).where(eq(boards.id, boardRow.id)).run();
      }
    } else {
      if (existing.createdPieceIdsJson) {
        try {
          const pieceIds = JSON.parse(existing.createdPieceIdsJson) as number[];
          if (Array.isArray(pieceIds)) {
            for (const pid of pieceIds) {
              const piece = db.select().from(boardPieces).where(eq(boardPieces.id, pid)).get();
              if (piece && piece.status !== 'consumed') {
                db.delete(boardPieces).where(eq(boardPieces.id, pid)).run();
              }
            }
          }
        } catch {
          // ignore malformed JSON
        }
      }
      if (existing.sourcePieceId) {
        db.update(boardPieces)
          .set({ status: 'partial', updatedAt: new Date().toISOString() })
          .where(eq(boardPieces.id, existing.sourcePieceId))
          .run();
      } else if (boardRow) {
        db.update(boards).set({ wholeQty: boardRow.wholeQty + 1 }).where(eq(boards.id, boardRow.id)).run();
      }
    }

    db.delete(stockOut).where(eq(stockOut.id, id)).run();
    writeAuditLog({
      staffId,
      action: 'stock_out_delete',
      entityType: 'stock_out',
      entityId: id,
      summaryAr: `حذف حركة منصرف (${existing.movementCode}) — ${boardRow?.name ?? ''}`,
    });
  })();
}
