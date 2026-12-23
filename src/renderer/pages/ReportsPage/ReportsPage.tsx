import type { BoardWithStock, Category, Client, Supplier } from '../../../shared/types/inventory';
import { Card } from '../../components/common/Card/Card';
import type { ToastItem } from '../../hooks/useToast';
import { useReports } from '../../hooks/useReports';
import { ExportActions } from './ExportActions/ExportActions';
import { ReportFilterPanel } from './ReportFilterPanel/ReportFilterPanel';
import { ReportKpiStrip } from './ReportKpiStrip/ReportKpiStrip';
import { ReportPreviewTable } from './ReportPreviewTable/ReportPreviewTable';
import { ReportTypeCards } from './ReportTypeCards/ReportTypeCards';
import styles from './ReportsPage.module.css';

interface ReportsPageProps {
  boards: BoardWithStock[]; suppliers: Supplier[]; clients: Client[]; categories: Category[];
  reloadKey: number;
  onToast: (msg: string, tone: ToastItem['tone'], opts?: Omit<ToastItem, 'id' | 'tone' | 'message'>) => void;
}

export function ReportsPage({ boards, suppliers, clients, categories, reloadKey, onToast }: ReportsPageProps) {
  const r = useReports(reloadKey);
  const notifySaved = (label: string, filePath: string) => {
    const fileName = filePath.split(/[\\/]/).pop() ?? filePath;
    onToast(`تم حفظ ملف ${label} بنجاح`, 'ok', {
      subtitle: fileName,
      actionLabel: 'فتح الملف', onAction: () => void window.sdnApi.system.openPath(filePath),
      secondaryLabel: 'المجلد', onSecondary: () => void window.sdnApi.system.showInFolder(filePath),
    });
  };
  const runExcel = async () => {
    try { const res = await r.exportExcel(); if (res.saved && res.filePath) notifySaved('Excel', res.filePath); }
    catch (err) { onToast(err instanceof Error ? err.message : 'فشل التصدير', 'err'); }
  };
  const runPdf = async () => {
    try { const res = await r.exportPdf(); if (res.saved && res.filePath) notifySaved('PDF', res.filePath); }
    catch (err) { onToast(err instanceof Error ? err.message : 'فشل التصدير', 'err'); }
  };
  return (
    <div className={styles.page}>
      <div data-tour="reports-types"><ReportTypeCards value={r.reportType} onChange={r.setReportType} /></div>
      <div data-tour="reports-filters"><Card className={styles.controls}>
        <ReportFilterPanel boards={boards} suppliers={suppliers} clients={clients} categories={categories} previewRows={r.preview?.rows} {...r} onClear={r.clearFilters} />
        <ExportActions busy={r.exporting} onExcel={runExcel} onPdf={runPdf} />
      </Card></div>
      {r.preview && <ReportKpiStrip kpis={r.preview.kpis} />}
      <ReportPreviewTable report={r.preview} />
    </div>
  );
}
