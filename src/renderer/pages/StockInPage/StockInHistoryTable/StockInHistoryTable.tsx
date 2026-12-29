import { useMemo, useState } from 'react';
import { Eye, FileSearch, Search, X } from 'lucide-react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import type { OperationTarget, StockInRecord } from '../../../../shared/types/movements';
import { Badge } from '../../../components/common/Badge/Badge';
import { Card } from '../../../components/common/Card/Card';
import { EmptyState } from '../../../components/common/EmptyState/EmptyState';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatDate } from '../../../utils/formatDate';
import { groupStockInOperations } from '../../../utils/groupStockInOperations';
import { fuzzyMatchArabic } from '../../../utils/normalizeArabic';
import styles from './StockInHistoryTable.module.css';

export function StockInHistoryTable({ records, boards, onInspectOp }: { records: StockInRecord[]; boards: BoardWithStock[]; onInspectOp?: (op: OperationTarget) => void }) {
  const [q, setQ] = useState('');
  const boardMap = useMemo(() => new Map(boards.map((b) => [b.id, b])), [boards]);
  const groups = useMemo(() => groupStockInOperations(records), [records]);
  const shown = useMemo(() => groups.filter((g) => fuzzyMatchArabic(q, g.searchHaystack)), [groups, q]);
  const totalCost = shown.reduce((s, g) => s + g.totalCost, 0);
  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <div><h3 className={styles.title}>سجل حركة الوارد (<span className="num">{shown.length}</span>)</h3><span className={styles.sub}>الإجمالي: {formatCompactCurrency(totalCost)}</span></div>
        <div className={styles.sWrap}><Search size={14} className={styles.sIc} /><input className={styles.sIn} value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث برقم الفاتورة، الحركة، SKU، الصنف، اللون..." />{q && <button type="button" className={styles.sClr} onClick={() => setQ('')} aria-label="مسح"><X size={13} /></button>}</div>
      </div>
      {shown.length === 0 ? <EmptyState icon={<FileSearch size={26} />} title="لا توجد فواتير وارد مطابقة" description="جرّب البحث برقم الفاتورة (PUR) أو كود الحركة (IN) أو SKU أو اسم اللون." /> : (
        <div className={styles.frame}><div className={styles.scroll}><table className={styles.table}>
          <thead><tr><th>الفاتورة والحركة</th><th>التاريخ</th><th>الصنف والألوان</th><th>المورد</th><th>الكمية والأمتار</th><th>التكلفة / المتر 1D</th><th>الإجمالي</th><th className={styles.cAct} aria-label="معاينة" /></tr></thead>
          <tbody>
            {shown.map((g) => {
              const brd = boardMap.get(g.boardId);
              return <tr key={g.key} className={styles.row} onClick={() => onInspectOp?.({ kind: 'in', record: g.records[0], groupRecords: g.records })} title="اضغط لمعاينة أو تعديل العملية بالكامل">
                <td><div className={styles.idCell}><strong dir="ltr">{g.invoiceNumber || g.primaryCode}</strong><div className={styles.idSub}><Badge tone="lime">{g.primaryCode}</Badge>{g.batchNumber && <small dir="ltr">{g.batchNumber}</small>}</div></div></td>
                <td>{formatDate(g.movementDate)}</td>
                <td><div className={styles.boardCell}><div className={styles.bTop}><strong>{g.boardName}</strong><code dir="ltr" className={styles.sku}>{g.boardSku}</code></div><div className={styles.varRow}>{g.lines.map((l) => { const vHex = l.variantHex ?? brd?.variants?.find((v) => v.variantName === l.variantName)?.color?.baseHex ?? brd?.color?.baseHex ?? '#9ca3af'; return <span key={l.id} className={styles.vChip}><i className={styles.dot} style={{ background: vHex }} />{l.variantName} <b className="num">+{l.qty}</b> <small className="num">({l.metersQty}م)</small></span>; })}</div></div></td>
                <td>{g.supplierName}</td>
                <td className="num"><strong>+{g.totalQty} لوح</strong><div className={styles.muted}>{g.totalMeters} م طولي</div></td>
                <td className="num"><strong>{g.pricePerMeter1d ? `${g.pricePerMeter1d} ر.س/م` : '—'}</strong><div className={styles.muted}>اللوح: {formatCompactCurrency(g.cost)}</div></td>
                <td className="num"><strong className={styles.total}>{formatCompactCurrency(g.totalCost)}</strong></td>
                <td className={styles.cAct}><span className={styles.eye}><Eye size={14} /></span></td>
              </tr>;
            })}
          </tbody>
        </table></div></div>
      )}
    </Card>
  );
}
