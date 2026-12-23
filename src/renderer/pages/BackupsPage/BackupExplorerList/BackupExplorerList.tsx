import { useMemo, useState } from 'react';
import { Archive, Search } from 'lucide-react';
import type { BackupManifest } from '../../../../shared/types/backup';
import { Card } from '../../../components/common/Card/Card';
import { EmptyState } from '../../../components/common/EmptyState/EmptyState';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import { BACKUP_HELP } from '../../../utils/backupPresets';
import { fuzzyMatchArabic } from '../../../utils/normalizeArabic';
import { BackupArchiveCard } from '../BackupArchiveCard/BackupArchiveCard';
import styles from './BackupExplorerList.module.css';

interface BackupExplorerListProps {
  items: BackupManifest[];
  onPreview: (folderPath: string) => void;
  onOpenFolder: (folderPath: string) => void;
}

export function BackupExplorerList({ items, onPreview, onOpenFolder }: BackupExplorerListProps) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(
    () => items.filter((m) => fuzzyMatchArabic(query, `${m.folderName} ${m.notes} ${m.filterSummaryAr} ${m.createdByName}`)),
    [items, query],
  );
  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <div className={styles.titleRow}>
          <h3 className={styles.title}>الأرشيف والنسخ المحفوظة</h3>
          <span className={`${styles.count} num`}>{items.length}</span>
          <InfoTooltip {...BACKUP_HELP.preview} />
        </div>
      </div>
      {items.length > 0 && (
        <div className={styles.searchWrap}>
          <Search size={14} className={styles.sIc} />
          <input className={styles.search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث باسم النسخة أو الملاحظات..." />
        </div>
      )}
      {items.length === 0 ? (
        <EmptyState icon={<Archive size={28} />} title="لا توجد نسخ محفوظة بعد" description="اضغط «نسخة كاملة فورية» بالأعلى لحفظ أول لقطة آمنة من بياناتك، أو استورد نسخة سابقة من جهازك." />
      ) : (
        <div className={styles.list}>{filtered.map((m) => <BackupArchiveCard key={m.backupId} manifest={m} onPreview={onPreview} onOpenFolder={onOpenFolder} />)}</div>
      )}
    </Card>
  );
}
