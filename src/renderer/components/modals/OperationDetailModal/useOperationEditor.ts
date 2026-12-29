import { useState } from 'react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import type { CutMode, OperationTarget, OutType } from '../../../../shared/types/movements';
import { suggestNextBatch, suggestNextInvoice, suggestRandomOutInvoice } from '../../../utils/suggestNextCodes';
import { toLatinDigits } from '../../../utils/toLatinDigits';

export function useOperationEditor(
  target: OperationTarget, boards: BoardWithStock[], onSaved: () => void, onError: (m: string) => void,
) {
  const isIn = target.kind === 'in', rIn = isIn ? target.record : null, rOut = !isIn ? target.record : null;
  const grp = isIn && target.groupRecords && target.groupRecords.length > 1 ? target.groupRecords : null;
  const isMeters = Boolean(!isIn && rOut?.cutMode === 'meters');

  const [code, setCode] = useState(target.record.movementCode);
  const [date, setDate] = useState(target.record.movementDate);
  const [boardId, setBoardId] = useState(String(target.record.boardId));
  const [partyId, setPartyId] = useState(String((isIn ? rIn!.supplierId : rOut!.clientId) ?? ''));
  const [invNo, setInvNo] = useState((isIn ? rIn!.invoiceNumber : rOut!.invoiceOrWoNumber) || (isIn ? suggestNextInvoice([]) : suggestRandomOutInvoice(rOut?.outType ?? 'sale')));
  const [qty, setQty] = useState(String(grp ? grp.reduce((s, x) => s + x.qty, 0) : target.record.qty));
  const [lineQtys, setLineQtys] = useState<Record<number, string>>(() => Object.fromEntries((grp ?? []).map((x) => [x.id, String(x.qty)])));
  const [cost, setCost] = useState(String(rIn?.cost ?? ''));
  const [sell, setSell] = useState(String(rIn?.sellingPrice ?? ''));
  const [price1d, setPrice1d] = useState(rIn?.pricePerMeter1d != null ? String(rIn.pricePerMeter1d) : '');
  const [price2d] = useState(rIn?.pricePerSqm2d != null ? String(rIn.pricePerSqm2d) : '');
  const [totalCost, setTotalCost] = useState(String(grp ? grp.reduce((s, x) => s + x.totalCost, 0) : (rIn?.totalCost ?? '')));
  const [batch, setBatch] = useState(rIn?.batchNumber || (isIn ? suggestNextBatch([]) : ''));
  const [outType, setOutType] = useState<OutType>(rOut?.outType ?? 'sale');
  const [cutMode, setCutMode] = useState<CutMode>(rOut?.cutMode ?? 'whole');
  const initM = rOut?.metersQty ?? (rOut?.cutLengthCm != null ? Number((rOut.cutLengthCm / 100).toFixed(2)) : 0);
  const [meters, setMeters] = useState(initM > 0 ? String(initM) : '');
  const [cutL, setCutL] = useState(rOut?.cutLengthCm != null ? String(rOut.cutLengthCm) : '');
  const [cutW, setCutW] = useState(rOut?.cutWidthCm != null ? String(rOut.cutWidthCm) : '');
  const [unitPrice, setUnitPrice] = useState(String(rOut?.unitPrice ?? ''));
  const [totalPrice, setTotalPrice] = useState(String(rOut?.totalPrice ?? ''));
  const [notes, setNotes] = useState(target.record.notes ?? '');
  const [busy, setBusy] = useState(false);

  const numOrNull = (v: string) => { const c = toLatinDigits(v).trim(); const n = Number(c); return c && Number.isFinite(n) ? n : null; };
  const onQtyChange = (v: string) => {
    setQty(v);
    const q = Number(toLatinDigits(v)) || 0;
    if (isIn) setTotalCost(String(Number((q * (Number(toLatinDigits(cost)) || 0)).toFixed(2))));
    else if (!rOut?.isPartial) setTotalPrice(String(Number((q * (Number(toLatinDigits(unitPrice)) || 0)).toFixed(2))));
  };
  const onLineQtyChange = (id: number, v: string) => {
    const next = { ...lineQtys, [id]: v }; setLineQtys(next);
    const sumQty = Object.values(next).reduce((s, qv) => s + (Number(toLatinDigits(qv)) || 0), 0);
    setQty(String(sumQty)); setTotalCost(String(Number((sumQty * (Number(toLatinDigits(cost)) || 0)).toFixed(2))));
  };
  const onCostChange = (v: string) => {
    setCost(v);
    const qSum = grp ? Object.values(lineQtys).reduce((s, qv) => s + (Number(toLatinDigits(qv)) || 0), 0) : Number(toLatinDigits(qty)) || 0;
    setTotalCost(String(Number((qSum * (Number(toLatinDigits(v)) || 0)).toFixed(2))));
  };
  const onMetersChange = (v: string) => {
    setMeters(v);
    const m = Number(toLatinDigits(v)) || 0;
    setCutL(String(Number((m * 100).toFixed(2))));
    setTotalPrice(String(Number((m * (Number(toLatinDigits(unitPrice)) || 0)).toFixed(2))));
  };
  const onUnitChange = (v: string) => {
    setUnitPrice(v);
    const u = Number(toLatinDigits(v)) || 0;
    if (isMeters) setTotalPrice(String(Number(((Number(toLatinDigits(meters)) || 0) * u).toFixed(2))));
    else setTotalPrice(String(rOut?.isPartial ? u : Number(((Number(toLatinDigits(qty)) || 0) * u).toFixed(2))));
  };

  const activeBoard = boards.find((b) => String(b.id) === boardId);
  const cNum = Number(toLatinDigits(cost)) || 0, sNum = Number(toLatinDigits(sell)) || 0, p1Num = numOrNull(price1d) ?? 0;
  const uNum = Number(toLatinDigits(unitPrice)) || 0, tOutNum = Number(toLatinDigits(totalPrice)) || 0, tInNum = Number(toLatinDigits(totalCost)) || 0;
  const isLoss = isIn ? (sNum > 0 && cNum > 0 && sNum < cNum) : (uNum <= 0 || tOutNum <= 0);
  const invalidFin = isIn ? (cNum <= 0 || tInNum <= 0 || (sNum <= 0 && p1Num <= 0)) : (uNum <= 0 || tOutNum <= 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date.trim() || !code.trim() || !invNo.trim() || !partyId || (isIn && !batch.trim())) {
      onError(isIn ? 'يرجى استكمال التاريخ والمورد وكود الحركة ورقم الفاتورة والتشغيلة' : 'يرجى استكمال التاريخ والعميل وكود الحركة ورقم الفاتورة / الأمر');
      return;
    }
    if (invalidFin) { onError('يجب أن تكون التكلفة أو الأسعار والإجمالي أكبر من صفر ر.س'); return; }
    if (isIn && grp && grp.some((x) => (Number(toLatinDigits(lineQtys[x.id] ?? String(x.qty))) || 0) <= 0)) {
      onError('يجب أن تكون كمية كل لون أكبر من صفر'); return;
    }
    if (isMeters && (Number(toLatinDigits(meters)) || 0) <= 0) { onError('يجب أن يكون الطول المصروف أكبر من صفر'); return; }
    setBusy(true);
    try {
      if (grp) {
        await window.sdnApi.movements.updateStockInGroup({
          movementDate: date, invoiceNumber: invNo.trim(), batchNumber: batch.trim(), boardId: Number(boardId),
          supplierId: Number(partyId), cost: cNum, sellingPrice: sNum, pricePerMeter1d: numOrNull(price1d),
          pricePerSqm2d: numOrNull(price2d), notes: notes || null,
          lines: grp.map((x) => ({ id: x.id, qty: Math.max(1, Number(toLatinDigits(lineQtys[x.id] ?? String(x.qty))) || 1) })),
        });
      } else if (isIn) {
        await window.sdnApi.movements.updateStockIn({
          id: rIn!.id, movementCode: code.trim(), movementDate: date, boardId: Number(boardId),
          supplierId: Number(partyId), invoiceNumber: invNo.trim(), qty: Number(toLatinDigits(qty)),
          cost: cNum, sellingPrice: sNum, pricePerMeter1d: numOrNull(price1d), pricePerSqm2d: numOrNull(price2d),
          totalCost: tInNum, batchNumber: batch.trim(), notes: notes || null,
        });
      } else {
        await window.sdnApi.movements.updateStockOut({
          id: rOut!.id, movementCode: code.trim(), movementDate: date, boardId: Number(boardId),
          clientId: Number(partyId), invoiceOrWoNumber: invNo.trim(), outType,
          cutMode: isMeters ? 'meters' : (rOut!.isPartial ? cutMode : 'whole'),
          cutLengthCm: isMeters ? Number(((Number(toLatinDigits(meters)) || 0) * 100).toFixed(2)) : (rOut!.isPartial ? numOrNull(cutL) : undefined),
          cutWidthCm: (!isMeters && rOut!.isPartial && cutMode === '2d') ? numOrNull(cutW) : undefined,
          qty: (isMeters || rOut!.isPartial) ? undefined : Number(toLatinDigits(qty)),
          unitPrice: uNum, totalPrice: tOutNum, notes: notes || null,
        });
      }
      onSaved();
    } catch (err) { onError(err instanceof Error ? err.message : 'فشل تعديل العملية'); }
    finally { setBusy(false); }
  };

  return {
    isIn, grp, rOut, isMeters, activeBoard, code, setCode, date, setDate, boardId, setBoardId,
    partyId, setPartyId, invNo, setInvNo, qty, onQtyChange, lineQtys, onLineQtyChange, cost, onCostChange,
    sell, setSell, price1d, setPrice1d, totalCost, setTotalCost, batch, setBatch, outType, setOutType,
    cutMode, setCutMode, meters, onMetersChange, cutL, setCutL, cutW, setCutW, unitPrice, onUnitChange,
    totalPrice, setTotalPrice, notes, setNotes, isLoss, invalidFin, busy, submit,
  };
}
