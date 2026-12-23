import { useState } from 'react';
import { Copy, Eye, EyeOff, KeyRound, Pencil, Power, User } from 'lucide-react';
import type { StaffUser } from '../../../../shared/types/auth';
import { Badge } from '../../../components/common/Badge/Badge';
import { Button } from '../../../components/common/Button/Button';
import { UserAvatar } from '../../../components/common/UserAvatar/UserAvatar';
import { ROLE_META } from '../../../utils/roleMeta';
import styles from './StaffCard.module.css';

interface StaffCardProps {
  user: StaffUser; isCurrent: boolean; onEdit: (u: StaffUser) => void; onToggleActive: (u: StaffUser) => void; onCopy: (text: string, label: string) => void;
}

export function StaffCard({ user, isCurrent, onEdit, onToggleActive, onCopy }: StaffCardProps) {
  const [reveal, setReveal] = useState(false);
  const meta = ROLE_META[user.role];
  const pw = user.credentialPassword;
  return (
    <article className={`${styles.card} ${!user.isActive ? styles.inactive : ''} ${isCurrent ? styles.current : ''}`} style={{ borderInlineStartColor: meta.accent }}>
      <div className={styles.head}>
        <div className={styles.identity}>
          <UserAvatar name={user.fullName} role={user.role} avatarData={user.avatarData} size="md" />
          <div className={styles.names}>
            <div className={styles.nameRow}><strong className={styles.fullName}>{user.fullName}</strong>{isCurrent && <span className={styles.selfTag}>حسابك</span>}</div>
            <span className={styles.handle}><span dir="ltr">@{user.username}</span></span>
          </div>
        </div>
        <span className={`${styles.status} ${user.isActive ? styles.on : styles.off}`}><i className={styles.dot} />{user.isActive ? 'نشط' : 'معطّل'}</span>
      </div>
      <div className={styles.roleRow}><Badge tone={meta.badgeTone}>{meta.labelAr}</Badge><p className={styles.roleDesc}>{meta.descAr}</p></div>
      <div className={styles.vault}>
        <div className={styles.vaultRow}><span className={styles.vaultLabel}><User size={13} />المستخدم</span>
          <div className={styles.vaultVal}><code dir="ltr">{user.username}</code>
            <button type="button" className={styles.ic} onClick={() => onCopy(user.username, 'اسم المستخدم')} title="نسخ اسم المستخدم"><Copy size={13} /></button></div></div>
        <div className={styles.vaultRow}><span className={styles.vaultLabel}><KeyRound size={13} />كلمة المرور</span>
          <div className={styles.vaultVal}><code dir="ltr">{reveal ? (pw ?? '—') : '••••••'}</code>
            <button type="button" className={styles.ic} onClick={() => setReveal((v) => !v)} title={reveal ? 'إخفاء' : 'إظهار'}>{reveal ? <EyeOff size={13} /> : <Eye size={13} />}</button>
            {pw && <button type="button" className={styles.ic} onClick={() => onCopy(pw, 'كلمة المرور')} title="نسخ كلمة المرور"><Copy size={13} /></button>}</div></div>
      </div>
      <div className={styles.footer}>
        <Button variant="secondary" size="sm" className={styles.editBtn} onClick={() => onEdit(user)}><Pencil size={14} /><span>تعديل البيانات</span></Button>
        <Button variant={user.isActive ? 'ghost' : 'secondary'} size="sm" disabled={isCurrent} onClick={() => onToggleActive(user)} title={isCurrent ? 'لا يمكن تعطيل حسابك الحالي' : undefined}>
          <Power size={14} /><span>{isCurrent ? 'حسابك الحالي' : user.isActive ? 'تعطيل' : 'تفعيل'}</span>
        </Button>
      </div>
    </article>
  );
}
