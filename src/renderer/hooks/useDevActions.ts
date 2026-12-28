import { useState } from 'react';
import type { AppErrorSeverity, DbMaintenanceAction } from '../../shared/types/api';
import type { ToastItem } from './useToast';

type ToastFn = (
  msg: string,
  tone: ToastItem['tone'],
  opts?: Omit<ToastItem, 'id' | 'tone' | 'message'>,
) => void;

export function useDevActions(onChanged: () => void, reload: () => Promise<void>, onToast: ToastFn) {
  const [busy, setBusy] = useState<DbMaintenanceAction | 'import' | null>(null);

  const runImport = async (bundled: boolean) => {
    setBusy('import');
    try {
      const res = await window.sdnApi.dev.importExcelFile({
        useBundledTestFile: bundled,
        replaceExisting: bundled,
      });
      onToast(`تم الاستيراد بنجاح (${res.boardsImported} صنف — ${res.totalWholeQty} لوح)`, 'ok');
      onChanged();
      void reload();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'فشل الاستيراد', 'err');
    } finally {
      setBusy(null);
    }
  };

  const runMaintenance = async (action: DbMaintenanceAction) => {
    setBusy(action);
    try {
      const r = await window.sdnApi.dev.runMaintenance(action);
      onToast(`${r.messageAr} (${r.durationMs}ms)`, r.ok ? 'ok' : 'err');
      void reload();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'فشلت الصيانة', 'err');
    } finally {
      setBusy(null);
    }
  };

  const exportDiagnostics = async () => {
    try {
      const r = await window.sdnApi.dev.exportDiagnostics();
      onToast('تم تصدير حزمة التشخيص بنجاح', 'ok', {
        subtitle: `${r.errorCount} خطأ • ${r.auditCount} حدث`,
        actionLabel: 'فتح الملف',
        onAction: () => void window.sdnApi.system.openPath(r.filePath),
        secondaryLabel: 'المجلد',
        onSecondary: () => void window.sdnApi.system.showInFolder(r.filePath),
      });
      void reload();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'فشل التصدير', 'err');
    }
  };

  const copy = (text: string, label = 'التقرير') => {
    void navigator.clipboard.writeText(text);
    onToast(`تم نسخ ${label}`, 'info');
  };

  const simulate = async (sev: AppErrorSeverity) => {
    try {
      await window.sdnApi.dev.simulateTestError(sev);
      onToast('تم تسجيل خطأ تجريبي للمعاينة', 'info');
      void reload();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'فشلت المحاكاة', 'err');
    }
  };

  const resolve = async (id: number) => {
    try {
      await window.sdnApi.dev.resolveError(id);
      onToast('تم تحديد الخطأ كمحلول', 'ok');
      void reload();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'تعذر التحديث', 'err');
    }
  };

  const clearResolved = async () => {
    try {
      const n = await window.sdnApi.dev.clearResolvedErrors();
      onToast(`تم مسح ${n} سجل محلول`, 'info');
      void reload();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'فشل المسح', 'err');
    }
  };

  const clearBusinessData = async () => {
    setBusy('import');
    try {
      const r = await window.sdnApi.dev.clearBusinessData();
      onToast('تم تفريغ جميع بيانات العمل مع الاحتفاظ بالموظفين', 'ok', {
        subtitle: `تم حفظ نسخة أمان تلقائية: ${r.safetyBackupName}`,
      });
      onChanged();
      void reload();
    } catch (e) {
      const m = e instanceof Error ? e.message : '';
      onToast(/No handler registered/i.test(m) ? 'تم تحديث النظام — يرجى إعادة تشغيل التطبيق (rs في الطرفية)' : (m || 'تعذر تفريغ البيانات'), 'err');
    } finally {
      setBusy(null);
    }
  };

  const quickRepair = async () => {
    setBusy('integrity_check');
    try {
      const r = await window.sdnApi.system.quickRepair();
      onToast(r.messageAr, r.ok ? 'ok' : 'err');
      onChanged();
      void reload();
    } catch (e) {
      const m = e instanceof Error ? e.message : '';
      onToast(/No handler registered/i.test(m) ? 'تم تحديث النظام — يرجى إعادة تشغيل التطبيق (rs في الطرفية)' : (m || 'تعذر الإصلاح السريع'), 'err');
    } finally {
      setBusy(null);
    }
  };

  return { busy, runImport, runMaintenance, exportDiagnostics, copy, simulate, resolve, clearResolved, clearBusinessData, quickRepair };
}
