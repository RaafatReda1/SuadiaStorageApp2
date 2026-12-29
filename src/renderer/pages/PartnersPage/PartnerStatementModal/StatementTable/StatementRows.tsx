import { Eye } from 'lucide-react';
import type { OperationTarget, StockInRecord, StockOutRecord } from '../../../../../shared/types/movements';
import { Badge } from '../../../../components/common/Badge/Badge';
import { formatCurrency } from '../../../../utils/formatCurrency';
import { formatDate } from '../../../../utils/formatDate';
import styles from './StatementTable.module.css';

interface StatementRowsProps {
  kind: 'client' | 'supplier'; ins: StockInRecord[]; outs: StockOutRecord[];
  onInspectOp?: (op: OperationTarget) => void;
}

export function StatementRows({ kind, ins, outs, onInspectOp }: StatementRowsProps) {
  if (kind === 'client') {
    return (
      <>
        {outs.map((r) => (
          <tr key={r.id} className={styles.row} onClick={() => onInspectOp?.({ kind: 'out', record: r })}>
            <td><code dir="ltr" className={styles.code}>{r.movementCode}</code></td>
            <td>{formatDate(r.movementDate)}</td>
            <td><div className={styles.item}><strong>{r.boardName}</strong><small dir="ltr">{r.boardSku}</small></div></td>
            <td>{r.cutMode === 'meters' ? <Badge tone="info">صرف <span className="num">{r.metersQty ?? Number(((r.cutLengthCm ?? 0) / 100).toFixed(2))}</span> م</Badge> : r.isPartial ? <Badge tone="info">{r.cutWidthCm ? `قص ${r.cutLengthCm ?? 0}×${r.cutWidthCm} سم` : `قص ${r.cutLengthCm ?? 0} سم`}</Badge> : r.outType === 'workshop' ? <Badge tone="warn">صرف ورشة</Badge> : <Badge tone="ok">بيع كامل</Badge>}</td>
            <td>{r.invoiceOrWoNumber ? <span dir="ltr">{r.invoiceOrWoNumber}</span> : '—'}</td>
            <td className={styles.cCenter}><span className="num">{r.qty}</span></td>
            <td className={styles.cEnd}><span className="num">{formatCurrency(r.unitPrice)}</span></td>
            <td className={`${styles.cEnd} ${styles.bold}`}><span className="num">{formatCurrency(r.totalPrice)}</span></td>
            <td className={styles.muted}>{r.createdByName || '—'}</td>
            <td className={styles.cAct}><span className={styles.eye}><Eye size={14} /></span></td>
          </tr>
        ))}
      </>
    );
  }
  return (
    <>
      {ins.map((r) => (
        <tr key={r.id} className={styles.row} onClick={() => onInspectOp?.({ kind: 'in', record: r })}>
          <td><code dir="ltr" className={styles.code}>{r.movementCode}</code></td>
          <td>{formatDate(r.movementDate)}</td>
          <td><div className={styles.item}><strong>{r.boardName}</strong><small dir="ltr">{r.boardSku}</small></div></td>
          <td><Badge tone="lime">وارد توريد</Badge></td>
          <td>{r.invoiceNumber ? <span dir="ltr">{r.invoiceNumber}</span> : '—'}{r.batchNumber && <small className={styles.batch}>دفعة: <span dir="ltr">{r.batchNumber}</span></small>}</td>
          <td className={styles.cCenter}><span className="num">{r.qty}</span></td>
          <td className={styles.cEnd}><span className="num">{formatCurrency(r.cost)}</span></td>
          <td className={`${styles.cEnd} ${styles.bold}`}><span className="num">{formatCurrency(r.totalCost)}</span></td>
          <td className={styles.muted}>{r.createdByName || '—'}</td>
          <td className={styles.cAct}><span className={styles.eye}><Eye size={14} /></span></td>
        </tr>
      ))}
    </>
  );
}
