import type {
  ClientAnalyticsRow,
  PartnerPresetFilter,
  PartnerSortBy,
  SupplierAnalyticsRow,
} from '../../shared/types/reports';
import { fuzzyMatchArabic } from './normalizeArabic';

export const CLIENT_PRESETS: Array<{ id: PartnerPresetFilter; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'top_value', label: 'الأعلى مبيعاً (VIP)' },
  { id: 'big_invoice', label: 'الفواتير الكبرى' },
  { id: 'most_frequent', label: 'الأكثر تكراراً' },
  { id: 'has_cuts', label: 'عملاء القص' },
  { id: 'high_profit', label: 'الأعلى ربحية' },
  { id: 'inactive', label: 'بدون تعاملات' },
];

export const SUPPLIER_PRESETS: Array<{ id: PartnerPresetFilter; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'top_value', label: 'الأكبر توريداً' },
  { id: 'big_invoice', label: 'الشحنات الكبرى' },
  { id: 'most_frequent', label: 'الأكثر تكراراً' },
  { id: 'multi_sku', label: 'متعددو الأصناف' },
  { id: 'low_cost', label: 'الأقل تكلفة للوح' },
  { id: 'inactive', label: 'بدون توريدات' },
];

export const CLIENT_SORTS: Array<{ id: PartnerSortBy; label: string }> = [
  { id: 'total', label: 'الأعلى مبيعاً' },
  { id: 'max_invoice', label: 'أكبر فاتورة' },
  { id: 'profit', label: 'الأعلى ربحاً' },
  { id: 'count', label: 'عدد الفواتير' },
  { id: 'recent', label: 'الأحدث تعاملاً' },
];

export const SUPPLIER_SORTS: Array<{ id: PartnerSortBy; label: string }> = [
  { id: 'total', label: 'الأعلى توريداً' },
  { id: 'max_invoice', label: 'أكبر شحنة' },
  { id: 'count', label: 'عدد الشحنات' },
  { id: 'unit_cost', label: 'الأقل تكلفة للوح' },
  { id: 'recent', label: 'الأحدث توريداً' },
];

export const TIER_META: Record<string, { label: string; tone: 'lime' | 'ok' | 'info' | 'warn' | 'neutral' }> = {
  vip: { label: 'VIP مميز', tone: 'lime' },
  primary: { label: 'مورد رئيسي', tone: 'lime' },
  active: { label: 'نشط', tone: 'ok' },
  normal: { label: 'عادي', tone: 'info' },
  inactive: { label: 'بدون تعامل', tone: 'warn' },
};

export const CLIENT_TYPE_AR: Record<'client' | 'project' | 'workshop', string> = {
  client: 'عميل',
  project: 'مشروع',
  workshop: 'ورشة',
};

export function filterAndSortClients(
  rows: ClientAnalyticsRow[],
  p: { query: string; preset: PartnerPresetFilter; clientType: 'all' | 'client' | 'project' | 'workshop'; minInvoice: number; sortBy: PartnerSortBy },
): ClientAnalyticsRow[] {
  const maxOverall = Math.max(0, ...rows.map((r) => r.maxInvoiceValue));
  const bigCut = maxOverall * 0.6;
  const filtered = rows.filter((r) => {
    if (p.clientType !== 'all' && r.clientType !== p.clientType) return false;
    if (p.minInvoice > 0 && r.maxInvoiceValue < p.minInvoice) return false;
    if (!fuzzyMatchArabic(p.query, `${r.name} ${r.phone ?? ''} ${r.favoriteBoardName ?? ''}`)) return false;
    if (p.preset === 'top_value') return r.tier === 'vip';
    if (p.preset === 'big_invoice') return r.maxInvoiceValue > 0 && r.maxInvoiceValue >= bigCut;
    if (p.preset === 'most_frequent') return r.invoiceCount >= 2;
    if (p.preset === 'has_cuts') return r.cutOrdersCount > 0;
    if (p.preset === 'high_profit') return r.profitMarginPct >= 25 && r.estimatedProfit > 0;
    if (p.preset === 'inactive') return r.invoiceCount === 0;
    return true;
  });
  return [...filtered].sort((a, b) => {
    if (p.sortBy === 'max_invoice') return b.maxInvoiceValue - a.maxInvoiceValue;
    if (p.sortBy === 'count') return b.invoiceCount - a.invoiceCount;
    if (p.sortBy === 'recent') return (b.lastOrderDate ?? '').localeCompare(a.lastOrderDate ?? '');
    if (p.sortBy === 'profit') return b.estimatedProfit - a.estimatedProfit;
    return b.totalSpent - a.totalSpent;
  });
}

export function filterAndSortSuppliers(
  rows: SupplierAnalyticsRow[],
  p: { query: string; preset: PartnerPresetFilter; minInvoice: number; sortBy: PartnerSortBy },
): SupplierAnalyticsRow[] {
  const maxOverall = Math.max(0, ...rows.map((r) => r.maxShipmentValue));
  const bigCut = maxOverall * 0.6;
  const filtered = rows.filter((r) => {
    if (p.minInvoice > 0 && r.maxShipmentValue < p.minInvoice) return false;
    if (!fuzzyMatchArabic(p.query, `${r.name} ${r.phone ?? ''} ${r.topBoardName ?? ''}`)) return false;
    if (p.preset === 'top_value') return r.tier === 'primary';
    if (p.preset === 'big_invoice') return r.maxShipmentValue > 0 && r.maxShipmentValue >= bigCut;
    if (p.preset === 'most_frequent') return r.shipmentCount >= 2;
    if (p.preset === 'multi_sku') return r.linkedSkuCount >= 2;
    if (p.preset === 'low_cost') return r.avgUnitCost > 0;
    if (p.preset === 'inactive') return r.shipmentCount === 0;
    return true;
  });
  return [...filtered].sort((a, b) => {
    if (p.sortBy === 'max_invoice') return b.maxShipmentValue - a.maxShipmentValue;
    if (p.sortBy === 'count') return b.shipmentCount - a.shipmentCount;
    if (p.sortBy === 'recent') return (b.lastSupplyDate ?? '').localeCompare(a.lastSupplyDate ?? '');
    if (p.sortBy === 'unit_cost') return (a.avgUnitCost || Infinity) - (b.avgUnitCost || Infinity);
    return b.totalSuppliedValue - a.totalSuppliedValue;
  });
}
