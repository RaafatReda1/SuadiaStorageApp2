import { RotateCcw } from 'lucide-react';
import type { Category, MaterialType, StockStatus } from '../../../../shared/types/inventory';
import type { InquiryFilter } from '../../../../shared/types/reports';
import { Button } from '../../../components/common/Button/Button';
import { Input } from '../../../components/common/Input/Input';
import { Select } from '../../../components/common/Select/Select';
import { toLatinDigits } from '../../../utils/toLatinDigits';
import styles from './FilterBar.module.css';

interface FilterBarProps {
  filter: InquiryFilter;
  categories: Category[];
  onChange: (next: InquiryFilter) => void;
}

export function FilterBar({ filter, categories, onChange }: FilterBarProps) {
  const upd = (patch: Partial<InquiryFilter>) => onChange({ ...filter, ...patch });
  const hasFilter = Boolean(filter.text || filter.minLengthCm || (filter.materialType && filter.materialType !== 'all') || (filter.categoryId && filter.categoryId !== 'all') || (filter.status && filter.status !== 'all') || (filter.stockKind && filter.stockKind !== 'all'));
  return (
    <div className={styles.bar}>
      <Input label="بحث ذكي (اسم، لون، كود)" value={filter.text ?? ''} onChange={(e) => upd({ text: e.target.value })} placeholder="كالاكاتا، بلوط، أحمر..." />
      <Select label="الخامة" value={filter.materialType ?? 'all'} onChange={(e) => upd({ materialType: e.target.value as MaterialType | 'all' })}>
        <option value="all">الكل</option><option value="marble">رخام / كوارتز</option><option value="wood">خشب</option>
      </Select>
      <Select label="الفئة" value={String(filter.categoryId ?? 'all')} onChange={(e) => upd({ categoryId: e.target.value === 'all' ? 'all' : Number(e.target.value) })}>
        <option value="all">جميع الفئات</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </Select>
      <Select label="الحالة" value={filter.status ?? 'all'} onChange={(e) => upd({ status: e.target.value as StockStatus | 'all' })}>
        <option value="all">الكل</option><option value="متوفر">متوفر</option><option value="منخفض - اطلب">منخفض - اطلب</option><option value="نفذ">نفذ</option>
      </Select>
      <Input label="أقل طول (سم)" value={filter.minLengthCm ? String(filter.minLengthCm) : ''} onChange={(e) => upd({ minLengthCm: Number(toLatinDigits(e.target.value)) || undefined })} placeholder="200" />
      <Select label="النوع" value={filter.stockKind ?? 'all'} onChange={(e) => upd({ stockKind: e.target.value as 'all' | 'whole' | 'partial' })}>
        <option value="all">كامل + بواقي</option><option value="whole">كامل فقط</option><option value="partial">بواقي فقط</option>
      </Select>
      <Button variant={hasFilter ? 'danger' : 'secondary'} size="sm" className={styles.clear} disabled={!hasFilter} onClick={() => onChange({})}>
        <RotateCcw size={15} /> مسح الفلاتر
      </Button>
    </div>
  );
}
