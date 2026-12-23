import fs from 'node:fs';
import path from 'node:path';
import { desc, eq } from 'drizzle-orm';
import { getReadDb, getWriteDb, getWriteSqlite } from '../db/connection';
import {
  boardPieces,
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
  PatternType,
  PieceStatus,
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
} from '../../shared/types/movements';
import type { InquiryFilter, InquiryResult } from '../../shared/types/reports';

function computeStatus(wholeQty: number, partialCount: number, reorder: number): StockStatus {
  const total = wholeQty + partialCount;
  if (total <= 0) return 'نفذ';
  if (wholeQty <= reorder) return 'منخفض - اطلب';
  return 'متوفر';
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

function generateMovementCode(prefix: 'IN' | 'OUT', table: 'in' | 'out'): string {
  const db = getWriteDb();
  const rows =
    table === 'in'
      ? db.select({ id: stockIn.id }).from(stockIn).orderBy(desc(stockIn.id)).limit(1).all()
      : db.select({ id: stockOut.id }).from(stockOut).orderBy(desc(stockOut.id)).limit(1).all();
  const nextNum = (rows[0]?.id ?? 0) + 1;
  return `${prefix}-${String(nextNum).padStart(3, '0')}`;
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
    const totalIn = allIn
      .filter((r) => r.boardId === b.id)
      .reduce((acc, r) => acc + r.qty, 0);
    const totalOut = allOut
      .filter((r) => r.boardId === b.id)
      .reduce((acc, r) => acc + r.qty, 0);
    const wholeAreaSqm = (b.lengthCm * b.widthCm) / 10000;
    const partialAreaSqm = partialPieces.reduce(
      (acc, p) => acc + (p.remainingLengthCm * p.remainingWidthCm) / 10000,
      0,
    );
    const totalAvailableSqm = Number(
      (b.wholeQty * wholeAreaSqm + partialAreaSqm).toFixed(2),
    );
    const partialMeters = partialPieces.reduce(
      (acc, p) => acc + p.remainingLengthCm / 100,
      0,
    );
    const totalAvailableMeters1d = Number(
      (b.wholeQty * (b.lengthCm / 100) + partialMeters).toFixed(2),
    );
    const partialValue =
      wholeAreaSqm > 0
        ? (partialAreaSqm / wholeAreaSqm) * b.defaultCost
        : 0;
    const inventoryValue = Number(
      (b.wholeQty * b.defaultCost + partialValue).toFixed(2),
    );
    return {
      ...b,
      materialType: b.materialType as MaterialType,
      categoryName: b.categoryId ? catMap.get(b.categoryId) ?? 'غير مصنف' : 'غير مصنف',
      color: b.colorId ? colorMap.get(b.colorId) ?? null : null,
      supplierName: b.primarySupplierId
        ? supMap.get(b.primarySupplierId) ?? 'غير محدد'
        : 'غير محدد',
      partialPieces,
      partialCount: partialPieces.length,
      totalAvailableSqm,
      totalAvailableMeters1d,
      totalIn,
      totalOut,
      status: computeStatus(b.wholeQty, partialPieces.length, b.reorderLevel),
      inventoryValue,
    };
  });
}

export function queryInventory(filter: InquiryFilter): InquiryResult {
  const all = listBoards();
  const q = (filter.text ?? '').trim().toLowerCase();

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
      const hay = [
        b.skuCode,
        b.name,
        b.categoryName,
        b.supplierName,
        b.color?.primaryName ?? '',
        b.color?.patternType ?? '',
        b.materialType === 'marble' ? 'رخام' : 'خشب',
      ]
        .join(' ')
        .toLowerCase();
      const tokens = q.split(/\s+/).filter(Boolean);
      const matchesAll = tokens.every((t) => hay.includes(t));
      if (!matchesAll) return false;
    }
    const minL = filter.minLengthCm ?? 0;
    const minW = filter.minWidthCm ?? 0;
    const hasQualifyingWhole =
      b.wholeQty > 0 && b.lengthCm >= minL && b.widthCm >= minW;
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
  let savedPath: string | null = null;
  if (payload.swatchImageSourcePath && fs.existsSync(payload.swatchImageSourcePath)) {
    fs.mkdirSync(swatchesDir, { recursive: true });
    const ext = path.extname(payload.swatchImageSourcePath) || '.png';
    const fileName = `swatch-${Date.now()}${ext}`;
    const dest = path.join(swatchesDir, fileName);
    fs.copyFileSync(payload.swatchImageSourcePath, dest);
    const mime = ext.toLowerCase() === '.jpg' || ext.toLowerCase() === '.jpeg'
      ? 'image/jpeg'
      : 'image/png';
    const b64 = fs.readFileSync(dest).toString('base64');
    savedPath = `data:${mime};base64,${b64}`;
  }
  const row = db
    .insert(colors)
    .values({
      primaryName: payload.primaryName.trim(),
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

export function createBoard(
  payload: CreateBoardPayload,
  staffId: number | null,
): BoardWithStock {
  const db = getWriteDb();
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
      defaultSellingPrice: payload.defaultSellingPrice,
      pricePerMeter1d: payload.pricePerMeter1d ?? null,
      pricePerSqm2d: payload.pricePerSqm2d ?? null,
      openingBalance: payload.openingBalance ?? 0,
      wholeQty: payload.openingBalance ?? 0,
      reorderLevel: payload.reorderLevel ?? 5,
    })
    .returning()
    .get();

  writeAuditLog({
    staffId,
    action: 'board_create',
    entityType: 'boards',
    entityId: inserted.id,
    summaryAr: `إضافة صنف جديد: ${inserted.name} (${inserted.skuCode})`,
  });

  const found = listBoards().find((b) => b.id === inserted.id);
  if (!found) throw new Error('تعذر تحميل الصنف بعد إنشائه');
  return found;
}

export function updateBoard(
  id: number,
  payload: Partial<CreateBoardPayload>,
  staffId: number | null,
): BoardWithStock {
  const db = getWriteDb();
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

  db.update(boards).set(updates).where(eq(boards.id, id)).run();
  writeAuditLog({
    staffId,
    action: 'board_update',
    entityType: 'boards',
    entityId: id,
    summaryAr: `تعديل بيانات الصنف رقم ${id}`,
  });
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
  const supMap = new Map(db.select().from(suppliers).all().map((s) => [s.id, s.name]));
  const staffMap = new Map(db.select().from(staff).all().map((u) => [u.id, u.fullName]));

  return rows.map((r) => {
    const b = boardMap.get(r.boardId);
    return {
      ...r,
      boardName: b?.name ?? 'صنف محذوف',
      boardSku: b?.skuCode ?? '',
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

  if (payload.qty <= 0) {
    throw new Error('يجب أن تكون الكمية الواردة أكبر من صفر');
  }

  let createdRecordId = 0;

  sqlite.transaction(() => {
    let targetBoardId = payload.boardId;

    if (!targetBoardId && payload.newBoard) {
      let colorId = payload.newBoard.colorId;
      if (!colorId && payload.newColor) {
        const createdColor = createColor(payload.newColor, swatchesDir);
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

    const moveCode = generateMovementCode('IN', 'in');
    const inserted = db
      .insert(stockIn)
      .values({
        movementCode: moveCode,
        movementDate: payload.movementDate,
        invoiceNumber: payload.invoiceNumber?.trim() || null,
        boardId: targetBoardId,
        supplierId: payload.supplierId,
        qty: Math.round(payload.qty),
        cost: payload.cost,
        sellingPrice: payload.sellingPrice,
        pricePerMeter1d: payload.pricePerMeter1d ?? null,
        pricePerSqm2d: payload.pricePerSqm2d ?? null,
        totalCost: Number((Math.round(payload.qty) * payload.cost).toFixed(2)),
        batchNumber: payload.batchNumber?.trim() || null,
        notes: payload.notes?.trim() || null,
        createdBy: staffId,
      })
      .returning()
      .get();

    const boardUpdates: Partial<typeof boards.$inferInsert> = {
      wholeQty: boardRow.wholeQty + Math.round(payload.qty),
      defaultCost: payload.cost > 0 ? payload.cost : boardRow.defaultCost,
      defaultSellingPrice:
        payload.sellingPrice > 0 ? payload.sellingPrice : boardRow.defaultSellingPrice,
    };
    if (payload.pricePerMeter1d !== undefined && payload.pricePerMeter1d !== null) {
      boardUpdates.pricePerMeter1d = payload.pricePerMeter1d;
    }
    if (payload.pricePerSqm2d !== undefined && payload.pricePerSqm2d !== null) {
      boardUpdates.pricePerSqm2d = payload.pricePerSqm2d;
    }
    if (payload.supplierId && !boardRow.primarySupplierId) {
      boardUpdates.primarySupplierId = payload.supplierId;
    }

    db.update(boards).set(boardUpdates).where(eq(boards.id, targetBoardId)).run();
    createdRecordId = inserted.id;

    writeAuditLog({
      staffId,
      action: 'stock_in',
      entityType: 'stock_in',
      entityId: inserted.id,
      summaryAr: `توريد ${inserted.qty} لوح من ${boardRow.name} (${inserted.movementCode})`,
    });
  })();

  const found = listStockIn().find((r) => r.id === createdRecordId);
  if (!found) throw new Error('تعذر تحميل سجل الوارد');
  return found;
}

export function listStockOut(): StockOutRecord[] {
  const db = getReadDb();
  const rows = db.select().from(stockOut).orderBy(desc(stockOut.movementDate), desc(stockOut.id)).all();
  const boardMap = new Map(db.select().from(boards).all().map((b) => [b.id, b]));
  const cliMap = new Map(db.select().from(clients).all().map((c) => [c.id, c.name]));
  const staffMap = new Map(db.select().from(staff).all().map((u) => [u.id, u.fullName]));

  return rows.map((r) => {
    const b = boardMap.get(r.boardId);
    return {
      ...r,
      boardName: b?.name ?? 'صنف محذوف',
      boardSku: b?.skuCode ?? '',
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

  sqlite.transaction(() => {
    const boardRow = db.select().from(boards).where(eq(boards.id, payload.boardId)).get();
    if (!boardRow) throw new Error('الصنف المختار غير موجود');

    let currentWholeQty = boardRow.wholeQty;

    // 1. Whole boards deduction if requested
    if (payload.wholeQtyToSell > 0) {
      const qtyWhole = Math.round(payload.wholeQtyToSell);
      if (qtyWhole > currentWholeQty) {
        throw new Error(
          `الكمية المطلوبة (${qtyWhole}) أكبر من الألواح الكاملة المتوفرة (${currentWholeQty})`,
        );
      }
      const unitPrice = payload.wholeUnitPrice ?? boardRow.defaultSellingPrice;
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
          isPartial: 0,
          cutMode: 'whole',
          qty: qtyWhole,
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
      currentWholeQty -= qtyWhole;
      db.update(boards)
        .set({ wholeQty: currentWholeQty })
        .where(eq(boards.id, boardRow.id))
        .run();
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
              })
              .returning()
              .get();
            createdPieceIds.push(p.id);
          }
        }
      } else {
        // 2D guillotine cut: consumes source (whole or remnant) and produces up to 2 remnants
        const dir = payload.cutDirection ?? 'length_first';
        const candidates: { l: number; w: number; note: string }[] = [];
        if (dir === 'length_first') {
          if (remainL > 0.1) {
            candidates.push({
              l: remainL,
              w: sourceWidth,
              note: `متبقي طولي من قص ثنائي ${cutL}×${cutW} سم`,
            });
          }
          if (remainW > 0.1) {
            candidates.push({
              l: cutL,
              w: remainW,
              note: `متبقي عرضي من قص ثنائي ${cutL}×${cutW} سم`,
            });
          }
        } else {
          if (remainW > 0.1) {
            candidates.push({
              l: sourceLength,
              w: remainW,
              note: `متبقي عرضي كامل من قص ثنائي ${cutL}×${cutW} سم`,
            });
          }
          if (remainL > 0.1) {
            candidates.push({
              l: remainL,
              w: cutW,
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
            })
            .returning()
            .get();
          createdPieceIds.push(p.id);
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
