import { Save } from 'lucide-react';
import type { BoardWithStock, Client, Supplier } from '../../../../shared/types/inventory';
import type { OperationTarget } from '../../../../shared/types/movements';
import { formatCurrency } from '../../../utils/formatCurrency';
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
  const ed = useOperationEditor(target, onSaved, onError);
  const totalVal = Number(ed.isIn ? ed.totalCost : ed.totalPrice) || 0;
  return (
    <form className={styles.form} onSubmit={(e) => void ed.submit(e)}>
      {ed.isIn
        ? <StockInEditFields ed={ed} boards={boards} suppliers={suppliers} />
        : <StockOutEditFields ed={ed} boards={boards} clients={clients} />}
      <Input label="ملاحظات" value={ed.notes} onChange={(e) => ed.setNotes(e.target.value)} placeholder="تفاصيل إضافية (اختياري)" />
      <div className={styles.foot}>
        <span className={styles.total}>الإجمالي الجديد: <strong><span className="num">{formatCurrency(totalVal)}</span></strong></span>
        <div className={styles.acts}>
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>إلغاء</Button>
          <Button type="submit" size="sm" disabled={ed.busy}><Save size={14} /><span>{ed.busy ? 'جاري الحفظ...' : 'حفظ جميع التعديلات'}</span></Button>
        </div>
      </div>
    </form>
  );
}
