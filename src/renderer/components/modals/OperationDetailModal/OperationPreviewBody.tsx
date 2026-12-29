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
  return (
    <div className={styles.wrap}>
      <div className={styles.topRow}><Badge tone={isIn ? 'ok' : rOut?.isPartial ? 'info' : 'lime'}>{isIn ? 'وارد للمخزون' : rOut?.isPartial ? `قص ${rOut.cutMode.toUpperCase()}` : rOut?.outType === 'workshop' ? 'صرف للورشة' : 'منصرف كامل'}</Badge><code className={styles.code} dir="ltr">{r.movementCode}</code><span className={styles.date}>{formatDate(r.movementDate)}</span></div>
      <div className={styles.actor}><span className={styles.aIc}><UserCheck size={16} /></span><div><span className={styles.aLbl}>نفّذ العملية</span><strong>{r.createdByName || 'النظام'}</strong></div><span className={styles.aTime}>{formatDate(r.createdAt)}</span></div>
      <div className={styles.grid}>
        <div className={styles.cell}><span>الصنف</span><strong>{r.boardName}{r.variantName ? ` (${r.variantName})` : ''}</strong><code dir="ltr">{r.boardSku}</code></div>
        <div className={styles.cell}><span>{isIn ? 'المورد' : 'العميل / المشروع'}</span><strong>{isIn ? rIn!.supplierName : rOut!.clientName}</strong></div>
        <div className={styles.cell}><span>الكمية / الطول</span><strong>{rOut?.cutMode === 'meters' ? <><span className="num">{rOut.metersQty ?? Number(((rOut.cutLengthCm ?? 0) / 100).toFixed(2))}</span> م</> : rOut?.isPartial ? <><span className="num">{rOut.cutLengthCm}×{rOut.cutWidthCm}</span> سم</> : <><span className="num">{r.qty}</span> لوح{(isIn ? rIn?.metersQty : rOut?.metersQty) ? ` (${isIn ? rIn?.metersQty : rOut?.metersQty} م)` : ''}</>}</strong></div>
        <div className={styles.cell}><span>رقم الفاتورة</span><strong>{(isIn ? rIn!.invoiceNumber : rOut!.invoiceOrWoNumber) || '—'}</strong></div>
        <div className={styles.cell}><span>{isIn ? 'تكلفة اللوح / البيع' : 'سعر الوحدة'}</span><strong>{isIn ? <><span className="num">{formatCurrency(rIn!.cost)}</span> • <span className="num">{formatCurrency(rIn!.sellingPrice)}</span></> : <span className="num">{formatCurrency(rOut!.unitPrice)}</span>}</strong></div>
        <div className={styles.cell}><span>الإجمالي</span><strong className={styles.val}><span className="num">{formatCurrency(isIn ? rIn!.totalCost : rOut!.totalPrice)}</span></strong></div>
        <div className={styles.cell}><span>{isIn ? 'أسعار القص (1D / 2D)' : 'نوع الصرف'}</span><strong>{isIn ? <><span className="num">{rIn!.pricePerMeter1d ? formatCurrency(rIn!.pricePerMeter1d) : '—'}</span> • <span className="num">{rIn!.pricePerSqm2d ? formatCurrency(rIn!.pricePerSqm2d) : '—'}</span></> : (rOut!.outType === 'workshop' ? 'صرف للورشة (أمر عمل)' : 'بيع مباشر لعميل')}</strong></div>
        <div className={styles.cell}><span>{isIn ? 'التشغيلة' : 'العملية'}</span><strong>{isIn ? (rIn!.batchNumber || '—') : (rOut!.isPartial ? `قص ${rOut!.cutMode.toUpperCase()}` : 'ألواح كاملة')}</strong></div>
      </div>
      {r.notes && <div className={styles.notes}><span>ملاحظات:</span> {r.notes}</div>}
      <div className={styles.foot}>{p.canEdit && (p.confirmDel ? <div className={styles.delRow}><span>حذف نهائي وعكس المخزون؟</span><Button variant="danger" size="sm" disabled={p.busyDel} onClick={p.onDelete}>{p.busyDel ? '...' : 'تأكيد الحذف'}</Button><Button variant="ghost" size="sm" onClick={() => p.onAskDel(false)}>تراجع</Button></div> : <Button variant="ghost" size="sm" className={styles.delBtn} onClick={() => p.onAskDel(true)}><Trash2 size={14} /><span>حذف العملية</span></Button>)}<div className={styles.rightBtns}><Button variant="ghost" size="sm" onClick={p.onClose}>إغلاق</Button>{p.canEdit && <Button size="sm" onClick={p.onEdit}><Pencil size={14} /><span>تعديل كامل</span></Button>}</div></div>
    </div>
  );
}
