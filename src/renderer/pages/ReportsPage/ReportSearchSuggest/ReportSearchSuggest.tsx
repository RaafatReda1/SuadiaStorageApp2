import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { BoardWithStock, Category, Client, Supplier } from '../../../../shared/types/inventory';
import type { ReportType } from '../../../../shared/types/reports';
import { SurfaceSwatch } from '../../../components/common/SurfaceSwatch/SurfaceSwatch';
import { buildReportSuggestions } from '../../../utils/buildReportSuggestions';
import styles from './ReportSearchSuggest.module.css';

interface ReportSearchSuggestProps {
  value: string; onChange: (v: string) => void; reportType: ReportType;
  boards: BoardWithStock[]; suppliers: Supplier[]; clients: Client[]; categories: Category[];
  previewRows?: Record<string, string | number | null>[];
}

export function ReportSearchSuggest(p: ReportSearchSuggestProps) {
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const items = useMemo(() => buildReportSuggestions({ query: p.value, reportType: p.reportType, boards: p.boards, suppliers: p.suppliers, clients: p.clients, categories: p.categories, previewRows: p.previewRows }), [p.value, p.reportType, p.boards, p.suppliers, p.clients, p.categories, p.previewRows]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc); return () => document.removeEventListener('mousedown', onDoc);
  }, []);
  const pick = (val: string) => { p.onChange(val); setOpen(false); setIdx(0); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setIdx((i) => Math.min(items.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Enter' && open && items[idx]) { e.preventDefault(); pick(items[idx].value); }
    else if (e.key === 'Escape') setOpen(false);
  };
  return (
    <div ref={wrapRef} className={styles.wrap}>
      <span className={styles.label}>بحث ذكي</span>
      <div className={styles.box}><Search size={14} className={styles.sIc} /><input className={styles.input} value={p.value} onFocus={() => setOpen(true)} onKeyDown={onKey} onChange={(e) => { p.onChange(e.target.value); setOpen(true); setIdx(0); }} placeholder="اختر اقتراحاً أو اكتب اسم، كود، مورد، عميل..." />{p.value && <button type="button" className={styles.clear} onClick={() => { p.onChange(''); setIdx(0); }} aria-label="مسح البحث"><X size={13} /></button>}</div>
      {open && (
        <div className={styles.menu} role="listbox">
          {!p.value.trim() && items.length > 0 && <div className={styles.hint}>اقتراحات سريعة لهذا التقرير</div>}
          {items.length === 0 ? <div className={styles.empty}>لا توجد اقتراحات — اضغط Enter للبحث النصي المباشر</div> : items.map((it, i) => (
            <button key={it.id} type="button" role="option" aria-selected={i === idx} className={`${styles.item} ${i === idx ? styles.active : ''}`} onMouseEnter={() => setIdx(i)} onMouseDown={(e) => { e.preventDefault(); pick(it.value); }}>{it.color && <SurfaceSwatch color={it.color} width={22} height={15} />}<div className={styles.texts}><strong className={styles.lbl}>{it.label}</strong>{it.sub && <span className={styles.sub}>{it.sub}</span>}</div><span className={`${styles.kind} ${styles[it.kind]}`}>{it.kindAr}</span></button>
          ))}
        </div>
      )}
    </div>
  );
}
