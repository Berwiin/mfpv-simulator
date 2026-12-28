// MFPV Simulator: aktualizace přímo ve hře (hlavní proces Electronu).
// Zjistí poslední vydání na GitHubu, stáhne správný soubor pro tento počítač, ověří jeho SHA256 otisk
// z GitHubu a nainstaluje ho:
//  - Windows instalace: tichý instalátor (/S), po instalaci se hra sama spustí (--force-run)
//  - Windows portable: nový portable soubor vedle starého, spustí se a starý se smaže
//  - Mac: obraz disku se připojí, aplikace se po ukončení hry nahradí novou a spustí
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), os = require("os");
const { spawn, execFile } = require("child_process");

// číslo repozitáře (TheBerwin/M-FPV-simulator) zůstává stejné i po přejmenování repozitáře nebo účtu
const REPO_ID = 1504799402;
const API = `https://api.github.com/repositories/${REPO_ID}/releases/latest`;

// porovnání verzí 1.2.10 > 1.2.9; vrací 1, 0, -1
function cmpVer(a, b) {
  const p = v => String(v).replace(/^v/, "").split(/[.+-]/).slice(0, 3).map(n => parseInt(n, 10) || 0);
  const x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) > (y[i] || 0)) return 1; if ((x[i] || 0) < (y[i] || 0)) return -1; }
  return 0;
}

// jak je hra na tomto počítači nainstalovaná
function installMode(platform, env, packaged) {
  if (!packaged) return null;
  if (platform === "win32") return env.PORTABLE_EXECUTABLE_FILE ? "portable" : "setup";
  if (platform === "darwin") return "dmg";
  return null;
}

function pickAsset(assets, mode, arch) {
  const re = mode === "setup" ? /-Setup-[\d.]+\.exe$/i : mode === "portable" ? /-portable\.exe$/i
    : mode === "dmg" ? new RegExp(`-mac-${arch === "arm64" ? "arm64" : "x64"}\\.dmg$`, "i") : null;
  return re ? (assets || []).find(a => re.test(a.name)) || null : null;
}

// novinky z popisu vydání: jen odrážky, bez obrázků a formátování
function notesText(body) {
  return String(body || "").split(/\r?\n/).filter(l => /^\s*[*-]\s+/.test(l))
    .map(l => l.replace(/^\s*[*-]\s+/, "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*`_]/g, "").trim())
    .filter(Boolean).slice(0, 10);
}

async function check(fetchJson, current, mode, arch) {
  const r = await fetchJson(API);
  if (!r || !r.tag_name) throw new Error((r && r.message) || "no release");
  const version = String(r.tag_name || "").replace(/^v/, "");
  const asset = pickAsset(r.assets, mode, arch);
  return {
    current, version, // dokud GitHub soubory teprve sestavuje, verze se ještě nenabízí
    available: !!version && cmpVer(version, current) > 0 && (!mode || !!asset),
    notes: notesText(r.body), title: r.name || version, url: r.html_url,
    asset: asset ? {name: asset.name, size: asset.size, url: asset.browser_download_url, digest: asset.digest || null} : null
  };
}

// stažení s průběhem a ověřením SHA256
async function download(fetchBin, asset, dest, onProgress) {
  const res = await fetchBin(asset.url);
  if (!res.ok) throw new Error("HTTP " + res.status);
  const total = +res.headers.get("content-length") || asset.size || 0;
  const tmp = dest + ".part", out = fs.createWriteStream(tmp), hash = crypto.createHash("sha256");
  const reader = res.body.getReader();
  let got = 0, last = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      hash.update(value); got += value.length;
      if (!out.write(Buffer.from(value))) await new Promise(r => out.once("drain", r));
      const now = Date.now();
      if (onProgress && now - last > 150) { last = now; onProgress(total ? got / total : 0, got, total); }
    }
  } finally { await new Promise(r => out.end(r)); }
  const hex = hash.digest("hex");
  // bez otisku od GitHubu se nic neinstaluje
  if (!/^sha256:/i.test(asset.digest || "") || asset.digest.slice(7).toLowerCase() !== hex) {
    fs.rmSync(tmp, {force: true});
    throw new Error("SHA256");
  }
  fs.renameSync(tmp, dest);
  if (onProgress) onProgress(1, got, total);
  return dest;
}

// příkaz pro cmd: až 15 pokusů po 2 s smazat starý soubor (dokud hra běží, je zamčený).
// % v cestě se v cmd zdvojit nedá, proto se cesta s ním raději nemaže.
function portableCleanup(old) {
  if (/["%]/.test(old)) return '"exit"';
  return `"for /l %i in (1,1,15) do if exist "${old}" (ping -n 3 127.0.0.1 >nul & del /f /q "${old}")"`;
}

const q = s => "'" + String(s).replace(/'/g, "'\\''") + "'";

// instalace staženého souboru; quit() ukončí hru
async function install(mode, file, ctx) {
  if (mode === "setup") {
    spawn(file, ["/S", "--force-run"], {detached: true, stdio: "ignore", windowsHide: true}).unref();
    setTimeout(ctx.quit, 400);
    return {restarting: true};
  }
  if (mode === "portable") {
    const old = ctx.env.PORTABLE_EXECUTABLE_FILE;
    spawn(file, [], {detached: true, stdio: "ignore"}).unref();
    if (old && path.resolve(old) !== path.resolve(file)) {
      // starý portable soubor smazat, až se hra ukončí
      spawn("cmd.exe", ["/d", "/s", "/c", portableCleanup(old)], {detached: true, stdio: "ignore", windowsHide: true, windowsVerbatimArguments: true}).unref();
    }
    setTimeout(ctx.quit, 400);
    return {restarting: true};
  }
  if (mode === "dmg") {
    const bundle = path.resolve(ctx.exe, "../../..");
    let auto = bundle.endsWith(".app") && !bundle.includes("/AppTranslocation/") && !bundle.startsWith("/Volumes/");
    try { fs.accessSync(path.dirname(bundle), fs.constants.W_OK); fs.accessSync(bundle, fs.constants.W_OK); } catch (e) { auto = false; }
    if (!auto) { await ctx.openPath(file); return {manual: true}; }
    const mp = fs.mkdtempSync(path.join(os.tmpdir(), "mfpv-dmg-"));
    await new Promise((res, rej) => execFile("hdiutil", ["attach", file, "-nobrowse", "-readonly", "-noautoopen", "-mountpoint", mp], e => e ? rej(e) : res()));
    const app = fs.readdirSync(mp).find(n => n.endsWith(".app"));
    if (!app) { execFile("hdiutil", ["detach", mp, "-quiet"]); await ctx.openPath(file); return {manual: true}; }
    // po ukončení hry: stará aplikace stranou, nová na její místo, při chybě vrátit starou
    const script = path.join(os.tmpdir(), "mfpv-update.sh");
    fs.writeFileSync(script, [
      "#!/bin/sh",
      `while kill -0 ${process.pid} 2>/dev/null; do sleep 0.3; done`,
      `B=${q(bundle)}; N=${q(path.join(mp, app))}`,
      'rm -rf "$B.old"',
      'if mv "$B" "$B.old" && ditto "$N" "$B"; then rm -rf "$B.old"; else rm -rf "$B"; mv "$B.old" "$B"; fi',
      'xattr -dr com.apple.quarantine "$B" 2>/dev/null',
      `hdiutil detach ${q(mp)} -quiet`,
      'open "$B"'
    ].join("\n") + "\n", {mode: 0o755});
    spawn("/bin/sh", [script], {detached: true, stdio: "ignore"}).unref();
    setTimeout(ctx.quit, 400);
    return {restarting: true};
  }
  throw new Error("unsupported");
}

module.exports = {portableCleanup, cmpVer, installMode, pickAsset, notesText, check, download, install, API};
