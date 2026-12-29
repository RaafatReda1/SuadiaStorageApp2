import { AlertTriangle, CheckCircle2, Layers } from 'lucide-react';
import type { BoardVariantStock, BoardWithStock } from '../../../../shared/types/inventory';
import type { OutType } from '../../../../shared/types/movements';
import { Button } from '../../../components/common/Button/Button';
import { buildSurfacePattern } from '../../../utils/buildSurfacePattern';
import { formatCurrency } from '../../../utils/formatCurrency';
import styles from './DispatchOrderSummary.module.css';

interface DispatchOrderSummaryProps {
  board: BoardWithStock | null; variant: BoardVariantStock | null; unitMode: 'meters' | 'whole';
  clientName: string; outType: OutType; qty: number; unitPrice: number; submitting: boolean; readOnly: boolean;
}
export function DispatchOrderSummary({ board, variant, unitMode, clientName, outType, qty, unitPrice, submitting, readOnly }: DispatchOrderSummaryProps) {
  const singleM = board && board.lengthCm > 0 ? board.lengthCm / 100 : 1;
  const dedM = unitMode === 'meters' ? qty : Number((qty * singleM).toFixed(2));
  const curVarM = variant ? variant.totalMeters : board ? board.totalAvailableMeters1d : 0;
  const afterVarM = Number((curVarM - dedM).toFixed(2)), afterBoardM = board ? Number((board.totalAvailableMeters1d - dedM).toFixed(2)) : 0;
  const total = Number((qty * unitPrice).toFixed(2)), profit = Number((total - (board ? (dedM / singleM) * board.defaultCost : 0)).toFixed(2));
  const marginPct = total > 0 ? Math.round((profit / total) * 1000) / 10 : 0, over = Boolean(board && afterVarM < -0.001);
  return (
    <aside className={styles.panel}>
      <h4 className={styles.h}>ملخص أمر {outType === 'workshop' ? 'صرف الورشة' : 'البيع المباشر'}</h4>
      {!board ? (
        <div className={styles.empty}><Layers size={28} /><strong>اختر صنفاً ولوناً للمعاينة الحية</strong><span>سيظهر رصيد الأمتار المتبقي للصنف واللون هنا فوراً.</span></div>
      ) : (
        <>
          <div className={styles.slab}><div className={styles.swatch} style={buildSurfacePattern(variant?.color ?? board.color)} /><div className={styles.slabInfo}><strong>{board.name}</strong><small>{variant ? `اللون: ${variant.variantName} • ` : ''}<span dir="ltr">{board.skuCode}</span></small><span>طول اللوح: <span className="num">{singleM}</span> م</span></div></div>
          <div className={`${styles.stockBox} ${over ? styles.err : styles.ok}`}>
            <div className={styles.sRow}><span>إجمالي الصنف</span><strong><span className="num">{board.totalAvailableMeters1d} م</span> ← <span className="num">{afterBoardM} م</span></strong></div>
            {variant && <div className={styles.sRow}><span>رصيد «{variant.variantName}»</span><strong><span className="num">{curVarM} م</span> ← <span className="num">{afterVarM} م</span></strong></div>}
            <p className={styles.sNote}>{over ? <><AlertTriangle size={13} />الطول المطلوب ({dedM} م) أكبر من المتاح ({curVarM} م)</> : <><CheckCircle2 size={13} />سيُخصم {dedM} م من الرصيد فوراً</>}</p>
          </div>
          <div className={styles.bill}>
            {clientName && <div className={styles.bRow}><span>الجهة</span><strong>{clientName}</strong></div>}
            <div className={styles.bRow}><span>{unitMode === 'meters' ? 'الأمتار × السعر' : 'الألواح × السعر'}</span><strong><span className="num">{qty}</span> × <span className="num">{formatCurrency(unitPrice)}</span></strong></div>
            <div className={`${styles.bRow} ${styles.total}`}><span>الإجمالي</span><strong><span className="num">{formatCurrency(total)}</span></strong></div>
            {outType === 'sale' && <div className={styles.bRow}><span>الربح التقديري</span><strong className={profit >= 0 ? styles.okTxt : styles.errTxt}><span className="num">{formatCurrency(profit)}</span> (<span className="num">{marginPct}%</span>)</strong></div>}
          </div>
        </>
      )}
      <Button type="submit" size="lg" className={styles.submit} disabled={readOnly || submitting || !board || qty <= 0 || over}>{submitting ? 'جاري التسجيل...' : outType === 'workshop' ? 'تأكيد صرف الورشة' : 'تأكيد الصرف وحفظ الرصيد'}</Button>
    </aside>
  );
}
