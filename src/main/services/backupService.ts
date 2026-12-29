import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { getBackupModeState, getLiveDb } from "../db/connection";
import { runMigrations } from "../db/migrations";
import {
  auditLogs,
  boardPieces,
  boardVariants,
  boards,
  categories,
  clients,
  colors,
  stockIn,
  stockOut,
  suppliers,
} from "../db/schema";
import { writeAuditLog } from "../db/helpers";
import type {
  BackupManifest,
  CreateBackupPayload,
} from "../../shared/types/backup";

function sanitizeFolderName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "_");
  if (cleaned) return cleaned;
  const now = new Date();
  return `backup_${now.toISOString().slice(0, 16).replace("T", "_").replace(":", "-")}`;
}

export function resolveDefaultBackupsDir(
  appBaseDir: string,
  fallbackUserDataDir: string,
): string {
  const primary = path.join(appBaseDir, "backups");
  try {
    fs.mkdirSync(primary, { recursive: true });
    return primary;
  } catch {
    const fallback = path.join(fallbackUserDataDir, "backups");
    fs.mkdirSync(fallback, { recursive: true });
    return fallback;
  }
}

export function listBackupsInDir(baseDir: string): BackupManifest[] {
  if (!fs.existsSync(baseDir)) return [];
  const entries = fs.readdirSync(baseDir, { withFileTypes: true });
  const manifests: BackupManifest[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const folderPath = path.join(baseDir, entry.name);
    const manifestPath = path.join(folderPath, "manifest.json");
    if (!fs.existsSync(manifestPath)) continue;
    try {
      const parsed = JSON.parse(
        fs.readFileSync(manifestPath, "utf-8"),
      ) as BackupManifest;
      manifests.push({ ...parsed, folderPath });
    } catch {
      // Skip invalid backup folder
    }
  }
  return manifests.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createFilteredBackup(
  payload: CreateBackupPayload,
  defaultBackupsDir: string,
  creator: { id: number | null; fullName: string },
): BackupManifest {
  const targetRoot = payload.useDefaultPath
    ? defaultBackupsDir
    : payload.customBasePath?.trim()
      ? path.join(payload.customBasePath.trim(), "backups")
      : defaultBackupsDir;

  fs.mkdirSync(targetRoot, { recursive: true });
  const folderName = sanitizeFolderName(payload.folderName);
  const folderPath = path.join(targetRoot, folderName);
  fs.mkdirSync(folderPath, { recursive: true });

  const dbFileName = "snapshot.db";
  const dbPath = path.join(folderPath, dbFileName);
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
  }

  const liveDb = getLiveDb();
  const f = payload.filter;
  const from = f.fromDate || "";
  const to = f.toDate || "";
  const inDate = (d: string) => {
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  };

  let selBoards = liveDb.select().from(boards).all();
  if (f.boardIds && f.boardIds.length > 0) {
    const idSet = new Set(f.boardIds);
    selBoards = selBoards.filter((b) => idSet.has(b.id));
  }
  if (f.materialTypes && f.materialTypes.length > 0) {
    const mSet = new Set(f.materialTypes);
    selBoards = selBoards.filter((b) =>
      mSet.has(b.materialType as "marble" | "wood" | "other"),
    );
  }
  if (f.categoryIds && f.categoryIds.length > 0) {
    const cSet = new Set(f.categoryIds);
    selBoards = selBoards.filter(
      (b) => b.categoryId !== null && cSet.has(b.categoryId),
    );
  }
  const boardIdSet = new Set(selBoards.map((b) => b.id));

  const selPieces = liveDb
    .select()
    .from(boardPieces)
    .all()
    .filter((p) => boardIdSet.has(p.boardId));

  const selVariants = liveDb
    .select()
    .from(boardVariants)
    .all()
    .filter((v) => boardIdSet.has(v.boardId));

  const selIn = liveDb
    .select()
    .from(stockIn)
    .all()
    .filter((r) => boardIdSet.has(r.boardId) && inDate(r.movementDate));

  const selOut = liveDb
    .select()
    .from(stockOut)
    .all()
    .filter((r) => boardIdSet.has(r.boardId) && inDate(r.movementDate));

  const catIds = new Set(selBoards.map((b) => b.categoryId).filter(Boolean));
  const colorIds = new Set(selBoards.map((b) => b.colorId).filter(Boolean));
  const supIds = new Set([
    ...selBoards.map((b) => b.primarySupplierId).filter(Boolean),
    ...selIn.map((r) => r.supplierId).filter(Boolean),
  ]);
  const cliIds = new Set(selOut.map((r) => r.clientId).filter(Boolean));

  const selCats = liveDb
    .select()
    .from(categories)
    .all()
    .filter((c) => catIds.has(c.id));
  const selColors = liveDb
    .select()
    .from(colors)
    .all()
    .filter((c) => colorIds.has(c.id));
  const selSups = liveDb
    .select()
    .from(suppliers)
    .all()
    .filter((s) => supIds.has(s.id));
  const selClis = liveDb
    .select()
    .from(clients)
    .all()
    .filter((c) => cliIds.has(c.id));
  const selLogs = f.includeAuditLogs
    ? liveDb
        .select()
        .from(auditLogs)
        .all()
        .filter((l) => inDate(l.createdAt.slice(0, 10)))
    : [];

  const snap = new Database(dbPath);
  runMigrations(snap);
  snap.pragma("foreign_keys = OFF");

  snap.transaction(() => {
    const insCat = snap.prepare(
      "INSERT INTO categories (id, name, material_type, created_at) VALUES (?, ?, ?, ?)",
    );
    for (const r of selCats)
      insCat.run(r.id, r.name, r.materialType, r.createdAt);

    const insColor = snap.prepare(
      "INSERT INTO colors (id, primary_name, base_hex, pattern_type, secondary_hex, accent_hex, variants_json, swatch_image_path, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    );
    for (const r of selColors) {
      insColor.run(
        r.id,
        r.primaryName,
        r.baseHex,
        r.patternType,
        r.secondaryHex,
        r.accentHex,
        r.variantsJson,
        r.swatchImagePath,
        r.createdAt,
      );
    }

    const insSup = snap.prepare(
      "INSERT INTO suppliers (id, name, phone, email, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    );
    for (const r of selSups)
      insSup.run(r.id, r.name, r.phone, r.email, r.notes, r.createdAt);

    const insCli = snap.prepare(
      "INSERT INTO clients (id, name, client_type, phone, email, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    for (const r of selClis)
      insCli.run(
        r.id,
        r.name,
        r.clientType,
        r.phone,
        r.email,
        r.notes,
        r.createdAt,
      );

    const insBoard = snap.prepare(
      "INSERT INTO boards (id, sku_code, name, material_type, category_id, color_id, primary_supplier_id, length_cm, width_cm, thickness_cm, default_cost, default_selling_price, price_per_meter_1d, price_per_sqm_2d, opening_balance, whole_qty, reorder_level, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    );
    for (const r of selBoards) {
      insBoard.run(
        r.id,
        r.skuCode,
        r.name,
        r.materialType,
        r.categoryId,
        r.colorId,
        r.primarySupplierId,
        r.lengthCm,
        r.widthCm,
        r.thicknessCm,
        r.defaultCost,
        r.defaultSellingPrice,
        r.pricePerMeter1d,
        r.pricePerSqm2d,
        r.openingBalance,
        r.wholeQty,
        r.reorderLevel,
        r.createdAt,
      );
    }

    const insVariant = snap.prepare(
      'INSERT INTO board_variants (id, board_id, color_id, variant_name, total_meters, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    for (const r of selVariants) {
      insVariant.run(r.id, r.boardId, r.colorId, r.variantName, r.totalMeters, r.createdAt, r.updatedAt);
    }

    const insPiece = snap.prepare(
      "INSERT INTO board_pieces (id, board_id, piece_code, original_length_cm, original_width_cm, remaining_length_cm, remaining_width_cm, is_partial, status, parent_piece_id, batch_number, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    );
    for (const r of selPieces) {
      insPiece.run(
        r.id,
        r.boardId,
        r.pieceCode,
        r.originalLengthCm,
        r.originalWidthCm,
        r.remainingLengthCm,
        r.remainingWidthCm,
        r.isPartial,
        r.status,
        r.parentPieceId,
        r.batchNumber,
        r.notes,
        r.createdAt,
        r.updatedAt,
      );
    }

    const insIn = snap.prepare(
      "INSERT INTO stock_in (id, movement_code, movement_date, invoice_number, board_id, supplier_id, qty, cost, selling_price, price_per_meter_1d, price_per_sqm_2d, total_cost, batch_number, notes, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    );
    for (const r of selIn) {
      insIn.run(
        r.id,
        r.movementCode,
        r.movementDate,
        r.invoiceNumber,
        r.boardId,
        r.supplierId,
        r.qty,
        r.cost,
        r.sellingPrice,
        r.pricePerMeter1d,
        r.pricePerSqm2d,
        r.totalCost,
        r.batchNumber,
        r.notes,
        r.createdBy,
        r.createdAt,
      );
    }

    const insOut = snap.prepare(
      "INSERT INTO stock_out (id, movement_code, movement_date, invoice_or_wo_number, board_id, client_id, out_type, is_partial, cut_mode, cut_length_cm, cut_width_cm, source_piece_id, created_piece_ids_json, qty, unit_price, total_price, pricing_source, notes, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    );
    for (const r of selOut) {
      insOut.run(
        r.id,
        r.movementCode,
        r.movementDate,
        r.invoiceOrWoNumber,
        r.boardId,
        r.clientId,
        r.outType,
        r.isPartial,
        r.cutMode,
        r.cutLengthCm,
        r.cutWidthCm,
        r.sourcePieceId,
        r.createdPieceIdsJson,
        r.qty,
        r.unitPrice,
        r.totalPrice,
        r.pricingSource,
        r.notes,
        r.createdBy,
        r.createdAt,
      );
    }

    const insLog = snap.prepare(
      "INSERT INTO audit_logs (id, staff_id, action, entity_type, entity_id, summary_ar, payload_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    );
    for (const r of selLogs) {
      insLog.run(
        r.id,
        r.staffId,
        r.action,
        r.entityType,
        r.entityId,
        r.summaryAr,
        r.payloadJson,
        r.createdAt,
      );
    }
  })();
  snap.close();

  const parts: string[] = [];
  if (from || to)
    parts.push(`الفترة: ${from || "البداية"} إلى ${to || "الآن"}`);
  if (f.boardIds && f.boardIds.length > 0)
    parts.push(`${f.boardIds.length} أصناف محددة`);
  if (f.materialTypes && f.materialTypes.length > 0)
    parts.push(`خامات: ${f.materialTypes.join(", ")}`);
  const filterSummaryAr =
    parts.length > 0 ? parts.join(" | ") : "نسخة شاملة لجميع البيانات";

  const manifest: BackupManifest = {
    backupId: `bkp-${Date.now()}`,
    folderName,
    folderPath,
    dbFileName,
    createdAt: new Date().toISOString(),
    createdByName: creator.fullName,
    notes: payload.notes ?? "",
    filterSummaryAr,
    filter: f,
    counts: {
      boards: selBoards.length,
      boardPieces: selPieces.length,
      stockIn: selIn.length,
      stockOut: selOut.length,
    },
  };

  fs.writeFileSync(
    path.join(folderPath, "manifest.json"),
    JSON.stringify(manifest, null, 2),
    "utf-8",
  );

  writeAuditLog({
    staffId: creator.id,
    action: "backup_create",
    entityType: "backup",
    entityId: manifest.backupId,
    summaryAr: `إنشاء نسخة احتياطية: ${folderName} (${selBoards.length} صنف)`,
  });

  return manifest;
}

export function deleteBackupFolder(folderPath: string, staffId: number): void {
  const clean = path.resolve(folderPath);
  if (!fs.existsSync(clean) || !fs.existsSync(path.join(clean, "manifest.json"))) {
    throw new Error("المجلد المحدد ليس نسخة احتياطية صالحة");
  }
  const active = getBackupModeState();
  if (active.isActive && active.manifest && path.resolve(active.manifest.folderPath) === clean) {
    throw new Error("لا يمكن حذف النسخة المفتوحة حالياً للمعاينة؛ عد للبيانات الرئيسية أولاً");
  }
  const folderName = path.basename(clean);
  fs.rmSync(clean, { recursive: true, force: true });
  writeAuditLog({
    staffId,
    action: "backup_delete",
    entityType: "backup",
    entityId: folderName,
    summaryAr: `حذف النسخة الاحتياطية: ${folderName}`,
  });
}
