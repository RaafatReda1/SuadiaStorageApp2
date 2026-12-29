import { useState } from 'react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import type { OperationTarget, StockInRecord } from '../../../../shared/types/movements';
import { Badge } from '../../../components/common/Badge/Badge';
import { Card } from '../../../components/common/Card/Card';
import { Input } from '../../../components/common/Input/Input';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatDate } from '../../../utils/formatDate';
import { fuzzyMatchArabic } from '../../../utils/normalizeArabic';
import styles from './StockInHistoryTable.module.css';

export function StockInHistoryTable({ records, boards, onInspectOp }: { records: StockInRecord[]; boards: BoardWithStock[]; onInspectOp?: (op: OperationTarget) => void }) {
  const [q, setQ] = useState('');
  const boardMap = new Map(boards.map((b) => [b.id, b]));
  const rows = records.filter((r) => fuzzyMatchArabic(q, `${r.movementCode} ${r.boardName} ${r.supplierName} ${r.batchNumber ?? ''}`));
  const totalCost = rows.reduce((s, r) => s + r.totalCost, 0);
  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <div><h3 className={styles.title}>سجل حركة الوارد ({rows.length})</h3><span className={styles.sub}>الإجمالي: {formatCompactCurrency(totalCost)}</span></div>
        <div className={styles.search}><Input placeholder="ابحث في السجل..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead><tr><th>الحركة</th><th>التاريخ</th><th>الصنف</th><th>المورد</th><th>الكمية</th><th>التكلفة</th><th>1D / 2D</th><th>الإجمالي</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const col = boardMap.get(r.boardId)?.color;
              return <tr key={r.id} style={{ cursor: 'pointer' }} onClick={() => onInspectOp?.({ kind: 'in', record: r })} title="اضغط لمعاينة أو تعديل العملية">
                <td><Badge tone="lime">{r.movementCode}</Badge></td>
                <td>{formatDate(r.movementDate)}</td>
                <td><div className={styles.item}><span className={styles.dot} style={{ background: col?.baseHex ?? '#ccc' }} /><strong>{r.boardName}</strong>{r.variantName && <small className={styles.muted}>({r.variantName})</small>}</div></td>
                <td>{r.supplierName}</td>
                <td className="num"><strong>+{r.qty}</strong>{r.metersQty ? <small className={styles.muted}> ({r.metersQty} م)</small> : null}</td>
                <td className="num">{formatCompactCurrency(r.cost)}</td>
                <td><span className={styles.muted}>{r.pricePerMeter1d ? `${r.pricePerMeter1d}` : '—'} / {r.pricePerSqm2d ? `${r.pricePerSqm2d}` : '—'}</span></td>
                <td className="num"><strong className={styles.total}>{formatCompactCurrency(r.totalCost)}</strong></td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
