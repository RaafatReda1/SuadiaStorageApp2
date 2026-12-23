import { useState } from 'react';
import { Hammer, ShoppingBag, Wand2 } from 'lucide-react';
import type { BoardWithStock, Client } from '../../../../shared/types/inventory';
import type { OutType } from '../../../../shared/types/movements';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import { Input } from '../../../components/common/Input/Input';
import { SmartCombobox } from '../../../components/common/SmartCombobox/SmartCombobox';
import { QuickClientModal } from '../../../components/modals/QuickClientModal';
import { toLatinDigits } from '../../../utils/toLatinDigits';
import { DispatchOrderSummary } from '../DispatchOrderSummary/DispatchOrderSummary';
import styles from './QuickWholeOutForm.module.css';

interface QuickWholeOutFormProps {
  boards: BoardWithStock[]; clients: Client[]; movementDate: string; setMovementDate: (v: string) => void;
  boardId: string; setBoardId: (v: string) => void; clientId: string; setClientId: (v: string) => void;
  outType: OutType; setOutType: (v: OutType) => void; qty: string; setQty: (v: string) => void;
  unitPrice: string; setUnitPrice: (v: string) => void; invoiceNo: string; setInvoiceNo: (v: string) => void;
  notes: string; setNotes: (v: string) => void; submitting: boolean; readOnly: boolean; suggestNextInvoice: () => void;
  onChanged: () => void; onToast: (msg: string, tone: 'ok' | 'err') => void; onSubmit: (e: React.FormEvent) => void;
}
const MODE_HELP = 'بيع لعميل: فاتورة خارجية برقم (INV) وتُظهر الربح التقديري مباشرة. | صرف للورشة: سحب ألواح للتصنيع الداخلي برقم أمر عمل (WO) لتتبع استهلاك الورشة في التقارير. كلاهما يخصم من المخزون ويُسجّل ضمن إجمالي المنصرف.';

export function QuickWholeOutForm(p: QuickWholeOutFormProps) {
  const [cliModal, setCliModal] = useState<string | null>(null);
  const selBoard = p.boards.find((b) => String(b.id) === p.boardId) ?? null;
  const selClient = p.clients.find((c) => String(c.id) === p.clientId);
  const qtyNum = Math.max(0, Number(toLatinDigits(p.qty)) || 0);
  const unitNum = p.unitPrice.trim() ? Number(toLatinDigits(p.unitPrice)) || 0 : selBoard?.defaultSellingPrice ?? 0;
  return (
    <form className={styles.layout} onSubmit={p.onSubmit}>
      <div className={styles.fieldsCard}>
        <div className={styles.head}>
          <div><h3 className={styles.title}>بيانات الصرف السريع للألواح الكاملة</h3><span className={styles.sub}>{p.outType === 'sale' ? 'بيع مباشر لعميل خارجي (فاتورة INV)' : 'سحب تشغيلي للورشة الداخلية (أمر عمل WO)'}</span></div>
          <div className={styles.segWrap}><div className={styles.seg}><button type="button" className={`${styles.segBtn} ${p.outType === 'sale' ? styles.segAct : ''}`} onClick={() => p.setOutType('sale')}><ShoppingBag size={14} /><span>بيع لعميل</span></button><button type="button" className={`${styles.segBtn} ${p.outType === 'workshop' ? styles.segAct : ''}`} onClick={() => p.setOutType('workshop')}><Hammer size={14} /><span>صرف للورشة</span></button></div><InfoTooltip title="الفرق بين بيع لعميل وصرف للورشة" body={MODE_HELP} /></div>
        </div>
        <div className={styles.row2}>
          <SmartCombobox label="الصنف *" value={p.boardId} onChange={p.setBoardId} placeholder="ابحث باسم اللون أو الكود..." options={p.boards.map((b) => ({ value: String(b.id), label: b.name, hint: `${b.skuCode} • متوفر ${b.wholeQty}`, swatchHex: b.color?.baseHex }))} />
          <SmartCombobox label={p.outType === 'workshop' ? 'الورشة / المشروع المستلم' : 'العميل / المشروع'} value={p.clientId} onChange={p.setClientId} placeholder="ابحث أو أضف جهة..." options={p.clients.map((c) => ({ value: String(c.id), label: c.name }))} onCreateNew={(t) => setCliModal(t)} createLabel="إضافة جهة جديدة" />
        </div>
        <div className={styles.row3}>
          <Input label="الكمية (لوح كامل) *" type="number" min={1} value={p.qty} onChange={(e) => p.setQty(e.target.value)} hint={selBoard ? `المتاح بالمخزون: ${selBoard.wholeQty}` : undefined} required />
          <Input label={p.outType === 'workshop' ? 'قيمة الصرف للوح (ر.س)' : 'سعر البيع للوح (ر.س)'} value={p.unitPrice} onChange={(e) => p.setUnitPrice(e.target.value)} placeholder={selBoard ? `الافتراضي: ${selBoard.defaultSellingPrice}` : 'السعر الافتراضي'} />
          <div className={styles.invWrap}><Input label={p.outType === 'workshop' ? 'رقم أمر العمل' : 'رقم الفاتورة'} value={p.invoiceNo} onChange={(e) => p.setInvoiceNo(e.target.value)} placeholder={p.outType === 'workshop' ? 'WO-105' : 'INV-520'} /><button type="button" className={styles.magicBtn} onClick={p.suggestNextInvoice} title="توليد رقم تلقائي"><Wand2 size={14} /></button></div>
        </div>
        <div className={styles.row2}><Input label="تاريخ الحركة" type="date" value={p.movementDate} onChange={(e) => p.setMovementDate(e.target.value)} /><Input label="ملاحظات" value={p.notes} onChange={(e) => p.setNotes(e.target.value)} placeholder="تفاصيل التسليم أو الموقع (اختياري)" /></div>
      </div>
      <DispatchOrderSummary board={selBoard} clientName={selClient?.name ?? ''} outType={p.outType} qty={qtyNum} unitPrice={unitNum} submitting={p.submitting} readOnly={p.readOnly} />
      <QuickClientModal open={cliModal !== null} initialName={cliModal ?? ''} onClose={() => setCliModal(null)} onCreated={(c) => { p.setClientId(String(c.id)); p.onChanged(); p.onToast(`تمت إضافة الجهة: ${c.name}`, 'ok'); }} onError={(m) => p.onToast(m, 'err')} />
    </form>
  );
}
