import { ArchiveRestore, FolderSearch } from 'lucide-react';
import type { BackupManifest } from '../../../../shared/types/backup';
import { Button } from '../../../components/common/Button/Button';
import { Card } from '../../../components/common/Card/Card';
import { formatDate } from '../../../utils/formatDate';
import styles from './BackupExplorerList.module.css';

interface BackupExplorerListProps {
  items: BackupManifest[];
  onPreview: (folderPath: string) => void;
  onImportExternal: () => void;
}

export function BackupExplorerList({ items, onPreview, onImportExternal }: BackupExplorerListProps) {
  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <h3 className={styles.title}>النسخ المحفوظة ({items.length})</h3>
        <Button variant="secondary" size="sm" onClick={onImportExternal}>
          <FolderSearch size={15} /> استيراد نسخة من مجلد...
        </Button>
      </div>
      {items.length === 0 ? (
        <p className={styles.empty}>لا توجد نسخ احتياطية في المجلد الافتراضي بعد.</p>
      ) : (
        <div className={styles.list}>
          {items.map((m) => (
            <div key={m.backupId} className={styles.row}>
              <div className={styles.info}>
                <strong>{m.folderName}</strong>
                <span className={styles.meta}>
                  {formatDate(m.createdAt)} • {m.filterSummaryAr} • ({m.counts.boards} صنف، {m.counts.stockIn} وارد، {m.counts.stockOut} منصرف)
                </span>
              </div>
              <Button variant="secondary" size="sm" onClick={() => onPreview(m.folderPath)}>
                <ArchiveRestore size={15} /> معاينة
              </Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
