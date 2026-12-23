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

export function BoardRackCard({ board: b, onSelectWhole, onSelectPiece, onCalcRemaining }: BoardRackCardProps) {
  const tone = b.status === 'متوفر' ? 'ok' : b.status === 'نفذ' ? 'err' : 'warn';
  const patLabel = getPatternLabelAr(b.color);
  const canOpen = b.wholeQty > 0;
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
        <div className={styles.spec}><span>المتوفر</span><strong><span className="num">{b.wholeQty}</span> لوح</strong></div>
        <div className={styles.spec}><span>المقاس (سم)</span><strong><span className="num">{b.lengthCm}×{b.widthCm}</span> <small>×{b.thicknessCm}</small></strong></div>
        <div className={styles.spec}><span>سعر اللوح</span><strong title={formatCurrency(b.defaultSellingPrice)}><span className="num">{formatCompactCurrency(b.defaultSellingPrice)}</span></strong></div>
      </div>
      <div className={styles.remBox}>
        {b.partialPieces.length > 0 ? (
          <><span className={styles.remLbl}>بواقي جاهزة (<span className="num">{b.partialPieces.length}</span>):</span><div className={styles.remList}>{b.partialPieces.map((p) => <button key={p.id} type="button" className={styles.remChip} onClick={() => onSelectPiece(b, p)}><span className="num">{p.remainingLengthCm}×{p.remainingWidthCm}</span> سم</button>)}</div></>
        ) : <span className={styles.noRem}>لا توجد بواقي مقصوصة حالياً</span>}
      </div>
      <div className={styles.remStrip}>
        <span>المتبقي: <strong><span className="num">{b.totalAvailableMeters1d}</span> م</strong> • <strong><span className="num">{b.totalAvailableSqm}</span> م²</strong></span>
        {onCalcRemaining && <button type="button" className={styles.calcBtn} onClick={() => onCalcRemaining(b)} title="حاسبة المتبقي من هذا اللوح"><Ruler size={12} /><span>حاسبة</span></button>}
      </div>
      <button type="button" className={`${styles.cta} ${!canOpen ? styles.ctaMuted : ''}`} onClick={() => onSelectWhole(b)}>
        <Scissors size={14} /><span>{canOpen ? 'فتح استوديو القص والمعاينة' : 'معاينة اللوح'}</span>
      </button>
    </article>
  );
}
