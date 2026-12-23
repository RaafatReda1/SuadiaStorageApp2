import type { BoardProfitRow, BoardSaleEvent, CashflowPoint } from '../../shared/types/reports';

export type ChartGranularity = 'day' | 'week' | 'month' | 'year';
export type ChartRangePreset = 'all' | '7d' | '30d' | '90d' | '1y' | 'custom';

export interface ChartPeriodState {
  granularity: ChartGranularity;
  range: ChartRangePreset;
  fromDate: string;
  toDate: string;
}

export const DEFAULT_CHART_PERIOD: ChartPeriodState = {
  granularity: 'day',
  range: 'all',
  fromDate: '',
  toDate: '',
};

const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function fmtIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function resolveDateWindow(
  dates: string[] = [],
  range: ChartRangePreset,
  fromDate = '',
  toDate = '',
): { from: string; to: string } {
  if (range === 'all') return { from: '', to: '' };
  if (range === 'custom') return { from: fromDate, to: toDate };
  const safeDates = Array.isArray(dates) ? dates : [];
  const sorted = safeDates.filter(Boolean).sort();
  const anchorIso = sorted[sorted.length - 1] ?? fmtIso(new Date());
  const anchor = parseIso(anchorIso);
  const daysBack = range === '7d' ? 6 : range === '30d' ? 29 : range === '90d' ? 89 : 364;
  const start = new Date(anchor.getTime() - daysBack * 86400000);
  return { from: fmtIso(start), to: anchorIso };
}

function bucketInfo(iso: string, gran: ChartGranularity): { key: string; label: string } {
  if (gran === 'year') {
    const y = iso.slice(0, 4);
    return { key: y, label: y };
  }
  if (gran === 'month') {
    const y = iso.slice(0, 4);
    const mIdx = Math.max(0, Math.min(11, Number(iso.slice(5, 7)) - 1));
    return { key: `${y}-${iso.slice(5, 7)}`, label: `${AR_MONTHS[mIdx]} ${y.slice(2)}` };
  }
  if (gran === 'week') {
    const d = parseIso(iso);
    const sun = new Date(d.getTime() - d.getDay() * 86400000); // Sunday-start week (KSA)
    const key = fmtIso(sun);
    return { key, label: `أسبوع ${key.slice(8, 10)}/${key.slice(5, 7)}` };
  }
  return { key: iso, label: `${iso.slice(8, 10)}/${iso.slice(5, 7)}` };
}

export function aggregateCashflowSeries(
  series: CashflowPoint[] = [],
  period: ChartPeriodState,
): CashflowPoint[] {
  const safeSeries = Array.isArray(series) ? series : [];
  const { from, to } = resolveDateWindow(
    safeSeries.map((p) => p.date),
    period.range,
    period.fromDate,
    period.toDate,
  );
  const map = new Map<string, CashflowPoint>();
  for (const pt of safeSeries) {
    if (from && pt.date < from) continue;
    if (to && pt.date > to) continue;
    const { key, label } = bucketInfo(pt.date, period.granularity);
    const found = map.get(key) ?? {
      date: key,
      labelAr: label,
      inValue: 0,
      outValue: 0,
      profit: 0,
      netCashflow: 0,
      cumCashflow: 0,
      inQty: 0,
      outQty: 0,
    };
    found.inValue = Number((found.inValue + pt.inValue).toFixed(2));
    found.outValue = Number((found.outValue + pt.outValue).toFixed(2));
    found.profit = Number((found.profit + pt.profit).toFixed(2));
    found.inQty = Number((found.inQty + pt.inQty).toFixed(2));
    found.outQty = Number((found.outQty + pt.outQty).toFixed(2));
    map.set(key, found);
  }
  let running = 0;
  return Array.from(map.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((pt) => {
      pt.netCashflow = Number((pt.outValue - pt.inValue).toFixed(2));
      running = Number((running + pt.netCashflow).toFixed(2));
      pt.cumCashflow = running;
      return pt;
    });
}

export function aggregateBoardProfits(
  events: BoardSaleEvent[] = [],
  range: ChartRangePreset,
  fromDate = '',
  toDate = '',
  limit = 6,
): BoardProfitRow[] {
  const safeEvents = Array.isArray(events) ? events : [];
  const { from, to } = resolveDateWindow(
    safeEvents.map((e) => e.date),
    range,
    fromDate,
    toDate,
  );
  const map = new Map<number, BoardProfitRow>();
  for (const ev of safeEvents) {
    if (from && ev.date < from) continue;
    if (to && ev.date > to) continue;
    const bp = map.get(ev.boardId) ?? {
      boardId: ev.boardId,
      skuCode: ev.skuCode,
      name: ev.name,
      revenue: 0,
      cost: 0,
      profit: 0,
      qtySold: 0,
    };
    bp.revenue = Number((bp.revenue + ev.revenue).toFixed(2));
    bp.cost = Number((bp.cost + ev.cost).toFixed(2));
    bp.profit = Number((bp.profit + ev.profit).toFixed(2));
    bp.qtySold = Number((bp.qtySold + ev.qtySold).toFixed(2));
    map.set(ev.boardId, bp);
  }
  return Array.from(map.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit);
}

export function summarizeFinancialPeriod(
  series: CashflowPoint[] = [],
  events: BoardSaleEvent[] = [],
  period: ChartPeriodState,
) {
  const safeSeries = Array.isArray(series) ? series : [];
  const safeEvents = Array.isArray(events) ? events : [];
  const pts = aggregateCashflowSeries(safeSeries, { ...period, granularity: 'day' });
  const totalRevenue = Number(pts.reduce((s, p) => s + p.outValue, 0).toFixed(2));
  const totalPurchases = Number(pts.reduce((s, p) => s + p.inValue, 0).toFixed(2));
  const totalProfit = Number(pts.reduce((s, p) => s + p.profit, 0).toFixed(2));
  const totalInQty = Number(pts.reduce((s, p) => s + p.inQty, 0).toFixed(2));
  const totalOutQty = Number(pts.reduce((s, p) => s + p.outQty, 0).toFixed(2));
  const { from, to } = resolveDateWindow(
    [...safeSeries.map((s) => s.date), ...safeEvents.map((e) => e.date)],
    period.range,
    period.fromDate,
    period.toDate,
  );
  const totalCogs = Number(
    safeEvents
      .filter((e) => (!from || e.date >= from) && (!to || e.date <= to))
      .reduce((s, e) => s + e.cost, 0)
      .toFixed(2),
  );
  const profitMarginPct = totalRevenue > 0 ? Number(((totalProfit / totalRevenue) * 100).toFixed(1)) : 0;
  const netCashflow = Number((totalRevenue - totalPurchases).toFixed(2));
  return { totalRevenue, totalPurchases, totalCogs, totalProfit, profitMarginPct, netCashflow, totalInQty, totalOutQty };
}
