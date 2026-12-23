import { listBoards, listStockIn, listStockOut } from './inventoryService';
import type {
  CategorySummaryRow,
  DashboardSummary,
  MonthlyMovementRow,
} from '../../shared/types/reports';

export function getDashboardSummary(): DashboardSummary {
  const boards = listBoards();
  const ins = listStockIn();
  const outs = listStockOut();

  const totalSkus = boards.length;
  const totalWholeBoards = boards.reduce((s, b) => s + b.wholeQty, 0);
  const totalPartialPieces = boards.reduce((s, b) => s + b.partialCount, 0);
  const totalInventoryValue = Number(
    boards.reduce((s, b) => s + b.inventoryValue, 0).toFixed(2),
  );
  const lowStockBoards = boards.filter(
    (b) => b.status === 'منخفض - اطلب' || b.status === 'نفذ',
  );
  const lowStockCount = boards.filter((b) => b.status === 'منخفض - اطلب').length;
  const outOfStockCount = boards.filter((b) => b.status === 'نفذ').length;

  const catMap = new Map<string, CategorySummaryRow>();
  for (const b of boards) {
    const key = b.categoryName;
    const existing = catMap.get(key) ?? {
      categoryId: b.categoryId,
      categoryName: key,
      skuCount: 0,
      wholeBoards: 0,
      partialPieces: 0,
      inventoryValue: 0,
    };
    existing.skuCount += 1;
    existing.wholeBoards += b.wholeQty;
    existing.partialPieces += b.partialCount;
    existing.inventoryValue = Number(
      (existing.inventoryValue + b.inventoryValue).toFixed(2),
    );
    catMap.set(key, existing);
  }

  const monthMap = new Map<string, MonthlyMovementRow>();
  for (const r of ins) {
    const m = r.movementDate.slice(0, 7);
    const entry = monthMap.get(m) ?? {
      month: m,
      totalInQty: 0,
      totalOutQty: 0,
      totalInValue: 0,
      totalOutValue: 0,
    };
    entry.totalInQty += r.qty;
    entry.totalInValue = Number((entry.totalInValue + r.totalCost).toFixed(2));
    monthMap.set(m, entry);
  }
  for (const r of outs) {
    const m = r.movementDate.slice(0, 7);
    const entry = monthMap.get(m) ?? {
      month: m,
      totalInQty: 0,
      totalOutQty: 0,
      totalInValue: 0,
      totalOutValue: 0,
    };
    entry.totalOutQty = Number((entry.totalOutQty + r.qty).toFixed(2));
    entry.totalOutValue = Number((entry.totalOutValue + r.totalPrice).toFixed(2));
    monthMap.set(m, entry);
  }

  return {
    totalSkus,
    totalWholeBoards,
    totalPartialPieces,
    totalInventoryValue,
    lowStockCount,
    outOfStockCount,
    categorySummary: Array.from(catMap.values()).sort(
      (a, b) => b.inventoryValue - a.inventoryValue,
    ),
    monthlyMovements: Array.from(monthMap.values()).sort((a, b) =>
      a.month.localeCompare(b.month),
    ),
    lowStockBoards,
    recentIn: ins.slice(0, 6),
    recentOut: outs.slice(0, 6),
  };
}
