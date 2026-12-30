import { useCallback, useEffect, useRef, useState } from 'react';
import type { BoardWithStock, MaterialType, PatternType } from '../../shared/types/inventory';
import type { StockInRecord, StockInVariantEntry } from '../../shared/types/movements';
import type { StockInReceiptSummary } from '../pages/StockInPage/StockInSuccessBanner/StockInSuccessBanner';
import { suggestNextBatch, suggestNextInvoice, suggestNextSku } from '../utils/suggestNextCodes';
import { toLatinDigits } from '../utils/toLatinDigits';

export interface StockInVariantDraft {
  key: string; existingVariantId: number | null; variantName: string; baseHex: string;
  secondaryHex?: string; swatchUrl?: string | null; amount: string;
}

const mkDraft = (name = '', hex = '#c53030', amt = '2', id: number | null = null): StockInVariantDraft => ({
  key: `${Date.now()}-${Math.random()}`, existingVariantId: id, variantName: name, baseHex: hex, amount: amt,
});

export function useStockInForm(reloadKey: number, onSuccess: () => void) {
  const [records, setRecords] = useState<StockInRecord[]>([]);
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [inputUnit, setInputUnit] = useState<'boards' | 'meters'>('meters');
  const [boardId, setBoardId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [movementDate, setMovementDate] = useState(new Date().toISOString().slice(0, 10));
  const [invoiceNumber, setInvoiceNumber] = useState(() => suggestNextInvoice([]));
  const [batchNumber, setBatchNumber] = useState(() => suggestNextBatch([]));
  const [cost, setCost] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [price1d, setPrice1d] = useState('');
  const [price2d, setPrice2d] = useState('');
  const [notes, setNotes] = useState('');
  const [skuCode, setSkuCode] = useState('');
  const [boardName, setBoardName] = useState('');
  const [materialType, setMaterialTypeState] = useState<MaterialType>('wood');
  const [categoryId, setCategoryId] = useState('');
  const [lengthCm, setLengthCm] = useState('360');
  const [widthCm, setWidthCm] = useState('76');
  const [thicknessCm, setThicknessCm] = useState('1.8');
  const [reorderLevel, setReorderLevel] = useState('5');
  const [patternType, setPatternType] = useState<PatternType>('linear_grain');
  const [variantRows, setVariantRows] = useState<StockInVariantDraft[]>([mkDraft('أحمر', '#c53030', '2'), mkDraft('أزرق', '#2b6cb0', '2')]);
  const [submitting, setSubmitting] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<StockInReceiptSummary | null>(null);
  const lockRef = useRef(false);

  const loadRecords = useCallback(async () => { setRecords(await window.sdnApi.movements.listStockIn()); }, []);
  useEffect(() => { void loadRecords(); }, [loadRecords, reloadKey]);

  const n = (v: string) => Number(toLatinDigits(v)) || 0;
  const optN = (v: string) => (v.trim() ? Number(toLatinDigits(v)) : null);

  const setMaterialType = (next: MaterialType) => {
    setMaterialTypeState(next);
    if (/^(MR|WD|OT)-\d+$/i.test(skuCode)) {
      setSkuCode(skuCode.replace(/^(MR|WD|OT)/i, next === 'wood' ? 'WD' : next === 'marble' ? 'MR' : 'OT'));
    }
  };
  const switchMode = (next: 'existing' | 'new', allBoards: BoardWithStock[]) => {
    setMode(next);
    if (next === 'new' && !skuCode.trim()) setSkuCode(suggestNextSku(allBoards, materialType));
  };
  const addVariantRow = (name = '', hex = '#2b6cb0', existingId: number | null = null) => setVariantRows((p) => [...p, mkDraft(name, hex, '2', existingId)]);
  const updateVariantRow = (key: string, patch: Partial<StockInVariantDraft>) => setVariantRows((p) => p.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const removeVariantRow = (key: string) => setVariantRows((p) => (p.length > 1 ? p.filter((r) => r.key !== key) : p));

  const submit = async (allBoards: BoardWithStock[]) => {
    if (lockRef.current) return;
    if (!movementDate.trim()) throw new Error('يرجى تحديد تاريخ التوريد');
    if (!supplierId) throw new Error('يرجى اختيار المورد أو إضافته أولاً');
    if (mode === 'existing' && !boardId) throw new Error('يرجى اختيار الصنف أولاً');
    if (mode === 'new' && (!boardName.trim() || !skuCode.trim() || n(lengthCm) <= 0 || n(widthCm) <= 0)) {
      throw new Error('يرجى إدخال اسم الصنف والكود والطول والعرض بشكل صحيح');
    }
    if (!invoiceNumber.trim() || !batchNumber.trim()) throw new Error('يرجى إدخال رقم الفاتورة ورقم التشغيلة');
    const valid = variantRows.filter((r) => n(r.amount) > 0);
    if (valid.length === 0) throw new Error('يرجى إدخال كمية أو أمتار موجبة لمتغير واحد على الأقل');
    if (valid.some((r) => !r.variantName.trim())) throw new Error('يرجى إدخال اسم كل لون مدخل');
    const costVal = Math.max(0, n(cost));
    const selBoard = allBoards.find((b) => String(b.id) === boardId);
    const boardM = (selBoard ? selBoard.lengthCm : n(lengthCm) || 300) / 100;
    const p1d = optN(price1d);
    const sellVal = n(sellingPrice) > 0 ? n(sellingPrice) : (p1d && p1d > 0 ? Number((p1d * boardM).toFixed(2)) : 0);
    if (n(cost) < 0 || sellVal < 0) throw new Error('التكلفة وسعر البيع لا يمكن أن يكونا قيمتين سالبتين');
    lockRef.current = true;
    setSubmitting(true);
    try {
      const variants: StockInVariantEntry[] = valid.map((r) => ({
        variantId: r.existingVariantId,
        variantName: r.variantName.trim(),
        newColor: r.existingVariantId && !r.swatchUrl
          ? undefined
          : {
              primaryName: r.variantName.trim(),
              baseHex: r.baseHex,
              secondaryHex: r.secondaryHex ?? null,
              patternType: r.swatchUrl ? 'custom_image' : patternType,
              swatchImageSourcePath: r.swatchUrl ?? null,
            },
        qty: inputUnit === 'boards' ? n(r.amount) : undefined,
        metersQty: inputUnit === 'meters' ? n(r.amount) : undefined,
      }));
      const firstAmt = n(valid[0]?.amount ?? '0');
      const created = await window.sdnApi.movements.recordStockIn({
        movementDate, invoiceNumber, batchNumber, supplierId: Number(supplierId),
        boardId: mode === 'existing' ? Number(boardId) : undefined, variants,
        newBoard: mode === 'new' ? {
          skuCode, name: boardName, materialType, categoryId: categoryId ? Number(categoryId) : null,
          colorId: null, primarySupplierId: Number(supplierId),
          lengthCm: n(lengthCm), widthCm: n(widthCm), thicknessCm: n(thicknessCm),
          defaultCost: costVal, defaultSellingPrice: sellVal,
          pricePerMeter1d: p1d, pricePerSqm2d: optN(price2d), reorderLevel: n(reorderLevel) || 5,
        } : undefined,
        qty: inputUnit === 'boards' ? firstAmt : 1, metersQty: inputUnit === 'meters' ? firstAmt : undefined,
        cost: costVal, sellingPrice: sellVal, pricePerMeter1d: p1d, pricePerSqm2d: optN(price2d), notes,
      });
      const totalM = valid.reduce((s, r) => s + (inputUnit === 'meters' ? n(r.amount) : n(r.amount) * boardM), 0);
      setLastReceipt({
        boardName: created.boardName, skuCode: created.boardSku, totalMeters: Number(totalM.toFixed(2)),
        variantLabels: valid.map((r) => `${r.variantName || 'أساسي'}: ${inputUnit === 'meters' ? n(r.amount) : Number((n(r.amount) * boardM).toFixed(2))} م`),
        totalCost: Number(((boardM > 0 ? totalM / boardM : 0) * n(cost)).toFixed(2)),
      });
      setMode('existing'); setBoardId(''); setSupplierId(''); setNotes('');
      setInvoiceNumber(suggestNextInvoice(records)); setBatchNumber(suggestNextBatch(records));
      setCost(''); setSellingPrice(''); setPrice1d(''); setPrice2d(''); setBoardName(''); setSkuCode(''); setCategoryId('');
      setLengthCm('360'); setWidthCm('76');
      setVariantRows([mkDraft('', '#c53030', '')]);
      await loadRecords();
      onSuccess();
    } finally { lockRef.current = false; setSubmitting(false); }
  };

  const selectExistingBoard = (b: BoardWithStock) => {
    setMode('existing'); setBoardId(String(b.id)); setLengthCm(String(b.lengthCm)); setWidthCm(String(b.widthCm));
    if (b.defaultCost > 0) setCost(String(b.defaultCost));
    if (b.defaultSellingPrice > 0) setSellingPrice(String(b.defaultSellingPrice));
    setPrice1d(b.pricePerMeter1d ? String(b.pricePerMeter1d) : ''); setPrice2d(b.pricePerSqm2d ? String(b.pricePerSqm2d) : '');
    if (b.primarySupplierId) setSupplierId(String(b.primarySupplierId));
    const v0 = (b.variants ?? [])[0];
    setVariantRows([mkDraft(v0?.variantName ?? b.color?.primaryName ?? b.name, v0?.color?.baseHex ?? b.color?.baseHex ?? '#868c91', '2', v0?.id ?? null)]);
  };

  const startNewBoard = (typed: string, allBoards: BoardWithStock[]) => {
    const inferred: MaterialType = /خشب|بلوط|جوز|oak|wood/i.test(typed) ? 'wood' : 'marble';
    setMode('new'); setBoardId(''); setBoardName(typed); setMaterialTypeState(inferred);
    setLengthCm('360'); setWidthCm('76');
    setSkuCode(suggestNextSku(allBoards, inferred));
    setVariantRows([mkDraft('أحمر', '#c53030', '2'), mkDraft('أزرق', '#2b6cb0', '2')]);
  };

  return {
    records, mode, switchMode, inputUnit, setInputUnit, boardId, setBoardId, supplierId, setSupplierId,
    movementDate, setMovementDate, invoiceNumber, setInvoiceNumber, batchNumber, setBatchNumber,
    cost, setCost, sellingPrice, setSellingPrice, price1d, setPrice1d, price2d, setPrice2d, notes, setNotes,
    skuCode, setSkuCode, boardName, setBoardName, materialType, setMaterialType, categoryId, setCategoryId,
    lengthCm, setLengthCm, widthCm, setWidthCm, thicknessCm, setThicknessCm, reorderLevel, setReorderLevel,
    patternType, setPatternType, variantRows, addVariantRow, updateVariantRow, removeVariantRow,
    submitting, submit, selectExistingBoard, startNewBoard, lastReceipt, clearReceipt: () => setLastReceipt(null),
  };
}
