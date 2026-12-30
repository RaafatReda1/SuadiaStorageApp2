import { useState } from 'react';
import type { BoardWithStock, Category, Client, ColorSurface, Supplier } from '../../../shared/types/inventory';
import { Card } from '../../components/common/Card/Card';
import { BoardRemainingModal } from '../../components/modals/BoardRemainingModal/BoardRemainingModal';
import { BoardHistoryModal } from './BoardHistoryModal/BoardHistoryModal';
import { BoardsTab } from './BoardsTab/BoardsTab';
import { CatalogHeroHeader, type CatalogTabId } from './CatalogHeroHeader/CatalogHeroHeader';
import { ColorsTab } from './ColorsTab/ColorsTab';
import { EditBoardModal } from './EditBoardModal/EditBoardModal';
import { PartiesTab } from './PartiesTab/PartiesTab';
import styles from './CatalogPage.module.css';

interface CatalogPageProps {
  boards: BoardWithStock[]; colors: ColorSurface[]; suppliers: Supplier[];
  clients: Client[]; categories: Category[]; readOnly: boolean;
  onChanged: () => void; onToast: (msg: string, tone: 'ok' | 'err') => void;
}

export function CatalogPage(p: CatalogPageProps) {
  const [tab, setTab] = useState<CatalogTabId>('boards');
  const [histBoard, setHistBoard] = useState<BoardWithStock | null>(null);
  const [calcBoard, setCalcBoard] = useState<BoardWithStock | null>(null);
  const [editState, setEditState] = useState<{ open: boolean; board: BoardWithStock | null }>({ open: false, board: null });
  const importExcel = async () => {
    try {
      const res = await window.sdnApi.dev.importExcelFile();
      p.onToast(`تم استيراد ${res.boardsImported} صنف و ${res.stockInImported} وارد`, 'ok');
      p.onChanged();
    } catch (err) { p.onToast(err instanceof Error ? err.message : 'تم إلغاء الاستيراد', 'err'); }
  };
  return (
    <div className={styles.page}>
      <div data-tour="catalog-tabs"><CatalogHeroHeader tab={tab} onTabChange={setTab} boardCount={p.boards.length} colorCount={p.colors.length} partyCount={p.suppliers.length + p.clients.length + p.categories.length} /></div>
      <div data-tour="catalog-body"><Card>
        {tab === 'boards' && <BoardsTab boards={p.boards} categories={p.categories} readOnly={p.readOnly} onAdd={() => setEditState({ open: true, board: null })} onEdit={(b) => setEditState({ open: true, board: b })} onHistory={setHistBoard} onCalcRemaining={setCalcBoard} onImportExcel={() => void importExcel()} />}
        {tab === 'colors' && <ColorsTab colors={p.colors} readOnly={p.readOnly} onChanged={p.onChanged} onToast={p.onToast} />}
        {tab === 'parties' && <PartiesTab boards={p.boards} suppliers={p.suppliers} clients={p.clients} categories={p.categories} readOnly={p.readOnly} onChanged={p.onChanged} onToast={p.onToast} />}
      </Card></div>
      <BoardHistoryModal board={histBoard} onClose={() => setHistBoard(null)} />
      <BoardRemainingModal board={calcBoard} onClose={() => setCalcBoard(null)} />
      <EditBoardModal open={editState.open} board={editState.board} boards={p.boards} categories={p.categories} colors={p.colors} suppliers={p.suppliers} onClose={() => setEditState({ open: false, board: null })} onSaved={(m) => { p.onChanged(); p.onToast(m, 'ok'); }} onError={(m) => p.onToast(m, 'err')} onColorAdded={p.onChanged} />
    </div>
  );
}
