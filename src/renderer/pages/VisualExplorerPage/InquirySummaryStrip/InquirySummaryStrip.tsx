import { Layers, Maximize2, PackageCheck, Scissors, Wallet } from 'lucide-react';
import type { InquiryResult } from '../../../../shared/types/reports';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatCurrency } from '../../../utils/formatCurrency';
import styles from './InquirySummaryStrip.module.css';

export function InquirySummaryStrip({ result }: { result: InquiryResult }) {
  const tiles = [
    { label: 'الأصناف المطابقة', val: String(result.boards.length), sub: 'صنف مسجل', tone: 'lime', Icon: Layers },
    { label: 'الألواح الكاملة', val: String(result.totalWholeBoards), sub: 'لوح جاهز للقص', tone: 'ok', Icon: PackageCheck },
    { label: 'البواقي المقصوصة', val: String(result.totalPartialPieces), sub: 'قطع جزئية متاحة', tone: 'info', Icon: Scissors },
    { label: 'المساحة الإجمالية', val: `${result.totalSqm.toFixed(1)} م²`, sub: `${result.totalMeters1d.toFixed(1)} م طولي`, tone: 'warn', Icon: Maximize2 },
    { label: 'قيمة المطابقة', val: formatCompactCurrency(result.totalValue), sub: 'بتكلفة الشراء', tone: 'lime', Icon: Wallet, tip: formatCurrency(result.totalValue) },
  ];
  return (
    <div className={styles.wrap}>
      <div className={styles.summary}>{result.summaryAr}</div>
      <div className={styles.kpis}>
        {tiles.map(({ label, val, sub, tone, Icon, tip }) => (
          <div key={label} className={`${styles.tile} ${styles[tone]}`}>
            <span className={styles.ic}><Icon size={16} /></span>
            <div className={styles.meta}>
              <span className={styles.lbl}>{label}</span>
              <strong title={tip}><span className="num">{val}</span></strong>
              <small>{sub}</small>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
