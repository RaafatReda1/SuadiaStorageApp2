import { Database, FileSpreadsheet, FolderInput, ShieldCheck } from 'lucide-react';
import styles from './BusinessImportHub.module.css';

interface BusinessImportHubProps {
  busy: boolean;
  onPickExcel: () => void;
  onPickBackupFolder: () => void;
  onPickDbFile: () => void;
}

export function BusinessImportHub({ busy, onPickExcel, onPickBackupFolder, onPickDbFile }: BusinessImportHubProps) {
  return (
    <section className={styles.wrap}>
      <div className={styles.label}>
        <span className={styles.title}>استيراد إلى البيانات الحالية</span>
        <span className={styles.safe}><ShieldCheck size={12} /><span>الموظفون محميون</span></span>
      </div>
      <div className={styles.grid}>
        <button type="button" className={`${styles.btn} ${styles.excel}`} disabled={busy} onClick={onPickExcel}>
          <span className={styles.bIc}><FileSpreadsheet size={18} /></span>
          <div className={styles.bText}><strong>ملف Excel</strong><small>استيراد ذكي مع معاينة</small></div>
        </button>
        <button type="button" className={styles.btn} disabled={busy} onClick={onPickBackupFolder}>
          <span className={styles.bIc}><FolderInput size={18} /></span>
          <div className={styles.bText}><strong>مجلد نسخة احتياطية</strong><small>دمج أو استبدال بأمان</small></div>
        </button>
        <button type="button" className={styles.btn} disabled={busy} onClick={onPickDbFile}>
          <span className={styles.bIc}><Database size={18} /></span>
          <div className={styles.bText}><strong>ملف قاعدة بيانات (.db)</strong><small>نقل الأصناف والحركات</small></div>
        </button>
      </div>
    </section>
  );
}
