import { FileSearch } from 'lucide-react';
import type { OperationTarget, StockInRecord, StockOutRecord } from '../../../../../shared/types/movements';
import { EmptyState } from '../../../../components/common/EmptyState/EmptyState';
import { formatCurrency } from '../../../../utils/formatCurrency';
import { StatementRows } from './StatementRows';
import styles from './StatementTable.module.css';

interface StatementTableProps {
  kind: 'client' | 'supplier'; ins: StockInRecord[]; outs: StockOutRecord[];
  onInspectOp?: (op: OperationTarget) => void;
}

export function StatementTable({ kind, ins, outs, onInspectOp }: StatementTableProps) {
  const isCli = kind === 'client';
  const count = isCli ? outs.length : ins.length;
  if (count === 0) {
    return <EmptyState icon={<FileSearch size={26} />} title="لا توجد حركات مطابقة" description="جرّب تغيير عبارة البحث أو اختيار فلتر نوع آخر." />;
  }
  const totalQty = isCli ? outs.reduce((s, r) => s + r.qty, 0) : ins.reduce((s, r) => s + r.qty, 0);
  const totalVal = isCli ? outs.reduce((s, r) => s + r.totalPrice, 0) : ins.reduce((s, r) => s + r.totalCost, 0);
  return (
    <div className={styles.frame}>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead><tr>
            <th>الكود</th><th>التاريخ</th><th>الصنف</th><th>النوع</th>
            <th>{isCli ? 'الفاتورة / أمر العمل' : 'الفاتورة / الدفعة'}</th>
            <th className={styles.cCenter}>الكمية</th><th className={styles.cEnd}>سعر الوحدة</th><th className={styles.cEnd}>الإجمالي</th>
            <th>بواسطة</th><th className={styles.cAct} aria-label="معاينة" />
          </tr></thead>
          <tbody><StatementRows kind={kind} ins={ins} outs={outs} onInspectOp={onInspectOp} /></tbody>
          <tfoot><tr className={styles.footRow}>
            <td colSpan={5}>الإجمالي ({count} حركة)</td>
            <td className={styles.cCenter}><span className="num">{totalQty}</span></td>
            <td className={styles.cEnd}>—</td>
            <td className={`${styles.cEnd} ${styles.grand}`}><span className="num">{formatCurrency(totalVal)}</span></td>
            <td colSpan={2} />
          </tr></tfoot>
        </table>
      </div>
    </div>
  );
}
