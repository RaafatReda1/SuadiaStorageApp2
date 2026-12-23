import type { BoardWithStock } from '../../../shared/types/inventory';
import { useBackups } from '../../hooks/useBackups';
import { BackupExplorerList } from './BackupExplorerList/BackupExplorerList';
import { CreateBackupForm } from './CreateBackupForm/CreateBackupForm';
import styles from './BackupsPage.module.css';

interface BackupsPageProps {
  boards: BoardWithStock[]; canCreate: boolean; reloadKey: number;
  onOpenPreview: (folderPath: string) => Promise<void>;
  onToast: (msg: string, tone: 'ok' | 'err') => void;
}

export function BackupsPage(p: BackupsPageProps) {
  const b = useBackups(p.reloadKey);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try { const m = await b.createBackup(); p.onToast(`تم إنشاء النسخة الاحتياطية: ${m.folderName}`, 'ok'); }
    catch (err) { p.onToast(err instanceof Error ? err.message : 'فشل إنشاء النسخة', 'err'); }
  };
  const openOne = async (dir: string) => {
    try { await p.onOpenPreview(dir); p.onToast('تم فتح النسخة الاحتياطية للقراءة فقط', 'ok'); }
    catch (err) { p.onToast(err instanceof Error ? err.message : 'فشل فتح النسخة', 'err'); }
  };
  const importExternal = async () => {
    const dir = await window.sdnApi.backups.pickFolder();
    if (dir) await openOne(dir);
  };
  return (
    <div className={styles.page}>
      {p.canCreate && <CreateBackupForm boards={p.boards} defaultPath={b.defaultPath} useDefaultPath={b.useDefaultPath} customPath={b.customPath} folderName={b.folderName} fromDate={b.fromDate} toDate={b.toDate} selectedBoardIds={b.selectedBoardIds} notes={b.notes} creating={b.creating} onUseDefault={b.setUseDefaultPath} onPickFolder={b.pickCustomFolder} onFolderName={b.setFolderName} onFromDate={b.setFromDate} onToDate={b.setToDate} onToggleBoard={b.toggleBoard} onNotes={b.setNotes} onSubmit={submit} />}
      <BackupExplorerList items={b.list} onPreview={openOne} onImportExternal={importExternal} />
    </div>
  );
}
