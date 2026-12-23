import { Search, X } from 'lucide-react';
import styles from './StatementToolbar.module.css';

interface StatementToolbarProps {
  kind: 'client' | 'supplier';
  query: string; onQuery: (v: string) => void;
  mode: string; onMode: (v: string) => void;
  shown: number; total: number;
}

const CLIENT_MODES = [
  { id: 'all', label: 'الكل' },
  { id: 'whole', label: 'ألواح كاملة' },
  { id: 'cut', label: 'قص جزئي' },
  { id: 'workshop', label: 'صرف ورشة' },
];
const SUPPLIER_MODES = [
  { id: 'all', label: 'الكل' },
  { id: 'large', label: 'شحنات كبيرة (5+)' },
];

export function StatementToolbar({ kind, query, onQuery, mode, onMode, shown, total }: StatementToolbarProps) {
  const pills = kind === 'client' ? CLIENT_MODES : SUPPLIER_MODES;
  return (
    <div className={styles.bar}>
      <div className={styles.searchWrap}>
        <Search size={14} className={styles.searchIcon} />
        <input
          className={styles.searchInput}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="ابحث بالكود، الصنف، أو رقم الفاتورة..."
        />
        {query && (
          <button type="button" className={styles.clearBtn} onClick={() => onQuery('')} aria-label="مسح البحث"><X size={13} /></button>
        )}
      </div>
      <div className={styles.pills}>
        {pills.map((m) => (
          <button key={m.id} type="button" className={`${styles.pill} ${mode === m.id ? styles.active : ''}`} onClick={() => onMode(m.id)}>{m.label}</button>
        ))}
      </div>
      <div className={styles.meta}>
        <span className={styles.count}>عرض <span className="num">{shown}</span> من <span className="num">{total}</span></span>
        <span className={styles.hint}>اضغط على أي صف للمعاينة أو التعديل</span>
      </div>
    </div>
  );
}
