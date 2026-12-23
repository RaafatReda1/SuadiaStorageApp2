import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import { SurfaceSwatch } from '../../../components/common/SurfaceSwatch/SurfaceSwatch';
import { fuzzyMatchArabic } from '../../../utils/normalizeArabic';
import styles from './BackupBoardPicker.module.css';

interface BackupBoardPickerProps {
  boards: BoardWithStock[];
  selectedIds: number[];
  onToggle: (id: number) => void;
  onSelectAll: (ids: number[]) => void;
  onClear: () => void;
}

export function BackupBoardPicker({ boards, selectedIds, onToggle, onSelectAll, onClear }: BackupBoardPickerProps) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(
    () => boards.filter((b) => fuzzyMatchArabic(query, `${b.name} ${b.skuCode} ${b.categoryName}`)),
    [boards, query],
  );
  return (
    <div className={styles.wrap}>
      <div className={styles.top}>
        <span className={styles.label}>تصفية أصناف محددة ({selectedIds.length === 0 ? 'الكل' : `${selectedIds.length} مختار`})</span>
        <div className={styles.links}>
          <button type="button" className={styles.link} onClick={() => onSelectAll(filtered.map((b) => b.id))}>تحديد الكل</button>
          {selectedIds.length > 0 && <button type="button" className={styles.link} onClick={onClear}>مسح</button>}
        </div>
      </div>
      <div className={styles.searchWrap}>
        <Search size={13} className={styles.sIc} />
        <input className={styles.search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث باسم اللوح أو الكود..." />
      </div>
      <div className={styles.grid}>
        {filtered.map((b) => {
          const active = selectedIds.includes(b.id);
          return (
            <button key={b.id} type="button" className={`${styles.item} ${active ? styles.active : ''}`} onClick={() => onToggle(b.id)}>
              <SurfaceSwatch color={b.color} width={22} height={16} />
              <span className={styles.name}>{b.name}</span>
              <code className={styles.sku} dir="ltr">{b.skuCode}</code>
            </button>
          );
        })}
      </div>
    </div>
  );
}
