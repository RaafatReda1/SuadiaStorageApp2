import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { StaffUser } from '../../../../shared/types/auth';
import type { BackupModeState } from '../../../../shared/types/backup';
import type { AppPageId } from '../../../utils/rolePermissions';
import { motionTokens } from '../../../utils/motionTokens';
import { AvatarManagerModal } from '../../modals/AvatarManagerModal/AvatarManagerModal';
import { PreferencesModal } from '../../modals/PreferencesModal/PreferencesModal';
import { BackupModeBanner } from '../BackupModeBanner/BackupModeBanner';
import { Sidebar } from '../Sidebar/Sidebar';
import { TopBar } from '../TopBar/TopBar';
import styles from './AppShell.module.css';

interface AppShellProps {
  user: StaffUser; activePage: AppPageId; pageTitle: string; theme: 'light' | 'dark';
  backupMode: BackupModeState; onSelectPage: (id: AppPageId) => void; onToggleTheme: () => void;
  onLogout: () => void; onExitBackup: () => void; onOpenGuide: () => void;
  onSaveAvatar?: (dataUrl: string | null) => Promise<void>; onQuickRepair?: () => void; onPrefsSaved?: (theme: 'light' | 'dark') => void; onError?: (msg: string) => void; children: ReactNode;
}

export function AppShell(p: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false); const [avatarOpen, setAvatarOpen] = useState(false); const [prefsOpen, setPrefsOpen] = useState(false);
  const openAvatar = p.onSaveAvatar ? () => setAvatarOpen(true) : undefined;
  const openPrefs = p.user.role === 'developer' || p.user.role === 'admin' ? () => setPrefsOpen(true) : undefined;
  return (
    <div className={styles.shell}>
      <Sidebar user={p.user} active={p.activePage} collapsed={collapsed} onSelect={p.onSelectPage} onToggleCollapse={() => setCollapsed((c) => !c)} onPickAvatar={openAvatar} />
      <div className={styles.main}>
        {p.backupMode.isActive && p.backupMode.manifest && <BackupModeBanner manifest={p.backupMode.manifest} onExit={p.onExitBackup} />}
        <TopBar title={p.pageTitle} user={p.user} theme={p.theme} onToggleTheme={p.onToggleTheme} onLogout={p.onLogout} onOpenGuide={p.onOpenGuide} onPickAvatar={openAvatar} onQuickRepair={p.onQuickRepair} onOpenPrefs={openPrefs} />
        <main className={styles.content}>
          <AnimatePresence mode="wait">
            <motion.div
              key={p.activePage} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
              transition={{ duration: motionTokens.duration.normal, ease: motionTokens.easing.smooth }}
            >
              {p.children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <AvatarManagerModal open={avatarOpen} user={p.user} onClose={() => setAvatarOpen(false)} onSave={async (d) => { if (p.onSaveAvatar) await p.onSaveAvatar(d); }} onError={(m) => p.onError?.(m)} />
      <PreferencesModal open={prefsOpen} onClose={() => setPrefsOpen(false)} onSaved={(next) => p.onPrefsSaved?.(next.defaultTheme)} onError={(m) => p.onError?.(m)} />
    </div>
  );
}
