import { AlertCircle, RefreshCw, Trash2 } from 'lucide-react';
import type { ExistingInstallInfo } from '../../../shared/types/installer';
import { Button } from '../../components/common/Button/Button';
import styles from './ExistingInstallView.module.css';

interface ExistingInstallViewProps {
  existing: ExistingInstallInfo; keepData: boolean; uninstallOnly: boolean; error: string | null;
  onKeepData: (v: boolean) => void; onUninstall: () => void; onReinstall: () => void;
}

export function ExistingInstallView({ existing, keepData, uninstallOnly, error, onKeepData, onUninstall, onReinstall }: ExistingInstallViewProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.alert}>
        <AlertCircle size={20} />
        <div>
          <strong>تم العثور على نسخة مثبّتة من نظام سدن على هذا الجهاز</strong>
          <p>المسار الحالي: <code dir="ltr">{existing.installDir}</code> • الإصدار: <span className="num">{existing.version ?? '1.0.0'}</span></p>
        </div>
      </div>
      <label className={styles.keepBox}>
        <input type="checkbox" checked={keepData} onChange={(e) => onKeepData(e.target.checked)} />
        <div><strong>الاحتفاظ ببيانات المخزون والنسخ الاحتياطية عند الإزالة</strong><span>نوصي بإبقاء هذا الخيار مفعلاً لحماية سجلاتك الحالية في حالة التحديث أو إعادة التثبيت.</span></div>
      </label>
      {error && <div className={styles.err}>{error}</div>}
      <div className={styles.acts}>
        <Button variant="danger" size="md" onClick={onUninstall}><Trash2 size={15} /><span>إلغاء تثبيت النظام</span></Button>
        {!uninstallOnly && <Button size="md" onClick={onReinstall}><RefreshCw size={15} /><span>تحديث / إعادة التثبيت</span></Button>}
      </div>
    </div>
  );
}
