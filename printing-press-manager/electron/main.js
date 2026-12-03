const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const db = require('./db');

let mainWindow = null;

function getConfigFilePath() {
  return path.join(app.getPath('userData'), 'lan-config.json');
}

function readLanConfig() {
  try {
    const file = getConfigFilePath();
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf-8'));
    }
  } catch (err) {
    console.error('Error leyendo lan-config.json:', err);
  }
  return null;
}

function saveLanConfig(cfg) {
  const file = getConfigFilePath();
  fs.writeFileSync(file, JSON.stringify(cfg, null, 2), 'utf-8');
}

function resolveDatabaseDir() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'database');
  }
  return path.join(__dirname, '..', 'database');
}

async function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 840,
    minWidth: 1080,
    minHeight: 700,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#F3F3F3',
    backgroundMaterial: process.platform === 'win32' ? 'mica' : 'none',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:maximized-changed', true);
  });
  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:maximized-changed', false);
  });

  if (process.env.NODE_ENV === 'development') {
    await mainWindow.loadURL('http://localhost:5173');
  } else {
    await mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  const savedCfg = readLanConfig();
  if (savedCfg) {
    try {
      await db.initializePool(savedCfg);
    } catch (err) {
      console.warn('No se pudo conectar automáticamente a PostgreSQL:', err.message);
    }
  }
}

function registerIpcHandlers() {
  ipcMain.handle('window:minimize', () => mainWindow?.minimize());
  ipcMain.handle('window:maximize-toggle', () => {
    if (!mainWindow) return false;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
      return false;
    }
    mainWindow.maximize();
    return true;
  });
  ipcMain.handle('window:close', () => mainWindow?.close());
  ipcMain.handle('window:is-maximized', () => mainWindow?.isMaximized() ?? false);

  ipcMain.handle('config:get-lan', () => readLanConfig());

  ipcMain.handle('db:test-connection', async (_event, cfg) => {
    return db.testConnection(cfg);
  });

  ipcMain.handle('config:save-lan-and-connect', async (_event, cfg) => {
    const test = await db.testConnection(cfg);
    if (!test.ok) return test;
    await db.initializePool(cfg);
    if (cfg.mode === 'server' && cfg.initializeSchema) {
      await db.provisionDatabaseSchema(resolveDatabaseDir());
    }
    saveLanConfig({
      mode: cfg.mode,
      host: cfg.host,
      port: Number(cfg.port),
      database: cfg.database,
      user: cfg.user,
      password: cfg.password,
      configuredAt: new Date().toISOString(),
    });
    return { ok: true };
  });

  ipcMain.handle('auth:login', (_e, creds) => db.loginUser(creds));
  ipcMain.handle('auth:logout', (_e, sessionId) => db.logoutSession(sessionId));

  ipcMain.handle('lock:acquire', (_e, payload) => db.acquireOptimisticLock(payload));
  ipcMain.handle('lock:release', (_e, payload) => db.releaseOptimisticLock(payload));

  ipcMain.handle('db:bootstrap', () => db.getBootstrapData());
  ipcMain.handle('db:save-presupuesto', (_e, payload) => db.savePresupuesto(payload));
  ipcMain.handle('db:convert-presupuesto-ot', (_e, payload) => db.convertPresupuestoToOT(payload));
  ipcMain.handle('db:move-ot-kanban', (_e, payload) => db.moveOTKanban(payload));
  ipcMain.handle('db:toggle-ot-task', (_e, payload) => db.toggleOTTask(payload));
  ipcMain.handle('db:add-ot-comment', (_e, payload) => db.addOTComment(payload));
  ipcMain.handle('db:create-pos-venta', (_e, payload) => db.createPOSVenta(payload));
  ipcMain.handle('db:cash-shift', (_e, payload) => db.openOrCloseCashShift(payload));
  ipcMain.handle('db:register-cc-payment', (_e, payload) => db.registerCuentaCorrientePayment(payload));
  ipcMain.handle('db:apply-bulk-prices', (_e, updates) => db.applyBulkCatalogPrices(updates));
  ipcMain.handle('db:create-product', (_e, payload) => db.createProduct(payload));

  ipcMain.handle('os:open-folder', async (_e, folderPath) => {
    const target = folderPath || 'C:\\';
    const err = await shell.openPath(target);
    if (err) {
      return { ok: false, error: err };
    }
    return { ok: true };
  });

  ipcMain.handle('os:print-thermal-80mm', async (_e, htmlContent) => {
    const printWin = new BrowserWindow({
      show: false,
      width: 320,
      height: 600,
      webPreferences: { sandbox: true },
    });
    await printWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`);
    return new Promise((resolve) => {
      printWin.webContents.print(
        {
          silent: false,
          printBackground: true,
          margins: { marginType: 'none' },
        },
        (success, failureReason) => {
          printWin.close();
          resolve({ ok: success, error: failureReason });
        }
      );
    });
  });

  ipcMain.handle('db:run-backup', async () => {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Guardar respaldo completo PostgreSQL',
      defaultPath: path.join(app.getPath('documents'), `printing_press_backup_${stamp}.sql`),
      filters: [{ name: 'SQL Backup', extensions: ['sql'] }],
    });
    if (canceled || !filePath) {
      return { ok: false, canceled: true };
    }
    return db.runPgDumpBackup(filePath);
  });
}

app.whenReady().then(async () => {
  registerIpcHandlers();
  await createMainWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
