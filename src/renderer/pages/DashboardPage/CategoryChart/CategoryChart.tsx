import type { CategorySummaryRow } from '../../../../shared/types/reports';
import { Card } from '../../../components/common/Card/Card';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatCompactNumber } from '../../../utils/formatCompactNumber';
import styles from './CategoryChart.module.css';

export function CategoryChart({ rows }: { rows: CategorySummaryRow[] }) {
  const totalVal = Math.max(1, rows.reduce((s, r) => s + r.inventoryValue, 0));
  const maxVal = Math.max(1, ...rows.map((r) => r.inventoryValue));
  return (
    <Card className={styles.card}>
      <h3 className={styles.title}>توزيع قيمة المخزون حسب الفئة</h3>
      <div className={styles.list}>
        {rows.map((r) => {
          const pct = Math.max(4, Math.round((r.inventoryValue / maxVal) * 100));
          const share = Math.round((r.inventoryValue / totalVal) * 100);
          return (
            <div key={r.categoryName} className={styles.row}>
              <div className={styles.meta}>
                <span className={styles.name}>{r.categoryName}</span>
                <span className={styles.stats}>{formatCompactNumber(r.wholeBoards)} لوح • {formatCompactCurrency(r.inventoryValue)} ({share}%)</span>
              </div>
              <div className={styles.track}><div className={styles.fill} style={{ width: `${pct}%` }} /></div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
