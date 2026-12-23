import {
  listBoards,
  listClients,
  listStockIn,
  listStockOut,
  listSuppliers,
} from './inventoryService';
import type {
  ClientAnalyticsRow,
  ReportFilter,
  SupplierAnalyticsRow,
} from '../../shared/types/reports';

function normAr(s: string): string {
  return s
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '')
    .trim();
}

function r2(n: number): number {
  return Number(n.toFixed(2));
}

function topEntryName(counts: Map<string, number>): string | null {
  let best: string | null = null;
  let max = -1;
  for (const [k, v] of counts) {
    if (v > max) {
      max = v;
      best = k;
    }
  }
  return best;
}

export function getClientAnalytics(filter?: {
  fromDate?: string;
  toDate?: string;
}): ClientAnalyticsRow[] {
  const from = filter?.fromDate || '';
  const to = filter?.toDate || '';
  const clients = listClients();
  const outs = listStockOut().filter(
    (r) => (!from || r.movementDate >= from) && (!to || r.movementDate <= to),
  );
  const boardCostMap = new Map(listBoards().map((b) => [b.id, b.defaultCost]));

  const rows: ClientAnalyticsRow[] = clients.map((c) => {
    const mine = outs.filter((r) => r.clientId === c.id);
    let totalSpent = 0;
    let totalCost = 0;
    let totalQty = 0;
    let cutOrdersCount = 0;
    let maxInvoiceValue = 0;
    let lastOrderDate: string | null = null;
    const favMap = new Map<string, number>();

    for (const r of mine) {
      totalSpent += r.totalPrice;
      totalCost += (boardCostMap.get(r.boardId) ?? 0) * r.qty;
      totalQty += r.qty;
      if (r.isPartial) cutOrdersCount += 1;
      if (r.totalPrice > maxInvoiceValue) maxInvoiceValue = r.totalPrice;
      if (!lastOrderDate || r.movementDate > lastOrderDate) {
        lastOrderDate = r.movementDate;
      }
      favMap.set(r.boardName, (favMap.get(r.boardName) ?? 0) + r.qty);
    }

    const spent = r2(totalSpent);
    const profit = r2(totalSpent - totalCost);
    const margin = spent > 0 ? Number(((profit / spent) * 100).toFixed(1)) : 0;
    const invoiceCount = mine.length;
    return {
      id: c.id,
      name: c.name,
      clientType: c.clientType,
      phone: c.phone,
      email: c.email,
      notes: c.notes,
      totalSpent: spent,
      estimatedProfit: profit,
      profitMarginPct: margin,
      invoiceCount,
      totalQty: r2(totalQty),
      cutOrdersCount,
      maxInvoiceValue: r2(maxInvoiceValue),
      avgInvoiceValue: invoiceCount > 0 ? r2(spent / invoiceCount) : 0,
      lastOrderDate,
      favoriteBoardName: topEntryName(favMap),
      tier: 'normal',
    };
  });

  const activeSpends = rows
    .filter((r) => r.totalSpent > 0)
    .map((r) => r.totalSpent)
    .sort((a, b) => b - a);
  const topThreshold =
    activeSpends.length > 0
      ? activeSpends[Math.max(0, Math.floor(activeSpends.length * 0.25) - 1)]
      : Infinity;

  for (const r of rows) {
    if (r.invoiceCount === 0) r.tier = 'inactive';
    else if (r.totalSpent >= 5000 || r.totalSpent >= topThreshold) r.tier = 'vip';
    else if (r.invoiceCount >= 2) r.tier = 'active';
    else r.tier = 'normal';
  }

  return rows.sort((a, b) => b.totalSpent - a.totalSpent);
}

export function getSupplierAnalytics(filter?: {
  fromDate?: string;
  toDate?: string;
}): SupplierAnalyticsRow[] {
  const from = filter?.fromDate || '';
  const to = filter?.toDate || '';
  const suppliers = listSuppliers();
  const ins = listStockIn().filter(
    (r) => (!from || r.movementDate >= from) && (!to || r.movementDate <= to),
  );
  const boards = listBoards();

  const rows: SupplierAnalyticsRow[] = suppliers.map((s) => {
    const mine = ins.filter((r) => r.supplierId === s.id);
    const linkedSkuCount = boards.filter((b) => b.primarySupplierId === s.id).length;
    let totalVal = 0;
    let totalBoards = 0;
    let maxShipment = 0;
    let lastSupplyDate: string | null = null;
    const topMap = new Map<string, number>();

    for (const r of mine) {
      totalVal += r.totalCost;
      totalBoards += r.qty;
      if (r.totalCost > maxShipment) maxShipment = r.totalCost;
      if (!lastSupplyDate || r.movementDate > lastSupplyDate) {
        lastSupplyDate = r.movementDate;
      }
      topMap.set(r.boardName, (topMap.get(r.boardName) ?? 0) + r.qty);
    }

    const supplied = r2(totalVal);
    const shipmentCount = mine.length;
    return {
      id: s.id,
      name: s.name,
      phone: s.phone,
      email: s.email,
      notes: s.notes,
      totalSuppliedValue: supplied,
      shipmentCount,
      totalBoardsSupplied: r2(totalBoards),
      linkedSkuCount,
      maxShipmentValue: r2(maxShipment),
      avgShipmentValue: shipmentCount > 0 ? r2(supplied / shipmentCount) : 0,
      avgUnitCost: totalBoards > 0 ? r2(supplied / totalBoards) : 0,
      lastSupplyDate,
      topBoardName: topEntryName(topMap),
      tier: 'normal',
    };
  });

  const activeVals = rows
    .filter((r) => r.totalSuppliedValue > 0)
    .map((r) => r.totalSuppliedValue)
    .sort((a, b) => b - a);
  const topThreshold =
    activeVals.length > 0
      ? activeVals[Math.max(0, Math.floor(activeVals.length * 0.25) - 1)]
      : Infinity;

  for (const r of rows) {
    if (r.shipmentCount === 0) r.tier = 'inactive';
    else if (r.totalSuppliedValue >= 5000 || r.totalSuppliedValue >= topThreshold) {
      r.tier = 'primary';
    } else if (r.shipmentCount >= 2) r.tier = 'active';
    else r.tier = 'normal';
  }

  return rows.sort((a, b) => b.totalSuppliedValue - a.totalSuppliedValue);
}

export function applyClientFilters(
  rows: ClientAnalyticsRow[],
  filter: ReportFilter,
): ClientAnalyticsRow[] {
  const q = normAr(filter.searchText ?? '');
  const minInv = Number(filter.minInvoiceValue) || 0;
  const preset = filter.partnerPreset ?? 'all';
  const maxOverall = Math.max(0, ...rows.map((r) => r.maxInvoiceValue));
  const bigCutoff = maxOverall * 0.6;

  let out = rows.filter((r) => {
    if (filter.clientType && filter.clientType !== 'all' && r.clientType !== filter.clientType) return false;
    if (minInv > 0 && r.maxInvoiceValue < minInv) return false;
    if (q) {
      const hay = normAr(`${r.name} ${r.phone ?? ''} ${r.favoriteBoardName ?? ''}`);
      if (!q.split(/\s+/).every((t) => hay.includes(t))) return false;
    }
    if (preset === 'top_value') return r.tier === 'vip';
    if (preset === 'big_invoice') return r.maxInvoiceValue > 0 && r.maxInvoiceValue >= bigCutoff;
    if (preset === 'most_frequent') return r.invoiceCount >= 2;
    if (preset === 'has_cuts') return r.cutOrdersCount > 0;
    if (preset === 'high_profit') return r.profitMarginPct >= 25 && r.estimatedProfit > 0;
    if (preset === 'inactive') return r.invoiceCount === 0;
    return true;
  });

  const sortBy = filter.sortBy ?? (preset === 'big_invoice' ? 'max_invoice' : preset === 'most_frequent' ? 'count' : preset === 'high_profit' ? 'profit' : 'total');
  out = [...out].sort((a, b) => {
    if (sortBy === 'max_invoice') return b.maxInvoiceValue - a.maxInvoiceValue;
    if (sortBy === 'count') return b.invoiceCount - a.invoiceCount;
    if (sortBy === 'recent') return (b.lastOrderDate ?? '').localeCompare(a.lastOrderDate ?? '');
    if (sortBy === 'profit') return b.estimatedProfit - a.estimatedProfit;
    return b.totalSpent - a.totalSpent;
  });
  return out;
}

export function applySupplierFilters(
  rows: SupplierAnalyticsRow[],
  filter: ReportFilter,
): SupplierAnalyticsRow[] {
  const q = normAr(filter.searchText ?? '');
  const minInv = Number(filter.minInvoiceValue) || 0;
  const preset = filter.partnerPreset ?? 'all';
  const maxOverall = Math.max(0, ...rows.map((r) => r.maxShipmentValue));
  const bigCutoff = maxOverall * 0.6;

  let out = rows.filter((r) => {
    if (minInv > 0 && r.maxShipmentValue < minInv) return false;
    if (q) {
      const hay = normAr(`${r.name} ${r.phone ?? ''} ${r.topBoardName ?? ''}`);
      if (!q.split(/\s+/).every((t) => hay.includes(t))) return false;
    }
    if (preset === 'top_value') return r.tier === 'primary';
    if (preset === 'big_invoice') return r.maxShipmentValue > 0 && r.maxShipmentValue >= bigCutoff;
    if (preset === 'most_frequent') return r.shipmentCount >= 2;
    if (preset === 'multi_sku') return r.linkedSkuCount >= 2;
    if (preset === 'low_cost') return r.avgUnitCost > 0;
    if (preset === 'inactive') return r.shipmentCount === 0;
    return true;
  });

  const sortBy = filter.sortBy ?? (preset === 'big_invoice' ? 'max_invoice' : preset === 'most_frequent' ? 'count' : preset === 'low_cost' ? 'unit_cost' : 'total');
  out = [...out].sort((a, b) => {
    if (sortBy === 'max_invoice') return b.maxShipmentValue - a.maxShipmentValue;
    if (sortBy === 'count') return b.shipmentCount - a.shipmentCount;
    if (sortBy === 'recent') return (b.lastSupplyDate ?? '').localeCompare(a.lastSupplyDate ?? '');
    if (sortBy === 'unit_cost') return (a.avgUnitCost || Infinity) - (b.avgUnitCost || Infinity);
    return b.totalSuppliedValue - a.totalSuppliedValue;
  });
  return out;
}
