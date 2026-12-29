import { useState } from 'react';
import type { CutMode, OperationTarget, OutType } from '../../../../shared/types/movements';
import { suggestNextBatch, suggestNextInvoice, suggestRandomOutInvoice } from '../../../utils/suggestNextCodes';
import { toLatinDigits } from '../../../utils/toLatinDigits';

export function useOperationEditor(target: OperationTarget, onSaved: () => void, onError: (m: string) => void) {
  const isIn = target.kind === 'in';
  const rIn = isIn ? target.record : null;
  const rOut = !isIn ? target.record : null;

  const [code, setCode] = useState(target.record.movementCode);
  const [date, setDate] = useState(target.record.movementDate);
  const [boardId, setBoardId] = useState(String(target.record.boardId));
  const [partyId, setPartyId] = useState(String((isIn ? rIn!.supplierId : rOut!.clientId) ?? ''));
  const [invNo, setInvNo] = useState((isIn ? rIn!.invoiceNumber : rOut!.invoiceOrWoNumber) || (isIn ? suggestNextInvoice([]) : suggestRandomOutInvoice(rOut?.outType ?? 'sale')));
  const [qty, setQty] = useState(String(target.record.qty));
  const [cost, setCost] = useState(String(rIn?.cost ?? ''));
  const [sell, setSell] = useState(String(rIn?.sellingPrice ?? ''));
  const [price1d, setPrice1d] = useState(rIn?.pricePerMeter1d != null ? String(rIn.pricePerMeter1d) : '');
  const [price2d, setPrice2d] = useState(rIn?.pricePerSqm2d != null ? String(rIn.pricePerSqm2d) : '');
  const [totalCost, setTotalCost] = useState(String(rIn?.totalCost ?? ''));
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
  const onCostChange = (v: string) => {
    setCost(v);
    setTotalCost(String(Number(((Number(toLatinDigits(qty)) || 0) * (Number(toLatinDigits(v)) || 0)).toFixed(2))));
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
    if (!code.trim() || !invNo.trim() || (isIn && !batch.trim())) {
      onError(isIn ? 'يرجى استكمال كود الحركة ورقم الفاتورة والتشغيلة' : 'يرجى استكمال كود الحركة ورقم الفاتورة / الأمر');
      return;
    }
    setBusy(true);
    try {
      if (isIn) {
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
    isIn, rOut, code, setCode, date, setDate, boardId, setBoardId,
    partyId, setPartyId, invNo, setInvNo, qty, onQtyChange, cost, onCostChange,
    sell, setSell, price1d, setPrice1d, price2d, setPrice2d, totalCost, setTotalCost,
    batch, setBatch, outType, setOutType, cutMode, setCutMode, cutL, setCutL, cutW, setCutW,
    unitPrice, onUnitChange, totalPrice, setTotalPrice, notes, setNotes, busy, submit,
  };
}
