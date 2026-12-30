import { FolderOpen } from 'lucide-react';
import { Button } from '../../components/common/Button/Button';
import styles from './InstallSteps.module.css';

interface InstallPathStepProps {
  installDir: string; desktop: boolean; startMenu: boolean; startup: boolean; launchAfter: boolean;
  onPickDir: () => void; onDesktop: (v: boolean) => void; onStartMenu: (v: boolean) => void;
  onStartup: (v: boolean) => void; onLaunchAfter: (v: boolean) => void; onNext: () => void;
}

export function InstallPathStep(p: InstallPathStepProps) {
  return (
    <div className={styles.wrap}>
      <div>
        <h2 className={styles.h2}>تثبيت نظام سدن على جهازك</h2>
        <p className={styles.sub}>اختر مجلد التثبيت وخيارات التشغيل المفضلة لديك.</p>
      </div>
      <div className={styles.field}>
        <label className={styles.lbl}>مجلد التثبيت</label>
        <div className={styles.pathRow}>
          <input className={styles.pathIn} dir="ltr" value={p.installDir} readOnly />
          <Button variant="secondary" size="sm" onClick={p.onPickDir}><FolderOpen size={14} /><span>استعراض</span></Button>
        </div>
      </div>
      <div className={styles.checks}>
        <label className={styles.chk}><input type="checkbox" checked={p.desktop} onChange={(e) => p.onDesktop(e.target.checked)} /><span>إنشاء اختصار على سطح المكتب</span></label>
        <label className={styles.chk}><input type="checkbox" checked={p.startMenu} onChange={(e) => p.onStartMenu(e.target.checked)} /><span>إضافة اختصار في قائمة ابدأ</span></label>
        <label className={styles.chk}><input type="checkbox" checked={p.startup} onChange={(e) => p.onStartup(e.target.checked)} /><span>تشغيل التطبيق تلقائياً عند بدء ويندوز</span></label>
        <label className={styles.chk}><input type="checkbox" checked={p.launchAfter} onChange={(e) => p.onLaunchAfter(e.target.checked)} /><span>فتح نظام سدن فور انتهاء التثبيت</span></label>
      </div>
      <div className={styles.foot}>
        <span className={styles.cleanNote}>نسخة إنتاجية نظيفة وجاهزة للعمل المباشر</span>
        <Button size="md" onClick={p.onNext}>التالي: التخصيص والبيانات</Button>
      </div>
    </div>
  );
}
