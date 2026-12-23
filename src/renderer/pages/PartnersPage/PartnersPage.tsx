import { useState } from 'react';
import { Users } from 'lucide-react';
import type { OperationTarget } from '../../../shared/types/movements';
import { EmptyState } from '../../components/common/EmptyState/EmptyState';
import { QuickClientModal } from '../../components/modals/QuickClientModal';
import { QuickSupplierModal } from '../../components/modals/QuickSupplierModal';
import { usePartnerAnalytics } from '../../hooks/usePartnerAnalytics';
import type { ToastItem } from '../../hooks/useToast';
import { PartnerCard } from './PartnerCard/PartnerCard';
import { PartnerFilterBar } from './PartnerFilterBar/PartnerFilterBar';
import { PartnerHeroHeader } from './PartnerHeroHeader/PartnerHeroHeader';
import { PartnerStatementModal } from './PartnerStatementModal/PartnerStatementModal';
import styles from './PartnersPage.module.css';

interface PartnersPageProps {
  kind: 'client' | 'supplier'; readOnly: boolean; reloadKey: number; onChanged: () => void;
  onToast: (msg: string, tone: ToastItem['tone'], opts?: Omit<ToastItem, 'id' | 'tone' | 'message'>) => void;
  onInspectOp?: (op: OperationTarget) => void;
}

export function PartnersPage({ kind, readOnly, reloadKey, onChanged, onToast, onInspectOp }: PartnersPageProps) {
  const pa = usePartnerAnalytics(kind, reloadKey);
  const [addOpen, setAddOpen] = useState(false);
  const [stmt, setStmt] = useState<{ id: number; name: string } | null>(null);
  const isCli = kind === 'client';
  const rows = isCli ? pa.filteredClients : pa.filteredSuppliers;
  const totalVal = isCli ? pa.filteredClients.reduce((s, r) => s + r.totalSpent, 0) : pa.filteredSuppliers.reduce((s, r) => s + r.totalSuppliedValue, 0);
  const topRow = isCli ? pa.filteredClients[0] : pa.filteredSuppliers[0];
  const bigRow = isCli ? [...pa.filteredClients].sort((a, b) => b.maxInvoiceValue - a.maxInvoiceValue)[0] : [...pa.filteredSuppliers].sort((a, b) => b.maxShipmentValue - a.maxShipmentValue)[0];
  const vipCount = isCli ? pa.filteredClients.filter((r) => r.tier === 'vip').length : pa.filteredSuppliers.filter((r) => r.tier === 'primary').length;
  const notifySaved = (label: string, filePath: string) => onToast(`تم حفظ تقرير ${label}`, 'ok', { subtitle: filePath.split(/[\\/]/).pop(), actionLabel: 'فتح الملف', onAction: () => void window.sdnApi.system.openPath(filePath), secondaryLabel: 'المجلد', onSecondary: () => void window.sdnApi.system.showInFolder(filePath) });
  const runSummary = async (fmt: 'excel' | 'pdf') => { try { const r = await pa.exportSummary(fmt); if (r.saved && r.filePath) notifySaved(fmt.toUpperCase(), r.filePath); } catch (e) { onToast(e instanceof Error ? e.message : 'فشل التصدير', 'err'); } };
  const runStmt = async (id: number, fmt: 'excel' | 'pdf') => { try { const r = await pa.exportSingleStatement(id, fmt); if (r.saved && r.filePath) notifySaved(fmt.toUpperCase(), r.filePath); } catch (e) { onToast(e instanceof Error ? e.message : 'فشل التصدير', 'err'); } };
  return (
    <div className={styles.page}>
      <div data-tour="partners-hero"><PartnerHeroHeader kind={kind} count={rows.length} totalValue={totalVal} topName={topRow?.name ?? ''} bigInvoice={isCli ? (bigRow as typeof pa.filteredClients[0])?.maxInvoiceValue ?? 0 : (bigRow as typeof pa.filteredSuppliers[0])?.maxShipmentValue ?? 0} bigInvoiceName={bigRow?.name ?? ''} vipCount={vipCount} readOnly={readOnly} busyExport={pa.busyExport} onAdd={() => setAddOpen(true)} onExportExcel={() => void runSummary('excel')} onExportPdf={() => void runSummary('pdf')} /></div>
      <div data-tour="partners-filters"><PartnerFilterBar kind={kind} query={pa.query} onQuery={pa.setQuery} preset={pa.preset} onPreset={pa.setPreset} clientType={pa.clientType} onClientType={pa.setClientType} minInvoice={pa.minInvoice} onMinInvoice={pa.setMinInvoice} fromDate={pa.fromDate} onFromDate={pa.setFromDate} toDate={pa.toDate} onToDate={pa.setToDate} sortBy={pa.sortBy} onSortBy={pa.setSortBy} onClear={pa.clearFilters} /></div>
      {rows.length === 0 ? <EmptyState icon={<Users size={28} />} title={isCli ? 'لا يوجد عملاء مطابقون للفلتر' : 'لا يوجد موردون مطابقون للفلتر'} description="جرّب مسح الفلاتر أو اختيار شريحة أخرى بالأعلى" /> : (
        <div className={styles.grid}>{isCli ? pa.filteredClients.map((c, i) => <PartnerCard key={c.id} rank={i + 1} kind="client" poolTotal={totalVal} client={c} onStatement={() => setStmt({ id: c.id, name: c.name })} onExport={(fmt) => void runStmt(c.id, fmt)} />) : pa.filteredSuppliers.map((s, i) => <PartnerCard key={s.id} rank={i + 1} kind="supplier" poolTotal={totalVal} supplier={s} onStatement={() => setStmt({ id: s.id, name: s.name })} onExport={(fmt) => void runStmt(s.id, fmt)} />)}</div>
      )}
      <PartnerStatementModal open={Boolean(stmt)} kind={kind} partnerId={stmt?.id ?? null} partnerName={stmt?.name ?? ''} reloadKey={reloadKey} client={isCli && stmt ? pa.filteredClients.find((c) => c.id === stmt.id) ?? null : null} supplier={!isCli && stmt ? pa.filteredSuppliers.find((s) => s.id === stmt.id) ?? null : null} onClose={() => setStmt(null)} onExport={(id, fmt) => void runStmt(id, fmt)} onInspectOp={onInspectOp} />
      {isCli ? <QuickClientModal open={addOpen} initialName="" onClose={() => setAddOpen(false)} onCreated={() => { onChanged(); void pa.reload(); onToast('تمت إضافة العميل بنجاح', 'ok'); }} onError={(m) => onToast(m, 'err')} /> : <QuickSupplierModal open={addOpen} initialName="" onClose={() => setAddOpen(false)} onCreated={() => { onChanged(); void pa.reload(); onToast('تمت إضافة المورد بنجاح', 'ok'); }} onError={(m) => onToast(m, 'err')} />}
    </div>
  );
}
