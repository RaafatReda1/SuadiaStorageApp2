import { Sparkles } from 'lucide-react';
import type { Supplier } from '../../../../shared/types/inventory';
import { Input } from '../../../components/common/Input/Input';
import { SmartCombobox } from '../../../components/common/SmartCombobox/SmartCombobox';
import styles from './ShipmentMeta.module.css';

interface ShipmentMetaProps {
  suppliers: Supplier[];
  supplierId: string; setSupplierId: (v: string) => void; onNewSupplier: (typed: string) => void;
  movementDate: string; setMovementDate: (v: string) => void;
  invoiceNumber: string; setInvoiceNumber: (v: string) => void; onSuggestInvoice: () => void;
  batchNumber: string; setBatchNumber: (v: string) => void; onSuggestBatch: () => void;
  notes: string; setNotes: (v: string) => void;
}

export function ShipmentMeta(p: ShipmentMetaProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.grid}>
        <SmartCombobox
          label="المورد *" value={p.supplierId} onChange={p.setSupplierId} placeholder="ابحث عن مورد أو أضف جديداً..."
          options={p.suppliers.map((s) => ({ value: String(s.id), label: s.name }))}
          onCreateNew={p.onNewSupplier} createLabel="إضافة مورد جديد"
        />
        <Input label="تاريخ التوريد *" type="date" value={p.movementDate} onChange={(e) => p.setMovementDate(e.target.value)} required />
        <div className={styles.sug}>
          <Input label="رقم الفاتورة *" value={p.invoiceNumber} onChange={(e) => p.setInvoiceNumber(e.target.value)} placeholder="PUR-1090" required />
          <button type="button" className={styles.sugBtn} onClick={p.onSuggestInvoice} title="توليد رقم فاتورة عشوائي"><Sparkles size={15} /></button>
        </div>
        <div className={styles.sug}>
          <Input label="رقم التشغيلة *" value={p.batchNumber} onChange={(e) => p.setBatchNumber(e.target.value)} placeholder="B-2612-01" required />
          <button type="button" className={styles.sugBtn} onClick={p.onSuggestBatch} title="توليد رقم تشغيلة عشوائي"><Sparkles size={15} /></button>
        </div>
      </div>
      <Input label="ملاحظات الشحنة" value={p.notes} onChange={(e) => p.setNotes(e.target.value)} />
    </div>
  );
}
