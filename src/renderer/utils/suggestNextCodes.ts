import type { BoardWithStock, MaterialType } from '../../shared/types/inventory';
import type { OutType, StockInRecord } from '../../shared/types/movements';

function pickUniqueRandom(prefix: string, used: (string | null | undefined)[], min = 1000, max = 9999): string {
  const taken = new Set(used.map((v) => v?.trim().toUpperCase()).filter(Boolean));
  for (let i = 0; i < 40; i++) {
    const code = `${prefix}-${Math.floor(min + Math.random() * (max - min + 1))}`;
    if (!taken.has(code.toUpperCase())) return code;
  }
  return `${prefix}-${String(Date.now()).slice(-4)}`;
}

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
  return pickUniqueRandom('PUR', records.map((r) => r.invoiceNumber));
}

export function suggestRandomOutInvoice(outType: OutType = 'sale', usedCodes: (string | null | undefined)[] = []): string {
  return pickUniqueRandom(outType === 'workshop' ? 'WO' : 'INV', usedCodes);
}

export function suggestNextBatch(records: StockInRecord[]): string {
  const d = new Date();
  const yymm = `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, '0')}`;
  return pickUniqueRandom(`B-${yymm}`, records.map((r) => r.batchNumber), 100, 999);
}
