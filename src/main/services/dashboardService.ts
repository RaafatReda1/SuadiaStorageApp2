import { listBoards, listStockIn, listStockOut } from './inventoryService';
import type {
  BoardProfitRow,
  BoardSaleEvent,
  CashflowPoint,
  CategorySummaryRow,
  DashboardSummary,
  MonthlyMovementRow,
  PartyMetricRow,
} from '../../shared/types/reports';

function shortArDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

export function getDashboardSummary(): DashboardSummary {
  const boards = listBoards();
  const ins = listStockIn();
  const outs = listStockOut();
  const boardMap = new Map(boards.map((b) => [b.id, b]));

  const totalSkus = boards.length;
  const totalWholeBoards = boards.reduce((s, b) => s + b.wholeQty, 0);
  const totalPartialPieces = boards.reduce((s, b) => s + b.partialCount, 0);
  const totalInventoryValue = Number(boards.reduce((s, b) => s + b.inventoryValue, 0).toFixed(2));
  const totalInventorySellingValue = Number(boards.reduce((s, b) => s + b.wholeQty * b.defaultSellingPrice, 0).toFixed(2));
  const predictedInventoryProfit = Number((totalInventorySellingValue - totalInventoryValue).toFixed(2));
  const predictedInventoryMarginPct = totalInventorySellingValue > 0 ? Number(((predictedInventoryProfit / totalInventorySellingValue) * 100).toFixed(1)) : 0;
  const lowStockBoards = boards.filter((b) => b.status === 'منخفض - اطلب' || b.status === 'نفذ' || b.lowStockVariantsCount > 0);
  const lowStockCount = boards.filter((b) => b.status === 'منخفض - اطلب' || b.lowStockVariantsCount > 0).length;
  const outOfStockCount = boards.filter((b) => b.status === 'نفذ').length;

  const totalPurchases = Number(ins.reduce((s, r) => s + r.totalCost, 0).toFixed(2));
  const totalRevenue = Number(outs.reduce((s, r) => s + r.totalPrice, 0).toFixed(2));
  const totalInQty = Number(ins.reduce((s, r) => s + r.qty, 0).toFixed(2));
  const totalOutQty = Number(outs.reduce((s, r) => s + r.qty, 0).toFixed(2));

  let totalCogs = 0;
  const boardProfitMap = new Map<number, BoardProfitRow>();
  const boardSalesEvents: BoardSaleEvent[] = [];
  const clientMap = new Map<string, PartyMetricRow>();

  for (const r of outs) {
    const b = boardMap.get(r.boardId);
    const estCost = Number(((b?.defaultCost ?? 0) * r.qty).toFixed(2));
    const profit = Number((r.totalPrice - estCost).toFixed(2));
    totalCogs += estCost;
    boardSalesEvents.push({
      date: r.movementDate,
      boardId: r.boardId,
      skuCode: r.boardSku,
      name: r.boardName,
      revenue: Number(r.totalPrice.toFixed(2)),
      cost: estCost,
      profit,
      qtySold: Number(r.qty.toFixed(2)),
    });

    const bp = boardProfitMap.get(r.boardId) ?? {
      boardId: r.boardId,
      skuCode: r.boardSku,
      name: r.boardName,
      revenue: 0,
      cost: 0,
      profit: 0,
      qtySold: 0,
    };
    bp.revenue = Number((bp.revenue + r.totalPrice).toFixed(2));
    bp.cost = Number((bp.cost + estCost).toFixed(2));
    bp.profit = Number((bp.profit + profit).toFixed(2));
    bp.qtySold = Number((bp.qtySold + r.qty).toFixed(2));
    boardProfitMap.set(r.boardId, bp);

    const cli = clientMap.get(r.clientName) ?? { name: r.clientName, totalValue: 0, count: 0 };
    cli.totalValue = Number((cli.totalValue + r.totalPrice).toFixed(2));
    cli.count += 1;
    clientMap.set(r.clientName, cli);
  }

  totalCogs = Number(totalCogs.toFixed(2));
  const totalProfit = Number((totalRevenue - totalCogs).toFixed(2));
  const profitMarginPct = totalRevenue > 0 ? Number(((totalProfit / totalRevenue) * 100).toFixed(1)) : 0;
  const netCashflow = Number((totalRevenue - totalPurchases).toFixed(2));

  const catMap = new Map<string, CategorySummaryRow>();
  for (const b of boards) {
    const existing = catMap.get(b.categoryName) ?? {
      categoryId: b.categoryId,
      categoryName: b.categoryName,
      skuCount: 0,
      wholeBoards: 0,
      partialPieces: 0,
      inventoryValue: 0,
      sellingValue: 0,
    };
    existing.skuCount += 1;
    existing.wholeBoards += b.wholeQty;
    existing.partialPieces += b.partialCount;
    existing.inventoryValue = Number((existing.inventoryValue + b.inventoryValue).toFixed(2));
    existing.sellingValue = Number((existing.sellingValue + b.wholeQty * b.defaultSellingPrice).toFixed(2));
    catMap.set(b.categoryName, existing);
  }

  const dayMap = new Map<string, CashflowPoint>();
  const ensureDay = (d: string) => {
    const found = dayMap.get(d);
    if (found) return found;
    const fresh: CashflowPoint = {
      date: d,
      labelAr: shortArDate(d),
      inValue: 0,
      outValue: 0,
      profit: 0,
      netCashflow: 0,
      cumCashflow: 0,
      inQty: 0,
      outQty: 0,
    };
    dayMap.set(d, fresh);
    return fresh;
  };

  for (const r of ins) {
    const pt = ensureDay(r.movementDate);
    pt.inValue = Number((pt.inValue + r.totalCost).toFixed(2));
    pt.inQty = Number((pt.inQty + r.qty).toFixed(2));
  }
  for (const r of outs) {
    const pt = ensureDay(r.movementDate);
    const estCost = (boardMap.get(r.boardId)?.defaultCost ?? 0) * r.qty;
    pt.outValue = Number((pt.outValue + r.totalPrice).toFixed(2));
    pt.profit = Number((pt.profit + (r.totalPrice - estCost)).toFixed(2));
    pt.outQty = Number((pt.outQty + r.qty).toFixed(2));
  }

  let running = 0;
  const cashflowSeries = Array.from(dayMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((pt) => {
      pt.netCashflow = Number((pt.outValue - pt.inValue).toFixed(2));
      running = Number((running + pt.netCashflow).toFixed(2));
      pt.cumCashflow = running;
      return pt;
    });

  const monthMap = new Map<string, MonthlyMovementRow>();
  for (const pt of cashflowSeries) {
    const m = pt.date.slice(0, 7);
    const entry = monthMap.get(m) ?? { month: m, totalInQty: 0, totalOutQty: 0, totalInValue: 0, totalOutValue: 0 };
    entry.totalInQty = Number((entry.totalInQty + pt.inQty).toFixed(2));
    entry.totalOutQty = Number((entry.totalOutQty + pt.outQty).toFixed(2));
    entry.totalInValue = Number((entry.totalInValue + pt.inValue).toFixed(2));
    entry.totalOutValue = Number((entry.totalOutValue + pt.outValue).toFixed(2));
    monthMap.set(m, entry);
  }

  return {
    totalSkus,
    totalWholeBoards,
    totalPartialPieces,
    totalInventoryValue,
    totalInventorySellingValue,
    predictedInventoryProfit,
    predictedInventoryMarginPct,
    lowStockCount,
    outOfStockCount,
    totalRevenue,
    totalPurchases,
    totalCogs,
    totalProfit,
    profitMarginPct,
    netCashflow,
    totalInQty,
    totalOutQty,
    categorySummary: Array.from(catMap.values()).sort((a, b) => b.inventoryValue - a.inventoryValue),
    monthlyMovements: Array.from(monthMap.values()).sort((a, b) => a.month.localeCompare(b.month)),
    cashflowSeries,
    topBoardsProfit: Array.from(boardProfitMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6),
    boardSalesEvents,
    topClients: Array.from(clientMap.values()).sort((a, b) => b.totalValue - a.totalValue).slice(0, 5),
    lowStockBoards,
    recentIn: ins.slice(0, 12),
    recentOut: outs.slice(0, 10),
    allIn: ins,
    allOut: outs,
  };
}
