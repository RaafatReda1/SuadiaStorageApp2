import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { app, BrowserWindow, protocol } from 'electron';
import started from 'electron-squirrel-startup';
import { closeAllDatabases, initLiveDatabase } from './main/db/connection';
import { seedInitialData } from './main/db/seed';
import { registerIpcHandlers } from './main/ipc/registerIpc';
import { registerInstallerIpc } from './main/ipc/registerInstallerIpc';
import { startBackgroundUpdateCheck } from './main/services/appUpdateService';
import { SWATCH_PROTOCOL, readSwatchFile } from './main/services/swatchStorageService';
import { applySilentAppUpdate } from './main/services/windowsInstallerService';
import { markBootStep } from './main/services/bootStatus';
import { getAppPreferences, resolveConfiguredBackupsDir } from './main/services/appPreferencesService';
import { createFilteredBackup, resolveDefaultBackupsDir } from './main/services/backupService';
import { recordAppError } from './main/services/devDiagnosticsService';

const IS_INSTALLER_MODE = process.argv.includes('--sdn-installer');
const IS_UNINSTALL_MODE = process.argv.includes('--sdn-uninstall');
const IS_UPDATE_MODE = process.argv.includes('--sdn-update');

function getArgValue(prefix: string): string | null {
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length).replace(/^"|"$/g, '') : null;
}

if (started) {
  app.quit();
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: SWATCH_PROTOCOL,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

process.on('uncaughtException', (err) => {
  recordAppError({
    severity: 'crash',
    source: 'main',
    code: err.name || 'UncaughtException',
    message: err.message,
    stack: err.stack,
  });
});

process.on('unhandledRejection', (reason) => {
  const err = reason instanceof Error ? reason : new Error(String(reason));
  recordAppError({
    severity: 'error',
    source: 'main',
    code: err.name || 'UnhandledRejection',
    message: err.message,
    stack: err.stack,
  });
});

function getDbFilePath(): string {
  if (app.isPackaged) {
    return path.join(app.getPath('userData'), 'sdn-storage.db');
  }
  return path.join(process.cwd(), 'data', 'sdn-storage.db');
}

function findBundledExcel(): string | null {
  const candidates = [
    path.join(process.resourcesPath ?? '', 'MainAppFormula..xlsx'),
    path.join(process.cwd(), 'MainAppFormula..xlsx'),
  ];
  return candidates.find((p) => p && fs.existsSync(p)) ?? null;
}

function findAppIcon(): string | undefined {
  const fileName = process.platform === 'win32' ? 'icon.ico' : 'icon.png';
  const candidates = [
    path.join(process.resourcesPath ?? '', fileName),
    path.join(process.cwd(), 'assets', fileName),
    path.join(process.cwd(), 'assets', 'icon.png'),
  ];
  return candidates.find((p) => p && fs.existsSync(p));
}

function isDevServerReady(urlStr: string): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(urlStr, { timeout: 600 }, (res) => {
      res.resume();
      resolve((res.statusCode ?? 500) < 500);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });
}

function buildFallbackWaitHtml(pct: number, msg: string): string {
  const html = `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;height:100vh;display:grid;place-items:center;background:#0e1310;color:#f3f5f1;font-family:system-ui,sans-serif"><div style="width:min(420px,88vw);display:flex;flex-direction:column;gap:12px;text-align:center"><strong style="font-size:20px">سدن | نظام إدارة مخزون الألواح</strong><div style="font-size:13px;color:#b8c1b9">${msg}</div><div style="height:8px;border-radius:99px;background:#1f2722;overflow:hidden"><div style="width:${pct}%;height:100%;background:#9dc209"></div></div></div></body></html>`;
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}

const createWindow = async (mode: 'app' | 'installer' | 'uninstall' = 'app') => {
  const isSetup = mode !== 'app';
  const mainWindow = new BrowserWindow({
    width: isSetup ? 880 : 1420,
    height: isSetup ? 620 : 900,
    minWidth: isSetup ? 840 : 1080,
    minHeight: isSetup ? 580 : 700,
    frame: !isSetup,
    resizable: !isSetup,
    center: true,
    show: true,
    backgroundColor: isSetup ? '#101b14' : '#0e1310',
    title: isSetup ? 'معالج تثبيت سدن' : 'سدن | نظام إدارة مخزون الألواح',
    icon: findAppIcon(),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  if (isSetup) {
    const srcArg = getArgValue('--setup-src=') ?? path.dirname(app.getPath('exe'));
    const tempArg = getArgValue('--temp-dir=');
    registerInstallerIpc(mainWindow, srcArg, tempArg);
  }

  let retryCount = 0;
  mainWindow.webContents.on('did-fail-load', (_e, errorCode, errorDesc, _url, isMainFrame) => {
    if (!isMainFrame && errorCode !== -3) {
      recordAppError({
        severity: 'warning',
        source: 'renderer',
        code: `NET_${errorCode}`,
        message: `تعذر تحميل مورد بالواجهة (${errorDesc}) — جاري إعادة المحاولة`,
      });
    }
    if (MAIN_WINDOW_VITE_DEV_SERVER_URL && retryCount < 8 && !mainWindow.isDestroyed() && errorCode !== -3) {
      retryCount += 1;
      setTimeout(() => {
        if (!mainWindow.isDestroyed()) {
          void mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
        }
      }, 450);
    }
  });

  mainWindow.webContents.on('render-process-gone', (_e, details) => {
    recordAppError({
      severity: 'crash',
      source: 'renderer',
      code: details.reason,
      message: `انهيار عملية الواجهة: ${details.reason}`,
      context: details,
    });
    if (!mainWindow.isDestroyed()) mainWindow.reload();
  });

  const querySuffix = mode === 'app' ? '' : `?mode=${mode}`;
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    const targetUrl = `${MAIN_WINDOW_VITE_DEV_SERVER_URL.replace(/\/$/, '')}/${querySuffix}`;
    const entryCheckUrl = `${MAIN_WINDOW_VITE_DEV_SERVER_URL.replace(/\/$/, '')}/src/renderer/main.tsx`;
    const readyFirst = (await isDevServerReady(MAIN_WINDOW_VITE_DEV_SERVER_URL)) && (await isDevServerReady(entryCheckUrl));
    if (!readyFirst && !mainWindow.isDestroyed()) {
      await mainWindow.loadURL(buildFallbackWaitHtml(45, 'جاري تشغيل خادم الواجهة المحلية والتحقق من الوحدات...'));
      for (let i = 0; i < 30; i++) {
        if ((await isDevServerReady(MAIN_WINDOW_VITE_DEV_SERVER_URL)) && (await isDevServerReady(entryCheckUrl))) break;
        await new Promise((r) => setTimeout(r, 350));
      }
    }
    if (!mainWindow.isDestroyed()) {
      await mainWindow.loadURL(targetUrl);
    }
  } else {
    await mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
      mode === 'app' ? undefined : { query: { mode } },
    );
  }
};

app.whenReady().then(async () => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.sdn.storage');
  }
  protocol.handle(SWATCH_PROTOCOL, (request) => {
    const file = readSwatchFile(request.url);
    if (!file) {
      return new Response('Not found', { status: 404 });
    }
    return new Response(new Uint8Array(file.buffer), {
      status: 200,
      headers: {
        'Content-Type': file.mimeType,
        'Cache-Control': 'public, max-age=31536000',
      },
    });
  });
  if (IS_UPDATE_MODE) {
    const targetDir = getArgValue('--target-dir=') || path.join(process.env.LOCALAPPDATA || app.getPath('appData'), 'Programs', 'Sdn');
    const setupSrcDir = getArgValue('--setup-src=') || path.dirname(app.getPath('exe'));
    const tempDir = getArgValue('--temp-dir=');
    try {
      await applySilentAppUpdate(targetDir, setupSrcDir, tempDir);
    } finally {
      app.quit();
    }
    return;
  }
  const setupMode = IS_UNINSTALL_MODE ? 'uninstall' : IS_INSTALLER_MODE ? 'installer' : 'app';
  if (setupMode !== 'app') {
    await createWindow(setupMode);
    return;
  }
  const t0 = Date.now();
  try {
    markBootStep('db', 'running', 15, 'جاري تهيئة قاعدة البيانات المحلية...');
    initLiveDatabase(getDbFilePath());
    markBootStep('db', 'done', 30, 'تمت تهيئة قاعدة البيانات', { ms: Date.now() - t0 });

    const t1 = Date.now();
    markBootStep('seed', 'running', 40, 'جاري التحقق من الحسابات والبيانات...');
    await seedInitialData(app.isPackaged ? null : findBundledExcel());
    markBootStep('seed', 'done', 55, 'تم التحقق من البيانات الأساسية', { ms: Date.now() - t1 });

    const t2 = Date.now();
    markBootStep('ipc', 'running', 60, 'جاري تفعيل قنوات النظام...');
    registerIpcHandlers();
    markBootStep('ipc', 'done', 65, 'تم تجهيز قنوات النظام — جاري عرض الواجهة', { ms: Date.now() - t2 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    markBootStep('db', 'error', 20, 'تعذر تهيئة قاعدة البيانات', { error: msg });
  }

  markBootStep('ui', 'running', 70, 'جاري تحميل واجهة سدن...');
  await createWindow();
  const activeWin = BrowserWindow.getAllWindows()[0];
  if (activeWin) startBackgroundUpdateCheck(activeWin);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createWindow();
    }
  });
});

app.on('before-quit', () => {
  if (!IS_INSTALLER_MODE && !IS_UNINSTALL_MODE && !IS_UPDATE_MODE) {
    try {
      const base = app.isPackaged ? path.dirname(app.getPath('exe')) : process.cwd();
      const bkpDir = resolveConfiguredBackupsDir(resolveDefaultBackupsDir(base, app.getPath('userData')));
      const prefs = getAppPreferences(bkpDir);
      if (prefs.autoBackupOnExit) {
        const stamp = new Date().toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-');
        createFilteredBackup({ folderName: `auto_exit_${stamp}`, useDefaultPath: true, notes: 'نسخة أمان تلقائية عند الإغلاق', filter: {} }, bkpDir, { id: null, fullName: 'النظام' });
      }
    } catch { /* ignore exit backup errors */ }
  }
  closeAllDatabases();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
