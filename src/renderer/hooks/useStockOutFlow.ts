import { useCallback, useEffect, useRef, useState } from 'react';
import type { BoardWithStock } from '../../shared/types/inventory';
import type { OutType, StockOutRecord } from '../../shared/types/movements';
import { suggestRandomOutInvoice } from '../utils/suggestNextCodes';
import { toLatinDigits } from '../utils/toLatinDigits';

export function useStockOutFlow(reloadKey: number, onSuccess: () => void) {
  const [records, setRecords] = useState<StockOutRecord[]>([]);
  const [movementDate, setMovementDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [boardId, setBoardId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [unitMode, setUnitModeState] = useState<'meters' | 'whole'>('meters');
  const [clientId, setClientId] = useState('');
  const [outType, setOutTypeState] = useState<OutType>('sale');
  const [qty, setQty] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [invoiceNo, setInvoiceNo] = useState(() => suggestRandomOutInvoice('sale'));
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const lockRef = useRef(false);

  const loadRecords = useCallback(async () => {
    setRecords(await window.sdnApi.movements.listStockOut());
  }, []);
  useEffect(() => { void loadRecords(); }, [loadRecords, reloadKey]);

  const setOutType = useCallback((next: OutType) => {
    setOutTypeState(next);
    setInvoiceNo((cur) => {
      if (!cur.trim() || /^(INV|WO)-\d+$/i.test(cur.trim())) {
        return suggestRandomOutInvoice(next, records.map((r) => r.invoiceOrWoNumber));
      }
      return cur;
    });
  }, [records]);

  const selectBoard = useCallback((id: string, boards: BoardWithStock[]) => {
    setBoardId(id);
    const b = boards.find((x) => String(x.id) === id);
    const vars = b?.variants ?? [];
    const firstVar = vars.find((v) => v.totalMeters > 0) ?? vars[0];
    setVariantId(firstVar ? String(firstVar.id) : '');
    setQty((q) => q || '1');
    if (b) {
      const m = b.lengthCm > 0 ? b.lengthCm / 100 : 1;
      const rate = unitMode === 'meters' ? (b.pricePerMeter1d ?? (b.defaultSellingPrice > 0 ? Number((b.defaultSellingPrice / m).toFixed(2)) : 0)) : b.defaultSellingPrice;
      setUnitPrice(rate > 0 ? String(rate) : '');
    } else setUnitPrice('');
  }, [unitMode]);

  const setUnitMode = useCallback((next: 'meters' | 'whole', boards: BoardWithStock[]) => {
    setUnitModeState(next);
    const b = boards.find((x) => String(x.id) === boardId);
    if (b) {
      const m = b.lengthCm > 0 ? b.lengthCm / 100 : 1;
      const rate = next === 'meters' ? (b.pricePerMeter1d ?? (b.defaultSellingPrice > 0 ? Number((b.defaultSellingPrice / m).toFixed(2)) : 0)) : b.defaultSellingPrice;
      if (rate > 0) setUnitPrice(String(rate));
    }
  }, [boardId]);

  const suggestNextInvoice = useCallback(() => {
    setInvoiceNo(suggestRandomOutInvoice(outType, records.map((r) => r.invoiceOrWoNumber)));
  }, [outType, records]);

  const submitWhole = async (boards: BoardWithStock[]) => {
    if (lockRef.current) return;
    if (!boardId) throw new Error('يرجى اختيار الصنف أولاً');
    if (!clientId) throw new Error(outType === 'workshop' ? 'يرجى اختيار الورشة أو إضافتها أولاً' : 'يرجى اختيار العميل / المشروع أو إضافته أولاً');
    const b = boards.find((x) => String(x.id) === boardId);
    if (b && (b.variants ?? []).length > 0 && !variantId) throw new Error('يرجى اختيار اللون المطلوب الصرف منه');
    const val = Number(toLatinDigits(qty)) || 0;
    if (val <= 0) throw new Error('يرجى إدخال الكمية أو الطول المطلوب أكبر من صفر');
    if (!movementDate.trim()) throw new Error('يرجى تحديد تاريخ الحركة');
    if (!invoiceNo.trim()) {
      throw new Error(outType === 'workshop' ? 'يرجى إدخال رقم أمر العمل قبل الحفظ' : 'يرجى إدخال رقم الفاتورة قبل الحفظ');
    }
    const singleM = b && b.lengthCm > 0 ? b.lengthCm / 100 : 1;
    const defRate = b ? (unitMode === 'meters' ? (b.pricePerMeter1d ?? (b.defaultSellingPrice > 0 ? Number((b.defaultSellingPrice / singleM).toFixed(2)) : 0)) : b.defaultSellingPrice) : 0;
    const customPrice = unitPrice.trim() ? Number(toLatinDigits(unitPrice)) : undefined;
    const effectiveRate = customPrice !== undefined ? customPrice : defRate;
    if (!Number.isFinite(effectiveRate) || effectiveRate <= 0) {
      throw new Error('يرجى إدخال سعر بيع صحيح أكبر من صفر ر.س');
    }
    lockRef.current = true;
    setSubmitting(true);
    try {
      await window.sdnApi.movements.recordStockOut({
        movementDate,
        invoiceOrWoNumber: invoiceNo.trim(),
        boardId: Number(boardId),
        variantId: variantId ? Number(variantId) : null,
        clientId: clientId ? Number(clientId) : null,
        outType,
        cutMode: unitMode === 'meters' ? 'meters' : 'whole',
        wholeQtyToSell: unitMode === 'whole' ? Math.max(1, Math.round(val)) : 0,
        metersToDeduct: unitMode === 'meters' ? val : undefined,
        wholeUnitPrice: customPrice,
        notes,
      });
      setBoardId(''); setVariantId(''); setClientId('');
      setQty(''); setUnitPrice(''); setNotes('');
      setInvoiceNo(suggestRandomOutInvoice(outType, [invoiceNo, ...records.map((r) => r.invoiceOrWoNumber)]));
      await loadRecords();
      onSuccess();
    } finally { lockRef.current = false; setSubmitting(false); }
  };

  return {
    records, movementDate, setMovementDate, boardId, selectBoard, variantId, setVariantId,
    unitMode, setUnitMode, clientId, setClientId, outType, setOutType, qty, setQty,
    unitPrice, setUnitPrice, invoiceNo, setInvoiceNo, notes, setNotes, submitting,
    suggestNextInvoice, submitWhole,
  };
}
