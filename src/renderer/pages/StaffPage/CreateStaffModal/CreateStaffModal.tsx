import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import type { StaffRole } from '../../../../shared/types/auth';
import { Button } from '../../../components/common/Button/Button';
import { Input } from '../../../components/common/Input/Input';
import { Modal } from '../../../components/common/Modal/Modal';
import { AvatarField } from '../AvatarField/AvatarField';
import { RoleCardPicker } from '../RoleCardPicker/RoleCardPicker';
import styles from './CreateStaffModal.module.css';

interface CreateStaffModalProps {
  open: boolean; isDev: boolean; onClose: () => void; onCreated: () => void; onError: (msg: string) => void;
}

export function CreateStaffModal({ open, isDev, onClose, onCreated, onError }: CreateStaffModalProps) {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<StaffRole>('data_entry');
  const [avatarData, setAvatarData] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reset = () => { setFullName(''); setUsername(''); setPassword(''); setRole('data_entry'); setAvatarData(null); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await window.sdnApi.auth.createStaff({ fullName, username, password, role, avatarData }); reset(); onCreated(); onClose(); }
    catch (err) { onError(err instanceof Error ? err.message : 'فشل إنشاء الحساب'); }
    finally { setBusy(false); }
  };

  return (
    <Modal open={open} title="إضافة موظف جديد" wide onClose={onClose}>
      <form className={styles.form} onSubmit={submit}>
        <AvatarField name={fullName} role={role} avatarData={avatarData} onChange={setAvatarData} onError={onError} />
        <div className={styles.row}>
          <Input label="الاسم الكامل *" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="مثال: أحمد العتيبي" required />
          <Input label="اسم المستخدم *" dir="ltr" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="ahmed_ops" required />
        </div>
        <Input label="كلمة المرور *" type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="6 أحرف أو أكثر" required />
        <RoleCardPicker value={role} isDev={isDev} onChange={setRole} />
        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
          <Button type="submit" disabled={busy}><UserPlus size={16} /><span>{busy ? 'جاري الإنشاء...' : 'إنشاء الحساب'}</span></Button>
        </div>
      </form>
    </Modal>
  );
}
