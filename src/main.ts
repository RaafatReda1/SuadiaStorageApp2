import fs from 'node:fs';
import path from 'node:path';
import { app, BrowserWindow } from 'electron';
import started from 'electron-squirrel-startup';
import { closeAllDatabases, initLiveDatabase } from './main/db/connection';
import { seedInitialData } from './main/db/seed';
import { registerIpcHandlers } from './main/ipc/registerIpc';

if (started) {
  app.quit();
}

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

const createWindow = () => {
  const mainWindow = new BrowserWindow({
    width: 1420,
    height: 900,
    minWidth: 1080,
    minHeight: 700,
    title: 'سدن | نظام إدارة مخزون الألواح',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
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
