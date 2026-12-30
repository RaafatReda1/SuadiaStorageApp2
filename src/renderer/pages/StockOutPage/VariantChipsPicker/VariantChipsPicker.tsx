import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { BoardVariantStock } from '../../../../shared/types/inventory';
import { buildSurfacePattern } from '../../../utils/buildSurfacePattern';
import { fuzzyMatchArabic } from '../../../utils/normalizeArabic';
import styles from './VariantChipsPicker.module.css';

interface VariantChipsPickerProps { variants: BoardVariantStock[]; value: string; onChange: (id: string) => void; }

export function VariantChipsPicker({ variants, value, onChange }: VariantChipsPickerProps) {
  const [q, setQ] = useState('');
  const filtered = useMemo(() => variants.filter((v) => fuzzyMatchArabic(q, v.variantName)), [variants, q]);
  if (variants.length === 0) return null;
  return (
    <div className={styles.wrap}>
      <div className={styles.topRow}>
        <span className={styles.lbl}>اختر اللون / المتغير * (<span className="num">{variants.length}</span>)</span>
        {variants.length > 6 && (
          <div className={styles.searchWrap}><Search size={12} className={styles.sIc} /><input className={styles.search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن لون..." /></div>
        )}
      </div>
      <div className={styles.row}>
        {filtered.map((v) => {
          const active = String(v.id) === value;
          const isImg = v.color?.patternType === 'custom_image' && Boolean(v.color?.swatchImagePath);
          return (
            <button key={v.id} type="button" className={`${styles.chip} ${active ? styles.act : ''} ${v.totalMeters <= 0 ? styles.empty : ''}`} onClick={() => onChange(String(v.id))} title={`${v.variantName} (${v.totalMeters} م)`}>
              <span className={`${styles.thumb} ${isImg ? styles.thumbImg : ''}`} style={buildSurfacePattern(v.color)} />
              <strong>{v.variantName}</strong>
              <span className={`${styles.mBadge} ${v.isLowStock ? styles.lowBadge : ''} num`}>{v.totalMeters} م</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
