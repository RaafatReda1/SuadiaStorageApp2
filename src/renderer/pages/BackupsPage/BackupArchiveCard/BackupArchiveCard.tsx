import { Archive, Eye, FolderOpen, Play, ShieldCheck, Trash2 } from 'lucide-react';
import type { BackupManifest } from '../../../../shared/types/backup';
import { Badge } from '../../../components/common/Badge/Badge';
import { Button } from '../../../components/common/Button/Button';
import { formatDate } from '../../../utils/formatDate';
import styles from './BackupArchiveCard.module.css';

interface BackupArchiveCardProps {
  manifest: BackupManifest; canManage: boolean;
  onPreview: (folderPath: string) => void; onOpenFolder: (folderPath: string) => void;
  onRestore: (m: BackupManifest) => void; onDelete: (m: BackupManifest) => void;
}

export function BackupArchiveCard({ manifest: m, canManage, onPreview, onOpenFolder, onRestore, onDelete }: BackupArchiveCardProps) {
  const isAuto = m.folderName.startsWith('auto_before_import_');
  const isCustom = Boolean(m.filter?.fromDate || m.filter?.toDate || m.filter?.boardIds?.length);
  const tagText = isAuto ? 'أمان تلقائية' : isCustom ? 'نسخة مخصصة' : 'نسخة شاملة';
  return (
    <article className={`${styles.card} ${isAuto ? styles.auto : ''}`}>
      <div className={styles.head}>
        <div className={styles.ident}>
          <span className={`${styles.ic} ${isAuto ? styles.icInfo : ''}`}>{isAuto ? <ShieldCheck size={15} /> : <Archive size={15} />}</span>
          <div className={styles.names}>
            <strong className={styles.name} dir="ltr">{m.folderName}</strong>
            <span className={styles.meta}>{formatDate(m.createdAt)} • {m.createdByName}</span>
          </div>
        </div>
        <Badge tone={isAuto ? 'info' : 'lime'}>{tagText}</Badge>
      </div>
      <div className={styles.statsRow}>
        {m.notes && <span className={styles.notes} title={m.notes}>{m.notes}</span>}
        <div className={styles.metrics}>
          <span><strong className="num">{m.counts.boards}</strong> صنف</span>
          <span><strong className="num">{m.counts.stockIn}</strong> وارد</span>
          <span><strong className="num">{m.counts.stockOut}</strong> منصرف</span>
        </div>
      </div>
      <div className={styles.foot}>
        {canManage && <button type="button" className={styles.useBtn} onClick={() => onRestore(m)}><Play size={12} /><span>استيراد والعمل عليها</span></button>}
        <Button variant="secondary" size="sm" onClick={() => onPreview(m.folderPath)}><Eye size={13} /><span>معاينة</span></Button>
        <div className={styles.iconActs}>
          <button type="button" className={styles.iconBtn} onClick={() => onOpenFolder(m.folderPath)} title="فتح مجلد النسخة"><FolderOpen size={14} /></button>
          {canManage && <button type="button" className={`${styles.iconBtn} ${styles.delBtn}`} onClick={() => onDelete(m)} title="حذف النسخة"><Trash2 size={14} /></button>}
        </div>
      </div>
    </article>
  );
}
