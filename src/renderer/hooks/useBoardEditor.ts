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
  const [targetTotalMeters, setTargetTotalMeters] = useState('');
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

  useEffect(() => {
    if (!open) return;
    if (board) {
      const m = Math.max(0.1, board.lengthCm / 100);
      const existing = board.variants ?? [];
      const sumVarM = Number((existing.reduce((s, v) => s + v.totalMeters, 0) || board.totalAvailableMeters1d || 0).toFixed(2));
      setSkuCode(board.skuCode); setName(board.name); setMaterialType(board.materialType);
      setCategoryId(board.categoryId ? String(board.categoryId) : '');
      setColorId(board.colorId ? String(board.colorId) : '');
      setSupplierId(board.primarySupplierId ? String(board.primarySupplierId) : '');
      setLengthCm(String(board.lengthCm));
      setTargetTotalMeters(sumVarM > 0 ? String(sumVarM) : '0');
      setWidthCm(String(board.widthCm)); setThicknessCm(String(board.thicknessCm));
      setCost(board.defaultCost > 0 ? String(board.defaultCost) : '');
      setCostPerM(board.defaultCost > 0 ? String(Number((board.defaultCost / m).toFixed(2))) : '');
      setSellingPrice(board.defaultSellingPrice > 0 ? String(board.defaultSellingPrice) : '');
      setPrice1d(board.pricePerMeter1d != null ? String(board.pricePerMeter1d) : '');
      setPrice2d(board.pricePerSqm2d != null ? String(board.pricePerSqm2d) : '');
      setReorderLevel(String(board.reorderLevel));
      setVariantRows(existing.length > 0 ? existing.map((v) => mkVarDraft(v.variantName, v.color?.baseHex ?? '#d8dad3', String(v.totalMeters), String(v.reorderMeters ?? board.reorderLevel ?? 5), v.id, v.colorId)) : [mkVarDraft('', '#d8dad3', '0', String(board.reorderLevel ?? 5))]);
    } else {
      setSkuCode(suggestNextSku(boards, 'marble'));
      setName(''); setMaterialType('marble'); setCategoryId(''); setColorId(''); setSupplierId('');
      setLengthCm('360'); setTargetTotalMeters(''); setWidthCm('76'); setThicknessCm('1.2');
      setCost(''); setCostPerM(''); setSellingPrice(''); setPrice1d(''); setPrice2d(''); setReorderLevel('5');
      setVariantRows([mkVarDraft('', '#d8dad3', '0', '5')]);
    }
  }, [open, board]);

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

  const lenVal = Number(toLatinDigits(lengthCm)) || 360;
  const boardM = Math.max(0.1, lenVal / 100);
  const targetTotalNum = Math.max(0, Number(toLatinDigits(targetTotalMeters)) || 0);
  const allocatedNamed = Number(variantRows.filter((r) => r.variantName.trim()).reduce((s, r) => s + Math.max(0, Number(toLatinDigits(r.totalMeters)) || 0), 0).toFixed(2));
  const unnamedPositive = variantRows.some((r) => !r.variantName.trim() && (Number(toLatinDigits(r.totalMeters)) || 0) > 0);
  const remainingMeters = Number((targetTotalNum - allocatedNamed).toFixed(2));
  const allocationComplete = targetTotalNum <= 0 ? !unnamedPositive : (!unnamedPositive && Math.abs(remainingMeters) <= 0.01);

  const meterCostNum = Math.max(0, Number(toLatinDigits(costPerM)) || 0);
  const boardCostNum = Math.max(0, Number(toLatinDigits(cost)) || 0);
  const totalMetersCost = Number((meterCostNum * targetTotalNum).toFixed(2));
  const boardSellNum = Math.max(0, Number(toLatinDigits(sellingPrice)) || 0);
  const effBoardCost = boardCostNum > 0 ? boardCostNum : (meterCostNum > 0 ? Number((meterCostNum * boardM).toFixed(2)) : 0);
  const marginPct = boardSellNum > 0 ? Math.round(((boardSellNum - effBoardCost) / boardSellNum) * 1000) / 10 : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawLen = toLatinDigits(lengthCm).trim();
    const rawWid = toLatinDigits(widthCm).trim();
    const finalLen = rawLen ? Number(rawLen) : 360;
    const finalWid = rawWid ? Number(rawWid) : 76;
    if (!name.trim() || !skuCode.trim()) { onError('الاسم والكود مطلوبان'); return; }
    if ((rawLen && (!Number.isFinite(finalLen) || finalLen <= 0)) || (rawWid && (!Number.isFinite(finalWid) || finalWid <= 0))) {
      onError('الطول والعرض يجب أن يكونا أكبر من صفر عند إدخالهما'); return;
    }
    const p1dVal = numOrNull(price1d);
    if (unnamedPositive) { onError('يرجى كتابة أو اختيار اسم اللون لكل كمية مدخلة'); return; }
    if (targetTotalNum > 0 && Math.abs(remainingMeters) > 0.01) {
      onError(`تم إدخال ${targetTotalNum} متر برصيد هذا الصنف — برجاء تقسيم كامل الأمتار على الألوان (المتبقّي: ${remainingMeters} م)`);
      return;
    }
    const fatherLimit = reorderLevel.trim() === '' ? 5 : Math.max(0, Number(toLatinDigits(reorderLevel)) || 0);
    const variants: BoardVariantInput[] = variantRows
      .filter((r) => r.variantName.trim().length > 0)
      .map((r) => ({ id: r.id, variantName: r.variantName.trim(), colorId: r.colorId ?? null, baseHex: r.baseHex, totalMeters: Math.max(0, Number(toLatinDigits(r.totalMeters)) || 0), reorderMeters: r.reorderMeters.trim() === '' ? fatherLimit : Math.max(0, Number(toLatinDigits(r.reorderMeters)) || 0) }));
    setBusy(true);
    const payload = {
      skuCode: skuCode.trim(), name: name.trim(), materialType,
      categoryId: categoryId ? Number(categoryId) : null, colorId: colorId ? Number(colorId) : null,
      primarySupplierId: supplierId ? Number(supplierId) : null,
      lengthCm: finalLen > 0 ? finalLen : 360, widthCm: finalWid > 0 ? finalWid : 76, thicknessCm: Number(toLatinDigits(thicknessCm)) || 1.2,
      defaultCost: Number(effBoardCost.toFixed(2)), defaultSellingPrice: Number(boardSellNum.toFixed(2)),
      pricePerMeter1d: p1dVal, pricePerSqm2d: numOrNull(price2d), reorderLevel: fatherLimit, variants,
    };
    try {
      if (board) { await window.sdnApi.inventory.updateBoard(board.id, payload); onSaved('تم تحديث بيانات الصنف والألوان بنجاح'); }
      else { await window.sdnApi.inventory.createBoard({ ...payload, openingBalance: 0 }); onSaved('تمت إضافة الصنف والأرصدة المبدئية للدليل'); }
      onClose();
    } catch (err) { onError(err instanceof Error ? err.message : 'تعذر حفظ الصنف'); } finally { setBusy(false); }
  };

  return {
    skuCode, setSkuCode, name, setName, materialType, setMaterialType, categoryId, setCategoryId,
    colorId, setColorId, supplierId, setSupplierId, lengthCm, setLengthCm, targetTotalMeters, setTargetTotalMeters, targetTotalNum,
    allocatedNamed, remainingMeters, allocationComplete, widthCm, setWidthCm, thicknessCm, setThicknessCm,
    cost, setCost, costPerM, setCostPerM, totalMetersCost, sellingPrice, setSellingPrice,
    price1d, setPrice1d, price2d, setPrice2d, reorderLevel, setReorderLevel: updateFatherReorderLevel,
    variantRows, addVariantRow, updateVariantRow, removeVariantRow, marginPct, busy, submit,
  };
}
