import { useState } from 'react';
import type { BoardWithStock, Category, Client, ColorSurface, Supplier } from '../../../shared/types/inventory';
import { Card } from '../../components/common/Card/Card';
import { BoardHistoryModal } from './BoardHistoryModal/BoardHistoryModal';
import { BoardsTab } from './BoardsTab/BoardsTab';
import { ColorsTab } from './ColorsTab/ColorsTab';
import { PartiesTab } from './PartiesTab/PartiesTab';
import styles from './CatalogPage.module.css';

interface CatalogPageProps {
  boards: BoardWithStock[]; colors: ColorSurface[]; suppliers: Supplier[];
  clients: Client[]; categories: Category[]; readOnly: boolean;
  onChanged: () => void; onToast: (msg: string, tone: 'ok' | 'err') => void;
}

export function CatalogPage(p: CatalogPageProps) {
  const [tab, setTab] = useState<'boards' | 'colors' | 'parties'>('boards');
  const [histBoard, setHistBoard] = useState<BoardWithStock | null>(null);
  const importExcel = async () => {
    try {
      const res = await window.sdnApi.dev.importExcelFile();
      p.onToast(`تم استيراد ${res.boardsImported} صنف و ${res.stockInImported} وارد`, 'ok');
      p.onChanged();
    } catch (err) { p.onToast(err instanceof Error ? err.message : 'تم إلغاء الاستيراد', 'err'); }
  };
  return (
    <div className={styles.page}>
      <div className={styles.tabs}>
        <button className={`${styles.tab} ${tab === 'boards' ? styles.active : ''}`} onClick={() => setTab('boards')}>الأصناف والألواح</button>
        <button className={`${styles.tab} ${tab === 'colors' ? styles.active : ''}`} onClick={() => setTab('colors')}>الألوان والخامات</button>
        <button className={`${styles.tab} ${tab === 'parties' ? styles.active : ''}`} onClick={() => setTab('parties')}>الموردون والعملاء والفئات</button>
      </div>
      <Card>
        {tab === 'boards' && <BoardsTab boards={p.boards} readOnly={p.readOnly} onHistory={setHistBoard} onImportExcel={importExcel} />}
        {tab === 'colors' && <ColorsTab colors={p.colors} readOnly={p.readOnly} onChanged={p.onChanged} onToast={p.onToast} />}
        {tab === 'parties' && <PartiesTab suppliers={p.suppliers} clients={p.clients} categories={p.categories} readOnly={p.readOnly} onChanged={p.onChanged} onToast={p.onToast} />}
      </Card>
      <BoardHistoryModal board={histBoard} onClose={() => setHistBoard(null)} />
    </div>
  );
}
