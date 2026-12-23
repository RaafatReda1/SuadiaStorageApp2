import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import type { InquiryFilter } from '../shared/types/reports';
import { AppShell } from './components/layout/AppShell/AppShell';
import { ToastStack } from './components/common/ToastStack/ToastStack';
import { OnboardingGuideModal } from './components/onboarding/OnboardingGuideModal';
import { useAuth } from './hooks/useAuth'; import { useBackupMode } from './hooks/useBackupMode';
import { useDashboard } from './hooks/useDashboard'; import { useInventory } from './hooks/useInventory';
import { useTheme } from './hooks/useTheme'; import { useToast } from './hooks/useToast';
import { AppRouter, PAGE_TITLES } from './AppRouter';
import { LoginPage } from './pages/LoginPage/LoginPage';
import { WelcomeSplash } from './pages/LoginPage/WelcomeSplash/WelcomeSplash';
import { canAccessPage, getDefaultPage, type AppPageId } from './utils/rolePermissions';

export function App() {
  const auth = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const [reloadKey, setReloadKey] = useState(0);
  const bump = useCallback(() => setReloadKey((k) => k + 1), []);
  const backup = useBackupMode(bump);
  const [page, setPage] = useState<AppPageId>('dashboard');
  const [inqFilter, setInqFilter] = useState<InquiryFilter>({});
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (!auth.user) return;
    if (!canAccessPage(auth.user.role, page)) setPage(getDefaultPage(auth.user.role));
    window.sdnApi.settings.getOnboardingSeen().then((seen) => { if (!seen) setGuideOpen(true); }).catch(() => {});
  }, [auth.user?.id]);

  const inv = useInventory(Boolean(auth.user), reloadKey);
  const dash = useDashboard(Boolean(auth.user) && auth.user?.role !== 'data_entry', reloadKey);
  if (auth.loading) return null;
  if (!auth.user) return <MotionConfig reducedMotion="user"><LoginPage error={auth.error} theme={theme} onToggleTheme={toggleTheme} onLogin={auth.login} /></MotionConfig>;

  const closeGuide = () => { setGuideOpen(false); void window.sdnApi.settings.setOnboardingSeen(true); };
  const onExitBackup = async () => { await backup.closePreview(); toast.push('تمت العودة للبيانات الرئيسية', 'info'); };
  const onSaveAvatar = async (d: string | null) => { await auth.saveMyAvatar(d); toast.push(d ? 'تم تحديث صورتك الشخصية' : 'تمت إزالة الصورة الشخصية', 'ok'); };
  return (
    <MotionConfig reducedMotion="user">
      <AppShell user={auth.user} activePage={page} pageTitle={PAGE_TITLES[page]} theme={theme} backupMode={backup.backupMode} onSelectPage={setPage} onToggleTheme={toggleTheme} onLogout={auth.logout} onExitBackup={onExitBackup} onOpenGuide={() => setGuideOpen(true)} onSaveAvatar={onSaveAvatar} onError={(m) => toast.push(m, 'err')}>
        <AppRouter page={page} user={auth.user} inv={inv} dash={dash} inqFilter={inqFilter} readOnly={auth.user.role === 'viewer' || backup.backupMode.isActive} reloadKey={reloadKey} entranceReady={!auth.justLoggedIn} onUserUpdated={auth.updateUser} onChanged={bump} onToast={toast.push} onNavigate={setPage} onInquiry={(f) => { setInqFilter(f); setPage('explorer'); }} onOpenBackup={async (dir) => { await backup.openPreview(dir); setPage('explorer'); }} />
      </AppShell>
      <WelcomeSplash user={auth.justLoggedIn ? auth.user : null} onDone={auth.dismissWelcome} />
      <OnboardingGuideModal open={guideOpen && !auth.justLoggedIn} role={auth.user.role} activePage={page} onClose={closeGuide} onJump={setPage} />
      <ToastStack toasts={toast.toasts} onDismiss={toast.dismiss} />
    </MotionConfig>
  );
}
