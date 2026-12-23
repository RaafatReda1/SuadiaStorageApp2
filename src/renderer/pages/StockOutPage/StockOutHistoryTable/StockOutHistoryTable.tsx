import type { StockOutRecord } from '../../../../shared/types/movements';
import { Badge } from '../../../components/common/Badge/Badge';
import { Card } from '../../../components/common/Card/Card';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDate } from '../../../utils/formatDate';
import styles from './StockOutHistoryTable.module.css';

export function StockOutHistoryTable({ records }: { records: StockOutRecord[] }) {
  return (
    <Card className={styles.card}>
      <h3 className={styles.title}>سجل حركة المنصرف والقص ({records.length})</h3>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>رقم الحركة</th><th>التاريخ</th><th>الصنف</th><th>العميل</th>
              <th>النوع</th><th>الكمية / المقاس</th><th>الإجمالي</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id}>
                <td>{r.movementCode}</td>
                <td>{formatDate(r.movementDate)}</td>
                <td><strong>{r.boardName}</strong></td>
                <td>{r.clientName}</td>
                <td><Badge tone={r.isPartial ? 'info' : 'lime'}>{r.isPartial ? `قص ${r.cutMode.toUpperCase()}` : 'كامل'}</Badge></td>
                <td>{r.isPartial ? `${r.cutLengthCm}×${r.cutWidthCm} سم` : `${r.qty} لوح`}</td>
                <td className="num"><strong>{formatCurrency(r.totalPrice)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
