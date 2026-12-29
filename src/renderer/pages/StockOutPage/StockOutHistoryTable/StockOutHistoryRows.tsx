import { Eye } from 'lucide-react';
import type { OperationTarget, StockOutRecord } from '../../../../shared/types/movements';
import { Badge } from '../../../components/common/Badge/Badge';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDate } from '../../../utils/formatDate';
import styles from './StockOutHistoryTable.module.css';

interface StockOutHistoryRowsProps {
  records: StockOutRecord[];
  onInspectOp?: (op: OperationTarget) => void;
}

export function StockOutHistoryRows({ records, onInspectOp }: StockOutHistoryRowsProps) {
  return (
    <>
      {records.map((r) => (
        <tr key={r.id} className={styles.row} onClick={() => onInspectOp?.({ kind: 'out', record: r })} title="اضغط لمعاينة أو تعديل العملية">
          <td><code dir="ltr" className={styles.code}>{r.movementCode}</code></td>
          <td>{formatDate(r.movementDate)}</td>
          <td><div className={styles.item}><strong>{r.boardName}</strong><small>{r.variantName ? `${r.variantName} • ` : ''}<span dir="ltr">{r.boardSku}</span></small></div></td>
          <td>{r.clientName || '—'}</td>
          <td>{r.invoiceOrWoNumber ? <span dir="ltr">{r.invoiceOrWoNumber}</span> : '—'}</td>
          <td>{r.cutMode === 'meters' ? <Badge tone="info">صرف بالمتر</Badge> : r.isPartial ? <Badge tone="info">قص <span className="num">{r.cutMode.toUpperCase()}</span></Badge> : r.outType === 'workshop' ? <Badge tone="warn">ورشة</Badge> : <Badge tone="ok">بيع كامل</Badge>}</td>
          <td className={styles.cCenter}>{r.cutMode === 'meters' ? <span><strong className="num">{r.metersQty ?? Number(((r.cutLengthCm ?? 0) / 100).toFixed(2))}</strong> م</span> : r.isPartial ? <span><span className="num">{r.cutLengthCm ?? 0}</span> سم</span> : <span><span className="num">{r.qty}</span> لوح{r.metersQty ? ` (${r.metersQty} م)` : ''}</span>}</td>
          <td className={`${styles.cEnd} ${styles.bold}`}><span className="num">{formatCurrency(r.totalPrice)}</span></td>
          <td className={styles.muted}>{r.createdByName || '—'}</td>
          <td className={styles.cAct}><span className={styles.eye}><Eye size={14} /></span></td>
        </tr>
      ))}
    </>
  );
}
