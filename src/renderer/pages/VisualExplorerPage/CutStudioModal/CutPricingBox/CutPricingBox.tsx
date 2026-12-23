import type { CutPriceResult } from '../../../../utils/calcCutPrice';
import { formatCurrency } from '../../../../utils/formatCurrency';
import { Input } from '../../../../components/common/Input/Input';
import styles from './CutPricingBox.module.css';

interface CutPricingBoxProps {
  pricing: CutPriceResult;
  manualPrice: string;
  onManualPrice: (v: string) => void;
}

export function CutPricingBox({ pricing, manualPrice, onManualPrice }: CutPricingBoxProps) {
  return (
    <div className={`${styles.box} ${pricing.requiresManual ? styles.warn : ''}`}>
      <div className={styles.head}>
        <span>المقاس المقطوع: {pricing.measureValue} {pricing.unitAr}</span>
        {pricing.autoPrice !== null && (
          <strong className={styles.price}>{formatCurrency(pricing.autoPrice)}</strong>
        )}
      </div>
      <span className={styles.hint}>{pricing.labelAr}</span>
      <Input
        label={pricing.requiresManual ? 'سعر القطعة المقطوعة (ر.س) * مطلوب' : 'تعديل السعر يدوياً (اختياري)'}
        value={manualPrice}
        onChange={(e) => onManualPrice(e.target.value)}
        placeholder={pricing.autoPrice !== null ? String(pricing.autoPrice) : 'أدخل السعر'}
      />
    </div>
  );
}
