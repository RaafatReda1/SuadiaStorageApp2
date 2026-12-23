import { useState } from 'react';
import type {
  BusinessImportMode,
  DbImportPreview,
  ExcelImportInspection,
  SmartImportExecutionResult,
  SmartSheetImportConfig,
} from '../../shared/types/backup';

export function useBusinessImport(
  onImported: (res: SmartImportExecutionResult) => void,
  onError: (msg: string) => void,
) {
  const [busy, setBusy] = useState(false);
  const [dbPreview, setDbPreview] = useState<DbImportPreview | null>(null);
  const [excelInspection, setExcelInspection] = useState<ExcelImportInspection | null>(null);

  const guardMsg = (err: unknown) => {
    const m = err instanceof Error ? err.message : String(err);
    return /No handler registered/i.test(m)
      ? 'تم تحديث البرنامج — يرجى إعادة تشغيل التطبيق (أو كتابة rs في الطرفية) لتفعيل الاستيراد الذكي'
      : m;
  };

  const pickExcel = async () => {
    const fn = window.sdnApi.backups.pickSmartExcelFile;
    if (!fn) { onError('يرجى إعادة تشغيل التطبيق لتفعيل الاستيراد الذكي'); return; }
    setBusy(true);
    try { const res = await fn(); if (res) setExcelInspection(res); }
    catch (err) { onError(guardMsg(err)); } finally { setBusy(false); }
  };

  const pickDb = async (kind: 'folder' | 'file') => {
    const fn = window.sdnApi.backups.pickBusinessDbSource;
    if (!fn) { onError('يرجى إعادة تشغيل التطبيق لتفعيل استيراد قاعدة البيانات'); return; }
    setBusy(true);
    try { const res = await fn(kind); if (res) setDbPreview(res); }
    catch (err) { onError(guardMsg(err)); } finally { setBusy(false); }
  };

  const confirmDb = async (sourcePath: string, mode: BusinessImportMode) => {
    setBusy(true);
    try {
      const res = await window.sdnApi.backups.executeBusinessDbImport({ sourcePath, mode });
      setDbPreview(null);
      onImported(res);
    } catch (err) { onError(guardMsg(err)); } finally { setBusy(false); }
  };

  const confirmExcel = async (sourcePath: string, mode: BusinessImportMode, sheets: SmartSheetImportConfig[]) => {
    setBusy(true);
    try {
      const res = await window.sdnApi.backups.executeSmartExcelImport({ sourcePath, mode, sheets });
      setExcelInspection(null);
      onImported(res);
    } catch (err) { onError(guardMsg(err)); } finally { setBusy(false); }
  };

  const close = () => { setDbPreview(null); setExcelInspection(null); };

  return { busy, dbPreview, excelInspection, pickExcel, pickDb, confirmDb, confirmExcel, close };
}
