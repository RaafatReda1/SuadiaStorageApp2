import { Minus, X } from 'lucide-react';
import { InstallerSidebar } from './InstallerSidebar/InstallerSidebar';
import { ExistingInstallView } from './steps/ExistingInstallView';
import { InstallPathStep } from './steps/InstallPathStep';
import { InstallPreferencesStep } from './steps/InstallPreferencesStep';
import { InstallProgressStep } from './steps/InstallProgressStep';
import { useInstallerFlow } from './useInstallerFlow';
import styles from './InstallerApp.module.css';

export function InstallerApp({ initialMode }: { initialMode: 'installer' | 'uninstall' }) {
  const f = useInstallerFlow(initialMode);
  return (
    <div className={styles.shell}>
      <InstallerSidebar screen={f.screen} isUninstalling={f.isUninstalling} />
      <main className={styles.main}>
        <div className={styles.winBar}>
          <span className={styles.winTitle}>معالج تثبيت سدن — الإصدار 1.0.0</span>
          <div className={styles.winBtns}>
            <button type="button" onClick={() => void window.sdnApi.installer.windowControl('minimize')} aria-label="تصغير"><Minus size={14} /></button>
            <button type="button" className={styles.close} onClick={() => void window.sdnApi.installer.windowControl('close')} aria-label="إغلاق"><X size={14} /></button>
          </div>
        </div>
        <div className={styles.body}>
          {f.screen === 'loading' && <p className={styles.load}>جاري فحص النظام...</p>}
          {f.screen === 'existing' && f.existing && <ExistingInstallView existing={f.existing} keepData={f.keepData} uninstallOnly={initialMode === 'uninstall'} error={f.error} onKeepData={f.setKeepData} onUninstall={() => void f.startUninstall()} onReinstall={() => f.setScreen('step1')} />}
          {f.screen === 'step1' && <InstallPathStep installDir={f.installDir} desktop={f.desktopShortcut} startMenu={f.startMenuShortcut} startup={f.runAtStartup} launchAfter={f.launchAfter} onPickDir={() => void f.pickInstallDir()} onDesktop={f.setDesktopShortcut} onStartMenu={f.setStartMenuShortcut} onStartup={f.setRunAtStartup} onLaunchAfter={f.setLaunchAfter} onNext={() => f.setScreen('step2')} />}
          {f.screen === 'step2' && <InstallPreferencesStep companyName={f.companyName} defaultTheme={f.defaultTheme} backupDir={f.backupDir} hasOldData={f.hasOldData} checkingImport={f.checkingImport} importResult={f.importResult} error={f.error} onCompanyName={f.setCompanyName} onTheme={f.setDefaultTheme} onPickBackup={() => void f.pickBackupDir()} onHasOldData={f.setHasOldData} onPickImport={(m) => void f.pickImport(m)} onClearImport={() => f.setImportResult(null)} onBack={() => f.setScreen('step1')} onInstall={() => void f.startInstall()} />}
          {(f.screen === 'progress' || f.screen === 'done') && <InstallProgressStep done={f.screen === 'done'} isUninstalling={f.isUninstalling} progress={f.progress} onFinish={() => void window.sdnApi.installer.finish(f.existing?.installDir || f.installDir, !f.isUninstalling && f.launchAfter)} />}
        </div>
      </main>
    </div>
  );
}
