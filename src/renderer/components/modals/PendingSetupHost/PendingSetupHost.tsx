import { useEffect, useState } from 'react';
import type { BusinessImportMode, DbImportPreview, ExcelImportInspection, SmartSheetImportConfig } from '../../../../shared/types/backup';
import { BusinessImportModal } from '../../../pages/BackupsPage/BusinessImportModal/BusinessImportModal';

interface PendingSetupHostProps {
  enabled: boolean;
  onImported: (msg: string) => void;
  onError: (msg: string) => void;
}

export function PendingSetupHost({ enabled, onImported, onError }: PendingSetupHostProps) {
  const [dbPreview, setDbPreview] = useState<DbImportPreview | null>(null);
  const [excelInspection, setExcelInspection] = useState<ExcelImportInspection | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    window.sdnApi.preferences?.inspectPendingImport().then((res) => {
      if (!res) return;
      if (res.kind === 'excel') setExcelInspection(res.excel);
      else setDbPreview(res.db);
    }).catch(() => {});
  }, [enabled]);

  const dismiss = () => {
    setDbPreview(null);
    setExcelInspection(null);
    void window.sdnApi.preferences?.dismissPendingImport();
  };

  const confirmDb = async (sourcePath: string, mode: BusinessImportMode) => {
    setBusy(true);
    try { const r = await window.sdnApi.backups.executeBusinessDbImport({ sourcePath, mode }); onImported(`تم استيراد بيانات التثبيت (+${r.boardsAdded} صنف، +${r.stockInAdded} وارد)`); dismiss(); }
    catch (err) { onError(err instanceof Error ? err.message : 'تعذر استيراد البيانات بأمان'); } finally { setBusy(false); }
  };

  const confirmExcel = async (sourcePath: string, mode: BusinessImportMode, sheets: SmartSheetImportConfig[]) => {
    setBusy(true);
    try { const r = await window.sdnApi.backups.executeSmartExcelImport({ sourcePath, mode, sheets }); onImported(`تم استيراد Excel (+${r.boardsAdded} صنف، +${r.stockInAdded} وارد)`); dismiss(); }
    catch (err) { onError(err instanceof Error ? err.message : 'تعذر استيراد ملف Excel'); } finally { setBusy(false); }
  };

  return <BusinessImportModal dbPreview={dbPreview} excelInspection={excelInspection} busy={busy} onClose={dismiss} onConfirmDb={(s, m) => void confirmDb(s, m)} onConfirmExcel={(s, m, sh) => void confirmExcel(s, m, sh)} />;
}
