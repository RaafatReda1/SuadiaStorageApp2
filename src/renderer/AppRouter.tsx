import { useState } from 'react';
import type { StaffUser } from '../shared/types/auth';
import type { BoardWithStock, Category, Client, ColorSurface, Supplier } from '../shared/types/inventory';
import type { OperationTarget } from '../shared/types/movements';
import type { DashboardSummary, InquiryFilter } from '../shared/types/reports';
import { OperationDetailModal } from './components/modals/OperationDetailModal/OperationDetailModal';
import type { ToastItem } from './hooks/useToast';
import { DashboardPage } from './pages/DashboardPage/DashboardPage'; import { DevToolsPage } from './pages/DevToolsPage/DevToolsPage';
import { PartnersPage } from './pages/PartnersPage/PartnersPage'; import { ReportsPage } from './pages/ReportsPage/ReportsPage';
import { StaffPage } from './pages/StaffPage/StaffPage'; import { StockInPage } from './pages/StockInPage/StockInPage';
import { StockOutPage } from './pages/StockOutPage/StockOutPage'; import { VisualExplorerPage } from './pages/VisualExplorerPage/VisualExplorerPage';
import { BackupsPage } from './pages/BackupsPage/BackupsPage'; import { CatalogPage } from './pages/CatalogPage/CatalogPage';
import type { AppPageId } from './utils/rolePermissions';

export const PAGE_TITLES: Record<AppPageId, string> = {
  dashboard: 'لوحة التحكم', explorer: 'المخطط والقص المرئي', stock_in: 'حركة الوارد',
  stock_out: 'حركة المنصرف', catalog: 'الأصناف والألوان', clients: 'العملاء والمشاريع',
  suppliers: 'الموردون', reports: 'التقارير والتصدير', backups: 'النسخ الاحتياطي', staff: 'الموظفون والصلاحيات', devtools: 'أدوات المطور',
};

interface AppRouterProps {
  page: AppPageId; user: StaffUser;
  inv: { boards: BoardWithStock[]; categories: Category[]; colors: ColorSurface[]; suppliers: Supplier[]; clients: Client[] };
  dash: { summary: DashboardSummary | null }; inqFilter: InquiryFilter; readOnly: boolean; reloadKey: number; entranceReady?: boolean;
  onUserUpdated?: (u: StaffUser) => void; onChanged: () => void; onNavigate: (id: AppPageId) => void; onInquiry: (f: InquiryFilter) => void;
  onOpenBackup: (dir: string) => Promise<void>;
  onToast: (msg: string, tone: ToastItem['tone'], opts?: Omit<ToastItem, 'id' | 'tone' | 'message'>) => void;
}

export function AppRouter(p: AppRouterProps) {
  const [op, setOp] = useState<OperationTarget | null>(null);
  const canEditOp = !p.readOnly && (p.user.role === 'developer' || p.user.role === 'admin');
  const view = (() => {
    switch (p.page) {
      case 'dashboard': return <DashboardPage summary={p.dash.summary} boards={p.inv.boards} entranceReady={p.entranceReady} onInquiry={p.onInquiry} onInspectBoard={(b) => p.onInquiry({ text: b.skuCode })} onJump={p.onNavigate} onInspectOp={setOp} />;
      case 'explorer': return <VisualExplorerPage initialFilter={p.inqFilter} categories={p.inv.categories} clients={p.inv.clients} readOnly={p.readOnly} reloadKey={p.reloadKey} onChanged={p.onChanged} onToast={p.onToast} />;
      case 'stock_in': return <StockInPage boards={p.inv.boards} categories={p.inv.categories} suppliers={p.inv.suppliers} readOnly={p.readOnly} reloadKey={p.reloadKey} onChanged={p.onChanged} onToast={p.onToast} onInspectOp={setOp} onGoToOut={() => p.onNavigate('stock_out')} onGoToExplorer={(sku) => p.onInquiry({ text: sku })} />;
      case 'stock_out': return <StockOutPage boards={p.inv.boards} clients={p.inv.clients} readOnly={p.readOnly} reloadKey={p.reloadKey} onChanged={p.onChanged} onOpenExplorer={() => p.onNavigate('explorer')} onToast={p.onToast} onInspectOp={setOp} />;
      case 'catalog': return <CatalogPage boards={p.inv.boards} colors={p.inv.colors} suppliers={p.inv.suppliers} clients={p.inv.clients} categories={p.inv.categories} readOnly={p.readOnly} onChanged={p.onChanged} onToast={p.onToast} />;
      case 'clients': return <PartnersPage kind="client" readOnly={p.readOnly} reloadKey={p.reloadKey} onChanged={p.onChanged} onToast={p.onToast} onInspectOp={setOp} />;
      case 'suppliers': return <PartnersPage kind="supplier" readOnly={p.readOnly} reloadKey={p.reloadKey} onChanged={p.onChanged} onToast={p.onToast} onInspectOp={setOp} />;
      case 'reports': return <ReportsPage boards={p.inv.boards} suppliers={p.inv.suppliers} clients={p.inv.clients} categories={p.inv.categories} reloadKey={p.reloadKey} onToast={p.onToast} />;
      case 'backups': return <BackupsPage boards={p.inv.boards} canCreate={p.user.role === 'developer' || p.user.role === 'admin'} reloadKey={p.reloadKey} onChanged={p.onChanged} onOpenPreview={p.onOpenBackup} onToast={p.onToast} />;
      case 'staff': return <StaffPage currentUser={p.user} onToast={p.onToast} onSelfUpdated={p.onUserUpdated} />;
      default: return <DevToolsPage reloadKey={p.reloadKey} onChanged={p.onChanged} onToast={p.onToast} />;
    }
  })();
  return <>{view}<OperationDetailModal target={op} canEdit={canEditOp} boards={p.inv.boards} suppliers={p.inv.suppliers} clients={p.inv.clients} onClose={() => setOp(null)} onSaved={() => { p.onChanged(); p.onToast('تم تحديث العملية والمخزون بنجاح', 'ok'); }} onError={(m) => p.onToast(m, 'err')} /></>;
}
