import { useCallback, useEffect, useState } from 'react';
import type { OutType, StockOutRecord } from '../../shared/types/movements';
import { toLatinDigits } from '../utils/toLatinDigits';

export function useStockOutFlow(reloadKey: number, onSuccess: () => void) {
  const [records, setRecords] = useState<StockOutRecord[]>([]);
  const [movementDate, setMovementDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [boardId, setBoardId] = useState('');
  const [clientId, setClientId] = useState('');
  const [outType, setOutType] = useState<OutType>('sale');
  const [qty, setQty] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadRecords = useCallback(async () => {
    const list = await window.sdnApi.movements.listStockOut();
    setRecords(list);
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords, reloadKey]);

  const suggestNextInvoice = useCallback(() => {
    const prefix = outType === 'workshop' ? 'WO' : 'INV';
    const re = new RegExp(`^${prefix}-(\\d+)$`, 'i');
    let maxNum = outType === 'workshop' ? 100 : 500;
    for (const r of records) {
      const m = r.invoiceOrWoNumber?.trim().match(re);
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    }
    setInvoiceNo(`${prefix}-${maxNum + 1}`);
  }, [outType, records]);

  const submitWhole = async () => {
    setSubmitting(true);
    try {
      await window.sdnApi.movements.recordStockOut({
        movementDate: movementDate || new Date().toISOString().slice(0, 10),
        invoiceOrWoNumber: invoiceNo,
        boardId: Number(boardId),
        clientId: clientId ? Number(clientId) : null,
        outType,
        cutMode: 'whole',
        wholeQtyToSell: Number(toLatinDigits(qty)) || 1,
        wholeUnitPrice: unitPrice.trim()
          ? Number(toLatinDigits(unitPrice))
          : undefined,
        notes,
      });
      setInvoiceNo('');
      setNotes('');
      await loadRecords();
      onSuccess();
    } finally {
      setSubmitting(false);
    }
  };

  return {
    records, movementDate, setMovementDate, boardId, setBoardId, clientId, setClientId,
    outType, setOutType, qty, setQty, unitPrice, setUnitPrice,
    invoiceNo, setInvoiceNo, notes, setNotes, submitting, suggestNextInvoice, submitWhole,
  };
}
