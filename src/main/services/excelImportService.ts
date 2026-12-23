import fs from 'node:fs';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { eq } from 'drizzle-orm';
import { getWriteDb, getWriteSqlite } from '../db/connection';
import {
  boardPieces,
  boards,
  categories,
  clients,
  colors,
  stockIn,
  stockOut,
  suppliers,
} from '../db/schema';
import { writeAuditLog } from '../db/helpers';
import type {
  ClientType,
  MaterialType,
  PatternType,
} from '../../shared/types/inventory';
import type { ExcelImportResult } from '../../shared/types/api';

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object') {
    if ('result' in val && val.result !== undefined) return String(val.result);
    if ('richText' in val && Array.isArray(val.richText)) {
      return val.richText.map((r) => r.text).join('');
    }
    if (val instanceof Date) {
      return val.toISOString().slice(0, 10);
    }
  }
  return String(val).trim();
}

function cellToNumber(val: ExcelJS.CellValue): number {
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'result' in val) {
    const num = Number(val.result);
    return Number.isFinite(num) ? num : 0;
  }
  const cleaned = cellToString(val).replace(/,/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function cellToDate(val: ExcelJS.CellValue): string {
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  const str = cellToString(val);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  return new Date().toISOString().slice(0, 10);
}

function parseDimensions(dimStr: string): {
  lengthCm: number;
  widthCm: number;
  thicknessCm: number;
} {
  const nums = dimStr.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  return {
    lengthCm: nums[0] || 366,
    widthCm: nums[1] || 76,
    thicknessCm: nums[2] || 1.2,
  };
}

function inferColorSurface(name: string, categoryName: string): {
  baseHex: string;
  secondaryHex: string | null;
  accentHex: string | null;
  patternType: PatternType;
} {
  const n = name.toLowerCase();
  if (n.includes('أبيض ثلجي')) {
    return { baseHex: '#F7F8F9', secondaryHex: '#E5E7EB', accentHex: null, patternType: 'solid' };
  }
  if (n.includes('بيج') || n.includes('كريمي')) {
    return { baseHex: '#E9DFC9', secondaryHex: '#D8C9AB', accentHex: null, patternType: 'solid' };
  }
  if (n.includes('كالاكاتا') || n.includes('ذهب')) {
    return { baseHex: '#F4F3EF', secondaryHex: '#B6B0A4', accentHex: '#C59D3C', patternType: 'bold_veins' };
  }
  if (n.includes('ستاتواريو')) {
    return { baseHex: '#F2F3F5', secondaryHex: '#808892', accentHex: '#4E555E', patternType: 'bold_veins' };
  }
  if (n.includes('إمبيرادور') || n.includes('بني')) {
    return { baseHex: '#8B6548', secondaryHex: '#D2B598', accentHex: '#593D2A', patternType: 'light_veins' };
  }
  if (n.includes('أسود') || n.includes('جلاكسي')) {
    return { baseHex: '#181A1D', secondaryHex: '#3A3F47', accentHex: '#D4AF37', patternType: 'speckled_mosaic' };
  }
  if (n.includes('ترازو')) {
    return { baseHex: '#EBECE9', secondaryHex: '#7A8188', accentHex: '#B69A72', patternType: 'speckled_mosaic' };
  }
  if (n.includes('لؤلؤي')) {
    return { baseHex: '#E6E7E3', secondaryHex: '#C8CBC5', accentHex: '#FFFFFF', patternType: 'quartz' };
  }
  if (n.includes('خرساني') || n.includes('رمادي فاتح')) {
    return {
      baseHex: n.includes('خرساني') ? '#8F959A' : '#CBD1D6',
      secondaryHex: '#686E74',
      accentHex: '#B5BCC2',
      patternType: n.includes('خرساني') ? 'quartz' : 'solid',
    };
  }
  if (categoryName.includes('عروق بارزة')) {
    return { baseHex: '#F0EFEA', secondaryHex: '#7B7D80', accentHex: null, patternType: 'bold_veins' };
  }
  if (categoryName.includes('عروق خفيفة')) {
    return { baseHex: '#DDD3C4', secondaryHex: '#9C8D79', accentHex: null, patternType: 'light_veins' };
  }
  if (categoryName.includes('حبيبي') || categoryName.includes('موزاييك')) {
    return { baseHex: '#D7D8D4', secondaryHex: '#525860', accentHex: '#98A0A8', patternType: 'speckled_mosaic' };
  }
  if (categoryName.includes('كوارتز')) {
    return { baseHex: '#E0E2DF', secondaryHex: '#9EA4A1', accentHex: '#FFFFFF', patternType: 'quartz' };
  }
  return { baseHex: '#E5E7EB', secondaryHex: '#C9CDD4', accentHex: null, patternType: 'solid' };
}

function inferMaterialType(name: string, catName: string): MaterialType {
  const combined = `${name} ${catName}`;
  if (combined.includes('خشب') || combined.includes('بلوط') || combined.includes('جوز')) {
    return 'wood';
  }
  return 'marble';
}

function inferClientType(name: string): ClientType {
  if (name.includes('ورشة')) return 'workshop';
  if (name.includes('مشروع') || name.includes('فيلا') || name.includes('فندق')) {
    return 'project';
  }
  return 'client';
}

async function loadWorkbookSafely(filePath: string): Promise<ExcelJS.Workbook> {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.readFile(filePath);
    return workbook;
  } catch {
    // Some Excel files contain chart drawings that trigger a known exceljs bug
    // ("Cannot read properties of undefined (reading 'anchors')").
    // Strip drawings/charts from the zip in-memory while preserving all sheets & values.
    const raw = fs.readFileSync(filePath);
    const zip = await JSZip.loadAsync(raw);
    for (const key of Object.keys(zip.files)) {
      if (key.startsWith('xl/drawings/') || key.startsWith('xl/charts/')) {
        zip.remove(key);
      }
    }
    for (const key of Object.keys(zip.files)) {
      if (/^xl\/worksheets\/sheet\d+\.xml$/.test(key)) {
        const xml = await zip.files[key].async('string');
        zip.file(key, xml.replace(/<drawing\b[^>]*\/>/g, ''));
      } else if (/^xl\/worksheets\/_rels\/sheet\d+\.xml\.rels$/.test(key)) {
        const xml = await zip.files[key].async('string');
        zip.file(
          key,
          xml.replace(/<Relationship\b[^>]*drawing[^>]*\/>/gi, ''),
        );
      }
    }
    const cleaned = await zip.generateAsync({ type: 'nodebuffer' });
    const cleanWb = new ExcelJS.Workbook();
    await cleanWb.xlsx.load(cleaned as unknown as ExcelJS.Buffer);
    return cleanWb;
  }
}

export async function importExcelWorkbook(
  filePath: string,
  options: { replaceExisting?: boolean; staffId?: number | null } = {},
): Promise<ExcelImportResult> {
  if (!fs.existsSync(filePath)) {
    throw new Error(`ملف الإكسل غير موجود: ${filePath}`);
  }
  const workbook = await loadWorkbookSafely(filePath);

  const db = getWriteDb();
  const sqlite = getWriteSqlite();

  let categoriesAdded = 0;
  let colorsAdded = 0;
  let suppliersAdded = 0;
  let clientsAdded = 0;
  let boardsImported = 0;
  let stockInImported = 0;
  let stockOutImported = 0;

  const ensureCategory = (name: string, material: MaterialType = 'marble') => {
    const clean = name.trim();
    if (!clean) return null;
    const found = db.select().from(categories).where(eq(categories.name, clean)).get();
    if (found) return found.id;
    const inserted = db.insert(categories).values({ name: clean, materialType: material }).returning().get();
    categoriesAdded += 1;
    return inserted.id;
  };

  const ensureSupplier = (name: string) => {
    const clean = name.trim();
    if (!clean) return null;
    const found = db.select().from(suppliers).where(eq(suppliers.name, clean)).get();
    if (found) return found.id;
    const inserted = db.insert(suppliers).values({ name: clean }).returning().get();
    suppliersAdded += 1;
    return inserted.id;
  };

  const ensureClient = (name: string) => {
    const clean = name.trim();
    if (!clean) return null;
    const found = db.select().from(clients).where(eq(clients.name, clean)).get();
    if (found) return found.id;
    const inserted = db
      .insert(clients)
      .values({ name: clean, clientType: inferClientType(clean) })
      .returning()
      .get();
    clientsAdded += 1;
    return inserted.id;
  };

  sqlite.transaction(() => {
    if (options.replaceExisting) {
      db.delete(stockOut).run();
      db.delete(stockIn).run();
      db.delete(boardPieces).run();
      db.delete(boards).run();
    }

    const listsSheet = workbook.getWorksheet('القوائم');
    if (listsSheet) {
      listsSheet.eachRow((row, rowNumber) => {
        if (rowNumber <= 1) return;
        const cat = cellToString(row.getCell(1).value);
        const sup = cellToString(row.getCell(2).value);
        const cli = cellToString(row.getCell(3).value);
        if (cat) ensureCategory(cat, 'marble');
        if (sup) ensureSupplier(sup);
        if (cli) ensureClient(cli);
      });
    }

    const boardIdBySku = new Map<string, number>();
    const catalogSheet = workbook.getWorksheet('دليل الأصناف والمخزون');
    if (catalogSheet) {
      catalogSheet.eachRow((row, rowNumber) => {
        if (rowNumber <= 4) return;
        const sku = cellToString(row.getCell(1).value);
        const name = cellToString(row.getCell(2).value);
        if (!sku || !name || sku.includes('الإجمالي')) return;

        const catName = cellToString(row.getCell(3).value);
        const dimStr = cellToString(row.getCell(4).value);
        const supName = cellToString(row.getCell(5).value);
        const cost = cellToNumber(row.getCell(6).value);
        const sellingPrice = cellToNumber(row.getCell(7).value);
        const openingBalance = Math.round(cellToNumber(row.getCell(8).value));
        const reorderLevel = Math.round(cellToNumber(row.getCell(12).value)) || 5;

        const materialType = inferMaterialType(name, catName);
        const categoryId = ensureCategory(catName, materialType);
        const primarySupplierId = ensureSupplier(supName);
        const dims = parseDimensions(dimStr);

        const existingBoard = db
          .select()
          .from(boards)
          .where(eq(boards.skuCode, sku))
          .get();

        if (existingBoard) {
          boardIdBySku.set(sku, existingBoard.id);
          return;
        }

        const surf = inferColorSurface(name, catName);
        const colorRow = db
          .insert(colors)
          .values({
            primaryName: name,
            baseHex: surf.baseHex,
            secondaryHex: surf.secondaryHex,
            accentHex: surf.accentHex,
            patternType: surf.patternType,
            variantsJson: JSON.stringify({ category: catName }),
          })
          .returning()
          .get();
        colorsAdded += 1;

        const inserted = db
          .insert(boards)
          .values({
            skuCode: sku,
            name,
            materialType,
            categoryId,
            colorId: colorRow.id,
            primarySupplierId,
            lengthCm: dims.lengthCm,
            widthCm: dims.widthCm,
            thicknessCm: dims.thicknessCm,
            defaultCost: cost,
            defaultSellingPrice: sellingPrice,
            pricePerMeter1d: null,
            pricePerSqm2d: null,
            openingBalance,
            wholeQty: openingBalance,
            reorderLevel,
          })
          .returning()
          .get();
        boardIdBySku.set(sku, inserted.id);
        boardsImported += 1;
      });
    }

    const inSheet = workbook.getWorksheet('حركة الوارد');
    if (inSheet) {
      inSheet.eachRow((row, rowNumber) => {
        if (rowNumber <= 4) return;
        const moveCode = cellToString(row.getCell(1).value);
        const sku = cellToString(row.getCell(5).value);
        if (!moveCode || !sku) return;
        const existingMove = db
          .select()
          .from(stockIn)
          .where(eq(stockIn.movementCode, moveCode))
          .get();
        if (existingMove) return;

        const boardId = boardIdBySku.get(sku);
        if (!boardId) return;
        const movementDate = cellToDate(row.getCell(2).value);
        const invoiceNumber = cellToString(row.getCell(3).value) || null;
        const supplierId = ensureSupplier(cellToString(row.getCell(4).value));
        const qty = Math.round(cellToNumber(row.getCell(7).value));
        const cost = cellToNumber(row.getCell(8).value);
        const batchNumber = cellToString(row.getCell(10).value) || null;
        const notes = cellToString(row.getCell(11).value) || null;
        if (qty <= 0) return;

        const boardRow = db.select().from(boards).where(eq(boards.id, boardId)).get();
        db.insert(stockIn)
          .values({
            movementCode: moveCode,
            movementDate,
            invoiceNumber,
            boardId,
            supplierId,
            qty,
            cost,
            sellingPrice: boardRow?.defaultSellingPrice ?? 0,
            pricePerMeter1d: null,
            pricePerSqm2d: null,
            totalCost: qty * cost,
            batchNumber,
            notes,
            createdBy: options.staffId ?? null,
          })
          .run();
        stockInImported += 1;
      });
    }

    const outSheet = workbook.getWorksheet('حركة المنصرف');
    if (outSheet) {
      outSheet.eachRow((row, rowNumber) => {
        if (rowNumber <= 4) return;
        const moveCode = cellToString(row.getCell(1).value);
        const sku = cellToString(row.getCell(5).value);
        if (!moveCode || !sku) return;
        const existingMove = db
          .select()
          .from(stockOut)
          .where(eq(stockOut.movementCode, moveCode))
          .get();
        if (existingMove) return;

        const boardId = boardIdBySku.get(sku);
        if (!boardId) return;
        const movementDate = cellToDate(row.getCell(2).value);
        const invoiceOrWoNumber = cellToString(row.getCell(3).value) || null;
        const clientName = cellToString(row.getCell(4).value);
        const clientId = ensureClient(clientName);
        const qty = cellToNumber(row.getCell(7).value);
        const unitPrice = cellToNumber(row.getCell(8).value);
        const notes = cellToString(row.getCell(10).value) || null;
        if (qty <= 0) return;

        db.insert(stockOut)
          .values({
            movementCode: moveCode,
            movementDate,
            invoiceOrWoNumber,
            boardId,
            clientId,
            outType:
              invoiceOrWoNumber?.startsWith('WO') || clientName.includes('ورشة')
                ? 'workshop'
                : 'sale',
            isPartial: 0,
            cutMode: 'whole',
            qty,
            unitPrice,
            totalPrice: qty * unitPrice,
            pricingSource: 'whole_board',
            notes,
            createdBy: options.staffId ?? null,
          })
          .run();
        stockOutImported += 1;
      });
    }

    // Reconcile wholeQty = openingBalance + sum(stock_in) - sum(whole stock_out)
    const allBoards = db.select().from(boards).all();
    const allIn = db.select().from(stockIn).all();
    const allOut = db.select().from(stockOut).all();

    for (const b of allBoards) {
      const sumIn = allIn
        .filter((r) => r.boardId === b.id)
        .reduce((acc, r) => acc + r.qty, 0);
      const sumOutWhole = allOut
        .filter((r) => r.boardId === b.id && r.isPartial === 0)
        .reduce((acc, r) => acc + r.qty, 0);
      const computedWhole = Math.max(0, b.openingBalance + sumIn - sumOutWhole);
      db.update(boards)
        .set({ wholeQty: computedWhole })
        .where(eq(boards.id, b.id))
        .run();
    }
  })();

  const finalBoards = db.select().from(boards).all();
  const totalWholeQty = finalBoards.reduce((s, b) => s + b.wholeQty, 0);
  const totalValue = finalBoards.reduce(
    (s, b) => s + b.wholeQty * b.defaultCost,
    0,
  );

  writeAuditLog({
    staffId: options.staffId ?? null,
    action: 'excel_import',
    entityType: 'boards',
    summaryAr: `استيراد بيانات من ملف Excel (${boardsImported} صنف، ${stockInImported} وارد، ${stockOutImported} منصرف)`,
  });

  return {
    categoriesAdded,
    colorsAdded,
    suppliersAdded,
    clientsAdded,
    boardsImported,
    stockInImported,
    stockOutImported,
    totalWholeQty,
    totalValue,
  };
}
