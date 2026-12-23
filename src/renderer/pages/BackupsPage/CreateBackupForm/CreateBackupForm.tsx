import { Save } from 'lucide-react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import { Button } from '../../../components/common/Button/Button';
import { Card } from '../../../components/common/Card/Card';
import { Input } from '../../../components/common/Input/Input';
import type { BackupDatePreset } from '../../../utils/backupPresets';
import { BackupDestinationPicker } from '../BackupDestinationPicker/BackupDestinationPicker';
import { BackupScopeSelector } from '../BackupScopeSelector/BackupScopeSelector';
import styles from './CreateBackupForm.module.css';

interface CreateBackupFormProps {
  boards: BoardWithStock[]; scopeMode: 'full' | 'custom'; defaultPath: string;
  useDefaultPath: boolean; customPath: string; folderName: string; fromDate: string; toDate: string;
  selectedBoardIds: number[]; notes: string; creating: boolean;
  onScopeMode: (m: 'full' | 'custom') => void; onPreset: (p: BackupDatePreset) => void;
  onUseDefault: (v: boolean) => void; onPickFolder: () => void; onFolderName: (v: string) => void;
  onFromDate: (v: string) => void; onToDate: (v: string) => void; onToggleBoard: (id: number) => void;
  onSelectAllBoards: (ids: number[]) => void; onClearBoards: () => void; onNotes: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function CreateBackupForm(p: CreateBackupFormProps) {
  const scopeText = p.scopeMode === 'full' ? 'نسخة شاملة لكل البيانات' : `${p.selectedBoardIds.length > 0 ? `${p.selectedBoardIds.length} صنف` : 'كل الأصناف'}${p.fromDate || p.toDate ? ' • فترة محددة' : ''}`;
  const destText = p.useDefaultPath ? 'المسار الافتراضي' : 'مجلد خارجي مخصص';
  return (
    <Card className={styles.card}>
      <form className={styles.form} onSubmit={p.onSubmit}>
        <h3 className={styles.title}>معالج إنشاء نسخة احتياطية</h3>
        <BackupScopeSelector scopeMode={p.scopeMode} boards={p.boards} fromDate={p.fromDate} toDate={p.toDate} selectedBoardIds={p.selectedBoardIds} onScopeMode={p.onScopeMode} onPreset={p.onPreset} onFromDate={p.onFromDate} onToDate={p.onToDate} onToggleBoard={p.onToggleBoard} onSelectAll={p.onSelectAllBoards} onClearBoards={p.onClearBoards} />
        <hr className={styles.div} />
        <BackupDestinationPicker defaultPath={p.defaultPath} useDefaultPath={p.useDefaultPath} customPath={p.customPath} onUseDefault={p.onUseDefault} onPickFolder={p.onPickFolder} />
        <hr className={styles.div} />
        <div className={styles.stepHead}><span className={styles.step}>3</span><strong className={styles.heading}>اسم مجلد النسخة والملاحظات</strong></div>
        <div className={styles.metaRow}>
          <Input label="اسم مجلد النسخة *" dir="ltr" value={p.folderName} onChange={(e) => p.onFolderName(e.target.value)} required />
          <Input label="ملاحظات اختيارية" value={p.notes} onChange={(e) => p.onNotes(e.target.value)} placeholder="مثال: جرد نهاية العام" />
        </div>
        <div className={styles.foot}>
          <span className={styles.summary}>ملخص: {scopeText} • {destText}</span>
          <Button type="submit" disabled={p.creating}><Save size={15} /><span>{p.creating ? 'جاري الحفظ...' : 'إنشاء النسخة الاحتياطية'}</span></Button>
        </div>
      </form>
    </Card>
  );
}
