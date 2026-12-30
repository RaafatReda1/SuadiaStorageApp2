import { CheckCircle2, Play } from 'lucide-react';
import { motion } from 'framer-motion';
import type { InstallerProgressEvent } from '../../../shared/types/installer';
import { Button } from '../../components/common/Button/Button';
import styles from './InstallProgressStep.module.css';

interface InstallProgressStepProps {
  done: boolean; isUninstalling: boolean; progress: InstallerProgressEvent;
  onFinish: () => void;
}

export function InstallProgressStep({ done, isUninstalling, progress, onFinish }: InstallProgressStepProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.center}>
        {done && <motion.span className={styles.okIc} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}><CheckCircle2 size={46} /></motion.span>}
        <h2 className={styles.title}>
          {done ? (isUninstalling ? 'تم إلغاء التثبيت بنجاح' : 'نظام سدن جاهز للاستخدام') : (isUninstalling ? 'جاري إزالة نظام سدن...' : 'جاري تثبيت نظام سدن...')}
        </h2>
        <p className={styles.step}>{progress.stepAr}</p>
        <div className={styles.bar}><div className={styles.fill} style={{ width: `${progress.pct}%` }} /></div>
        <span className={`${styles.pct} num`}>{progress.pct}%</span>
        {done && (
          <div className={styles.btnWrap}>
            <Button size="md" onClick={onFinish}>
              {!isUninstalling && <Play size={15} />}
              <span>{isUninstalling ? 'إغلاق المعالج' : 'تشغيل نظام سدن الآن'}</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
