import { ArrowUpLeft, CheckCircle2, Layers, X } from 'lucide-react';
import { Button } from '../../../components/common/Button/Button';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import styles from './StockInSuccessBanner.module.css';

export interface StockInReceiptSummary {
  boardName: string;
  skuCode: string;
  totalMeters: number;
  variantLabels: string[];
  totalCost: number;
}

interface StockInSuccessBannerProps {
  receipt: StockInReceiptSummary | null;
  onDismiss: () => void;
  onGoToOut?: () => void;
  onGoToCatalog?: () => void;
}

export function StockInSuccessBanner({ receipt, onDismiss, onGoToOut, onGoToCatalog }: StockInSuccessBannerProps) {
  if (!receipt) return null;
  return (
    <div className={styles.banner}>
      <div className={styles.info}>
        <span className={styles.ic}><CheckCircle2 size={20} /></span>
        <div>
          <strong>تم تسجيل الوارد لـ «{receipt.boardName}» (<code dir="ltr">{receipt.skuCode}</code>)</strong>
          <span>أُضيف <strong className="num">{receipt.totalMeters} م</strong> ({receipt.variantLabels.join(' • ')}) • إجمالي التكلفة <strong className="num">{formatCompactCurrency(receipt.totalCost)}</strong></span>
        </div>
      </div>
      <div className={styles.acts}>
        {onGoToOut && <Button size="sm" variant="primary" onClick={onGoToOut}><ArrowUpLeft size={14} /><span>صرف / بيع بالأمتار</span></Button>}
        {onGoToCatalog && <Button size="sm" variant="secondary" onClick={onGoToCatalog}><Layers size={14} /><span>عرض في المستكشف</span></Button>}
        <button type="button" className={styles.cls} onClick={onDismiss} aria-label="إغلاق"><X size={15} /></button>
      </div>
    </div>
  );
}
