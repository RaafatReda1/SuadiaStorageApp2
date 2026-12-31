import type { BoardWithStock } from '../../../../shared/types/inventory';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatCompactNumber } from '../../../utils/formatCompactNumber';
import { formatCurrency } from '../../../utils/formatCurrency';
import styles from './BoardMetricsBox.module.css';

export function BoardMetricsBox({ board: b }: { board: BoardWithStock }) {
  const m = b.lengthCm > 0 ? b.lengthCm / 100 : 3.6;
  const costM = b.defaultCost > 0 ? b.defaultCost / m : 0;
  const sellM = b.pricePerMeter1d && b.pricePerMeter1d > 0 ? b.pricePerMeter1d : (b.defaultSellingPrice > 0 ? b.defaultSellingPrice / m : 0);
  const sellB = b.defaultSellingPrice > 0 ? b.defaultSellingPrice : sellM * m;
  const margin = b.defaultCost > 0 && sellB > 0 ? Math.round(((sellB - b.defaultCost) / sellB) * 100) : null;
  const fmt = (v: number) => (v > 0 ? formatCompactCurrency(v) : 'غير مسعّر');
  return (
    <div className={styles.box}>
      <div className={styles.stockStrip}>
        <div><span>المتبقي إجمالاً</span><strong className={styles.lime} title={`${b.totalAvailableMeters1d} م`}><span className="num">{formatCompactNumber(b.totalAvailableMeters1d)}</span> م</strong></div>
        <div><span>الألواح والألوان</span><strong><span className="num">{b.wholeQty}</span> لوح • <span className="num">{(b.variants ?? []).length}</span> لون</strong></div>
      </div>
      <div className={styles.priceGrid}>
        <div className={styles.col}>
          <div className={styles.colHead}><span>تسعير المتر (1 م)</span></div>
          <div className={styles.pRow}><span>التكلفة</span><strong title={costM > 0 ? formatCurrency(costM) : ''}>{fmt(costM)}</strong></div>
          <div className={styles.pRow}><span>البيع</span><strong className={sellM > 0 ? styles.ok : ''} title={sellM > 0 ? formatCurrency(sellM) : ''}>{fmt(sellM)}</strong></div>
        </div>
        <div className={styles.col}>
          <div className={styles.colHead}><span>تسعير اللوح ({Number(m.toFixed(2))} م)</span>{margin !== null && <em className={margin >= 0 ? styles.mOk : styles.mErr}>{margin}%</em>}</div>
          <div className={styles.pRow}><span>التكلفة</span><strong title={b.defaultCost > 0 ? formatCurrency(b.defaultCost) : ''}>{fmt(b.defaultCost)}</strong></div>
          <div className={styles.pRow}><span>البيع</span><strong className={sellB > 0 ? styles.ok : ''} title={sellB > 0 ? formatCurrency(sellB) : ''}>{fmt(sellB)}</strong></div>
        </div>
      </div>
    </div>
  );
}
