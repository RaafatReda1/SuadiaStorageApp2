import { ArrowUpFromLine, Hammer, PackageCheck, Scissors, Wallet } from 'lucide-react';
import type { StockOutRecord } from '../../../../shared/types/movements';
import { Button } from '../../../components/common/Button/Button';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatCurrency } from '../../../utils/formatCurrency';
import styles from './StockOutHeroHeader.module.css';

interface StockOutHeroHeaderProps {
  records: StockOutRecord[];
  onOpenExplorer: () => void;
}

export function StockOutHeroHeader({ records, onOpenExplorer }: StockOutHeroHeaderProps) {
  const totalSales = records.reduce((s, r) => s + r.totalPrice, 0);
  const wholeQty = records.filter((r) => !r.isPartial).reduce((s, r) => s + r.qty, 0);
  const cutCount = records.filter((r) => r.isPartial).length;
  const workshopCount = records.filter((r) => r.outType === 'workshop').length;
  return (
    <section className={styles.wrap}>
      <div className={styles.top}>
        <div className={styles.tBlock}>
          <div className={styles.tRow}>
            <span className={styles.hIc}><ArrowUpFromLine size={19} /></span>
            <h2 className={styles.title}>حركة المنصرف والمبيعات</h2>
          </div>
          <p className={styles.sub}>صرف سريع للألواح الكاملة مع معاينة حية للمخزون والربح، أو افتح استوديو القص لتقطيع 1D/2D.</p>
        </div>
        <div data-tour="stockout-cut-banner" className={styles.cutCta}>
          <div className={styles.cutText}><strong>تريد قص جزء من لوح مرئياً؟</strong><span>معاينة حية للقص وحفظ الأمتار أو القطع المتبقية في المخزون</span></div>
          <Button size="sm" onClick={onOpenExplorer}><Scissors size={15} /><span>فتح استوديو القص المرئي</span></Button>
        </div>
      </div>
      <div className={styles.kpis}>
        <div className={`${styles.tile} ${styles.lime}`}><span className={styles.ic}><Wallet size={17} /></span><div className={styles.meta}><span className={styles.lbl}>إجمالي المنصرف</span><strong className={styles.val} title={formatCurrency(totalSales)}><span className="num">{formatCompactCurrency(totalSales)}</span></strong><small>{records.length} حركة مسجلة</small></div></div>
        <div className={`${styles.tile} ${styles.ok}`}><span className={styles.ic}><PackageCheck size={17} /></span><div className={styles.meta}><span className={styles.lbl}>ألواح كاملة منصرفة</span><strong className={styles.val}><span className="num">{wholeQty}</span> لوح</strong><small>صرف مباشر من الرصيد</small></div></div>
        <div className={`${styles.tile} ${styles.info}`}><span className={styles.ic}><Scissors size={17} /></span><div className={styles.meta}><span className={styles.lbl}>عمليات القص الجزئي</span><strong className={styles.val}><span className="num">{cutCount}</span> قص</strong><small>قص طولي 1D أو مساحة 2D</small></div></div>
        <div className={`${styles.tile} ${styles.warn}`}><span className={styles.ic}><Hammer size={17} /></span><div className={styles.meta}><span className={styles.lbl}>صرف للورشة</span><strong className={styles.val}><span className="num">{workshopCount}</span> أمر</strong><small>أوامر تصنيع داخلية</small></div></div>
      </div>
    </section>
  );
}
