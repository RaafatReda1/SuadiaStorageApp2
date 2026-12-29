import { useCallback, useEffect, useMemo, useState } from 'react';
import type { BoardPiece, BoardWithStock } from '../../shared/types/inventory';
import type { CutDirection, CutMode, OutType } from '../../shared/types/movements';
import { calcCutPrice } from '../utils/calcCutPrice';
import { calcRemainingRects } from '../utils/calcRemainingRects';
import { suggestRandomOutInvoice } from '../utils/suggestNextCodes';
import { toLatinDigits } from '../utils/toLatinDigits';

export function useCutStudio(board: BoardWithStock, initialPiece: BoardPiece | null) {
  const sourceL = initialPiece ? initialPiece.remainingLengthCm : board.lengthCm;
  const sourceW = initialPiece ? initialPiece.remainingWidthCm : board.widthCm;

  const [cutMode, setCutModeState] = useState<CutMode>('1d');
  const [cutDirection, setCutDirection] = useState<CutDirection>('length_first');
  const [cutLength, setCutLength] = useState(
    String(Math.min(200, Math.max(10, Math.floor(sourceL / 2)))),
  );
  const [cutWidth, setCutWidth] = useState(
    String(Math.min(sourceW, Math.max(10, Math.floor(sourceW / 2)))),
  );
  const [wholeQty, setWholeQty] = useState('0');
  const [manualPrice, setManualPrice] = useState('');
  const [clientId, setClientId] = useState('');
  const [outType, setOutTypeState] = useState<OutType>('sale');
  const [invoiceNo, setInvoiceNo] = useState(() => suggestRandomOutInvoice('sale'));
  const [notes, setNotes] = useState('');
  const [markScrap, setMarkScrap] = useState(false);

  const setOutType = useCallback((next: OutType) => {
    setOutTypeState(next);
    setInvoiceNo((cur) => (!cur.trim() || /^(INV|WO)-\d+$/i.test(cur.trim()) ? suggestRandomOutInvoice(next) : cur));
  }, []);

  useEffect(() => {
    setCutLength(String(Math.min(200, Math.max(10, Math.floor(sourceL / 2)))));
    setCutWidth(String(Math.min(sourceW, Math.max(10, Math.floor(sourceW / 2)))));
    setInvoiceNo((cur) => (cur.trim() ? cur : suggestRandomOutInvoice(outType)));
  }, [sourceL, sourceW, outType]);

  const setCutMode = useCallback(
    (next: CutMode) => {
      setCutModeState(next);
      if (next === 'whole' && !initialPiece) {
        setWholeQty((q) => (Number(q) > 0 ? q : '1'));
      } else if (next !== 'whole' && Number(wholeQty) === 1 && cutMode === 'whole') {
        setWholeQty('0');
      }
    },
    [initialPiece, wholeQty, cutMode],
  );

  const setCutDimensions = useCallback((l: number, w?: number) => {
    setCutLength(String(Math.min(sourceL, Math.max(1, Math.round(l)))));
    if (w !== undefined) {
      setCutWidth(String(Math.min(sourceW, Math.max(1, Math.round(w)))));
    }
  }, [sourceL, sourceW]);

  const cutLengthNum =
    cutMode === 'whole' ? sourceL : Math.min(sourceL, Math.max(0, Number(toLatinDigits(cutLength)) || 0));
  const cutWidthNum =
    cutMode === '1d' || cutMode === 'whole'
      ? sourceW
      : Math.min(sourceW, Math.max(0, Number(toLatinDigits(cutWidth)) || 0));

  const remainders = useMemo(
    () =>
      cutMode === 'whole'
        ? []
        : calcRemainingRects({
            sourceLengthCm: sourceL,
            sourceWidthCm: sourceW,
            cutMode,
            cutLengthCm: cutLengthNum,
            cutWidthCm: cutWidthNum,
            cutDirection,
          }),
    [sourceL, sourceW, cutMode, cutLengthNum, cutWidthNum, cutDirection],
  );

  const wholeNum = initialPiece
    ? 0
    : Math.max(cutMode === 'whole' ? 1 : 0, Number(toLatinDigits(wholeQty)) || 0);

  const pricing = useMemo(() => {
    if (cutMode === 'whole') {
      const total = Number((board.defaultSellingPrice * wholeNum).toFixed(2));
      return {
        autoPrice: board.defaultSellingPrice > 0 ? total : null,
        requiresManual: board.defaultSellingPrice <= 0,
        labelAr: `${wholeNum} لوح كامل × ${board.defaultSellingPrice} ر.س`,
        measureValue: wholeNum,
        unitAr: 'لوح كامل',
      };
    }
    return calcCutPrice({
      cutMode,
      cutLengthCm: cutLengthNum,
      cutWidthCm: cutWidthNum,
      pricePerMeter1d: board.pricePerMeter1d,
      pricePerSqm2d: board.pricePerSqm2d,
    });
  }, [board.defaultSellingPrice, board.pricePerMeter1d, board.pricePerSqm2d, cutMode, cutLengthNum, cutWidthNum, wholeNum]);

  const manualNum = manualPrice.trim() ? Number(toLatinDigits(manualPrice)) : undefined;

  return {
    sourceL, sourceW, cutMode, setCutMode, cutDirection, setCutDirection,
    cutLength, setCutLength, cutWidth, setCutWidth, cutLengthNum, cutWidthNum,
    setCutDimensions, wholeQty, setWholeQty, wholeNum, manualPrice, setManualPrice,
    manualNum, clientId, setClientId, outType, setOutType, invoiceNo, setInvoiceNo,
    notes, setNotes, markScrap, setMarkScrap, remainders, pricing,
  };
}
