import { useMemo, useState } from 'react';
import { Layers } from 'lucide-react';
import type { BoardWithStock, Category, MaterialType, StockStatus } from '../../../../shared/types/inventory';
import { EmptyState } from '../../../components/common/EmptyState/EmptyState';
import { fuzzyMatchArabic } from '../../../utils/normalizeArabic';
import { BoardCatalogCard } from './BoardCatalogCard';
import { BoardsTableView } from './BoardsTableView';
import { BoardsToolbar } from './BoardsToolbar';
import styles from './BoardsTab.module.css';

interface BoardsTabProps {
  boards: BoardWithStock[]; categories: Category[]; readOnly: boolean;
  onAdd: () => void; onEdit: (b: BoardWithStock) => void;
  onHistory: (b: BoardWithStock) => void; onCalcRemaining?: (b: BoardWithStock) => void; onImportExcel: () => void;
}

export function BoardsTab({ boards, categories, readOnly, onAdd, onEdit, onHistory, onCalcRemaining, onImportExcel }: BoardsTabProps) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StockStatus | 'all'>('all');
  const [categoryId, setCategoryId] = useState('all');
  const [material, setMaterial] = useState<MaterialType | 'all'>('all');
  const [view, setView] = useState<'cards' | 'table'>('cards');

  const filtered = useMemo(() => boards.filter((b) => {
    if (status !== 'all' && b.status !== status) return false;
    if (material !== 'all' && b.materialType !== material) return false;
    if (categoryId !== 'all' && String(b.categoryId) !== categoryId) return false;
    const varText = (b.variants ?? []).map((v) => v.variantName).join(' ');
    const pieceText = (b.partialPieces ?? []).map((p) => p.pieceCode).join(' ');
    return fuzzyMatchArabic(query, `${b.name} ${b.skuCode} ${b.categoryName} ${b.supplierName} ${b.color?.primaryName ?? ''} ${varText} ${pieceText}`);
  }), [boards, query, status, material, categoryId]);

  return (
    <div className={styles.wrap}>
      <BoardsToolbar
        query={query} setQuery={setQuery} status={status} setStatus={setStatus}
        categoryId={categoryId} setCategoryId={setCategoryId} material={material} setMaterial={setMaterial}
        view={view} setView={setView} categories={categories} shown={filtered.length} total={boards.length}
        readOnly={readOnly} onAdd={onAdd} onImportExcel={onImportExcel}
      />
      {filtered.length === 0 ? (
        <EmptyState icon={<Layers size={28} />} title="لا توجد أصناف مطابقة" description="جرّب مسح الفلاتر أو أضف صنفاً جديداً للدليل." />
      ) : view === 'cards' ? (
        <div className={styles.grid}>{filtered.map((b) => <BoardCatalogCard key={b.id} board={b} readOnly={readOnly} onEdit={onEdit} onHistory={onHistory} onCalcRemaining={onCalcRemaining} />)}</div>
      ) : (
        <BoardsTableView boards={filtered} readOnly={readOnly} onEdit={onEdit} onHistory={onHistory} />
      )}
    </div>
  );
}
