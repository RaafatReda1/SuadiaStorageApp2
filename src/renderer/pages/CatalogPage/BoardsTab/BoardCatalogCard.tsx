import { History, Pencil, Ruler, Truck } from 'lucide-react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import { Badge } from '../../../components/common/Badge/Badge';
import { BoardVariantsPreview } from '../../../components/common/BoardVariantsPreview/BoardVariantsPreview';
import { Button } from '../../../components/common/Button/Button';
import { SlabSvgSurface } from '../../../components/common/SlabSvgSurface/SlabSvgSurface';
import { BoardMetricsBox } from './BoardMetricsBox';
import styles from './BoardCatalogCard.module.css';

interface BoardCatalogCardProps {
  board: BoardWithStock; readOnly: boolean;
  onEdit: (b: BoardWithStock) => void; onHistory: (b: BoardWithStock) => void; onCalcRemaining?: (b: BoardWithStock) => void;
}

export function BoardCatalogCard({ board: b, readOnly, onEdit, onHistory, onCalcRemaining }: BoardCatalogCardProps) {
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
        <div className={styles.meta}><span>{b.categoryName}</span><span>•</span><span>طول اللوح: <strong className="num">{Number((b.lengthCm / 100).toFixed(2))} م</strong></span></div>
        <BoardVariantsPreview variants={vars} maxInline={4} />
        {b.supplierName && <span className={styles.sup}><Truck size={11} /><span>{b.supplierName}</span></span>}
        <BoardMetricsBox board={b} />
      </div>
      <div className={styles.foot}>
        {!readOnly && <Button variant="secondary" size="sm" className={styles.fBtn} onClick={() => onEdit(b)}><Pencil size={13} /><span>تعديل</span></Button>}
        {onCalcRemaining && <Button variant="ghost" size="sm" className={styles.fBtn} onClick={() => onCalcRemaining(b)} title="حاسبة الطول والمساحة المتبقية"><Ruler size={13} /><span>المتبقي</span></Button>}
        <Button variant="ghost" size="sm" className={styles.fBtn} onClick={() => onHistory(b)}><History size={13} /><span>السجل</span></Button>
      </div>
    </article>
  );
}
