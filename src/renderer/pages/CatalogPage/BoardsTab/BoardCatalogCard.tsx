import { History, Pencil, Ruler, Scissors, Truck } from 'lucide-react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import { Badge } from '../../../components/common/Badge/Badge';
import { Button } from '../../../components/common/Button/Button';
import { SlabSvgSurface } from '../../../components/common/SlabSvgSurface/SlabSvgSurface';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatCurrency } from '../../../utils/formatCurrency';
import styles from './BoardCatalogCard.module.css';

interface BoardCatalogCardProps {
  board: BoardWithStock; readOnly: boolean;
  onEdit: (b: BoardWithStock) => void; onHistory: (b: BoardWithStock) => void; onCalcRemaining?: (b: BoardWithStock) => void;
}

export function BoardCatalogCard({ board: b, readOnly, onEdit, onHistory, onCalcRemaining }: BoardCatalogCardProps) {
  const marginPct = b.defaultSellingPrice > 0 ? Math.round(((b.defaultSellingPrice - b.defaultCost) / b.defaultSellingPrice) * 100) : 0;
  const tone = b.status === 'متوفر' ? 'ok' : b.status === 'نفذ' ? 'err' : 'warn';
  const matAr = b.materialType === 'wood' ? 'خشب' : b.materialType === 'marble' ? 'رخام' : 'أخرى';
  return (
    <article className={styles.card}>
      <div className={styles.banner}>
        <SlabSvgSurface color={b.color} height={74} />
        <code dir="ltr" className={styles.sku}>{b.skuCode}</code>
        <div className={styles.badgePos}><Badge tone={tone}>{b.status}</Badge></div>
      </div>
      <div className={styles.body}>
        <div className={styles.titleRow}><strong className={styles.name}>{b.name}</strong><span className={styles.mat}>{matAr}</span></div>
        <div className={styles.meta}>
          <span>{b.categoryName}</span><span>•</span><span><span className="num">{b.lengthCm}×{b.widthCm}×{b.thicknessCm}</span> سم</span>
        </div>
        {b.supplierName && <span className={styles.sup}><Truck size={11} /><span>{b.supplierName}</span></span>}
        <div className={styles.metrics}>
          <div className={styles.m}><span>المخزون</span><strong><span className="num">{b.wholeQty}</span> لوح</strong>{b.partialCount > 0 && <small className={styles.cutTxt}><Scissors size={10} /> <span className="num">{b.partialCount}</span> بواقي</small>}</div>
          <div className={styles.m}><span>التكلفة / البيع</span><strong title={`${formatCurrency(b.defaultCost)} / ${formatCurrency(b.defaultSellingPrice)}`}><span className="num">{formatCompactCurrency(b.defaultSellingPrice)}</span></strong><small className={styles.okTxt}>هامش <span className="num">{marginPct}%</span></small></div>
          <div className={styles.m}><span>القص (1D / 2D)</span><strong><span className="num">{b.pricePerMeter1d ? formatCompactCurrency(b.pricePerMeter1d) : '—'}</span></strong><small>م²: <span className="num">{b.pricePerSqm2d ? formatCompactCurrency(b.pricePerSqm2d) : '—'}</span></small></div>
        </div>
      </div>
      <div className={styles.foot}>
        {!readOnly && <Button variant="secondary" size="sm" className={styles.fBtn} onClick={() => onEdit(b)}><Pencil size={13} /><span>تعديل</span></Button>}
        {onCalcRemaining && <Button variant="ghost" size="sm" className={styles.fBtn} onClick={() => onCalcRemaining(b)} title="حاسبة الطول والمساحة المتبقية"><Ruler size={13} /><span>المتبقي</span></Button>}
        <Button variant="ghost" size="sm" className={styles.fBtn} onClick={() => onHistory(b)}><History size={13} /><span>السجل</span></Button>
      </div>
    </article>
  );
}
