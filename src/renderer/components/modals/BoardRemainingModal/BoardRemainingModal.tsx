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
  const vars = board?.variants ?? [];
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
              <span className={styles.hLbl}><Ruler size={14} /> إجمالي الطول المتبقي</span>
              <strong><span className="num">{b.totalLengthM}</span> م</strong>
              <small>طول اللوح: <span className="num">{b.singleLengthM}</span> م • يكافئ <span className="num">{b.equivalentBoards}</span> لوح</small>
            </div>
            <div className={`${styles.hero} ${styles.ok}`}>
              <span className={styles.hLbl}><Maximize2 size={14} /> القيمة والأمتار المربعة</span>
              <strong><span className="num">{formatCompactCurrency(b.totalValue)}</span></strong>
              <small>المساحة المكافئة: <span className="num">{b.totalAreaSqm}</span> م² • الألواح الكاملة: <span className="num">{board.wholeQty}</span></small>
            </div>
          </div>
          <PieceFitEstimator board={board} />
          {vars.length > 0 && (
            <div className={styles.remList}><span className={styles.remTitle}>تفصيل الألوان / المتغيرات (<span className="num">{vars.length}</span>):</span>{vars.map((v) => <div key={v.id} className={styles.remRow}><strong>{v.variantName}</strong><span><span className="num">{v.totalMeters}</span> م متبقي</span><span className={styles.pct}><span className="num">{v.wholeBoardsEquiv}</span> لوح كامل{v.remainderMeters > 0 ? ` + ${v.remainderMeters} م` : ''}</span></div>)}</div>
          )}
        </div>
      )}
    </Modal>
  );
}
