import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import type { StaffRole, StaffUser } from '../../../../shared/types/auth';
import { Button } from '../../../components/common/Button/Button';
import { Input } from '../../../components/common/Input/Input';
import { Modal } from '../../../components/common/Modal/Modal';
import { AvatarField } from '../AvatarField/AvatarField';
import { RoleCardPicker } from '../RoleCardPicker/RoleCardPicker';
import styles from './EditStaffModal.module.css';

interface EditStaffModalProps {
  user: StaffUser | null; isDev: boolean; onClose: () => void; onSaved: (u: StaffUser) => void; onError: (msg: string) => void;
}

export function EditStaffModal({ user, isDev, onClose, onSaved, onError }: EditStaffModalProps) {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<StaffRole>('viewer');
  const [avatarData, setAvatarData] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!user) return; setFullName(user.fullName); setUsername(user.username); setPassword(user.credentialPassword ?? ''); setRole(user.role); setAvatarData(user.avatarData ?? null); }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    try { const updated = await window.sdnApi.auth.updateStaff({ id: user.id, fullName, username, role, avatarData, password: password.trim() || undefined }); onSaved(updated); onClose(); }
    catch (err) { onError(err instanceof Error ? err.message : 'فشل التعديل'); }
    finally { setBusy(false); }
  };

  return (
    <Modal open={Boolean(user)} title={`تعديل حساب: ${user?.fullName ?? ''}`} wide onClose={onClose}>
      <form className={styles.form} onSubmit={submit}>
        <AvatarField name={fullName} role={role} avatarData={avatarData} onChange={setAvatarData} onError={onError} />
        <div className={styles.row}><Input label="الاسم الكامل *" value={fullName} onChange={(e) => setFullName(e.target.value)} required /><Input label="اسم المستخدم *" dir="ltr" value={username} onChange={(e) => setUsername(e.target.value)} required /></div>
        <Input label="كلمة المرور (الحالية أو جديدة)" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} hint="اتركها فارغة إذا كنت لا تريد تغيير كلمة المرور" />
        <RoleCardPicker value={role} isDev={isDev} onChange={setRole} />
        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
          <Button type="submit" disabled={busy}><Save size={16} /><span>{busy ? 'جاري الحفظ...' : 'حفظ التغييرات'}</span></Button>
        </div>
      </form>
    </Modal>
  );
}
