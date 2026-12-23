import { useState } from 'react';
import type { BoardWithStock, Client } from '../../../../shared/types/inventory';
import type { OutType } from '../../../../shared/types/movements';
import { Button } from '../../../components/common/Button/Button';
import { Input } from '../../../components/common/Input/Input';
import { Select } from '../../../components/common/Select/Select';
import { SmartCombobox } from '../../../components/common/SmartCombobox/SmartCombobox';
import { QuickClientModal } from '../../../components/modals/QuickClientModal';
import styles from './QuickWholeOutForm.module.css';

interface QuickWholeOutFormProps {
  boards: BoardWithStock[]; clients: Client[];
  boardId: string; setBoardId: (v: string) => void;
  clientId: string; setClientId: (v: string) => void;
  outType: OutType; setOutType: (v: OutType) => void;
  qty: string; setQty: (v: string) => void;
  unitPrice: string; setUnitPrice: (v: string) => void;
  invoiceNo: string; setInvoiceNo: (v: string) => void;
  notes: string; setNotes: (v: string) => void;
  submitting: boolean; readOnly: boolean;
  onChanged: () => void; onToast: (msg: string, tone: 'ok' | 'err') => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function QuickWholeOutForm(p: QuickWholeOutFormProps) {
  const [cliModal, setCliModal] = useState<string | null>(null);
  return (
    <form className={styles.form} onSubmit={p.onSubmit}>
      <div className={styles.grid}>
        <SmartCombobox label="الصنف *" value={p.boardId} onChange={p.setBoardId} placeholder="ابحث باسم اللون أو الكود..."
          options={p.boards.map((b) => ({ value: String(b.id), label: b.name, hint: `${b.skuCode} • متوفر ${b.wholeQty}`, swatchHex: b.color?.baseHex }))} />
        <SmartCombobox label="العميل / المشروع" value={p.clientId} onChange={p.setClientId} placeholder="ابحث أو أضف عميلاً..."
          options={p.clients.map((c) => ({ value: String(c.id), label: c.name }))}
          onCreateNew={(t) => setCliModal(t)} createLabel="إضافة عميل جديد" />
        <Select label="نوع الصرف" value={p.outType} onChange={(e) => p.setOutType(e.target.value as OutType)}>
          <option value="sale">بيع لعميل</option><option value="workshop">صرف للورشة</option>
        </Select>
        <Input label="الكمية (لوح كامل) *" value={p.qty} onChange={(e) => p.setQty(e.target.value)} required />
        <Input label="سعر اللوح (اختياري)" value={p.unitPrice} onChange={(e) => p.setUnitPrice(e.target.value)} placeholder="السعر الافتراضي" />
        <Input label="رقم الفاتورة / الأمر" value={p.invoiceNo} onChange={(e) => p.setInvoiceNo(e.target.value)} placeholder="INV-520" />
      </div>
      <Input label="ملاحظات" value={p.notes} onChange={(e) => p.setNotes(e.target.value)} />
      <Button type="submit" size="lg" disabled={p.readOnly || p.submitting}>{p.submitting ? 'جاري التسجيل...' : 'صرف ألواح كاملة'}</Button>
      <QuickClientModal open={cliModal !== null} initialName={cliModal ?? ''} onClose={() => setCliModal(null)} onCreated={(c) => { p.setClientId(String(c.id)); p.onChanged(); p.onToast(`تمت إضافة العميل: ${c.name}`, 'ok'); }} onError={(m) => p.onToast(m, 'err')} />
    </form>
  );
}
