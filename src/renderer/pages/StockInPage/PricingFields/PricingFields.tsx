import { useState } from 'react';
import { Input } from '../../../components/common/Input/Input';
import { toLatinDigits } from '../../../utils/toLatinDigits';
import styles from './PricingFields.module.css';

interface PricingFieldsProps {
  boardLengthCm: number;
  cost: string; setCost: (v: string) => void;
  sellingPrice: string; setSellingPrice: (v: string) => void;
  price1d: string; setPrice1d: (v: string) => void;
  price2d: string; setPrice2d: (v: string) => void;
}

export function PricingFields(p: PricingFieldsProps) {
  const [show2d, setShow2d] = useState(Boolean(p.price2d));
  const boardM = Math.max(0.1, p.boardLengthCm / 100);
  const costVal = Number(toLatinDigits(p.cost)) || 0;
  const sellVal = Number(toLatinDigits(p.sellingPrice)) || 0;
  const costPerM = costVal > 0 ? String(Number((costVal / boardM).toFixed(2))) : '';
  const sellPerM = p.price1d.trim() ? p.price1d : (sellVal > 0 ? String(Number((sellVal / boardM).toFixed(2))) : '');

  const onCostPerM = (val: string) => {
    const n = Number(toLatinDigits(val));
    p.setCost(Number.isFinite(n) && n > 0 ? String(Number((n * boardM).toFixed(2))) : val.trim() ? p.cost : '');
  };
  const onSellPerM = (val: string) => {
    p.setPrice1d(val);
    const n = Number(toLatinDigits(val));
    p.setSellingPrice(Number.isFinite(n) && n > 0 ? String(Number((n * boardM).toFixed(2))) : val.trim() ? p.sellingPrice : '');
  };
  const onSellBoard = (val: string) => {
    p.setSellingPrice(val);
    const n = Number(toLatinDigits(val));
    p.setPrice1d(Number.isFinite(n) && n > 0 ? String(Number((n / boardM).toFixed(2))) : '');
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.grid}>
        <Input label="تكلفة المتر (اختياري)" type="number" step="0.01" min="0" value={costPerM} onChange={(e) => onCostPerM(e.target.value)} placeholder="اختياري" />
        <Input label="تكلفة اللوح (اختياري)" type="number" step="0.01" min="0" value={p.cost} onChange={(e) => p.setCost(e.target.value)} placeholder="اختياري" />
        <Input label="سعر بيع المتر 1D (اختياري)" type="number" step="0.01" min="0" value={sellPerM} onChange={(e) => onSellPerM(e.target.value)} placeholder="اختياري" />
        <Input label="سعر بيع اللوح (اختياري)" type="number" step="0.01" min="0" value={p.sellingPrice} onChange={(e) => onSellBoard(e.target.value)} placeholder="اختياري" />
        {show2d && <Input label="سعر المتر² 2D (اختياري)" type="number" step="0.01" min="0" value={p.price2d} onChange={(e) => p.setPrice2d(e.target.value)} placeholder="اختياري" />}
      </div>
      {!show2d && <button type="button" className={styles.optBtn} onClick={() => setShow2d(true)}>+ إضافة سعر مساحة 2D (اختياري)</button>}
    </div>
  );
}
