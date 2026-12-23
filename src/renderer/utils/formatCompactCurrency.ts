import { formatCompactNumber } from './formatCompactNumber';

export function formatCompactCurrency(value: number): string {
  return `${formatCompactNumber(value)} ر.س`;
}
