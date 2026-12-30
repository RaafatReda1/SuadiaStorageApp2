import { Database, FileSpreadsheet, FolderOpen, ShieldCheck } from 'lucide-react';
import type { ImportCompatibilityResult } from '../../../shared/types/installer';
import { Button } from '../../components/common/Button/Button';
import styles from './InstallSteps.module.css';

interface InstallPreferencesStepProps {
  companyName: string; defaultTheme: 'light' | 'dark'; backupDir: string;
  hasOldData: boolean; checkingImport: boolean; importResult: ImportCompatibilityResult | null; error: string | null;
  onCompanyName: (v: string) => void; onTheme: (t: 'light' | 'dark') => void; onPickBackup: () => void;
  onHasOldData: (v: boolean) => void; onPickImport: (m: 'file' | 'folder') => void; onClearImport: () => void;
  onBack: () => void; onInstall: () => void;
}

export function InstallPreferencesStep(p: InstallPreferencesStepProps) {
  return (
    <div className={styles.wrap}>
      <div><h2 className={styles.h2}>تفضيلات المنشأة واستيراد البيانات</h2><p className={styles.sub}>خصّص بيانات منشأتك أو افحص ملفاً سابقاً للتأكد من سلامته قبل التثبيت.</p></div>
      <div className={styles.twoCol}>
        <div className={styles.field}><label className={styles.lbl}>اسم المؤسسة / المعرض (اختياري)</label><input className={styles.txtIn} value={p.companyName} onChange={(e) => p.onCompanyName(e.target.value)} placeholder="يظهر في رأس التقارير..." /></div>
        <div className={styles.field}><label className={styles.lbl}>المظهر الافتراضي</label><div className={styles.themeRow}><button type="button" className={`${styles.themeBtn} ${p.defaultTheme === 'light' ? styles.themeActive : ''}`} onClick={() => p.onTheme('light')}>فاتح</button><button type="button" className={`${styles.themeBtn} ${p.defaultTheme === 'dark' ? styles.themeActive : ''}`} onClick={() => p.onTheme('dark')}>داكن</button></div></div>
      </div>
      <div className={styles.field}>
        <label className={styles.lbl}>مسار حفظ النسخ الاحتياطية</label>
        <div className={styles.pathRow}><input className={styles.pathIn} dir="ltr" value={p.backupDir} readOnly /><Button variant="secondary" size="sm" onClick={p.onPickBackup}><FolderOpen size={14} /><span>تغيير</span></Button></div>
      </div>
      <div className={styles.importBox}>
        <label className={styles.chk}><input type="checkbox" checked={p.hasOldData} onChange={(e) => p.onHasOldData(e.target.checked)} /><span>أملك ملف Excel أو قاعدة بيانات سابقة أرغب باستيرادها بأمان</span></label>
        {p.hasOldData && (
          <>
            <div className={styles.importActs}>
              <Button variant="secondary" size="sm" disabled={p.checkingImport} onClick={() => p.onPickImport('file')}><FileSpreadsheet size={14} /><span>{p.checkingImport ? 'جاري الفحص...' : 'اختيار Excel أو .db'}</span></Button>
              <Button variant="secondary" size="sm" disabled={p.checkingImport} onClick={() => p.onPickImport('folder')}><Database size={14} /><span>مجلد نسخة سابقة</span></Button>
              {p.importResult && <Button variant="ghost" size="sm" onClick={p.onClearImport}>إلغاء الملف</Button>}
            </div>
            {p.importResult && <div className={p.importResult.valid ? styles.badgeOk : styles.badgeErr}>{p.importResult.valid ? <ShieldCheck size={14} style={{ verticalAlign: 'middle', marginInlineEnd: 6 }} /> : null}{p.importResult.valid ? `${p.importResult.fileName}: ${p.importResult.summaryAr}` : p.importResult.errorAr}</div>}
          </>
        )}
      </div>
      {p.error && <div className={styles.badgeErr}>{p.error}</div>}
      <div className={styles.foot}><Button variant="ghost" size="md" onClick={p.onBack}>رجوع</Button><Button size="md" disabled={p.hasOldData && Boolean(p.importResult && !p.importResult.valid)} onClick={p.onInstall}>تثبيت النظام الآن</Button></div>
    </div>
  );
}
