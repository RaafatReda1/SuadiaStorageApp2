import { useEffect, useState, type CSSProperties } from 'react';
import { Check, RefreshCw, Trash2, Upload } from 'lucide-react';
import type { StaffUser } from '../../../../shared/types/auth';
import { ROLE_META } from '../../../utils/roleMeta';
import { Badge } from '../../common/Badge/Badge';
import { Button } from '../../common/Button/Button';
import { Modal } from '../../common/Modal/Modal';
import { UserAvatar } from '../../common/UserAvatar/UserAvatar';
import styles from './AvatarManagerModal.module.css';

interface AvatarManagerModalProps {
  open: boolean; user: StaffUser; onClose: () => void;
  onSave: (dataUrl: string | null) => Promise<void>; onError: (msg: string) => void;
}

export function AvatarManagerModal({ open, user, onClose, onSave, onError }: AvatarManagerModalProps) {
  const [staged, setStaged] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!open) setStaged(undefined); }, [open]);
  const meta = ROLE_META[user.role];
  const shown = staged ?? user.avatarData ?? null;
  const pick = async () => {
    const fn = window.sdnApi.auth.pickAvatarImage;
    if (!fn) { onError('يرجى إعادة تشغيل التطبيق لتفعيل رفع الصور'); return; }
    try { const next = await fn(); if (next) setStaged(next); }
    catch (err) { const m = err instanceof Error ? err.message : String(err); onError(/No handler registered/i.test(m) ? 'تم تحديث البرنامج — يرجى إعادة تشغيل التطبيق (أو كتابة rs في الطرفية) لتفعيل رفع الصور' : m); }
  };
  const commit = async (val: string | null) => {
    setBusy(true);
    try { await onSave(val); onClose(); } catch (err) { onError(err instanceof Error ? err.message : 'تعذر حفظ الصورة'); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} title="الصورة الشخصية" onClose={onClose}>
      <div className={styles.wrap} style={{ '--av-accent': meta.accent } as CSSProperties}>
        <div className={styles.stage}>
          <div className={styles.frame}>{shown ? <img src={shown} alt={user.fullName} className={styles.photo} /> : <div className={styles.emblemScale}><UserAvatar name={user.fullName} role={user.role} size="xl" /></div>}</div>
          {staged !== undefined && <span className={styles.draftTag}>معاينة الصورة الجديدة قبل الحفظ</span>}
          <strong className={styles.name}>{user.fullName}</strong>
          <Badge tone={meta.badgeTone}>{meta.labelAr}</Badge>
        </div>
        <div className={styles.actions}>
          {staged !== undefined
            ? <><Button size="sm" disabled={busy} onClick={() => void commit(staged)}><Check size={15} /><span>{busy ? 'جاري الحفظ...' : 'حفظ الصورة'}</span></Button><Button variant="secondary" size="sm" disabled={busy} onClick={() => void pick()}><RefreshCw size={14} /><span>اختيار صورة أخرى</span></Button><Button variant="ghost" size="sm" disabled={busy} onClick={() => setStaged(undefined)}>إلغاء المعاينة</Button></>
            : <><Button size="sm" disabled={busy} onClick={() => void pick()}><Upload size={15} /><span>{user.avatarData ? 'تغيير الصورة' : 'رفع صورة'}</span></Button>{user.avatarData && <Button variant="danger" size="sm" disabled={busy} onClick={() => void commit(null)}><Trash2 size={14} /><span>إزالة الصورة</span></Button>}<Button variant="ghost" size="sm" onClick={onClose}>إغلاق</Button></>}
        </div>
      </div>
    </Modal>
  );
}
