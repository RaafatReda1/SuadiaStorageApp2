import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import type { BoardVariantStock } from '../../../../shared/types/inventory';
import { buildSurfacePattern } from '../../../utils/buildSurfacePattern';
import { fuzzyMatchArabic } from '../../../utils/normalizeArabic';
import styles from './BoardVariantsPreview.module.css';

interface BoardVariantsPreviewProps { variants: BoardVariantStock[]; maxInline?: number; }

export function BoardVariantsPreview({ variants, maxInline = 4 }: BoardVariantsPreviewProps) {
  const [expanded, setExpanded] = useState(false);
  const [q, setQ] = useState('');
  const sorted = useMemo(() => [...variants].sort((a, b) => Number(Boolean(b.color?.swatchImagePath)) - Number(Boolean(a.color?.swatchImagePath)) || Number(b.isLowStock) - Number(b.isLowStock) || b.totalMeters - a.totalMeters), [variants]);
  const visible = useMemo(() => (expanded ? sorted.filter((v) => fuzzyMatchArabic(q, v.variantName)) : sorted.slice(0, maxInline)), [expanded, maxInline, q, sorted]);
  const extraCount = Math.max(0, sorted.length - maxInline);
  if (sorted.length === 0) return <span className={styles.empty}>لا توجد ألوان مسجلة</span>;
  return (
    <div className={styles.wrap}>
      {expanded && sorted.length > 6 && (
        <div className={styles.searchWrap}><Search size={12} className={styles.sIc} /><input className={styles.search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن لون أو كود..." /></div>
      )}
      <div className={`${styles.list} ${expanded ? styles.listScroll : ''}`}>
        {visible.map((v) => {
          const isImg = v.color?.patternType === 'custom_image' && Boolean(v.color?.swatchImagePath);
          return (
            <span key={v.id} className={`${styles.pill} ${v.isLowStock ? styles.lowPill : ''}`} title={`${v.variantName}: ${v.totalMeters} م (حد إعادة الطلب: ${v.reorderMeters} م)`}>
              <i className={isImg ? styles.imgThumb : styles.thumb} style={buildSurfacePattern(v.color)} />
              <bdi dir="ltr" className={styles.vName}>{v.variantName}</bdi>
              <strong className="num">{v.totalMeters} م</strong>
            </span>
          );
        })}
        {expanded && visible.length === 0 && <span className={styles.empty}>لا توجد ألوان مطابقة</span>}
      </div>
      {extraCount > 0 && (
        <button type="button" className={styles.moreBtn} onClick={() => { setExpanded((x) => !x); setQ(''); }}>
          {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          <span>{expanded ? 'طي قائمة الألوان' : `عرض كل الألوان (+${extraCount})`}</span>
        </button>
      )}
    </div>
  );
}
