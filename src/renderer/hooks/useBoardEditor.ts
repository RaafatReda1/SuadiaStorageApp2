import { useEffect, useState } from 'react';
import type { BoardWithStock, MaterialType } from '../../shared/types/inventory';
import { suggestNextSku } from '../utils/suggestNextCodes';
import { toLatinDigits } from '../utils/toLatinDigits';

function numOrNull(v: string): number | null {
  const clean = toLatinDigits(v).trim();
  if (!clean) return null;
  const n = Number(clean);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function useBoardEditor(
  open: boolean,
  board: BoardWithStock | null,
  boards: BoardWithStock[],
  onSaved: (msg: string) => void,
  onError: (msg: string) => void,
  onClose: () => void,
) {
  const [skuCode, setSkuCode] = useState('');
  const [name, setName] = useState('');
  const [materialType, setMaterialType] = useState<MaterialType>('marble');
  const [categoryId, setCategoryId] = useState('');
  const [colorId, setColorId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [lengthCm, setLengthCm] = useState('366');
  const [widthCm, setWidthCm] = useState('76');
  const [thicknessCm, setThicknessCm] = useState('1.2');
  const [cost, setCost] = useState('0');
  const [sellingPrice, setSellingPrice] = useState('0');
  const [price1d, setPrice1d] = useState('');
  const [price2d, setPrice2d] = useState('');
  const [reorderLevel, setReorderLevel] = useState('5');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (board) {
      setSkuCode(board.skuCode);
      setName(board.name);
      setMaterialType(board.materialType);
      setCategoryId(board.categoryId ? String(board.categoryId) : '');
      setColorId(board.colorId ? String(board.colorId) : '');
      setSupplierId(board.primarySupplierId ? String(board.primarySupplierId) : '');
      setLengthCm(String(board.lengthCm));
      setWidthCm(String(board.widthCm));
      setThicknessCm(String(board.thicknessCm));
      setCost(String(board.defaultCost));
      setSellingPrice(String(board.defaultSellingPrice));
      setPrice1d(board.pricePerMeter1d != null ? String(board.pricePerMeter1d) : '');
      setPrice2d(board.pricePerSqm2d != null ? String(board.pricePerSqm2d) : '');
      setReorderLevel(String(board.reorderLevel));
    } else {
      setSkuCode(suggestNextSku(boards, 'marble'));
      setName(''); setMaterialType('marble'); setCategoryId(''); setColorId(''); setSupplierId('');
      setLengthCm('366'); setWidthCm('76'); setThicknessCm('1.2');
      setCost('0'); setSellingPrice('0'); setPrice1d(''); setPrice2d(''); setReorderLevel('5');
    }
  }, [open, board]);

  const costNum = Number(toLatinDigits(cost)) || 0;
  const sellNum = Number(toLatinDigits(sellingPrice)) || 0;
  const marginPct = sellNum > 0 ? Math.round(((sellNum - costNum) / sellNum) * 1000) / 10 : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !skuCode.trim()) { onError('الاسم والكود مطلوبان'); return; }
    setBusy(true);
    const payload = {
      skuCode: skuCode.trim(),
      name: name.trim(),
      materialType,
      categoryId: categoryId ? Number(categoryId) : null,
      colorId: colorId ? Number(colorId) : null,
      primarySupplierId: supplierId ? Number(supplierId) : null,
      lengthCm: Number(toLatinDigits(lengthCm)) || 0,
      widthCm: Number(toLatinDigits(widthCm)) || 0,
      thicknessCm: Number(toLatinDigits(thicknessCm)) || 1.2,
      defaultCost: costNum,
      defaultSellingPrice: sellNum,
      pricePerMeter1d: numOrNull(price1d),
      pricePerSqm2d: numOrNull(price2d),
      reorderLevel: Number(toLatinDigits(reorderLevel)) || 5,
    };
    try {
      if (board) {
        await window.sdnApi.inventory.updateBoard(board.id, payload);
        onSaved('تم تحديث بيانات الصنف بنجاح');
      } else {
        await window.sdnApi.inventory.createBoard({ ...payload, openingBalance: 0 });
        onSaved('تمت إضافة الصنف الجديد للدليل');
      }
      onClose();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر حفظ الصنف');
    } finally {
      setBusy(false);
    }
  };

  return {
    skuCode, setSkuCode, name, setName, materialType, setMaterialType,
    categoryId, setCategoryId, colorId, setColorId, supplierId, setSupplierId,
    lengthCm, setLengthCm, widthCm, setWidthCm, thicknessCm, setThicknessCm,
    cost, setCost, sellingPrice, setSellingPrice, price1d, setPrice1d,
    price2d, setPrice2d, reorderLevel, setReorderLevel, marginPct, busy, submit,
  };
}
