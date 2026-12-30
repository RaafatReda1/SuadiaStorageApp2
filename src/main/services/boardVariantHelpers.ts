import { eq } from 'drizzle-orm';
import type { getWriteDb } from '../db/connection';
import { boardVariants, boards, colors } from '../db/schema';
import type { CreateColorPayload } from '../../shared/types/inventory';

type Db = ReturnType<typeof getWriteDb>;

export function syncBoardWholeFromVariants(db: Db, boardId: number): number {
  const b = db.select().from(boards).where(eq(boards.id, boardId)).get();
  if (!b) return 0;
  const singleM = b.lengthCm / 100;
  const vars = db.select().from(boardVariants).where(eq(boardVariants.boardId, boardId)).all();
  if (vars.length === 0) return b.wholeQty;
  const wholeSum = vars.reduce((s, v) => s + (singleM > 0 ? Math.floor((v.totalMeters + 1e-6) / singleM) : 0), 0);
  db.update(boards).set({ wholeQty: wholeSum }).where(eq(boards.id, boardId)).run();
  return wholeSum;
}

export function ensureDefaultVariant(db: Db, boardId: number): typeof boardVariants.$inferSelect {
  const existing = db.select().from(boardVariants).where(eq(boardVariants.boardId, boardId)).all();
  if (existing.length > 0) return existing[0];
  const b = db.select().from(boards).where(eq(boards.id, boardId)).get();
  if (!b) throw new Error('الصنف غير موجود');
  const col = b.colorId ? db.select().from(colors).where(eq(colors.id, b.colorId)).get() : null;
  const initialMeters = Number(((b.wholeQty * b.lengthCm) / 100).toFixed(2));
  return db
    .insert(boardVariants)
    .values({
      boardId: b.id,
      colorId: b.colorId,
      variantName: col?.primaryName ?? b.name,
      totalMeters: initialMeters,
      reorderLevelMeters: b.reorderLevel ?? 5,
    })
    .returning()
    .get();
}

export function findOrCreateVariant(
  db: Db,
  params: {
    boardId: number;
    variantId?: number | null;
    variantName?: string;
    colorId?: number | null;
    newColor?: CreateColorPayload;
    createColorFn: (c: CreateColorPayload, dir: string) => { id: number; primaryName: string };
    swatchesDir: string;
  },
): typeof boardVariants.$inferSelect {
  if (params.variantId) {
    const found = db.select().from(boardVariants).where(eq(boardVariants.id, params.variantId)).get();
    if (found && found.boardId === params.boardId) {
      if (params.newColor?.swatchImageSourcePath) {
        const col = params.createColorFn(params.newColor, params.swatchesDir);
        db.update(boardVariants).set({ colorId: col.id, updatedAt: new Date().toISOString() }).where(eq(boardVariants.id, found.id)).run();
        return { ...found, colorId: col.id };
      }
      return found;
    }
  }

  let colorId = params.colorId ?? null;
  let variantName = params.variantName?.trim() ?? '';

  if (!colorId && params.newColor) {
    const col = params.createColorFn(params.newColor, params.swatchesDir);
    colorId = col.id;
    if (!variantName) variantName = col.primaryName;
  }

  const allVars = db.select().from(boardVariants).where(eq(boardVariants.boardId, params.boardId)).all();
  if (variantName) {
    const match = allVars.find((v) => v.variantName.trim().toLowerCase() === variantName.toLowerCase());
    if (match) {
      if (colorId && params.newColor?.swatchImageSourcePath) {
        db.update(boardVariants).set({ colorId, updatedAt: new Date().toISOString() }).where(eq(boardVariants.id, match.id)).run();
        return { ...match, colorId };
      }
      return match;
    }
  } else if (colorId) {
    const match = allVars.find((v) => v.colorId === colorId);
    if (match) return match;
  } else if (allVars.length > 0) {
    return allVars[0];
  }

  const parentBoard = db.select().from(boards).where(eq(boards.id, params.boardId)).get();
  if (!variantName) {
    const col = colorId ? db.select().from(colors).where(eq(colors.id, colorId)).get() : null;
    variantName = col?.primaryName ?? parentBoard?.name ?? 'أساسي';
  }

  return db
    .insert(boardVariants)
    .values({
      boardId: params.boardId,
      colorId,
      variantName,
      totalMeters: 0,
      reorderLevelMeters: parentBoard?.reorderLevel ?? 5,
    })
    .returning()
    .get();
}

export function adjustVariantMeters(db: Db, variantId: number, deltaMeters: number): number {
  const v = db.select().from(boardVariants).where(eq(boardVariants.id, variantId)).get();
  if (!v) throw new Error('المتغير اللوني غير موجود');
  const next = Number((v.totalMeters + deltaMeters).toFixed(2));
  if (next < -0.001) {
    throw new Error(`الرصيد المتاح من اللون (${v.variantName}) هو ${v.totalMeters} م فقط`);
  }
  const clamped = Math.max(0, next);
  db.update(boardVariants)
    .set({ totalMeters: clamped, updatedAt: new Date().toISOString() })
    .where(eq(boardVariants.id, variantId))
    .run();
  return clamped;
}

export function backfillMissingVariants(sqlite: { exec: (sql: string) => unknown }): void {
  sqlite.exec(`
    INSERT INTO board_variants (board_id, color_id, variant_name, total_meters, reorder_level_meters)
    SELECT b.id, b.color_id, COALESCE(c.primary_name, b.name),
      ROUND(COALESCE(b.whole_qty, 0) * (b.length_cm / 100.0) + COALESCE((
        SELECT SUM(bp.remaining_length_cm / 100.0) FROM board_pieces bp WHERE bp.board_id = b.id AND bp.status = 'partial'
      ), 0), 2),
      COALESCE(b.reorder_level, 5)
    FROM boards b
    LEFT JOIN colors c ON c.id = b.color_id
    WHERE NOT EXISTS (SELECT 1 FROM board_variants bv WHERE bv.board_id = b.id);
  `);
}
