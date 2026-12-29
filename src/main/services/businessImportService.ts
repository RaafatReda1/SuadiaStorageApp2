import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { getLiveDb, getWriteSqlite } from '../db/connection';
import {
  boardPieces,
  boardVariants,
  boards,
  categories,
  clients,
  colors,
  stockIn,
  stockOut,
  suppliers,
} from '../db/schema';
import { writeAuditLog } from '../db/helpers';
import { createFilteredBackup } from './backupService';
import type {
  BackupManifest,
  BusinessImportMode,
  DbImportPreview,
  SmartImportExecutionResult,
} from '../../shared/types/backup';

function norm(s: unknown): string {
  return String(s ?? '')
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

function resolveDbFile(sourcePath: string): { dbFile: string; sourceKind: 'backup_folder' | 'sqlite_db'; manifest: BackupManifest | null } {
  const stat = fs.statSync(sourcePath);
  if (stat.isDirectory()) {
    const manifestPath = path.join(sourcePath, 'manifest.json');
    let manifest: BackupManifest | null = null;
    if (fs.existsSync(manifestPath)) {
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as BackupManifest;
    }
    const candidate = path.join(sourcePath, manifest?.dbFileName || 'snapshot.db');
    if (fs.existsSync(candidate)) return { dbFile: candidate, sourceKind: 'backup_folder', manifest };
    const found = fs.readdirSync(sourcePath).find((f) => /\.(db|sqlite|sqlite3)$/i.test(f));
    if (!found) throw new Error('لم يتم العثور على ملف قاعدة بيانات داخل المجلد المختار');
    return { dbFile: path.join(sourcePath, found), sourceKind: 'backup_folder', manifest };
  }
  if (!/\.(db|sqlite|sqlite3)$/i.test(sourcePath)) {
    throw new Error('يرجى اختيار ملف قاعدة بيانات (.db / .sqlite) أو مجلد نسخة احتياطية');
  }
  return { dbFile: sourcePath, sourceKind: 'sqlite_db', manifest: null };
}

function tableExists(sqlite: Database.Database, name: string): boolean {
  const row = sqlite.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(name);
  return Boolean(row);
}

function safeCount(sqlite: Database.Database, name: string): number {
  if (!tableExists(sqlite, name)) return 0;
  const row = sqlite.prepare(`SELECT COUNT(*) AS c FROM "${name}"`).get() as { c: number };
  return row?.c ?? 0;
}

function safeAll(sqlite: Database.Database, name: string): Record<string, unknown>[] {
  if (!tableExists(sqlite, name)) return [];
  return sqlite.prepare(`SELECT * FROM "${name}"`).all() as Record<string, unknown>[];
}

export function clearBusinessTablesOnly(): void {
  const live = getLiveDb();
  live.delete(stockOut).run();
  live.delete(stockIn).run();
  live.delete(boardPieces).run();
  live.delete(boardVariants).run();
  live.delete(boards).run();
  live.delete(clients).run();
  live.delete(suppliers).run();
  live.delete(colors).run();
  live.delete(categories).run();
}

export function createSafetyBackup(defaultBackupsDir: string, actor: { id: number | null; fullName: string }): string {
  const stamp = new Date().toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-');
  const m = createFilteredBackup(
    {
      folderName: `auto_before_import_${stamp}`,
      useDefaultPath: true,
      notes: 'نسخة أمان تلقائية قبل استبدال بيانات العمل',
      filter: {},
    },
    defaultBackupsDir,
    actor,
  );
  return m.folderName;
}

export function inspectBusinessDb(sourcePath: string): DbImportPreview {
  const { dbFile, sourceKind, manifest } = resolveDbFile(sourcePath);
  const src = new Database(dbFile, { readonly: true });
  try {
    return {
      sourcePath,
      sourceName: path.basename(sourcePath),
      sourceKind,
      manifest,
      counts: {
        categories: safeCount(src, 'categories'),
        colors: safeCount(src, 'colors'),
        suppliers: safeCount(src, 'suppliers'),
        clients: safeCount(src, 'clients'),
        boards: safeCount(src, 'boards'),
        boardPieces: safeCount(src, 'board_pieces'),
        stockIn: safeCount(src, 'stock_in'),
        stockOut: safeCount(src, 'stock_out'),
      },
    };
  } finally {
    src.close();
  }
}

export function importBusinessDataFromDb(
  sourcePath: string,
  mode: BusinessImportMode,
  defaultBackupsDir: string,
  actor: { id: number | null; fullName: string },
): SmartImportExecutionResult {
  const { dbFile } = resolveDbFile(sourcePath);
  const safetyBackupName = mode === 'replace' ? createSafetyBackup(defaultBackupsDir, actor) : undefined;
  const src = new Database(dbFile, { readonly: true });
  const live = getLiveDb();
  const sqlite = getWriteSqlite();

  const res: SmartImportExecutionResult = {
    mode,
    safetyBackupName,
    categoriesAdded: 0,
    colorsAdded: 0,
    suppliersAdded: 0,
    clientsAdded: 0,
    boardsAdded: 0,
    piecesAdded: 0,
    stockInAdded: 0,
    stockOutAdded: 0,
    skippedDuplicates: 0,
  };

  try {
    const srcCats = safeAll(src, 'categories');
    const srcCols = safeAll(src, 'colors');
    const srcSups = safeAll(src, 'suppliers');
    const srcClis = safeAll(src, 'clients');
    const srcBoards = safeAll(src, 'boards');
    const srcPieces = safeAll(src, 'board_pieces');
    const srcIn = safeAll(src, 'stock_in');
    const srcOut = safeAll(src, 'stock_out');

    sqlite.transaction(() => {
      if (mode === 'replace') clearBusinessTablesOnly();

      const catMap = new Map<number, number>();
      const exCats = new Map(live.select().from(categories).all().map((c) => [norm(c.name), c.id]));
      for (const r of srcCats) {
        const name = String(r.name ?? '').trim();
        if (!name) continue;
        const found = exCats.get(norm(name));
        if (found) { catMap.set(Number(r.id), found); res.skippedDuplicates += 1; continue; }
        const ins = live.insert(categories).values({ name, materialType: String(r.material_type ?? 'marble') }).returning().get();
        exCats.set(norm(name), ins.id);
        catMap.set(Number(r.id), ins.id);
        res.categoriesAdded += 1;
      }

      const colMap = new Map<number, number>();
      const exCols = new Map(live.select().from(colors).all().map((c) => [norm(c.primaryName), c.id]));
      for (const r of srcCols) {
        const name = String(r.primary_name ?? '').trim();
        if (!name) continue;
        const found = exCols.get(norm(name));
        if (found) { colMap.set(Number(r.id), found); res.skippedDuplicates += 1; continue; }
        const ins = live.insert(colors).values({
          primaryName: name,
          baseHex: String(r.base_hex ?? '#d8dad3'),
          patternType: String(r.pattern_type ?? 'solid'),
          secondaryHex: (r.secondary_hex as string) ?? null,
          accentHex: (r.accent_hex as string) ?? null,
          variantsJson: (r.variants_json as string) ?? null,
          swatchImagePath: (r.swatch_image_path as string) ?? null,
        }).returning().get();
        exCols.set(norm(name), ins.id);
        colMap.set(Number(r.id), ins.id);
        res.colorsAdded += 1;
      }

      const supMap = new Map<number, number>();
      const exSups = new Map(live.select().from(suppliers).all().map((s) => [norm(s.name), s.id]));
      for (const r of srcSups) {
        const name = String(r.name ?? '').trim();
        if (!name) continue;
        const found = exSups.get(norm(name));
        if (found) { supMap.set(Number(r.id), found); res.skippedDuplicates += 1; continue; }
        const ins = live.insert(suppliers).values({
          name,
          phone: (r.phone as string) ?? null,
          email: (r.email as string) ?? null,
          notes: (r.notes as string) ?? null,
        }).returning().get();
        exSups.set(norm(name), ins.id);
        supMap.set(Number(r.id), ins.id);
        res.suppliersAdded += 1;
      }

      const cliMap = new Map<number, number>();
      const exClis = new Map(live.select().from(clients).all().map((c) => [norm(c.name), c.id]));
      for (const r of srcClis) {
        const name = String(r.name ?? '').trim();
        if (!name) continue;
        const found = exClis.get(norm(name));
        if (found) { cliMap.set(Number(r.id), found); res.skippedDuplicates += 1; continue; }
        const ins = live.insert(clients).values({
          name,
          clientType: String(r.client_type ?? 'client'),
          phone: (r.phone as string) ?? null,
          email: (r.email as string) ?? null,
          notes: (r.notes as string) ?? null,
        }).returning().get();
        exClis.set(norm(name), ins.id);
        cliMap.set(Number(r.id), ins.id);
        res.clientsAdded += 1;
      }

      const boardMap = new Map<number, number>();
      const exBoards = new Map(live.select().from(boards).all().map((b) => [norm(b.skuCode), b.id]));
      for (const r of srcBoards) {
        const sku = String(r.sku_code ?? '').trim();
        if (!sku) continue;
        const found = exBoards.get(norm(sku));
        if (found) { boardMap.set(Number(r.id), found); res.skippedDuplicates += 1; continue; }
        const ins = live.insert(boards).values({
          skuCode: sku,
          name: String(r.name ?? sku),
          materialType: String(r.material_type ?? 'marble'),
          categoryId: r.category_id ? catMap.get(Number(r.category_id)) ?? null : null,
          colorId: r.color_id ? colMap.get(Number(r.color_id)) ?? null : null,
          primarySupplierId: r.primary_supplier_id ? supMap.get(Number(r.primary_supplier_id)) ?? null : null,
          lengthCm: Number(r.length_cm ?? 0),
          widthCm: Number(r.width_cm ?? 0),
          thicknessCm: Number(r.thickness_cm ?? 1.2),
          defaultCost: Number(r.default_cost ?? 0),
          defaultSellingPrice: Number(r.default_selling_price ?? 0),
          pricePerMeter1d: r.price_per_meter_1d != null ? Number(r.price_per_meter_1d) : null,
          pricePerSqm2d: r.price_per_sqm_2d != null ? Number(r.price_per_sqm_2d) : null,
          openingBalance: Number(r.opening_balance ?? 0),
          wholeQty: Number(r.whole_qty ?? 0),
          reorderLevel: Number(r.reorder_level ?? 5),
        }).returning().get();
        exBoards.set(norm(sku), ins.id);
        boardMap.set(Number(r.id), ins.id);
        res.boardsAdded += 1;
      }

      const pieceMap = new Map<number, number>();
      const exPieces = new Set(live.select().from(boardPieces).all().map((p) => norm(p.pieceCode)));
      for (const r of srcPieces) {
        const bId = boardMap.get(Number(r.board_id));
        const pCode = String(r.piece_code ?? '').trim();
        if (!bId || !pCode) continue;
        if (exPieces.has(norm(pCode))) { res.skippedDuplicates += 1; continue; }
        const ins = live.insert(boardPieces).values({
          boardId: bId,
          pieceCode: pCode,
          originalLengthCm: Number(r.original_length_cm ?? 0),
          originalWidthCm: Number(r.original_width_cm ?? 0),
          remainingLengthCm: Number(r.remaining_length_cm ?? 0),
          remainingWidthCm: Number(r.remaining_width_cm ?? 0),
          isPartial: Number(r.is_partial ?? 1),
          status: String(r.status ?? 'partial'),
          parentPieceId: null,
          batchNumber: (r.batch_number as string) ?? null,
          notes: (r.notes as string) ?? null,
        }).returning().get();
        exPieces.add(norm(pCode));
        pieceMap.set(Number(r.id), ins.id);
        res.piecesAdded += 1;
      }

      const exIn = new Set(live.select().from(stockIn).all().map((x) => norm(x.movementCode)));
      for (const r of srcIn) {
        const bId = boardMap.get(Number(r.board_id));
        const mCode = String(r.movement_code ?? '').trim();
        if (!bId || !mCode) continue;
        if (exIn.has(norm(mCode))) { res.skippedDuplicates += 1; continue; }
        live.insert(stockIn).values({
          movementCode: mCode,
          movementDate: String(r.movement_date ?? new Date().toISOString().slice(0, 10)),
          invoiceNumber: (r.invoice_number as string) ?? null,
          boardId: bId,
          supplierId: r.supplier_id ? supMap.get(Number(r.supplier_id)) ?? null : null,
          qty: Number(r.qty ?? 1),
          cost: Number(r.cost ?? 0),
          sellingPrice: Number(r.selling_price ?? 0),
          pricePerMeter1d: r.price_per_meter_1d != null ? Number(r.price_per_meter_1d) : null,
          pricePerSqm2d: r.price_per_sqm_2d != null ? Number(r.price_per_sqm_2d) : null,
          totalCost: Number(r.total_cost ?? 0),
          batchNumber: (r.batch_number as string) ?? null,
          notes: (r.notes as string) ?? null,
          createdBy: actor.id,
        }).run();
        exIn.add(norm(mCode));
        res.stockInAdded += 1;
      }

      const exOut = new Set(live.select().from(stockOut).all().map((x) => norm(x.movementCode)));
      for (const r of srcOut) {
        const bId = boardMap.get(Number(r.board_id));
        const mCode = String(r.movement_code ?? '').trim();
        if (!bId || !mCode) continue;
        if (exOut.has(norm(mCode))) { res.skippedDuplicates += 1; continue; }
        live.insert(stockOut).values({
          movementCode: mCode,
          movementDate: String(r.movement_date ?? new Date().toISOString().slice(0, 10)),
          invoiceOrWoNumber: (r.invoice_or_wo_number as string) ?? null,
          boardId: bId,
          clientId: r.client_id ? cliMap.get(Number(r.client_id)) ?? null : null,
          outType: String(r.out_type ?? 'sale'),
          isPartial: Number(r.is_partial ?? 0),
          cutMode: String(r.cut_mode ?? 'whole'),
          cutLengthCm: r.cut_length_cm != null ? Number(r.cut_length_cm) : null,
          cutWidthCm: r.cut_width_cm != null ? Number(r.cut_width_cm) : null,
          sourcePieceId: r.source_piece_id ? pieceMap.get(Number(r.source_piece_id)) ?? null : null,
          createdPieceIdsJson: null,
          qty: Number(r.qty ?? 1),
          unitPrice: Number(r.unit_price ?? 0),
          totalPrice: Number(r.total_price ?? 0),
          pricingSource: String(r.pricing_source ?? 'whole_board'),
          notes: (r.notes as string) ?? null,
          createdBy: actor.id,
        }).run();
        exOut.add(norm(mCode));
        res.stockOutAdded += 1;
      }

      writeAuditLog({
        staffId: actor.id,
        action: 'business_db_import',
        entityType: 'system',
        summaryAr: `استيراد بيانات عمل (${mode === 'merge' ? 'دمج' : 'استبدال'}) من ${path.basename(sourcePath)} — أصناف: ${res.boardsAdded}، وارد: ${res.stockInAdded}، منصرف: ${res.stockOutAdded}`,
      });
    })();
    return res;
  } finally {
    src.close();
  }
}
