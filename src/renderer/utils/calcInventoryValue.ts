export function calcInventoryValue(qty: number, unitCost: number): number {
  return Number((qty * unitCost).toFixed(2));
}
