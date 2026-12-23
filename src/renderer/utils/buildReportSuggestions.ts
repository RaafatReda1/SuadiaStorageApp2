import type {
  BoardWithStock,
  Category,
  Client,
  ColorSurface,
  Supplier,
} from '../../shared/types/inventory';
import type { ReportType } from '../../shared/types/reports';
import { fuzzyMatchArabic } from './normalizeArabic';

export type ReportSuggestionKind =
  | 'board'
  | 'supplier'
  | 'client'
  | 'category'
  | 'color'
  | 'code';

export interface ReportSuggestion {
  id: string;
  value: string;
  label: string;
  sub?: string;
  kind: ReportSuggestionKind;
  kindAr: string;
  color?: ColorSurface | null;
}

const KIND_AR: Record<ReportSuggestionKind, string> = {
  board: 'صنف',
  supplier: 'مورد',
  client: 'عميل',
  category: 'فئة',
  color: 'لون',
  code: 'فاتورة/كود',
};

export function buildReportSuggestions(params: {
  query: string;
  reportType: ReportType;
  boards: BoardWithStock[];
  suppliers: Supplier[];
  clients: Client[];
  categories: Category[];
  previewRows?: Record<string, string | number | null>[];
}): ReportSuggestion[] {
  const { query, reportType, boards, suppliers, clients, categories, previewRows = [] } = params;

  const boardPool: ReportSuggestion[] = boards.map((b) => ({
    id: `b:${b.id}`,
    value: b.name,
    label: b.name,
    sub: `${b.skuCode} • متاح: ${b.wholeQty}`,
    kind: 'board',
    kindAr: KIND_AR.board,
    color: b.color,
  }));

  const supplierPool: ReportSuggestion[] = suppliers.map((s) => ({
    id: `s:${s.id}`,
    value: s.name,
    label: s.name,
    sub: s.phone ?? undefined,
    kind: 'supplier',
    kindAr: KIND_AR.supplier,
  }));

  const clientPool: ReportSuggestion[] = clients.map((c) => ({
    id: `c:${c.id}`,
    value: c.name,
    label: c.name,
    sub: c.clientType === 'workshop' ? 'ورشة' : 'عميل',
    kind: 'client',
    kindAr: KIND_AR.client,
  }));

  const catPool: ReportSuggestion[] = categories.map((c) => ({
    id: `cat:${c.id}`,
    value: c.name,
    label: c.name,
    kind: 'category',
    kindAr: KIND_AR.category,
  }));

  const seenColors = new Set<string>();
  const colorPool: ReportSuggestion[] = [];
  for (const b of boards) {
    const colName = b.color?.primaryName?.trim();
    if (!colName || seenColors.has(colName)) continue;
    seenColors.add(colName);
    colorPool.push({
      id: `col:${colName}`,
      value: colName,
      label: colName,
      kind: 'color',
      kindAr: KIND_AR.color,
      color: b.color,
    });
  }

  const codeKeys = ['movementCode', 'invoiceNumber', 'invoiceOrWoNumber', 'pieceCode', 'batchNumber'];
  const codePool: ReportSuggestion[] = [];
  for (const row of previewRows.slice(0, 40)) {
    for (const k of codeKeys) {
      const val = row[k];
      if (typeof val === 'string' && val.trim() && val.trim() !== '—') {
        codePool.push({
          id: `code:${val}`,
          value: val,
          label: val,
          kind: 'code',
          kindAr: KIND_AR.code,
        });
      }
    }
  }

  let ordered: ReportSuggestion[];
  if (reportType === 'stock_out') {
    ordered = [...clientPool, ...boardPool, ...codePool, ...catPool];
  } else if (reportType === 'stock_in') {
    ordered = [...supplierPool, ...boardPool, ...codePool, ...catPool];
  } else if (reportType === 'partial_remnants') {
    ordered = [...boardPool, ...catPool, ...codePool];
  } else if (reportType === 'category_summary') {
    ordered = [...catPool, ...boardPool];
  } else {
    ordered = [...boardPool, ...colorPool, ...supplierPool, ...catPool];
  }

  const seen = new Set<string>();
  const result: ReportSuggestion[] = [];
  for (const item of ordered) {
    const key = `${item.kind}:${item.value.toLowerCase()}`;
    if (seen.has(key)) continue;
    const target = `${item.label} ${item.value} ${item.sub ?? ''} ${item.kindAr}`;
    if (query.trim() && !fuzzyMatchArabic(query, target)) continue;
    seen.add(key);
    result.push(item);
    if (result.length >= 10) break;
  }
  return result;
}
