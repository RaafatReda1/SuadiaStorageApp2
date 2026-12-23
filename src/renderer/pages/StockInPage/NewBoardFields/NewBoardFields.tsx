import { Sparkles } from 'lucide-react';
import type { Category, MaterialType } from '../../../../shared/types/inventory';
import { Input } from '../../../components/common/Input/Input';
import { Select } from '../../../components/common/Select/Select';
import { SmartCombobox } from '../../../components/common/SmartCombobox/SmartCombobox';
import styles from './NewBoardFields.module.css';

interface NewBoardFieldsProps {
  categories: Category[];
  skuCode: string; setSkuCode: (v: string) => void; onSuggestSku: () => void;
  boardName: string; setBoardName: (v: string) => void;
  materialType: MaterialType; setMaterialType: (v: MaterialType) => void;
  categoryId: string; setCategoryId: (v: string) => void; onNewCategory: (typed: string) => void;
  lengthCm: string; setLengthCm: (v: string) => void;
  widthCm: string; setWidthCm: (v: string) => void;
  thicknessCm: string; setThicknessCm: (v: string) => void;
  reorderLevel: string; setReorderLevel: (v: string) => void;
}

export function NewBoardFields(p: NewBoardFieldsProps) {
  return (
    <div className={styles.grid}>
      <div className={styles.skuWrap}>
        <Input label="كود الصنف (SKU) *" value={p.skuCode} onChange={(e) => p.setSkuCode(e.target.value)} placeholder="MR-501" required />
        <button type="button" className={styles.sugBtn} onClick={p.onSuggestSku} title="اقتراح كود تلقائي"><Sparkles size={15} /></button>
      </div>
      <Input label="اسم الصنف *" value={p.boardName} onChange={(e) => p.setBoardName(e.target.value)} placeholder="بلوط أحمر خطي" required />
      <Select label="نوع الخامة" value={p.materialType} onChange={(e) => p.setMaterialType(e.target.value as MaterialType)}>
        <option value="marble">رخام صناعي / كوارتز</option><option value="wood">خشب</option><option value="other">أخرى</option>
      </Select>
      <SmartCombobox
        label="الفئة" value={p.categoryId} onChange={p.setCategoryId} placeholder="ابحث أو أضف فئة..."
        options={p.categories.map((c) => ({ value: String(c.id), label: c.name }))}
        onCreateNew={p.onNewCategory} createLabel="إضافة فئة جديدة"
      />
      <Input label="الطول (سم)" value={p.lengthCm} onChange={(e) => p.setLengthCm(e.target.value)} />
      <Input label="العرض (سم)" value={p.widthCm} onChange={(e) => p.setWidthCm(e.target.value)} />
      <Input label="السماكة (سم)" value={p.thicknessCm} onChange={(e) => p.setThicknessCm(e.target.value)} />
      <Input label="حد إعادة الطلب" value={p.reorderLevel} onChange={(e) => p.setReorderLevel(e.target.value)} />
    </div>
  );
}
