import type { BoardWithStock, Client } from '../../../../shared/types/inventory';
import type { CutMode, OutType } from '../../../../shared/types/movements';
import { Input } from '../../common/Input/Input';
import { Select } from '../../common/Select/Select';
import type { useOperationEditor } from './useOperationEditor';
import styles from './OperationEditForm.module.css';

interface StockOutEditFieldsProps {
  ed: ReturnType<typeof useOperationEditor>;
  boards: BoardWithStock[];
  clients: Client[];
}

export function StockOutEditFields({ ed, boards, clients }: StockOutEditFieldsProps) {
  const isPart = Boolean(ed.rOut?.isPartial);
  return (
    <div className={styles.grid}>
      <Input label="كود الحركة *" dir="ltr" value={ed.code} onChange={(e) => ed.setCode(e.target.value)} required />
      <Input label="التاريخ *" type="date" value={ed.date} onChange={(e) => ed.setDate(e.target.value)} required />
      <Select label={isPart ? 'الصنف (ثابت للقص)' : 'الصنف *'} value={ed.boardId} disabled={isPart} onChange={(e) => ed.setBoardId(e.target.value)}>
        {boards.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.skuCode})</option>)}
      </Select>
      <Select label="العميل / المشروع" value={ed.partyId} onChange={(e) => ed.setPartyId(e.target.value)}>
        <option value="">غير محدد</option>
        {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </Select>
      <Select label="نوع الصرف" value={ed.outType} onChange={(e) => ed.setOutType(e.target.value as OutType)}>
        <option value="sale">بيع لعميل</option><option value="workshop">صرف للورشة</option>
      </Select>
      <Input label="رقم الفاتورة / الأمر *" value={ed.invNo} onChange={(e) => ed.setInvNo(e.target.value)} required />
      {isPart ? (
        <>
          <Select label="وضع القص" value={ed.cutMode} onChange={(e) => ed.setCutMode(e.target.value as CutMode)}><option value="1d">قص طولي 1D</option><option value="2d">قص مساحة 2D</option></Select>
          <div className={styles.pair}>
            <Input label="الطول (سم)" type="number" step="0.5" value={ed.cutL} onChange={(e) => ed.setCutL(e.target.value)} />
            <Input label="العرض (سم)" type="number" step="0.5" value={ed.cutW} onChange={(e) => ed.setCutW(e.target.value)} />
          </div>
        </>
      ) : (
        <Input label="الكمية (لوح) *" type="number" min={1} value={ed.qty} onChange={(e) => ed.onQtyChange(e.target.value)} required />
      )}
      <Input label={isPart ? 'سعر القطعة (ر.س)' : 'سعر اللوح (ر.س)'} type="number" step="0.01" value={ed.unitPrice} onChange={(e) => ed.onUnitChange(e.target.value)} />
      <Input label="الإجمالي (ر.س) *" type="number" step="0.01" value={ed.totalPrice} onChange={(e) => ed.setTotalPrice(e.target.value)} required />
    </div>
  );
}
