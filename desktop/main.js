// Book Shelf for Windows, Mac and Linux: opens the Book Shelf website in its own window,
// so it is always the latest version and your account syncs with your phone.
const { app, BrowserWindow, shell, session, Menu, net } = require('electron');
const path = require('path');
const fs = require('fs');

const SITE = 'https://book-shelf-ll90.onrender.com/';
const ORIGIN = new URL(SITE).origin;

app.setAppUserModelId('com.bookshelf.app');          // Windows notifications and taskbar grouping

// only one window: opening the app again brings the first one forward
if (!app.requestSingleInstanceLock()) { app.quit(); }

// Linux AppImage: add Book Shelf to the apps menu with its logo, so the window and dock show it too
function linuxIntegrate() {
  const appimage = process.env.APPIMAGE;
  if (process.platform !== 'linux' || !appimage) return;
  try {
    const home = app.getPath('home'), share = path.join(home, '.local', 'share');
    for (const size of ['16x16', '32x32', '48x48', '64x64', '128x128', '256x256', '512x512']) {
      const dir = path.join(share, 'icons', 'hicolor', size, 'apps');
      fs.mkdirSync(dir, { recursive: true });
      fs.copyFileSync(path.join(__dirname, 'build', 'icons', size + '.png'), path.join(dir, 'book-shelf.png'));
    }
    const apps = path.join(share, 'applications');
    fs.mkdirSync(apps, { recursive: true });
    fs.writeFileSync(path.join(apps, 'book-shelf.desktop'), [
      '[Desktop Entry]', 'Name=Book Shelf', 'Comment=Your reading tracker',
      `Exec="${appimage}" --no-sandbox %U`, 'Icon=book-shelf', 'Terminal=false', 'Type=Application',
      'Categories=Education;', 'StartupWMClass=book-shelf', ''
    ].join('\n'));
  } catch (e) { console.log('menu entry not added:', e.message); }
}

let win = null;
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
const loadState = () => { try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch (e) { return {}; } };
const saveState = () => {
  if (!win || win.isDestroyed()) return;
  try { fs.writeFileSync(stateFile(), JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized() })); } catch (e) {}
};

// the free server sleeps when nobody uses it; wait for it before showing the site
async function siteIsUp() {
  try { const r = await net.fetch(SITE + 'manifest.webmanifest?ping=' + Date.now(), { signal: AbortSignal.timeout(20000) }); return r.ok; }
  catch (e) { console.log('waiting for site:', e.message); return false; }
}
async function openSite() {
  // a page can be replaced before it finishes loading; that is fine
  const page = (name, q) => win.loadFile(path.join(__dirname, name), q ? { query: q } : undefined).catch(() => {});
  await page('loading.html');
  const started = Date.now();
  while (!(await siteIsUp())) {
    if (!win || win.isDestroyed()) return;
    if (Date.now() - started > 90000) { await page('loading.html', { offline: '1' }); return; }
    await new Promise(r => setTimeout(r, 2000));
  }
  if (win && !win.isDestroyed()) win.loadURL(SITE);
}

function createWindow() {
  const st = loadState();
  win = new BrowserWindow({
    width: st.width || 1180, height: st.height || 820, x: st.x, y: st.y,
    minWidth: 380, minHeight: 560,
    title: 'Book Shelf',
    icon: path.join(__dirname, 'build', 'icon.png'),
    backgroundColor: '#1e1715',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, spellcheck: true }
  });
  if (st.max) win.maximize();
  win.on('close', saveState);

  // links to other sites (Amazon, Google Play, Open Library…) open in your normal browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (url.startsWith('file:')) return;
    if (new URL(url).origin !== ORIGIN) { e.preventDefault(); shell.openExternal(url); }
  });
  // the "Try again" button on the offline page
  win.webContents.on('will-navigate', (e, url) => { if (url.endsWith('#retry')) { e.preventDefault(); openSite(); } });

  // lost connection while open: show the friendly page instead of a browser error
  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => {
    if (isMain && code !== -3 && url.startsWith(ORIGIN)) win.loadFile(path.join(__dirname, 'loading.html'), { query: { offline: '1' } });
  });

  openSite();
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  linuxIntegrate();
  Menu.setApplicationMenu(null);
  // camera for the barcode scanner and notifications for the reading reminder, only for Book Shelf itself
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb, details) => {
    const fromSite = (details.requestingUrl || wc.getURL()).startsWith(ORIGIN);
    cb(fromSite && ['media', 'notifications', 'clipboard-sanitized-write', 'fullscreen'].includes(perm));
  });
  session.defaultSession.setPermissionCheckHandler((wc, perm, origin) => origin === ORIGIN && ['media', 'notifications'].includes(perm));
  createWindow();
});
app.on('window-all-closed', () => app.quit());
