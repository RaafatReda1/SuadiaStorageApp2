import { contextBridge, ipcRenderer } from 'electron';
import type { SdnApi } from './shared/types/api';

const api: SdnApi = {
  auth: {
    login: (payload) => ipcRenderer.invoke('sdn:auth:login', payload),
    logout: () => ipcRenderer.invoke('sdn:auth:logout'),
    getCurrentUser: () => ipcRenderer.invoke('sdn:auth:getCurrentUser'),
    listStaff: () => ipcRenderer.invoke('sdn:auth:listStaff'),
    createStaff: (payload) => ipcRenderer.invoke('sdn:auth:createStaff', payload),
    updateStaff: (payload) => ipcRenderer.invoke('sdn:auth:updateStaff', payload),
    pickAvatarImage: () => ipcRenderer.invoke('sdn:auth:pickAvatarImage'),
    updateMyAvatar: (avatarData) =>
      ipcRenderer.invoke('sdn:auth:updateMyAvatar', avatarData),
  },
  dashboard: {
    getSummary: () => ipcRenderer.invoke('sdn:dashboard:getSummary'),
  },
  inventory: {
    listBoards: () => ipcRenderer.invoke('sdn:inventory:listBoards'),
    query: (filter) => ipcRenderer.invoke('sdn:inventory:query', filter),
    getBoardHistory: (boardId) =>
      ipcRenderer.invoke('sdn:inventory:getBoardHistory', boardId),
    createBoard: (payload) => ipcRenderer.invoke('sdn:inventory:createBoard', payload),
    updateBoard: (id, payload) =>
      ipcRenderer.invoke('sdn:inventory:updateBoard', id, payload),
    listCategories: () => ipcRenderer.invoke('sdn:inventory:listCategories'),
    createCategory: (name, materialType) =>
      ipcRenderer.invoke('sdn:inventory:createCategory', name, materialType),
    listColors: () => ipcRenderer.invoke('sdn:inventory:listColors'),
    createColor: (payload) => ipcRenderer.invoke('sdn:inventory:createColor', payload),
    listCustomPatterns: () => ipcRenderer.invoke('sdn:inventory:listCustomPatterns'),
    saveCustomPattern: (pattern) =>
      ipcRenderer.invoke('sdn:inventory:saveCustomPattern', pattern),
    pickSwatchImage: () => ipcRenderer.invoke('sdn:inventory:pickSwatchImage'),
    saveProcessedSwatch: (dataUrl) =>
      ipcRenderer.invoke('sdn:inventory:saveProcessedSwatch', dataUrl),
    listSuppliers: () => ipcRenderer.invoke('sdn:inventory:listSuppliers'),
    createSupplier: (data) => ipcRenderer.invoke('sdn:inventory:createSupplier', data),
    listClients: () => ipcRenderer.invoke('sdn:inventory:listClients'),
    createClient: (data) => ipcRenderer.invoke('sdn:inventory:createClient', data),
    markPieceScrap: (pieceId) =>
      ipcRenderer.invoke('sdn:inventory:markPieceScrap', pieceId),
  },
  movements: {
    listStockIn: () => ipcRenderer.invoke('sdn:movements:listStockIn'),
    recordStockIn: (payload) =>
      ipcRenderer.invoke('sdn:movements:recordStockIn', payload),
    updateStockIn: (payload) =>
      ipcRenderer.invoke('sdn:movements:updateStockIn', payload),
    updateStockInGroup: (payload) =>
      ipcRenderer.invoke('sdn:movements:updateStockInGroup', payload),
    deleteStockIn: (id) =>
      ipcRenderer.invoke('sdn:movements:deleteStockIn', id),
    deleteStockInGroup: (ids) =>
      ipcRenderer.invoke('sdn:movements:deleteStockInGroup', ids),
    listStockOut: () => ipcRenderer.invoke('sdn:movements:listStockOut'),
    recordStockOut: (payload) =>
      ipcRenderer.invoke('sdn:movements:recordStockOut', payload),
    updateStockOut: (payload) =>
      ipcRenderer.invoke('sdn:movements:updateStockOut', payload),
    deleteStockOut: (id) =>
      ipcRenderer.invoke('sdn:movements:deleteStockOut', id),
  },
  reports: {
    preview: (filter) => ipcRenderer.invoke('sdn:reports:preview', filter),
    exportExcel: (filter) => ipcRenderer.invoke('sdn:reports:exportExcel', filter),
    exportPdf: (filter) => ipcRenderer.invoke('sdn:reports:exportPdf', filter),
  },
  partners: {
    getClientAnalytics: (filter) =>
      ipcRenderer.invoke('sdn:partners:getClientAnalytics', filter),
    getSupplierAnalytics: (filter) =>
      ipcRenderer.invoke('sdn:partners:getSupplierAnalytics', filter),
  },
  backups: {
    getDefaultPath: () => ipcRenderer.invoke('sdn:backups:getDefaultPath'),
    listDefault: () => ipcRenderer.invoke('sdn:backups:listDefault'),
    pickFolder: () => ipcRenderer.invoke('sdn:backups:pickFolder'),
    create: (payload) => ipcRenderer.invoke('sdn:backups:create', payload),
    openPreview: (folderPath) =>
      ipcRenderer.invoke('sdn:backups:openPreview', folderPath),
    closePreview: () => ipcRenderer.invoke('sdn:backups:closePreview'),
    getState: () => ipcRenderer.invoke('sdn:backups:getState'),
    deleteBackup: (folderPath) => ipcRenderer.invoke('sdn:backups:delete', folderPath),
    pickBusinessDbSource: (kind) =>
      ipcRenderer.invoke('sdn:backups:pickBusinessDbSource', kind),
    executeBusinessDbImport: (payload) =>
      ipcRenderer.invoke('sdn:backups:executeBusinessDbImport', payload),
    pickSmartExcelFile: () =>
      ipcRenderer.invoke('sdn:backups:pickSmartExcelFile'),
    executeSmartExcelImport: (payload) =>
      ipcRenderer.invoke('sdn:backups:executeSmartExcelImport', payload),
  },
  dev: {
    getStats: () => ipcRenderer.invoke('sdn:dev:getStats'),
    listAuditLogs: () => ipcRenderer.invoke('sdn:dev:listAuditLogs'),
    listErrors: () => ipcRenderer.invoke('sdn:dev:listErrors'),
    reportClientError: (payload) =>
      ipcRenderer.invoke('sdn:dev:reportClientError', payload),
    resolveError: (id) => ipcRenderer.invoke('sdn:dev:resolveError', id),
    clearResolvedErrors: () => ipcRenderer.invoke('sdn:dev:clearResolvedErrors'),
    runMaintenance: (action) => ipcRenderer.invoke('sdn:dev:runMaintenance', action),
    exportDiagnostics: () => ipcRenderer.invoke('sdn:dev:exportDiagnostics'),
    simulateTestError: (severity) =>
      ipcRenderer.invoke('sdn:dev:simulateTestError', severity),
    clearBusinessData: () => ipcRenderer.invoke('sdn:dev:clearBusinessData'),
    importExcelFile: (options) =>
      ipcRenderer.invoke('sdn:dev:importExcelFile', options),
  },
  settings: {
    getTheme: () => ipcRenderer.invoke('sdn:settings:getTheme'),
    setTheme: (theme) => ipcRenderer.invoke('sdn:settings:setTheme', theme),
    getOnboardingSeen: () => ipcRenderer.invoke('sdn:settings:getOnboardingSeen'),
    setOnboardingSeen: (seen) =>
      ipcRenderer.invoke('sdn:settings:setOnboardingSeen', seen),
  },
  system: {
    openPath: (filePath) => ipcRenderer.invoke('sdn:system:openPath', filePath),
    openExternal: (url) => ipcRenderer.invoke('sdn:system:openExternal', url),
    showInFolder: (filePath) =>
      ipcRenderer.invoke('sdn:system:showInFolder', filePath),
    quickRepair: () => ipcRenderer.invoke('sdn:system:quickRepair'),
    getSupportLogsSummary: () =>
      ipcRenderer.invoke('sdn:system:getSupportLogsSummary'),
    exportSupportDiagnostics: () =>
      ipcRenderer.invoke('sdn:system:exportSupportDiagnostics'),
    getBootStatus: () => ipcRenderer.invoke('sdn:system:getBootStatus'),
  },
  preferences: {
    get: () => ipcRenderer.invoke('sdn:preferences:get'),
    save: (patch) => ipcRenderer.invoke('sdn:preferences:save', patch),
    pickBackupDir: () => ipcRenderer.invoke('sdn:preferences:pickBackupDir'),
    getPendingImport: () => ipcRenderer.invoke('sdn:preferences:getPendingImport'),
    inspectPendingImport: () => ipcRenderer.invoke('sdn:preferences:inspectPendingImport'),
    dismissPendingImport: () => ipcRenderer.invoke('sdn:preferences:dismissPendingImport'),
  },
  installer: {
    getDefaults: () => ipcRenderer.invoke('sdn:installer:getDefaults'),
    pickFolder: (defaultPath) => ipcRenderer.invoke('sdn:installer:pickFolder', defaultPath),
    pickImportSource: (pickMode) => ipcRenderer.invoke('sdn:installer:pickImportSource', pickMode),
    validateImport: (targetPath) => ipcRenderer.invoke('sdn:installer:validateImport', targetPath),
    install: (payload) => ipcRenderer.invoke('sdn:installer:install', payload),
    uninstall: (opts) => ipcRenderer.invoke('sdn:installer:uninstall', opts),
    finish: (installDir, launchApp) => ipcRenderer.invoke('sdn:installer:finish', installDir, launchApp),
    windowControl: (action) => ipcRenderer.invoke('sdn:installer:windowControl', action),
    onProgress: (cb) => {
      const fn = (_e: Electron.IpcRendererEvent, ev: { pct: number; stepAr: string }) => cb(ev);
      ipcRenderer.on('sdn:installer:progress', fn);
      return () => ipcRenderer.removeListener('sdn:installer:progress', fn);
    },
  },
  updater: {
    checkNow: () => ipcRenderer.invoke('sdn:updater:checkNow'),
    startInstall: () => ipcRenderer.invoke('sdn:updater:startInstall'),
    onEvent: (cb) => {
      const fn = (_e: Electron.IpcRendererEvent, ev: Parameters<typeof cb>[0]) => cb(ev);
      ipcRenderer.on('sdn:updater:event', fn);
      return () => ipcRenderer.removeListener('sdn:updater:event', fn);
    },
  },
};

contextBridge.exposeInMainWorld('sdnApi', api);
