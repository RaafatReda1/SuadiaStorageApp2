import { useEffect, useState } from 'react';
import type { Category, MaterialType } from '../../../shared/types/inventory';
import { Button } from '../common/Button/Button';
import { Input } from '../common/Input/Input';
import { Modal } from '../common/Modal/Modal';
import { Select } from '../common/Select/Select';
import styles from './QuickModal.module.css';

interface QuickCategoryModalProps {
  open: boolean; initialName?: string; onClose: () => void;
  onCreated: (cat: Category) => void; onError: (msg: string) => void;
}

export function QuickCategoryModal({ open, initialName = '', onClose, onCreated, onError }: QuickCategoryModalProps) {
  const [name, setName] = useState(initialName);
  const [material, setMaterial] = useState<MaterialType>('marble');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (open) setName(initialName); }, [open, initialName]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!name.trim()) { onError('اسم الفئة مطلوب'); return; }
    if (busy) return; setBusy(true);
    try {
      const created = await window.sdnApi.inventory.createCategory(name, material);
      setName(''); setMaterial('marble');
      onCreated(created); onClose();
    } catch (err) { onError(err instanceof Error ? err.message : 'فشل إضافة الفئة'); }
    finally { setBusy(false); }
  };

  return (
    <Modal open={open} title="إضافة فئة جديدة" onClose={onClose}>
      <form className={styles.form} onSubmit={submit}>
        <Input label="اسم الفئة *" value={name} onChange={(e) => setName(e.target.value)} required />
        <Select label="نوع الخامة" value={material} onChange={(e) => setMaterial(e.target.value as MaterialType)}>
          <option value="marble">رخام صناعي / كوارتز</option>
          <option value="wood">خشب</option>
          <option value="other">أخرى</option>
        </Select>
        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
          <Button type="submit" disabled={busy}>{busy ? 'جاري الحفظ...' : 'حفظ واختيار الفئة'}</Button>
        </div>
      </form>
    </Modal>
  );
}
