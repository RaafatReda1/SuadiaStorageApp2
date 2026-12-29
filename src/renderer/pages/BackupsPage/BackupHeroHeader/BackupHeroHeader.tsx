import { Archive, Clock, Eye, FolderOpen, ShieldCheck, Zap } from 'lucide-react';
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
      <div className={styles.lead}>
        <span className={styles.heroIc}><ShieldCheck size={20} /></span>
        <div className={styles.titleBlock}>
          <div className={styles.titleRow}>
            <h2 className={styles.title}>مركز النسخ الاحتياطي والاستيراد</h2>
            <InfoTooltip {...BACKUP_HELP.overview} />
          </div>
          <div className={styles.chips}>
            <span className={styles.chip}><Archive size={13} /><strong className="num">{p.count}</strong> نسخة</span>
            <span className={styles.chip}><Clock size={13} />{p.lastDate ? `آخر حفظ: ${formatDate(p.lastDate)}` : 'لم يتم النسخ بعد'}</span>
            {p.defaultPath && (
              <button type="button" className={styles.pathBtn} onClick={p.onOpenDefaultFolder} title={p.defaultPath}>
                <FolderOpen size={13} /><span>فتح مجلد النسخ</span>
              </button>
            )}
          </div>
        </div>
      </div>
      <div className={styles.actions}>
        {p.canCreate && (
          <Button size="md" disabled={p.creating} onClick={p.onQuickFull}>
            <Zap size={15} /><span>{p.creating ? 'جاري الحفظ...' : 'نسخة كاملة فورية'}</span>
          </Button>
        )}
        <Button variant="secondary" size="md" onClick={p.onImportExternal}>
          <Eye size={15} /><span>معاينة نسخة خارجية</span>
        </Button>
      </div>
    </section>
  );
}
