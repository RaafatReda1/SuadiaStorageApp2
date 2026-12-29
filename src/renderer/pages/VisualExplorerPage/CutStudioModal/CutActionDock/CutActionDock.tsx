import { useState } from 'react';
import { Check, ChevronDown, Pencil } from 'lucide-react';
import type { Client } from '../../../../../shared/types/inventory';
import type { CutMode, OutType } from '../../../../../shared/types/movements';
import type { CutPriceResult } from '../../../../utils/calcCutPrice';
import { formatCompactCurrency } from '../../../../utils/formatCompactCurrency';
import { Button } from '../../../../components/common/Button/Button';
import { InfoTooltip } from '../../../../components/common/InfoTooltip/InfoTooltip';
import { Input } from '../../../../components/common/Input/Input';
import { SmartCombobox } from '../../../../components/common/SmartCombobox/SmartCombobox';
import styles from './CutActionDock.module.css';

interface CutActionDockProps {
  cutMode: CutMode; pricing: CutPriceResult; manualPrice: string; onManualPrice: (v: string) => void;
  clients: Client[]; clientId: string; onClient: (v: string) => void; onNewClient: (typed: string) => void;
  outType: OutType; onOutType: (v: OutType) => void; wholeQty: string; onWholeQty: (v: string) => void;
  invoiceNo: string; onInvoice: (v: string) => void; notes: string; onNotes: (v: string) => void;
  isRemnant: boolean; busy: boolean; disabled: boolean; readOnly: boolean; onSubmit: () => void;
}
export function CutActionDock(p: CutActionDockProps) {
  const [more, setMore] = useState(false);
  const [editPrice, setEditPrice] = useState(false);
  const needInput = p.pricing.requiresManual || editPrice;
  return (
    <div className={styles.dock}>
      <div className={`${styles.priceBox} ${p.pricing.requiresManual ? styles.warn : ''}`}>
        <div className={styles.pHead}>
          <span className={styles.pLbl}>{p.pricing.requiresManual ? 'أدخل سعر القطعة (ر.س) *' : 'السعر التقديري'}</span>
          {p.pricing.autoPrice !== null && !editPrice && <button type="button" className={styles.editBtn} onClick={() => setEditPrice(true)}><Pencil size={13} /> تعديل</button>}
        </div>
        {!needInput && p.pricing.autoPrice !== null && <strong className={styles.bigPrice}>{formatCompactCurrency(p.pricing.autoPrice)}</strong>}
        {needInput && <Input value={p.manualPrice} onChange={(e) => p.onManualPrice(e.target.value)} placeholder={p.pricing.autoPrice !== null ? String(p.pricing.autoPrice) : 'مثال: 350'} />}
      </div>
      {!p.readOnly && <>
        <div className={styles.types}>
          <button type="button" className={`${styles.tBtn} ${p.outType === 'sale' ? styles.tOn : ''}`} onClick={() => p.onOutType('sale')}>بيع لعميل</button>
          <button type="button" className={`${styles.tBtn} ${p.outType === 'workshop' ? styles.tOn : ''}`} onClick={() => p.onOutType('workshop')}>صرف للورشة</button>
          <InfoTooltip title="بيع لعميل أم صرف للورشة؟" body="بيع لعميل: فاتورة خارجية (INV). صرف للورشة: سحب للتصنيع الداخلي (WO). كلاهما يخصم من المخزون ويُسجّل ضمن إجمالي المنصرف." />
        </div>
        <SmartCombobox label="العميل / المشروع *" value={p.clientId} onChange={p.onClient} placeholder="اختر عميلاً أو اكتب لإضافة جديد..." options={p.clients.map((c) => ({ value: String(c.id), label: c.name }))} onCreateNew={p.onNewClient} createLabel="إضافة عميل" />
        <button type="button" className={styles.moreBtn} onClick={() => setMore((m) => !m)}><ChevronDown size={14} className={more ? styles.rot : ''} /> تفاصيل إضافية (اختياري)</button>
        {more && <div className={styles.extra}>
          {!p.isRemnant && <Input label="عدد الألواح الكاملة" value={p.wholeQty} onChange={(e) => p.onWholeQty(e.target.value)} />}
          <Input label={p.outType === 'workshop' ? 'رقم أمر العمل *' : 'رقم الفاتورة *'} value={p.invoiceNo} onChange={(e) => p.onInvoice(e.target.value)} placeholder="INV-600" required />
          <Input label="ملاحظات" value={p.notes} onChange={(e) => p.onNotes(e.target.value)} />
        </div>}
        <Button size="lg" disabled={p.disabled || p.busy} onClick={p.onSubmit} className={styles.go}><Check size={18} /> {p.busy ? 'جاري التنفيذ...' : p.cutMode === 'whole' ? 'تأكيد صرف اللوح الكامل' : 'تأكيد القص وتسجيل المنصرف'}</Button>
      </>}
    </div>
  );
}