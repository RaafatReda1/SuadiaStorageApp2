import { useEffect, useState } from 'react';
import { Check, Database } from 'lucide-react';
import type { BusinessImportMode, DbImportPreview, ExcelImportInspection, SmartSheetImportConfig } from '../../../../shared/types/backup';
import { Button } from '../../../components/common/Button/Button';
import { Modal } from '../../../components/common/Modal/Modal';
import { ImportModeSelector } from './ImportModeSelector';
import { SmartSheetMapper } from './SmartSheetMapper';
import styles from './BusinessImportModal.module.css';

interface BusinessImportModalProps {
  dbPreview: DbImportPreview | null; excelInspection: ExcelImportInspection | null; busy: boolean;
  onClose: () => void; onConfirmDb: (sourcePath: string, mode: BusinessImportMode) => void;
  onConfirmExcel: (sourcePath: string, mode: BusinessImportMode, sheets: SmartSheetImportConfig[]) => void;
}

export function BusinessImportModal({ dbPreview, excelInspection, busy, onClose, onConfirmDb, onConfirmExcel }: BusinessImportModalProps) {
  const [mode, setMode] = useState<BusinessImportMode>('merge');
  const [configs, setConfigs] = useState<SmartSheetImportConfig[]>([]);
  useEffect(() => {
    setMode('merge');
    setConfigs(excelInspection ? excelInspection.sheets.map((s) => ({ name: s.name, entity: s.detectedEntity, headerRowIndex: s.headerRowIndex, columnMap: { ...s.columnMap } })) : []);
  }, [dbPreview, excelInspection]);

  const activeSheets = configs.filter((c) => c.entity !== 'ignore').length;
  const dbTiles = dbPreview ? [
    ['أصناف وألواح', dbPreview.counts.boards], ['بواقي مقصوصة', dbPreview.counts.boardPieces],
    ['حركات وارد', dbPreview.counts.stockIn], ['حركات منصرف', dbPreview.counts.stockOut],
    ['عملاء ومشاريع', dbPreview.counts.clients], ['موردون', dbPreview.counts.suppliers],
  ] as const : [];
  return (
    <Modal open={Boolean(dbPreview || excelInspection)} title={excelInspection ? `استيراد ذكي من Excel: ${excelInspection.fileName}` : `استيراد بيانات العمل: ${dbPreview?.sourceName ?? ''}`} xl onClose={onClose}>
      <div className={styles.wrap}>
        {dbPreview && <div className={styles.dbGrid}>{dbTiles.map(([lbl, n], i) => <div key={lbl} className={styles.dbTile}>{i === 0 && <Database size={16} />}<div><strong><span className="num">{n}</span></strong><span>{lbl}</span></div></div>)}</div>}
        {excelInspection && <SmartSheetMapper previews={excelInspection.sheets} configs={configs} onChange={setConfigs} />}
        <ImportModeSelector value={mode} onChange={setMode} />
        <div className={styles.foot}>
          <span className={styles.safeNote}>ملاحظة: حسابات الموظفين والمدراء وإعدادات المظهر لن تتأثر نهائياً.</span>
          <div className={styles.btns}>
            <Button variant="ghost" size="sm" onClick={onClose}>إلغاء</Button>
            <Button size="sm" disabled={busy || (Boolean(excelInspection) && activeSheets === 0)} onClick={() => (dbPreview ? onConfirmDb(dbPreview.sourcePath, mode) : excelInspection && onConfirmExcel(excelInspection.sourcePath, mode, configs))}><Check size={15} /><span>{busy ? 'جاري الاستيراد...' : mode === 'merge' ? 'تنفيذ الدمج الآمن' : 'نسخ أمان ثم استبدال البيانات'}</span></Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
