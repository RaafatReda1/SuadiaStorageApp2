import { useEffect, useState } from 'react';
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
  const [lenMeters, setLenMeters] = useState(() => String(Number(((Number(toLatinDigits(p.lengthCm)) || 360) / 100).toFixed(2))));
  useEffect(() => {
    const curCm = Math.round((Number(toLatinDigits(lenMeters)) || 0) * 100);
    const propCm = Math.round(Number(toLatinDigits(p.lengthCm)) || 0);
    if (propCm > 0 && Math.abs(curCm - propCm) > 1) setLenMeters(String(Number((propCm / 100).toFixed(2))));
  }, [p.lengthCm]);
  const onMetersChange = (val: string) => {
    setLenMeters(val);
    const m = Number(toLatinDigits(val));
    if (Number.isFinite(m) && m > 0) p.setLengthCm(String(Math.round(m * 100)));
  };
  return (
    <div className={styles.wrap}>
      <div className={styles.secHead}><span>بيانات الصنف الجديد والمقاس</span></div>
      <div className={styles.grid}>
        <div className={styles.skuWrap}>
          <Input label="كود الصنف (SKU) *" value={p.skuCode} onChange={(e) => p.setSkuCode(e.target.value)} placeholder="MR-101" required />
          <button type="button" className={styles.sugBtn} onClick={p.onSuggestSku} title="اقتراح كود تلقائي"><Sparkles size={15} /></button>
        </div>
        <Input label="اسم الصنف *" value={p.boardName} onChange={(e) => p.setBoardName(e.target.value)} placeholder="لوح كوريان 3.6 متر" required />
        <Select label="نوع الخامة" value={p.materialType} onChange={(e) => p.setMaterialType(e.target.value as MaterialType)}>
          <option value="wood">خشب / ألواح</option><option value="marble">رخام صناعي / كوارتز</option><option value="other">أخرى</option>
        </Select>
        <SmartCombobox label="الفئة" value={p.categoryId} onChange={p.setCategoryId} placeholder="اختر أو أضف فئة..." options={p.categories.map((c) => ({ value: String(c.id), label: c.name }))} onCreateNew={p.onNewCategory} createLabel="إضافة فئة جديدة" />
        <Input label={`الطول (م • ${p.lengthCm || '360'} سم)`} type="number" step="0.1" min="0.1" value={lenMeters} onChange={(e) => onMetersChange(e.target.value)} />
        <Input label="العرض (سم)" type="number" step="0.5" min="1" value={p.widthCm} onChange={(e) => p.setWidthCm(e.target.value)} />
        <Input label="السماكة (سم)" value={p.thicknessCm} onChange={(e) => p.setThicknessCm(e.target.value)} /><Input label="حد إعادة الطلب (متر)" type="number" step="0.5" min="0" value={p.reorderLevel} onChange={(e) => p.setReorderLevel(e.target.value)} />
      </div>
    </div>
  );
}
