import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatCurrency } from '../../../utils/formatCurrency';
import styles from './PartnerMetricsStrip.module.css';

interface PartnerMetricsStripProps {
  kind: 'client' | 'supplier'; total: number; poolTotal: number;
  maxInv: number; count: number; marginPct?: number; profit?: number;
  avgUnitCost?: number; skuCount?: number;
}

export function PartnerMetricsStrip(p: PartnerMetricsStripProps) {
  const isCli = p.kind === 'client';
  const sharePct = p.poolTotal > 0 ? Math.min(100, Math.round((p.total / p.poolTotal) * 1000) / 10) : 0;
  return (
    <div className={styles.wrap}>
      <div className={styles.hero}>
        <div className={styles.totalCol}>
          <span className={styles.lbl}>{isCli ? 'إجمالي المبيعات' : 'إجمالي التوريد'}</span>
          <strong className={styles.totalVal} title={formatCurrency(p.total)}><span className="num">{formatCompactCurrency(p.total)}</span></strong>
        </div>
        <div className={styles.pills}>
          <span className={styles.sharePill}><span className="num">{sharePct}%</span> من الإجمالي</span>
          {isCli
            ? <span className={styles.marginPill}>هامش <span className="num">{p.marginPct ?? 0}%</span></span>
            : <span className={styles.marginPill}>متوسط <span className="num">{formatCompactCurrency(p.avgUnitCost ?? 0)}</span></span>}
        </div>
      </div>
      <div className={styles.track} aria-hidden="true"><div className={styles.fill} style={{ width: `${sharePct}%` }} /></div>
      <div className={styles.stats}>
        <div className={styles.stat}><span className={styles.lbl}>{isCli ? 'أكبر فاتورة' : 'أكبر شحنة'}</span><strong title={formatCurrency(p.maxInv)}><span className="num">{formatCompactCurrency(p.maxInv)}</span></strong></div>
        <div className={styles.stat}><span className={styles.lbl}>{isCli ? 'عدد الفواتير' : 'عدد الشحنات'}</span><strong><span className="num">{p.count}</span> <small>{isCli ? 'فاتورة' : 'شحنة'}</small></strong></div>
        <div className={styles.stat}>
          <span className={styles.lbl}>{isCli ? 'الربح التقديري' : 'الأصناف المرتبطة'}</span>
          {isCli ? <strong className={styles.okVal} title={formatCurrency(p.profit ?? 0)}><span className="num">{formatCompactCurrency(p.profit ?? 0)}</span></strong> : <strong><span className="num">{p.skuCount ?? 0}</span> <small>صنف</small></strong>}
        </div>
      </div>
    </div>
  );
}
