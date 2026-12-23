import fs from 'node:fs';
import path from 'node:path';
import { app, BrowserWindow } from 'electron';
import started from 'electron-squirrel-startup';
import { closeAllDatabases, initLiveDatabase } from './main/db/connection';
import { seedInitialData } from './main/db/seed';
import { registerIpcHandlers } from './main/ipc/registerIpc';
import { recordAppError } from './main/services/devDiagnosticsService';

if (started) {
  app.quit();
}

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

const createWindow = () => {
  const mainWindow = new BrowserWindow({
    width: 1420,
    height: 900,
    minWidth: 1080,
    minHeight: 700,
    title: 'سدن | نظام إدارة مخزون الألواح',
    icon: findAppIcon(),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.webContents.on('render-process-gone', (_e, details) => {
    recordAppError({
      severity: 'crash',
      source: 'renderer',
      code: details.reason,
      message: `انهيار عملية الواجهة: ${details.reason}`,
      context: details,
    });
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }
};

app.whenReady().then(async () => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.sdn.storage');
  }
  initLiveDatabase(getDbFilePath());
  await seedInitialData(findBundledExcel());
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  closeAllDatabases();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
