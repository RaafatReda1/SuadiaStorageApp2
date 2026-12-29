import type { BoardWithStock, Supplier } from '../../../../shared/types/inventory';
import { Input } from '../../common/Input/Input';
import { Select } from '../../common/Select/Select';
import type { useOperationEditor } from './useOperationEditor';
import styles from './OperationEditForm.module.css';

interface StockInEditFieldsProps {
  ed: ReturnType<typeof useOperationEditor>;
  boards: BoardWithStock[];
  suppliers: Supplier[];
}

export function StockInEditFields({ ed, boards, suppliers }: StockInEditFieldsProps) {
  return (
    <div className={styles.grid}>
      <Input label="كود الحركة *" dir="ltr" value={ed.code} onChange={(e) => ed.setCode(e.target.value)} required />
      <Input label="التاريخ *" type="date" value={ed.date} onChange={(e) => ed.setDate(e.target.value)} required />
      <Select label="الصنف *" value={ed.boardId} onChange={(e) => ed.setBoardId(e.target.value)}>
        {boards.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.skuCode})</option>)}
      </Select>
      <Select label="المورد" value={ed.partyId} onChange={(e) => ed.setPartyId(e.target.value)}>
        <option value="">غير محدد</option>
        {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </Select>
      <Input label="الكمية (لوح) *" type="number" min={1} value={ed.qty} onChange={(e) => ed.onQtyChange(e.target.value)} required />
      <Input label="تكلفة اللوح (ر.س) *" type="number" step="0.01" value={ed.cost} onChange={(e) => ed.onCostChange(e.target.value)} required />
      <Input label="سعر البيع (ر.س)" type="number" step="0.01" value={ed.sell} onChange={(e) => ed.setSell(e.target.value)} />
      <Input label="الإجمالي (ر.س) *" type="number" step="0.01" value={ed.totalCost} onChange={(e) => ed.setTotalCost(e.target.value)} required />
      <Input label="سعر المتر 1D" type="number" step="0.01" value={ed.price1d} onChange={(e) => ed.setPrice1d(e.target.value)} placeholder="اختياري" />
      <Input label="سعر المتر² 2D" type="number" step="0.01" value={ed.price2d} onChange={(e) => ed.setPrice2d(e.target.value)} placeholder="اختياري" />
      <Input label="رقم الفاتورة *" value={ed.invNo} onChange={(e) => ed.setInvNo(e.target.value)} required />
      <Input label="رقم التشغيلة *" value={ed.batch} onChange={(e) => ed.setBatch(e.target.value)} required />
    </div>
  );
}
