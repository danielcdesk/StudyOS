'use strict';
// StudyOS desktop shell: serves the bundled UI offline and persists data locally.

const { app, BrowserWindow, ipcMain, net, protocol, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createStore } = require('./storage.cjs');

const SCHEME = 'app';
const HOST = 'studyos';
const APP_ORIGIN = `${SCHEME}://${HOST}`;
const START_URL = `${APP_ORIGIN}/index.html`;
// Packaged builds ship the UI in ./web (copied by scripts/copy-web.cjs); dev runs use ../public directly.
const WEB_ROOT = app.isPackaged
  ? path.join(__dirname, 'web')
  : path.join(__dirname, '..', 'public');

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'"
].join('; ');

// Campos de data e textos nativos do Chromium em português, qualquer que seja o idioma do Windows.
app.commandLine.appendSwitch('lang', 'pt-BR');

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } }
]);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let mainWindow = null;
  let store = null;

  const isExternalHttp = url => /^https?:\/\//i.test(url);
  const isAppUrl = url => {
    try { return new URL(url).origin === APP_ORIGIN; } catch { return false; }
  };

  async function serveFile(request) {
    const { pathname } = new URL(request.url);
    const relative = decodeURIComponent(pathname).replace(/^\/+/, '') || 'index.html';
    const target = path.resolve(WEB_ROOT, relative);
    if (target !== WEB_ROOT && !target.startsWith(WEB_ROOT + path.sep)) {
      return new Response('Forbidden', { status: 403 });
    }
    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
      return new Response('Not found', { status: 404 });
    }
    const response = await net.fetch(pathToFileURL(target).toString());
    const headers = new Headers(response.headers);
    headers.set('Cache-Control', 'no-cache');
    headers.set('X-Content-Type-Options', 'nosniff');
    if (target.endsWith('.html')) headers.set('Content-Security-Policy', CSP);
    return new Response(response.body, { status: response.status, headers });
  }

  function createWindow() {
    mainWindow = new BrowserWindow({
      width: 1440,
      height: 960,
      minWidth: 900,
      minHeight: 640,
      title: 'StudyOS',
      show: false,
      autoHideMenuBar: true,
      backgroundColor: '#f4f6f8',
      webPreferences: {
        preload: path.join(__dirname, 'preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        spellcheck: true
      }
    });

    mainWindow.once('ready-to-show', () => mainWindow.show());

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (isExternalHttp(url)) shell.openExternal(url);
      return { action: 'deny' };
    });

    mainWindow.webContents.on('will-navigate', (event, url) => {
      if (isAppUrl(url)) return;
      event.preventDefault();
      if (isExternalHttp(url)) shell.openExternal(url);
    });

    mainWindow.on('closed', () => { mainWindow = null; });
    mainWindow.loadURL(START_URL);
  }

  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    store = createStore(app.getPath('userData'));

    protocol.handle(SCHEME, serveFile);

    session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
      callback(permission === 'notifications' || permission === 'clipboard-sanitized-write');
    });

    ipcMain.handle('studyos:load', () => store.load());
    ipcMain.handle('studyos:save', (_event, serialized) => store.save(serialized));
    ipcMain.handle('studyos:open-data-folder', () => shell.openPath(app.getPath('userData')));
    ipcMain.handle('studyos:info', () => ({
      version: app.getVersion(),
      dataFile: store.file,
      backupDir: store.backupDir
    }));

    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
