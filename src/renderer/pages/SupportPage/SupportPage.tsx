import { useEffect, useState } from 'react';
import type { ToastItem } from '../../hooks/useToast';
import { SupportFaqSection } from './SupportFaqSection/SupportFaqSection';
import { SupportHeader } from './SupportHeader/SupportHeader';
import { SDN_BRAND, triggerClientDiagnosticsDownload, type SupportLogsSummary } from './supportProfile';
import { SupportTicketCard } from './SupportTicketCard/SupportTicketCard';
import { VendorContactCard } from './VendorContactCard/VendorContactCard';
import styles from './SupportPage.module.css';

interface SupportPageProps {
  onToast: (msg: string, tone: ToastItem['tone'], opts?: Omit<ToastItem, 'id' | 'tone' | 'message'>) => void;
}

export function SupportPage({ onToast }: SupportPageProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [logs, setLogs] = useState<SupportLogsSummary | null>(null);
  const [exporting, setExporting] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  useEffect(() => { window.sdnApi.system.getSupportLogsSummary?.().then(setLogs).catch(() => {}); }, []);
  const checkUpdate = async () => {
    setCheckingUpdate(true);
    try {
      const r = await window.sdnApi.updater.checkNow();
      if (r.status === 'available' && r.info) window.dispatchEvent(new CustomEvent('sdn:manual-update-open', { detail: r.info }));
      else onToast(r.messageAr, r.status === 'up_to_date' ? 'ok' : 'info');
    } catch { onToast('تعذر التحقق من التحديثات الآن', 'err'); } finally { setCheckingUpdate(false); }
  };
  const openUrl = (url: string) => { const ext = window.sdnApi.system.openExternal; if (ext) { void ext(url).catch(() => window.open(url, '_blank', 'noopener')); return; } window.open(url, '_blank', 'noopener'); };
  const copyText = (id: string, value: string, label: string) => { void navigator.clipboard.writeText(value).then(() => { setCopiedId(id); onToast(`تم نسخ ${label}`, 'ok'); window.setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1800); }).catch(() => onToast('تعذر النسخ إلى الحافظة', 'err')); };
  const exportLogs = async () => {
    setExporting(true);
    try {
      const r = await window.sdnApi.system.exportSupportDiagnostics?.();
      if (r) onToast(`تم تصدير ملف السجلات (${r.errorCount} سجل)`, 'ok', { actionLabel: 'عرض الملف', onAction: () => void window.sdnApi.system.showInFolder(r.filePath) });
      else onToast(`تم تنزيل ملف السجلات (${triggerClientDiagnosticsDownload(logs)})`, 'ok');
    } catch { onToast(`تم تنزيل نسخة السجلات (${triggerClientDiagnosticsDownload(logs)})`, 'ok'); } finally { setExporting(false); }
  };

  return (
    <div className={styles.page}>
      <SupportHeader openErrors={logs?.openErrors ?? 0} version={logs?.appVersion} checkingUpdate={checkingUpdate} onCheckUpdate={() => void checkUpdate()} />
      <div className={styles.grid}>
        <SupportTicketCard logs={logs} copiedId={copiedId} exporting={exporting} onOpenUrl={openUrl} onCopy={copyText} onExportLogs={() => void exportLogs()} />
        <VendorContactCard copiedId={copiedId} onOpenUrl={openUrl} onCopy={copyText} />
      </div>
      <SupportFaqSection />
      <footer className={styles.copyright}>{SDN_BRAND.rightsAr}</footer>
    </div>
  );
}
