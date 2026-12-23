import { PackageOpen } from 'lucide-react';
import type { BoardPiece, BoardWithStock } from '../../../../shared/types/inventory';
import { EmptyState } from '../../../components/common/EmptyState/EmptyState';
import { BoardRackCard } from '../BoardRackCard/BoardRackCard';
import styles from './BoardRackGrid.module.css';

interface BoardRackGridProps {
  boards: BoardWithStock[];
  onSelectWhole: (board: BoardWithStock) => void;
  onSelectPiece: (board: BoardWithStock, piece: BoardPiece) => void;
  onCalcRemaining?: (board: BoardWithStock) => void;
}

export function BoardRackGrid({ boards, onSelectWhole, onSelectPiece, onCalcRemaining }: BoardRackGridProps) {
  if (boards.length === 0) {
    return (
      <EmptyState
        icon={<PackageOpen size={36} />}
        title="لا توجد ألواح مطابقة للبحث"
        description="جرّب تقليل الطول المطلوب أو تغيير الفئة أو اللون."
      />
    );
  }
  return (
    <div className={styles.grid}>
      {boards.map((b) => (
        <BoardRackCard
          key={b.id}
          board={b}
          onSelectWhole={onSelectWhole}
          onSelectPiece={onSelectPiece}
          onCalcRemaining={onCalcRemaining}
        />
      ))}
    </div>
  );
}
