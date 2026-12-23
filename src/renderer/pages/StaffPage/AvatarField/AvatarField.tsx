import { useState } from 'react';
import { Eye, Trash2, Upload } from 'lucide-react';
import type { StaffRole } from '../../../../shared/types/auth';
import { Button } from '../../../components/common/Button/Button';
import { Modal } from '../../../components/common/Modal/Modal';
import { UserAvatar } from '../../../components/common/UserAvatar/UserAvatar';
import styles from './AvatarField.module.css';

interface AvatarFieldProps {
  name: string; role: StaffRole; avatarData: string | null;
  onChange: (next: string | null) => void; onError: (msg: string) => void;
}

export function AvatarField({ name, role, avatarData, onChange, onError }: AvatarFieldProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const pick = async () => {
    const fn = window.sdnApi.auth.pickAvatarImage;
    if (!fn) { onError('يرجى إعادة تشغيل التطبيق لتفعيل رفع الصور'); return; }
    try { const dataUrl = await fn(); if (dataUrl) onChange(dataUrl); }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تحميل الصورة';
      onError(/No handler registered/i.test(msg) ? 'تم تحديث البرنامج — يرجى إعادة تشغيل التطبيق (أو كتابة rs في الطرفية) لتفعيل رفع الصور' : msg);
    }
  };
  return (
    <div className={styles.wrap}>
      <UserAvatar name={name || 'مستخدم'} role={role} avatarData={avatarData} size="lg" editable={!avatarData} onClick={() => (avatarData ? setPreviewOpen(true) : void pick())} title={avatarData ? 'معاينة الصورة' : 'اختر صورة'} />
      <div className={styles.info}>
        <span className={styles.label}>الصورة الشخصية (تُحفظ داخل التطبيق)</span>
        <span className={styles.hint}>تُقص تلقائياً بدقة 256×256 وتعمل بدون إنترنت</span>
        <div className={styles.btns}>
          {avatarData && <Button type="button" variant="secondary" size="sm" onClick={() => setPreviewOpen(true)}><Eye size={14} /><span>معاينة</span></Button>}
          <Button type="button" variant="secondary" size="sm" onClick={() => void pick()}><Upload size={14} /><span>{avatarData ? 'تغيير الصورة' : 'رفع صورة'}</span></Button>
          {avatarData && <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}><Trash2 size={14} /><span>إزالة</span></Button>}
        </div>
      </div>
      <Modal open={previewOpen} title={`معاينة الصورة: ${name || 'الموظف'}`} onClose={() => setPreviewOpen(false)}>
        <div className={styles.previewBox}>
          {avatarData && <img src={avatarData} alt={name} className={styles.previewImg} />}
          <div className={styles.previewActs}>
            <Button type="button" size="sm" onClick={() => { setPreviewOpen(false); void pick(); }}><Upload size={14} /><span>تغيير الصورة</span></Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setPreviewOpen(false)}>إغلاق</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
