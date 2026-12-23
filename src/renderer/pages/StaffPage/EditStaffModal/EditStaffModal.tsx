import { useEffect, useState } from 'react';
import type { StaffRole, StaffUser } from '../../../../shared/types/auth';
import { Button } from '../../../components/common/Button/Button';
import { Input } from '../../../components/common/Input/Input';
import { Modal } from '../../../components/common/Modal/Modal';
import { Select } from '../../../components/common/Select/Select';
import styles from './EditStaffModal.module.css';

interface EditStaffModalProps {
  user: StaffUser | null; isDev: boolean; onClose: () => void; onSaved: () => void; onError: (msg: string) => void;
}

export function EditStaffModal({ user, isDev, onClose, onSaved, onError }: EditStaffModalProps) {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<StaffRole>('viewer');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName); setUsername(user.username); setPassword(user.credentialPassword ?? ''); setRole(user.role);
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    try { await window.sdnApi.auth.updateStaff({ id: user.id, fullName, username, role, password: password.trim() || undefined }); onSaved(); onClose(); }
    catch (err) { onError(err instanceof Error ? err.message : 'فشل التعديل'); }
    finally { setBusy(false); }
  };

  return (
    <Modal open={Boolean(user)} title={`تعديل حساب: ${user?.fullName ?? ''}`} onClose={onClose}>
      <form className={styles.form} onSubmit={submit}>
        <Input label="الاسم الكامل *" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        <Input label="اسم المستخدم *" dir="ltr" value={username} onChange={(e) => setUsername(e.target.value)} required />
        <Input label="كلمة المرور (جديدة أو الحالية)" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="اتركها فارغة لعدم التغيير" />
        <Select label="الصلاحية" value={role} onChange={(e) => setRole(e.target.value as StaffRole)}>
          {isDev && <option value="developer">مطور النظام</option>}
          <option value="admin">مدير المخزون</option><option value="data_entry">مدخل بيانات</option><option value="viewer">مشاهد تقارير</option>
        </Select>
        <div className={styles.actions}><Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button><Button type="submit" disabled={busy}>{busy ? 'جاري الحفظ...' : 'حفظ التغييرات'}</Button></div>
      </form>
    </Modal>
  );
}