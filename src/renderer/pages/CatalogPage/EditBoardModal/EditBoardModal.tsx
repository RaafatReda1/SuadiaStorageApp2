import { useState } from 'react';
import { Save, Wand2 } from 'lucide-react';
import type { BoardWithStock, Category, ColorSurface, MaterialType, Supplier } from '../../../../shared/types/inventory';
import { Button } from '../../../components/common/Button/Button';
import { Input } from '../../../components/common/Input/Input';
import { Modal } from '../../../components/common/Modal/Modal';
import { Select } from '../../../components/common/Select/Select';
import { useBoardEditor } from '../../../hooks/useBoardEditor';
import { suggestNextSku } from '../../../utils/suggestNextCodes';
import { BoardModalPreview } from './BoardModalPreview';
import { BoardVariantsEditor } from './BoardVariantsEditor';
import styles from './EditBoardModal.module.css';

interface EditBoardModalProps {
  open: boolean; board: BoardWithStock | null; boards: BoardWithStock[]; categories: Category[]; colors: ColorSurface[];
  suppliers: Supplier[]; onClose: () => void; onSaved: (msg: string) => void; onError: (msg: string) => void; onColorAdded?: () => void;
}

export function EditBoardModal(p: EditBoardModalProps) {
  const f = useBoardEditor(p.open, p.board, p.boards, p.onSaved, p.onError, p.onClose);
  const [extraColors, setExtraColors] = useState<ColorSurface[]>([]);
  const allColors = [...extraColors.filter((ec) => !p.colors.some((c) => c.id === ec.id)), ...p.colors];
  const selColor = allColors.find((c) => String(c.id) === f.colorId) ?? null;
  const onNewCol = (c: ColorSurface, main: boolean, prev?: number | null) => { setExtraColors((x) => [c, ...x]); if (main || !f.colorId || (prev && f.colorId === String(prev)) || selColor?.primaryName.trim().toLowerCase() === c.primaryName.trim().toLowerCase()) f.setColorId(String(c.id)); p.onColorAdded?.(); };
  return (
    <Modal open={p.open} title={p.board ? `تعديل الصنف: ${p.board.name}` : 'إضافة صنف جديد للدليل'} wide onClose={p.onClose}>
      <form className={styles.form} onSubmit={(e) => void f.submit(e)}>
        <BoardModalPreview color={selColor} boardName={f.name} marginPct={f.marginPct} onColorCreated={(c) => onNewCol(c, true)} />
        <div className={styles.row3}>
          <div className={styles.skuWrap}><Input label="كود الصنف (SKU) *" dir="ltr" value={f.skuCode} onChange={(e) => f.setSkuCode(e.target.value)} required /><button type="button" className={styles.wand} onClick={() => f.setSkuCode(suggestNextSku(p.boards, f.materialType))} title="توليد كود مقترح"><Wand2 size={14} /></button></div>
          <Input label="اسم الصنف *" value={f.name} onChange={(e) => f.setName(e.target.value)} placeholder="مثال: Corian أو كالاكاتا" required />
          <Select label="نوع الخامة" value={f.materialType} onChange={(e) => f.setMaterialType(e.target.value as MaterialType)}><option value="marble">رخام / كوارتز</option><option value="wood">خشب</option><option value="other">أخرى</option></Select>
        </div>
        <div className={styles.row3}>
          <Select label="الفئة" value={f.categoryId} onChange={(e) => f.setCategoryId(e.target.value)}><option value="">بدون فئة</option>{p.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          <Select label="اللون الرئيسي" value={f.colorId} onChange={(e) => f.setColorId(e.target.value)}><option value="">لون افتراضي</option>{allColors.map((c) => <option key={c.id} value={c.id}>{c.primaryName}</option>)}</Select>
          <Select label="المورد الأساسي" value={f.supplierId} onChange={(e) => f.setSupplierId(e.target.value)}><option value="">غير محدد</option>{p.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
        </div>
        <div className={styles.row4}>
          <Input label="الطول (سم) *" type="number" min={1} value={f.lengthCm} onChange={(e) => f.setLengthCm(e.target.value)} required /><Input label="العرض (سم) *" type="number" min={1} value={f.widthCm} onChange={(e) => f.setWidthCm(e.target.value)} required /><Input label="السُمك (سم)" type="number" step="0.1" value={f.thicknessCm} onChange={(e) => f.setThicknessCm(e.target.value)} /><Input label="حد إعادة الطلب (متر)" type="number" step="0.5" min={0} value={f.reorderLevel} onChange={(e) => f.setReorderLevel(e.target.value)} />
        </div>
        <div className={styles.row4}>
          <Input label="تكلفة المتر (ر.س) (اختياري)" type="number" step="0.01" min="0" value={f.costPerM} onChange={(e) => f.setCostFromMeter(e.target.value)} placeholder="اختياري" /><Input label="تكلفة اللوح (اختياري)" type="number" step="0.01" min="0" value={f.cost} onChange={(e) => f.setCostFromBoard(e.target.value)} placeholder="اختياري" /><Input label="سعر بيع المتر 1D (اختياري)" type="number" step="0.01" min="0" value={f.price1d} onChange={(e) => f.setSellFromMeter(e.target.value)} placeholder="اختياري" /><Input label="سعر بيع اللوح (اختياري)" type="number" step="0.01" min="0" value={f.sellingPrice} onChange={(e) => f.setSellFromBoard(e.target.value)} placeholder="اختياري" />
        </div>
        <BoardVariantsEditor rows={f.variantRows} colors={allColors} onColorCreated={(c, prev) => onNewCol(c, false, prev)} onAdd={f.addVariantRow} onUpdate={f.updateVariantRow} onRemove={f.removeVariantRow} />
        <div className={styles.actions}><Button type="button" variant="ghost" onClick={p.onClose}>إلغاء</Button><Button type="submit" disabled={f.busy}><Save size={15} /><span>{f.busy ? 'جاري الحفظ...' : p.board ? 'حفظ التغييرات' : 'إضافة الصنف'}</span></Button></div>
      </form>
    </Modal>
  );
}
