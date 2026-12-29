import { Save } from 'lucide-react';
import type { BoardWithStock, Client, Supplier } from '../../../../shared/types/inventory';
import type { OperationTarget } from '../../../../shared/types/movements';
import { formatCurrency } from '../../../utils/formatCurrency';
import { Badge } from '../../common/Badge/Badge';
import { Button } from '../../common/Button/Button';
import { Input } from '../../common/Input/Input';
import { StockInEditFields } from './StockInEditFields';
import { StockOutEditFields } from './StockOutEditFields';
import { useOperationEditor } from './useOperationEditor';
import styles from './OperationEditForm.module.css';

interface OperationEditFormProps {
  target: OperationTarget; boards: BoardWithStock[]; suppliers: Supplier[]; clients: Client[];
  onCancel: () => void; onSaved: () => void; onError: (msg: string) => void;
}

export function OperationEditForm({ target, boards, suppliers, clients, onCancel, onSaved, onError }: OperationEditFormProps) {
  const ed = useOperationEditor(target, boards, onSaved, onError);
  const totalVal = Number(ed.isIn ? ed.totalCost : ed.totalPrice) || 0;
  const tag = ed.isIn ? (ed.grp ? `وارد موحد (${ed.grp.length} ألوان)` : 'تعديل وارد') : ed.isMeters ? 'صرف بالمتر' : ed.rOut?.isPartial ? (ed.cutMode === '2d' ? 'قص مساحة' : 'قص طولي') : 'ألواح كاملة';
  return (
    <form className={styles.form} onSubmit={(e) => void ed.submit(e)}>
      <div className={`${styles.banner} ${ed.invalidFin ? styles.banErr : ed.isLoss ? styles.banWarn : styles.banOk}`}>
        <div className={styles.banRight}><i className={styles.dot} style={{ background: target.record.variantHex ?? '#9dc209' }} /><strong>{target.record.boardName}</strong>{target.record.variantName && !ed.grp && <span className={styles.varTag}>({target.record.variantName})</span>}<code dir="ltr">{target.record.boardSku}</code></div>
        <div className={styles.banLeft}><Badge tone={ed.isIn ? 'ok' : ed.outType === 'workshop' ? 'warn' : 'info'}>{tag}</Badge></div>
      </div>
      {ed.isIn ? <StockInEditFields ed={ed} boards={boards} suppliers={suppliers} /> : <StockOutEditFields ed={ed} boards={boards} clients={clients} />}
      <Input label="ملاحظات (اختياري)" value={ed.notes} onChange={(e) => ed.setNotes(e.target.value)} placeholder="تفاصيل إضافية عن العملية..." />
      <div className={`${styles.foot} ${ed.invalidFin ? styles.footErr : ''}`}>
        <div className={styles.totBox}><span className={styles.total}>الإجمالي الجديد: <strong><span className="num">{formatCurrency(totalVal)}</span></strong></span>{ed.invalidFin ? <Badge tone="err">أكمل الحقول والأسعار (&gt; 0)</Badge> : ed.isLoss ? <Badge tone="warn">تنبيه: البيع أقل من التكلفة</Badge> : <Badge tone="lime">القيم مكتملة</Badge>}</div>
        <div className={styles.acts}><Button type="button" variant="ghost" size="sm" onClick={onCancel}>إلغاء</Button><Button type="submit" size="sm" disabled={ed.busy || ed.invalidFin}><Save size={14} /><span>{ed.busy ? 'جاري الحفظ...' : 'حفظ التعديلات'}</span></Button></div>
      </div>
    </form>
  );
}
