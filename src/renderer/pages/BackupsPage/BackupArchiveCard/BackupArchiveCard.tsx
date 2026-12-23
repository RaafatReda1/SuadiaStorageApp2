import { Archive, ArchiveRestore, FolderOpen } from 'lucide-react';
import type { BackupManifest } from '../../../../shared/types/backup';
import { Badge } from '../../../components/common/Badge/Badge';
import { Button } from '../../../components/common/Button/Button';
import { formatDate } from '../../../utils/formatDate';
import styles from './BackupArchiveCard.module.css';

interface BackupArchiveCardProps {
  manifest: BackupManifest;
  onPreview: (folderPath: string) => void;
  onOpenFolder: (folderPath: string) => void;
}

export function BackupArchiveCard({ manifest: m, onPreview, onOpenFolder }: BackupArchiveCardProps) {
  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <div className={styles.ident}>
          <span className={styles.ic}><Archive size={16} /></span>
          <div className={styles.names}>
            <strong className={styles.name}><span dir="ltr">{m.folderName}</span></strong>
            <span className={styles.meta}>{formatDate(m.createdAt)} • بواسطة {m.createdByName}</span>
          </div>
        </div>
        <Badge tone="lime">{m.filterSummaryAr}</Badge>
      </div>
      {m.notes && <p className={styles.notes}>{m.notes}</p>}
      <div className={styles.counts}>
        <span><strong className="num">{m.counts.boards}</strong> صنف</span>
        <span><strong className="num">{m.counts.boardPieces}</strong> باقي</span>
        <span><strong className="num">{m.counts.stockIn}</strong> وارد</span>
        <span><strong className="num">{m.counts.stockOut}</strong> منصرف</span>
      </div>
      <div className={styles.foot}>
        <Button variant="secondary" size="sm" className={styles.previewBtn} onClick={() => onPreview(m.folderPath)}>
          <ArchiveRestore size={14} /><span>معاينة (قراءة فقط)</span>
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onOpenFolder(m.folderPath)} title="فتح مجلد النسخة">
          <FolderOpen size={14} /><span>فتح المجلد</span>
        </Button>
      </div>
    </article>
  );
}
