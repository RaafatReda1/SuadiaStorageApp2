import { FolderOpen, HardDrive } from 'lucide-react';
import { Button } from '../../../components/common/Button/Button';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import { Input } from '../../../components/common/Input/Input';
import { BACKUP_HELP } from '../../../utils/backupPresets';
import styles from './BackupDestinationPicker.module.css';

interface BackupDestinationPickerProps {
  defaultPath: string; useDefaultPath: boolean; customPath: string;
  onUseDefault: (v: boolean) => void; onPickFolder: () => void;
}

export function BackupDestinationPicker({ defaultPath, useDefaultPath, customPath, onUseDefault, onPickFolder }: BackupDestinationPickerProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.head}><span className={styles.step}>2</span><strong className={styles.heading}>مكان حفظ النسخة</strong><InfoTooltip {...BACKUP_HELP.destination} /></div>
      <div className={styles.cards}>
        <label className={`${styles.card} ${useDefaultPath ? styles.active : ''}`}>
          <input type="radio" name="bkpPath" checked={useDefaultPath} onChange={() => onUseDefault(true)} className={styles.radio} />
          <div className={styles.content}>
            <div className={styles.titleRow}>
              <HardDrive size={15} /><strong>المسار الافتراضي للبرنامج</strong>
              <span className={styles.rec}>موصى به</span>
            </div>
            <code className={styles.path} dir="ltr">{defaultPath || 'backups/'}</code>
          </div>
        </label>
        <label className={`${styles.card} ${!useDefaultPath ? styles.active : ''}`}>
          <input type="radio" name="bkpPath" checked={!useDefaultPath} onChange={() => onUseDefault(false)} className={styles.radio} />
          <div className={styles.content}>
            <div className={styles.titleRow}><FolderOpen size={15} /><strong>اختيار مجلد خارجي مخصص</strong></div>
            <span className={styles.hint}>مثل فلاشة USB أو سطح المكتب أو قرص خارجي</span>
          </div>
        </label>
      </div>
      {!useDefaultPath && (
        <div className={styles.picker}>
          <Input value={customPath} readOnly dir="ltr" placeholder="لم يتم اختيار مجلد خارجي بعد..." />
          <Button type="button" variant="secondary" onClick={onPickFolder}><FolderOpen size={15} /><span>تصفح المجلد</span></Button>
        </div>
      )}
    </div>
  );
}
