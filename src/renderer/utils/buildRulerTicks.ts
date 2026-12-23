export interface RulerTick {
  value: number;
  label: string;
}

export function buildRulerTicks(totalCm: number, step = 50): RulerTick[] {
  const safeTotal = Math.max(1, Math.round(totalCm));
  const actualStep = safeTotal <= 120 ? 25 : step;
  const ticks: RulerTick[] = [{ value: 0, label: '0' }];

  for (let v = actualStep; v < safeTotal - actualStep * 0.35; v += actualStep) {
    ticks.push({ value: v, label: String(v) });
  }
  ticks.push({ value: safeTotal, label: `${safeTotal}` });
  return ticks;
}
