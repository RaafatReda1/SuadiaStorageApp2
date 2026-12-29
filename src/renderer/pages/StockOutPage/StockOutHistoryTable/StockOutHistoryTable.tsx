import { useMemo, useState } from 'react';
import { FileSearch, Search, X } from 'lucide-react';
import type { OperationTarget, StockOutRecord } from '../../../../shared/types/movements';
import { Card } from '../../../components/common/Card/Card';
import { EmptyState } from '../../../components/common/EmptyState/EmptyState';
import { fuzzyMatchArabic } from '../../../utils/normalizeArabic';
import { StockOutHistoryRows } from './StockOutHistoryRows';
import styles from './StockOutHistoryTable.module.css';

const MODES = [
  { id: 'all', label: 'الكل' },
  { id: 'whole', label: 'بيع كامل' },
  { id: 'cut', label: 'قص جزئي' },
  { id: 'workshop', label: 'صرف ورشة' },
];

export function StockOutHistoryTable({ records, onInspectOp }: { records: StockOutRecord[]; onInspectOp?: (op: OperationTarget) => void }) {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('all');
  const shown = useMemo(() => records.filter((r) => {
    if (mode === 'cut' && !r.isPartial) return false;
    if (mode === 'workshop' && r.outType !== 'workshop') return false;
    if (mode === 'whole' && (r.isPartial || r.outType === 'workshop')) return false;
    return fuzzyMatchArabic(query, `${r.movementCode} ${r.boardName} ${r.boardSku} ${r.variantName ?? ''} ${r.clientName} ${r.invoiceOrWoNumber ?? ''} ${r.notes ?? ''} ${r.createdByName}`);
  }), [records, mode, query]);

  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <div><h3 className={styles.title}>سجل حركة المنصرف والقص (<span className="num">{shown.length}</span> / <span className="num">{records.length}</span>)</h3><span className={styles.hint}>اضغط على أي صف لمعاينة التفاصيل أو التعديل</span></div>
        <div className={styles.tools}>
          <div className={styles.sWrap}><Search size={14} className={styles.sIc} /><input className={styles.sIn} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث بالفاتورة، الحركة، SKU، العميل، اللون..." />{query && <button type="button" className={styles.sClr} onClick={() => setQuery('')} aria-label="مسح"><X size={13} /></button>}</div>
          <div className={styles.pills}>{MODES.map((m) => <button key={m.id} type="button" className={`${styles.pill} ${mode === m.id ? styles.pAct : ''}`} onClick={() => setMode(m.id)}>{m.label}</button>)}</div>
        </div>
      </div>
      {shown.length === 0 ? <EmptyState icon={<FileSearch size={26} />} title="لا توجد حركات مطابقة" description="جرّب تغيير البحث أو اختيار نوع صرف آخر." /> : (
        <div className={styles.frame}><div className={styles.scroll}><table className={styles.table}>
          <thead><tr><th>الحركة</th><th>التاريخ</th><th>الصنف</th><th>العميل</th><th>الفاتورة</th><th>النوع</th><th className={styles.cCenter}>الكمية / المقاس</th><th className={styles.cEnd}>الإجمالي</th><th>بواسطة</th><th className={styles.cAct} aria-label="معاينة" /></tr></thead>
          <tbody><StockOutHistoryRows records={shown} onInspectOp={onInspectOp} /></tbody>
        </table></div></div>
      )}
    </Card>
  );
}
