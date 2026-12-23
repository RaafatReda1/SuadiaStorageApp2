import { useState } from 'react';
import { Copy, Eye, EyeOff, Pencil } from 'lucide-react';
import type { StaffRole, StaffUser } from '../../../shared/types/auth';
import { Badge } from '../../components/common/Badge/Badge';
import { Button } from '../../components/common/Button/Button';
import { Card } from '../../components/common/Card/Card';
import { Input } from '../../components/common/Input/Input';
import { Select } from '../../components/common/Select/Select';
import { useStaffManager } from '../../hooks/useStaffManager';
import { ROLE_LABELS_AR } from '../../utils/rolePermissions';
import { EditStaffModal } from './EditStaffModal/EditStaffModal';
import styles from './StaffPage.module.css';

export function StaffPage({ currentUser, onToast }: { currentUser: StaffUser; onToast: (msg: string, tone: 'ok' | 'err' | 'info') => void }) {
  const s = useStaffManager(true);
  const isDev = currentUser.role === 'developer';
  const [shown, setShown] = useState<Record<number, boolean>>({});
  const [editing, setEditing] = useState<StaffUser | null>(null);
  const add = async (e: React.FormEvent) => { e.preventDefault(); try { await s.addStaff(); onToast('تم إنشاء الحساب بنجاح', 'ok'); } catch (err) { onToast(err instanceof Error ? err.message : 'فشل الإنشاء', 'err'); } };
  const copy = (t: string) => { void navigator.clipboard.writeText(t); onToast('تم نسخ كلمة المرور', 'info'); };
  return (
    <div className={styles.page}>
      <Card><form className={styles.form} onSubmit={add}>
        <Input label="اسم المستخدم" dir="ltr" value={s.username} onChange={(e) => s.setUsername(e.target.value)} required />
        <Input label="الاسم الكامل" value={s.fullName} onChange={(e) => s.setFullName(e.target.value)} required />
        <Input label="كلمة المرور" type="password" dir="ltr" value={s.password} onChange={(e) => s.setPassword(e.target.value)} required />
        <Select label="الصلاحية" value={s.role} onChange={(e) => s.setRole(e.target.value as StaffRole)}>
          {isDev && <option value="developer">مطور النظام</option>}<option value="admin">مدير المخزون</option><option value="data_entry">مدخل بيانات</option><option value="viewer">مشاهد تقارير</option>
        </Select>
        <Button type="submit">إضافة مستخدم</Button>
      </form></Card>
      <Card className={styles.list}>{s.users.map((u) => (
        <div key={u.id} className={styles.row}>
          <div><strong>{u.fullName}</strong><div className={styles.meta} dir="ltr">@{u.username}</div></div>
          <div className={styles.cred} dir="ltr">
            <code>{shown[u.id] ? (u.credentialPassword ?? '—') : '••••••'}</code>
            <button className={styles.ic} onClick={() => setShown((p) => ({ ...p, [u.id]: !p[u.id] }))}>{shown[u.id] ? <EyeOff size={14} /> : <Eye size={14} />}</button>
            {u.credentialPassword && <button className={styles.ic} onClick={() => copy(u.credentialPassword ?? '')}><Copy size={14} /></button>}
          </div>
          <Badge tone="lime">{ROLE_LABELS_AR[u.role]}</Badge>
          <div className={styles.acts}><Button variant="ghost" size="sm" onClick={() => setEditing(u)}><Pencil size={14} /></Button><Button variant="secondary" size="sm" onClick={() => s.toggleActive(u)}>{u.isActive ? 'تعطيل' : 'تفعيل'}</Button></div>
        </div>
      ))}</Card>
      <EditStaffModal user={editing} isDev={isDev} onClose={() => setEditing(null)} onSaved={() => { onToast('تم تحديث بيانات الحساب', 'ok'); void s.reload(); }} onError={(m) => onToast(m, 'err')} />
    </div>
  );
}