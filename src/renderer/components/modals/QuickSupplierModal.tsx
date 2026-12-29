import { useEffect, useState } from 'react';
import type { Supplier } from '../../../shared/types/inventory';
import { Button } from '../common/Button/Button';
import { Input } from '../common/Input/Input';
import { Modal } from '../common/Modal/Modal';
import styles from './QuickModal.module.css';

interface QuickSupplierModalProps {
  open: boolean; initialName?: string; onClose: () => void;
  onCreated: (supplier: Supplier) => void; onError: (msg: string) => void;
}

export function QuickSupplierModal({ open, initialName = '', onClose, onCreated, onError }: QuickSupplierModalProps) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (open) { setName(initialName); setPhone(''); } }, [open, initialName]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!name.trim()) { onError('اسم المورد مطلوب'); return; }
    if (busy) return; setBusy(true);
    try {
      const created = await window.sdnApi.inventory.createSupplier({ name, phone });
      setName(''); setPhone('');
      onCreated(created); onClose();
    } catch (err) { onError(err instanceof Error ? err.message : 'فشل إضافة المورد'); }
    finally { setBusy(false); }
  };

  return (
    <Modal open={open} title="إضافة مورد جديد" onClose={onClose}>
      <form className={styles.form} onSubmit={submit}>
        <Input label="اسم المورد / الشركة *" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input label="رقم التواصل (اختياري)" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+9665..." />
        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
          <Button type="submit" disabled={busy}>{busy ? 'جاري الحفظ...' : 'حفظ واختيار المورد'}</Button>
        </div>
      </form>
    </Modal>
  );
}
