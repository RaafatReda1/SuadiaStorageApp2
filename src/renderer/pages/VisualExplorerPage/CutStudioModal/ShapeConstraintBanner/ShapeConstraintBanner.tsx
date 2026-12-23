import { Scissors } from 'lucide-react';
import type { BoardPiece, PieceShapeMeta } from '../../../../../shared/types/inventory';
import styles from './ShapeConstraintBanner.module.css';

interface ShapeConstraintBannerProps {
  shapeMeta: PieceShapeMeta;
  activePiece: BoardPiece;
  siblings: BoardPiece[];
  onSelectPiece: (piece: BoardPiece) => void;
}

export function ShapeConstraintBanner({ shapeMeta, activePiece, siblings, onSelectPiece }: ShapeConstraintBannerProps) {
  const all = [activePiece, ...siblings].sort((a, b) => a.id - b.id);
  return (
    <div className={styles.banner}>
      <div className={styles.msg}>
        <Scissors size={14} />
        <span>الشكل الحقيقي (<span className="num">{shapeMeta.boardLengthCm}×{shapeMeta.boardWidthCm}</span> سم) — يوجد <strong className="num">{shapeMeta.voids.length}</strong> فراغ مقصوص، الأبعاد مقيدة بالمتبقي.</span>
      </div>
      {all.length > 1 && (
        <div className={styles.tabs}>
          {all.map((pc) => (
            <button key={pc.id} type="button" className={`${styles.pill} ${pc.id === activePiece.id ? styles.active : ''}`} onClick={() => onSelectPiece(pc)}>
              <span className="num">{pc.remainingLengthCm}×{pc.remainingWidthCm}</span> سم
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
