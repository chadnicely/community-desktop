// Nicely Community — desktop shell.
// A thin Electron wrapper that loads the LIVE production web app, so web, phone,
// and desktop always stay in sync. Everyday web deploys appear here on next open
// with no reinstall. The shell itself auto-updates from GitHub Releases.

const { app, BrowserWindow, Menu, shell, dialog, ipcMain } = require('electron');
const path = require('path');
const windowStateKeeper = require('electron-window-state');
const { autoUpdater } = require('electron-updater');

// The production web app we wrap. Single source of truth for web/phone/desktop.
const APP_URL = 'https://community-web-ashen.vercel.app';
const APP_ORIGIN = new URL(APP_URL).origin;

app.setName('Nicely Community');

let mainWindow = null;

// Only allow one instance; focus the existing window if a second is launched.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function loadApp(win) {
  win.loadURL(APP_URL).catch(() => showOffline(win));
}

function showOffline(win) {
  win.loadFile(path.join(__dirname, 'offline.html')).catch(() => {});
}

function createWindow() {
  // Remember window size + position between launches.
  const state = windowStateKeeper({ defaultWidth: 1180, defaultHeight: 820 });

  mainWindow = new BrowserWindow({
    x: state.x,
    y: state.y,
    width: state.width,
    height: state.height,
    minWidth: 480,
    minHeight: 600,
    title: 'Nicely Community',
    icon: path.join(__dirname, 'build', 'icon.png'),
    backgroundColor: '#f5f5f8',
    show: false,
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      // Default persistent session keeps cookies/localStorage in userData, so
      // members stay logged in between launches — same as the web app.
      spellcheck: true,
    },
  });

  state.manage(mainWindow);

  mainWindow.once('ready-to-show', () => mainWindow.show());

  // If the page can't load (offline, DNS, server down), show our friendly screen
  // instead of a broken Chromium error page. Ignore sub-frame/aborted loads.
  mainWindow.webContents.on('did-fail-load', (_e, errorCode, _desc, _url, isMainFrame) => {
    if (isMainFrame && errorCode !== -3) showOffline(mainWindow);
  });

  // External links (someone's website, a shared link) open in the real browser.
  // In-app navigation stays only within our own site.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isInternal(url)) return { action: 'allow' };
    shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isInternal(url) && !url.startsWith('file://')) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  loadApp(mainWindow);
  mainWindow.on('closed', () => (mainWindow = null));
}

function isInternal(url) {
  try {
    return new URL(url).origin === APP_ORIGIN;
  } catch {
    return false;
  }
}

// The offline screen's Retry button asks us to reload the live app.
ipcMain.on('retry-load', () => {
  if (mainWindow) loadApp(mainWindow);
});
ipcMain.handle('app-version', () => app.getVersion());

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const about = {
    label: 'About Nicely Community',
    click: () => {
      dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'About Nicely Community',
        message: 'Nicely Community',
        detail: `Version ${app.getVersion()}\n\nA private community, right on your desktop.\n© Nicely Media LLC`,
        buttons: ['OK'],
      });
    },
  };
  const checkUpdates = {
    label: 'Check for Updates…',
    click: () => autoUpdater.checkForUpdatesAndNotify().catch(() => {}),
  };

  const template = [
    ...(isMac
      ? [{ label: app.name, submenu: [about, checkUpdates, { type: 'separator' }, { role: 'quit' }] }]
      : []),
    {
      label: 'File',
      submenu: [
        { label: 'Reload', accelerator: 'CmdOrCtrl+R', click: () => mainWindow && loadApp(mainWindow) },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [{ role: 'minimize' }, ...(isMac ? [{ role: 'zoom' }] : []), { role: 'close' }],
    },
    ...(!isMac ? [{ label: 'Help', submenu: [about, checkUpdates] }] : []),
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  createWindow();
  buildMenu();

  // Shell auto-update: check on launch, then prompt to restart once downloaded.
  autoUpdater.autoDownload = true;
  autoUpdater.on('update-downloaded', (info) => {
    dialog
      .showMessageBox(mainWindow, {
        type: 'info',
        title: 'Update ready',
        message: 'A new version of Nicely Community is ready.',
        detail: `Version ${info.version} will be applied when you restart.`,
        buttons: ['Restart now', 'Later'],
        defaultId: 0,
        cancelId: 1,
      })
      .then(({ response }) => {
        if (response === 0) autoUpdater.quitAndInstall();
      });
  });
  // Never crash the app over an update check (e.g. offline, no release yet).
  autoUpdater.checkForUpdatesAndNotify().catch(() => {});

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
