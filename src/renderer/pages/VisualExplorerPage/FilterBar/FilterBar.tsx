import { RotateCcw, Search, X } from 'lucide-react';
import type { Category, MaterialType, StockStatus } from '../../../../shared/types/inventory';
import type { InquiryFilter } from '../../../../shared/types/reports';
import { Button } from '../../../components/common/Button/Button';
import { toLatinDigits } from '../../../utils/toLatinDigits';
import styles from './FilterBar.module.css';

interface FilterBarProps {
  filter: InquiryFilter; categories: Category[]; onChange: (next: InquiryFilter) => void;
}

const KINDS: Array<{ id: 'all' | 'whole' | 'partial'; label: string }> = [
  { id: 'all', label: 'الكل (كامل + بواقي)' }, { id: 'whole', label: 'ألواح كاملة' }, { id: 'partial', label: 'بواقي مقصوصة' },
];

export function FilterBar({ filter, categories, onChange }: FilterBarProps) {
  const upd = (patch: Partial<InquiryFilter>) => onChange({ ...filter, ...patch });
  const hasFilter = Boolean(filter.text || filter.minLengthCm || (filter.materialType && filter.materialType !== 'all') || (filter.categoryId && filter.categoryId !== 'all') || (filter.status && filter.status !== 'all') || (filter.stockKind && filter.stockKind !== 'all'));
  return (
    <div className={styles.bar}>
      <div className={styles.topRow}>
        <div className={styles.sWrap}><Search size={15} className={styles.sIc} /><input className={styles.sIn} value={filter.text ?? ''} onChange={(e) => upd({ text: e.target.value })} placeholder="ابحث باسم اللوح، اللون، الكود (مثال: كالاكاتا، أبيض، بلوط)..." />{filter.text && <button type="button" className={styles.sClr} onClick={() => upd({ text: '' })} aria-label="مسح"><X size={13} /></button>}</div>
        <select className={styles.ctrl} value={filter.materialType ?? 'all'} onChange={(e) => upd({ materialType: e.target.value as MaterialType | 'all' })}><option value="all">كل الخامات</option><option value="marble">رخام / كوارتز</option><option value="wood">خشب</option></select>
        <select className={styles.ctrl} value={String(filter.categoryId ?? 'all')} onChange={(e) => upd({ categoryId: e.target.value === 'all' ? 'all' : Number(e.target.value) })}><option value="all">جميع الفئات</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select className={styles.ctrl} value={filter.status ?? 'all'} onChange={(e) => upd({ status: e.target.value as StockStatus | 'all' })}><option value="all">كل الحالات</option><option value="متوفر">متوفر</option><option value="منخفض - اطلب">منخفض - اطلب</option><option value="نفذ">نفذ</option></select>
        <input className={styles.ctrlNum} value={filter.minLengthCm ? String(filter.minLengthCm) : ''} onChange={(e) => upd({ minLengthCm: Number(toLatinDigits(e.target.value)) || undefined })} placeholder="أقل طول (سم)" />
        <Button variant={hasFilter ? 'danger' : 'ghost'} size="sm" className={styles.clear} disabled={!hasFilter} onClick={() => onChange({})}><RotateCcw size={14} /><span>مسح</span></Button>
      </div>
      <div className={styles.kindRow}>
        {KINDS.map((k) => <button key={k.id} type="button" className={`${styles.pill} ${(filter.stockKind ?? 'all') === k.id ? styles.pAct : ''}`} onClick={() => upd({ stockKind: k.id })}>{k.label}</button>)}
      </div>
    </div>
  );
}
