import type { BoardWithStock, Supplier } from '../../../../shared/types/inventory';
import { Input } from '../../common/Input/Input';
import { Select } from '../../common/Select/Select';
import type { useOperationEditor } from './useOperationEditor';
import styles from './OperationEditForm.module.css';

export function StockInEditFields({ ed, boards, suppliers }: { ed: ReturnType<typeof useOperationEditor>; boards: BoardWithStock[]; suppliers: Supplier[]; }) {
  const mPerBoard = (ed.activeBoard?.lengthCm ?? 300) / 100;
  return (
    <>
      <div className={styles.sec}>
        <span className={styles.secTitle}>بيانات المستند والمورد</span>
        <div className={styles.grid3}>
          {!ed.grp && <Input label="كود الحركة *" dir="ltr" value={ed.code} onChange={(e) => ed.setCode(e.target.value)} required />}
          <Input label="رقم الفاتورة *" dir="ltr" value={ed.invNo} onChange={(e) => ed.setInvNo(e.target.value)} required />
          <Input label="رقم التشغيلة *" dir="ltr" value={ed.batch} onChange={(e) => ed.setBatch(e.target.value)} required />
          <Input label="التاريخ *" type="date" value={ed.date} onChange={(e) => ed.setDate(e.target.value)} required />
          <Select label="الصنف *" value={ed.boardId} disabled={Boolean(ed.grp)} onChange={(e) => ed.setBoardId(e.target.value)}>{boards.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.skuCode})</option>)}</Select>
          <Select label="المورد *" value={ed.partyId} onChange={(e) => ed.setPartyId(e.target.value)}><option value="">اختر المورد...</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
        </div>
      </div>
      {ed.grp ? (
        <div className={styles.sec}>
          <span className={styles.secTitle}>كميات الألوان في الفاتورة (طول اللوح {mPerBoard} م)</span>
          <div className={styles.varGrid}>{ed.grp.map((ln) => { const qv = Number(ed.lineQtys[ln.id] ?? ln.qty) || 0; return <div key={ln.id} className={styles.varCard}><div className={styles.varHead}><i className={styles.dot} style={{ background: ln.variantHex ?? '#9ca3af' }} /><span>{ln.variantName || 'أساسي'}</span></div><Input label={`ألواح (${(qv * mPerBoard).toFixed(1)} م)`} type="number" min={1} value={ed.lineQtys[ln.id] ?? String(ln.qty)} onChange={(e) => ed.onLineQtyChange(ln.id, e.target.value)} required /></div>; })}</div>
        </div>
      ) : (
        <div className={styles.sec}><span className={styles.secTitle}>الكمية الواردة</span><div className={styles.grid2}><Input label={`الكمية (لوح • ${((Number(ed.qty) || 0) * mPerBoard).toFixed(1)} م) *`} type="number" min={1} value={ed.qty} onChange={(e) => ed.onQtyChange(e.target.value)} required /></div></div>
      )}
      <div className={`${styles.sec} ${ed.invalidFin || ed.isLoss ? styles.secWarn : styles.secFin}`}>
        <span className={styles.secTitle}>التسعير والتكلفة</span>
        <div className={styles.grid2}>
          <Input label="تكلفة اللوح (ر.س) *" type="number" step="0.01" min={0.01} value={ed.cost} onChange={(e) => ed.onCostChange(e.target.value)} required />
          <Input label="سعر البيع للوح (ر.س) *" type="number" step="0.01" min={0.01} value={ed.sell} onChange={(e) => ed.setSell(e.target.value)} />
          <Input label="سعر المتر الطولي 1D *" type="number" step="0.01" min={0.01} value={ed.price1d} onChange={(e) => ed.setPrice1d(e.target.value)} placeholder="150" />
          <Input label="الإجمالي (ر.س) *" type="number" step="0.01" min={0.01} value={ed.totalCost} onChange={(e) => ed.setTotalCost(e.target.value)} required />
        </div>
      </div>
    </>
  );
}
