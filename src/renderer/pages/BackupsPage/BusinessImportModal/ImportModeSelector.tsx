import { GitMerge, ReplaceAll } from 'lucide-react';
import type { BusinessImportMode } from '../../../../shared/types/backup';
import styles from './ImportModeSelector.module.css';

interface ImportModeSelectorProps {
  value: BusinessImportMode;
  onChange: (m: BusinessImportMode) => void;
}

export function ImportModeSelector({ value, onChange }: ImportModeSelectorProps) {
  return (
    <div className={styles.wrap}>
      <span className={styles.lbl}>كيف تريد التعامل مع بيانات العمل الحالية؟</span>
      <div className={styles.grid}>
        <button type="button" className={`${styles.card} ${value === 'merge' ? styles.activeOk : ''}`} onClick={() => onChange('merge')}>
          <span className={styles.ic}><GitMerge size={18} /></span>
          <div className={styles.text}>
            <strong>دمج مع البيانات الحالية <span className={styles.rec}>موصى به</span></strong>
            <small>يحتفظ بكل بياناتك الحالية ويضيف السجلات الجديدة فقط مع تخطي المكررات تلقائياً.</small>
          </div>
        </button>
        <button type="button" className={`${styles.card} ${value === 'replace' ? styles.activeWarn : ''}`} onClick={() => onChange('replace')}>
          <span className={styles.icW}><ReplaceAll size={18} /></span>
          <div className={styles.text}>
            <strong>استبدال والانتقال للملف الجديد</strong>
            <small>يحفظ نسخة أمان تلقائية أولاً، ثم يستبدل بيانات العمل فقط (حسابات الموظفين والإعدادات تبقى كما هي).</small>
          </div>
        </button>
      </div>
    </div>
  );
}
