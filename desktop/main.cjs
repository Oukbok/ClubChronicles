// =============================================================================
// Club Chronicles · Desktop-Hülle (Windows/Linux, Ziel Steam inkl. Steam Deck)
// -----------------------------------------------------------------------------
// Lädt das gebaute Spiel aus ../dist über ein eigenes Protokoll (app://fm1975/),
// damit Einstellungen (localStorage) und Datensätze/Wappen (IndexedDB) einen festen
// Ursprung haben. Spielstände liegen als Dateien in <userData>/saves (saves.cjs),
// die Oberfläche erreicht sie über preload.cjs. Kein Server, kein Netzwerk nötig.
// =============================================================================
const { app, BrowserWindow, protocol, net, Menu, shell, ipcMain, dialog, screen, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { createSaveFiles } = require('./saves.cjs');
const { prepareUserDir } = require('./userdir.cjs');
const { createSteam } = require('./steam.cjs');

const ORIGIN = 'app://fm1975/';
const TITLE = `Club Chronicles · v${app.getVersion()}`;
const DIST = app.isPackaged ? path.join(process.resourcesPath, 'dist') : path.join(__dirname, '..', 'dist');

// Benutzerordner „Club Chronicles“ (vorher „Pitchside Legacy“, „Pitchside“, „Legacy FC“, „1975 A Football Manager“): beim ersten Start wird der alte Ordner
// mit Spielständen, localStorage und IndexedDB kopiert, der alte bleibt als Sicherung liegen (userdir.cjs).
// Tests (tests/desktop-test.mjs) nutzen einen eigenen Benutzerordner und keine Rückfrage beim Beenden.
if (process.env.CLUB_CHRONICLES_USER_DATA) app.setPath('userData', path.resolve(process.env.CLUB_CHRONICLES_USER_DATA));
else app.setPath('userData', prepareUserDir(app.getPath('appData'), (m) => console.log(m)).dir);
const TEST = process.env.CLUB_CHRONICLES_TEST === '1';

// Steam (Erfolge, Workshop): ohne App-ID/Steam-Client bleibt es aus (steam.cjs, docs/steam.md).
// Vor app.whenReady starten – das Overlay braucht Schalter, die vor dem Fensteraufbau gesetzt sein müssen.
const steam = createSteam({ baseDir: __dirname, exeDir: path.dirname(process.execPath), packaged: app.isPackaged, log: (m) => console.log(m) });
if (steam.restart) app.exit(0);

protocol.registerSchemesAsPrivileged([
  // corsEnabled: ES-Module (app.js + nachgeladene Stücke in chunks/, Code-Splitting) laden im CORS-Modus.
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } },
]);

let mainWin = null;
let inGame = false;

// Inhaltsrichtlinie für alle Seiten unter app:// – nur eigene Dateien; Bilder/Töne auch als data:/blob:
// (eigene Wappen, Porträts aus IndexedDB). 'unsafe-inline' nur für Stile (React-style-Attribute).
const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", "font-src 'self' data:", "media-src 'self' data: blob:",
  "connect-src 'self' data: blob:", "worker-src 'self' blob:", "object-src 'none'",
  "base-uri 'self'", "form-action 'none'", "frame-ancestors 'self'", "frame-src 'self'",
].join('; ');

const toggleFullscreen = (win) => win.setFullScreen(!win.isFullScreen());

/** F11 und Alt+Enter schalten Vollbild/Fenster um (das Menüband gibt es im Release nicht). */
function bindKeys(win) {
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown' || input.isAutoRepeat) return;
    if (input.key === 'F11' || (input.key === 'Enter' && input.alt && !input.control && !input.meta)) {
      e.preventDefault();
      toggleFullscreen(win);
    }
  });
  // Fenstertitel mit Versionsnummer behalten (die Seite setzt sonst ihren eigenen <title>).
  win.on('page-title-updated', (e) => e.preventDefault());
}

function createWindow() {
  // Standard 1920×1080 (Maß, für das die Oberfläche gebaut ist). Passt das nicht in den Arbeitsbereich
  // (Steam Deck 1280×800, Laptop, 1080p-Bildschirm mit Taskleiste), startet das Fenster maximiert.
  const area = screen.getPrimaryDisplay().workAreaSize;
  const small = area.width < 1920 || area.height < 1080;
  const win = new BrowserWindow({
    width: Math.min(1920, area.width), height: Math.min(1080, area.height),
    minWidth: Math.min(1280, area.width), minHeight: Math.min(720, area.height),
    useContentSize: true, show: false,
    backgroundColor: '#0b111a', title: TITLE,
    icon: path.join(DIST, 'assets', 'start', 'favicon-256.png'), // Fenster-/Taskleistensymbol (Linux); Windows nimmt build/icon.ico
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, preload: path.join(__dirname, 'preload.cjs') },
  });
  mainWin = win;
  bindKeys(win);
  win.once('ready-to-show', () => { if (small) win.maximize(); win.show(); });
  win.loadURL(`${ORIGIN}index.html`);
  // Editor (app://) in eigenem Fenster, alles andere im Standardbrowser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(ORIGIN)) return { action: 'allow', overrideBrowserWindowOptions: { width: 1500, height: 900, autoHideMenuBar: true, backgroundColor: '#0b111a', webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false } } };
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(ORIGIN)) e.preventDefault(); });
  // Rückfrage nur, wenn gerade ein Spiel läuft.
  win.on('close', (e) => {
    if (TEST || !inGame) return;
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question', buttons: ['Beenden', 'Abbrechen'], defaultId: 1, cancelId: 1, noLink: true,
      title: 'Spiel beenden', message: 'Spiel wirklich beenden?', detail: 'Nicht gespeicherter Fortschritt geht verloren.',
    });
    if (choice !== 0) e.preventDefault();
  });
  win.on('closed', () => { if (mainWin === win) mainWin = null; });
}

/** IPC nur vom Spiel selbst (app://fm1975/) annehmen. */
function handle(channel, fn) {
  ipcMain.handle(channel, (e, ...args) => {
    const url = e.senderFrame?.url ?? '';
    if (!url.startsWith(ORIGIN)) throw new Error('Nicht erlaubt');
    return fn(e, ...args);
  });
}

function registerIpc() {
  const saves = createSaveFiles(path.join(app.getPath('userData'), 'saves'));
  handle('fm:info', () => ({ version: app.getVersion(), platform: process.platform, savesDir: saves.dir, electron: process.versions.electron }));
  handle('fm:saves:list', () => saves.list());
  handle('fm:saves:read', (_e, slot) => saves.read(slot));
  handle('fm:saves:write', (_e, slot, meta, json) => saves.write(slot, meta, json));
  handle('fm:saves:remove', (_e, slot) => saves.remove(slot));
  handle('fm:saves:openFolder', () => shell.openPath(saves.dir));
  handle('fm:fullscreen', (e, on) => { BrowserWindow.fromWebContents(e.sender)?.setFullScreen(!!on); });
  handle('fm:inGame', (_e, on) => { inGame = !!on; });
  handle('fm:quit', () => { mainWin?.close(); });
  // Steam: Status, Erfolge, Workshop (alles tut nichts, wenn Steam aus ist).
  const workDir = path.join(app.getPath('userData'), 'workshop-upload');
  handle('fm:steam:status', () => steam.status());
  handle('fm:steam:unlock', (_e, ids) => (Array.isArray(ids) ? ids : [ids]).filter((id) => steam.unlock(id)));
  handle('fm:steam:publish', async (_e, p) => { fs.mkdirSync(workDir, { recursive: true }); return steam.publish(workDir, p); });
  handle('fm:steam:subscribed', () => steam.subscribed());
  handle('fm:steam:openItem', (_e, id) => { if (steam.status().available) shell.openExternal(steam.itemUrl(id)); });
}

function registerProtocol() {
  protocol.handle('app', async (req) => {
    const { pathname } = new URL(req.url);
    let rel = decodeURIComponent(pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.normalize(path.join(DIST, rel));
    if (file !== DIST && !file.startsWith(DIST + path.sep)) return new Response('Nicht erlaubt', { status: 403 });
    let res;
    try { res = await net.fetch(pathToFileURL(file).toString()); } catch { return new Response('Nicht gefunden', { status: 404 }); }
    if (res.ok && /\.html?$/.test(file)) {
      const headers = new Headers(res.headers);
      headers.set('Content-Type', 'text/html; charset=utf-8');
      headers.set('Content-Security-Policy', CSP);
      return new Response(res.body, { status: 200, headers });
    }
    // Module-Skripte verlangen einen JavaScript-MIME-Typ – nicht auf die Erkennung verlassen.
    if (res.ok && /\.m?js$/.test(file)) {
      return new Response(res.body, { status: 200, headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
    }
    // Bilder/Töne/Stücke mit Hash ändern sich nur mit einem Update: im Speicher-Cache der Sitzung ohne
    // Rückfrage wiederverwenden (keine erneute Dateianfrage beim Seitenwechsel). Kein HTTP-Festplatten-Cache
    // für app:// – nach einem Steam-Update gibt es also keine veralteten Bilder.
    if (res.ok && /^\/(assets|chunks|fonts)\//.test(rel)) {
      const headers = new Headers(res.headers);
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      return new Response(res.body, { status: 200, headers });
    }
    return res;
  });
}

/** Release: kein Menüband. Entwicklung (`npm start`): kleines Menü mit Werkzeugen. */
function buildMenu() {
  if (app.isPackaged) { Menu.setApplicationMenu(null); return; }
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Spiel', submenu: [
      { label: 'Spielstand-Ordner öffnen', click: () => shell.openPath(path.join(app.getPath('userData'), 'saves')) },
      { label: 'Vollbild (F11)', click: () => mainWin && toggleFullscreen(mainWin) },
      { type: 'separator' },
      { role: 'reload', label: 'Neu laden' },
      { role: 'toggleDevTools', label: 'Entwicklerwerkzeuge' },
      { role: 'quit', label: 'Beenden' },
    ] },
  ]));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (mainWin) { if (mainWin.isMinimized()) mainWin.restore(); mainWin.focus(); } });
  app.whenReady().then(() => {
    // Das Spiel braucht kein Netz (Schriften liegen im Spiel, fonts/) – nichts geht nach draußen.
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (_d, cb) => cb({ cancel: true }));
    registerProtocol();
    registerIpc();
    buildMenu();
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
