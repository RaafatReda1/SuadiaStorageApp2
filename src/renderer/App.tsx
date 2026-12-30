import { Suspense, useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import type { InquiryFilter } from '../shared/types/reports';
import { AppBootScreen } from './components/common/AppBootScreen/AppBootScreen';
import { AppShell } from './components/layout/AppShell/AppShell';
import { ToastStack } from './components/common/ToastStack/ToastStack';
import type { RepairReport } from './components/modals/QuickRepairModal/QuickRepairModal';
import { AppUpdateModal, OnboardingGuideModal, PendingSetupHost, QuickRepairModal } from './lazyPages';
import { WelcomeSplash } from './pages/LoginPage/WelcomeSplash/WelcomeSplash';
import { useAuth } from './hooks/useAuth'; import { useBackupMode } from './hooks/useBackupMode';
import { useDashboard } from './hooks/useDashboard'; import { useInventory } from './hooks/useInventory';
import { useTheme } from './hooks/useTheme'; import { useToast } from './hooks/useToast';
import { AppRouter, PAGE_TITLES } from './AppRouter';
import { LoginPage } from './pages/LoginPage/LoginPage';
import { canAccessPage, getDefaultPage, type AppPageId } from './utils/rolePermissions';
export function App() {
  const auth = useAuth(), { theme, toggleTheme } = useTheme(), toast = useToast();
  const [reloadKey, setReloadKey] = useState(0); const bump = useCallback(() => setReloadKey((k) => k + 1), []); const backup = useBackupMode(bump);
  const [page, setPage] = useState<AppPageId>('dashboard'); const [inqFilter, setInqFilter] = useState<InquiryFilter>({});
  const [guideOpen, setGuideOpen] = useState(false); const [repairState, setRepairState] = useState<{ open: boolean; report: RepairReport | null }>({ open: false, report: null });
  useEffect(() => {
    if (!auth.user) return;
    if (!canAccessPage(auth.user.role, page)) setPage(getDefaultPage(auth.user.role));
    window.sdnApi.settings.getOnboardingSeen().then((seen) => { if (!seen) setGuideOpen(true); }).catch(() => {});
  }, [auth.user?.id]);
  const inv = useInventory(Boolean(auth.user), reloadKey), dash = useDashboard(Boolean(auth.user) && auth.user?.role !== 'data_entry', reloadKey);
  if (auth.loading) return <AppBootScreen />;
  if (!auth.user) return <MotionConfig reducedMotion="user"><LoginPage error={auth.error} theme={theme} onToggleTheme={toggleTheme} onLogin={auth.login} /></MotionConfig>;
  const onQuickRepair = async () => {
    setRepairState({ open: true, report: { running: true, ok: true, fixedItems: 0, integrityOk: true, needsRestart: false, summaryAr: 'جاري فحص قاعدة البيانات وتحديث الواجهة...' } });
    try { const r = await window.sdnApi.system.quickRepair(); bump(); setRepairState({ open: true, report: { running: false, ok: r.ok, fixedItems: r.fixedItems, integrityOk: r.integrityOk, needsRestart: false, summaryAr: r.messageAr } }); }
    catch { bump(); setRepairState({ open: true, report: { running: false, ok: false, fixedItems: 0, integrityOk: true, needsRestart: true, summaryAr: 'تم تنشيط الواجهة وتحديث البيانات. أغلق وأعد فتح البرنامج لإكمال تحديث الخلفية.' } }); }
  };
  return (
    <MotionConfig reducedMotion="user">
      <div style={auth.justLoggedIn ? { visibility: 'hidden', pointerEvents: 'none' } : undefined}>
        <AppShell user={auth.user} activePage={page} pageTitle={PAGE_TITLES[page]} theme={theme} backupMode={backup.backupMode} onSelectPage={setPage} onToggleTheme={toggleTheme} onLogout={auth.logout} onExitBackup={async () => { await backup.closePreview(); toast.push('تمت العودة للبيانات الرئيسية', 'info'); }} onOpenGuide={() => setGuideOpen(true)} onSaveAvatar={async (d) => { await auth.saveMyAvatar(d); toast.push(d ? 'تم تحديث صورتك الشخصية' : 'تمت إزالة الصورة الشخصية', 'ok'); }} onQuickRepair={() => void onQuickRepair()} onPrefsSaved={() => { bump(); toast.push('تم حفظ تفضيلات النظام بنجاح', 'ok'); }} onError={(m) => toast.push(m, 'err')}>
          <AppRouter page={page} user={auth.user} inv={inv} dash={dash} inqFilter={inqFilter} readOnly={auth.user.role === 'viewer' || backup.backupMode.isActive} reloadKey={reloadKey} entranceReady={!auth.justLoggedIn} onUserUpdated={auth.updateUser} onChanged={bump} onToast={toast.push} onNavigate={setPage} onInquiry={(f) => { setInqFilter(f); setPage('explorer'); }} onOpenBackup={async (dir) => { await backup.openPreview(dir); setPage('explorer'); }} />
        </AppShell>
      </div>
      <WelcomeSplash user={auth.justLoggedIn ? auth.user : null} onDone={auth.dismissWelcome} />
      <Suspense fallback={null}>
        <OnboardingGuideModal open={guideOpen && !auth.justLoggedIn} role={auth.user.role} activePage={page} onClose={() => { setGuideOpen(false); void window.sdnApi.settings.setOnboardingSeen(true); }} onJump={setPage} />
        <PendingSetupHost enabled={!auth.justLoggedIn && (auth.user.role === 'developer' || auth.user.role === 'admin')} onImported={(m) => { bump(); toast.push(m, 'ok'); }} onError={(m) => toast.push(m, 'err')} /><AppUpdateModal enabled={!auth.justLoggedIn && (auth.user.role === 'developer' || auth.user.role === 'admin')} />
        <QuickRepairModal open={repairState.open} report={repairState.report} onClose={() => setRepairState({ open: false, report: null })} onReloadPage={() => window.location.reload()} />
      </Suspense>
      <ToastStack toasts={toast.toasts} onDismiss={toast.dismiss} />
    </MotionConfig>
  );
}
