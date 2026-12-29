import { Sparkles } from 'lucide-react';
import type { Category, MaterialType } from '../../../../shared/types/inventory';
import { Input } from '../../../components/common/Input/Input';
import { Select } from '../../../components/common/Select/Select';
import { SmartCombobox } from '../../../components/common/SmartCombobox/SmartCombobox';
import { toLatinDigits } from '../../../utils/toLatinDigits';
import styles from './NewBoardFields.module.css';

interface NewBoardFieldsProps {
  categories: Category[]; skuCode: string; setSkuCode: (v: string) => void; onSuggestSku: () => void;
  boardName: string; setBoardName: (v: string) => void; materialType: MaterialType;
  setMaterialType: (v: MaterialType) => void; categoryId: string; setCategoryId: (v: string) => void;
  onNewCategory: (typed: string) => void; lengthCm: string; setLengthCm: (v: string) => void;
  widthCm: string; setWidthCm: (v: string) => void; thicknessCm: string; setThicknessCm: (v: string) => void;
  reorderLevel: string; setReorderLevel: (v: string) => void;
}

export function NewBoardFields(p: NewBoardFieldsProps) {
  const lenM = ((Number(toLatinDigits(p.lengthCm)) || 0) / 100).toFixed(2);
  return (
    <div className={styles.wrap}>
      <div className={styles.secHead}><span>بيانات الصنف الجديد والمقاس</span></div>
      <div className={styles.grid}>
        <div className={styles.skuWrap}>
          <Input label="كود الصنف (SKU) *" value={p.skuCode} onChange={(e) => p.setSkuCode(e.target.value)} placeholder="WD-101" required />
          <button type="button" className={styles.sugBtn} onClick={p.onSuggestSku} title="اقتراح كود تلقائي"><Sparkles size={15} /></button>
        </div>
        <Input label="اسم الصنف *" value={p.boardName} onChange={(e) => p.setBoardName(e.target.value)} placeholder="لوح خشب 3 متر" required />
        <Select label="نوع الخامة" value={p.materialType} onChange={(e) => p.setMaterialType(e.target.value as MaterialType)}>
          <option value="wood">خشب / ألواح</option><option value="marble">رخام صناعي / كوارتز</option><option value="other">أخرى</option>
        </Select>
        <SmartCombobox label="الفئة" value={p.categoryId} onChange={p.setCategoryId} placeholder="اختر أو أضف فئة..." options={p.categories.map((c) => ({ value: String(c.id), label: c.name }))} onCreateNew={p.onNewCategory} createLabel="إضافة فئة جديدة" />
        <Input label={`الطول (سم • ${lenM} م)`} value={p.lengthCm} onChange={(e) => p.setLengthCm(e.target.value)} />
        <Input label="العرض (سم)" value={p.widthCm} onChange={(e) => p.setWidthCm(e.target.value)} />
        <Input label="السماكة (سم)" value={p.thicknessCm} onChange={(e) => p.setThicknessCm(e.target.value)} />
        <Input label="حد إعادة الطلب" value={p.reorderLevel} onChange={(e) => p.setReorderLevel(e.target.value)} />
      </div>
    </div>
  );
}
