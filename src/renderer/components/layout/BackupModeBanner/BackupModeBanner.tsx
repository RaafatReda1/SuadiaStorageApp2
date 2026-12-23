import { ArchiveRestore, ArrowRight } from 'lucide-react';
import type { BackupManifest } from '../../../../shared/types/backup';
import { formatDate } from '../../../utils/formatDate';
import styles from './BackupModeBanner.module.css';

interface BackupModeBannerProps {
  manifest: BackupManifest;
  onExit: () => void;
}

export function BackupModeBanner({ manifest, onExit }: BackupModeBannerProps) {
  return (
    <div className={styles.banner}>
      <div className={styles.info}>
        <ArchiveRestore size={18} />
        <span>
          وضع القراءة فقط — نسخة احتياطية:{' '}
          <strong>{manifest.folderName}</strong> ({formatDate(manifest.createdAt)})
        </span>
      </div>
      <button className={styles.btn} onClick={onExit}>
        <ArrowRight size={15} />
        <span>العودة إلى التطبيق الرئيسي</span>
      </button>
    </div>
  );
}
