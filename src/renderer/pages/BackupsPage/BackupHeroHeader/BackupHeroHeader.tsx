import { Archive, Clock, FolderOpen, FolderSearch, HardDrive, ShieldCheck, Zap } from 'lucide-react';
import { Button } from '../../../components/common/Button/Button';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import { BACKUP_HELP } from '../../../utils/backupPresets';
import { formatDate } from '../../../utils/formatDate';
import styles from './BackupHeroHeader.module.css';

interface BackupHeroHeaderProps {
  count: number; lastDate: string | null; defaultPath: string;
  canCreate: boolean; creating: boolean;
  onQuickFull: () => void; onImportExternal: () => void; onOpenDefaultFolder: () => void;
}

export function BackupHeroHeader(p: BackupHeroHeaderProps) {
  return (
    <section className={styles.wrap}>
      <div className={styles.top}>
        <div className={styles.titleBlock}>
          <div className={styles.titleRow}>
            <span className={styles.heroIc}><ShieldCheck size={20} /></span>
            <h2 className={styles.title}>مركز النسخ الاحتياطي والأرشيف الزمني</h2>
            <InfoTooltip {...BACKUP_HELP.overview} />
          </div>
          <p className={styles.sub}>احفظ نسخة آمنة من كامل المخزون أو لفترة وأصناف محددة، وافتح أي نسخة سابقة للقراءة فقط دون التأثير على عملك الحالي.</p>
        </div>
        <div className={styles.actions}>
          {p.canCreate && (
            <Button size="md" disabled={p.creating} onClick={p.onQuickFull}>
              <Zap size={16} /><span>{p.creating ? 'جاري الحفظ...' : 'نسخة كاملة فورية'}</span>
            </Button>
          )}
          <Button variant="secondary" size="md" onClick={p.onImportExternal}>
            <FolderSearch size={16} /><span>استيراد وفتح نسخة من جهازك</span>
          </Button>
        </div>
      </div>
      <div className={styles.kpis}>
        <div className={styles.tile}><span className={`${styles.ic} ${styles.icLime}`}><Archive size={17} /></span><div className={styles.meta}><span className={styles.lbl}>النسخ المحفوظة</span><strong className={styles.val}><span className="num">{p.count}</span> نسخة</strong></div></div>
        <div className={styles.tile}><span className={`${styles.ic} ${p.lastDate ? styles.icOk : styles.icWarn}`}><Clock size={17} /></span><div className={styles.meta}><span className={styles.lbl}>آخر نسخة احتياطية</span><strong className={styles.valText}>{p.lastDate ? formatDate(p.lastDate) : 'لم يتم النسخ بعد'}</strong></div></div>
        <div className={`${styles.tile} ${styles.pathTile}`}>
          <span className={`${styles.ic} ${styles.icInfo}`}><HardDrive size={17} /></span>
          <div className={styles.pathMeta}><span className={styles.lbl}>المجلد الافتراضي</span><code className={styles.path} dir="ltr">{p.defaultPath || 'backups/'}</code></div>
          {p.defaultPath && <button type="button" className={styles.openBtn} onClick={p.onOpenDefaultFolder} title="فتح مجلد النسخ الاحتياطية"><FolderOpen size={15} /></button>}
        </div>
      </div>
    </section>
  );
}
