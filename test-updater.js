// testy aktualizací bez sítě
const assert = require("assert"), fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto");
const U = require("./updater.js");

(async () => {
  assert.strictEqual(U.cmpVer("1.2.10", "1.2.9"), 1);
  assert.strictEqual(U.cmpVer("v1.3.0", "1.3.0"), 0);
  assert.strictEqual(U.cmpVer("1.2.0", "1.10.0"), -1);
  assert.strictEqual(U.installMode("win32", {PORTABLE_EXECUTABLE_FILE: "C:\\a.exe"}, true), "portable");
  assert.strictEqual(U.installMode("win32", {}, true), "setup");
  assert.strictEqual(U.installMode("darwin", {}, true), "dmg");
  assert.strictEqual(U.installMode("darwin", {}, false), null);
  const assets = ["MFPV-Simulator-1.3.0-mac-arm64.dmg", "MFPV-Simulator-1.3.0-mac-x64.dmg", "MFPV-Simulator-1.3.0-mac-arm64.zip",
    "MFPV-Simulator-1.3.0-portable.exe", "MFPV-Simulator-Setup-1.3.0.exe", "MFPV-Simulator-win-x64.zip"].map(name => ({name, size: 1, browser_download_url: "https://x/" + name}));
  assert.strictEqual(U.pickAsset(assets, "setup").name, "MFPV-Simulator-Setup-1.3.0.exe");
  assert.strictEqual(U.pickAsset(assets, "portable").name, "MFPV-Simulator-1.3.0-portable.exe");
  assert.strictEqual(U.pickAsset(assets, "dmg", "arm64").name, "MFPV-Simulator-1.3.0-mac-arm64.dmg");
  assert.strictEqual(U.pickAsset(assets, "dmg", "x64").name, "MFPV-Simulator-1.3.0-mac-x64.dmg");
  assert.deepStrictEqual(U.notesText("**Novinky**\n\n* **Ovladač**: průvodce [odkaz](https://a)\n- `kód`\n[![img](x)](y)"), ["Ovladač: průvodce odkaz", "kód"]);
  const rel = {tag_name: "v1.3.0", name: "MFPV 1.3.0", html_url: "https://github.com/x", body: "* a\n* b", assets};
  let r = await U.check(async () => rel, "1.2.0", "setup", "x64");
  assert.ok(r.available); assert.strictEqual(r.version, "1.3.0"); assert.strictEqual(r.asset.name, "MFPV-Simulator-Setup-1.3.0.exe");
  r = await U.check(async () => rel, "1.3.0", "setup", "x64"); assert.ok(!r.available);
  r = await U.check(async () => Object.assign({}, rel, {assets: []}), "1.2.0", "setup", "x64"); assert.ok(!r.available);
  // stažení s ověřením otisku
  const data = Buffer.alloc(300000, 7), good = "sha256:" + crypto.createHash("sha256").update(data).digest("hex");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mfpvu-")), dest = path.join(dir, "Setup.exe");
  const fetchBin = async () => new Response(data, {status: 200, headers: {"content-length": String(data.length)}});
  let prog = 0;
  await U.download(fetchBin, {url: "x", size: data.length, digest: good}, dest, p => { prog = p; });
  assert.strictEqual(fs.statSync(dest).size, data.length); assert.strictEqual(prog, 1);
  await assert.rejects(U.download(fetchBin, {url: "x", size: data.length, digest: "sha256:" + "0".repeat(64)}, dest + "2"), /SHA256/);
  assert.ok(!fs.existsSync(dest + "2") && !fs.existsSync(dest + "2.part"));
  await assert.rejects(U.download(fetchBin, {url: "x", size: data.length, digest: null}, dest + "3"), /SHA256/);
  assert.ok(U.portableCleanup("C:\\Moje hry\\a.exe").includes('del /f /q "C:\\Moje hry\\a.exe"'));
  assert.ok(!U.portableCleanup("C:\\100%\\a.exe").includes("del"));
  fs.rmSync(dir, {recursive: true, force: true});
  console.log("Aktualizace: všechny kontroly prošly");
})().catch(e => { console.error(e); process.exit(1); });
