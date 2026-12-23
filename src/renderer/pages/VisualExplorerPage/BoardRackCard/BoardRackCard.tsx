import { Scissors } from 'lucide-react';
import type { BoardPiece, BoardWithStock } from '../../../../shared/types/inventory';
import { Badge } from '../../../components/common/Badge/Badge';
import { SlabSvgSurface } from '../../../components/common/SlabSvgSurface/SlabSvgSurface';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatDimensions } from '../../../utils/formatDimensions';
import styles from './BoardRackCard.module.css';

interface BoardRackCardProps {
  board: BoardWithStock;
  onSelectWhole: (board: BoardWithStock) => void;
  onSelectPiece: (board: BoardWithStock, piece: BoardPiece) => void;
}

export function BoardRackCard({ board, onSelectWhole, onSelectPiece }: BoardRackCardProps) {
  const tone = board.status === 'متوفر' ? 'ok' : board.status === 'نفذ' ? 'err' : 'warn';
  return (
    <div className={styles.card}>
      <div className={styles.top}>
        <div className={styles.titleWrap}><span className={styles.sku}>{board.skuCode} • {board.categoryName}</span><h3 className={styles.name}>{board.name}</h3></div>
        <Badge tone={tone}>{board.status}</Badge>
      </div>
      <button type="button" className={styles.slabStage} onClick={() => onSelectWhole(board)}>
        <div className={styles.stackBg} />
        <div className={styles.slabFront}>
          <SlabSvgSurface color={board.color} height={90} />
          <span className={styles.qtyPill}>{board.wholeQty} لوح</span>
          <span className={styles.dimPill}>{formatDimensions(board.lengthCm, board.widthCm, board.thicknessCm)}</span>
        </div>
      </button>
      <div className={styles.footer}>
        <span className={styles.price}>{formatCompactCurrency(board.defaultSellingPrice)}</span>
        <span className={styles.cutHint}><Scissors size={14} /> معاينة وقص</span>
      </div>
      {board.partialPieces.length > 0 && (
        <div className={styles.remnants}>
          <span className={styles.remLabel}>بواقي متوفرة ({board.partialPieces.length}):</span>
          <div className={styles.remList}>
            {board.partialPieces.map((p) => (
              <button key={p.id} type="button" className={styles.remChip} onClick={() => onSelectPiece(board, p)}>{p.remainingLengthCm}×{p.remainingWidthCm} سم</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
