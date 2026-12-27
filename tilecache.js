// MFPV Simulator: mezipaměť 3D dlaždic na disku (hlavní proces Electronu).
//
// Google povoluje dlaždice uchovávat jen tak, jak dovolí hlavičky Cache-Control a ETag v každé odpovědi
// (Map Tiles API Policies). Proto se tu nic nestahuje dopředu: ukládá se jen to, co hra právě zobrazila,
// a jen na dobu z max-age. Po ní se dlaždice znovu ověří přes ETag (304), nebo stáhne znovu.
// Adresa dlaždice obsahuje session a key, které se při každém spuštění mění, proto je klíč mezipaměti
// jen cesta k souboru. Kořenový root.json (zakládá session a počítá se do fakturace) se neukládá nikdy.
"use strict";
const fs = require("fs"), fsp = fs.promises, path = require("path"), crypto = require("crypto");

const HARD_CAP_S = 30 * 24 * 3600; // nikdy déle než 30 dní, i kdyby hlavička dovolila víc

function parseCacheControl(h) {
  const cc = {maxAge: 0, swr: 0, noStore: false, noCache: false, mustRevalidate: false, priv: false};
  if (!h) return cc;
  for (const part of String(h).toLowerCase().split(",")) {
    const [k, v] = part.trim().split("=");
    if (k === "max-age") cc.maxAge = Math.max(0, parseInt(v, 10) || 0);
    else if (k === "stale-while-revalidate") cc.swr = Math.max(0, parseInt(v, 10) || 0);
    else if (k === "no-store") cc.noStore = true;
    else if (k === "no-cache") cc.noCache = true;
    else if (k === "must-revalidate") cc.mustRevalidate = true;
    else if (k === "private") cc.priv = true; // soukromá mezipaměť jednoho uživatele je povolená
  }
  if (cc.noCache) cc.maxAge = 0;
  if (cc.mustRevalidate) cc.swr = 0;
  return cc;
}

// klíč jen pro dlaždice Photorealistic 3D Tiles, bez parametrů session a key
function cacheKey(url) {
  let u;
  try { u = new URL(url); } catch (e) { return null; }
  if (u.hostname !== "tile.googleapis.com" || !u.pathname.startsWith("/v1/3dtiles/")) return null;
  if (/\/root\.json$/.test(u.pathname)) return null;
  const params = [...u.searchParams].filter(([k]) => k !== "session" && k !== "key").sort();
  return u.origin + u.pathname + (params.length ? "?" + new URLSearchParams(params) : "");
}

// hlavičky, které po rozbalení těla neplatí
const DROP = new Set(["content-encoding", "content-length", "transfer-encoding", "connection", "set-cookie"]);
const keepHeaders = headers => { const o = {}; headers.forEach((v, k) => { if (!DROP.has(k)) o[k] = v; }); return o; };

class TileCache {
  constructor(dir, opts = {}) {
    this.dir = dir;
    this.limit = (opts.limitMB || 4096) * 1048576;
    this.enabled = opts.enabled !== false;
    this.index = new Map(); // klíč -> {size, used}
    this.total = 0;
    this.stats = {hits: 0, revalidated: 0, misses: 0, stored: 0, notCacheable: 0, lastCacheControl: null};
    this.ready = this.scan();
    this.writing = new Set();
  }
  file(key) { const h = crypto.createHash("sha1").update(key).digest("hex"); return path.join(this.dir, h.slice(0, 2), h); }
  async scan() {
    await fsp.mkdir(this.dir, {recursive: true});
    const now = Date.now();
    for (const sub of await fsp.readdir(this.dir).catch(() => [])) {
      const d = path.join(this.dir, sub);
      const names = await fsp.readdir(d).catch(() => null);
      if (!names) continue;
      for (const n of names) {
        if (!n.endsWith(".json")) continue;
        try {
          const meta = JSON.parse(await fsp.readFile(path.join(d, n), "utf8"));
          if ((now - meta.t) / 1000 > HARD_CAP_S) { await this.removeFile(path.join(d, n.slice(0, -5))); continue; }
          this.index.set(meta.key, {size: meta.size, used: meta.used || meta.t});
          this.total += meta.size;
        } catch (e) { /* poškozený záznam přeskočit */ }
      }
    }
    await this.evict();
  }
  async removeFile(base) { await fsp.unlink(base + ".bin").catch(() => {}); await fsp.unlink(base + ".json").catch(() => {}); }
  async remove(key) {
    const e = this.index.get(key); if (!e) return;
    this.index.delete(key); this.total -= e.size;
    await this.removeFile(this.file(key));
  }
  async evict() {
    if (this.total <= this.limit) return;
    const items = [...this.index.entries()].sort((a, b) => a[1].used - b[1].used);
    for (const [key] of items) { if (this.total <= this.limit * 0.9) break; await this.remove(key); }
  }
  async read(key) {
    if (!this.index.has(key)) return null;
    const base = this.file(key);
    try { return {meta: JSON.parse(await fsp.readFile(base + ".json", "utf8")), base}; } catch (e) { await this.remove(key); return null; }
  }
  async write(key, buf, headers, cc, t) {
    if (this.writing.has(key)) return;
    this.writing.add(key);
    try {
      const base = this.file(key);
      await fsp.mkdir(path.dirname(base), {recursive: true});
      const old = this.index.get(key);
      const meta = {key, t, used: Date.now(), size: buf.length, maxAge: cc.maxAge, swr: cc.swr, etag: headers.etag || null, headers};
      await fsp.writeFile(base + ".bin", buf);
      await fsp.writeFile(base + ".json", JSON.stringify(meta));
      if (old) this.total -= old.size;
      this.index.set(key, {size: buf.length, used: meta.used});
      this.total += buf.length; this.stats.stored++;
      await this.evict();
    } finally { this.writing.delete(key); }
  }
  async touch(entry, extra) {
    const m = Object.assign(entry.meta, extra || {}, {used: Date.now()});
    const ie = this.index.get(m.key); if (ie) ie.used = m.used;
    await fsp.writeFile(entry.base + ".json", JSON.stringify(m)).catch(() => {});
  }
  async fromDisk(entry) {
    const buf = await fsp.readFile(entry.base + ".bin");
    this.touch(entry);
    return new Response(buf, {status: 200, headers: Object.assign({}, entry.meta.headers, {"x-mfpv-cache": "hit"})});
  }
  // fetchImpl(request, extraHeaders) stáhne ze sítě
  async handle(request, fetchImpl) {
    const key = this.enabled && request.method === "GET" ? cacheKey(request.url) : null;
    if (!key) return fetchImpl(request);
    await this.ready;
    const entry = await this.read(key).catch(() => null), now = Date.now();
    if (entry) {
      const age = (now - entry.meta.t) / 1000, m = entry.meta;
      if (age < Math.min(m.maxAge, HARD_CAP_S)) { this.stats.hits++; return this.fromDisk(entry); }
      if (age < Math.min(m.maxAge + m.swr, HARD_CAP_S)) { // stale-while-revalidate: dát starou a na pozadí ověřit
        this.stats.hits++;
        this.refresh(request, fetchImpl, key, entry).catch(() => {});
        return this.fromDisk(entry);
      }
      if (m.etag) { // ověřit přes ETag
        const res = await fetchImpl(request, {"if-none-match": m.etag});
        if (res.status === 304) {
          const cc = parseCacheControl(res.headers.get("cache-control") || m.headers["cache-control"]);
          this.stats.revalidated++;
          await this.touch(entry, {t: now, maxAge: cc.maxAge, swr: cc.swr});
          return this.fromDisk(entry);
        }
        return this.store(key, res, now);
      }
    }
    this.stats.misses++;
    return this.store(key, await fetchImpl(request), now);
  }
  async refresh(request, fetchImpl, key, entry) {
    const res = await fetchImpl(request, entry.meta.etag ? {"if-none-match": entry.meta.etag} : undefined);
    if (res.status === 304) {
      const cc = parseCacheControl(res.headers.get("cache-control") || entry.meta.headers["cache-control"]);
      this.stats.revalidated++;
      return this.touch(entry, {t: Date.now(), maxAge: cc.maxAge, swr: cc.swr});
    }
    if (res.ok) await this.store(key, res, Date.now(), true);
  }
  async store(key, res, now, background) {
    if (res.status !== 200) return res;
    const ccRaw = res.headers.get("cache-control");
    this.stats.lastCacheControl = ccRaw;
    const cc = parseCacheControl(ccRaw);
    if (cc.noStore || (cc.maxAge <= 0 && !res.headers.get("etag"))) { if (!background) this.stats.notCacheable++; return res; }
    const buf = Buffer.from(await res.arrayBuffer());
    const headers = keepHeaders(res.headers);
    this.write(key, buf, headers, cc, now).catch(() => {});
    return new Response(buf, {status: 200, headers});
  }
  async info() {
    await this.ready;
    return {enabled: this.enabled, files: this.index.size, bytes: this.total, limit: this.limit, stats: this.stats};
  }
  async clear() {
    await this.ready;
    await fsp.rm(this.dir, {recursive: true, force: true});
    this.index.clear(); this.total = 0;
    await fsp.mkdir(this.dir, {recursive: true});
  }
}

module.exports = {TileCache, parseCacheControl, cacheKey};
