import { AlertTriangle, CheckCircle2, Layers } from 'lucide-react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import type { OutType } from '../../../../shared/types/movements';
import { Button } from '../../../components/common/Button/Button';
import { buildSurfacePattern } from '../../../utils/buildSurfacePattern';
import { formatCurrency } from '../../../utils/formatCurrency';
import styles from './DispatchOrderSummary.module.css';

interface DispatchOrderSummaryProps {
  board: BoardWithStock | null; clientName: string; outType: OutType;
  qty: number; unitPrice: number; submitting: boolean; readOnly: boolean;
}

export function DispatchOrderSummary({ board, clientName, outType, qty, unitPrice, submitting, readOnly }: DispatchOrderSummaryProps) {
  const afterQty = board ? board.wholeQty - qty : 0;
  const total = qty * unitPrice;
  const costTotal = board ? qty * board.defaultCost : 0;
  const profit = total - costTotal;
  const marginPct = total > 0 ? Math.round((profit / total) * 1000) / 10 : 0;
  const over = Boolean(board && afterQty < 0);
  const low = Boolean(board && !over && afterQty <= board.reorderLevel);
  return (
    <aside className={styles.panel}>
      <h4 className={styles.h}>ملخص أمر {outType === 'workshop' ? 'صرف الورشة' : 'البيع المباشر'}</h4>
      {!board ? (
        <div className={styles.empty}><Layers size={28} /><strong>اختر صنفاً للمعاينة الحية</strong><span>سيظهر مظهر اللوح، الرصيد المتبقي، وإجمالي الفاتورة هنا فوراً.</span></div>
      ) : (
        <>
          <div className={styles.slab}>
            <div className={styles.swatch} style={buildSurfacePattern(board.color)} />
            <div className={styles.slabInfo}><strong>{board.name}</strong><small dir="ltr">{board.skuCode}</small><span><span className="num">{board.lengthCm}×{board.widthCm}×{board.thicknessCm}</span> سم</span></div>
          </div>
          <div className={`${styles.stockBox} ${over ? styles.err : low ? styles.warn : styles.ok}`}>
            <div className={styles.sRow}><span>الرصيد الحالي</span><strong><span className="num">{board.wholeQty}</span> لوح</strong></div>
            <div className={styles.sRow}><span>بعد الصرف</span><strong><span className="num">{afterQty}</span> لوح</strong></div>
            <p className={styles.sNote}>{over ? <><AlertTriangle size={13} />الكمية المطلوبة أكبر من المتاح بالمخزون!</> : low ? <><AlertTriangle size={13} />سينخفض الرصيد لحد إعادة الطلب ({board.reorderLevel})</> : <><CheckCircle2 size={13} />الرصيد كافٍ وآمن بعد هذه العملية</>}</p>
          </div>
          <div className={styles.bill}>
            {clientName && <div className={styles.bRow}><span>الجهة</span><strong>{clientName}</strong></div>}
            <div className={styles.bRow}><span>سعر اللوح × الكمية</span><strong><span className="num">{formatCurrency(unitPrice)}</span> × <span className="num">{qty}</span></strong></div>
            <div className={`${styles.bRow} ${styles.total}`}><span>الإجمالي</span><strong><span className="num">{formatCurrency(total)}</span></strong></div>
            {outType === 'sale' && <div className={styles.bRow}><span>الربح التقديري</span><strong className={profit >= 0 ? styles.okTxt : styles.errTxt}><span className="num">{formatCurrency(profit)}</span> (<span className="num">{marginPct}%</span>)</strong></div>}
          </div>
        </>
      )}
      <Button type="submit" size="lg" className={styles.submit} disabled={readOnly || submitting || !board || qty <= 0 || over}>
        {submitting ? 'جاري التسجيل...' : outType === 'workshop' ? 'تأكيد صرف الورشة' : 'تأكيد البيع وإصدار الحركة'}
      </Button>
    </aside>
  );
}
