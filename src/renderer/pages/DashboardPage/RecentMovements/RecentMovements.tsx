import type { StockInRecord, StockOutRecord } from '../../../../shared/types/movements';
import { Badge } from '../../../components/common/Badge/Badge';
import { Card } from '../../../components/common/Card/Card';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDate } from '../../../utils/formatDate';
import styles from './RecentMovements.module.css';

interface RecentMovementsProps {
  recentIn: StockInRecord[];
  recentOut: StockOutRecord[];
}

export function RecentMovements({ recentIn, recentOut }: RecentMovementsProps) {
  return (
    <Card className={styles.card}>
      <h3 className={styles.title}>أحدث حركات الوارد والمنصرف</h3>
      <div className={styles.cols}>
        <div className={styles.col}>
          <span className={styles.sub}>الوارد</span>
          {recentIn.map((r) => (
            <div key={r.id} className={styles.row}>
              <div>
                <strong>{r.boardName}</strong>
                <div className={styles.meta}>{r.supplierName} • {formatDate(r.movementDate)}</div>
              </div>
              <Badge tone="ok">+{r.qty}</Badge>
            </div>
          ))}
        </div>
        <div className={styles.col}>
          <span className={styles.sub}>المنصرف</span>
          {recentOut.map((r) => (
            <div key={r.id} className={styles.row}>
              <div>
                <strong>{r.boardName}</strong>
                <div className={styles.meta}>{r.clientName} • {formatCurrency(r.totalPrice)}</div>
              </div>
              <Badge tone={r.isPartial ? 'info' : 'warn'}>{r.isPartial ? 'قص' : `-${r.qty}`}</Badge>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
