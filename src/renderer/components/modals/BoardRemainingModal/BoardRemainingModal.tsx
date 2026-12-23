import { Maximize2, Ruler } from 'lucide-react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import { calcBoardRemaining } from '../../../utils/calcBoardRemaining';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { Modal } from '../../common/Modal/Modal';
import { SlabSvgSurface } from '../../common/SlabSvgSurface/SlabSvgSurface';
import { PieceFitEstimator } from './PieceFitEstimator';
import styles from './BoardRemainingModal.module.css';

interface BoardRemainingModalProps {
  board: BoardWithStock | null;
  onClose: () => void;
}

export function BoardRemainingModal({ board, onClose }: BoardRemainingModalProps) {
  const b = board ? calcBoardRemaining(board) : null;
  return (
    <Modal open={Boolean(board)} title={board ? `حاسبة الطول والمساحة المتبقية — ${board.name}` : ''} wide onClose={onClose}>
      {board && b && (
        <div className={styles.wrap}>
          <div className={styles.slabHead}>
            <div className={styles.swatch}><SlabSvgSurface color={board.color} height={54} /></div>
            <div className={styles.sMeta}>
              <div className={styles.sTitle}><strong>{board.name}</strong><code dir="ltr">{board.skuCode}</code></div>
              <span>مقاس اللوح: <span className="num">{board.lengthCm}×{board.widthCm}×{board.thicknessCm}</span> سم • يكافئ <strong><span className="num">{b.equivalentBoards}</span> لوح</strong> • أطول قطعة: <strong><span className="num">{b.longestAvailableCm}</span> سم</strong></span>
            </div>
          </div>
          <div className={styles.heroes}>
            <div className={`${styles.hero} ${styles.lime}`}>
              <span className={styles.hLbl}><Ruler size={14} /> إجمالي الطول المتبقي (1D)</span>
              <strong><span className="num">{b.totalLengthM}</span> م</strong>
              <small><span className="num">{b.wholeLengthM}</span> م كامل + <span className="num">{b.partialLengthM}</span> م بواقي</small>
            </div>
            <div className={`${styles.hero} ${styles.ok}`}>
              <span className={styles.hLbl}><Maximize2 size={14} /> إجمالي المساحة المتبقية (2D)</span>
              <strong><span className="num">{b.totalAreaSqm}</span> م²</strong>
              <small><span className="num">{b.wholeAreaSqm}</span> م² كامل + <span className="num">{b.partialAreaSqm}</span> م² بواقي • {formatCompactCurrency(b.totalValue)}</small>
            </div>
          </div>
          <div className={styles.barWrap}>
            <div className={styles.barLabels}><span>ألواح كاملة ({board.wholeQty}): <span className="num">{b.wholePct}%</span></span><span>بواقي ({board.partialCount}): <span className="num">{b.partialPct}%</span></span></div>
            <div className={styles.bar}><span className={styles.bWhole} style={{ width: `${b.wholePct}%` }} /><span className={styles.bPart} style={{ width: `${b.partialPct}%` }} /></div>
          </div>
          <PieceFitEstimator board={board} />
          {b.remnants.length > 0 && (
            <div className={styles.remList}><span className={styles.remTitle}>تفصيل البواقي المتاحة (<span className="num">{b.remnants.length}</span>):</span>{b.remnants.map((r) => <div key={r.piece.id} className={styles.remRow}><code dir="ltr">{r.piece.pieceCode}</code><span><span className="num">{r.piece.remainingLengthCm}×{r.piece.remainingWidthCm}</span> سم</span><span><span className="num">{r.lengthM}</span> م • <span className="num">{r.areaSqm}</span> م²</span><span className={styles.pct}><span className="num">{r.pctOfBoard}%</span></span></div>)}</div>
          )}
        </div>
      )}
    </Modal>
  );
}
