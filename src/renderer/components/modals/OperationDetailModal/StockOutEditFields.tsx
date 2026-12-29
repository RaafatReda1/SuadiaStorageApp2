import type { BoardWithStock, Client } from '../../../../shared/types/inventory';
import type { CutMode, OutType } from '../../../../shared/types/movements';
import { Input } from '../../common/Input/Input';
import { Select } from '../../common/Select/Select';
import type { useOperationEditor } from './useOperationEditor';
import styles from './OperationEditForm.module.css';

export function StockOutEditFields({ ed, boards, clients }: { ed: ReturnType<typeof useOperationEditor>; boards: BoardWithStock[]; clients: Client[]; }) {
  const isPart = Boolean(ed.rOut?.isPartial);
  return (
    <>
      <div className={styles.sec}>
        <span className={styles.secTitle}>بيانات الفاتورة والجهة</span>
        <div className={styles.grid3}>
          <Input label="كود الحركة *" dir="ltr" value={ed.code} onChange={(e) => ed.setCode(e.target.value)} required />
          <Input label={ed.outType === 'workshop' ? 'رقم أمر العمل *' : 'رقم الفاتورة *'} dir="ltr" value={ed.invNo} onChange={(e) => ed.setInvNo(e.target.value)} required />
          <Input label="التاريخ *" type="date" value={ed.date} onChange={(e) => ed.setDate(e.target.value)} required />
          <Select label={isPart ? 'الصنف (ثابت)' : 'الصنف *'} value={ed.boardId} disabled={isPart} onChange={(e) => ed.setBoardId(e.target.value)}>{boards.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.skuCode})</option>)}</Select>
          <Select label="نوع الصرف" value={ed.outType} onChange={(e) => ed.setOutType(e.target.value as OutType)}><option value="sale">بيع لعميل</option><option value="workshop">صرف للورشة</option></Select>
          <Select label={ed.outType === 'workshop' ? 'الورشة المستلمة *' : 'العميل / المشروع *'} value={ed.partyId} onChange={(e) => ed.setPartyId(e.target.value)}><option value="">اختر الجهة...</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
        </div>
      </div>
      <div className={styles.sec}>
        <span className={styles.secTitle}>الكمية والمقاس</span>
        <div className={styles.grid2}>
          {ed.isMeters ? (
            <Input label="الطول المصروف (متر) *" type="number" step="0.1" min={0.1} value={ed.meters} onChange={(e) => ed.onMetersChange(e.target.value)} required />
          ) : isPart ? (
            <>
              <Select label="نوع القص" value={ed.cutMode} onChange={(e) => ed.setCutMode(e.target.value as CutMode)}><option value="1d">قص طولي</option><option value="2d">قص مساحة (طول × عرض)</option></Select>
              <Input label="الطول (سم) *" type="number" step="0.5" min={1} value={ed.cutL} onChange={(e) => ed.setCutL(e.target.value)} required />
              {ed.cutMode === '2d' && <Input label="العرض (سم) *" type="number" step="0.5" min={1} value={ed.cutW} onChange={(e) => ed.setCutW(e.target.value)} required />}
            </>
          ) : (
            <Input label="الكمية (لوح) *" type="number" min={1} value={ed.qty} onChange={(e) => ed.onQtyChange(e.target.value)} required />
          )}
        </div>
      </div>
      <div className={`${styles.sec} ${ed.invalidFin ? styles.secWarn : styles.secFin}`}>
        <span className={styles.secTitle}>التسعير والإجمالي</span>
        <div className={styles.grid2}>
          <Input label={ed.isMeters ? 'سعر المتر (ر.س) *' : isPart ? 'سعر القطعة (ر.س) *' : 'سعر اللوح (ر.س) *'} type="number" step="0.01" min={0.01} value={ed.unitPrice} onChange={(e) => ed.onUnitChange(e.target.value)} required />
          <Input label="الإجمالي (ر.س) *" type="number" step="0.01" min={0.01} value={ed.totalPrice} onChange={(e) => ed.setTotalPrice(e.target.value)} required />
        </div>
      </div>
    </>
  );
}
