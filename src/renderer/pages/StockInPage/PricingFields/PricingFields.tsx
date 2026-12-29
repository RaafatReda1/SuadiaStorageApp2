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
  const boardM = p.boardLengthCm / 100;
  const sell = Number(toLatinDigits(p.sellingPrice)) || 0;
  const auto1d = sell > 0 && boardM > 0 ? Number((sell / boardM).toFixed(2)) : null;
  return (
    <div className={styles.grid}>
      <Input label="تكلفة اللوح (ر.س)" value={p.cost} onChange={(e) => p.setCost(e.target.value)} placeholder="300" />
      <Input label="سعر بيع اللوح (ر.س)" value={p.sellingPrice} onChange={(e) => p.setSellingPrice(e.target.value)} placeholder="450" />
      <Input label={auto1d ? `سعر المتر الطولي (تلقائي ≈ ${auto1d})` : 'سعر المتر الطولي (ر.س)'} value={p.price1d} onChange={(e) => p.setPrice1d(e.target.value)} placeholder={auto1d ? String(auto1d) : '150'} />
      <Input label="سعر المتر² 2D (اختياري)" value={p.price2d} onChange={(e) => p.setPrice2d(e.target.value)} placeholder="اختياري" />
    </div>
  );
}
