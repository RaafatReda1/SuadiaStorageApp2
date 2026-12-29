import type { Client } from '../../../../../shared/types/inventory';
import type { OutType } from '../../../../../shared/types/movements';
import { Button } from '../../../../components/common/Button/Button';
import { Input } from '../../../../components/common/Input/Input';
import { Select } from '../../../../components/common/Select/Select';
import styles from './CutConfirmForm.module.css';

interface CutConfirmFormProps {
  clients: Client[];
  clientId: string;
  outType: OutType;
  invoiceNo: string;
  notes: string;
  busy: boolean;
  disabled: boolean;
  onClient: (v: string) => void;
  onOutType: (v: OutType) => void;
  onInvoice: (v: string) => void;
  onNotes: (v: string) => void;
  onSubmit: () => void;
}

export function CutConfirmForm(p: CutConfirmFormProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        <Select label="العميل / المشروع" value={p.clientId} onChange={(e) => p.onClient(e.target.value)}>
          <option value="">عميل نقدي / غير محدد</option>
          {p.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select label="نوع الصرف" value={p.outType} onChange={(e) => p.onOutType(e.target.value as OutType)}>
          <option value="sale">بيع لعميل</option>
          <option value="workshop">صرف للورشة</option>
        </Select>
        <Input label={p.outType === 'workshop' ? 'رقم أمر العمل *' : 'رقم الفاتورة *'} value={p.invoiceNo} onChange={(e) => p.onInvoice(e.target.value)} placeholder="INV-600" required />
      </div>
      <Input label="ملاحظات" value={p.notes} onChange={(e) => p.onNotes(e.target.value)} />
      <Button size="lg" disabled={p.disabled || p.busy} onClick={p.onSubmit}>
        {p.busy ? 'جاري تسجيل القص...' : 'تأكيد القص وتسجيل المنصرف'}
      </Button>
    </div>
  );
}
