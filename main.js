// Call Desk for Windows — runs the same app page (app/index.html) in its own window.
const { app, BrowserWindow, protocol, net, shell, session, Menu, ipcMain } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const SCHEME = 'app';
const HOST = 'calldesk';
const ORIGIN = `${SCHEME}://${HOST}`;
const APP_DIR = path.join(__dirname, 'app');

// A fixed, secure address for the app, so sign-in and saved data persist between launches.
protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

if (!app.requestSingleInstanceLock()) app.quit();
app.setAppUserModelId('com.calldesk.desktop');

let win = null;
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
function loadState() {
  try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch { return { width: 520, height: 900 }; }
}
function saveState() {
  if (!win || win.isDestroyed() || win.isMinimized()) return;
  try { fs.writeFileSync(stateFile(), JSON.stringify({ ...win.getNormalBounds(), maximized: win.isMaximized() })); } catch {}
}

const isExternal = (url) => /^(https?|tel|mailto):/i.test(url);

function createWindow() {
  const st = loadState();
  win = new BrowserWindow({
    x: st.x, y: st.y, width: st.width || 520, height: st.height || 900,
    minWidth: 380, minHeight: 600,
    title: 'Call Desk',
    backgroundColor: '#f5f6f8',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: !app.isPackaged,
    },
  });
  if (st.maximized) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('resize', saveState);
  win.on('move', saveState);
  win.on('close', saveState);

  // Links (phone numbers, web pages) open outside the app; the app itself never navigates away.
  win.webContents.setWindowOpenHandler(({ url }) => { if (isExternal(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith(ORIGIN + '/')) { e.preventDefault(); if (isExternal(url)) shell.openExternal(url); }
  });

  win.loadURL(`${ORIGIN}/index.html`);
}

// window.prompt() is not built into Electron: show a small dialog in the app's style instead.
ipcMain.on('calldesk:prompt', (event, message, defaultValue) => {
  const parent = BrowserWindow.fromWebContents(event.sender);
  const dlg = new BrowserWindow({
    parent, modal: true, width: 440, height: 230, resizable: false, minimizable: false, maximizable: false,
    title: 'Call Desk', autoHideMenuBar: true, show: false, backgroundColor: '#ffffff',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  let done = false;
  const finish = (value) => { if (done) return; done = true; event.returnValue = value; if (!dlg.isDestroyed()) dlg.destroy(); };
  dlg.on('page-title-updated', (e, title) => {
    e.preventDefault();
    if (title.startsWith('RESULT:')) { try { finish(JSON.parse(title.slice(7))); } catch { finish(null); } }
  });
  dlg.on('closed', () => finish(null));
  const q = new URLSearchParams({ m: String(message ?? ''), d: String(defaultValue ?? '') });
  dlg.loadFile(path.join(__dirname, 'prompt.html'), { search: q.toString() });
  dlg.once('ready-to-show', () => dlg.show());
});

app.whenReady().then(() => {
  // Serve the bundled app files at app://calldesk/
  protocol.handle(SCHEME, (req) => {
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname);
    if (!p || p === '/') p = '/index.html';
    const file = path.normalize(path.join(APP_DIR, p));
    if (!file.startsWith(APP_DIR) || !fs.existsSync(file)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });

  // Safety net: make sure Firebase answers are readable from the app's address.
  session.defaultSession.webRequest.onHeadersReceived(
    { urls: ['https://*.firebaseio.com/*', 'https://*.firebasedatabase.app/*', 'https://identitytoolkit.googleapis.com/*', 'https://securetoken.googleapis.com/*'] },
    (details, callback) => {
      const h = details.responseHeaders || {};
      if (!Object.keys(h).some((k) => k.toLowerCase() === 'access-control-allow-origin')) {
        h['Access-Control-Allow-Origin'] = [ORIGIN];
        h['Access-Control-Allow-Headers'] = ['Content-Type'];
        h['Access-Control-Allow-Methods'] = ['GET, POST, PUT, PATCH, DELETE, OPTIONS'];
      }
      callback({ responseHeaders: h });
    }
  );

  // Exports (Excel/CSV) ask where to save, defaulting to Downloads.
  session.defaultSession.on('will-download', (e, item) => {
    item.setSaveDialogOptions({ defaultPath: path.join(app.getPath('downloads'), item.getFilename()) });
  });

  Menu.setApplicationMenu(null); // no developer menu or shortcuts in the installed app
  createWindow();
});

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
