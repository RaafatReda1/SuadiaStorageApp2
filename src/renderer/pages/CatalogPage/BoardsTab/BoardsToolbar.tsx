import { FileSpreadsheet, LayoutGrid, Plus, Search, Table2, X } from 'lucide-react';
import type { Category, MaterialType, StockStatus } from '../../../../shared/types/inventory';
import { Button } from '../../../components/common/Button/Button';
import styles from './BoardsToolbar.module.css';

interface BoardsToolbarProps {
  query: string; setQuery: (v: string) => void;
  status: StockStatus | 'all'; setStatus: (v: StockStatus | 'all') => void;
  categoryId: string; setCategoryId: (v: string) => void;
  material: MaterialType | 'all'; setMaterial: (v: MaterialType | 'all') => void;
  view: 'cards' | 'table'; setView: (v: 'cards' | 'table') => void;
  categories: Category[]; shown: number; total: number; readOnly: boolean;
  onAdd: () => void; onImportExcel: () => void;
}

const STATUSES: Array<{ id: StockStatus | 'all'; label: string }> = [
  { id: 'all', label: 'الكل' }, { id: 'متوفر', label: 'متوفر' }, { id: 'منخفض - اطلب', label: 'منخفض' }, { id: 'نفذ', label: 'نفذ' },
];

export function BoardsToolbar(p: BoardsToolbarProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.topRow}>
        <div className={styles.sWrap}>
          <Search size={14} className={styles.sIc} />
          <input className={styles.sIn} value={p.query} onChange={(e) => p.setQuery(e.target.value)} placeholder="ابحث بالاسم، الكود، اللون، أو المورد..." />
          {p.query && <button type="button" className={styles.sClr} onClick={() => p.setQuery('')} aria-label="مسح"><X size={13} /></button>}
        </div>
        <select className={styles.sel} value={p.material} onChange={(e) => p.setMaterial(e.target.value as MaterialType | 'all')}><option value="all">كل الخامات</option><option value="marble">رخام / كوارتز</option><option value="wood">خشب</option></select>
        <select className={styles.sel} value={p.categoryId} onChange={(e) => p.setCategoryId(e.target.value)}><option value="all">كل الفئات</option>{p.categories.map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}</select>
        <div className={styles.acts}>
          <div className={styles.seg}><button type="button" className={p.view === 'cards' ? styles.segAct : ''} onClick={() => p.setView('cards')} title="عرض بطاقات"><LayoutGrid size={15} /></button><button type="button" className={p.view === 'table' ? styles.segAct : ''} onClick={() => p.setView('table')} title="عرض جدول"><Table2 size={15} /></button></div>
          {!p.readOnly && <Button size="sm" onClick={p.onAdd}><Plus size={14} /><span>صنف جديد</span></Button>}
          {!p.readOnly && <Button variant="secondary" size="sm" onClick={p.onImportExcel}><FileSpreadsheet size={14} /><span>Excel</span></Button>}
        </div>
      </div>
      <div className={styles.subRow}>
        <div className={styles.pills}>{STATUSES.map((s) => <button key={s.id} type="button" className={`${styles.pill} ${p.status === s.id ? styles.pAct : ''}`} onClick={() => p.setStatus(s.id)}>{s.label}</button>)}</div>
        <span className={styles.cnt}>عرض <span className="num">{p.shown}</span> من <span className="num">{p.total}</span> صنف</span>
      </div>
    </div>
  );
}
