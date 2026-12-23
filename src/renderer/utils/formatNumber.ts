const numFormatter = new Intl.NumberFormat('ar-SA-u-nu-latn', {
  maximumFractionDigits: 2,
});

export function formatNumber(value: number): string {
  return numFormatter.format(Number.isFinite(value) ? value : 0);
}
