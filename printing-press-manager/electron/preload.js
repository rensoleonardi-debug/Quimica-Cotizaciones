const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Controles de ventana Windows 11
  windowMinimize: () => ipcRenderer.invoke('window:minimize'),
  windowMaximizeToggle: () => ipcRenderer.invoke('window:maximize-toggle'),
  windowClose: () => ipcRenderer.invoke('window:close'),
  windowIsMaximized: () => ipcRenderer.invoke('window:is-maximized'),
  onWindowMaximizedChange: (callback) => {
    const handler = (_event, isMax) => callback(isMax);
    ipcRenderer.on('window:maximized-changed', handler);
    return () => ipcRenderer.removeListener('window:maximized-changed', handler);
  },

  // Configuración LAN y PostgreSQL
  getLanConfig: () => ipcRenderer.invoke('config:get-lan'),
  testPgConnection: (cfg) => ipcRenderer.invoke('db:test-connection', cfg),
  saveLanConfigAndConnect: (cfg) => ipcRenderer.invoke('config:save-lan-and-connect', cfg),

  // Autenticación y Auditoría
  login: (creds) => ipcRenderer.invoke('auth:login', creds),
  logout: (sessionId) => ipcRenderer.invoke('auth:logout', sessionId),

  // Bloqueo optimista multiusuario
  acquireLock: (payload) => ipcRenderer.invoke('lock:acquire', payload),
  releaseLock: (payload) => ipcRenderer.invoke('lock:release', payload),

  // Operaciones ERP PostgreSQL
  getBootstrapData: () => ipcRenderer.invoke('db:bootstrap'),
  savePresupuesto: (payload) => ipcRenderer.invoke('db:save-presupuesto', payload),
  convertPresupuestoToOT: (payload) => ipcRenderer.invoke('db:convert-presupuesto-ot', payload),
  moveOTKanban: (payload) => ipcRenderer.invoke('db:move-ot-kanban', payload),
  toggleOTTask: (payload) => ipcRenderer.invoke('db:toggle-ot-task', payload),
  addOTComment: (payload) => ipcRenderer.invoke('db:add-ot-comment', payload),
  createPOSVenta: (payload) => ipcRenderer.invoke('db:create-pos-venta', payload),
  openOrCloseCashShift: (payload) => ipcRenderer.invoke('db:cash-shift', payload),
  registerCCPayment: (payload) => ipcRenderer.invoke('db:register-cc-payment', payload),
  applyBulkPrices: (updates) => ipcRenderer.invoke('db:apply-bulk-prices', updates),
  createProduct: (payload) => ipcRenderer.invoke('db:create-product', payload),

  // Sistema Windows (Explorador, Impresión térmica 80mm, Respaldo pg_dump)
  openSharedFolder: (folderPath) => ipcRenderer.invoke('os:open-folder', folderPath),
  printThermalTicket: (htmlContent) => ipcRenderer.invoke('os:print-thermal-80mm', htmlContent),
  runPgBackup: () => ipcRenderer.invoke('db:run-backup'),
});
