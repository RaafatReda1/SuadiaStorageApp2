import path from 'node:path';
import ExcelJS from 'exceljs';
import { eq } from 'drizzle-orm';
import { getLiveDb, getWriteSqlite } from '../db/connection';
import { boards, categories, clients, colors, stockIn, stockOut, suppliers } from '../db/schema';
import { writeAuditLog } from '../db/helpers';
import { clearBusinessTablesOnly, createSafetyBackup } from './businessImportService';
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
  { key: 'invoiceNo', re: /invoice|inv\b|wo\b|order.?no|bill|receipt|فاتور|امر.?عمل|إيصال|ايصال|مستند/i },
  { key: 'batchNumber', re: /batch|lot|تشغيل|دفع/i },
  { key: 'date', re: /date|تاريخ|التاريخ|وقت/i },
  { key: 'price1d', re: /1d|طولي|متر.?طول|linear/i },
  { key: 'price2d', re: /2d|متر.?مربع|sqm|m2|مساح/i },
  { key: 'cost', re: /cost|purchase|buy|تكلف|سعر.?الشراء|شراء/i },
  { key: 'sellingPrice', re: /sell|retail|سعر.?البيع|بيع/i },
  { key: 'total', re: /total|amount|grand|اجمال|إجمال|المبلغ|صافي|قيمه|قيمة/i },
  { key: 'unitPrice', re: /unit.?price|price|rate|سعر.?الوحد|السعر|سعر/i },
  { key: 'qty', re: /qty|quant|stock|balance|count|كمي|العدد|عدد|الرصيد|رصيد|الالواح|الألواح|مخزون/i },
  { key: 'dimensions', re: /dim|size|مقاس|ابعاد|أبعاد/i },
  { key: 'lengthCm', re: /length|\blen\b|طول|الطول/i },
  { key: 'widthCm', re: /width|عرض|العرض/i },
  { key: 'thicknessCm', re: /thick|سمك|سُمك|السماك/i },
  { key: 'category', re: /categor|group|فئ|تصنيف|مجموع|نوع اللوح/i },
  { key: 'materialType', re: /material|خام|الماده|المادة/i },
  { key: 'color', re: /color|colour|shade|texture|finish|لون|اللون|نقش|عروق|تركيبه|تركيبة/i },
  { key: 'supplier', re: /supplier|vendor|company|factory|مورد|المورد|شرك|مصنع/i },
  { key: 'client', re: /client|customer|project|workshop|buyer|عميل|العميل|مشروع|ورش|جهه|جهة|مشتري/i },
  { key: 'outType', re: /out.?type|sale.?type|نوع.?الصرف|نوع.?العملي/i },
  { key: 'phone', re: /phone|mobile|tel|whatsapp|هاتف|جوال|تليفون|رقم/i },
  { key: 'email', re: /email|mail|بريد|ايميل|إيميل/i },
  { key: 'notes', re: /note|remark|comment|ملاحظ|تفاصيل|بيان/i },
  { key: 'name', re: /name|title|desc|board|product|item|اسم|الصنف|وصف|المنتج|اللوح/i },
];

function norm(s: unknown): string {
  return String(s ?? '').trim().toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
}

function cellText(v: ExcelJS.CellValue): string {
  if (v == null) return '';
  if (typeof v === 'object') {
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if ('result' in v && v.result != null) return cellText(v.result as ExcelJS.CellValue);
    if ('text' in v && v.text != null) return String(v.text);
    if ('richText' in v && Array.isArray(v.richText)) return v.richText.map((x) => x.text).join('');
  }
  return String(v).trim();
}

function toNum(s: string, fallback = 0): number {
  const clean = s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^\d.-]/g, '');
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
  const h = header.trim();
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
  if (/ملخص|داش|لوح|summary|dashboard|kpi|report|تقرير/.test(n)) return 'ignore';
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
    for (let c = 1; c <= maxCols; c++) vals.push(cellText(row.getCell(c).value));
    if (vals.some((v) => v.length > 0)) out.push(vals);
  });
  return out;
}

export async function inspectAnyExcelWorkbook(filePath: string): Promise<ExcelImportInspection> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);
  const sheets: SmartSheetPreview[] = [];

  for (const ws of wb.worksheets) {
    const rows = extractSheetRows(ws);
    if (rows.length < 2) continue;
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
    const dataRows = rows.slice(hIdx + 1).filter((r) => r.some((c) => c.trim()));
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
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(payload.sourcePath);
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
    const ensureColor = (name: string): number | null => {
      if (!name.trim()) return null;
      const k = norm(name);
      if (colCache.has(k)) return colCache.get(k)!;
      const ins = live.insert(colors).values({ primaryName: name.trim(), baseHex: '#d8dad3', patternType: 'solid' }).returning().get();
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
      const ins = live.insert(boards).values({
        skuCode: genSku,
        name,
        materialType: mat,
        categoryId: o.category ? ensureCat(o.category, mat) : null,
        colorId: o.color ? ensureColor(o.color) : null,
        primarySupplierId: o.supplier ? ensureSup(o.supplier) : null,
        lengthCm: toNum(o.lengthCm ?? '', dim?.l ?? 300),
        widthCm: toNum(o.widthCm ?? '', dim?.w ?? 120),
        thicknessCm: toNum(o.thicknessCm ?? '', dim?.t ?? 1.2),
        defaultCost: toNum(o.cost ?? '', 0),
        defaultSellingPrice: toNum(o.sellingPrice ?? o.unitPrice ?? '', 0),
        pricePerMeter1d: o.price1d ? toNum(o.price1d) : null,
        pricePerSqm2d: o.price2d ? toNum(o.price2d) : null,
        openingBalance: addQty,
        wholeQty: addQty,
        reorderLevel: 5,
      }).returning().get();
      skuCache.set(norm(genSku), ins.id); nameCache.set(norm(name), ins.id); res.boardsAdded += 1;
      return ins.id;
    };

    const order: SmartSheetEntity[] = ['colors', 'suppliers', 'clients', 'boards', 'stock_in', 'stock_out'];
    for (const ent of order) {
      for (const cfg of payload.sheets.filter((s) => s.entity === ent)) {
        const rows = sheetData(cfg);
        if (ent === 'colors') rows.forEach((o) => ensureColor(o.name || o.color || ''));
        if (ent === 'suppliers') rows.forEach((o) => ensureSup(o.name || o.supplier || '', o.phone, o.email, o.notes));
        if (ent === 'clients') rows.forEach((o) => ensureCli(o.name || o.client || '', o.phone, o.email, o.notes));
        if (ent === 'boards') {
          rows.forEach((o) => {
            const sku = o.skuCode?.trim();
            if (sku && skuCache.has(norm(sku))) { res.skippedDuplicates += 1; return; }
            if (!sku && o.name && nameCache.has(norm(o.name))) { res.skippedDuplicates += 1; return; }
            findOrCreateBoard(o, Math.max(0, Math.round(toNum(o.qty ?? '', 0))));
          });
        }
        if (ent === 'stock_in') {
          rows.forEach((o, idx) => {
            const bId = findOrCreateBoard(o, 0);
            if (!bId) return;
            const mCode = o.invoiceNo?.trim() ? `IN-${o.invoiceNo.trim()}` : `IN-IMP-${Date.now().toString().slice(-4)}-${idx + 1}`;
            if (exIn.has(norm(mCode))) { res.skippedDuplicates += 1; return; }
            const q = Math.max(1, Math.round(toNum(o.qty ?? '', 1)));
            const cost = toNum(o.cost ?? o.unitPrice ?? '', 0);
            const total = o.total ? toNum(o.total) : Number((q * cost).toFixed(2));
            live.insert(stockIn).values({
              movementCode: mCode, movementDate: toDateStr(o.date ?? ''), invoiceNumber: o.invoiceNo || null,
              boardId: bId, supplierId: o.supplier ? ensureSup(o.supplier) : null,
              qty: q, cost: cost || (q > 0 ? Number((total / q).toFixed(2)) : 0), sellingPrice: toNum(o.sellingPrice ?? '', 0),
              pricePerMeter1d: o.price1d ? toNum(o.price1d) : null, pricePerSqm2d: o.price2d ? toNum(o.price2d) : null,
              totalCost: total, batchNumber: o.batchNumber || null, notes: o.notes || null, createdBy: actor.id,
            }).run();
            const bRow = live.select().from(boards).where(eq(boards.id, bId)).get();
            if (bRow) live.update(boards).set({ wholeQty: bRow.wholeQty + q }).where(eq(boards.id, bId)).run();
            exIn.add(norm(mCode)); res.stockInAdded += 1;
          });
        }
        if (ent === 'stock_out') {
          rows.forEach((o, idx) => {
            const bId = findOrCreateBoard(o, 0);
            if (!bId) return;
            const mCode = o.invoiceNo?.trim() ? `OUT-${o.invoiceNo.trim()}` : `OUT-IMP-${Date.now().toString().slice(-4)}-${idx + 1}`;
            if (exOut.has(norm(mCode))) { res.skippedDuplicates += 1; return; }
            const q = Math.max(1, toNum(o.qty ?? '', 1));
            const uPrice = toNum(o.unitPrice ?? o.sellingPrice ?? '', 0);
            const total = o.total ? toNum(o.total) : Number((q * uPrice).toFixed(2));
            const outType = /ورش|workshop/i.test(`${o.outType ?? ''} ${o.client ?? ''}`) ? 'workshop' : 'sale';
            live.insert(stockOut).values({
              movementCode: mCode, movementDate: toDateStr(o.date ?? ''), invoiceOrWoNumber: o.invoiceNo || null,
              boardId: bId, clientId: o.client ? ensureCli(o.client) : null,
              outType, isPartial: 0, cutMode: 'whole', qty: q,
              unitPrice: uPrice || (q > 0 ? Number((total / q).toFixed(2)) : 0),
              totalPrice: total, pricingSource: 'whole_board', notes: o.notes || null, createdBy: actor.id,
            }).run();
            const bRow = live.select().from(boards).where(eq(boards.id, bId)).get();
            if (bRow) live.update(boards).set({ wholeQty: Math.max(0, bRow.wholeQty - Math.round(q)) }).where(eq(boards.id, bId)).run();
            exOut.add(norm(mCode)); res.stockOutAdded += 1;
          });
        }
      }
    }

    writeAuditLog({
      staffId: actor.id,
      action: 'smart_excel_import',
      entityType: 'system',
      summaryAr: `استيراد Excel ذكي (${payload.mode === 'merge' ? 'دمج' : 'استبدال'}) من ${path.basename(payload.sourcePath)} — أصناف: ${res.boardsAdded}، وارد: ${res.stockInAdded}، منصرف: ${res.stockOutAdded}`,
    });
  })();

  return res;
}
