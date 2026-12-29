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
  const boardM = p.boardLengthCm / 100;
  const sell = Number(toLatinDigits(p.sellingPrice)) || 0;
  const auto1d = sell > 0 && boardM > 0 ? Number((sell / boardM).toFixed(2)) : null;
  return (
    <div className={styles.wrap}>
      <div className={styles.grid}>
        <Input label="تكلفة اللوح (ر.س) *" type="number" step="0.01" min="0.01" value={p.cost} onChange={(e) => p.setCost(e.target.value)} placeholder="300" required />
        <Input label="سعر بيع اللوح (ر.س) *" type="number" step="0.01" min="0.01" value={p.sellingPrice} onChange={(e) => p.setSellingPrice(e.target.value)} placeholder="450" />
        <Input label={auto1d ? `سعر المتر الطولي 1D * (تلقائي ≈ ${auto1d})` : 'سعر المتر الطولي 1D (ر.س) *'} type="number" step="0.01" min="0.01" value={p.price1d} onChange={(e) => p.setPrice1d(e.target.value)} placeholder={auto1d ? String(auto1d) : '150'} />
        {show2d && <Input label="سعر المتر² 2D (اختياري)" type="number" step="0.01" min="0" value={p.price2d} onChange={(e) => p.setPrice2d(e.target.value)} placeholder="اختياري" />}
      </div>
      {!show2d && <button type="button" className={styles.optBtn} onClick={() => setShow2d(true)}>+ إضافة سعر مساحة 2D (اختياري للقص الثنائي)</button>}
    </div>
  );
}
