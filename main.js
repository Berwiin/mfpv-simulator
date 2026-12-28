// MFPV Simulator: okno aplikace pro Windows a macOS (Electron)
const { app, BrowserWindow, Menu, shell, protocol, net, session, ipcMain } = require("electron");
const path = require("path"), fs = require("fs");
const { TileCache } = require("./tilecache");
const updater = require("./updater");

app.commandLine.appendSwitch("ignore-gpu-blocklist");
app.commandLine.appendSwitch("enable-gpu-rasterization");
app.commandLine.appendSwitch("force_high_performance_gpu"); // notebooky se dvěma grafikami: výkonná karta
app.commandLine.appendSwitch("disable-renderer-backgrounding");

let cache = null;
const cfgFile = () => path.join(app.getPath("userData"), "cache-settings.json");
const readCfg = () => { try { return JSON.parse(fs.readFileSync(cfgFile(), "utf8")); } catch (e) { return {}; } };
const writeCfg = c => { try { fs.writeFileSync(cfgFile(), JSON.stringify(c)); } catch (e) {} };

// síť mimo mezipaměť; extra = hlavičky pro ověření přes ETag
function fetchNet(req, extra) {
  if (!extra) return net.fetch(req, { bypassCustomProtocolHandlers: true });
  const h = new Headers(req.headers);
  for (const k in extra) h.set(k, extra[k]);
  return net.fetch(req.url, { method: "GET", headers: h, bypassCustomProtocolHandlers: true });
}

function setupCache() {
  const c = readCfg();
  cache = new TileCache(path.join(app.getPath("userData"), "tilecache"), { limitMB: c.limitMB || 4096, enabled: c.enabled !== false });
  // všechny https požadavky jdou přes mezipaměť; ukládají se jen dlaždice Googlu, ostatní projde beze změny
  session.defaultSession.protocol.handle("https", req => cache.handle(req, fetchNet).catch(() => fetchNet(req)));
  ipcMain.handle("cache:info", () => cache.info());
  ipcMain.handle("cache:clear", () => cache.clear().then(() => cache.info()));
  ipcMain.handle("cache:set", (e, o) => {
    const cur = readCfg();
    if (o && typeof o.enabled === "boolean") { cache.enabled = o.enabled; cur.enabled = o.enabled; }
    if (o && Number.isFinite(o.limitMB)) { cur.limitMB = Math.max(256, Math.min(51200, o.limitMB)); cache.limit = cur.limitMB * 1048576; cache.evict(); }
    writeCfg(cur);
    return cache.info();
  });
}

// ---------- aktualizace ve hře ----------
let upd = null, updBusy = false;
const updMode = () => updater.installMode(process.platform, process.env, app.isPackaged);
const ghFetch = url => net.fetch(url, { bypassCustomProtocolHandlers: true, headers: { "User-Agent": "MFPV-Simulator/" + app.getVersion(), Accept: "application/vnd.github+json" } });
function setupUpdates() {
  ipcMain.handle("upd:check", async () => {
    try {
      upd = await updater.check(u => ghFetch(u).then(r => r.json()), app.getVersion(), updMode(), process.arch);
      return Object.assign({ ok: true, mode: updMode(), canInstall: !!(updMode() && upd.asset) }, upd);
    } catch (e) { return { ok: false, error: String(e.message || e), current: app.getVersion() }; }
  });
  ipcMain.handle("upd:install", async e => {
    if (!upd || !upd.asset || !updMode() || updBusy) return { ok: false, error: "not available" };
    updBusy = true;
    try {
      const mode = updMode();
      const dir = mode === "portable" ? path.dirname(process.env.PORTABLE_EXECUTABLE_FILE) : mode === "dmg" ? app.getPath("downloads") : app.getPath("temp");
      const file = path.join(dir, upd.asset.name);
      await updater.download(u => ghFetch(u), upd.asset, file, (p, got, total) => { if (!e.sender.isDestroyed()) e.sender.send("upd:progress", { p, got, total }); });
      const r = await updater.install(mode, file, { quit: () => app.quit(), env: process.env, exe: app.getPath("exe"), openPath: f => shell.openPath(f) });
      return Object.assign({ ok: true }, r);
    } catch (err) { return { ok: false, error: String(err.message || err) }; }
    finally { updBusy = false; }
  });
  ipcMain.handle("upd:open", () => shell.openExternal((upd && upd.url) || "https://github.com/TheBerwin/M-FPV-simulator/releases/latest"));
  ipcMain.handle("app:version", () => app.getVersion());
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1600, height: 900, minWidth: 960, minHeight: 600,
    backgroundColor: "#0b0f0e", title: "MFPV Simulator",
    icon: path.join(__dirname, "app", "icon.png"),
    autoHideMenuBar: true,
    webPreferences: { backgroundThrottling: false, contextIsolation: true, sandbox: true, preload: path.join(__dirname, "preload.js") }
  });
  // na Macu potřebuje aplikace menu kvůli Cmd+Q, Cmd+H a celé obrazovce, na Windows je bez menu
  if (process.platform === "darwin") {
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { role: "appMenu" },
      { role: "editMenu" },
      { label: "View", submenu: [{ role: "togglefullscreen" }, { role: "reload" }, { role: "toggleDevTools" }] },
      { role: "windowMenu" }
    ]));
  } else Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, "app", "index.html"));
  // odkazy (registrace Cesium ion, Google Cloud apod.) se otevřou v normálním prohlížeči
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("file://")) { e.preventDefault(); shell.openExternal(url); } });
  win.webContents.on("before-input-event", (e, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F11") { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (input.key === "F12") { win.webContents.toggleDevTools(); e.preventDefault(); }
  });
}

app.whenReady().then(() => { setupCache(); setupUpdates(); createWindow(); });
app.on("window-all-closed", () => app.quit());
