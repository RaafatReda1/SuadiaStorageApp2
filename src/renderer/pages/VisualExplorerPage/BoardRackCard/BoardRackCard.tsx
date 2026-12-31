import { Ruler, Scissors } from 'lucide-react';
import type { BoardPiece, BoardWithStock } from '../../../../shared/types/inventory';
import { Badge } from '../../../components/common/Badge/Badge';
import { BoardVariantsPreview } from '../../../components/common/BoardVariantsPreview/BoardVariantsPreview';
import { SlabSvgSurface } from '../../../components/common/SlabSvgSurface/SlabSvgSurface';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatCompactNumber } from '../../../utils/formatCompactNumber';
import { formatCurrency } from '../../../utils/formatCurrency';
import { getPatternLabelAr } from '../../../utils/patternCatalog';
import styles from './BoardRackCard.module.css';

interface BoardRackCardProps {
  board: BoardWithStock; onSelectWhole: (board: BoardWithStock) => void;
  onSelectPiece: (board: BoardWithStock, piece: BoardPiece) => void; onCalcRemaining?: (board: BoardWithStock) => void;
}

export function BoardRackCard({ board: b, onSelectWhole, onCalcRemaining }: BoardRackCardProps) {
  const tone = b.status === 'متوفر' ? 'ok' : b.status === 'نفذ' ? 'err' : 'warn';
  const m = b.lengthCm > 0 ? b.lengthCm / 100 : 3.6;
  const sellM = b.pricePerMeter1d && b.pricePerMeter1d > 0 ? b.pricePerMeter1d : (b.defaultSellingPrice > 0 ? b.defaultSellingPrice / m : 0);
  const canOpen = b.wholeQty > 0, vars = b.variants ?? [];
  return (
    <article className={styles.card}>
      <div className={styles.head}><div className={styles.idRow}><code dir="ltr" className={styles.sku}>{b.skuCode}</code><span className={styles.pat}>{getPatternLabelAr(b.color)}</span></div><Badge tone={tone}>{b.status}</Badge></div>
      <h3 className={styles.name}>{b.name}</h3>
      <button type="button" className={styles.stage} onClick={() => onSelectWhole(b)} title="اضغط لفتح استوديو القص والمعاينة">
        {b.wholeQty > 1 && <span className={styles.stack} aria-hidden="true" />}
        <div className={styles.slab}><SlabSvgSurface color={b.color} height={92} /></div>
      </button>
      <div className={styles.specs}>
        <div className={styles.spec}><span>المتبقي</span><strong title={`${b.totalAvailableMeters1d} م`}><span className="num">{formatCompactNumber(b.totalAvailableMeters1d)}</span> م</strong></div>
        <div className={styles.spec}><span>سعر بيع المتر</span><strong title={sellM > 0 ? formatCurrency(sellM) : 'غير مسعّر'}><span className="num">{sellM > 0 ? formatCompactCurrency(sellM) : '—'}</span></strong></div>
        <div className={styles.spec}><span>سعر بيع اللوح</span><strong title={b.defaultSellingPrice > 0 ? formatCurrency(b.defaultSellingPrice) : 'غير مسعّر'}><span className="num">{b.defaultSellingPrice > 0 ? formatCompactCurrency(b.defaultSellingPrice) : '—'}</span></strong></div>
      </div>
      <div className={styles.remBox}><span className={styles.remLbl}>الألوان المتوفرة (<span className="num">{vars.length}</span>):</span><BoardVariantsPreview variants={vars} maxInline={4} /></div>
      <div className={styles.remStrip}>
        <span>ألواح مكافئة: <strong><span className="num">{b.wholeQty}</span> لوح</strong></span>
        {onCalcRemaining && <button type="button" className={styles.calcBtn} onClick={() => onCalcRemaining(b)} title="حاسبة المتبقي من هذا اللوح"><Ruler size={12} /><span>حاسبة</span></button>}
      </div>
      <button type="button" className={`${styles.cta} ${!canOpen ? styles.ctaMuted : ''}`} onClick={() => onSelectWhole(b)}><Scissors size={14} /><span>{canOpen ? 'فتح استوديو القص والمعاينة' : 'معاينة اللوح'}</span></button>
    </article>
  );
}
