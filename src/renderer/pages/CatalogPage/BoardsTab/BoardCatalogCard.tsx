import { History, Pencil, Ruler, Truck } from 'lucide-react';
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
  const vars = b.variants ?? [];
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
          <span>{b.categoryName}</span><span>•</span><span>طول اللوح: <strong className="num">{Number((b.lengthCm / 100).toFixed(2))} م</strong></span>
        </div>
        {vars.length > 0 && <div className={styles.vars}>{vars.map((v) => <span key={v.id} className={styles.vPill}><i style={{ background: v.color?.baseHex ?? '#94a3b8' }} />{v.variantName}: <strong className="num">{v.totalMeters} م</strong></span>)}</div>}
        {b.supplierName && <span className={styles.sup}><Truck size={11} /><span>{b.supplierName}</span></span>}
        <div className={styles.metrics}>
          <div className={styles.m}><span>المتبقي إجمالاً</span><strong className={styles.okTxt}><span className="num">{b.totalAvailableMeters1d}</span> م</strong><small><span className="num">{b.wholeQty}</span> لوح كامل</small></div>
          <div className={styles.m}><span>التكلفة / البيع</span><strong title={`${formatCurrency(b.defaultCost)} / ${formatCurrency(b.defaultSellingPrice)}`}><span className="num">{formatCompactCurrency(b.defaultSellingPrice)}</span></strong><small className={styles.okTxt}>هامش <span className="num">{marginPct}%</span></small></div>
          <div className={styles.m}><span>سعر المتر</span><strong><span className="num">{b.pricePerMeter1d ? formatCompactCurrency(b.pricePerMeter1d) : '—'}</span></strong><small>{vars.length} لون</small></div>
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
