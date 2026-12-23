import { useBackups } from '../../hooks/useBackups';
import { useBusinessImport } from '../../hooks/useBusinessImport';
import type { ToastItem } from '../../hooks/useToast';
import type { BoardWithStock } from '../../../shared/types/inventory';
import { BackupExplorerList } from './BackupExplorerList/BackupExplorerList';
import { BackupHeroHeader } from './BackupHeroHeader/BackupHeroHeader';
import { BusinessImportHub } from './BusinessImportHub/BusinessImportHub';
import { BusinessImportModal } from './BusinessImportModal/BusinessImportModal';
import { CreateBackupForm } from './CreateBackupForm/CreateBackupForm';
import styles from './BackupsPage.module.css';

interface BackupsPageProps {
  boards: BoardWithStock[]; canCreate: boolean; reloadKey: number; onChanged?: () => void;
  onOpenPreview: (folderPath: string) => Promise<void>;
  onToast: (msg: string, tone: ToastItem['tone'], opts?: Omit<ToastItem, 'id' | 'tone' | 'message'>) => void;
}

export function BackupsPage(p: BackupsPageProps) {
  const b = useBackups(p.reloadKey);
  const imp = useBusinessImport((res) => {
    const modeAr = res.mode === 'merge' ? 'دمج البيانات' : 'استبدال البيانات';
    p.onToast(`اكتمل ${modeAr}: +${res.boardsAdded} صنف، +${res.stockInAdded} وارد، +${res.stockOutAdded} منصرف`, 'ok', { subtitle: res.safetyBackupName ? `تم حفظ نسخة أمان تلقائية: ${res.safetyBackupName}` : res.skippedDuplicates > 0 ? `تم تخطي ${res.skippedDuplicates} سجل مكرر` : undefined });
    p.onChanged?.();
  }, (m) => p.onToast(m, 'err'));
  const openOne = async (dir: string) => {
    try { await p.onOpenPreview(dir); p.onToast('تم فتح النسخة الاحتياطية للقراءة فقط', 'ok'); }
    catch (err) { p.onToast(err instanceof Error ? err.message : 'فشل فتح النسخة', 'err'); }
  };
  const notifyCreated = (folderName: string, folderPath: string) => p.onToast(`تم إنشاء النسخة: ${folderName}`, 'ok', { actionLabel: 'معاينة الآن', onAction: () => void openOne(folderPath), secondaryLabel: 'فتح المجلد', onSecondary: () => void window.sdnApi.system.openPath(folderPath) });
  const submit = async (e: React.FormEvent) => { e.preventDefault(); try { const m = await b.createBackup(); notifyCreated(m.folderName, m.folderPath); } catch (err) { p.onToast(err instanceof Error ? err.message : 'فشل إنشاء النسخة', 'err'); } };
  const quickFull = async () => { try { const m = await b.createQuickFullBackup(); notifyCreated(m.folderName, m.folderPath); } catch (err) { p.onToast(err instanceof Error ? err.message : 'فشل إنشاء النسخة الفورية', 'err'); } };
  const importExternal = async () => { const dir = await window.sdnApi.backups.pickFolder(); if (dir) await openOne(dir); };
  return (
    <div className={styles.page}>
      <div data-tour="backups-hero"><BackupHeroHeader count={b.list.length} lastDate={b.list[0]?.createdAt ?? null} defaultPath={b.defaultPath} canCreate={p.canCreate} creating={b.creating} onQuickFull={() => void quickFull()} onImportExternal={() => void importExternal()} onOpenDefaultFolder={() => void window.sdnApi.system.openPath(b.defaultPath)} /></div>
      {p.canCreate && <BusinessImportHub busy={imp.busy} onPickExcel={() => void imp.pickExcel()} onPickBackupFolder={() => void imp.pickDb('folder')} onPickDbFile={() => void imp.pickDb('file')} />}
      <div data-tour="backups-workspace" className={p.canCreate ? styles.grid : styles.single}>
        {p.canCreate && <CreateBackupForm boards={p.boards} scopeMode={b.scopeMode} defaultPath={b.defaultPath} useDefaultPath={b.useDefaultPath} customPath={b.customPath} folderName={b.folderName} fromDate={b.fromDate} toDate={b.toDate} selectedBoardIds={b.selectedBoardIds} notes={b.notes} creating={b.creating} onScopeMode={b.setScopeMode} onPreset={b.applyDatePreset} onUseDefault={b.setUseDefaultPath} onPickFolder={b.pickCustomFolder} onFolderName={b.setFolderName} onFromDate={b.setFromDate} onToDate={b.setToDate} onToggleBoard={b.toggleBoard} onSelectAllBoards={b.selectAllBoards} onClearBoards={b.clearBoards} onNotes={b.setNotes} onSubmit={(e) => void submit(e)} />}
        <BackupExplorerList items={b.list} onPreview={(dir) => void openOne(dir)} onOpenFolder={(dir) => void window.sdnApi.system.openPath(dir)} />
      </div>
      <BusinessImportModal dbPreview={imp.dbPreview} excelInspection={imp.excelInspection} busy={imp.busy} onClose={imp.close} onConfirmDb={(s, m) => void imp.confirmDb(s, m)} onConfirmExcel={(s, m, sh) => void imp.confirmExcel(s, m, sh)} />
    </div>
  );
}
