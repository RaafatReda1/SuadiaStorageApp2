import type { BoardPiece, PieceShapeMeta, ShapeRect } from '../../shared/types/inventory';

export interface ResolvedPieceView {
  shapeMeta: PieceShapeMeta;
  siblings: BoardPiece[];
}

export function resolvePieceShapeMeta(
  piece: BoardPiece | null,
  allPieces: BoardPiece[],
): ResolvedPieceView | null {
  if (!piece) return null;
  if (piece.shapeMeta) {
    const gId = piece.shapeMeta.cutGroupId;
    const siblings = gId
      ? allPieces.filter((o) => o.id !== piece.id && o.shapeMeta?.cutGroupId === gId)
      : [];
    return { shapeMeta: piece.shapeMeta, siblings };
  }

  const origL = piece.originalLengthCm;
  const origW = piece.originalWidthCm;
  const remL = piece.remainingLengthCm;
  const remW = piece.remainingWidthCm;
  if (remL >= origL - 0.1 && remW >= origW - 0.1) return null;

  // Check if a sibling on the same board complements a 2D L-shape cut
  const partner = allPieces.find((o) => {
    if (o.id === piece.id || o.shapeMeta) return false;
    const sumL = Math.abs(o.remainingLengthCm + remL - origL) < 0.2;
    const oneFullW = Math.abs(o.remainingWidthCm - origW) < 0.2 || Math.abs(remW - origW) < 0.2;
    return sumL && oneFullW && (o.remainingWidthCm < origW - 0.1 || remW < origW - 0.1);
  });

  if (partner) {
    const isFullW = Math.abs(remW - origW) < 0.2;
    const cutL = isFullW ? partner.remainingLengthCm : remL;
    const cutW = isFullW ? Number((origW - partner.remainingWidthCm).toFixed(2)) : Number((origW - remW).toFixed(2));
    const voids: ShapeRect[] = [{ x: 0, y: 0, lengthCm: cutL, widthCm: cutW, labelAr: 'فراغ مقصوص' }];
    const pRect: ShapeRect = isFullW ? { x: cutL, y: 0, lengthCm: remL, widthCm: remW } : { x: 0, y: cutW, lengthCm: remL, widthCm: remW };
    const sibRect: ShapeRect = isFullW ? { x: 0, y: cutW, lengthCm: partner.remainingLengthCm, widthCm: partner.remainingWidthCm } : { x: cutL, y: 0, lengthCm: partner.remainingLengthCm, widthCm: partner.remainingWidthCm };
    const sibWithMeta: BoardPiece = { ...partner, shapeMeta: { boardLengthCm: origL, boardWidthCm: origW, pieceRect: sibRect, voids } };
    return { shapeMeta: { boardLengthCm: origL, boardWidthCm: origW, pieceRect: pRect, voids }, siblings: [sibWithMeta] };
  }

  // Fallback for single partial piece (1D or 2D where sibling was already consumed)
  const voids: ShapeRect[] = [];
  const gapL = Number((origL - remL).toFixed(2));
  const gapW = Number((origW - remW).toFixed(2));
  if (gapW > 0.1) voids.push({ x: 0, y: 0, lengthCm: remL, widthCm: gapW, labelAr: 'فراغ مقصوص' });
  if (gapL > 0.1) voids.push({ x: remL, y: 0, lengthCm: gapL, widthCm: origW, labelAr: 'فراغ مقصوص' });
  return {
    shapeMeta: {
      boardLengthCm: origL,
      boardWidthCm: origW,
      pieceRect: { x: 0, y: gapW > 0.1 ? gapW : 0, lengthCm: remL, widthCm: remW },
      voids,
    },
    siblings: [],
  };
}
