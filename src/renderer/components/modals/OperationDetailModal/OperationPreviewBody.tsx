import { Pencil, Trash2, UserCheck } from 'lucide-react';
import type { OperationTarget } from '../../../../shared/types/movements';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDate } from '../../../utils/formatDate';
import { Badge } from '../../common/Badge/Badge';
import { Button } from '../../common/Button/Button';
import styles from './OperationPreviewBody.module.css';

interface OperationPreviewBodyProps {
  target: OperationTarget; canEdit: boolean; confirmDel: boolean; busyDel: boolean;
  onAskDel: (v: boolean) => void; onDelete: () => void; onEdit: () => void; onClose: () => void;
}

export function OperationPreviewBody(p: OperationPreviewBodyProps) {
  const isIn = p.target.kind === 'in'; const r = p.target.record;
  const rIn = p.target.kind === 'in' ? p.target.record : null; const rOut = p.target.kind === 'out' ? p.target.record : null;
  const grp = p.target.kind === 'in' && p.target.groupRecords && p.target.groupRecords.length > 0 ? p.target.groupRecords : rIn ? [rIn] : [];
  const totQty = isIn ? grp.reduce((s, x) => s + x.qty, 0) : r.qty;
  const totMeters = isIn ? Number(grp.reduce((s, x) => s + (x.metersQty ?? 0), 0).toFixed(2)) : rOut?.metersQty ?? 0;
  const totVal = isIn ? grp.reduce((s, x) => s + x.totalCost, 0) : rOut!.totalPrice;
  const outModeAr = rOut?.cutMode === 'meters' ? 'صرف بالمتر' : rOut?.isPartial ? (rOut.cutMode === '2d' ? 'قص مساحة' : 'قص طولي') : rOut?.outType === 'workshop' ? 'صرف للورشة' : 'منصرف كامل';
  return (
    <div className={styles.wrap}>
      <div className={styles.topRow}><Badge tone={isIn ? 'ok' : rOut?.isPartial ? 'info' : 'lime'}>{isIn ? (grp.length > 1 ? `وارد موحد (${grp.length} ألوان)` : 'وارد للمخزون') : outModeAr}</Badge><code className={styles.code} dir="ltr">{r.movementCode.replace(/-\d+$/, '')}</code>{(isIn ? rIn!.invoiceNumber : rOut!.invoiceOrWoNumber) && <code className={styles.code} dir="ltr">{isIn ? rIn!.invoiceNumber : rOut!.invoiceOrWoNumber}</code>}<span className={styles.date}>{formatDate(r.movementDate)}</span></div>
      <div className={styles.actor}><span className={styles.aIc}><UserCheck size={16} /></span><div><span className={styles.aLbl}>نفّذ العملية</span><strong>{r.createdByName || 'النظام'}</strong></div><span className={styles.aTime}>{formatDate(r.createdAt)}</span></div>
      {isIn && grp.length > 1 && <div className={styles.varList}>{grp.map((ln) => <div key={ln.id} className={styles.varRow}><span className={styles.vName}><i className={styles.vDot} style={{ background: ln.variantHex ?? '#9ca3af' }} />{ln.variantName || 'أساسي'}</span><span className="num">+{ln.qty} لوح ({ln.metersQty ?? 0} م)</span><strong className="num">{formatCurrency(ln.totalCost)}</strong></div>)}</div>}
      <div className={styles.grid}>
        <div className={styles.cell}><span>الصنف</span><strong>{r.boardName}{!isIn && r.variantName ? ` (${r.variantName})` : grp.length === 1 && r.variantName ? ` (${r.variantName})` : ''}</strong><code dir="ltr">{r.boardSku}</code></div>
        <div className={styles.cell}><span>{isIn ? 'المورد' : 'العميل / المشروع'}</span><strong>{isIn ? rIn!.supplierName : rOut!.clientName}</strong></div>
        <div className={styles.cell}><span>الكمية / الطول</span><strong>{rOut?.cutMode === 'meters' ? <><span className="num">{rOut.metersQty ?? Number(((rOut.cutLengthCm ?? 0) / 100).toFixed(2))}</span> م</> : rOut?.isPartial ? <><span className="num">{rOut.cutWidthCm ? `${rOut.cutLengthCm ?? 0}×${rOut.cutWidthCm}` : `${rOut.cutLengthCm ?? 0}`}</span> سم</> : <><span className="num">{totQty}</span> لوح{totMeters ? ` (${totMeters} م)` : ''}</>}</strong></div>
        <div className={styles.cell}><span>رقم الفاتورة</span><strong dir="ltr">{(isIn ? rIn!.invoiceNumber : rOut!.invoiceOrWoNumber) || '—'}</strong></div>
        <div className={styles.cell}><span>{isIn ? 'تكلفة اللوح / البيع' : 'سعر الوحدة'}</span><strong>{isIn ? <><span className="num">{formatCurrency(rIn!.cost)}</span> • <span className="num">{formatCurrency(rIn!.sellingPrice)}</span></> : <span className="num">{formatCurrency(rOut!.unitPrice)}</span>}</strong></div>
        <div className={styles.cell}><span>الإجمالي</span><strong className={styles.val}><span className="num">{formatCurrency(totVal)}</span></strong></div>
        <div className={styles.cell}><span>{isIn ? 'سعر المتر الطولي' : 'نوع الصرف'}</span><strong>{isIn ? <><span className="num">{rIn!.pricePerMeter1d ? formatCurrency(rIn!.pricePerMeter1d) : '—'}</span>{rIn!.pricePerSqm2d ? <small className={styles.sub2d}> • سعر المتر²: {formatCurrency(rIn!.pricePerSqm2d)}</small> : null}</> : (rOut!.outType === 'workshop' ? 'صرف للورشة (أمر عمل)' : 'بيع مباشر لعميل')}</strong></div>
        <div className={styles.cell}><span>{isIn ? 'التشغيلة' : 'العملية'}</span><strong>{isIn ? (rIn!.batchNumber || '—') : outModeAr}</strong></div>
      </div>
      {r.notes && <div className={styles.notes}><span>ملاحظات:</span> {r.notes}</div>}
      <div className={styles.foot}>{p.canEdit && (p.confirmDel ? <div className={styles.delRow}><span>{grp.length > 1 ? `حذف الفاتورة (${grp.length} ألوان) وعكس المخزون؟` : 'حذف نهائي وعكس المخزون؟'}</span><Button variant="danger" size="sm" disabled={p.busyDel} onClick={p.onDelete}>{p.busyDel ? '...' : 'تأكيد الحذف'}</Button><Button variant="ghost" size="sm" onClick={() => p.onAskDel(false)}>تراجع</Button></div> : <Button variant="ghost" size="sm" className={styles.delBtn} onClick={() => p.onAskDel(true)}><Trash2 size={14} /><span>{grp.length > 1 ? 'حذف الفاتورة كاملة' : 'حذف العملية'}</span></Button>)}<div className={styles.rightBtns}><Button variant="ghost" size="sm" onClick={p.onClose}>إغلاق</Button>{p.canEdit && <Button size="sm" onClick={p.onEdit}><Pencil size={14} /><span>تعديل كامل</span></Button>}</div></div>
    </div>
  );
}
