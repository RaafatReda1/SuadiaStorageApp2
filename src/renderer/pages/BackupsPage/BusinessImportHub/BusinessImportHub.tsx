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
      <div className={styles.head}>
        <div className={styles.tRow}>
          <span className={styles.ic}><FolderInput size={17} /></span>
          <div>
            <h3 className={styles.title}>استيراد بيانات العمل (دمج أو استبدال)</h3>
            <p className={styles.sub}>استورد من أي ملف Excel بأي تنسيق أو من نسخة/قاعدة بيانات أخرى — دون المساس بحسابات المدراء والموظفين أو إعدادات التطبيق.</p>
          </div>
        </div>
        <span className={styles.safe}><ShieldCheck size={13} /><span>حسابات الموظفين محمية 100%</span></span>
      </div>
      <div className={styles.grid}>
        <button type="button" className={`${styles.btn} ${styles.excel}`} disabled={busy} onClick={onPickExcel}>
          <span className={styles.bIc}><FileSpreadsheet size={20} /></span>
          <div className={styles.bText}><strong>استيراد ذكي من أي ملف Excel</strong><small>يكتشف صف العناوين والأوراق والأعمدة تلقائياً مع معاينة</small></div>
        </button>
        <button type="button" className={styles.btn} disabled={busy} onClick={onPickBackupFolder}>
          <span className={styles.bIc}><FolderInput size={20} /></span>
          <div className={styles.bText}><strong>استيراد من مجلد نسخة احتياطية</strong><small>دمج بيانات العمل أو التحول للنسخة مع نسخة أمان تلقائية</small></div>
        </button>
        <button type="button" className={styles.btn} disabled={busy} onClick={onPickDbFile}>
          <span className={styles.bIc}><Database size={20} /></span>
          <div className={styles.bText}><strong>استيراد ملف قاعدة بيانات (.db)</strong><small>نقل الأصناف والأرصدة والحركات فقط من ملف SQLite خارجي</small></div>
        </button>
      </div>
    </section>
  );
}
