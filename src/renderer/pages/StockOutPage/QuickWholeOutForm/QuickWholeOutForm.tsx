import { useState } from 'react';
import { Hammer, Ruler, ShoppingBag, Square, Wand2 } from 'lucide-react';
import type { BoardWithStock, Client } from '../../../../shared/types/inventory';
import type { OutType } from '../../../../shared/types/movements';
import { Input } from '../../../components/common/Input/Input';
import { SmartCombobox } from '../../../components/common/SmartCombobox/SmartCombobox';
import { QuickClientModal } from '../../../components/modals/QuickClientModal';
import { buildSurfacePattern } from '../../../utils/buildSurfacePattern';
import { toLatinDigits } from '../../../utils/toLatinDigits';
import { DispatchOrderSummary } from '../DispatchOrderSummary/DispatchOrderSummary';
import { VariantChipsPicker } from '../VariantChipsPicker/VariantChipsPicker';
import styles from './QuickWholeOutForm.module.css';

interface QuickWholeOutFormProps {
  boards: BoardWithStock[]; clients: Client[]; movementDate: string; setMovementDate: (v: string) => void;
  boardId: string; selectBoard: (id: string, boards: BoardWithStock[]) => void; variantId: string; setVariantId: (v: string) => void;
  unitMode: 'meters' | 'whole'; setUnitMode: (m: 'meters' | 'whole', boards: BoardWithStock[]) => void; clientId: string; setClientId: (v: string) => void;
  outType: OutType; setOutType: (v: OutType) => void; qty: string; setQty: (v: string) => void; unitPrice: string; setUnitPrice: (v: string) => void;
  invoiceNo: string; setInvoiceNo: (v: string) => void; notes: string; setNotes: (v: string) => void; submitting: boolean; readOnly: boolean;
  suggestNextInvoice: () => void; onChanged: () => void; onToast: (msg: string, tone: 'ok' | 'err') => void; onSubmit: (e: React.FormEvent) => void;
}
export function QuickWholeOutForm(p: QuickWholeOutFormProps) {
  const [cliModal, setCliModal] = useState<string | null>(null);
  const selBoard = p.boards.find((b) => String(b.id) === p.boardId) ?? null, selClient = p.clients.find((c) => String(c.id) === p.clientId), boardVars = selBoard?.variants ?? [];
  const selVariant = boardVars.find((v) => String(v.id) === p.variantId) ?? boardVars[0] ?? null;
  const singleM = selBoard && selBoard.lengthCm > 0 ? selBoard.lengthCm / 100 : 1;
  const defRate = selBoard ? (p.unitMode === 'meters' ? (selBoard.pricePerMeter1d ?? (selBoard.defaultSellingPrice > 0 ? Number((selBoard.defaultSellingPrice / singleM).toFixed(2)) : 0)) : selBoard.defaultSellingPrice) : 0;
  const valNum = Math.max(0, Number(toLatinDigits(p.qty)) || 0), unitNum = p.unitPrice.trim() ? Number(toLatinDigits(p.unitPrice)) || 0 : defRate;
  return (<>
    <form className={styles.layout} onSubmit={p.onSubmit}>
      <div className={styles.fieldsCard}>
        <div className={styles.head}><div><h3 className={styles.title}>صرف مباشر بالأمتار أو الألواح</h3><span className={styles.sub}>اختر الصنف واللون وأدخل الأمتار المطلوبة ليُخصم مباشرة من الرصيد</span></div><div className={styles.segWrap}><div className={styles.seg}><button type="button" className={`${styles.segBtn} ${p.unitMode === 'meters' ? styles.segAct : ''}`} onClick={() => p.setUnitMode('meters', p.boards)}><Ruler size={13} /><span>بالأمتار</span></button><button type="button" className={`${styles.segBtn} ${p.unitMode === 'whole' ? styles.segAct : ''}`} onClick={() => p.setUnitMode('whole', p.boards)}><Square size={13} /><span>بالألواح</span></button></div><div className={styles.seg}><button type="button" className={`${styles.segBtn} ${p.outType === 'sale' ? styles.segAct : ''}`} onClick={() => p.setOutType('sale')}><ShoppingBag size={13} /><span>عميل</span></button><button type="button" className={`${styles.segBtn} ${p.outType === 'workshop' ? styles.segAct : ''}`} onClick={() => p.setOutType('workshop')}><Hammer size={13} /><span>ورشة</span></button></div></div></div>
        <div className={styles.row2}>
          <SmartCombobox label="الصنف *" value={p.boardId} onChange={(v) => p.selectBoard(v, p.boards)} placeholder="ابحث باسم الصنف أو اللون أو الكود..." options={p.boards.map((b) => ({ value: String(b.id), label: b.name, hint: `${b.skuCode} • إجمالي ${b.totalAvailableMeters1d} م`, swatchStyle: buildSurfacePattern(selBoard?.id === b.id ? (selVariant?.color ?? b.color) : b.color) }))} />
          <SmartCombobox label={p.outType === 'workshop' ? 'الورشة / المشروع المستلم *' : 'العميل / المشروع *'} value={p.clientId} onChange={p.setClientId} placeholder="ابحث أو أضف جهة..." options={p.clients.map((c) => ({ value: String(c.id), label: c.name }))} onCreateNew={(t) => setCliModal(t)} createLabel="إضافة جهة جديدة" />
        </div>
        {selBoard && <VariantChipsPicker variants={boardVars} value={p.variantId} onChange={p.setVariantId} />}
        <div className={styles.row3}>
          <Input label={p.unitMode === 'meters' ? 'الطول المطلوب (متر) *' : 'الكمية (ألواح) *'} type="number" step="0.1" min={0.1} value={p.qty} onChange={(e) => p.setQty(e.target.value)} hint={selVariant ? `المتاح من ${selVariant.variantName}: ${selVariant.totalMeters} م` : undefined} required />
          <Input label={p.unitMode === 'meters' ? 'سعر المتر (ر.س)' : 'سعر اللوح (ر.س)'} type="number" step="0.01" min={0} value={p.unitPrice} onChange={(e) => p.setUnitPrice(e.target.value)} placeholder={selBoard ? `الافتراضي: ${defRate}` : 'اختياري'} />
          <div className={styles.invWrap}><Input label={p.outType === 'workshop' ? 'رقم أمر العمل *' : 'رقم الفاتورة *'} value={p.invoiceNo} onChange={(e) => p.setInvoiceNo(e.target.value)} placeholder={p.outType === 'workshop' ? 'WO-105' : 'INV-520'} required /><button type="button" className={styles.magicBtn} onClick={p.suggestNextInvoice} title="توليد رقم عشوائي جديد"><Wand2 size={14} /></button></div>
        </div>
        <div className={styles.row2}><Input label="تاريخ الحركة *" type="date" value={p.movementDate} onChange={(e) => p.setMovementDate(e.target.value)} required /><Input label="ملاحظات (اختياري)" value={p.notes} onChange={(e) => p.setNotes(e.target.value)} placeholder="تفاصيل التسليم أو الموقع" /></div>
      </div>
      <DispatchOrderSummary board={selBoard} variant={selVariant} unitMode={p.unitMode} clientName={selClient?.name ?? ''} outType={p.outType} qty={valNum} unitPrice={unitNum} submitting={p.submitting} readOnly={p.readOnly} />
    </form>
    <QuickClientModal open={cliModal !== null} initialName={cliModal ?? ''} onClose={() => setCliModal(null)} onCreated={(c) => { p.setClientId(String(c.id)); p.onChanged(); p.onToast(`تمت إضافة الجهة: ${c.name}`, 'ok'); }} onError={(m) => p.onToast(m, 'err')} />
  </>);
}
