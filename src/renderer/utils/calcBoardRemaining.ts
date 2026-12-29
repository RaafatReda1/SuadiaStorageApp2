import type { BoardPiece, BoardWithStock } from '../../shared/types/inventory';

export interface RemnantShareRow {
  piece: BoardPiece;
  lengthM: number;
  areaSqm: number;
  pctOfBoard: number;
}

export interface BoardRemainingBreakdown {
  singleLengthM: number;
  singleAreaSqm: number;
  wholeLengthM: number;
  wholeAreaSqm: number;
  partialLengthM: number;
  partialAreaSqm: number;
  totalLengthM: number;
  totalAreaSqm: number;
  wholePct: number;
  partialPct: number;
  equivalentBoards: number;
  longestAvailableCm: number;
  totalValue: number;
  remnants: RemnantShareRow[];
}

const r2 = (n: number) => Number(n.toFixed(2));

export function calcBoardRemaining(board: BoardWithStock): BoardRemainingBreakdown {
  const singleLengthM = board.lengthCm / 100;
  const singleAreaSqm = (board.lengthCm * board.widthCm) / 10000;
  const wholeLengthM = board.wholeQty * singleLengthM;
  const wholeAreaSqm = board.wholeQty * singleAreaSqm;

  const remnants: RemnantShareRow[] = board.partialPieces.map((piece) => {
    const lengthM = piece.remainingLengthCm / 100;
    const areaSqm = (piece.remainingLengthCm * piece.remainingWidthCm) / 10000;
    const pctOfBoard = singleAreaSqm > 0 ? Math.min(100, Math.round((areaSqm / singleAreaSqm) * 100)) : 0;
    return { piece, lengthM: r2(lengthM), areaSqm: r2(areaSqm), pctOfBoard };
  });

  const partialLengthM = remnants.reduce((s, x) => s + x.piece.remainingLengthCm / 100, 0);
  const partialAreaSqm = remnants.reduce((s, x) => s + (x.piece.remainingLengthCm * x.piece.remainingWidthCm) / 10000, 0);
  const totalLengthM = wholeLengthM + partialLengthM;
  const totalAreaSqm = wholeAreaSqm + partialAreaSqm;

  const wholePct = totalAreaSqm > 0 ? Math.round((wholeAreaSqm / totalAreaSqm) * 100) : 0;
  const partialPct = totalAreaSqm > 0 ? Math.max(0, 100 - wholePct) : 0;
  const equivalentBoards = singleAreaSqm > 0 ? r2(totalAreaSqm / singleAreaSqm) : 0;

  const longestAvailableCm = Math.max(
    board.wholeQty > 0 ? board.lengthCm : 0,
    ...board.partialPieces.map((p) => p.remainingLengthCm),
  );

  return {
    singleLengthM: r2(singleLengthM),
    singleAreaSqm: r2(singleAreaSqm),
    wholeLengthM: r2(wholeLengthM),
    wholeAreaSqm: r2(wholeAreaSqm),
    partialLengthM: r2(partialLengthM),
    partialAreaSqm: r2(partialAreaSqm),
    totalLengthM: r2(totalLengthM),
    totalAreaSqm: r2(totalAreaSqm),
    wholePct,
    partialPct,
    equivalentBoards,
    longestAvailableCm: r2(longestAvailableCm),
    totalValue: r2(board.inventoryValue),
    remnants,
  };
}

export function calcFitCount(
  board: BoardWithStock,
  reqLengthCm: number,
  reqWidthCm: number,
  mode: '1d' | '2d',
): { totalFits: number; fromWhole: number; fromRemnants: number; remainingAfterSqm: number } {
  if (reqLengthCm <= 0 || (mode === '2d' && reqWidthCm <= 0)) {
    return { totalFits: 0, fromWhole: 0, fromRemnants: 0, remainingAfterSqm: board.totalAvailableSqm };
  }
  const perWhole = mode === '1d'
    ? Math.floor(board.lengthCm / reqLengthCm)
    : Math.max(
        Math.floor(board.lengthCm / reqLengthCm) * Math.floor(board.widthCm / reqWidthCm),
        Math.floor(board.lengthCm / reqWidthCm) * Math.floor(board.widthCm / reqLengthCm),
      );
  let fromWhole = board.wholeQty * Math.max(0, perWhole);
  let fromRemnants = 0;
  const vars = board.variants ?? [];
  if (mode === '1d' && vars.length > 0) {
    fromWhole = vars.reduce((s, v) => s + Math.floor((v.wholeBoardsEquiv * board.lengthCm) / reqLengthCm), 0);
    fromRemnants = vars.reduce((s, v) => s + Math.floor((v.remainderMeters * 100) / reqLengthCm), 0);
  } else {
    for (const p of board.partialPieces) {
      if (mode === '1d') {
        fromRemnants += Math.floor(p.remainingLengthCm / reqLengthCm);
      } else {
        const a = Math.floor(p.remainingLengthCm / reqLengthCm) * Math.floor(p.remainingWidthCm / reqWidthCm);
        const b = Math.floor(p.remainingLengthCm / reqWidthCm) * Math.floor(p.remainingWidthCm / reqLengthCm);
        fromRemnants += Math.max(0, a, b);
      }
    }
  }
  const totalFits = fromWhole + fromRemnants;
  const pieceAreaSqm = mode === '1d'
    ? (reqLengthCm * board.widthCm) / 10000
    : (reqLengthCm * reqWidthCm) / 10000;
  const remainingAfterSqm = Math.max(0, r2(board.totalAvailableSqm - totalFits * pieceAreaSqm));
  return { totalFits, fromWhole, fromRemnants, remainingAfterSqm };
}
