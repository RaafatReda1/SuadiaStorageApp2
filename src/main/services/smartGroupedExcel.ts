import type ExcelJS from 'exceljs';

export interface GroupedColorItem {
  colorName: string;
  meters: number;
  pricePerMeter: number;
  rowTotal: number;
}

export interface GroupedBrandSection {
  brandName: string;
  items: GroupedColorItem[];
}

export interface GroupedSheetParseResult {
  headerRowIndex: number;
  headers: string[];
  sections: GroupedBrandSection[];
  sampleRows: string[][];
  totalItems: number;
}

function cleanNorm(s: unknown): string {
  return String(s ?? '')
    .replace(/\u0640/g, '')
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

function parseNum(s: string): number {
  const clean = s
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/,/g, '')
    .replace(/[^\d.-]/g, '');
  if (!clean || clean === '-' || clean === '.') return 0;
  const n = Number(clean);
  return Number.isFinite(n) ? n : 0;
}

function isStopFooter(cells: string[]): boolean {
  const joined = cleanNorm(cells.join(' '));
  if (/قام بعمليه الجرد|مسئول|مراجع الجرد/.test(joined)) return true;
  if (cells.some((c) => /^التوقيع$|^المهنه$/.test(cleanNorm(c)))) return true;
  return false;
}

function isTotalOrTitleRow(text: string): boolean {
  const n = cleanNorm(text);
  return /^(الاجمالي|اجمالي|اجمالي قيمه|المجموع|مجموع|مخزون|جرد|total|grand.?total|sum)/.test(n);
}

function findColumns(headerRow: string[]): { colorCol: number; metersCol: number; priceCol: number; totalCol: number } | null {
  let colorCol = -1;
  let metersCol = -1;
  let priceCol = -1;
  let totalCol = -1;
  headerRow.forEach((raw, idx) => {
    const h = cleanNorm(raw);
    if (!h) return;
    if (colorCol < 0 && /^(اللون|لون|color|colour|الصنف|اسم الصنف)/.test(h)) colorCol = idx;
    else if (metersCol < 0 && /اخر.?المد|بضاع|رصيد|كمي|متر|امتار|طول|qty|meters|balance/.test(h)) metersCol = idx;
    else if (priceCol < 0 && /^(السعر|سعر|سعر.?المتر|price|rate)/.test(h)) priceCol = idx;
    else if (totalCol < 0 && /^(الاجمالي|اجمالي|المبلغ|قيمه|total|amount)/.test(h)) totalCol = idx;
  });
  if (colorCol >= 0 && (metersCol >= 0 || priceCol >= 0)) {
    return { colorCol, metersCol, priceCol, totalCol };
  }
  return null;
}

export function parseGroupedInventorySheet(rows: string[][], ws?: ExcelJS.Worksheet): GroupedSheetParseResult | null {
  let headerRowIdx = -1;
  let cols: { colorCol: number; metersCol: number; priceCol: number; totalCol: number } | null = null;
  for (let i = 0; i < Math.min(20, rows.length); i++) {
    const found = findColumns(rows[i] ?? []);
    if (found) { headerRowIdx = i; cols = found; break; }
  }
  if (headerRowIdx < 0 || !cols) return null;

  // Check if a section banner row sits immediately above headerRowIdx (e.g., "Corian" in row 4 above row 5)
  let currentBrand = '';
  for (let k = headerRowIdx - 1; k >= 0; k--) {
    const nonEmpty = (rows[k] ?? []).map((c) => c.trim()).filter(Boolean);
    if (nonEmpty.length === 1 && !isTotalOrTitleRow(nonEmpty[0]) && isNaN(Number(nonEmpty[0]))) {
      currentBrand = nonEmpty[0];
      break;
    }
  }

  const sections: GroupedBrandSection[] = [];
  const getOrPushSection = (brand: string): GroupedBrandSection => {
    const clean = brand.trim() || (ws?.name?.trim() || 'ألواح متنوعة');
    const existing = sections.find((s) => cleanNorm(s.brandName) === cleanNorm(clean));
    if (existing) return existing;
    const next: GroupedBrandSection = { brandName: clean, items: [] };
    sections.push(next);
    return next;
  };

  for (let i = headerRowIdx + 1; i < rows.length; i++) {
    const r = rows[i] ?? [];
    if (isStopFooter(r)) break;
    const nonEmpty = r.map((c) => c.trim()).filter(Boolean);
    if (nonEmpty.length === 0) continue;

    // Skip repeated column header rows if a sheet repeats them mid-way
    if (findColumns(r)) continue;

    // Subtotal row
    if (nonEmpty.some((c) => isTotalOrTitleRow(c))) continue;

    // Merged / single-cell brand section header row (e.g. "Staron", "Gold Stone", "SMART STONE")
    const hasNumericMetrics =
      (cols.metersCol >= 0 && parseNum(r[cols.metersCol] ?? '') > 0) ||
      (cols.priceCol >= 0 && parseNum(r[cols.priceCol] ?? '') > 0);
    if (nonEmpty.length === 1 && !hasNumericMetrics && isNaN(Number(nonEmpty[0]))) {
      currentBrand = nonEmpty[0];
      continue;
    }

    const colorName = (r[cols.colorCol] ?? '').trim();
    if (!colorName || isTotalOrTitleRow(colorName)) continue;

    const meters = cols.metersCol >= 0 ? parseNum(r[cols.metersCol] ?? '') : 0;
    const price = cols.priceCol >= 0 ? parseNum(r[cols.priceCol] ?? '') : 0;
    const rawTotal = cols.totalCol >= 0 ? parseNum(r[cols.totalCol] ?? '') : 0;
    const rowTotal = rawTotal > 0 ? rawTotal : Number((meters * price).toFixed(2));
    if (meters <= 0 && price <= 0 && rowTotal <= 0) continue;

    const sec = getOrPushSection(currentBrand);
    sec.items.push({ colorName, meters: Number(meters.toFixed(2)), pricePerMeter: Number(price.toFixed(2)), rowTotal });
  }

  const nonEmptySections = sections.filter((s) => s.items.length > 0);
  const totalItems = nonEmptySections.reduce((sum, s) => sum + s.items.length, 0);
  if (totalItems === 0 || (nonEmptySections.length < 2 && !currentBrand)) return null;

  const sampleRows: string[][] = [];
  for (const sec of nonEmptySections) {
    for (const it of sec.items) {
      sampleRows.push([sec.brandName, it.colorName, `${it.meters} م`, String(it.pricePerMeter), String(it.rowTotal)]);
      if (sampleRows.length >= 6) break;
    }
    if (sampleRows.length >= 6) break;
  }

  return {
    headerRowIndex: headerRowIdx,
    headers: ['نوع اللوح / الماركة', 'اللون / الكود', 'الطول المبدئي (م)', 'سعر المتر', 'الإجمالي'],
    sections: nonEmptySections,
    sampleRows,
    totalItems,
  };
}
