import { Calculator, Coins, Layers } from 'lucide-react';
import { Input } from '../../../components/common/Input/Input';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatCurrency } from '../../../utils/formatCurrency';
import styles from './BoardPricingSection.module.css';

interface BoardPricingSectionProps {
  targetTotalMeters: string; setTargetTotalMeters: (v: string) => void;
  targetTotalNum: number; totalMetersCost: number;
  costPerM: string; setCostPerM: (v: string) => void;
  cost: string; setCost: (v: string) => void;
  price1d: string; setPrice1d: (v: string) => void;
  sellingPrice: string; setSellingPrice: (v: string) => void;
}

export function BoardPricingSection(p: BoardPricingSectionProps) {
  const exactTotal = formatCurrency(p.totalMetersCost);
  return (
    <section className={styles.section}>
      <div className={styles.secHead}><Layers size={14} /><strong>رصيد الأمتار وتكلفة المخزون (الأساسي)</strong></div>
      <div className={styles.heroGrid}>
        <Input label="إجمالي رصيد الأمتار *" type="number" step="0.01" min="0" value={p.targetTotalMeters} onChange={(e) => p.setTargetTotalMeters(e.target.value)} placeholder="مثال: 50" />
        <Input label="تكلفة المتر (ر.س)" type="number" step="0.01" min="0" value={p.costPerM} onChange={(e) => p.setCostPerM(e.target.value)} placeholder="سعر المتر الواحد" />
        <div className={styles.totalCard} title={exactTotal}>
          <span className={styles.tLbl}><Calculator size={12} />إجمالي تكلفة الأمتار</span>
          <strong className={`${styles.tVal} num`}>{formatCompactCurrency(p.totalMetersCost)}</strong>
          <small className={styles.tSub}>تكلفة المتر × إجمالي الأمتار (<bdi className="num">{p.targetTotalNum}</bdi> م)</small>
        </div>
      </div>
      <div className={styles.subHead}><Coins size={13} /><span>تسعير اللوح والبيع (إدخال يدوي اختياري)</span></div>
      <div className={styles.row3}>
        <Input label="سعر بيع المتر 1D (اختياري)" type="number" step="0.01" min="0" value={p.price1d} onChange={(e) => p.setPrice1d(e.target.value)} placeholder="اختياري" />
        <Input label="تكلفة اللوح الكامل (يدوي)" type="number" step="0.01" min="0" value={p.cost} onChange={(e) => p.setCost(e.target.value)} placeholder="يدوي (اختياري)" />
        <Input label="سعر بيع اللوح (يدوي)" type="number" step="0.01" min="0" value={p.sellingPrice} onChange={(e) => p.setSellingPrice(e.target.value)} placeholder="يدوي (اختياري)" />
      </div>
    </section>
  );
}
