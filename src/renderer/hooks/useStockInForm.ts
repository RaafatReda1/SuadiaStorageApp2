import { useCallback, useEffect, useState } from 'react';
import type { BoardWithStock, MaterialType, PatternType } from '../../shared/types/inventory';
import type { StockInRecord } from '../../shared/types/movements';
import { suggestNextSku } from '../utils/suggestNextCodes';
import { toLatinDigits } from '../utils/toLatinDigits';

export function useStockInForm(reloadKey: number, onSuccess: () => void) {
  const [records, setRecords] = useState<StockInRecord[]>([]);
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [boardId, setBoardId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [movementDate, setMovementDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [qty, setQty] = useState('10');
  const [cost, setCost] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [price1d, setPrice1d] = useState('');
  const [price2d, setPrice2d] = useState('');
  const [notes, setNotes] = useState('');
  // New board fields
  const [skuCode, setSkuCode] = useState('');
  const [boardName, setBoardName] = useState('');
  const [materialType, setMaterialType] = useState<MaterialType>('marble');
  const [categoryId, setCategoryId] = useState('');
  const [lengthCm, setLengthCm] = useState('366');
  const [widthCm, setWidthCm] = useState('76');
  const [thicknessCm, setThicknessCm] = useState('1.2');
  const [reorderLevel, setReorderLevel] = useState('5');
  // Inline color
  const [colorName, setColorName] = useState('');
  const [baseHex, setBaseHex] = useState('#e8e5dd');
  const [secondaryHex, setSecondaryHex] = useState('#8f8a80');
  const [accentHex, setAccentHex] = useState('#c59d3c');
  const [patternType, setPatternType] = useState<PatternType>('bold_veins');
  const [submitting, setSubmitting] = useState(false);

  const loadRecords = useCallback(async () => {
    const list = await window.sdnApi.movements.listStockIn();
    setRecords(list);
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords, reloadKey]);

  const n = (v: string) => Number(toLatinDigits(v)) || 0;
  const optN = (v: string) => (v.trim() ? Number(toLatinDigits(v)) : null);

  const submit = async () => {
    setSubmitting(true);
    try {
      await window.sdnApi.movements.recordStockIn({
        movementDate,
        invoiceNumber,
        batchNumber,
        supplierId: supplierId ? Number(supplierId) : null,
        boardId: mode === 'existing' ? Number(boardId) : undefined,
        newBoard:
          mode === 'new'
            ? {
                skuCode,
                name: boardName,
                materialType,
                categoryId: categoryId ? Number(categoryId) : null,
                colorId: null,
                primarySupplierId: supplierId ? Number(supplierId) : null,
                lengthCm: n(lengthCm),
                widthCm: n(widthCm),
                thicknessCm: n(thicknessCm),
                defaultCost: n(cost),
                defaultSellingPrice: n(sellingPrice),
                pricePerMeter1d: optN(price1d),
                pricePerSqm2d: optN(price2d),
                reorderLevel: n(reorderLevel) || 5,
              }
            : undefined,
        newColor:
          mode === 'new'
            ? {
                primaryName: colorName || boardName,
                baseHex,
                secondaryHex,
                accentHex,
                patternType,
              }
            : undefined,
        qty: n(qty),
        cost: n(cost),
        sellingPrice: n(sellingPrice),
        pricePerMeter1d: optN(price1d),
        pricePerSqm2d: optN(price2d),
        notes,
      });
      setInvoiceNumber('');
      setBatchNumber('');
      setNotes('');
      if (mode === 'new') {
        setSkuCode('');
        setBoardName('');
        setColorName('');
      }
      await loadRecords();
      onSuccess();
    } finally {
      setSubmitting(false);
    }
  };

  const selectExistingBoard = (b: BoardWithStock) => {
    setMode('existing');
    setBoardId(String(b.id));
    if (b.defaultCost > 0) setCost(String(b.defaultCost));
    if (b.defaultSellingPrice > 0) setSellingPrice(String(b.defaultSellingPrice));
    setPrice1d(b.pricePerMeter1d ? String(b.pricePerMeter1d) : '');
    setPrice2d(b.pricePerSqm2d ? String(b.pricePerSqm2d) : '');
    if (b.primarySupplierId) setSupplierId(String(b.primarySupplierId));
  };

  const startNewBoard = (typed: string, allBoards: BoardWithStock[]) => {
    const inferred: MaterialType = /خشب|بلوط|جوز|oak|wood/i.test(typed)
      ? 'wood'
      : 'marble';
    setMode('new');
    setBoardId('');
    setBoardName(typed);
    setColorName(typed);
    setMaterialType(inferred);
    setSkuCode(suggestNextSku(allBoards, inferred));
  };

  return {
    records, mode, setMode, boardId, setBoardId, supplierId, setSupplierId,
    movementDate, setMovementDate, invoiceNumber, setInvoiceNumber,
    batchNumber, setBatchNumber, qty, setQty, cost, setCost,
    sellingPrice, setSellingPrice, price1d, setPrice1d, price2d, setPrice2d,
    notes, setNotes, skuCode, setSkuCode, boardName, setBoardName,
    materialType, setMaterialType, categoryId, setCategoryId,
    lengthCm, setLengthCm, widthCm, setWidthCm, thicknessCm, setThicknessCm,
    reorderLevel, setReorderLevel, colorName, setColorName, baseHex, setBaseHex,
    secondaryHex, setSecondaryHex, accentHex, setAccentHex,
    patternType, setPatternType, submitting, submit,
    selectExistingBoard, startNewBoard,
  };
}
