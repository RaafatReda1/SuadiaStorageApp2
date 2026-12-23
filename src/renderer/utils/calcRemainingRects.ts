import type { CutDirection, CutMode } from '../../shared/types/movements';

export interface RectPiece {
  x: number;
  y: number;
  lengthCm: number;
  widthCm: number;
  labelAr: string;
}

export function calcRemainingRects(params: {
  sourceLengthCm: number;
  sourceWidthCm: number;
  cutMode: CutMode;
  cutLengthCm: number;
  cutWidthCm: number;
  cutDirection: CutDirection;
}): RectPiece[] {
  const { sourceLengthCm: sL, sourceWidthCm: sW, cutLengthCm: cL } = params;
  const cW = params.cutMode === '1d' ? sW : params.cutWidthCm;
  const remL = Number((sL - cL).toFixed(2));
  const remW = Number((sW - cW).toFixed(2));
  const pieces: RectPiece[] = [];

  if (params.cutMode === '1d') {
    if (remL > 0.1) {
      pieces.push({ x: cL, y: 0, lengthCm: remL, widthCm: sW, labelAr: 'متبقي طولي' });
    }
    return pieces;
  }

  if (params.cutDirection === 'length_first') {
    if (remL > 0.1) {
      pieces.push({ x: cL, y: 0, lengthCm: remL, widthCm: sW, labelAr: 'متبقي 1' });
    }
    if (remW > 0.1) {
      pieces.push({ x: 0, y: cW, lengthCm: cL, widthCm: remW, labelAr: 'متبقي 2' });
    }
  } else {
    if (remW > 0.1) {
      pieces.push({ x: 0, y: cW, lengthCm: sL, widthCm: remW, labelAr: 'متبقي 1' });
    }
    if (remL > 0.1) {
      pieces.push({ x: cL, y: 0, lengthCm: remL, widthCm: cW, labelAr: 'متبقي 2' });
    }
  }
  return pieces;
}
