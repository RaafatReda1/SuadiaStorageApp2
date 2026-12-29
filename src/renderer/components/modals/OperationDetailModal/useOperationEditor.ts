import { useState } from 'react';
import type { CutMode, OperationTarget, OutType } from '../../../../shared/types/movements';
import { suggestNextBatch, suggestNextInvoice, suggestRandomOutInvoice } from '../../../utils/suggestNextCodes';
import { toLatinDigits } from '../../../utils/toLatinDigits';

export function useOperationEditor(target: OperationTarget, onSaved: () => void, onError: (m: string) => void) {
  const isIn = target.kind === 'in';
  const rIn = isIn ? target.record : null;
  const grp = isIn && target.groupRecords && target.groupRecords.length > 1 ? target.groupRecords : null;
  const rOut = !isIn ? target.record : null;

  const [code, setCode] = useState(target.record.movementCode);
  const [date, setDate] = useState(target.record.movementDate);
  const [boardId, setBoardId] = useState(String(target.record.boardId));
  const [partyId, setPartyId] = useState(String((isIn ? rIn!.supplierId : rOut!.clientId) ?? ''));
  const [invNo, setInvNo] = useState((isIn ? rIn!.invoiceNumber : rOut!.invoiceOrWoNumber) || (isIn ? suggestNextInvoice([]) : suggestRandomOutInvoice(rOut?.outType ?? 'sale')));
  const [qty, setQty] = useState(String(grp ? grp.reduce((s, x) => s + x.qty, 0) : target.record.qty));
  const [lineQtys, setLineQtys] = useState<Record<number, string>>(() =>
    Object.fromEntries((grp ?? []).map((x) => [x.id, String(x.qty)])),
  );
  const [cost, setCost] = useState(String(rIn?.cost ?? ''));
  const [sell, setSell] = useState(String(rIn?.sellingPrice ?? ''));
  const [price1d, setPrice1d] = useState(rIn?.pricePerMeter1d != null ? String(rIn.pricePerMeter1d) : '');
  const [price2d, setPrice2d] = useState(rIn?.pricePerSqm2d != null ? String(rIn.pricePerSqm2d) : '');
  const [totalCost, setTotalCost] = useState(String(grp ? grp.reduce((s, x) => s + x.totalCost, 0) : (rIn?.totalCost ?? '')));
  const [batch, setBatch] = useState(rIn?.batchNumber || (isIn ? suggestNextBatch([]) : ''));
  const [outType, setOutType] = useState<OutType>(rOut?.outType ?? 'sale');
  const [cutMode, setCutMode] = useState<CutMode>(rOut?.cutMode ?? 'whole');
  const [cutL, setCutL] = useState(rOut?.cutLengthCm != null ? String(rOut.cutLengthCm) : '');
  const [cutW, setCutW] = useState(rOut?.cutWidthCm != null ? String(rOut.cutWidthCm) : '');
  const [unitPrice, setUnitPrice] = useState(String(rOut?.unitPrice ?? ''));
  const [totalPrice, setTotalPrice] = useState(String(rOut?.totalPrice ?? ''));
  const [notes, setNotes] = useState(target.record.notes ?? '');
  const [busy, setBusy] = useState(false);

  const onQtyChange = (v: string) => {
    setQty(v);
    const q = Number(toLatinDigits(v)) || 0;
    if (isIn) setTotalCost(String(Number((q * (Number(toLatinDigits(cost)) || 0)).toFixed(2))));
    else if (!rOut?.isPartial) setTotalPrice(String(Number((q * (Number(toLatinDigits(unitPrice)) || 0)).toFixed(2))));
  };
  const onLineQtyChange = (id: number, v: string) => {
    const next = { ...lineQtys, [id]: v };
    setLineQtys(next);
    const sumQty = Object.values(next).reduce((s, qv) => s + (Number(toLatinDigits(qv)) || 0), 0);
    setQty(String(sumQty));
    setTotalCost(String(Number((sumQty * (Number(toLatinDigits(cost)) || 0)).toFixed(2))));
  };
  const onCostChange = (v: string) => {
    setCost(v);
    const qSum = grp ? Object.values(lineQtys).reduce((s, qv) => s + (Number(toLatinDigits(qv)) || 0), 0) : Number(toLatinDigits(qty)) || 0;
    setTotalCost(String(Number((qSum * (Number(toLatinDigits(v)) || 0)).toFixed(2))));
  };
  const onUnitChange = (v: string) => {
    setUnitPrice(v);
    const u = Number(toLatinDigits(v)) || 0;
    setTotalPrice(String(rOut?.isPartial ? u : Number(((Number(toLatinDigits(qty)) || 0) * u).toFixed(2))));
  };

  const numOrNull = (v: string) => {
    const clean = toLatinDigits(v).trim();
    if (!clean) return null;
    const n = Number(clean);
    return Number.isFinite(n) ? n : null;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date.trim() || !code.trim() || !invNo.trim() || (isIn && !batch.trim())) {
      onError(isIn ? 'يرجى استكمال التاريخ وكود الحركة ورقم الفاتورة والتشغيلة' : 'يرجى استكمال التاريخ وكود الحركة ورقم الفاتورة / الأمر');
      return;
    }
    if (isIn) {
      const cVal = Number(toLatinDigits(cost)) || 0;
      const tVal = Number(toLatinDigits(totalCost)) || 0;
      const sVal = Number(toLatinDigits(sell)) || 0;
      const p1Val = numOrNull(price1d) ?? 0;
      if (cVal <= 0 || tVal <= 0 || (sVal <= 0 && p1Val <= 0)) {
        onError('يجب أن تكون التكلفة والإجمالي وسعر البيع أو 1D أكبر من صفر ر.س');
        return;
      }
      if (grp && grp.some((x) => (Number(toLatinDigits(lineQtys[x.id] ?? String(x.qty))) || 0) <= 0)) {
        onError('يجب أن تكون كمية كل لون أكبر من صفر');
        return;
      }
    } else if ((Number(toLatinDigits(unitPrice)) || 0) <= 0 || (Number(toLatinDigits(totalPrice)) || 0) <= 0) {
      onError('يجب أن يكون سعر الوحدة والإجمالي أكبر من صفر ر.س');
      return;
    }
    setBusy(true);
    try {
      if (grp) {
        await window.sdnApi.movements.updateStockInGroup({
          movementDate: date,
          invoiceNumber: invNo.trim(),
          batchNumber: batch.trim(),
          boardId: Number(boardId),
          supplierId: partyId ? Number(partyId) : null,
          cost: Number(toLatinDigits(cost)),
          sellingPrice: Number(toLatinDigits(sell)),
          pricePerMeter1d: numOrNull(price1d),
          pricePerSqm2d: numOrNull(price2d),
          notes: notes || null,
          lines: grp.map((x) => ({ id: x.id, qty: Math.max(1, Number(toLatinDigits(lineQtys[x.id] ?? String(x.qty))) || 1) })),
        });
      } else if (isIn) {
        await window.sdnApi.movements.updateStockIn({
          id: rIn!.id,
          movementCode: code.trim(),
          movementDate: date,
          boardId: Number(boardId),
          supplierId: partyId ? Number(partyId) : null,
          invoiceNumber: invNo || null,
          qty: Number(toLatinDigits(qty)),
          cost: Number(toLatinDigits(cost)),
          sellingPrice: Number(toLatinDigits(sell)),
          pricePerMeter1d: numOrNull(price1d),
          pricePerSqm2d: numOrNull(price2d),
          totalCost: Number(toLatinDigits(totalCost)),
          batchNumber: batch || null,
          notes: notes || null,
        });
      } else {
        await window.sdnApi.movements.updateStockOut({
          id: rOut!.id,
          movementCode: code.trim(),
          movementDate: date,
          boardId: Number(boardId),
          clientId: partyId ? Number(partyId) : null,
          invoiceOrWoNumber: invNo || null,
          outType,
          cutMode: rOut!.isPartial ? cutMode : 'whole',
          cutLengthCm: rOut!.isPartial ? numOrNull(cutL) : undefined,
          cutWidthCm: rOut!.isPartial ? numOrNull(cutW) : undefined,
          qty: rOut!.isPartial ? undefined : Number(toLatinDigits(qty)),
          unitPrice: Number(toLatinDigits(unitPrice)),
          totalPrice: Number(toLatinDigits(totalPrice)),
          notes: notes || null,
        });
      }
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'فشل تعديل العملية');
    } finally {
      setBusy(false);
    }
  };

  return {
    isIn, grp, rOut, code, setCode, date, setDate, boardId, setBoardId,
    partyId, setPartyId, invNo, setInvNo, qty, onQtyChange, lineQtys, onLineQtyChange, cost, onCostChange,
    sell, setSell, price1d, setPrice1d, price2d, setPrice2d, totalCost, setTotalCost,
    batch, setBatch, outType, setOutType, cutMode, setCutMode, cutL, setCutL, cutW, setCutW,
    unitPrice, onUnitChange, totalPrice, setTotalPrice, notes, setNotes, busy, submit,
  };
}
