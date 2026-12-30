import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { fuzzyMatchArabic } from '../../../utils/normalizeArabic';
import styles from './SmartCombobox.module.css';

export interface ComboboxOption { value: string; label: string; hint?: string; swatchHex?: string; swatchStyle?: CSSProperties; }

interface SmartComboboxProps {
  label?: string; options: ComboboxOption[]; value: string; placeholder?: string;
  onChange: (value: string) => void; onCreateNew?: (typedText: string) => void; createLabel?: string;
}

export function SmartCombobox(p: SmartComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const selected = p.options.find((o) => o.value === p.value);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const filtered = p.options.filter((o) => fuzzyMatchArabic(query, `${o.label} ${o.hint ?? ''}`));
  return (
    <div className={styles.wrap} ref={ref}>
      {p.label && <span className={styles.label}>{p.label}</span>}
      <div className={styles.ctrl} onClick={() => setOpen(true)}>
        {selected?.swatchStyle ? <span className={styles.tile} style={selected.swatchStyle} /> : selected?.swatchHex && <span className={styles.dot} style={{ background: selected.swatchHex }} />}
        <input className={styles.input} value={open ? query : selected?.label ?? ''} placeholder={p.placeholder ?? 'ابحث أو اختر...'} onFocus={() => { setOpen(true); setQuery(''); }} onChange={(e) => { setQuery(e.target.value); setOpen(true); }} />
        <ChevronDown size={16} className={styles.chev} />
      </div>
      {open && (
        <div className={styles.menu}>
          {filtered.map((o) => (
            <button key={o.value} type="button" className={`${styles.opt} ${o.value === p.value ? styles.sel : ''}`} onClick={() => { p.onChange(o.value); setQuery(''); setOpen(false); }}>
              {o.swatchStyle ? <span className={styles.tile} style={o.swatchStyle} /> : o.swatchHex && <span className={styles.dot} style={{ background: o.swatchHex }} />}
              <span className={styles.oTxt}>{o.label}</span>{o.hint && <span className={styles.oHint}>{o.hint}</span>}
            </button>
          ))}
          {filtered.length === 0 && <div className={styles.empty}>لا توجد نتائج مطابقة</div>}
          {p.onCreateNew && (
            <button type="button" className={styles.create} onClick={() => { p.onCreateNew?.(query.trim()); setOpen(false); }}>
              <Plus size={15} /> {p.createLabel ?? 'إضافة جديد'}{query.trim() ? `: "${query.trim()}"` : ''}
            </button>
          )}
        </div>
      )}
    </div>
  );
}