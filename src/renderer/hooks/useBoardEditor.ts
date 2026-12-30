import { useEffect, useState } from 'react';
import type { BoardVariantInput, BoardWithStock, MaterialType } from '../../shared/types/inventory';
import type { BoardVariantDraft } from '../pages/CatalogPage/EditBoardModal/BoardVariantsEditor';
import { suggestNextSku } from '../utils/suggestNextCodes';
import { toLatinDigits } from '../utils/toLatinDigits';

function numOrNull(v: string): number | null {
  const clean = toLatinDigits(v).trim();
  if (!clean) return null;
  const n = Number(clean);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

const mkVarDraft = (name = '', hex = '#d8dad3', meters = '0', reorder = '5', id?: number, colorId?: number | null): BoardVariantDraft => ({
  key: `${Date.now()}-${Math.random()}`, id, variantName: name, colorId: colorId ?? null, baseHex: hex, totalMeters: meters, reorderMeters: reorder,
});

export function useBoardEditor(
  open: boolean, board: BoardWithStock | null, boards: BoardWithStock[],
  onSaved: (msg: string) => void, onError: (msg: string) => void, onClose: () => void,
) {
  const [skuCode, setSkuCode] = useState('');
  const [name, setName] = useState('');
  const [materialType, setMaterialType] = useState<MaterialType>('marble');
  const [categoryId, setCategoryId] = useState('');
  const [colorId, setColorId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [lengthCm, setLengthCm] = useState('360');
  const [widthCm, setWidthCm] = useState('76');
  const [thicknessCm, setThicknessCm] = useState('1.2');
  const [cost, setCost] = useState('');
  const [costPerM, setCostPerM] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [price1d, setPrice1d] = useState('');
  const [price2d, setPrice2d] = useState('');
  const [reorderLevel, setReorderLevel] = useState('5');
  const [variantRows, setVariantRows] = useState<BoardVariantDraft[]>([mkVarDraft()]);
  const [busy, setBusy] = useState(false);

  const boardM = Math.max(0.1, (Number(toLatinDigits(lengthCm)) || 360) / 100);

  useEffect(() => {
    if (!open) return;
    if (board) {
      const m = Math.max(0.1, board.lengthCm / 100);
      setSkuCode(board.skuCode); setName(board.name); setMaterialType(board.materialType);
      setCategoryId(board.categoryId ? String(board.categoryId) : '');
      setColorId(board.colorId ? String(board.colorId) : '');
      setSupplierId(board.primarySupplierId ? String(board.primarySupplierId) : '');
      setLengthCm(String(board.lengthCm)); setWidthCm(String(board.widthCm)); setThicknessCm(String(board.thicknessCm));
      setCost(String(board.defaultCost));
      setCostPerM(board.defaultCost > 0 ? String(Number((board.defaultCost / m).toFixed(2))) : '');
      setSellingPrice(String(board.defaultSellingPrice));
      const p1 = board.pricePerMeter1d ?? (board.defaultSellingPrice > 0 ? Number((board.defaultSellingPrice / m).toFixed(2)) : null);
      setPrice1d(p1 != null ? String(p1) : '');
      setPrice2d(board.pricePerSqm2d != null ? String(board.pricePerSqm2d) : '');
      setReorderLevel(String(board.reorderLevel));
      const existing = board.variants ?? [];
      setVariantRows(existing.length > 0 ? existing.map((v) => mkVarDraft(v.variantName, v.color?.baseHex ?? '#d8dad3', String(v.totalMeters), String(v.reorderMeters ?? board.reorderLevel ?? 5), v.id, v.colorId)) : [mkVarDraft('', '#d8dad3', '0', String(board.reorderLevel ?? 5))]);
    } else {
      setSkuCode(suggestNextSku(boards, 'marble'));
      setName(''); setMaterialType('marble'); setCategoryId(''); setColorId(''); setSupplierId('');
      setLengthCm('360'); setWidthCm('76'); setThicknessCm('1.2');
      setCost(''); setCostPerM(''); setSellingPrice(''); setPrice1d(''); setPrice2d(''); setReorderLevel('5');
      setVariantRows([mkVarDraft('', '#d8dad3', '0', '5')]);
    }
  }, [open, board]);

  const setCostFromMeter = (val: string) => {
    setCostPerM(val);
    const n = Number(toLatinDigits(val));
    if (Number.isFinite(n) && n > 0) setCost(String(Number((n * boardM).toFixed(2))));
    else if (!val.trim()) setCost('');
  };
  const setCostFromBoard = (val: string) => {
    setCost(val);
    const n = Number(toLatinDigits(val));
    if (Number.isFinite(n) && n > 0) setCostPerM(String(Number((n / boardM).toFixed(2))));
    else if (!val.trim()) setCostPerM('');
  };
  const setSellFromMeter = (val: string) => {
    setPrice1d(val);
    const n = Number(toLatinDigits(val));
    if (Number.isFinite(n) && n > 0) setSellingPrice(String(Number((n * boardM).toFixed(2))));
    else if (!val.trim()) setSellingPrice('');
  };
  const setSellFromBoard = (val: string) => {
    setSellingPrice(val);
    const n = Number(toLatinDigits(val));
    if (Number.isFinite(n) && n > 0) setPrice1d(String(Number((n / boardM).toFixed(2))));
    else if (!val.trim()) setPrice1d('');
  };

  const updateFatherReorderLevel = (nextVal: string) => {
    const prevFather = toLatinDigits(reorderLevel).trim();
    setReorderLevel(nextVal);
    const cleanNext = toLatinDigits(nextVal).trim();
    setVariantRows((rows) => rows.map((r) => {
      const cur = toLatinDigits(r.reorderMeters).trim();
      return !cur || cur === prevFather ? { ...r, reorderMeters: cleanNext } : r;
    }));
  };

  const addVariantRow = () => setVariantRows((p) => [mkVarDraft('', '#d8dad3', '0', toLatinDigits(reorderLevel).trim() || '5'), ...p]);
  const updateVariantRow = (key: string, patch: Partial<BoardVariantDraft>) => setVariantRows((p) => p.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const removeVariantRow = (key: string) => setVariantRows((p) => p.filter((r) => r.key !== key));

  const costNum = Number(toLatinDigits(cost)) || (Number(toLatinDigits(costPerM)) || 0) * boardM;
  const sellNum = Number(toLatinDigits(sellingPrice)) || (Number(toLatinDigits(price1d)) || 0) * boardM;
  const marginPct = sellNum > 0 ? Math.round(((sellNum - costNum) / sellNum) * 1000) / 10 : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const lenVal = Number(toLatinDigits(lengthCm)) || 0;
    const widVal = Number(toLatinDigits(widthCm)) || 0;
    const p1dVal = numOrNull(price1d);
    const derivedSell = sellNum > 0 ? Number(sellNum.toFixed(2)) : (p1dVal && p1dVal > 0 && lenVal > 0 ? Number((p1dVal * (lenVal / 100)).toFixed(2)) : 0);
    const derivedCost = costNum > 0 ? Number(costNum.toFixed(2)) : 0;
    if (!name.trim() || !skuCode.trim()) { onError('الاسم والكود مطلوبان'); return; }
    if (lenVal <= 0 || widVal <= 0) { onError('يرجى إدخال الطول والعرض أكبر من صفر'); return; }
    if (derivedCost < 0 || derivedSell < 0) { onError('التكلفة وسعر البيع لا يمكن أن يكونا قيمتين سالبتين'); return; }
    const fatherLimit = reorderLevel.trim() === '' ? 5 : Math.max(0, Number(toLatinDigits(reorderLevel)) || 0);
    const variants: BoardVariantInput[] = variantRows
      .filter((r) => r.variantName.trim().length > 0)
      .map((r) => ({ id: r.id, variantName: r.variantName.trim(), colorId: r.colorId ?? null, baseHex: r.baseHex, totalMeters: Math.max(0, Number(toLatinDigits(r.totalMeters)) || 0), reorderMeters: r.reorderMeters.trim() === '' ? fatherLimit : Math.max(0, Number(toLatinDigits(r.reorderMeters)) || 0) }));
    setBusy(true);
    const payload = {
      skuCode: skuCode.trim(), name: name.trim(), materialType,
      categoryId: categoryId ? Number(categoryId) : null, colorId: colorId ? Number(colorId) : null,
      primarySupplierId: supplierId ? Number(supplierId) : null,
      lengthCm: lenVal, widthCm: widVal, thicknessCm: Number(toLatinDigits(thicknessCm)) || 1.2,
      defaultCost: derivedCost, defaultSellingPrice: derivedSell, pricePerMeter1d: p1dVal, pricePerSqm2d: numOrNull(price2d),
      reorderLevel: fatherLimit, variants,
    };
    try {
      if (board) { await window.sdnApi.inventory.updateBoard(board.id, payload); onSaved('تم تحديث بيانات الصنف والألوان بنجاح'); }
      else { await window.sdnApi.inventory.createBoard({ ...payload, openingBalance: 0 }); onSaved('تمت إضافة الصنف والأرصدة المبدئية للدليل'); }
      onClose();
    } catch (err) { onError(err instanceof Error ? err.message : 'تعذر حفظ الصنف'); } finally { setBusy(false); }
  };

  return {
    skuCode, setSkuCode, name, setName, materialType, setMaterialType, categoryId, setCategoryId,
    colorId, setColorId, supplierId, setSupplierId, lengthCm, setLengthCm, widthCm, setWidthCm,
    thicknessCm, setThicknessCm, cost, costPerM, setCostFromMeter, setCostFromBoard,
    sellingPrice, price1d, setSellFromMeter, setSellFromBoard, price2d, setPrice2d,
    reorderLevel, setReorderLevel: updateFatherReorderLevel, variantRows, addVariantRow, updateVariantRow,
    removeVariantRow, marginPct, busy, submit,
  };
}
