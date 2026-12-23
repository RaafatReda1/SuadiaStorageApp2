import { useEffect, useState } from 'react';
import type { BoardPiece, BoardWithStock } from '../../../../shared/types/inventory';
import type { BoardHistoryEntry } from '../../../../shared/types/movements';
import { Badge } from '../../../components/common/Badge/Badge';
import { Modal } from '../../../components/common/Modal/Modal';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDate } from '../../../utils/formatDate';
import styles from './BoardHistoryModal.module.css';

export function BoardHistoryModal({ board, onClose }: { board: BoardWithStock | null; onClose: () => void }) {
  const [entries, setEntries] = useState<BoardHistoryEntry[]>([]);
  const [pieces, setPieces] = useState<BoardPiece[]>([]);

  useEffect(() => {
    if (!board) return;
    window.sdnApi.inventory.getBoardHistory(board.id).then((res) => { setEntries(res.entries); setPieces(res.pieces); });
  }, [board]);

  return (
    <Modal open={Boolean(board)} title={board ? `سجل الصنف: ${board.name}` : ''} wide onClose={onClose}>
      <div className={styles.wrap}>
        {board && <div className={styles.row}><span>إجمالي الطول المتبقي: <strong><span className="num">{board.totalAvailableMeters1d}</span> م</strong></span><span>إجمالي المساحة المتبقية: <strong><span className="num">{board.totalAvailableSqm}</span> م²</strong></span><span>كامل: <strong className="num">{board.wholeQty}</strong></span><span>بواقي: <strong className="num">{board.partialCount}</strong></span></div>}
        <h4 className={styles.h}>حركات الوارد والمنصرف ({entries.length})</h4>
        <div className={styles.list}>
          {entries.map((e) => (
            <div key={`${e.kind}-${e.id}`} className={styles.row}>
              <Badge tone={e.kind === 'stock_in' ? 'ok' : e.isPartial ? 'info' : 'warn'}>{e.kind === 'stock_in' ? 'وارد' : e.isPartial ? 'قص جزئي' : 'منصرف'}</Badge>
              <span><strong>{e.movementCode}</strong> • {formatDate(e.movementDate)}</span>
              <span>{e.partyName}</span>
              <span className="num">{formatCurrency(e.amount)}</span>
            </div>
          ))}
        </div>
        <h4 className={styles.h}>تاريخ البواقي والقطع الجزئية ({pieces.length})</h4>
        <div className={styles.list}>
          {pieces.map((p) => (
            <div key={p.id} className={styles.row}>
              <Badge tone={p.status === 'partial' ? 'info' : 'neutral'}>{p.status === 'partial' ? 'متاح' : p.status === 'consumed' ? 'مستهلك' : 'هالك'}</Badge>
              <span>{p.pieceCode}</span>
              <span>{p.remainingLengthCm}×{p.remainingWidthCm} سم</span>
              <span className={styles.muted}>{p.notes ?? '-'}</span>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
