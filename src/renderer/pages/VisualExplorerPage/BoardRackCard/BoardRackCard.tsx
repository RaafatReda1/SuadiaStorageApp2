import { Ruler, Scissors } from 'lucide-react';
import type { BoardPiece, BoardWithStock } from '../../../../shared/types/inventory';
import { Badge } from '../../../components/common/Badge/Badge';
import { SlabSvgSurface } from '../../../components/common/SlabSvgSurface/SlabSvgSurface';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatCurrency } from '../../../utils/formatCurrency';
import { getPatternLabelAr } from '../../../utils/patternCatalog';
import styles from './BoardRackCard.module.css';

interface BoardRackCardProps {
  board: BoardWithStock;
  onSelectWhole: (board: BoardWithStock) => void;
  onSelectPiece: (board: BoardWithStock, piece: BoardPiece) => void;
  onCalcRemaining?: (board: BoardWithStock) => void;
}

export function BoardRackCard({ board: b, onSelectWhole, onCalcRemaining }: BoardRackCardProps) {
  const tone = b.status === 'متوفر' ? 'ok' : b.status === 'نفذ' ? 'err' : 'warn';
  const patLabel = getPatternLabelAr(b.color);
  const canOpen = b.wholeQty > 0;
  const vars = b.variants ?? [];
  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <div className={styles.idRow}><code dir="ltr" className={styles.sku}>{b.skuCode}</code><span className={styles.pat}>{patLabel}</span></div>
        <Badge tone={tone}>{b.status}</Badge>
      </div>
      <h3 className={styles.name}>{b.name}</h3>
      <button type="button" className={styles.stage} onClick={() => onSelectWhole(b)} title="اضغط لفتح استوديو القص والمعاينة">
        {b.wholeQty > 1 && <span className={styles.stack} aria-hidden="true" />}
        <div className={styles.slab}><SlabSvgSurface color={b.color} height={96} /></div>
      </button>
      <div className={styles.specs}>
        <div className={styles.spec}><span>إجمالي المتبقي</span><strong><span className="num">{b.totalAvailableMeters1d}</span> م</strong></div>
        <div className={styles.spec}><span>طول اللوح</span><strong><span className="num">{Number((b.lengthCm / 100).toFixed(2))}</span> م</strong></div>
        <div className={styles.spec}><span>سعر اللوح</span><strong title={formatCurrency(b.defaultSellingPrice)}><span className="num">{formatCompactCurrency(b.defaultSellingPrice)}</span></strong></div>
      </div>
      <div className={styles.remBox}>
        {vars.length > 0 ? (
          <><span className={styles.remLbl}>الألوان المتوفرة (<span className="num">{vars.length}</span>):</span><div className={styles.remList}>{vars.map((v) => <span key={v.id} className={styles.remChip}>{v.variantName}: <span className="num">{v.totalMeters} م</span></span>)}</div></>
        ) : <span className={styles.noRem}>لا توجد متغيرات لونية مسجلة</span>}
      </div>
      <div className={styles.remStrip}>
        <span>ألواح مكافئة: <strong><span className="num">{b.wholeQty}</span> لوح</strong></span>
        {onCalcRemaining && <button type="button" className={styles.calcBtn} onClick={() => onCalcRemaining(b)} title="حاسبة المتبقي من هذا اللوح"><Ruler size={12} /><span>حاسبة</span></button>}
      </div>
      <button type="button" className={`${styles.cta} ${!canOpen ? styles.ctaMuted : ''}`} onClick={() => onSelectWhole(b)}>
        <Scissors size={14} /><span>{canOpen ? 'فتح استوديو القص والمعاينة' : 'معاينة اللوح'}</span>
      </button>
    </article>
  );
}
