// The Steam test build: the same web game in Electron, with Steam achievements and the Steam overlay (docs/steam-test.md).
// The Tauri app in src-tauri/ is still the released one. This build has its own name, saves and no self-updater, so
// the two can sit side by side on one machine.
const { app, BrowserWindow, Menu, ipcMain, net, protocol, session, dialog } = require('electron');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { connect } = require('./steam.cjs');
const { saveImage } = require('./save-image.cjs');

/** Valve's public test app, Spacewar. Replace it with the game's own id once there is one. */
const APP_ID = 480;
const HOST = 'app://game';
const GAME = app.isPackaged ? path.join(process.resourcesPath, 'game') : path.join(__dirname, '..', 'dist');
const flag = (name) => app.commandLine.hasSwitch(name);

app.setName('Debt to the Moon (Steam test)');
app.setPath('userData', process.env.DTTM_USER_DATA || path.join(app.getPath('appData'), 'debt-to-the-moon-steam-test'));
const file = (name) => path.join(app.getPath('userData'), name);

/** What happened with Steam, for reporting a problem: steam-test.log in the app's data folder. */
function log(line) {
  console.log(line);
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    fs.appendFileSync(file('steam-test.log'), `${new Date().toISOString()} ${line}\n`);
  } catch { /* the log is only a help */ }
}

if (!app.requestSingleInstanceLock()) app.exit(0);

// A fixed origin, so saves (localStorage) don't depend on where the app is installed. Must be set before `ready`.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

log(`start: Electron ${process.versions.electron}, ${process.platform} ${process.arch}`);
const steam = connect({ appId: APP_ID, load: () => require('steamworks.js'), log, reset: flag('reset-achievement') });
// The overlay's settings are command-line switches, so they too must be in place before `ready`.
if (steam.status().connected && !flag('no-overlay')) steam.enableOverlay();

/** The page's rules (the same as the Tauri app's), allowing index.html's own inline script by its hash. */
function csp() {
  const html = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8');
  const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  return "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; "
    + `connect-src 'self' https://nkcsamdyftkpkyatovbr.supabase.co; script-src 'self' ${hashes.join(' ')}`;
}

function serveGame() {
  const policy = csp();
  protocol.handle('app', async (req) => {
    const url = new URL(req.url);
    const target = path.normalize(path.join(GAME, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)));
    if (url.host !== 'game' || !target.startsWith(GAME + path.sep) || !fs.existsSync(target)) return new Response('Not found', { status: 404 });
    const res = await net.fetch(pathToFileURL(target).toString());
    const headers = new Headers(res.headers);
    headers.set('Content-Security-Policy', policy);
    return new Response(res.body, { status: res.status, headers });
  });
}

let win = null;

function openWindow() {
  win = new BrowserWindow({
    title: 'Debt to the Moon', width: 1280, height: 800, minWidth: 1024, minHeight: 640, center: true,
    fullscreen: !flag('windowed'), backgroundColor: '#0e0c1d',
    icon: process.platform === 'linux' ? path.join(__dirname, app.isPackaged ? 'icon.png' : '../src-tauri/icons/icon.png') : undefined,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  // The window only ever shows the game.
  win.webContents.on('will-navigate', (e) => { if (!e.url.startsWith(`${HOST}/`)) e.preventDefault(); });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('render-process-gone', (_e, d) => log(`the page stopped: ${d.reason} (${d.exitCode})`));
  win.on('closed', () => { win = null; });
  void win.loadURL(`${HOST}/index.html${process.env.DTTM_E2E ? '?e2e' : ''}`);
}

/** Answer the page (preload.cjs), and nothing but the page. */
function answer(name, fn) {
  ipcMain.handle(`dttm:${name}`, (e, ...args) => {
    if (!e.senderFrame?.url.startsWith(`${HOST}/`)) throw new Error('not the game');
    return fn(...args);
  });
}
answer('is-fullscreen', () => win?.isFullScreen() ?? false);
answer('set-fullscreen', (on) => win?.setFullScreen(on === true));
answer('quit', () => app.quit());
answer('save-image', (bytes, name) => saveImage({ bytes, name, downloads: app.getPath('downloads'), ask: (o) => dialog.showSaveDialog(win, o) }));
// When the app last quit cleanly, so the game doesn't report a normal quit as a crash (src/ui/diag.ts).
answer('last-clean-exit', () => { try { return Number(fs.readFileSync(file('last-clean-exit'), 'utf8')) || null; } catch { return null; } });
answer('steam-status', () => steam.status());
answer('unlock', (ids) => { if (Array.isArray(ids)) steam.unlock(ids.filter((i) => typeof i === 'string')); });

app.on('second-instance', () => { if (win?.isMinimized()) win.restore(); win?.focus(); });
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => { try { fs.writeFileSync(file('last-clean-exit'), String(Date.now())); } catch { /* a false crash report at worst */ } });
app.on('child-process-gone', (_e, d) => log(`a helper stopped: ${d.type} ${d.reason} (${d.exitCode})`));

void app.whenReady().then(() => {
  // No browser menu or its shortcuts (reload, zoom, F11, which the game handles). A Mac needs one for Cmd-Q and copy/paste.
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }]) : null);
  session.defaultSession.setPermissionRequestHandler((_wc, permission, done) => done(permission === 'clipboard-sanitized-write' || permission === 'fullscreen'));
  serveGame();
  openWindow();
});
