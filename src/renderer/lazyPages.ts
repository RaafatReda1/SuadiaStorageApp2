import { lazy, type ComponentType } from 'react';

function lazyRetry<T extends Record<string, unknown>, C extends ComponentType<any>>(
  loader: () => Promise<T>,
  pick: (mod: T) => C,
) {
  return lazy(async () => {
    let lastErr: unknown;
    for (let i = 0; i < 4; i++) {
      try {
        const mod = await loader();
        return { default: pick(mod) };
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 250 * (i + 1)));
      }
    }
    throw lastErr;
  });
}

export const DashboardPage = lazyRetry(() => import('./pages/DashboardPage/DashboardPage'), (m) => m.DashboardPage);
export const VisualExplorerPage = lazyRetry(() => import('./pages/VisualExplorerPage/VisualExplorerPage'), (m) => m.VisualExplorerPage);
export const StockInPage = lazyRetry(() => import('./pages/StockInPage/StockInPage'), (m) => m.StockInPage);
export const StockOutPage = lazyRetry(() => import('./pages/StockOutPage/StockOutPage'), (m) => m.StockOutPage);
export const CatalogPage = lazyRetry(() => import('./pages/CatalogPage/CatalogPage'), (m) => m.CatalogPage);
export const PartnersPage = lazyRetry(() => import('./pages/PartnersPage/PartnersPage'), (m) => m.PartnersPage);
export const ReportsPage = lazyRetry(() => import('./pages/ReportsPage/ReportsPage'), (m) => m.ReportsPage);
export const BackupsPage = lazyRetry(() => import('./pages/BackupsPage/BackupsPage'), (m) => m.BackupsPage);
export const StaffPage = lazyRetry(() => import('./pages/StaffPage/StaffPage'), (m) => m.StaffPage);
export const SupportPage = lazyRetry(() => import('./pages/SupportPage/SupportPage'), (m) => m.SupportPage);
export const DevToolsPage = lazyRetry(() => import('./pages/DevToolsPage/DevToolsPage'), (m) => m.DevToolsPage);
export const OnboardingGuideModal = lazyRetry(() => import('./components/onboarding/OnboardingGuideModal'), (m) => m.OnboardingGuideModal);
export const QuickRepairModal = lazyRetry(() => import('./components/modals/QuickRepairModal/QuickRepairModal'), (m) => m.QuickRepairModal);
export const PendingSetupHost = lazyRetry(() => import('./components/modals/PendingSetupHost/PendingSetupHost'), (m) => m.PendingSetupHost);
export const OperationDetailModal = lazyRetry(() => import('./components/modals/OperationDetailModal/OperationDetailModal'), (m) => m.OperationDetailModal);
export const AppUpdateModal = lazyRetry(() => import('./components/modals/AppUpdateModal/AppUpdateModal'), (m) => m.AppUpdateModal);
