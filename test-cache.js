// testy mezipaměti dlaždic s falešnou sítí
const assert = require("assert"), os = require("os"), path = require("path"), fs = require("fs");
const {TileCache, parseCacheControl, cacheKey} = require("./tilecache.js");

(async () => {
  assert.strictEqual(cacheKey("https://tile.googleapis.com/v1/3dtiles/root.json?key=A"), null);
  assert.strictEqual(cacheKey("https://example.com/a.glb"), null);
  assert.strictEqual(cacheKey("https://tile.googleapis.com/v1/3dtiles/datasets/CgA/files/X.glb?session=S1&key=K"),
    cacheKey("https://tile.googleapis.com/v1/3dtiles/datasets/CgA/files/X.glb?key=K2&session=S2"));
  const cc = parseCacheControl("private, max-age=3600, stale-while-revalidate=60, must-revalidate");
  assert.deepStrictEqual([cc.maxAge, cc.swr, cc.priv], [3600, 0, true]);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mfpvc-"));
  let calls = 0, mode = "ok";
  const net = async (req, extra) => {
    calls++;
    if (extra && extra["if-none-match"] === '"e1"' && mode === "304") return new Response(null, {status: 304, headers: {"cache-control": "max-age=100"}});
    const cc = mode === "nostore" ? "no-store" : "public, max-age=100";
    return new Response(Buffer.from("GLB" + calls), {status: 200, headers: {"cache-control": cc, etag: '"e1"', "content-encoding": "gzip", "content-type": "model/gltf-binary"}});
  };
  const url = s => ({method: "GET", url: "https://tile.googleapis.com/v1/3dtiles/datasets/CgA/files/X.glb?session=" + s + "&key=K"});
  let c = new TileCache(dir, {limitMB: 1});
  let r = await c.handle(url("a"), net);
  assert.strictEqual(await r.text(), "GLB1");
  assert.strictEqual(r.headers.get("content-encoding"), null);
  await new Promise(res => setTimeout(res, 50));
  r = await c.handle(url("b"), net);                      // jiná session, stejná dlaždice -> z disku
  assert.strictEqual(await r.text(), "GLB1"); assert.strictEqual(calls, 1); assert.strictEqual(r.headers.get("x-mfpv-cache"), "hit");
  // nové spuštění: index se načte z disku
  c = new TileCache(dir, {limitMB: 1});
  r = await c.handle(url("c"), net); assert.strictEqual(await r.text(), "GLB1"); assert.strictEqual(calls, 1);
  // prošlá dlaždice -> ověření přes ETag (304) a dál z disku
  const e = await c.read(cacheKey(url("x").url)); e.meta.t -= 200e3; fs.writeFileSync(e.base + ".json", JSON.stringify(e.meta));
  mode = "304"; r = await c.handle(url("d"), net); assert.strictEqual(await r.text(), "GLB1"); assert.strictEqual(calls, 2); assert.strictEqual(c.stats.revalidated, 1);
  // no-store se neukládá, root.json projde bez mezipaměti
  mode = "nostore";
  const u2 = {method: "GET", url: "https://tile.googleapis.com/v1/3dtiles/datasets/CgA/files/Y.glb?session=1"};
  await (await c.handle(u2, net)).text(); await (await c.handle(u2, net)).text(); assert.strictEqual(calls, 4);
  await (await c.handle({method: "GET", url: "https://tile.googleapis.com/v1/3dtiles/root.json?key=K"}, net)).text(); assert.strictEqual(calls, 5);
  // limit velikosti: staré dlaždice se mažou
  mode = "ok"; c.limit = 30;
  for (let i = 0; i < 20; i++) await (await c.handle({method: "GET", url: "https://tile.googleapis.com/v1/3dtiles/datasets/CgA/files/Z" + i + ".glb"}, net)).text();
  await new Promise(res => setTimeout(res, 100));
  assert.ok(c.total <= 30, "limit nedodržen " + c.total);
  await c.clear(); assert.strictEqual((await c.info()).files, 0);
  fs.rmSync(dir, {recursive: true, force: true});
  console.log("Mezipaměť: všechny kontroly prošly");
})().catch(e => { console.error(e); process.exit(1); });
