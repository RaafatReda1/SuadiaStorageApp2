import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { eq } from 'drizzle-orm';
import { getLiveDb, getWriteSqlite } from '../db/connection';
import { boards, categories, clients, colors, stockIn, stockOut, suppliers } from '../db/schema';
import { writeAuditLog } from '../db/helpers';
import { boardVariants } from '../db/schema';
import { clearBusinessTablesOnly, createSafetyBackup } from './businessImportService';
import { backfillMissingVariants, ensureDefaultVariant, syncBoardWholeFromVariants } from './boardVariantHelpers';
import { inferColorVisual } from './excelColorInfer';
import { parseGroupedInventorySheet } from './smartGroupedExcel';
import type {
  BusinessImportMode,
  ExcelImportInspection,
  SmartFieldKey,
  SmartImportExecutionResult,
  SmartSheetEntity,
  SmartSheetImportConfig,
  SmartSheetPreview,
} from '../../shared/types/backup';

const FIELD_PATTERNS: Array<{ key: SmartFieldKey; re: RegExp }> = [
  { key: 'skuCode', re: /^(sku|code|item.?code|id|ref)|كود|رمز|رقم الصنف|الباركود/i },
  { key: 'movementCode', re: /movement.?code|رقم الحرك/i },
  { key: 'invoiceNo', re: /invoice|inv\b|wo\b|order.?no|bill|receipt|فاتور|امر.?عمل|إيصال|ايصال|مستند/i },
  { key: 'batchNumber', re: /batch|lot|تشغيل|دفع/i },
  { key: 'date', re: /date|تاريخ|التاريخ|وقت/i },
  { key: 'price1d', re: /1d|طولي|متر.?طول|linear/i },
  { key: 'price2d', re: /2d|متر.?مربع|sqm|m2|مساح/i },
  { key: 'cost', re: /cost|purchase|buy|تكلف|سعر.?الشراء|شراء/i },
  { key: 'sellingPrice', re: /sell|retail|سعر.?البيع|بيع/i },
  { key: 'total', re: /total|amount|grand|اجمال|إجمال|المبلغ|صافي|قيمه|قيمة/i },
  { key: 'unitPrice', re: /unit.?price|price|rate|سعر.?الوحد|السعر|سعر/i },
  { key: 'openingBalance', re: /opening|initial|اول.?المد|بضاع.?اخر.?المد|اخر.?المد|افتتاحي/i },
  { key: 'reorderLevel', re: /reorder|min.?stock|threshold|حد.?الطلب|اعاد[هة].?الطلب|الحد.?الادن/i },
  { key: 'qty', re: /^(?!.*حال[هة]).*(qty|quant|stock|balance|count|كمي|العدد|عدد|الرصيد|رصيد|الالواح|الألواح)/i },
  { key: 'dimensions', re: /dim|size|مقاس|ابعاد|أبعاد/i },
  { key: 'lengthCm', re: /length|\blen\b|طول|الطول/i },
  { key: 'widthCm', re: /width|عرض|العرض/i },
  { key: 'thicknessCm', re: /thick|سمك|سُمك|السماك/i },
  { key: 'category', re: /categor|group|فئ|تصنيف|مجموع|نوع اللوح/i },
  { key: 'materialType', re: /material|خام|الماده|المادة/i },
  { key: 'name', re: /name|title|desc|board|product|item|اسم|الصنف|وصف|المنتج|اللوح/i },
  { key: 'color', re: /color|colour|shade|texture|finish|لون|اللون|نقش|عروق|تركيبه|تركيبة/i },
  { key: 'supplier', re: /supplier|vendor|company|factory|مورد|المورد|شرك|مصنع/i },
  { key: 'client', re: /client|customer|project|workshop|buyer|عميل|العميل|مشروع|ورش|جهه|جهة|مشتري/i },
  { key: 'outType', re: /out.?type|sale.?type|نوع.?الصرف|نوع.?العملي/i },
  { key: 'phone', re: /phone|mobile|tel|whatsapp|هاتف|جوال|تليفون|رقم/i },
  { key: 'email', re: /email|mail|بريد|ايميل|إيميل/i },
  { key: 'notes', re: /note|remark|comment|ملاحظ|تفاصيل|بيان/i },
];

function norm(s: unknown): string {
  return String(s ?? '').replace(/\u0640/g, '').trim().toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
}

function cellText(v: ExcelJS.CellValue): string {
  if (v == null) return '';
  if (typeof v === 'object') {
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if ('result' in v) return v.result != null ? cellText(v.result as ExcelJS.CellValue) : '';
    if ('formula' in v || 'sharedFormula' in v || 'error' in v) return '';
    if ('richText' in v && Array.isArray(v.richText)) return v.richText.map((x) => x.text ?? '').join('').trim();
    if ('text' in v && v.text != null) return cellText(v.text as ExcelJS.CellValue);
    return '';
  }
  const s = String(v).trim();
  return s === '[object Object]' ? '' : s;
}

function toNum(s: string, fallback = 0): number {
  const clean = s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^\d.-]/g, '');
  if (!clean || clean === '-' || clean === '.') return fallback;
  const n = Number(clean);
  return Number.isFinite(n) ? n : fallback;
}

function toDateStr(s: string): string {
  const clean = s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) return clean.slice(0, 10);
  const m = clean.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  const serial = Number(clean);
  if (Number.isFinite(serial) && serial > 30000 && serial < 70000) {
    return new Date(Math.round((serial - 25569) * 86400 * 1000)).toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function parseDim(s: string): { l: number; w: number; t: number } | null {
  const nums = s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).match(/\d+(\.\d+)?/g);
  if (!nums || nums.length < 2) return null;
  return { l: Number(nums[0]), w: Number(nums[1]), t: nums[2] ? Number(nums[2]) : 1.2 };
}

function matchHeader(header: string): SmartFieldKey | '' {
  const h = norm(header);
  if (!h) return '';
  for (const fp of FIELD_PATTERNS) {
    if (fp.re.test(h)) return fp.key;
  }
  return '';
}

function detectHeaderRow(rows: string[][]): number {
  let bestIdx = 0;
  let bestScore = -1;
  const maxScan = Math.min(15, rows.length);
  for (let i = 0; i < maxScan; i++) {
    const r = rows[i];
    const nonEmpty = r.filter((c) => c.trim().length > 0);
    if (nonEmpty.length < 2) continue;
    const textCells = nonEmpty.filter((c) => isNaN(Number(c.replace(/[,.\s]/g, '')))).length;
    const hits = nonEmpty.filter((c) => matchHeader(c) !== '').length;
    const score = hits * 4 + textCells * 1.2 + Math.min(nonEmpty.length, 10) * 0.5;
    if (score > bestScore) { bestScore = score; bestIdx = i; }
  }
  return bestIdx;
}

function detectEntity(sheetName: string, mappedKeys: Set<SmartFieldKey>): SmartSheetEntity {
  const n = norm(sheetName);
  if (/لوحه التحكم|تحكم|ملخص|داش|قوائم|summary|dashboard|kpi|report|تقرير|lists|lookup/.test(n)) return 'ignore';
  if (/وارد|مشتري|stock.?in|purchase|inward|incoming/.test(n)) return 'stock_in';
  if (/منصرف|مبيع|صادر|stock.?out|sale|sales|outward|dispatch/.test(n)) return 'stock_out';
  if (/مورد|vendor|supplier/.test(n) && !mappedKeys.has('skuCode') && !mappedKeys.has('qty')) return 'suppliers';
  if (/عميل|مشاريع|عملاء|client|customer|project/.test(n) && !mappedKeys.has('skuCode') && !mappedKeys.has('qty')) return 'clients';
  if (/لون|الوان|ألوان|color|swatch/.test(n) && !mappedKeys.has('qty')) return 'colors';
  if (/اصناف|أصناف|مخزون|الواح|ألواح|board|slab|inventory|catalog|stock|item/.test(n)) return 'boards';

  if (mappedKeys.has('supplier') && mappedKeys.has('date') && mappedKeys.has('qty')) return 'stock_in';
  if (mappedKeys.has('client') && mappedKeys.has('date')) return 'stock_out';
  if (mappedKeys.has('skuCode') || mappedKeys.has('lengthCm') || mappedKeys.has('dimensions')) return 'boards';
  if (mappedKeys.has('name') && mappedKeys.has('phone') && !mappedKeys.has('qty')) return 'clients';
  if (mappedKeys.has('name') && (mappedKeys.has('qty') || mappedKeys.has('cost') || mappedKeys.has('sellingPrice'))) return 'boards';
  return 'ignore';
}

function extractSheetRows(ws: ExcelJS.Worksheet): string[][] {
  const out: string[][] = [];
  const maxCols = Math.min(30, ws.columnCount || 0);
  ws.eachRow({ includeEmpty: false }, (row) => {
    const vals: string[] = [];
    for (let c = 1; c <= maxCols; c++) {
      const cell = row.getCell(c);
      const isSlave = cell.isMerged && cell.master && cell.master.address !== cell.address;
      vals.push(isSlave ? '' : cellText(cell.value));
    }
    if (vals.some((v) => v.length > 0)) out.push(vals);
  });
  return out;
}

async function readWorkbookSafely(filePath: string): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.readFile(filePath);
    return wb;
  } catch {
    // Fallback: strip drawings/charts/VML that trigger ExcelJS "reading 'anchors'" crashes
    const zip = await JSZip.loadAsync(fs.readFileSync(filePath));
    for (const name of Object.keys(zip.files)) {
      if (/^xl\/(drawings|charts|media|comments|threadedComments)\//i.test(name)) {
        zip.remove(name);
      } else if (/^xl\/worksheets\/[^/]+\.xml$/i.test(name)) {
        const xml = await zip.file(name)!.async('string');
        zip.file(
          name,
          xml
            .replace(/<drawing\b[^>]*\/>/gi, '')
            .replace(/<legacyDrawing\b[^>]*\/>/gi, '')
            .replace(/<legacyDrawingHF\b[^>]*\/>/gi, ''),
        );
      } else if (/^xl\/worksheets\/_rels\/[^/]+\.rels$/i.test(name)) {
        const rels = await zip.file(name)!.async('string');
        zip.file(
          name,
          rels.replace(/<Relationship\b[^>]*Type="[^"]*(drawing|vmlDrawing|comments|threadedComment)[^"]*"[^>]*\/>/gi, ''),
        );
      }
    }
    const cleanBuf = await zip.generateAsync({ type: 'nodebuffer' });
    const cleanWb = new ExcelJS.Workbook();
    await cleanWb.xlsx.load(cleanBuf as unknown as ArrayBuffer);
    return cleanWb;
  }
}

export async function inspectAnyExcelWorkbook(filePath: string): Promise<ExcelImportInspection> {
  const wb = await readWorkbookSafely(filePath);
  const sheets: SmartSheetPreview[] = [];

  for (const ws of wb.worksheets) {
    const rows = extractSheetRows(ws);
    if (rows.length < 2) continue;
    const grouped = parseGroupedInventorySheet(rows, ws);
    if (grouped) {
      sheets.push({
        name: ws.name,
        rowCount: grouped.totalItems,
        headerRowIndex: grouped.headerRowIndex,
        detectedEntity: 'grouped_inventory',
        headers: grouped.headers,
        sampleRows: grouped.sampleRows,
        columnMap: { 0: 'name', 1: 'color', 2: 'openingBalance', 3: 'price1d', 4: 'total' },
      });
      continue;
    }
    const hIdx = detectHeaderRow(rows);
    const headers = rows[hIdx] ?? [];
    const columnMap: Record<number, SmartFieldKey | ''> = {};
    const mappedSet = new Set<SmartFieldKey>();
    headers.forEach((h, i) => {
      const m = matchHeader(h);
      columnMap[i] = m;
      if (m) mappedSet.add(m);
    });
    const entity = detectEntity(ws.name, mappedSet);
    const dataRows = rows.slice(hIdx + 1).filter((r) => {
      const nonEmpty = r.map((c) => c.trim()).filter(Boolean);
      if (nonEmpty.length === 0) return false;
      const first = norm(nonEmpty[0]);
      return !/^(الاجمالي|اجمالي|المجموع|مجموع|total|grand.?total|sum)/.test(first);
    });
    sheets.push({
      name: ws.name,
      rowCount: dataRows.length,
      headerRowIndex: hIdx,
      detectedEntity: entity,
      headers,
      sampleRows: dataRows.slice(0, 4),
      columnMap,
    });
  }

  return { sourcePath: filePath, fileName: path.basename(filePath), sheets };
}

export async function executeSmartExcelImport(
  payload: { sourcePath: string; mode: BusinessImportMode; sheets: SmartSheetImportConfig[] },
  defaultBackupsDir: string,
  actor: { id: number | null; fullName: string },
): Promise<SmartImportExecutionResult> {
  const wb = await readWorkbookSafely(payload.sourcePath);
  const safetyBackupName = payload.mode === 'replace' ? createSafetyBackup(defaultBackupsDir, actor) : undefined;
  const live = getLiveDb();
  const sqlite = getWriteSqlite();

  const res: SmartImportExecutionResult = {
    mode: payload.mode,
    safetyBackupName,
    categoriesAdded: 0, colorsAdded: 0, suppliersAdded: 0, clientsAdded: 0,
    boardsAdded: 0, piecesAdded: 0, stockInAdded: 0, stockOutAdded: 0, skippedDuplicates: 0,
  };

  const sheetData = (cfg: SmartSheetImportConfig): Array<Record<SmartFieldKey, string>> => {
    const ws = wb.getWorksheet(cfg.name);
    if (!ws) return [];
    const rows = extractSheetRows(ws);
    return rows.slice(cfg.headerRowIndex + 1).map((r) => {
      const obj = {} as Record<SmartFieldKey, string>;
      for (const [colIdx, key] of Object.entries(cfg.columnMap)) {
        if (key) obj[key] = (r[Number(colIdx)] ?? '').trim();
      }
      return obj;
    }).filter((o) => Object.values(o).some((v) => v.length > 0));
  };

  sqlite.transaction(() => {
    if (payload.mode === 'replace') clearBusinessTablesOnly();

    const catCache = new Map(live.select().from(categories).all().map((c) => [norm(c.name), c.id]));
    const colCache = new Map(live.select().from(colors).all().map((c) => [norm(c.primaryName), c.id]));
    const supCache = new Map(live.select().from(suppliers).all().map((s) => [norm(s.name), s.id]));
    const cliCache = new Map(live.select().from(clients).all().map((c) => [norm(c.name), c.id]));
    const skuCache = new Map(live.select().from(boards).all().map((b) => [norm(b.skuCode), b.id]));
    const nameCache = new Map(live.select().from(boards).all().map((b) => [norm(b.name), b.id]));
    const exIn = new Set(live.select().from(stockIn).all().map((x) => norm(x.movementCode)));
    const exOut = new Set(live.select().from(stockOut).all().map((x) => norm(x.movementCode)));

    const ensureCat = (name: string, mat = 'marble'): number | null => {
      if (!name.trim()) return null;
      const k = norm(name);
      if (catCache.has(k)) return catCache.get(k)!;
      const ins = live.insert(categories).values({ name: name.trim(), materialType: mat }).returning().get();
      catCache.set(k, ins.id); res.categoriesAdded += 1; return ins.id;
    };
    const ensureColor = (name: string, hintText?: string): number | null => {
      if (!name.trim()) return null;
      const k = norm(name);
      if (colCache.has(k)) return colCache.get(k)!;
      const vis = inferColorVisual(`${name} ${hintText ?? ''}`);
      const ins = live.insert(colors).values({ primaryName: name.trim(), baseHex: vis.baseHex, secondaryHex: vis.secondaryHex, patternType: vis.patternType }).returning().get();
      colCache.set(k, ins.id); res.colorsAdded += 1; return ins.id;
    };
    const ensureSup = (name: string, phone?: string, email?: string, notes?: string): number | null => {
      if (!name.trim()) return null;
      const k = norm(name);
      if (supCache.has(k)) return supCache.get(k)!;
      const ins = live.insert(suppliers).values({ name: name.trim(), phone: phone || null, email: email || null, notes: notes || null }).returning().get();
      supCache.set(k, ins.id); res.suppliersAdded += 1; return ins.id;
    };
    const ensureCli = (name: string, phone?: string, email?: string, notes?: string): number | null => {
      if (!name.trim()) return null;
      const k = norm(name);
      if (cliCache.has(k)) return cliCache.get(k)!;
      const cType = /ورش|workshop/i.test(name) ? 'workshop' : /مشروع|project/i.test(name) ? 'project' : 'client';
      const ins = live.insert(clients).values({ name: name.trim(), clientType: cType, phone: phone || null, email: email || null, notes: notes || null }).returning().get();
      cliCache.set(k, ins.id); res.clientsAdded += 1; return ins.id;
    };
    const findOrCreateBoard = (o: Record<SmartFieldKey, string>, addQty: number): number | null => {
      const sku = o.skuCode?.trim();
      const name = o.name?.trim() || o.color?.trim() || sku;
      if (!name) return null;
      if (sku && skuCache.has(norm(sku))) return skuCache.get(norm(sku))!;
      if (nameCache.has(norm(name))) return nameCache.get(norm(name))!;
      const dim = o.dimensions ? parseDim(o.dimensions) : null;
      const mat = /خشب|wood|oak|بلوط/i.test(`${o.materialType ?? ''} ${o.category ?? ''} ${name}`) ? 'wood' : 'marble';
      const genSku = sku || `${mat === 'wood' ? 'WD' : 'MR'}-IMP-${String(res.boardsAdded + 1).padStart(3, '0')}`;
      const lengthCm = toNum(o.lengthCm ?? '', dim?.l ?? 300);
      const widthCm = toNum(o.widthCm ?? '', dim?.w ?? 120);
      const thicknessCm = toNum(o.thicknessCm ?? '', dim?.t ?? 1.2);
      const defaultSell = toNum(o.sellingPrice ?? o.unitPrice ?? '', 0);
      const derived1d = defaultSell > 0 && lengthCm > 0 ? Number((defaultSell / (lengthCm / 100)).toFixed(2)) : null;
      const derived2d = defaultSell > 0 && lengthCm > 0 && widthCm > 0 ? Number((defaultSell / ((lengthCm * widthCm) / 10000)).toFixed(2)) : null;
      const ins = live.insert(boards).values({
        skuCode: genSku,
        name,
        materialType: mat,
        categoryId: ensureCat(o.category?.trim() || (mat === 'wood' ? 'أخشاب' : 'رخام صناعي'), mat),
        colorId: ensureColor(o.color?.trim() || name, name),
        primarySupplierId: o.supplier ? ensureSup(o.supplier) : null,
        lengthCm,
        widthCm,
        thicknessCm,
        defaultCost: toNum(o.cost ?? '', 0),
        defaultSellingPrice: defaultSell,
        pricePerMeter1d: o.price1d ? toNum(o.price1d) : derived1d,
        pricePerSqm2d: o.price2d ? toNum(o.price2d) : derived2d,
        openingBalance: addQty,
        wholeQty: addQty,
        reorderLevel: o.reorderLevel ? Math.max(0.5, Number(toNum(o.reorderLevel).toFixed(2))) : 5,
      }).returning().get();
      skuCache.set(norm(genSku), ins.id); nameCache.set(norm(name), ins.id); res.boardsAdded += 1;
      return ins.id;
    };

    const isSummaryRow = (o: Record<SmartFieldKey, string>) => {
      const check = [o.skuCode, o.name, o.movementCode, o.invoiceNo, o.supplier, o.client]
        .map((x) => norm(x ?? ''))
        .some((x) => /^(الاجمالي|اجمالي|المجموع|مجموع|total|grand.?total|sum)/.test(x));
      return check;
    };

    const order: SmartSheetEntity[] = ['colors', 'suppliers', 'clients', 'grouped_inventory', 'boards', 'stock_in', 'stock_out'];
    for (const ent of order) {
      for (const cfg of payload.sheets.filter((s) => s.entity === ent)) {
        if (ent === 'grouped_inventory') {
          const ws = wb.getWorksheet(cfg.name);
          const parsed = ws ? parseGroupedInventorySheet(extractSheetRows(ws), ws) : null;
          if (!parsed) continue;
          const catId = ensureCat('ألواح رخام صناعي وكوريان', 'marble');
          for (const sec of parsed.sections) {
            const sumM = sec.items.reduce((a, x) => a + x.meters, 0);
            const sumV = sec.items.reduce((a, x) => a + x.rowTotal, 0);
            const avgP = sumM > 0 ? Number((sumV / sumM).toFixed(2)) : 0;
            const boardCost = Number((avgP * 3.6).toFixed(2));
            let bId = nameCache.get(norm(sec.brandName)) ?? null;
            if (!bId) {
              const prefix = sec.brandName.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 3) || 'BRD';
              let genSku = `${prefix}-${String(res.boardsAdded + 1).padStart(2, '0')}`;
              let nTry = 2;
              while (skuCache.has(norm(genSku))) { genSku = `${prefix}-${String(res.boardsAdded + 1).padStart(2, '0')}-${nTry++}`; }
              const firstColId = sec.items[0] ? ensureColor(sec.items[0].colorName) : null;
              const mat = /خشب|wood|oak|بلوط/i.test(sec.brandName) ? 'wood' : 'marble';
              const ins = live.insert(boards).values({
                skuCode: genSku, name: sec.brandName, materialType: mat, categoryId: catId, colorId: firstColId,
                lengthCm: 360, widthCm: 76, thicknessCm: 1.2, defaultCost: boardCost, defaultSellingPrice: boardCost,
                pricePerMeter1d: avgP, openingBalance: Math.floor(sumM / 3.6), wholeQty: Math.floor(sumM / 3.6), reorderLevel: 5,
              }).returning().get();
              bId = ins.id; skuCache.set(norm(genSku), bId); nameCache.set(norm(sec.brandName), bId); res.boardsAdded += 1;
            }
            const parentReorder =
              live.select({ reorderLevel: boards.reorderLevel }).from(boards).where(eq(boards.id, bId)).get()?.reorderLevel ?? 5;
            const curVars = live.select().from(boardVariants).where(eq(boardVariants.boardId, bId)).all();
            for (const item of sec.items) {
              const cId = ensureColor(item.colorName);
              const hit = curVars.find((v) => norm(v.variantName) === norm(item.colorName));
              if (hit) {
                const nextM = Number((hit.totalMeters + item.meters).toFixed(2));
                live.update(boardVariants).set({ totalMeters: nextM }).where(eq(boardVariants.id, hit.id)).run();
                hit.totalMeters = nextM;
              } else {
                const createdVar = live.insert(boardVariants).values({ boardId: bId, colorId: cId, variantName: item.colorName, totalMeters: item.meters, reorderLevelMeters: parentReorder }).returning().get();
                curVars.push(createdVar);
              }
            }
            syncBoardWholeFromVariants(live, bId);
          }
          continue;
        }
        const rows = sheetData(cfg).filter((o) => !isSummaryRow(o));
        if (ent === 'colors') rows.forEach((o) => ensureColor(o.name || o.color || ''));
        if (ent === 'suppliers') rows.forEach((o) => ensureSup(o.name || o.supplier || '', o.phone, o.email, o.notes));
        if (ent === 'clients') rows.forEach((o) => ensureCli(o.name || o.client || '', o.phone, o.email, o.notes));
        if (ent === 'boards') {
          rows.forEach((o) => {
            const sku = o.skuCode?.trim();
            const bName = o.name?.trim() || o.color?.trim();
            if (!sku && !bName) return;
            if (sku && skuCache.has(norm(sku))) { res.skippedDuplicates += 1; return; }
            if (!sku && bName && nameCache.has(norm(bName))) { res.skippedDuplicates += 1; return; }
            const openQty = Math.max(0, Math.round(toNum(o.openingBalance ?? '', 0)));
            const curQty = Math.max(0, Math.round(toNum(o.qty ?? '', 0)));
            findOrCreateBoard(o, openQty > 0 ? openQty : curQty);
          });
        }
        const uniqueCode = (base: string, set: Set<string>) => {
          let code = base, n = 2;
          while (set.has(norm(code))) { code = `${base}-${n++}`; }
          return code;
        };
        if (ent === 'stock_in') {
          rows.forEach((o, idx) => {
            if (!o.skuCode?.trim() && !o.name?.trim()) return;
            const bId = findOrCreateBoard(o, 0);
            if (!bId) return;
            const bRow = live.select().from(boards).where(eq(boards.id, bId)).get();
            const baseCode = o.movementCode?.trim() || (o.invoiceNo?.trim() ? `IN-${o.invoiceNo.trim()}` : `IN-IMP-${Date.now().toString().slice(-4)}-${idx + 1}`);
            const mCode = uniqueCode(baseCode, exIn);
            const q = Math.max(1, Math.round(toNum(o.qty ?? '', 1)));
            const rawCost = toNum(o.cost ?? o.unitPrice ?? '', 0);
            const total = o.total ? toNum(o.total) : Number((q * rawCost).toFixed(2));
            const cost = rawCost || (q > 0 ? Number((total / q).toFixed(2)) : 0);
            const sell = toNum(o.sellingPrice ?? '', 0) || (bRow?.defaultSellingPrice ?? 0);
            const p1d = o.price1d ? toNum(o.price1d) : (bRow?.pricePerMeter1d ?? null);
            const p2d = o.price2d ? toNum(o.price2d) : (bRow?.pricePerSqm2d ?? null);
            live.insert(stockIn).values({
              movementCode: mCode, movementDate: toDateStr(o.date ?? ''), invoiceNumber: o.invoiceNo || null,
              boardId: bId, supplierId: o.supplier ? ensureSup(o.supplier) : null,
              qty: q, cost, sellingPrice: sell, pricePerMeter1d: p1d, pricePerSqm2d: p2d,
              totalCost: total, batchNumber: o.batchNumber || null, notes: o.notes || null, createdBy: actor.id,
            }).run();
            if (bRow) {
              const singleM = bRow.lengthCm / 100;
              live.update(boards).set({
                wholeQty: bRow.wholeQty + q,
                defaultCost: bRow.defaultCost > 0 ? bRow.defaultCost : cost,
                defaultSellingPrice: bRow.defaultSellingPrice > 0 ? bRow.defaultSellingPrice : sell,
                pricePerMeter1d: bRow.pricePerMeter1d ?? p1d,
                pricePerSqm2d: bRow.pricePerSqm2d ?? p2d,
              }).where(eq(boards.id, bId)).run();
              const existingVars = live.select().from(boardVariants).where(eq(boardVariants.boardId, bId)).all();
              if (existingVars.length > 0 && singleM > 0) {
                const v0 = ensureDefaultVariant(live, bId);
                live.update(boardVariants).set({ totalMeters: Number((v0.totalMeters + q * singleM).toFixed(2)) }).where(eq(boardVariants.id, v0.id)).run();
                syncBoardWholeFromVariants(live, bId);
              }
            }
            exIn.add(norm(mCode)); res.stockInAdded += 1;
          });
        }
        if (ent === 'stock_out') {
          rows.forEach((o, idx) => {
            if (!o.skuCode?.trim() && !o.name?.trim()) return;
            const bId = findOrCreateBoard(o, 0);
            if (!bId) return;
            const baseCode = o.movementCode?.trim() || (o.invoiceNo?.trim() ? `OUT-${o.invoiceNo.trim()}` : `OUT-IMP-${Date.now().toString().slice(-4)}-${idx + 1}`);
            const mCode = uniqueCode(baseCode, exOut);
            const q = Math.max(1, toNum(o.qty ?? '', 1));
            const rawPrice = toNum(o.unitPrice ?? o.sellingPrice ?? '', 0);
            const total = o.total ? toNum(o.total) : Number((q * rawPrice).toFixed(2));
            const uPrice = rawPrice || (q > 0 ? Number((total / q).toFixed(2)) : 0);
            const outType = /ورش|workshop/i.test(`${o.outType ?? ''} ${o.client ?? ''}`) ? 'workshop' : 'sale';
            const dim = o.dimensions ? parseDim(o.dimensions) : null;
            const cutL = o.lengthCm ? toNum(o.lengthCm) : dim?.l ?? null;
            const cutW = o.widthCm ? toNum(o.widthCm) : dim?.w ?? null;
            const isPartial = cutL && cutL > 0 ? 1 : 0;
            const cutMode = isPartial ? (cutW && cutW > 0 ? '2d' : '1d') : 'whole';
            live.insert(stockOut).values({
              movementCode: mCode, movementDate: toDateStr(o.date ?? ''), invoiceOrWoNumber: o.invoiceNo || null,
              boardId: bId, clientId: o.client ? ensureCli(o.client) : null,
              outType, isPartial, cutMode, cutLengthCm: cutL, cutWidthCm: cutW, qty: q,
              unitPrice: uPrice, totalPrice: total, pricingSource: isPartial ? (cutMode === '2d' ? 'sqm_2d' : 'meter_1d') : 'whole_board',
              notes: o.notes || null, createdBy: actor.id,
            }).run();
            const bRow = live.select().from(boards).where(eq(boards.id, bId)).get();
            if (bRow) {
              const singleM = bRow.lengthCm / 100;
              live.update(boards).set({
                wholeQty: Math.max(0, bRow.wholeQty - Math.round(q)),
                defaultSellingPrice: bRow.defaultSellingPrice > 0 ? bRow.defaultSellingPrice : uPrice,
              }).where(eq(boards.id, bId)).run();
              const existingVars = live.select().from(boardVariants).where(eq(boardVariants.boardId, bId)).all();
              if (existingVars.length > 0 && singleM > 0) {
                const v0 = ensureDefaultVariant(live, bId);
                live.update(boardVariants).set({ totalMeters: Math.max(0, Number((v0.totalMeters - q * singleM).toFixed(2))) }).where(eq(boardVariants.id, v0.id)).run();
                syncBoardWholeFromVariants(live, bId);
              }
            }
            exOut.add(norm(mCode)); res.stockOutAdded += 1;
          });
        }
      }
    }

    backfillMissingVariants(sqlite);

    writeAuditLog({
      staffId: actor.id,
      action: 'smart_excel_import',
      entityType: 'system',
      summaryAr: `استيراد Excel ذكي (${payload.mode === 'merge' ? 'دمج' : 'استبدال'}) من ${path.basename(payload.sourcePath)} — أصناف: ${res.boardsAdded}، وارد: ${res.stockInAdded}، منصرف: ${res.stockOutAdded}`,
    });
  })();

  return res;
}
