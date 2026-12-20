// MFPV Simulator: herní smyčka, Cesium, ovládání, OSD a menu.
{
const C = window.Cesium, M = window.MFPV;
const $ = id => document.getElementById(id);
const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const store = {
  get(k, d) { try { const v = localStorage.getItem("mfpv_" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("mfpv_" + k, JSON.stringify(v)); } catch (e) {} }
};

// místa: start = odemčeno od začátku, e = přibližná nadmořská výška pro načítání
const PLACES = [
  {id:"karluv", city:"Praha", name:"Karlův most", lat:50.0865, lon:14.4114, start:true},
  {id:"hrad", city:"Praha", name:"Pražský hrad", lat:50.0909, lon:14.4005},
  {id:"orloj", city:"Praha", name:"Staroměstské náměstí", lat:50.0875, lon:14.4213},
  {id:"petrin", city:"Praha", name:"Petřínská rozhledna", lat:50.0836, lon:14.3951},
  {id:"tancici", city:"Praha", name:"Tančící dům", lat:50.0755, lon:14.4141},
  {id:"muzeum", city:"Praha", name:"Národní muzeum", lat:50.0790, lon:14.4307},
  {id:"vysehrad", city:"Praha", name:"Vyšehrad", lat:50.0645, lon:14.4180},
  {id:"zizkov", city:"Praha", name:"Žižkovská věž", lat:50.0809, lon:14.4510},
  {id:"letiste", city:"Praha", name:"Letiště Václava Havla", lat:50.1008, lon:14.2600},
  {id:"eiffel", city:"Paříž", name:"Eiffelova věž", lat:48.8584, lon:2.2945, start:true},
  {id:"arc", city:"Paříž", name:"Vítězný oblouk", lat:48.8738, lon:2.2950},
  {id:"louvre", city:"Paříž", name:"Louvre", lat:48.8606, lon:2.3376},
  {id:"notre", city:"Paříž", name:"Notre Dame", lat:48.8530, lon:2.3499},
  {id:"sacre", city:"Paříž", name:"Sacré Cœur", lat:48.8867, lon:2.3431},
  {id:"tower", city:"Londýn", name:"Tower Bridge", lat:51.5055, lon:-0.0754, start:true},
  {id:"bigben", city:"Londýn", name:"Big Ben", lat:51.5007, lon:-0.1246},
  {id:"eye", city:"Londýn", name:"London Eye", lat:51.5033, lon:-0.1196},
  {id:"liberty", city:"New York", name:"Socha svobody", lat:40.6892, lon:-74.0445, start:true},
  {id:"wtc", city:"New York", name:"One World Trade Center", lat:40.7127, lon:-74.0134},
  {id:"brooklyn", city:"New York", name:"Brooklynský most", lat:40.7061, lon:-73.9969},
  {id:"empire", city:"New York", name:"Empire State Building", lat:40.7484, lon:-73.9857},
  {id:"central", city:"New York", name:"Central Park", lat:40.7740, lon:-73.9708},
  {id:"colosseo", city:"Řím", name:"Koloseum", lat:41.8902, lon:12.4922, start:true},
  {id:"pantheon", city:"Řím", name:"Pantheon", lat:41.8986, lon:12.4769},
  {id:"petr", city:"Řím", name:"Bazilika sv. Petra", lat:41.9022, lon:12.4539},
  {id:"burj", city:"Dubaj", name:"Burdž Chalífa", lat:25.1972, lon:55.2744, start:true},
  {id:"cristo", city:"Rio de Janeiro", name:"Kristus Spasitel", lat:-22.9519, lon:-43.2105, e:700, start:true},
  {id:"opera", city:"Sydney", name:"Opera v Sydney", lat:-33.8568, lon:151.2153, start:true},
  {id:"matter", city:"Příroda", name:"Matterhorn", lat:45.9763, lon:7.6586, e:4000, start:true},
  {id:"canyon", city:"Příroda", name:"Grand Canyon", lat:36.0617, lon:-112.1077, e:2150, start:true}
];
let unlocked = new Set(store.get("unlocked", PLACES.filter(p => p.start).map(p => p.id)));

// ---------- nastavení ----------
const DEF = {mode:"angle", assist:true, god:true, coll:true, preset:"heavy", mass:1.5, twr:4, battery:true,
  wind:3, windDir:250, turb:true, camTilt:20, fov:110, video:"digital", sound:true, vol:0.6, view:"fpv",
  quality:16, mem:2048,
  pad:{type:"spring", thr:{a:1, i:true}, yaw:{a:0, i:false}, pitch:{a:3, i:true}, roll:{a:2, i:false}},
  bf:clone(M.BF_DEFAULT)};
const S = Object.assign(clone(DEF), store.get("settings", {}));
S.pad = Object.assign(clone(DEF.pad), S.pad || {});
S.bf = Object.assign(clone(M.BF_DEFAULT), S.bf || {});
const saveS = () => store.set("settings", S);

const SETS = [
  {k:"mass", t:"Hmotnost (vlastní dron)", min:0.2, max:5, step:0.05, u:" kg", drone:true},
  {k:"twr", t:"Poměr tahu a hmotnosti (vlastní dron)", min:1.5, max:12, step:0.1, u:"×", drone:true},
  {k:"wind", t:"Vítr", min:0, max:15, step:0.5, u:" m/s"},
  {k:"windDir", t:"Odkud fouká", min:0, max:355, step:5, u:"°"},
  {k:"camTilt", t:"Úhel kamery", min:0, max:60, step:1, u:"°"},
  {k:"fov", t:"Zorné pole", min:70, max:150, step:1, u:"°"},
  {k:"vol", t:"Hlasitost", min:0, max:1, step:0.05, u:""},
  {k:"quality", t:"Detail dlaždic (menší = ostřejší)", min:4, max:32, step:2, u:""},
  {k:"mem", t:"Paměť pro dlaždice", min:512, max:4096, step:256, u:" MB"}
];

let viewer = null, scene = null, tileset = null, labels = [], video = null, audio = null, ac = null;
let dr = null; // dron (fyzika)
const sim = {state:"off", enu:null, rot:null, h0:0, ground:0, groundOk:false, wallHit:null, spawn:null, kbThr:0, crashMsg:"",
  pilot:null, flightT:0, safe:null};
const droneParams = () => S.preset === "custom" ? {mass:S.mass, twr:S.twr, cells:6} : M.PRESETS[S.preset] || M.PRESETS.heavy;
const cfg = () => ({mode:S.mode, assist:S.assist, bf:S.bf});

// ---------- start ----------
const iPlace = $("iPlace");
function fillStart() {
  iPlace.innerHTML = PLACES.filter(p => unlocked.has(p.id)).map(p => `<option value="${esc(p.id)}">${esc(p.city)}: ${esc(p.name)}</option>`).join("");
  const last = store.get("lastPlace", "karluv");
  if (unlocked.has(last)) iPlace.value = last;
}
fillStart();
$("iKey").value = store.get("key", "");
$("fStart").addEventListener("submit", e => {
  e.preventDefault();
  const key = $("iKey").value.trim();
  if (!key) { $("eStart").textContent = "Vlož token nebo klíč, nebo zkus zkušební let bez mapy."; return; }
  store.set("key", $("iRemember").checked ? key : "");
  start(key);
});
$("bDemo").addEventListener("click", () => start(""));

async function start(key) {
  $("eStart").textContent = "";
  if (!C) { $("eStart").textContent = "CesiumJS se nenačetl."; return; }
  initAudio();
  try {
    const demo = !key;
    viewer = new C.Viewer("cesium", {animation:false, timeline:false, baseLayerPicker:false, geocoder:false, homeButton:false,
      sceneModePicker:false, navigationHelpButton:false, fullscreenButton:false, infoBox:false, selectionIndicator:false,
      baseLayer: demo ? new C.ImageryLayer(new C.GridImageryProvider({cells:4, color:C.Color.fromCssColorString("#d9ffb0").withAlpha(0.5), backgroundColor:C.Color.fromCssColorString("#2d4a2a")})) : false,
      globe: demo ? new C.Globe(C.Ellipsoid.WGS84) : false, msaaSamples:1});
    scene = viewer.scene;
    scene.screenSpaceCameraController.enableInputs = false;
    scene.camera.frustum.near = 0.1;
    if (demo) scene.globe.baseColor = C.Color.fromCssColorString("#2d4a2a");
    // modrá obloha i bez glóbu, opar místo černé tam, kde ještě nejsou dlaždice
    scene.skyAtmosphere.show = true;
    scene.skyAtmosphere.perFragmentAtmosphere = true;
    if (scene.skyBox) scene.skyBox.show = false;
    scene.backgroundColor = C.Color.fromCssColorString("#a9c8e6");
    viewer.clock.shouldAnimate = false;
    if (!demo) {
      // token Cesium ion (začíná eyJ) = Google dlaždice přes Cesium, bez Google účtu
      const ion = /^eyJ/.test(key);
      if (ion) C.Ion.defaultAccessToken = key;
      tileset = await C.createGooglePhotorealistic3DTileset(ion ? {onlyUsingWithGoogleGeocoder:true} : {key, onlyUsingWithGoogleGeocoder:true},
        {showCreditsOnScreen:true, maximumScreenSpaceError:S.quality, foveatedScreenSpaceError:false, cacheBytes:S.mem * 1048576, maximumCacheOverflowBytes:S.mem * 1048576});
      scene.primitives.add(tileset);
    }
    setupVideo();
    applySettings();
    dr = M.makeDrone(droneParams());
    scene.preUpdate.addEventListener(tick);
    scene.postRender.addEventListener(probe);
    $("intro").hidden = true; $("hud").hidden = false;
    refreshLabels();
    teleport(PLACES.find(x => x.id === iPlace.value) || PLACES[0]);
  } catch (err) {
    console.error(err);
    if (viewer) { viewer.destroy(); viewer = null; tileset = null; }
    $("intro").hidden = false;
    $("eStart").textContent = "Dlaždice se nepodařilo načíst. U Cesium ion zkontroluj token, u Google klíče zapnuté Map Tiles API s fakturací.";
  }
}

// ---------- analogový obraz: zkreslení objektivu, šum, řádky, slabší signál s dálkou ----------
const VIDEO_GLSL = `
uniform sampler2D colorTexture;
uniform float u_time;
uniform float u_noise;
uniform float u_on;
in vec2 v_textureCoordinates;
float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(void){
  vec2 uv = v_textureCoordinates;
  if (u_on < 0.5) { out_FragColor = texture(colorTexture, uv); return; }
  vec2 c = uv - 0.5;
  uv = 0.5 + c * (1.0 + 0.10 * dot(c, c));
  float line = floor(uv.y * 480.0);
  float tt = floor(u_time * 30.0);
  uv.x += (rnd(vec2(line, tt)) - 0.5) * 0.003 * (0.3 + u_noise * 4.0);
  if (rnd(vec2(tt, 7.0)) < u_noise * 0.25) uv.y += (rnd(vec2(tt, 3.0)) - 0.5) * 0.05 * u_noise;
  float ca = 0.002 + 0.004 * u_noise;
  vec3 col = vec3(texture(colorTexture, uv + vec2(ca, 0.0)).r, texture(colorTexture, uv).g, texture(colorTexture, uv - vec2(ca, 0.0)).b);
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(lum), col, 0.78 - 0.4 * u_noise);
  col *= 0.93 + 0.07 * sin(uv.y * 960.0);
  float n = rnd(uv * vec2(720.0, 480.0) + mod(u_time, 100.0) * 61.0);
  col = mix(col, vec3(n), 0.05 + 0.55 * u_noise * u_noise);
  col *= mix(0.55, 1.0, smoothstep(0.9, 0.35, length(c)));
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) col = vec3(0.0);
  out_FragColor = vec4(col, 1.0);
}`;
let videoNoise = 0;
function setupVideo() {
  try {
    video = scene.postProcessStages.add(new C.PostProcessStage({fragmentShader:VIDEO_GLSL,
      uniforms:{u_time:() => (performance.now() / 1000) % 1000, u_noise:() => videoNoise, u_on:() => S.video === "analog" ? 1 : 0}}));
  } catch (e) { console.warn("Analogový efekt není dostupný", e); video = null; }
}

// ---------- teleport a spawn ----------
const timeout = (pr, ms) => Promise.race([pr, new Promise(r => setTimeout(() => r(null), ms))]);
async function teleport(place) {
  sim.state = "loading";
  $("loading").hidden = false; $("menu").hidden = true;
  $("lTxt").textContent = place.name ? "Letím: " + place.name : "Letím na souřadnice";
  const off = place.offset ?? 300;
  const lat = place.lat - off / 111320, lon = place.lon;
  // vždy dopoledne v místě letu, ať je obloha světlá
  const now = new Date(), utcH = ((10.5 - lon / 15) % 24 + 24) % 24;
  viewer.clock.currentTime = C.JulianDate.fromDate(new Date(Date.UTC(now.getUTCFullYear(), 5, 21, Math.floor(utcH), Math.round((utcH % 1) * 60))));
  scene.camera.setView({destination:C.Cartesian3.fromDegrees(lon, lat, (place.e || 0) + 700), orientation:{heading:0, pitch:-0.7, roll:0}});
  let h = tileset ? (place.e || 0) + 45 : 0, estimated = !!tileset;
  if (tileset) try {
    const res = await timeout(scene.sampleHeightMostDetailed([C.Cartographic.fromDegrees(lon, lat)]), 15000);
    if (res && res[0] && Number.isFinite(res[0].height)) { h = res[0].height; estimated = false; }
  } catch (e) { console.warn(e); }
  sim.spawn = {lat, lon, h, estimated, heading:place.heading ?? 0};
  if (place.id) store.set("lastPlace", place.id);
  respawn();
  $("loading").hidden = true;
}
function setOrigin(lon, lat, h, radians) {
  const o = radians ? C.Cartesian3.fromRadians(lon, lat, h) : C.Cartesian3.fromDegrees(lon, lat, h);
  sim.enu = C.Transforms.eastNorthUpToFixedFrame(o);
  sim.rot = C.Matrix4.getMatrix3(sim.enu, new C.Matrix3());
  sim.h0 = h;
}
function respawn() {
  const sp = sim.spawn;
  setOrigin(sp.lon, sp.lat, sp.h);
  sim.pilot = C.Cartesian3.fromDegrees(sp.lon, sp.lat, sp.h + 1.7); // pilot stojí na místě startu
  dr = M.makeDrone(droneParams());
  M.reset(dr, [0, 0, 40], sp.heading * DEG);
  sim.kbThr = Math.sqrt(dr.m * M.G / 4 / dr.Tmax);
  sim.ground = sp.h; sim.groundOk = false; sim.wallHit = null; sim.safe = null; sim.settled = false;
  sim.fixAlt = !!sp.estimated; sim.spawnT = performance.now(); sim.flightT = 0; sim.lowBatT = 0;
  sim.state = "hold";
  placeCamera();
}
// přesun počátku lokálního rámce, aby fyzika zůstala přesná i na dlouhých letech
function rebase() {
  const ecef = droneEcef();
  const c = C.Cartographic.fromCartesian(ecef);
  const oldRot = sim.rot;
  setOrigin(c.longitude, c.latitude, c.height, true);
  const Mx = C.Matrix3.multiply(C.Matrix3.transpose(sim.rot, new C.Matrix3()), oldRot, new C.Matrix3());
  const v = C.Matrix3.multiplyByVector(Mx, new C.Cartesian3(...dr.v), new C.Cartesian3());
  dr.v = [v.x, v.y, v.z];
  const cq = C.Quaternion.fromRotationMatrix(Mx, new C.Quaternion());
  dr.q = M.qnorm(M.qmul([cq.w, cq.x, cq.y, cq.z], dr.q));
  dr.p = [0, 0, 0];
  sim.safe = null;
}
const altitude = () => sim.h0 + dr.p[2] + (dr.p[0] ** 2 + dr.p[1] ** 2) / 12742000;
const droneEcef = r => C.Matrix4.multiplyByPoint(sim.enu, new C.Cartesian3(dr.p[0], dr.p[1], dr.p[2]), r || new C.Cartesian3());
const toEcefDir = v => C.Matrix3.multiplyByVector(sim.rot, new C.Cartesian3(v[0], v[1], v[2]), new C.Cartesian3());

// ---------- vstupy ----------
const keys = new Set();
const kb = {roll:0, pitch:0, yaw:0, s:0};
addEventListener("keydown", e => {
  if (e.target.closest && e.target.closest("input,select,textarea")) return;
  if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (sim.state === "off") return;
  if (e.code === "Escape" || e.code === "KeyM") toggleMenu();
  else if (!$("menu").hidden) return;
  else if (e.code === "KeyR") restart();
  else if (e.code === "F3") { e.preventDefault(); $("dbg").hidden = !$("dbg").hidden; }
  else if (e.code === "Digit1") setMode("angle");
  else if (e.code === "Digit2") setMode("acro");
  else if (e.code === "KeyG") { S.god = !S.god; saveS(); toast(S.god ? "God mode zapnutý" : "God mode vypnutý"); }
  else if (e.code === "KeyV") { S.video = S.video === "analog" ? "digital" : "analog"; saveS(); toast(S.video === "analog" ? "Analogový obraz" : "Digitální obraz"); }
});
addEventListener("keyup", e => keys.delete(e.code));
addEventListener("blur", () => keys.clear());
const k = c => keys.has(c) ? 1 : 0;
function readKeyboard(dt) {
  const tgt = {roll:k("ArrowRight") - k("ArrowLeft"), pitch:k("ArrowUp") - k("ArrowDown"), yaw:k("KeyD") - k("KeyA"), s:k("KeyW") - k("KeyS")};
  for (const a in kb) { const r = tgt[a] === 0 ? 9 : 4.5; kb[a] += clamp(tgt[a] - kb[a], -r * dt, r * dt); }
  sim.kbThr = clamp(sim.kbThr + (k("KeyW") - k("KeyS")) * 0.5 * dt, 0, 1);
}
const dz = v => Math.abs(v) < 0.03 ? 0 : Math.sign(v) * (Math.abs(v) - 0.03) / 0.97;
let pad = null, padBtn = [], padActive = false;
function getPad() { const ps = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of ps) if (g && g.connected) return g; return null; }
function padAxis(ch) { const c = S.pad[ch]; const v = pad && pad.axes[c.a] != null ? pad.axes[c.a] : 0; return dz(c.i ? -v : v); }
function readInput(dt) {
  readKeyboard(dt);
  pad = getPad();
  const pv = pad ? {roll:padAxis("roll"), pitch:padAxis("pitch"), yaw:padAxis("yaw"), t:padAxis("thr")} : {roll:0, pitch:0, yaw:0, t:0};
  if (pad && (Math.abs(pv.roll) + Math.abs(pv.pitch) + Math.abs(pv.yaw) > 0.3 || S.pad.type === "rc")) padActive = true;
  if (pad) {
    const b = pad.buttons.map(x => x.pressed);
    const edge = i => b[i] && !padBtn[i];
    if (edge(9)) toggleMenu();
    else if ($("menu").hidden) { if (edge(1)) restart(); if (edge(3)) setMode(S.mode === "angle" ? "acro" : "angle"); }
    padBtn = b;
  }
  const inp = {roll:clamp(kb.roll + pv.roll, -1, 1), pitch:clamp(kb.pitch + pv.pitch, -1, 1), yaw:clamp(kb.yaw + pv.yaw, -1, 1), s:clamp(kb.s + (padActive ? pv.t : 0), -1, 1)};
  const kbUsed = k("KeyW") || k("KeyS");
  inp.raw = padActive && pad && !kbUsed ? (S.pad.type === "rc" ? (pv.t + 1) / 2 : Math.max(0, pv.t)) : sim.kbThr;
  if (padActive && pad && !kbUsed) sim.kbThr = inp.raw;
  return inp;
}

// ---------- kolize ----------
function crash(why) { sim.state = "crash"; sim.crashMsg = why; dr.v = [0, 0, 0]; dr.w = [0, 0, 0]; if (audio) audio.impact(12); }
function restart() { if (sim.spawn && sim.state !== "loading") respawn(); }
function setMode(m) { S.mode = m; saveS(); if (!$("menu").hidden) buildSets(); }
function kick(spd) { // náraz rozhoupe drona podle síly nárazu
  const s = Math.min(1, spd / 15) * 6;
  for (let i = 0; i < 3; i++) dr.w[i] += (Math.random() - 0.5) * s * (i === 2 ? 0.5 : 1);
  sim.bumpT = performance.now();
  if (audio && spd > 1.5) audio.impact(spd);
}
function collide(dt) {
  const spd = Math.hypot(...dr.v);
  if (sim.groundOk) {
    const agl = altitude() - sim.ground;
    if (agl < -2) { // uvnitř budovy nebo terénu
      if (!S.god) return crash("Narazil jsi do překážky v " + Math.round(spd * 3.6) + " km/h");
      if (sim.safe) dr.p = sim.safe.slice(); else dr.p[2] += 2.05 - agl;
      dr.v = dr.v.map(x => x * -0.3); kick(spd);
      return;
    }
    const impact = M.groundContact(dr, agl, dt);
    if (impact > 0.5) {
      if (!S.god && (impact > 6 || spd > 9)) return crash("Dopad v " + Math.round(spd * 3.6) + " km/h");
      if (impact > 1.5) kick(impact);
    } else if (agl > 1) sim.safe = dr.p.slice();
  }
  if (sim.wallHit) { // stěna před dronem: odraz podle normály povrchu
    const n = sim.wallHit; sim.wallHit = null;
    const vn = dr.v[0] * n[0] + dr.v[1] * n[1] + dr.v[2] * n[2];
    if (vn < 0) {
      if (!S.god && -vn > 7) return crash("Náraz do překážky v " + Math.round(spd * 3.6) + " km/h");
      for (let i = 0; i < 3; i++) dr.v[i] = (dr.v[i] - 1.3 * vn * n[i]) * 0.6;
      for (let i = 0; i < 3; i++) dr.p[i] += n[i] * 0.3;
      kick(-vn);
    }
  }
}
// paprsky: dolů pro výšku terénu, ve směru letu pro stěny (tři paprsky kvůli normále)
let probeT = 0, probeFwd = false;
function probe() {
  if (!sim.enu || !S.coll || (sim.state !== "fly" && sim.state !== "hold")) return;
  const now = performance.now();
  if (now - probeT < 30) return;
  probeT = now; probeFwd = !probeFwd;
  const pos = droneEcef();
  const upW = C.Matrix3.getColumn(sim.rot, 2, new C.Cartesian3());
  try {
    if (!probeFwd) {
      const origin = C.Cartesian3.add(pos, C.Cartesian3.multiplyByScalar(upW, 1.5, new C.Cartesian3()), new C.Cartesian3());
      const hit = scene.pickFromRay(new C.Ray(origin, C.Cartesian3.negate(upW, new C.Cartesian3())));
      let g;
      if (hit && hit.position) g = C.Cartographic.fromCartesian(hit.position).height;
      else g = scene.sampleHeight(C.Cartographic.fromCartesian(pos));
      if (!sim.settled && ((tileset ? tileset.tilesLoaded : scene.globe.tilesLoaded) || now - sim.spawnT > 4000)) sim.settled = true;
      if (g !== undefined && sim.settled) {
        sim.ground = g; sim.groundOk = true;
        if (sim.state === "hold" && sim.fixAlt) { dr.p[2] += g + 40 - altitude(); sim.fixAlt = false; }
      }
    } else {
      const spd = Math.hypot(...dr.v);
      if (spd > 1.5 && sim.state === "fly") {
        const dir = C.Cartesian3.normalize(toEcefDir(dr.v), new C.Cartesian3());
        const hit = scene.pickFromRay(new C.Ray(pos, dir));
        if (hit && hit.position && C.Cartesian3.distance(hit.position, pos) < spd * 0.08 + 0.7) {
          // normála: dva pomocné paprsky kousek vedle
          const side = C.Cartesian3.normalize(C.Cartesian3.cross(dir, upW, new C.Cartesian3()), new C.Cartesian3());
          if (!Number.isFinite(side.x)) C.Cartesian3.clone(C.Cartesian3.UNIT_X, side);
          const up2 = C.Cartesian3.cross(side, dir, new C.Cartesian3());
          const off = (v, s) => C.Cartesian3.add(pos, C.Cartesian3.multiplyByScalar(v, s, new C.Cartesian3()), new C.Cartesian3());
          const h1 = scene.pickFromRay(new C.Ray(off(side, 0.4), dir)), h2 = scene.pickFromRay(new C.Ray(off(up2, 0.4), dir));
          let nW;
          if (h1 && h1.position && h2 && h2.position) {
            const a = C.Cartesian3.subtract(h1.position, hit.position, new C.Cartesian3()), b = C.Cartesian3.subtract(h2.position, hit.position, new C.Cartesian3());
            nW = C.Cartesian3.normalize(C.Cartesian3.cross(a, b, new C.Cartesian3()), new C.Cartesian3());
            if (C.Cartesian3.dot(nW, dir) > 0) C.Cartesian3.negate(nW, nW);
          } else nW = C.Cartesian3.negate(dir, new C.Cartesian3());
          const nE = C.Matrix3.multiplyByVector(C.Matrix3.transpose(sim.rot, new C.Matrix3()), nW, new C.Cartesian3());
          if (Number.isFinite(nE.x)) sim.wallHit = [nE.x, nE.y, nE.z];
        }
      }
    }
  } catch (e) { /* dlaždice ještě není připravená */ }
}

// ---------- kamera ----------
function placeCamera() {
  const t = S.camTilt * DEG;
  const d = M.qrot(dr.q, [Math.cos(t), 0, Math.sin(t)]), u = M.qrot(dr.q, [-Math.sin(t), 0, Math.cos(t)]);
  scene.camera.setView({destination:droneEcef(), orientation:{direction:toEcefDir(d), up:toEcefDir(u)}});
}

// ---------- hlavní smyčka ----------
let last = performance.now(), acc = 0, discT = 0, frames = 0, dbgT = 0, fpsT = performance.now(), fps = 0, lastInp = {roll:0, pitch:0, yaw:0, s:0, raw:0};
const windVec = () => { const a = S.windDir * DEG, sp = S.wind; return [-Math.sin(a) * sp, -Math.cos(a) * sp, 0]; }; // fouká Z daného směru
function tick() {
  const now = performance.now();
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const inp = readInput(dt); lastInp = inp;
  if (!$("menu").hidden) { updatePadUI(); updateAudio(dt); return; }
  if (sim.state === "hold") {
    const moved = Math.abs(inp.roll) + Math.abs(inp.pitch) + Math.abs(inp.yaw) > 0.15 || keys.has("Space") ||
      (S.mode === "angle" && S.assist ? Math.abs(inp.s) > 0.15 : inp.raw > 0.25);
    if (moved) { sim.state = "fly"; dr.iErr = [0, 0, 0]; }
  }
  if (sim.state === "fly") {
    acc += dt;
    const h = 1 / 500, env = {agl:sim.groundOk ? altitude() - sim.ground : null, wind:windVec(), turb:S.turb ? 1 : 0, battery:S.battery};
    let n = 0;
    while (acc >= h && sim.state === "fly" && n < 60) {
      if (sim.groundOk) env.agl = altitude() - sim.ground;
      M.step(dr, inp, cfg(), env, h);
      collide(h);
      acc -= h; n++;
    }
    if (n >= 60) acc = 0;
    sim.flightT += dt;
    if (dr.p[0] ** 2 + dr.p[1] ** 2 > 1500 ** 2) rebase();
  }
  if (sim.state === "fly" || sim.state === "hold" || sim.state === "crash") placeCamera();
  // analogový signál slábne se vzdáleností od pilota
  if (sim.pilot && dr) {
    const dist = C.Cartesian3.distance(droneEcef(), sim.pilot);
    videoNoise = clamp((dist - 600) / 1800, 0, 1);
    sim.dist = dist;
  }
  updateAudio(dt);
  updateHud(inp);
  frames++;
  if (!$("dbg").hidden && now - dbgT > 250) { dbgT = now; showDbg(); }
  if (now - discT > 300 && sim.state === "fly") { discT = now; discover(); }
}
function showDbg() {
  const now = performance.now();
  if (now - fpsT > 1000) { fps = Math.round(frames * 1000 / (now - fpsT)); frames = 0; fpsT = now; }
  const t = tileset;
  $("dbg").textContent = "FPS " + fps + (t ?
    "\nDlaždice " + Math.round(t.totalMemoryUsageInBytes / 1048576) + " / " + Math.round(t.cacheBytes / 1048576) + " MB" +
    "\nSSE " + t.maximumScreenSpaceError + " / " + t.memoryAdjustedScreenSpaceError.toFixed(1) +
    "\nNačteno " + (t.tilesLoaded ? "vše" : "načítá se") : "\nbez dlaždic") +
    "\nOtáčky " + dr.om.map(o => Math.round(o * 30 / Math.PI / 100) / 10 + "k").join(" ") +
    "\nProp wash " + Math.round(dr.pw * 100) + " %" + "\nVítr " + (dr.wind ? Math.hypot(dr.wind[0], dr.wind[1]).toFixed(1) : 0) + " m/s";
}

// ---------- objevování ----------
function geo() { const c = C.Cartographic.fromCartesian(droneEcef()); return {lat:c.latitude / DEG, lon:c.longitude / DEG}; }
function dist(a, b) {
  const dLat = (b.lat - a.lat) * DEG, dLon = (b.lon - a.lon) * DEG;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * DEG) * Math.cos(b.lat * DEG) * Math.sin(dLon / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(x));
}
function bearing(a, b) {
  const y = Math.sin((b.lon - a.lon) * DEG) * Math.cos(b.lat * DEG);
  const x = Math.cos(a.lat * DEG) * Math.sin(b.lat * DEG) - Math.sin(a.lat * DEG) * Math.cos(b.lat * DEG) * Math.cos((b.lon - a.lon) * DEG);
  return Math.atan2(y, x);
}
let hintPlace = null;
function discover() {
  const me = geo();
  let best = null, bd = 30000;
  for (const p of PLACES) {
    const d = dist(me, p);
    if (!unlocked.has(p.id)) {
      if (d < 350) { unlock(p); continue; }
      if (d < bd) { bd = d; best = p; }
    }
  }
  hintPlace = best ? {p:best, d:bd} : null;
}
function unlock(p) { unlocked.add(p.id); store.set("unlocked", [...unlocked]); toast("Objeveno: " + p.name); refreshLabels(); }
let toastT = 0;
function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 2600); }
function refreshLabels() {
  if (!viewer) return;
  for (const l of labels) viewer.entities.remove(l);
  labels = PLACES.filter(p => unlocked.has(p.id)).map(p => viewer.entities.add({
    position:C.Cartesian3.fromDegrees(p.lon, p.lat, 70),
    label:{text:p.name, font:"600 18px Chakra Petch, sans-serif", fillColor:C.Color.fromCssColorString("#c6ff3d"), outlineColor:C.Color.BLACK, outlineWidth:3,
      style:C.LabelStyle.FILL_AND_OUTLINE, heightReference:tileset ? C.HeightReference.RELATIVE_TO_3D_TILE : C.HeightReference.RELATIVE_TO_GROUND,
      distanceDisplayCondition:new C.DistanceDisplayCondition(0, 6000), disableDepthTestDistance:Number.POSITIVE_INFINITY}
  }));
}

// ---------- OSD jako v Betaflightu ----------
const fmt = n => n.toLocaleString("cs-CZ", {maximumFractionDigits:2});
const mmss = s => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(Math.floor(s % 60)).padStart(2, "0");
function updateHud(inp) {
  const spd = Math.hypot(...dr.v) * 3.6, agl = sim.groundOk ? altitude() - sim.ground : null;
  const thr = (dr.om.reduce((a, b) => a + b, 0) / 4) / dr.wMax0;
  const modeTxt = S.mode === "angle" ? (S.assist ? "ANGL+ASIST" : "ANGL") : "ACRO";
  $("oTL").innerHTML = `<span class="k">${modeTxt}</span>${S.god ? "  GOD" : ""}\n${S.video === "analog" ? "ANALOG" : "DIGITAL"}`;
  $("oTC").textContent = (sim.state === "fly" ? "" : "DISARMED\n") + mmss(sim.flightT);
  const vc = dr.vCell, low = S.battery && vc < 3.5, crit = S.battery && vc < 3.3;
  $("oBL").innerHTML = `<span class="${crit ? "w blink" : low ? "w" : ""}">${(vc * dr.cells).toFixed(1)}V  ${vc.toFixed(2)}V/čl</span>\n${dr.amps.toFixed(1)}A  ${Math.round(dr.mAh)}mAh\nTHR ${Math.round(thr * 100)}%`;
  $("oBR").textContent = `${Math.round(spd)} km/h\n${agl == null ? "…" : Math.round(agl)} m`;
  $("oTR").textContent = `${unlocked.size}/${PLACES.length} míst\n${sim.dist != null ? (sim.dist > 1000 ? fmt(sim.dist / 1000) + " km" : Math.round(sim.dist) + " m") + " od pilota" : ""}`;
  let warn = "";
  if (crit) warn = "BATTERY CRITICAL"; else if (low) warn = "LOW BATTERY";
  if (dr.pw > 0.5) warn = (warn ? warn + "\n" : "") + "PROP WASH";
  if (S.video === "analog" && videoNoise > 0.6) warn = (warn ? warn + "\n" : "") + "SLABÝ SIGNÁL";
  $("warn").textContent = warn; $("warn").className = warn ? "blink w" : "w";
  drawHorizon();
  const m = $("msg");
  if (sim.state === "hold") m.innerHTML = "Připraveno<small>Pohni pákou nebo stiskni mezerník a leť</small>";
  else if (sim.state === "crash") m.innerHTML = esc(sim.crashMsg) + "<small>Stiskni R pro nový start</small>";
  else if (performance.now() - (sim.bumpT || 0) < 600) m.innerHTML = "Náraz!";
  else m.innerHTML = "";
  const hint = $("hint");
  if (hintPlace && sim.state === "fly") {
    const rel = bearing(geo(), hintPlace.p) - M.attitude(dr).heading;
    $("hArrow").style.transform = `rotate(${rel / DEG}deg)`;
    $("hTxt").textContent = "Neobjevené místo " + (hintPlace.d > 1000 ? fmt(hintPlace.d / 1000) + " km" : Math.round(hintPlace.d) + " m");
    hint.hidden = false;
  } else hint.hidden = true;
}
// umělý horizont jako v Betaflight OSD
function drawHorizon() {
  const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2;
  $("cross").setAttribute("d", `M${cx - 22} ${cy}h14M${cx + 8} ${cy}h14M${cx} ${cy - 6}v12`);
  const a = M.attitude(dr);
  const f = (W / 2) / Math.tan(S.fov * DEG / 2); // ohnisko kamery v pixelech
  const y = cy + Math.tan(clamp(S.camTilt * DEG - a.pitch, -1.3, 1.3)) * f, r = -a.roll, L = 150;
  const dx = Math.cos(r) * L, dy = Math.sin(r) * L;
  $("ahiL").setAttribute("d", `M${cx - dx} ${y - dy}L${cx - dx * 0.25} ${y - dy * 0.25}M${cx + dx * 0.25} ${y + dy * 0.25}L${cx + dx} ${y + dy}`);
}

// ---------- zvuk ----------
function initAudio() {
  if (ac) return;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    audio = new window.DroneAudio(ac);
    idbGet("motor").then(ab => { if (ab) audio.setSample(ab); });
  } catch (e) { ac = null; audio = null; }
}
function updateAudio(dt) {
  if (!audio || !dr) return;
  if (ac.state === "suspended") ac.resume().catch(() => {});
  const on = S.sound && $("menu").hidden && (sim.state === "fly" || sim.state === "hold");
  const hoverRpm = Math.sqrt(dr.m * M.G / 4 / dr.Tmax) * dr.wMax0 * 30 / Math.PI;
  audio.update(M.soundState(dr), {on, volume:S.vol, view:S.view, dist:sim.dist, dt, hoverRpm});
}
function idb() { return new Promise((res, rej) => { const r = indexedDB.open("mfpv", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbSet(k, v) { try { const db = await idb(); db.transaction("kv", "readwrite").objectStore("kv").put(v, k); } catch (e) {} }
async function idbGet(k) { try { const db = await idb(); return await new Promise(res => { const q = db.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); } catch (e) { return null; } }

// ---------- menu ----------
function toggleMenu() {
  if (sim.state === "loading") return;
  const open = $("menu").hidden;
  $("menu").hidden = !open;
  if (open) { buildPlaces(); buildSets(); buildPad(); buildBF(); if (dr && sim.enu) { const g = geo(); $("cPos").textContent = "Teď: " + g.lat.toFixed(4) + ", " + g.lon.toFixed(4); } }
  last = performance.now();
}
$("bMenu").addEventListener("click", toggleMenu);
$("bResume").addEventListener("click", toggleMenu);
$("bFull").addEventListener("click", () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} });
document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".tabs button").forEach(x => { x.setAttribute("aria-selected", x === b); $(x.dataset.t).hidden = x !== b; });
  if (b.dataset.t === "tBF") drawCurve();
}));
function buildPlaces() {
  const cities = [...new Set(PLACES.map(p => p.city))];
  $("pCount").textContent = "Objeveno " + unlocked.size + " z " + PLACES.length + " míst. Neobjevená místa najdeš letem, šipka tě navede.";
  $("placeList").innerHTML = cities.map(c => `<div class="city"><h3>${esc(c)}</h3><div class="places">` +
    PLACES.filter(p => p.city === c).map(p => unlocked.has(p.id) ? `<button data-id="${esc(p.id)}">${esc(p.name)}</button>` : `<button disabled>Neobjeveno</button>`).join("") + `</div></div>`).join("");
  $("placeList").querySelectorAll("button[data-id]").forEach(b => b.addEventListener("click", () => teleport(PLACES.find(p => p.id === b.dataset.id))));
}
$("fCoord").addEventListener("submit", e => {
  e.preventDefault();
  const m = $("iCoord").value.match(/(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)/);
  if (!m) { $("cPos").textContent = "Zadej šířku a délku, třeba 50.0875, 14.4213"; return; }
  const lat = +m[1], lon = +m[2];
  if (Math.abs(lat) > 85 || Math.abs(lon) > 180) { $("cPos").textContent = "Souřadnice mimo rozsah"; return; }
  teleport({lat, lon, offset:0});
});
const chk = (id, on, t) => `<div class="row"><input type="checkbox" id="${id}" ${on ? "checked" : ""}><label for="${id}">${t}</label></div>`;
function buildSets() {
  const presets = Object.entries(M.PRESETS).map(([k, p]) => `<option value="${k}" ${S.preset === k ? "selected" : ""}>${esc(p.name)}</option>`).join("") +
    `<option value="custom" ${S.preset === "custom" ? "selected" : ""}>Vlastní (hmotnost a tah níže)</option>`;
  $("setList").innerHTML =
    `<div class="fld"><span class="lbl">Režim letu</span><div class="row"><button data-m="angle" class="${S.mode === "angle" ? "pri" : ""}">Angle</button><button data-m="acro" class="${S.mode === "acro" ? "pri" : ""}">Acro</button></div></div>` +
    `<div class="fld"><label for="sPreset">Dron</label><select id="sPreset">${presets}</select></div>` +
    `<div class="fld"><span class="lbl">Simulace</span>${chk("sAssist", S.assist, "Asistence plynu v Angle")}${chk("sGod", S.god, "God mode: odraz místo havárie (G)")}${chk("sBat", S.battery, "Baterie se vybíjí a napětí klesá")}${chk("sTurb", S.turb, "Turbulence a nárazy větru")}${chk("sColl", S.coll, "Detekce kolizí")}</div>` +
    `<div class="fld"><label for="sVideo">Obraz</label><select id="sVideo"><option value="digital" ${S.video === "digital" ? "selected" : ""}>Digitální (DJI, Walksnail, HDZero)</option><option value="analog" ${S.video === "analog" ? "selected" : ""}>Analogový (šum, slábne s dálkou)</option></select></div>` +
    `<div class="fld"><label for="sView">Zvuk</label><select id="sView"><option value="fpv" ${S.view === "fpv" ? "selected" : ""}>Na dronu (jako ve videu z GoPro)</option><option value="pilot" ${S.view === "pilot" ? "selected" : ""}>Ze země, kde stojí pilot (Doppler)</option></select>${chk("sSound", S.sound, "Zvuk zapnutý")}</div>` +
    SETS.map(s => `<div class="fld"${s.drone && S.preset !== "custom" ? " hidden" : ""}><label for="s_${s.k}">${esc(s.t)} <span class="val" id="v_${s.k}">${fmt(S[s.k])}${s.u}</span></label><input type="range" id="s_${s.k}" min="${s.min}" max="${s.max}" step="${s.step}" value="${S[s.k]}"></div>`).join("") +
    `<div class="fld"><label for="sSample">Vlastní zvuk motoru (nahrávka drona při visení)</label><input type="file" id="sSample" accept="audio/*"><div class="row"><button id="sSampleOff">Syntetický zvuk</button><span class="small" id="sSampleTxt">${audio && audio.src ? "Používá se nahrávka" : "Používá se syntetický zvuk"}</span></div></div>` +
    `<div class="fld"><span class="lbl">Postup</span><button id="sReset">Vymazat objevená místa</button></div>`;
  $("setList").querySelectorAll("button[data-m]").forEach(b => b.addEventListener("click", () => setMode(b.dataset.m)));
  const bind = (id, key, after) => $(id).addEventListener("change", e => { S[key] = e.target.type === "checkbox" ? e.target.checked : e.target.value; saveS(); if (after) after(); });
  bind("sAssist", "assist"); bind("sGod", "god"); bind("sBat", "battery"); bind("sTurb", "turb"); bind("sSound", "sound");
  bind("sColl", "coll", () => { if (!S.coll) sim.groundOk = false; });
  bind("sVideo", "video"); bind("sView", "view");
  bind("sPreset", "preset", () => { swapDrone(); buildSets(); });
  SETS.forEach(s => $("s_" + s.k).addEventListener("input", e => {
    S[s.k] = +e.target.value; $("v_" + s.k).textContent = fmt(S[s.k]) + s.u; saveS(); applySettings();
    if (s.drone) swapDrone();
  }));
  $("sSample").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0]; if (!f || !audio) return;
    const ab = await f.arrayBuffer();
    const ok = await audio.setSample(ab);
    $("sSampleTxt").textContent = ok ? "Používá se nahrávka: " + f.name : "Soubor se nepodařilo přehrát";
    if (ok) idbSet("motor", ab);
  });
  $("sSampleOff").addEventListener("click", () => { if (audio) audio.clearSample(); idbSet("motor", null); $("sSampleTxt").textContent = "Používá se syntetický zvuk"; });
  $("sReset").addEventListener("click", e => {
    if (e.target.dataset.sure) { unlocked = new Set(PLACES.filter(p => p.start).map(p => p.id)); store.set("unlocked", [...unlocked]); refreshLabels(); e.target.textContent = "Vymazáno"; }
    else { e.target.dataset.sure = 1; e.target.textContent = "Opravdu? Klikni znovu"; }
  });
}
// výměna dronu za letu: zachová polohu, rychlost a natočení
function swapDrone() {
  if (!dr) return;
  const keep = {p:dr.p, v:dr.v, q:dr.q, w:dr.w};
  dr = M.makeDrone(droneParams());
  Object.assign(dr, keep);
}
function applySettings() {
  if (!scene) return;
  scene.camera.frustum.fov = S.fov * DEG;
  if (tileset) {
    tileset.maximumScreenSpaceError = S.quality;
    tileset.cacheBytes = S.mem * 1048576;
    tileset.maximumCacheOverflowBytes = S.mem * 1048576;
  }
}

// ---------- Betaflight ----------
const AX = [["roll", "Roll"], ["pitch", "Pitch"], ["yaw", "Yaw"]];
const RATE_PRESETS = {
  def:{t:"ACTUAL", r:{roll:{rc:7, sr:67, ex:0}, pitch:{rc:7, sr:67, ex:0}, yaw:{rc:7, sr:67, ex:0}}},
  free:{t:"ACTUAL", r:{roll:{rc:10, sr:75, ex:35}, pitch:{rc:10, sr:75, ex:35}, yaw:{rc:10, sr:55, ex:20}}},
  race:{t:"ACTUAL", r:{roll:{rc:30, sr:70, ex:20}, pitch:{rc:30, sr:70, ex:20}, yaw:{rc:25, sr:50, ex:10}}},
  cine:{t:"ACTUAL", r:{roll:{rc:4, sr:35, ex:30}, pitch:{rc:4, sr:35, ex:30}, yaw:{rc:3, sr:20, ex:20}}},
  legacy:{t:"BETAFLIGHT", r:{roll:{rc:100, sr:70, ex:0}, pitch:{rc:100, sr:70, ex:0}, yaw:{rc:100, sr:70, ex:0}}}
};
// jak Betaflight Configurator zobrazuje hodnoty: Actual = 70 / 670 / 0.00, Betaflight = 1.00 / 0.70 / 0.00
const RV = {
  ACTUAL:{h:["Center °/s", "Max rate °/s", "Expo"], show:[v => v * 10, v => v * 10, v => v / 100], save:[v => v / 10, v => v / 10, v => v * 100], step:[10, 10, 0.01]},
  BETAFLIGHT:{h:["RC Rate", "Super Rate", "RC Expo"], show:[v => v / 100, v => v / 100, v => v / 100], save:[v => v * 100, v => v * 100, v => v * 100], step:[0.01, 0.01, 0.01]},
  KISS:{h:["RC Rate", "Rate", "RC Curve"], show:[v => v / 100, v => v / 100, v => v / 100], save:[v => v * 100, v => v * 100, v => v * 100], step:[0.01, 0.01, 0.01]}
};
const KEYS3 = ["rc", "sr", "ex"];
const r2 = v => Math.round(v * 100) / 100;
function buildBF() {
  const bf = S.bf, rv = RV[bf.ratesType] || RV.ACTUAL;
  $("bfType").value = bf.ratesType;
  ["hRc", "hSr", "hEx"].forEach((id, i) => $(id).textContent = rv.h[i]);
  $("bfRates").innerHTML = AX.map(([a, t]) => `<tr><td>${t}</td>` + KEYS3.map((kk, i) =>
    `<td><input type="number" data-a="${a}" data-k="${kk}" data-i="${i}" step="${rv.step[i]}" value="${r2(rv.show[i](bf.rates[a][kk]))}"></td>`).join("") +
    `<td class="maxr" id="mx_${a}">${Math.round(M.bfRate(1, bf.rates[a], bf.ratesType))}</td></tr>`).join("");
  $("bfPid").innerHTML = AX.map(([a, t]) => `<tr><td>${t}</td>` + ["p", "i", "d", "f"].map(kk =>
    `<td><input type="number" data-pa="${a}" data-pk="${kk}" step="1" min="0" max="250" value="${bf.pid[a][kk]}"></td>`).join("") + `</tr>`).join("");
  const thr = [["thrMid", "Throttle MID (thr_mid)", 0.01, 100], ["thrExpo", "Throttle EXPO (thr_expo)", 0.01, 100], ["thrLimit", "Throttle limit %", 1, 1], ["idle", "Motor idle % (dshot_idle_value)", 0.1, 1], ["angleLimit", "Angle limit ° (angle_limit)", 1, 1]];
  $("bfThr").innerHTML = thr.map(([kk, t, st, div]) => `<tr><td>${t}</td><td><input type="number" data-tk="${kk}" data-div="${div}" step="${st}" value="${r2(bf[kk] / div)}"></td></tr>`).join("");
  $("bfRates").querySelectorAll("input").forEach(inp => inp.addEventListener("input", () => {
    const v = parseFloat(inp.value); if (!Number.isFinite(v)) return;
    S.bf.rates[inp.dataset.a][inp.dataset.k] = rv.save[+inp.dataset.i](v);
    $("mx_" + inp.dataset.a).textContent = Math.round(M.bfRate(1, S.bf.rates[inp.dataset.a], S.bf.ratesType));
    saveS(); drawCurve();
  }));
  $("bfPid").querySelectorAll("input").forEach(inp => inp.addEventListener("input", () => {
    const v = parseFloat(inp.value); if (!Number.isFinite(v)) return;
    S.bf.pid[inp.dataset.pa][inp.dataset.pk] = clamp(v, 0, 250); saveS();
  }));
  $("bfThr").querySelectorAll("input").forEach(inp => inp.addEventListener("input", () => {
    const v = parseFloat(inp.value); if (!Number.isFinite(v)) return;
    S.bf[inp.dataset.tk] = v * +inp.dataset.div; saveS();
  }));
  drawCurve();
}
$("bfType").addEventListener("change", e => { S.bf.ratesType = e.target.value; saveS(); buildBF(); });
$("bfPreset").addEventListener("change", e => {
  const p = RATE_PRESETS[e.target.value]; if (!p) return;
  S.bf.ratesType = p.t; S.bf.rates = clone(p.r); saveS(); buildBF(); e.target.value = "";
});
$("bfLoad").addEventListener("click", () => {
  const txt = $("bfCli").value;
  const {bf, found} = M.parseBetaflight(txt, S.bf);
  if (!found) { $("bfMsg").textContent = "Ve výpisu jsem nenašel žádné hodnoty. Vlož výstup příkazu diff all."; return; }
  S.bf = bf; saveS(); buildBF();
  $("bfMsg").textContent = "Načteno " + found + " hodnot z Betaflightu. Rates typ " + bf.ratesType + ".";
});
$("bfCopy").addEventListener("click", async () => {
  const bf = S.bf, L = ["# MFPV Simulator: rates a PID", "rateprofile 0", "set rates_type = " + bf.ratesType];
  for (const [a] of AX) L.push(`set ${a}_rc_rate = ${Math.round(bf.rates[a].rc)}`, `set ${a}_srate = ${Math.round(bf.rates[a].sr)}`, `set ${a}_expo = ${Math.round(bf.rates[a].ex)}`);
  L.push(`set thr_mid = ${Math.round(bf.thrMid)}`, `set thr_expo = ${Math.round(bf.thrExpo)}`, `set throttle_limit_percent = ${Math.round(bf.thrLimit)}`, "profile 0");
  for (const [a] of AX) for (const kk of ["p", "i", "d", "f"]) L.push(`set ${kk}_${a} = ${Math.round(bf.pid[a][kk])}`);
  L.push(`set angle_limit = ${Math.round(bf.angleLimit)}`, "save");
  const txt = L.join("\n");
  $("bfCli").value = txt;
  try { await navigator.clipboard.writeText(txt); $("bfMsg").textContent = "Zkopírováno do schránky. V Betaflight CLI to vlož a potvrď."; }
  catch (e) { $("bfMsg").textContent = "Text je v poli výše, zkopíruj ho ručně."; }
});
$("bfReset").addEventListener("click", () => { S.bf = clone(M.BF_DEFAULT); saveS(); buildBF(); $("bfMsg").textContent = "Vráceno na výchozí hodnoty Betaflightu 4.5."; });
// graf rates jako v Configuratoru
function drawCurve() {
  const cv = $("bfCurve"); if (!cv || $("tBF").hidden) return;
  const W = cv.clientWidth, H = cv.clientHeight, dpr = devicePixelRatio || 1;
  cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext("2d"); g.scale(dpr, dpr);
  const max = Math.max(200, ...AX.map(([a]) => M.bfRate(1, S.bf.rates[a], S.bf.ratesType)));
  const top = Math.ceil(max / 200) * 200, pl = 46, pb = 26, pw = W - pl - 12, ph = H - pb - 12;
  g.font = "12px Chakra Petch, sans-serif"; g.fillStyle = "#a9b3ad"; g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1;
  for (let v = 0; v <= top; v += 200) { const y = 12 + ph - v / top * ph; g.beginPath(); g.moveTo(pl, y); g.lineTo(pl + pw, y); g.stroke(); g.fillText(v + "", 6, y + 4); }
  for (let x = 0; x <= 1; x += 0.25) { const px = pl + x * pw; g.fillText(Math.round(x * 100) + " %", px - 12, H - 6); }
  const col = {roll:"#ff6b5a", pitch:"#c6ff3d", yaw:"#5ab8ff"};
  for (const [a] of AX) {
    g.strokeStyle = col[a]; g.lineWidth = 2.5; g.beginPath();
    for (let i = 0; i <= 100; i++) { const x = i / 100, y = 12 + ph - M.bfRate(x, S.bf.rates[a], S.bf.ratesType) / top * ph; i ? g.lineTo(pl + x * pw, y) : g.moveTo(pl + x * pw, y); }
    g.stroke();
  }
  // poloha páky živě
  const sx = Math.abs(lastInp.roll);
  g.fillStyle = "#fff"; g.beginPath(); g.arc(pl + sx * pw, 12 + ph - M.bfRate(sx, S.bf.rates.roll, S.bf.ratesType) / top * ph, 4, 0, 7); g.fill();
}
addEventListener("resize", drawCurve);

// ---------- ovladač ----------
const CH = [["thr", "Plyn"], ["yaw", "Otáčení"], ["pitch", "Klopení"], ["roll", "Náklon"]];
function buildPad() {
  const n = Math.max(8, pad ? pad.axes.length : 0);
  $("iPadType").value = S.pad.type;
  $("padMap").innerHTML = CH.map(([c, t]) => `<tr><td>${t}</td><td><select id="pa_${c}" style="width:110px">${Array.from({length:n}, (_, i) => `<option value="${i}" ${S.pad[c].a === i ? "selected" : ""}>Osa ${i}</option>`).join("")}</select></td>` +
    `<td><input type="checkbox" id="pi_${c}" ${S.pad[c].i ? "checked" : ""}></td><td><div class="bar"><i id="pb_${c}"></i></div></td></tr>`).join("");
  CH.forEach(([c]) => {
    $("pa_" + c).addEventListener("change", e => { S.pad[c].a = +e.target.value; saveS(); });
    $("pi_" + c).addEventListener("change", e => { S.pad[c].i = e.target.checked; saveS(); });
  });
}
$("iPadType").addEventListener("change", e => { S.pad.type = e.target.value; saveS(); });
function setBar(el, v) { if (!el) return; el.style.left = (v < 0 ? 50 + v * 50 : 50) + "%"; el.style.width = Math.abs(v) * 50 + "%"; }
// průvodce: pozná osu a směr podle toho, kterou pákou hráč pohne
const WIZ = [["thr", "Plyn (levá páka) dej úplně nahoru"], ["roll", "Pravou páku dej doprava"], ["pitch", "Pravou páku dej nahoru"], ["yaw", "Levou páku dej doprava"]];
let wiz = null;
$("bWiz").addEventListener("click", () => {
  if (!pad) { $("wizTxt").textContent = "Nejdřív připoj ovladač a pohni pákou."; return; }
  wiz = {i:-1, t0:performance.now(), base:null, wait:false, map:{}};
});
function runWiz() {
  if (!wiz) return;
  const out = $("wizTxt");
  if (!pad) { out.textContent = "Ovladač se odpojil."; wiz = null; return; }
  const ax = [...pad.axes], now = performance.now();
  if (wiz.i < 0) {
    const left = Math.ceil((wiz.t0 + 3000 - now) / 1000);
    if (left > 0) { out.textContent = "Páky na střed, plyn úplně dolů… " + left; return; }
    wiz.base = ax; wiz.i = 0;
  }
  const d = j => (ax[j] ?? 0) - (wiz.base[j] ?? 0);
  if (wiz.wait) {
    if (ax.every((v, j) => Math.abs(d(j)) < 0.3)) { wiz.wait = false; wiz.i++; }
    else { out.textContent = "Vrať páky zpět"; return; }
  }
  if (wiz.i >= WIZ.length) {
    const t = wiz.map.thr;
    S.pad = Object.assign({}, S.pad, wiz.map, {type:Math.abs(wiz.base[t.a] ?? 0) > 0.8 ? "rc" : "spring"});
    saveS(); buildPad(); padActive = true;
    out.textContent = "Hotovo, ovladač je nastavený"; wiz = null; return;
  }
  const [ch, txt] = WIZ[wiz.i];
  out.textContent = (wiz.i + 1) + "/4: " + txt;
  const used = new Set(Object.values(wiz.map).map(m => m.a));
  let best = -1, bv = 0.6;
  ax.forEach((v, j) => { if (!used.has(j) && Math.abs(d(j)) > bv) { bv = Math.abs(d(j)); best = j; } });
  if (best >= 0) { wiz.map[ch] = {a:best, i:d(best) < 0}; wiz.wait = true; }
}
let curveT = 0;
function updatePadUI() {
  if (!$("tBF").hidden && performance.now() - curveT > 100) { curveT = performance.now(); drawCurve(); }
  if ($("tPad").hidden) return;
  runWiz();
  $("padName").textContent = pad ? "Připojeno: " + pad.id : "Ovladač nenalezen. Připoj ho a pohni pákou.";
  CH.forEach(([c]) => setBar($("pb_" + c), padAxis(c)));
  $("padAxes").innerHTML = pad ? pad.axes.map((v, i) => `Osa ${i}: <span class="val" style="float:none">${v.toFixed(2)}</span>`).join(" &nbsp; ") : "";
}
// testy a ladění
window.__mfpv = {sim, S, get dr() { return dr; }, altitude:() => altitude()};
}
