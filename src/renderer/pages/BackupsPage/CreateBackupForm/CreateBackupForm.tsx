import { FolderOpen } from 'lucide-react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import { Button } from '../../../components/common/Button/Button';
import { Card } from '../../../components/common/Card/Card';
import { Input } from '../../../components/common/Input/Input';
import styles from './CreateBackupForm.module.css';

interface CreateBackupFormProps {
  boards: BoardWithStock[]; defaultPath: string; useDefaultPath: boolean; customPath: string;
  folderName: string; fromDate: string; toDate: string; selectedBoardIds: number[]; notes: string; creating: boolean;
  onUseDefault: (v: boolean) => void; onPickFolder: () => void; onFolderName: (v: string) => void;
  onFromDate: (v: string) => void; onToDate: (v: string) => void; onToggleBoard: (id: number) => void;
  onNotes: (v: string) => void; onSubmit: (e: React.FormEvent) => void;
}

export function CreateBackupForm(p: CreateBackupFormProps) {
  return (
    <Card><form className={styles.form} onSubmit={p.onSubmit}>
      <h3 className={styles.title}>إنشاء نسخة احتياطية مخصصة</h3>
      <div className={styles.radios}>
        <label className={styles.radio}><input type="radio" name="bkpPath" checked={p.useDefaultPath} onChange={() => p.onUseDefault(true)} /><span>حفظ في المسار الافتراضي للبرنامج ({p.defaultPath || 'backups/'})</span></label>
        <label className={styles.radio}><input type="radio" name="bkpPath" checked={!p.useDefaultPath} onChange={() => p.onUseDefault(false)} /><span>اختيار مسار خارجي مخصص</span></label>
      </div>
      {!p.useDefaultPath && <div className={styles.picker}><Input value={p.customPath} readOnly placeholder="لم يتم اختيار مجلد بعد" /><Button variant="secondary" onClick={p.onPickFolder}><FolderOpen size={15} /> تصفح</Button></div>}
      <div className={styles.row}>
        <Input label="اسم مجلد النسخة" value={p.folderName} onChange={(e) => p.onFolderName(e.target.value)} required />
        <Input label="من تاريخ (اختياري)" type="date" value={p.fromDate} onChange={(e) => p.onFromDate(e.target.value)} />
        <Input label="إلى تاريخ (اختياري)" type="date" value={p.toDate} onChange={(e) => p.onToDate(e.target.value)} />
      </div>
      <div className={styles.boardsWrap}>
        <span className={styles.sub}>تصفية أصناف محددة (اتركه فارغاً لنسخ الكل):</span>
        <div className={styles.chips}>{p.boards.map((b) => <label key={b.id} className={`${styles.chip} ${p.selectedBoardIds.includes(b.id) ? styles.sel : ''}`}><input type="checkbox" checked={p.selectedBoardIds.includes(b.id)} onChange={() => p.onToggleBoard(b.id)} hidden />{b.skuCode}</label>)}</div>
      </div>
      <Input label="ملاحظات النسخة" value={p.notes} onChange={(e) => p.onNotes(e.target.value)} />
      <Button type="submit" disabled={p.creating}>{p.creating ? 'جاري إنشاء النسخة...' : 'حفظ النسخة الاحتياطية'}</Button>
    </form></Card>
  );
}
