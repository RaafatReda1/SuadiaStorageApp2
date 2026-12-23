export function formatDimensions(
  lengthCm: number,
  widthCm: number,
  thicknessCm?: number,
): string {
  if (thicknessCm !== undefined) {
    return `${lengthCm} × ${widthCm} × ${thicknessCm} سم`;
  }
  return `${lengthCm} × ${widthCm} سم`;
}
