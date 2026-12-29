import { useEffect, useState } from 'react';
import type { Client, ClientType } from '../../../shared/types/inventory';
import { Button } from '../common/Button/Button';
import { Input } from '../common/Input/Input';
import { Modal } from '../common/Modal/Modal';
import { Select } from '../common/Select/Select';
import styles from './QuickModal.module.css';

interface QuickClientModalProps {
  open: boolean; initialName?: string; onClose: () => void;
  onCreated: (client: Client) => void; onError: (msg: string) => void;
}

export function QuickClientModal({ open, initialName = '', onClose, onCreated, onError }: QuickClientModalProps) {
  const [name, setName] = useState(initialName);
  const [clientType, setClientType] = useState<ClientType>('client');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (open) { setName(initialName); setPhone(''); } }, [open, initialName]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!name.trim()) { onError('اسم العميل أو المشروع مطلوب'); return; }
    if (busy) return; setBusy(true);
    try {
      const created = await window.sdnApi.inventory.createClient({ name, clientType, phone });
      setName(''); setPhone(''); setClientType('client');
      onCreated(created); onClose();
    } catch (err) { onError(err instanceof Error ? err.message : 'فشل إضافة العميل'); }
    finally { setBusy(false); }
  };

  return (
    <Modal open={open} title="إضافة عميل / مشروع جديد" onClose={onClose}>
      <form className={styles.form} onSubmit={submit}>
        <Input label="اسم العميل أو المشروع *" value={name} onChange={(e) => setName(e.target.value)} required />
        <Select label="النوع" value={clientType} onChange={(e) => setClientType(e.target.value as ClientType)}>
          <option value="client">عميل</option><option value="project">مشروع</option><option value="workshop">ورشة داخلية</option>
        </Select>
        <Input label="رقم الجوال (اختياري)" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+9665..." />
        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
          <Button type="submit" disabled={busy}>{busy ? 'جاري الحفظ...' : 'حفظ واختيار العميل'}</Button>
        </div>
      </form>
    </Modal>
  );
}
