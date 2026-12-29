import type { StockInRecord } from '../../shared/types/movements';

export interface GroupedVariantLine {
  id: number;
  variantName: string;
  variantHex: string | null;
  qty: number;
  metersQty: number;
  totalCost: number;
}

export interface GroupedStockInOp {
  key: string;
  primaryCode: string;
  allCodes: string[];
  movementDate: string;
  invoiceNumber: string | null;
  batchNumber: string | null;
  boardId: number;
  boardName: string;
  boardSku: string;
  supplierId: number | null;
  supplierName: string;
  cost: number;
  sellingPrice: number;
  pricePerMeter1d: number | null;
  totalQty: number;
  totalMeters: number;
  totalCost: number;
  createdByName: string;
  notes: string | null;
  records: StockInRecord[];
  lines: GroupedVariantLine[];
  searchHaystack: string;
}

function opGroupKey(r: StockInRecord): string {
  const baseCode = r.movementCode.replace(/-\d+$/, '');
  if (r.invoiceNumber?.trim()) {
    return `inv:${r.invoiceNumber.trim().toUpperCase()}|b:${r.boardId}|d:${r.movementDate}|s:${r.supplierId ?? 0}|bat:${r.batchNumber?.trim() ?? ''}`;
  }
  return `code:${baseCode}|b:${r.boardId}|d:${r.movementDate}`;
}

export function groupStockInOperations(records: StockInRecord[]): GroupedStockInOp[] {
  const map = new Map<string, StockInRecord[]>();
  for (const r of records) {
    const key = opGroupKey(r);
    const list = map.get(key) ?? [];
    list.push(r);
    map.set(key, list);
  }
  return Array.from(map.entries()).map(([key, recs]) => {
    const first = recs[0];
    const codes = Array.from(new Set(recs.map((x) => x.movementCode)));
    const totalQty = recs.reduce((s, x) => s + x.qty, 0);
    const totalMeters = Number(recs.reduce((s, x) => s + (x.metersQty ?? 0), 0).toFixed(2));
    const totalCost = Number(recs.reduce((s, x) => s + x.totalCost, 0).toFixed(2));
    const lines: GroupedVariantLine[] = recs.map((x) => ({
      id: x.id,
      variantName: x.variantName || 'أساسي',
      variantHex: x.variantHex ?? null,
      qty: x.qty,
      metersQty: x.metersQty ?? 0,
      totalCost: x.totalCost,
    }));
    const searchHaystack = [
      ...codes,
      first.invoiceNumber ?? '',
      first.batchNumber ?? '',
      first.boardSku,
      first.boardName,
      first.supplierName,
      first.notes ?? '',
      first.createdByName,
      ...lines.map((l) => l.variantName),
    ].join(' ');
    return {
      key,
      primaryCode: codes[0].replace(/-\d+$/, ''),
      allCodes: codes,
      movementDate: first.movementDate,
      invoiceNumber: first.invoiceNumber,
      batchNumber: first.batchNumber,
      boardId: first.boardId,
      boardName: first.boardName,
      boardSku: first.boardSku,
      supplierId: first.supplierId,
      supplierName: first.supplierName,
      cost: first.cost,
      sellingPrice: first.sellingPrice,
      pricePerMeter1d: first.pricePerMeter1d,
      totalQty,
      totalMeters,
      totalCost,
      createdByName: first.createdByName,
      notes: first.notes,
      records: recs,
      lines,
      searchHaystack,
    };
  });
}
