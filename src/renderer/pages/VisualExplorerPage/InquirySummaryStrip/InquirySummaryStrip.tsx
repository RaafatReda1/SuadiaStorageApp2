import { Sparkles } from 'lucide-react';
import type { InquiryResult } from '../../../../shared/types/reports';
import { formatCurrency } from '../../../utils/formatCurrency';
import styles from './InquirySummaryStrip.module.css';

export function InquirySummaryStrip({ result }: { result: InquiryResult }) {
  return (
    <div className={styles.strip}>
      <div className={styles.answer}>
        <Sparkles size={17} className={styles.icon} />
        <span>{result.summaryAr}</span>
      </div>
      <span className={styles.value}>القيمة المطابقة: {formatCurrency(result.totalValue)}</span>
    </div>
  );
}
