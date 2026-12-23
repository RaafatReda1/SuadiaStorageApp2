import { Database, SlidersHorizontal } from 'lucide-react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import { Input } from '../../../components/common/Input/Input';
import type { BackupDatePreset } from '../../../utils/backupPresets';
import { BACKUP_HELP } from '../../../utils/backupPresets';
import { BackupBoardPicker } from './BackupBoardPicker';
import styles from './BackupScopeSelector.module.css';

interface BackupScopeSelectorProps {
  scopeMode: 'full' | 'custom'; boards: BoardWithStock[];
  fromDate: string; toDate: string; selectedBoardIds: number[];
  onScopeMode: (m: 'full' | 'custom') => void; onPreset: (p: BackupDatePreset) => void;
  onFromDate: (v: string) => void; onToDate: (v: string) => void;
  onToggleBoard: (id: number) => void; onSelectAll: (ids: number[]) => void; onClearBoards: () => void;
}

const PRESETS: Array<{ id: BackupDatePreset; label: string }> = [
  { id: 'this_month', label: 'هذا الشهر' }, { id: 'last_90d', label: 'آخر 3 أشهر' },
  { id: 'last_year', label: 'العام الماضي' }, { id: 'clear', label: 'كل التواريخ' },
];

export function BackupScopeSelector(p: BackupScopeSelectorProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.head}><span className={styles.step}>1</span><strong className={styles.heading}>نطاق البيانات المطلوب حفظها</strong><InfoTooltip {...BACKUP_HELP.scope} /></div>
      <div className={styles.modes}>
        <button type="button" className={`${styles.mode} ${p.scopeMode === 'full' ? styles.active : ''}`} onClick={() => p.onScopeMode('full')}>
          <Database size={17} /><div><strong>نسخة شاملة (كل البيانات)</strong><span>تشمل جميع الأصناف والأرصدة والحركات</span></div>
        </button>
        <button type="button" className={`${styles.mode} ${p.scopeMode === 'custom' ? styles.active : ''}`} onClick={() => p.onScopeMode('custom')}>
          <SlidersHorizontal size={17} /><div><strong>نسخة مخصصة (فترة أو أصناف)</strong><span>أرشيف لسنة محددة أو مجموعة أصناف</span></div>
        </button>
      </div>
      {p.scopeMode === 'custom' && (
        <div className={styles.custom}>
          <div className={styles.presets}>{PRESETS.map((pr) => <button key={pr.id} type="button" className={styles.chip} onClick={() => p.onPreset(pr.id)}>{pr.label}</button>)}</div>
          <div className={styles.dates}><Input label="من تاريخ" type="date" value={p.fromDate} onChange={(e) => p.onFromDate(e.target.value)} /><Input label="إلى تاريخ" type="date" value={p.toDate} onChange={(e) => p.onToDate(e.target.value)} /></div>
          <BackupBoardPicker boards={p.boards} selectedIds={p.selectedBoardIds} onToggle={p.onToggleBoard} onSelectAll={p.onSelectAll} onClear={p.onClearBoards} />
        </div>
      )}
    </div>
  );
}
