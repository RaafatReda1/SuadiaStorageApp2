import { useEffect, useState } from 'react';
import type { ExistingInstallInfo, ImportCompatibilityResult, InstallerProgressEvent } from '../../shared/types/installer';

export type InstallerScreen = 'loading' | 'existing' | 'step1' | 'step2' | 'progress' | 'done';

export function useInstallerFlow(initialMode: 'installer' | 'uninstall') {
  const [screen, setScreen] = useState<InstallerScreen>('loading');
  const [isUninstalling, setIsUninstalling] = useState(initialMode === 'uninstall');
  const [existing, setExisting] = useState<ExistingInstallInfo | null>(null);
  const [installDir, setInstallDir] = useState('');
  const [backupDir, setBackupDir] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [defaultTheme, setDefaultTheme] = useState<'light' | 'dark'>('light');
  const [desktopShortcut, setDesktopShortcut] = useState(true);
  const [startMenuShortcut, setStartMenuShortcut] = useState(true);
  const [runAtStartup, setRunAtStartup] = useState(false);
  const [launchAfter, setLaunchAfter] = useState(true);
  const [hasOldData, setHasOldData] = useState(false);
  const [checkingImport, setCheckingImport] = useState(false);
  const [importResult, setImportResult] = useState<ImportCompatibilityResult | null>(null);
  const [keepData, setKeepData] = useState(true);
  const [progress, setProgress] = useState<InstallerProgressEvent>({ pct: 0, stepAr: 'جاري التجهيز...' });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const off = window.sdnApi.installer.onProgress(setProgress);
    window.sdnApi.installer.getDefaults().then((d) => {
      setInstallDir(d.installDir);
      setBackupDir(d.backupDir);
      setExisting(d.existing);
      setScreen(initialMode === 'uninstall' || d.existing.isInstalled ? 'existing' : 'step1');
    }).catch(() => setScreen('step1'));
    return off;
  }, [initialMode]);

  const pickInstallDir = async () => {
    const picked = await window.sdnApi.installer.pickFolder(installDir);
    if (picked) setInstallDir(picked.endsWith('Sdn') ? picked : `${picked}\\Sdn`);
  };
  const pickBackupDir = async () => {
    const picked = await window.sdnApi.installer.pickFolder(backupDir);
    if (picked) setBackupDir(picked);
  };
  const pickImport = async (mode: 'file' | 'folder') => {
    setCheckingImport(true);
    setError(null);
    try {
      const res = await window.sdnApi.installer.pickImportSource(mode);
      if (res) setImportResult(res);
    } finally { setCheckingImport(false); }
  };

  const startInstall = async () => {
    if (hasOldData && importResult && !importResult.valid) {
      setError('يرجى إزالة الملف غير المتوافق أو اختيار ملف آخر صالح للمتابعة.');
      return;
    }
    setError(null); setIsUninstalling(false); setScreen('progress');
    try {
      await window.sdnApi.installer.install({
        installDir, backupDir, companyName, companyPhone: '', defaultTheme,
        autoBackupOnExit: false, createDesktopShortcut: desktopShortcut,
        createStartMenuShortcut: startMenuShortcut, runAtStartup, launchAfterInstall: launchAfter,
        validatedImport: hasOldData && importResult?.valid ? importResult : null,
      });
      setScreen('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إكمال التثبيت');
      setScreen('step2');
    }
  };

  const startUninstall = async () => {
    const targetDir = existing?.installDir || installDir;
    setError(null); setIsUninstalling(true); setScreen('progress');
    try {
      await window.sdnApi.installer.uninstall({ installDir: targetDir, keepData });
      setScreen('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إلغاء التثبيت');
      setScreen('existing');
    }
  };

  return {
    screen, setScreen, isUninstalling, existing, installDir, backupDir, companyName, setCompanyName,
    defaultTheme, setDefaultTheme, desktopShortcut, setDesktopShortcut, startMenuShortcut, setStartMenuShortcut,
    runAtStartup, setRunAtStartup, launchAfter, setLaunchAfter, hasOldData, setHasOldData,
    checkingImport, importResult, setImportResult, keepData, setKeepData, progress, error,
    pickInstallDir, pickBackupDir, pickImport, startInstall, startUninstall,
  };
}
