import { useEffect, useState } from 'react';
import { FolderOpen, Save } from 'lucide-react';
import type { AppPreferences } from '../../../../shared/types/installer';
import { Button } from '../../common/Button/Button';
import { Modal } from '../../common/Modal/Modal';
import styles from './PreferencesModal.module.css';

interface PreferencesModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (prefs: AppPreferences) => void;
  onError: (msg: string) => void;
}

export function PreferencesModal({ open, onClose, onSaved, onError }: PreferencesModalProps) {
  const [form, setForm] = useState<AppPreferences>({ companyName: '', companyPhone: '', backupDir: '', defaultTheme: 'light', autoBackupOnExit: false, firstSetupDone: true });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    window.sdnApi.preferences?.get().then(setForm).catch(() => {});
  }, [open]);

  const pickDir = async () => {
    const dir = await window.sdnApi.preferences?.pickBackupDir();
    if (dir) setForm((f) => ({ ...f, backupDir: dir }));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    try { const next = await window.sdnApi.preferences.save(form); onSaved(next); onClose(); }
    catch { onError('تعذر حفظ التفضيلات'); } finally { setSaving(false); }
  };

  return (
    <Modal open={open} title="تفضيلات وإعدادات النظام" onClose={onClose}>
      <form className={styles.form} onSubmit={(e) => void save(e)}>
        <div className={styles.row}>
          <label className={styles.fld}><span>اسم المؤسسة / المعرض</span><input value={form.companyName} onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))} placeholder="يظهر في التقارير..." /></label>
          <label className={styles.fld}><span>هاتف المؤسسة</span><input dir="ltr" value={form.companyPhone} onChange={(e) => setForm((f) => ({ ...f, companyPhone: e.target.value }))} placeholder="05xxxxxxxx" /></label>
        </div>
        <div className={styles.fld}>
          <span>مسار النسخ الاحتياطي الافتراضي</span>
          <div className={styles.dirRow}><input dir="ltr" value={form.backupDir} readOnly /><Button type="button" variant="secondary" size="sm" onClick={() => void pickDir()}><FolderOpen size={14} /><span>تغيير</span></Button></div>
        </div>
        <label className={styles.chk}><input type="checkbox" checked={form.autoBackupOnExit} onChange={(e) => setForm((f) => ({ ...f, autoBackupOnExit: e.target.checked }))} /><span>إنشاء نسخة أمان تلقائية عند إغلاق البرنامج</span></label>
        <div className={styles.acts}><Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button><Button type="submit" disabled={saving}><Save size={14} /><span>{saving ? 'جاري الحفظ...' : 'حفظ التفضيلات'}</span></Button></div>
      </form>
    </Modal>
  );
}
