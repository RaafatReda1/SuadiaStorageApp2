import { app, dialog, ipcMain, type BrowserWindow } from 'electron';
import type { InstallerOptionsPayload } from '../../shared/types/installer';
import { getAppPreferences } from '../services/appPreferencesService';
import { validateUserImportSource } from '../services/importCompatibilityService';
import {
  finishInstallerLaunch,
  getInstallerDefaults,
  runInstall,
  runUninstall,
} from '../services/windowsInstallerService';

export function registerInstallerIpc(
  win: BrowserWindow,
  setupSrcDir: string,
  tempExtractDir: string | null,
): void {
  ipcMain.handle('sdn:settings:getTheme', () => getAppPreferences().defaultTheme);
  ipcMain.handle('sdn:dev:reportClientError', () => undefined);
  ipcMain.handle('sdn:installer:getDefaults', () => getInstallerDefaults());

  ipcMain.handle('sdn:installer:pickFolder', async (_e, defaultPath?: string) => {
    const res = await dialog.showOpenDialog(win, {
      defaultPath,
      properties: ['openDirectory', 'createDirectory'],
    });
    return res.canceled ? null : (res.filePaths[0] ?? null);
  });

  ipcMain.handle('sdn:installer:pickImportSource', async (_e, pickMode: 'file' | 'folder') => {
    const res = await dialog.showOpenDialog(win, pickMode === 'folder'
      ? { title: 'اختر مجلد نسخة احتياطية سابقة لنظام سدن', properties: ['openDirectory'] }
      : {
          title: 'اختر ملف Excel أو قاعدة بيانات (.db)',
          properties: ['openFile'],
          filters: [
            { name: 'ملفات البيانات المدعومة', extensions: ['xlsx', 'xlsm', 'xls', 'db', 'sqlite', 'sqlite3'] },
          ],
        });
    if (res.canceled || !res.filePaths[0]) return null;
    return validateUserImportSource(res.filePaths[0]);
  });

  ipcMain.handle('sdn:installer:validateImport', (_e, targetPath: string) =>
    validateUserImportSource(targetPath),
  );

  ipcMain.handle('sdn:installer:install', async (_e, payload: InstallerOptionsPayload) => {
    await runInstall(payload, setupSrcDir, (ev) => {
      if (!win.isDestroyed()) win.webContents.send('sdn:installer:progress', ev);
    });
  });

  ipcMain.handle('sdn:installer:uninstall', async (_e, opts: { installDir: string; keepData: boolean }) => {
    await runUninstall(opts, (ev) => {
      if (!win.isDestroyed()) win.webContents.send('sdn:installer:progress', ev);
    });
  });

  ipcMain.handle('sdn:installer:finish', (_e, installDir: string, launchApp: boolean) => {
    finishInstallerLaunch(installDir, launchApp, tempExtractDir);
    setTimeout(() => app.quit(), 120);
  });

  ipcMain.handle('sdn:installer:windowControl', (_e, action: 'minimize' | 'close') => {
    if (win.isDestroyed()) return;
    if (action === 'minimize') { win.minimize(); return; }
    finishInstallerLaunch('', false, tempExtractDir);
    app.quit();
  });
}
