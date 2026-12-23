import { Input } from '../../../components/common/Input/Input';
import styles from './PricingFields.module.css';

interface PricingFieldsProps {
  qty: string; setQty: (v: string) => void;
  cost: string; setCost: (v: string) => void;
  sellingPrice: string; setSellingPrice: (v: string) => void;
  price1d: string; setPrice1d: (v: string) => void;
  price2d: string; setPrice2d: (v: string) => void;
}

export function PricingFields(p: PricingFieldsProps) {
  return (
    <div className={styles.grid}>
      <Input label="الكمية (ألواح كاملة) *" value={p.qty} onChange={(e) => p.setQty(e.target.value)} required />
      <Input label="تكلفة اللوح (ر.س)" value={p.cost} onChange={(e) => p.setCost(e.target.value)} placeholder="420" />
      <Input label="سعر بيع اللوح (ر.س)" value={p.sellingPrice} onChange={(e) => p.setSellingPrice(e.target.value)} placeholder="620" />
      <Input label="سعر المتر الطولي 1D (ر.س)" value={p.price1d} onChange={(e) => p.setPrice1d(e.target.value)} placeholder="اختياري" />
      <Input label="سعر المتر المربع 2D (ر.س)" value={p.price2d} onChange={(e) => p.setPrice2d(e.target.value)} placeholder="اختياري" />
    </div>
  );
}
