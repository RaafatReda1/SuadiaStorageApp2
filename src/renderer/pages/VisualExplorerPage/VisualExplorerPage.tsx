import { useState } from 'react';
import type { BoardPiece, BoardWithStock, Category, Client } from '../../../shared/types/inventory';
import type { InquiryFilter } from '../../../shared/types/reports';
import { useBoardInquiry } from '../../hooks/useBoardInquiry';
import { BoardRackGrid } from './BoardRackGrid/BoardRackGrid';
import { CutStudioModal } from './CutStudioModal/CutStudioModal';
import { FilterBar } from './FilterBar/FilterBar';
import { InquirySummaryStrip } from './InquirySummaryStrip/InquirySummaryStrip';
import styles from './VisualExplorerPage.module.css';

interface VisualExplorerPageProps {
  initialFilter: InquiryFilter; categories: Category[]; clients: Client[];
  readOnly: boolean; reloadKey: number; onChanged: () => void;
  onToast: (msg: string, tone: 'ok' | 'err' | 'info') => void;
}

export function VisualExplorerPage(props: VisualExplorerPageProps) {
  const { filter, setFilter, result } = useBoardInquiry(props.initialFilter, props.reloadKey);
  const [selected, setSelected] = useState<{ board: BoardWithStock; piece: BoardPiece | null } | null>(null);

  return (
    <div className={styles.page}>
      <FilterBar filter={filter} categories={props.categories} onChange={setFilter} />
      <InquirySummaryStrip result={result} />
      <BoardRackGrid
        boards={result.boards}
        onSelectWhole={(board) => setSelected({ board, piece: null })}
        onSelectPiece={(board, piece) => setSelected({ board, piece })}
      />
      <CutStudioModal
        board={selected?.board ?? null} piece={selected?.piece ?? null}
        clients={props.clients} readOnly={props.readOnly}
        onClose={() => setSelected(null)}
        onSaved={(msg) => { props.onToast(msg, 'ok'); props.onChanged(); }}
        onError={(msg) => props.onToast(msg, 'err')}
        onClientAdded={props.onChanged}
      />
    </div>
  );
}
