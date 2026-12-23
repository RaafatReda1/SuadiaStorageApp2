import type { BoardWithStock, MaterialType } from '../../shared/types/inventory';
import type { StockInRecord } from '../../shared/types/movements';

export function suggestNextSku(boards: BoardWithStock[], material: MaterialType): string {
  const prefix = material === 'wood' ? 'WD' : material === 'other' ? 'OT' : 'MR';
  const nums = boards
    .filter((b) => b.skuCode.toUpperCase().startsWith(`${prefix}-`))
    .map((b) => Number(b.skuCode.split('-')[1]))
    .filter((n) => Number.isFinite(n));
  const next = nums.length > 0 ? Math.max(...nums) + 1 : material === 'wood' ? 101 : 501;
  return `${prefix}-${next}`;
}

export function suggestNextInvoice(records: StockInRecord[]): string {
  const nums = records
    .map((r) => r.invoiceNumber?.match(/PUR-(\d+)/i)?.[1])
    .filter(Boolean)
    .map(Number);
  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1080;
  return `PUR-${next}`;
}

export function suggestNextBatch(records: StockInRecord[]): string {
  const d = new Date();
  const yymm = `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, '0')}`;
  const seq = records.filter((r) => r.batchNumber?.includes(yymm)).length + 1;
  return `B-${yymm}-${String(seq).padStart(2, '0')}`;
}
