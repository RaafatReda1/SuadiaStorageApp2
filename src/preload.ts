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
    pickSwatchImage: () => ipcRenderer.invoke('sdn:inventory:pickSwatchImage'),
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
    listStockOut: () => ipcRenderer.invoke('sdn:movements:listStockOut'),
    recordStockOut: (payload) =>
      ipcRenderer.invoke('sdn:movements:recordStockOut', payload),
  },
  reports: {
    preview: (filter) => ipcRenderer.invoke('sdn:reports:preview', filter),
    exportExcel: (filter) => ipcRenderer.invoke('sdn:reports:exportExcel', filter),
    exportPdf: (filter) => ipcRenderer.invoke('sdn:reports:exportPdf', filter),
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
  },
  dev: {
    getStats: () => ipcRenderer.invoke('sdn:dev:getStats'),
    listAuditLogs: () => ipcRenderer.invoke('sdn:dev:listAuditLogs'),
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
    showInFolder: (filePath) =>
      ipcRenderer.invoke('sdn:system:showInFolder', filePath),
  },
};

contextBridge.exposeInMainWorld('sdnApi', api);
