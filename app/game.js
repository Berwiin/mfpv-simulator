// MFPV Simulator: herní smyčka, Cesium, ovládání, OSD a menu.
{
const C = window.Cesium, M = window.MFPV, I = window.I18N, NAT = window.mfpvNative;
const $ = id => document.getElementById(id);
const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const store = {
  get(k, d) { try { const v = localStorage.getItem("mfpv_" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("mfpv_" + k, JSON.stringify(v)); } catch (e) {} }
};

// ---------- jazyk ----------
let LANG = store.get("lang", I.detect());
if (!I.langs.includes(LANG)) LANG = "en";
const t = (k, v) => I.t(LANG, k, v);
const LI = () => I.langs.indexOf(LANG);

// ---------- místa (názvy v pořadí jazyků: cs, en, de, sk, pl, fr, es, it) ----------
const CITY = {
  praha:["Praha","Prague","Prag","Praha","Praga","Prague","Praga","Praga"],
  paris:["Paříž","Paris","Paris","Paríž","Paryż","Paris","París","Parigi"],
  london:["Londýn","London","London","Londýn","Londyn","Londres","Londres","Londra"],
  ny:["New York","New York","New York","New York","Nowy Jork","New York","Nueva York","New York"],
  rome:["Řím","Rome","Rom","Rím","Rzym","Rome","Roma","Roma"],
  dubai:["Dubaj","Dubai","Dubai","Dubaj","Dubaj","Dubaï","Dubái","Dubai"],
  rio:["Rio de Janeiro","Rio de Janeiro","Rio de Janeiro","Rio de Janeiro","Rio de Janeiro","Rio de Janeiro","Río de Janeiro","Rio de Janeiro"],
  sydney:["Sydney","Sydney","Sydney","Sydney","Sydney","Sydney","Sídney","Sydney"],
  nature:["Příroda","Nature","Natur","Príroda","Przyroda","Nature","Naturaleza","Natura"]
};
const P = (id, c, lat, lon, n, x) => Object.assign({id, c, lat, lon, n}, x || {});
const PLACES = [
  P("karluv","praha",50.0865,14.4114,["Karlův most","Charles Bridge","Karlsbrücke","Karlov most","Most Karola","Pont Charles","Puente de Carlos","Ponte Carlo"],{start:true}),
  P("hrad","praha",50.0909,14.4005,["Pražský hrad","Prague Castle","Prager Burg","Pražský hrad","Zamek Praski","Château de Prague","Castillo de Praga","Castello di Praga"]),
  P("orloj","praha",50.0875,14.4213,["Staroměstské náměstí","Old Town Square","Altstädter Ring","Staromestské námestie","Rynek Staromiejski","Place de la Vieille-Ville","Plaza de la Ciudad Vieja","Piazza della Città Vecchia"]),
  P("petrin","praha",50.0836,14.3951,["Petřínská rozhledna","Petřín Lookout Tower","Aussichtsturm Petřín","Petřínska rozhľadňa","Wieża widokowa Petřín","Tour de Petřín","Torre de Petřín","Torre di Petřín"]),
  P("tancici","praha",50.0755,14.4141,["Tančící dům","Dancing House","Tanzendes Haus","Tancujúci dom","Tańczący Dom","Maison dansante","Casa Danzante","Casa Danzante"]),
  P("muzeum","praha",50.0790,14.4307,["Národní muzeum","National Museum","Nationalmuseum","Národné múzeum","Muzeum Narodowe","Musée national","Museo Nacional","Museo Nazionale"]),
  P("vysehrad","praha",50.0645,14.4180,["Vyšehrad","Vyšehrad","Vyšehrad","Vyšehrad","Wyszehrad","Vyšehrad","Vyšehrad","Vyšehrad"]),
  P("zizkov","praha",50.0809,14.4510,["Žižkovská věž","Žižkov Tower","Fernsehturm Žižkov","Žižkovská veža","Wieża telewizyjna Žižkov","Tour de Žižkov","Torre de Žižkov","Torre di Žižkov"]),
  P("letiste","praha",50.1008,14.2600,["Letiště Václava Havla","Václav Havel Airport","Flughafen Václav Havel","Letisko Václava Havla","Lotnisko Václava Havla","Aéroport Václav-Havel","Aeropuerto Václav Havel","Aeroporto Václav Havel"]),
  P("eiffel","paris",48.8584,2.2945,["Eiffelova věž","Eiffel Tower","Eiffelturm","Eiffelova veža","Wieża Eiffla","Tour Eiffel","Torre Eiffel","Torre Eiffel"],{start:true}),
  P("arc","paris",48.8738,2.2950,["Vítězný oblouk","Arc de Triomphe","Triumphbogen","Víťazný oblúk","Łuk Triumfalny","Arc de Triomphe","Arco de Triunfo","Arco di Trionfo"]),
  P("louvre","paris",48.8606,2.3376,["Louvre","Louvre","Louvre","Louvre","Luwr","Louvre","Louvre","Louvre"]),
  P("notre","paris",48.8530,2.3499,["Notre Dame","Notre Dame","Notre-Dame","Notre Dame","Notre-Dame","Notre-Dame","Notre Dame","Notre-Dame"]),
  P("sacre","paris",48.8867,2.3431,["Sacré Cœur","Sacré-Cœur","Sacré-Cœur","Sacré Cœur","Sacré-Cœur","Sacré-Cœur","Sacré-Cœur","Sacré-Cœur"]),
  P("tower","london",51.5055,-0.0754,["Tower Bridge","Tower Bridge","Tower Bridge","Tower Bridge","Tower Bridge","Tower Bridge","Puente de la Torre","Tower Bridge"],{start:true}),
  P("bigben","london",51.5007,-0.1246,["Big Ben","Big Ben","Big Ben","Big Ben","Big Ben","Big Ben","Big Ben","Big Ben"]),
  P("eye","london",51.5033,-0.1196,["London Eye","London Eye","London Eye","London Eye","London Eye","London Eye","London Eye","London Eye"]),
  P("liberty","ny",40.6892,-74.0445,["Socha svobody","Statue of Liberty","Freiheitsstatue","Socha slobody","Statua Wolności","Statue de la Liberté","Estatua de la Libertad","Statua della Libertà"],{start:true}),
  P("wtc","ny",40.7127,-74.0134,["One World Trade Center","One World Trade Center","One World Trade Center","One World Trade Center","One World Trade Center","One World Trade Center","One World Trade Center","One World Trade Center"]),
  P("brooklyn","ny",40.7061,-73.9969,["Brooklynský most","Brooklyn Bridge","Brooklyn Bridge","Brooklynský most","Most Brookliński","Pont de Brooklyn","Puente de Brooklyn","Ponte di Brooklyn"]),
  P("empire","ny",40.7484,-73.9857,["Empire State Building","Empire State Building","Empire State Building","Empire State Building","Empire State Building","Empire State Building","Empire State Building","Empire State Building"]),
  P("central","ny",40.7740,-73.9708,["Central Park","Central Park","Central Park","Central Park","Central Park","Central Park","Central Park","Central Park"]),
  P("colosseo","rome",41.8902,12.4922,["Koloseum","Colosseum","Kolosseum","Koloseum","Koloseum","Colisée","Coliseo","Colosseo"],{start:true}),
  P("pantheon","rome",41.8986,12.4769,["Pantheon","Pantheon","Pantheon","Panteón","Panteon","Panthéon","Panteón","Pantheon"]),
  P("petr","rome",41.9022,12.4539,["Bazilika sv. Petra","St. Peter's Basilica","Petersdom","Bazilika sv. Petra","Bazylika św. Piotra","Basilique Saint-Pierre","Basílica de San Pedro","Basilica di San Pietro"]),
  P("burj","dubai",25.1972,55.2744,["Burdž Chalífa","Burj Khalifa","Burj Khalifa","Burdž Chalífa","Burdż Chalifa","Burj Khalifa","Burj Khalifa","Burj Khalifa"],{start:true}),
  P("cristo","rio",-22.9519,-43.2105,["Kristus Spasitel","Christ the Redeemer","Cristo Redentor","Kristus Spasiteľ","Chrystus Zbawiciel","Christ Rédempteur","Cristo Redentor","Cristo Redentore"],{e:700, start:true}),
  P("opera","sydney",-33.8568,151.2153,["Opera v Sydney","Sydney Opera House","Opernhaus Sydney","Opera v Sydney","Opera w Sydney","Opéra de Sydney","Ópera de Sídney","Teatro dell'Opera di Sydney"],{start:true}),
  P("matter","nature",45.9763,7.6586,["Matterhorn","Matterhorn","Matterhorn","Matterhorn","Matterhorn","Cervin","Cervino","Cervino"],{e:4000, start:true}),
  P("canyon","nature",36.0617,-112.1077,["Grand Canyon","Grand Canyon","Grand Canyon","Grand Canyon","Wielki Kanion","Grand Canyon","Gran Cañón","Grand Canyon"],{e:2150, start:true})
];
const pname = p => p.n ? (p.n[LI()] || p.n[1]) : (p.label || "");
const pcity = c => (CITY[c] || [c])[LI()] || CITY[c][1];
let unlocked = new Set(store.get("unlocked", PLACES.filter(p => p.start).map(p => p.id)));

// ---------- nastavení ----------
const ACTS = ["reset", "unstuck", "wpSave", "wpLoad", "god", "mode", "angle", "acro", "video", "menu"];
const DEF_BINDS = {reset:{pad:{t:"b", i:1}, key:"KeyR"}, unstuck:{pad:null, key:"KeyU"}, wpSave:{pad:null, key:"KeyQ"}, wpLoad:{pad:null, key:"KeyE"},
  god:{pad:null, key:"KeyG"}, mode:{pad:{t:"b", i:3}, key:null}, angle:{pad:null, key:"Digit1"}, acro:{pad:null, key:"Digit2"},
  video:{pad:null, key:"KeyV"}, menu:{pad:{t:"b", i:9}, key:null}};
const DEF = {v:2, src:"google", area:900, mode:"angle", assist:true, god:true, coll:true, preset:"heavy", mass:1.5, twr:5.5,
  battery:false, units:"metric", wind:3, windDir:250, turb:true, camTilt:20, fov:110, video:"digital", sound:true, vol:0.6, view:"fpv",
  quality:16, farLod:24, farKm:40, mem:3072, res:100, skipLod:true, updAuto:true,
  pad:{type:"rc", thr:{a:2, i:false}, yaw:{a:3, i:false}, pitch:{a:1, i:false}, roll:{a:0, i:false}, cal:{}},
  binds:clone(DEF_BINDS), bf:clone(M.BF_DEFAULT)};
const saved = store.get("settings", {});
const S = Object.assign(clone(DEF), saved);
S.pad = Object.assign(clone(DEF.pad), S.pad || {}); S.pad.cal = S.pad.cal || {};
S.bf = Object.assign(clone(M.BF_DEFAULT), S.bf || {});
S.binds = Object.assign(clone(DEF_BINDS), S.binds || {});
if (!saved.v || saved.v < 2) { // verze 1.2: neomezená baterie, měkčí rates, silnější těžký dron
  S.battery = false; S.bf.rates = clone(M.BF_DEFAULT.rates); S.bf.angleLimit = M.BF_DEFAULT.angleLimit;
  if (S.preset === "heavy") S.twr = 5.5;
  if (saved.mem && saved.mem < 3072) S.mem = 3072;
  if (!saved.pad || saved.pad.type === "spring") Object.assign(S.pad, {type:"spring", thr:{a:1, i:true}, yaw:{a:0, i:false}, pitch:{a:3, i:true}, roll:{a:2, i:false}});
  const oldKey = store.get("key", "");
  if (oldKey) { store.set(/^eyJ/.test(oldKey) ? "key_ion" : "key_google", oldKey); S.src = /^eyJ/.test(oldKey) ? "ion" : "google"; }
  S.v = 2;
}
const saveS = () => store.set("settings", S);
saveS();
const U = () => S.units === "imperial" ? {spd:2.23694, su:"mph", len:3.28084, lu:"ft", far:0.621371, fu:"mi"} : {spd:3.6, su:"km/h", len:1, lu:"m", far:1, fu:"km"};

let viewer = null, scene = null, tileset = null, labels = [], video = null, audio = null, ac = null, curCfg = null;
let dr = null; // dron (fyzika)
const sim = {state:"off", enu:null, rot:null, h0:0, ground:0, groundOk:false, wallHit:null, spawn:null, kbThr:0, crashMsg:"",
  pilot:null, flightT:0, safe:null};
const droneParams = () => S.preset === "custom" ? {mass:S.mass, twr:S.twr, cells:6} : Object.assign({}, M.PRESETS[S.preset] || M.PRESETS.heavy, S.preset === "heavy" ? {twr:5.5} : {});
const cfg = () => ({mode:S.mode, assist:S.assist, bf:S.bf});
const menuOpen = () => !$("menu").hidden;
let menuMode = "main";

// ---------- překlad stránky ----------
function applyLang() {
  document.documentElement.lang = LANG; $("iLang").value = LANG;
  document.querySelectorAll("[data-i18n]").forEach(el => { const v = t(el.dataset.i18n); if (v) el.textContent = v; });
  document.querySelectorAll("[data-i18n-html]").forEach(el => { const v = t(el.dataset.i18nHtml); if (v) el.innerHTML = v; });
  document.querySelectorAll("[data-i18n-title]").forEach(el => { const v = t(el.dataset.i18nTitle); if (v) { el.title = v; el.setAttribute("aria-label", v); } });
  // Ko-fi: čeština má český banner, ostatní jazyky anglický
  const cz = LANG === "cs";
  $("kofiImg").src = cz ? "kofi.svg" : "kofi-en.svg";
  $("kofiImg").alt = cz ? "Tenhle projekt běží na kávě. Podpoř ho na Ko-fi, ko-fi.com/martinfilip" : "This project runs on coffee. Support it on Ko-fi, ko-fi.com/martinfilip";
  $("kofiBtn").src = cz ? "kofi-button.svg" : "kofi-button-en.svg";
  $("kofiBtn").alt = cz ? "Podpoř mě na Ko-fi" : "Support me on Ko-fi";
  fillStart(); setSrc(S.src); buildKeys();
  if (menuOpen()) { buildSets(); buildPad(); buildBF(); if (menuMode === "game") buildPlaces(); }
  refreshLabels();
}
$("iLang").innerHTML = I.langs.map(l => `<option value="${l}">${esc(I.names[l])}</option>`).join("");
$("iLang").value = LANG;
$("iLang").addEventListener("change", e => { LANG = e.target.value; store.set("lang", LANG); applyLang(); });

// ---------- hlavní menu: zdroj map a start ----------
const iPlace = $("iPlace");
function fillStart() {
  const cur = iPlace.value || store.get("lastPlace", "karluv");
  iPlace.innerHTML = PLACES.filter(p => unlocked.has(p.id)).map(p => `<option value="${esc(p.id)}">${esc(pcity(p.c))}: ${esc(pname(p))}</option>`).join("");
  if (unlocked.has(cur)) iPlace.value = cur;
}
function setSrc(src) {
  S.src = src; saveS();
  document.querySelectorAll(".src").forEach(b => b.setAttribute("aria-pressed", b.dataset.src === src));
  $("tutGoogle").hidden = src !== "google"; $("tutIon").hidden = src !== "ion";
  $("lKey").textContent = src === "google" ? t("keyGoogle") : t("keyIon");
  $("iKey").placeholder = src === "google" ? "AIza…" : "eyJ…";
  $("iKey").value = store.get("key_" + src, "");
}
document.querySelectorAll(".src").forEach(b => b.addEventListener("click", () => setSrc(b.dataset.src)));
$("iArea").value = String(S.area);
$("iArea").addEventListener("change", e => { S.area = +e.target.value; saveS(); });
$("fStart").addEventListener("submit", e => {
  e.preventDefault();
  const key = $("iKey").value.trim();
  if (!key) { $("eStart").textContent = S.src === "google" ? t("errNoKeyGoogle") : t("errNoKeyIon"); return; }
  if (S.src === "google" && /^eyJ/.test(key)) { $("eStart").textContent = t("errLooksIon"); return; }
  if (S.src === "ion" && /^AIza/.test(key)) { $("eStart").textContent = t("errLooksGoogle"); return; }
  store.set("key_" + S.src, $("iRemember").checked ? key : "");
  start({demo:false, src:S.src, key});
});
$("bDemo").addEventListener("click", () => start({demo:true}));

function destroyViewer() {
  if (!viewer) return;
  try { viewer.destroy(); } catch (e) {}
  viewer = null; scene = null; tileset = null; labels = []; video = null; curCfg = null;
}
async function createViewer(c) {
  C.RequestScheduler.requestsByServer["tile.googleapis.com:443"] = 24; // HTTP/2, víc souběžných stahování
  viewer = new C.Viewer("cesium", {animation:false, timeline:false, baseLayerPicker:false, geocoder:false, homeButton:false,
    sceneModePicker:false, navigationHelpButton:false, fullscreenButton:false, infoBox:false, selectionIndicator:false,
    baseLayer: c.demo ? new C.ImageryLayer(new C.GridImageryProvider({cells:4, color:C.Color.fromCssColorString("#d9ffb0").withAlpha(0.5), backgroundColor:C.Color.fromCssColorString("#2d4a2a")})) : false,
    globe: c.demo ? new C.Globe(C.Ellipsoid.WGS84) : false, msaaSamples:1,
    contextOptions:{webgl:{powerPreference:"high-performance", alpha:false, antialias:false}}});
  scene = viewer.scene;
  scene.screenSpaceCameraController.enableInputs = false;
  scene.camera.frustum.near = 0.1;
  if (c.demo) scene.globe.baseColor = C.Color.fromCssColorString("#2d4a2a");
  // modrá obloha i bez glóbu, opar zakryje vzdálené hrubé dlaždice
  scene.skyAtmosphere.show = true;
  scene.skyAtmosphere.perFragmentAtmosphere = true;
  if (scene.skyBox) scene.skyBox.show = false;
  scene.backgroundColor = C.Color.fromCssColorString("#a9c8e6");
  scene.fog.enabled = true;
  viewer.clock.shouldAnimate = false;
  if (!c.demo) {
    const ion = c.src === "ion";
    if (ion) C.Ion.defaultAccessToken = c.key;
    tileset = await C.createGooglePhotorealistic3DTileset(ion ? {onlyUsingWithGoogleGeocoder:true} : {key:c.key, onlyUsingWithGoogleGeocoder:true}, tilesetOptions());
    scene.primitives.add(tileset);
    tileset.loadProgress.addEventListener((pending, processing) => { load.pending = pending + processing; if (load.active) load.maxPending = Math.max(load.maxPending, load.pending); });
  }
  setupVideo();
  applySettings();
  scene.preUpdate.addEventListener(tick);
  scene.postRender.addEventListener(probe);
  curCfg = c;
}
// LOD: blízko plný detail, v dálce menší (dynamicScreenSpaceError), nejdřív to, kam se díváš (foveated)
function tilesetOptions() {
  return {showCreditsOnScreen:true, maximumScreenSpaceError:S.quality, cacheBytes:S.mem * 1048576, maximumCacheOverflowBytes:S.mem * 1048576,
    dynamicScreenSpaceError:S.farLod > 0, dynamicScreenSpaceErrorDensity:2.0e-4, dynamicScreenSpaceErrorFactor:S.farLod, dynamicScreenSpaceErrorHeightFalloff:0.25,
    foveatedScreenSpaceError:true, foveatedConeSize:0.3, foveatedMinimumScreenSpaceErrorRelaxation:0, foveatedTimeDelay:0.1,
    cullRequestsWhileMoving:true, cullRequestsWhileMovingMultiplier:20, progressiveResolutionHeightFraction:0.3,
    skipLevelOfDetail:S.skipLod, baseScreenSpaceError:1024, skipScreenSpaceErrorFactor:16, skipLevels:1,
    immediatelyLoadDesiredLevelOfDetail:false, loadSiblings:false, preloadWhenHidden:true, preferLeaves:false};
}
async function start(c) {
  $("eStart").textContent = "";
  if (!C) { $("eStart").textContent = t("errCesium"); return; }
  initAudio();
  const same = viewer && curCfg && curCfg.demo === c.demo && (c.demo || (curCfg.src === c.src && curCfg.key === c.key));
  try {
    if (!same) { destroyViewer(); await createViewer(c); }
    dr = M.makeDrone(droneParams());
    refreshLabels();
    teleport(PLACES.find(x => x.id === iPlace.value) || PLACES[0]);
  } catch (err) {
    console.error(err);
    destroyViewer();
    showMain();
    const st = err && (err.statusCode || (err.response && err.response.status));
    let m = c.src === "ion" ? t("errIon") : t("errGoogle");
    if (c.src === "ion" && st === 401) m = t("errIon401");
    else if (c.src === "ion" && st === 404) m = t("errIon404");
    else if (c.src === "google" && (st === 400 || st === 403)) m = t("errGoogle403");
    else if (st === 429) m = t("err429");
    $("eStart").textContent = m + (st ? " (HTTP " + st + ")" : "");
  }
}

// ---------- obraz: analogové video a pohled průzkumného dronu při načítání ----------
const VIDEO_GLSL = `
uniform sampler2D colorTexture;
uniform float u_time;
uniform float u_noise;
uniform float u_on;
uniform float u_isr;
in vec2 v_textureCoordinates;
float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(void){
  vec2 uv = v_textureCoordinates;
  if (u_isr > 0.5) {
    vec3 col = texture(colorTexture, uv).rgb;
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    lum = clamp((lum - 0.5) * 1.25 + 0.52, 0.0, 1.0);
    vec3 g = vec3(lum) * vec3(0.9, 1.0, 0.86);
    float n = rnd(uv * vec2(900.0, 600.0) + mod(u_time, 100.0) * 37.0);
    g = mix(g, vec3(n), 0.07);
    g *= 0.95 + 0.05 * sin(uv.y * 1100.0);
    vec2 c = uv - 0.5;
    g *= mix(0.6, 1.0, smoothstep(0.85, 0.3, length(c)));
    out_FragColor = vec4(g, 1.0); return;
  }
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
      uniforms:{u_time:() => (performance.now() / 1000) % 1000, u_noise:() => videoNoise, u_on:() => S.video === "analog" ? 1 : 0, u_isr:() => sim.state === "loading" ? 1 : 0}}));
  } catch (e) { console.warn("Video effect unavailable", e); video = null; }
}

// ---------- načítání: průzkumný dron krouží nad místem vzletu, dokud se mapa nenačte ----------
const load = {active:false, pending:0, maxPending:1};
const timeout = (pr, ms) => Promise.race([pr, new Promise(r => setTimeout(() => r(null), ms))]);
let cacheBase = null;
async function teleport(place) {
  if (!viewer) return;
  sim.state = "loading";
  $("menu").hidden = true; $("hud").hidden = true; $("isr").hidden = false;
  const off = place.offset ?? 300;
  const lat = place.lat - off / 111320, lon = place.lon;
  // vždy dopoledne v místě letu, ať je obloha světlá
  const now = new Date(), utcH = ((10.5 - lon / 15) % 24 + 24) % 24;
  viewer.clock.currentTime = C.JulianDate.fromDate(new Date(Date.UTC(now.getUTCFullYear(), 5, 21, Math.floor(utcH), Math.round((utcH % 1) * 60))));
  const area = tileset || window.__mfpvForceOrbit ? S.area : 0; // __mfpvForceOrbit jen pro testy bez mapy
  Object.assign(load, {active:true, place, lat, lon, cLat:place.lat, cLon:place.lon, e:place.e || 0, h:null, phase:"find", t0:performance.now(), tp:performance.now(),
    ang:0, area, radius:Math.max(350, area), prog:0, stableT:0, maxPending:Math.max(1, load.pending), id:(load.id || 0) + 1});
  if (place.id) store.set("lastPlace", place.id);
  cacheBase = window.mfpvNative ? await window.mfpvNative.cacheInfo().catch(() => null) : null;
  const myId = load.id;
  if (tileset) {
    (async () => {
      let h = null;
      try {
        const res = await timeout(scene.sampleHeightMostDetailed([C.Cartographic.fromDegrees(lon, lat)]), 20000);
        if (res && res[0] && Number.isFinite(res[0].height) && res[0].height > -450) h = res[0].height;
      } catch (e) { console.warn(e); }
      if (load.id === myId) { load.h = h; load.hEst = h == null; }
    })();
  } else { load.h = 0; load.hEst = false; }
}
function orbitCamera(dt) {
  const hC = (load.h ?? load.e);
  load.ang += dt * 2 * Math.PI / 24; // jedno kolo za 24 s
  const R = load.radius, alt = R * 0.75 + 120;
  const center = C.Cartesian3.fromDegrees(load.cLon, load.cLat, hC);
  scene.camera.lookAt(center, new C.HeadingPitchRange(load.ang, -Math.atan2(alt, R), Math.hypot(alt, R)));
}
function finishLoading() {
  load.active = false;
  scene.camera.lookAtTransform(C.Matrix4.IDENTITY);
  $("isr").hidden = true; $("hud").hidden = false;
  sim.state = "hold";
  toast(t("ready"));
}
function enterSpawn() {
  scene.camera.lookAtTransform(C.Matrix4.IDENTITY);
  const h = load.h ?? (load.e + 45);
  sim.spawn = {lat:load.lat, lon:load.lon, h, estimated:load.h == null, heading:load.place.heading ?? 0};
  respawn(); sim.state = "loading";
  load.phase = "spawn"; load.tp = performance.now(); load.stableT = 0; load.maxPending = Math.max(1, load.pending);
}
function updateLoading(dt) {
  const now = performance.now(), el = (now - load.tp) / 1000;
  const done = tileset ? (tileset.tilesLoaded && load.pending === 0) : true;
  load.stableT = done ? load.stableT + dt : 0;
  const tileFrac = clamp(1 - load.pending / Math.max(1, load.maxPending), 0, 1);
  let p = load.prog;
  if (load.phase === "find") {
    orbitCamera(dt);
    p = Math.max(p, Math.min(10, el * 1.5));
    if (load.h !== null || el > 20) {
      if (load.area > 0) { load.phase = "orbit"; load.tp = now; load.ang0 = load.ang; load.maxPending = Math.max(1, load.pending); }
      else enterSpawn();
    }
  } else if (load.phase === "orbit") {
    orbitCamera(dt);
    // nejméně čtvrt kola; pak stačí, když se dlaždice ustálí. Nejdéle celé kolo nebo minuta.
    const rev = clamp((load.ang - load.ang0) / (2 * Math.PI), 0, 1);
    p = Math.max(p, 10 + 60 * Math.max(rev, Math.min(1, rev * 4) * tileFrac));
    if ((rev >= 0.25 && load.stableT > 1.5) || rev >= 1 || el > 60) enterSpawn();
  } else if (load.phase === "spawn") {
    placeCamera();
    p = Math.max(p, 70 + 30 * Math.min(tileFrac, el / 2));
    if (load.stableT > 1.0 || el > 30) { load.prog = 100; renderIsr(100); finishLoading(); return; }
  }
  load.prog = Math.min(99, p);
  renderIsr(load.prog);
}
let isrT = 0;
function renderIsr(p) {
  $("isrBar").style.width = p.toFixed(1) + "%";
  $("isrPct").textContent = Math.floor(p) + " %";
  const now = performance.now(); if (now - isrT < 120) return; isrT = now;
  const ph = load.phase, name = load.place.n ? pname(load.place) : t("coords");
  $("isrTitle").textContent = ph === "spawn" ? t("ldSpawn") : t("ldFly", {p:name});
  $("isrStatus").textContent = ph === "find" ? t("ldFind") : ph === "orbit" ? t("ldOrbit") : t("ldStable");
  const ns = load.cLat >= 0 ? "N" : "S", ew = load.cLon >= 0 ? "E" : "W", u = U();
  const camH = C.Cartographic.fromCartesian(scene.camera.positionWC).height, hC = load.h ?? load.e;
  $("isrTL").textContent = `MFPV ISR // RECON\nTGT ${name.toUpperCase()}\n${Math.abs(load.cLat).toFixed(5)}°${ns}  ${Math.abs(load.cLon).toFixed(5)}°${ew}\nALT ${Math.round((camH - hC) * u.len)} ${u.lu.toUpperCase()} AGL`;
  const d = new Date();
  $("isrTR").innerHTML = `<span class="rec">● REC</span> ${d.toISOString().slice(11, 19)}Z\nHDG ${String(Math.round(((scene.camera.heading / DEG) % 360 + 360) % 360)).padStart(3, "0")}°\nSENSOR EO/WHT\nORBIT ${Math.round(load.radius * u.len)} ${u.lu.toUpperCase()}`;
  const mem = tileset ? Math.round(tileset.totalMemoryUsageInBytes / 1048576) : 0;
  $("isrBL").textContent = `${t("ldQueue")} ${load.pending}\nGPU ${mem} MB` + (cacheNow ? `\n${t("ldCache")} ${Math.max(0, cacheNow.stats.hits - (cacheBase ? cacheBase.stats.hits : 0))}` : "");
}
let cacheNow = null;
setInterval(() => { if (window.mfpvNative && sim.state === "loading") window.mfpvNative.cacheInfo().then(i => { cacheNow = i; }).catch(() => {}); }, 1000);
$("isrSkip").addEventListener("click", () => { if (!load.active) return; if (load.phase !== "spawn") enterSpawn(); finishLoading(); });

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
  sim.fixAlt = !!sp.estimated; sim.spawnT = performance.now(); sim.flightT = 0;
  sim.state = "hold";
  placeCamera();
}
// přesun počátku lokálního rámce, aby fyzika zůstala přesná i na dlouhých letech
function rebase() {
  const c = C.Cartographic.fromCartesian(droneEcef());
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
const flying = () => viewer && (sim.state === "fly" || sim.state === "hold" || sim.state === "crash");

// ---------- akce: reset, vyprostit, waypointy, režimy ----------
function restart() { if (sim.spawn && flying()) respawn(); }
function setMode(m) { S.mode = m; saveS(); toast(m === "angle" ? t("modeAngle") : t("modeAcro")); if (menuOpen()) buildSets(); }
function levelAt(lon, lat, h, heading) {
  setOrigin(lon, lat, h, true);
  dr.p = [0, 0, 0]; dr.v = [0, 0, 0]; dr.w = [0, 0, 0]; dr.iErr = [0, 0, 0]; dr.wdPrev = null;
  dr.q = M.qaxis([0, 0, 1], Math.PI / 2 - heading);
  const hov = Math.sqrt(dr.m * M.G / 4 / dr.Tmax) * dr.wMax0; dr.om = [hov, hov, hov, hov];
  sim.groundOk = false; sim.wallHit = null; sim.safe = null; sim.settled = false; sim.spawnT = performance.now();
  sim.state = "hold"; placeCamera();
}
function unstuck() {
  if (!flying()) return;
  const c = C.Cartographic.fromCartesian(droneEcef());
  let h = c.height + 15;
  if (sim.groundOk && altitude() - sim.ground < 6) h = sim.ground + 18;
  levelAt(c.longitude, c.latitude, h, M.attitude(dr).heading);
  toast(t("unstuckDone"));
}
function wpSave() {
  if (!flying()) return;
  const c = C.Cartographic.fromCartesian(droneEcef());
  S.wp = {lon:c.longitude, lat:c.latitude, h:c.height, hd:M.attitude(dr).heading}; saveS();
  toast(t("wpSaved"));
}
function wpLoad() {
  if (!flying()) return;
  if (!S.wp) { toast(t("wpNone")); return; }
  levelAt(S.wp.lon, S.wp.lat, S.wp.h, S.wp.hd);
  toast(t("wpLoaded"));
}
function doAction(a) {
  if (a === "menu") return toggleMenu();
  if (!viewer || menuOpen() || sim.state === "loading") return;
  if (a === "reset") restart();
  else if (a === "unstuck") unstuck();
  else if (a === "wpSave") wpSave();
  else if (a === "wpLoad") wpLoad();
  else if (a === "god") { S.god = !S.god; saveS(); toast(S.god ? t("godOn") : t("godOff")); }
  else if (a === "mode") setMode(S.mode === "angle" ? "acro" : "angle");
  else if (a === "angle") setMode("angle");
  else if (a === "acro") setMode("acro");
  else if (a === "video") { S.video = S.video === "analog" ? "digital" : "analog"; saveS(); toast(S.video === "analog" ? t("vidAnalog") : t("vidDigital")); }
}
$("bUnstuck").addEventListener("click", () => { unstuck(); $("bUnstuck").blur(); });

// ---------- klávesnice ----------
const keys = new Set();
const kb = {roll:0, pitch:0, yaw:0, s:0};
const keyName = c => !c ? "" : c.startsWith("Key") ? c.slice(3) : c.startsWith("Digit") ? c.slice(5) : ({Escape:"Esc", Space:t("space"), ArrowUp:"↑", ArrowDown:"↓", ArrowLeft:"←", ArrowRight:"→", Backquote:"`"}[c] || c);
addEventListener("keydown", e => {
  if (!$("upd").hidden) { if (e.code === "Escape" && !updBusy) { e.preventDefault(); $("upd").hidden = true; } return; }
  if (listen && listen.kind === "act") { // přiřazení klávesy
    e.preventDefault();
    if (e.code !== "Escape") S.binds[listen.a].key = e.code;
    stopListen(); saveS(); buildPad(); buildKeys(); return;
  }
  if (e.target.closest && e.target.closest("input,select,textarea")) return;
  if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === "Escape" || e.code === "KeyM") {
    if (menuOpen() && menuMode === "main") return;
    if (viewer && sim.state !== "off") toggleMenu();
    return;
  }
  if (menuOpen() || !viewer) return;
  if (e.code === "F3") { e.preventDefault(); $("dbg").hidden = !$("dbg").hidden; return; }
  for (const a of ACTS) if (S.binds[a] && S.binds[a].key === e.code) { doAction(a); break; }
});
addEventListener("keyup", e => keys.delete(e.code));
addEventListener("blur", () => keys.clear());
const k = c => keys.has(c) ? 1 : 0;
function readKeyboard(dt) {
  const tgt = {roll:k("ArrowRight") - k("ArrowLeft"), pitch:k("ArrowUp") - k("ArrowDown"), yaw:k("KeyD") - k("KeyA"), s:k("KeyW") - k("KeyS")};
  for (const a in kb) { const r = tgt[a] === 0 ? 10 : 6; kb[a] += clamp(tgt[a] - kb[a], -r * dt, r * dt); }
  sim.kbThr = clamp(sim.kbThr + (k("KeyW") - k("KeyS")) * 1.4 * dt, 0, 1);
}

// ---------- ovladač ----------
const dz = v => Math.abs(v) < 0.03 ? 0 : Math.sign(v) * (Math.abs(v) - 0.03) / 0.97;
let pad = null, padActive = false, actPrev = {};
function getPad() { const ps = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of ps) if (g && g.connected) return g; return null; }
const rawAxis = i => pad && pad.axes[i] != null ? pad.axes[i] : 0;
function calAxis(i, thr) { // kalibrace z průvodce: střed a krajní polohy každé osy
  const v = rawAxis(i), c = S.pad.cal[i];
  if (!c || c.max - c.min < 0.6) return v;
  if (thr) return clamp(2 * (v - c.min) / (c.max - c.min) - 1, -1, 1);
  return v >= c.c ? clamp((v - c.c) / Math.max(0.05, c.max - c.c), 0, 1) : -clamp((c.c - v) / Math.max(0.05, c.c - c.min), 0, 1);
}
function padAxis(ch) {
  const c = S.pad[ch], thrRc = ch === "thr" && S.pad.type === "rc";
  let v = calAxis(c.a, thrRc); if (c.i) v = -v;
  return thrRc ? v : dz(v);
}
const bindOn = b => !pad || !b ? false : b.t === "b" ? !!(pad.buttons[b.i] && pad.buttons[b.i].pressed) : (rawAxis(b.i) - b.th) * b.d > 0;
function pollActions() {
  if (!pad || listen) { actPrev = {}; return; }
  for (const a of ACTS) {
    const on = bindOn(S.binds[a] && S.binds[a].pad), was = actPrev[a];
    actPrev[a] = on;
    if (on && was === false && (a === "menu" || !menuOpen())) doAction(a);
  }
}
function readInput(dt) {
  readKeyboard(dt);
  pad = getPad();
  const pv = pad ? {roll:padAxis("roll"), pitch:padAxis("pitch"), yaw:padAxis("yaw"), t:padAxis("thr")} : {roll:0, pitch:0, yaw:0, t:0};
  if (pad && (Math.abs(pv.roll) + Math.abs(pv.pitch) + Math.abs(pv.yaw) > 0.3 || S.pad.type === "rc")) padActive = true;
  pollActions();
  const inp = {roll:clamp(kb.roll + pv.roll, -1, 1), pitch:clamp(kb.pitch + pv.pitch, -1, 1), yaw:clamp(kb.yaw + pv.yaw, -1, 1), s:clamp(kb.s + (padActive ? pv.t : 0), -1, 1)};
  const kbUsed = k("KeyW") || k("KeyS");
  inp.raw = padActive && pad && !kbUsed ? (S.pad.type === "rc" ? (pv.t + 1) / 2 : Math.max(0, pv.t)) : sim.kbThr;
  if (padActive && pad && !kbUsed) sim.kbThr = inp.raw;
  return inp;
}

// ---------- kolize ----------
function crash(why) { sim.state = "crash"; sim.crashMsg = why; dr.v = [0, 0, 0]; dr.w = [0, 0, 0]; if (audio) audio.impact(12); }
function kick(spd) { // náraz rozhoupe drona podle síly nárazu
  const s = Math.min(1, spd / 15) * 6;
  for (let i = 0; i < 3; i++) dr.w[i] += (Math.random() - 0.5) * s * (i === 2 ? 0.5 : 1);
  sim.bumpT = performance.now();
  if (audio && spd > 1.5) audio.impact(spd);
}
const spdTxt = spd => Math.round(spd * U().spd) + " " + U().su;
function collide(dt) {
  const spd = Math.hypot(...dr.v);
  if (sim.groundOk) {
    const agl = altitude() - sim.ground;
    if (agl < -2) { // uvnitř budovy nebo terénu
      if (!S.god) return crash(t("crashObstacle", {v:spdTxt(spd)}));
      if (sim.safe) dr.p = sim.safe.slice(); else dr.p[2] += 2.05 - agl;
      dr.v = dr.v.map(x => x * -0.3); kick(spd);
      return;
    }
    const impact = M.groundContact(dr, agl, dt);
    if (impact > 0.5) {
      if (!S.god && (impact > 6 || spd > 9)) return crash(t("crashGround", {v:spdTxt(spd)}));
      if (impact > 1.5) kick(impact);
    } else if (agl > 1) sim.safe = dr.p.slice();
  }
  if (sim.wallHit) { // stěna před dronem: odraz podle normály povrchu
    const n = sim.wallHit; sim.wallHit = null;
    const vn = dr.v[0] * n[0] + dr.v[1] * n[1] + dr.v[2] * n[2];
    if (vn < 0) {
      if (!S.god && -vn > 7) return crash(t("crashObstacle", {v:spdTxt(spd)}));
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
      else g = tileset ? scene.sampleHeight(C.Cartographic.fromCartesian(pos)) : scene.globe.getHeight(C.Cartographic.fromCartesian(pos));
      // hrubé dlaždice celé Země leží desítky km pod povrchem: takovou výšku nebrat
      if (g !== undefined && (g < -450 || (sim.spawn && g < sim.spawn.h - 4000))) g = undefined;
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
  const tl = S.camTilt * DEG;
  const d = M.qrot(dr.q, [Math.cos(tl), 0, Math.sin(tl)]), u = M.qrot(dr.q, [-Math.sin(tl), 0, Math.cos(tl)]);
  scene.camera.setView({destination:droneEcef(), orientation:{direction:toEcefDir(d), up:toEcefDir(u)}});
}

// ---------- hlavní smyčka ----------
let last = performance.now(), acc = 0, discT = 0, frames = 0, dbgT = 0, fpsT = performance.now(), fps = 0, lastInp = {roll:0, pitch:0, yaw:0, s:0, raw:0};
const windVec = () => { const a = S.windDir * DEG, sp = S.wind; return [-Math.sin(a) * sp, -Math.cos(a) * sp, 0]; }; // fouká Z daného směru
function tick() {
  const now = performance.now();
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  frames++;
  if (menuOpen() || sim.state === "off") { updateAudio(dt); return; }
  if (sim.state === "loading") { if (load.active) updateLoading(dt); updateAudio(dt); return; }
  const inp = readInput(dt); lastInp = inp;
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
  placeCamera();
  // analogový signál slábne se vzdáleností od pilota
  if (sim.pilot && dr) {
    const dist = C.Cartesian3.distance(droneEcef(), sim.pilot);
    videoNoise = clamp((dist - 600) / 1800, 0, 1);
    sim.dist = dist;
  }
  updateAudio(dt);
  updateHud(inp);
  if (!$("dbg").hidden && now - dbgT > 250) { dbgT = now; showDbg(); }
  if (now - discT > 300 && sim.state === "fly") { discT = now; discover(); }
}
let cacheDbg = null, cacheDbgT = 0;
function showDbg() {
  const now = performance.now();
  if (now - fpsT > 1000) { fps = Math.round(frames * 1000 / (now - fpsT)); frames = 0; fpsT = now; }
  if (window.mfpvNative && now - cacheDbgT > 1000) { cacheDbgT = now; window.mfpvNative.cacheInfo().then(i => { cacheDbg = i; }).catch(() => {}); }
  const ts = tileset;
  $("dbg").textContent = "FPS " + fps + (ts ?
    "\nTiles " + Math.round(ts.totalMemoryUsageInBytes / 1048576) + " / " + Math.round(ts.cacheBytes / 1048576) + " MB" +
    "\nSSE " + ts.maximumScreenSpaceError + " / " + ts.memoryAdjustedScreenSpaceError.toFixed(1) +
    "\nQueue " + load.pending + (ts.tilesLoaded ? "  OK" : "") : "\nno tiles") +
    (cacheDbg ? "\nCache " + cacheDbg.files + " / " + (cacheDbg.bytes / 1073741824).toFixed(2) + " GB  hit " + cacheDbg.stats.hits + "  miss " + cacheDbg.stats.misses +
      "\nCache-Control " + (cacheDbg.stats.lastCacheControl || "?") : "") +
    "\nRPM " + dr.om.map(o => Math.round(o * 30 / Math.PI / 100) / 10 + "k").join(" ") +
    "\nProp wash " + Math.round(dr.pw * 100) + " %" + "\nWind " + (dr.wind ? Math.hypot(dr.wind[0], dr.wind[1]).toFixed(1) : 0) + " m/s";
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
function unlock(p) { unlocked.add(p.id); store.set("unlocked", [...unlocked]); toast(t("found", {p:pname(p)})); refreshLabels(); fillStart(); }
let toastT = 0;
function toast(s) { const el = $("toast"); el.textContent = s; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 2600); }
function refreshLabels() {
  if (!viewer) return;
  for (const l of labels) viewer.entities.remove(l);
  labels = PLACES.filter(p => unlocked.has(p.id)).map(p => viewer.entities.add({
    position:C.Cartesian3.fromDegrees(p.lon, p.lat, 70),
    label:{text:pname(p), font:"600 18px Chakra Petch, sans-serif", fillColor:C.Color.fromCssColorString("#c6ff3d"), outlineColor:C.Color.BLACK, outlineWidth:3,
      style:C.LabelStyle.FILL_AND_OUTLINE, heightReference:tileset ? C.HeightReference.RELATIVE_TO_3D_TILE : C.HeightReference.RELATIVE_TO_GROUND,
      distanceDisplayCondition:new C.DistanceDisplayCondition(0, 6000), disableDepthTestDistance:Number.POSITIVE_INFINITY}
  }));
}

// ---------- OSD jako v Betaflightu ----------
const fmt = n => n.toLocaleString(LANG, {maximumFractionDigits:2});
const mmss = s => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const distTxt = m => { const u = U(); return m * u.len > 1000 * (u.len > 1 ? 5.28 : 1) ? fmt(m / 1000 * u.far) + " " + u.fu : Math.round(m * u.len) + " " + u.lu; };
function updateHud(inp) {
  const u = U(), spd = Math.hypot(...dr.v), agl = sim.groundOk ? altitude() - sim.ground : null;
  const thr = (dr.om.reduce((a, b) => a + b, 0) / 4) / dr.wMax0;
  const modeTxt = S.mode === "angle" ? (S.assist ? "ANGL+ASIST" : "ANGL") : "ACRO";
  $("oTL").innerHTML = `<span class="k">${modeTxt}</span>${S.god ? "  GOD" : ""}\n${S.video === "analog" ? "ANALOG" : "DIGITAL"}`;
  $("oTC").textContent = (sim.state === "fly" ? "" : "DISARMED\n") + mmss(sim.flightT);
  // baterie: procenta, napětí sady a článku pod zátěží, proud, spotřeba, zbývající čas
  const vc = dr.vCell, pct = Math.round(dr.soc * 100), low = vc < 3.5 || (S.battery && pct < 25), crit = vc < 3.3 || (S.battery && pct < 12);
  const left = S.battery ? M.flightLeft(dr) : null;
  $("oBL").innerHTML = `<span class="batbar"><i style="width:${Math.max(2, pct * 0.56)}px"></i></span><span class="${crit ? "w blink" : low ? "w" : ""}">${pct}%${S.battery ? "" : " ∞"}</span>\n` +
    `<span class="${crit ? "w" : low ? "w" : ""}">${(vc * dr.cells).toFixed(1)}V  ${vc.toFixed(2)}V/${dr.cells}S</span>\n${dr.amps.toFixed(1)}A  ${Math.round(dr.mAh)}mAh\nTHR ${Math.round(thr * 100)}%${left != null ? "  " + left.toFixed(1) + " MIN" : ""}`;
  $("oBS").innerHTML = `${Math.round(spd * u.spd)}<small>${u.su.toUpperCase()}  ${dr.v[2] >= 0 ? "▲" : "▼"}${Math.abs(dr.v[2] * u.len).toFixed(1)} ${u.lu.toUpperCase()}/S</small>`;
  $("oBR").textContent = `${agl == null ? "…" : Math.round(agl * u.len)} ${u.lu.toUpperCase()}\nALT`;
  $("oTR").textContent = `${unlocked.size}/${PLACES.length} ${t("placesShort")}\n${sim.dist != null ? distTxt(sim.dist) + " " + t("fromPilot") : ""}`;
  let warn = "";
  if (crit) warn = "BATTERY CRITICAL"; else if (low) warn = "LOW BATTERY";
  if (dr.pw > 0.5) warn = (warn ? warn + "\n" : "") + "PROP WASH";
  if (S.video === "analog" && videoNoise > 0.6) warn = (warn ? warn + "\n" : "") + t("weakSignal");
  $("warn").textContent = warn; $("warn").className = warn ? "blink w" : "w";
  drawHorizon();
  const m = $("msg");
  if (sim.state === "hold") m.innerHTML = esc(t("readyMsg")) + "<small>" + esc(t("readySub")) + "</small>";
  else if (sim.state === "crash") m.innerHTML = esc(sim.crashMsg) + "<small>" + esc(t("crashSub", {k:keyName(S.binds.reset.key) || "R"})) + "</small>";
  else if (performance.now() - (sim.bumpT || 0) < 600) m.innerHTML = esc(t("bump"));
  else m.innerHTML = "";
  const hint = $("hint");
  if (hintPlace && sim.state === "fly") {
    const rel = bearing(geo(), hintPlace.p) - M.attitude(dr).heading;
    $("hArrow").style.transform = `rotate(${rel / DEG}deg)`;
    $("hTxt").textContent = t("unknownPlace") + " " + distTxt(hintPlace.d);
    hint.hidden = false;
  } else hint.hidden = true;
}
// umělý horizont jako v Betaflight OSD
function drawHorizon() {
  const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2;
  const a = M.attitude(dr);
  const f = (W / 2) / Math.tan(S.fov * DEG / 2); // ohnisko kamery v pixelech
  const y = cy + Math.tan(clamp(S.camTilt * DEG - a.pitch, -1.3, 1.3)) * f, r = -a.roll, L = 150;
  const dx = Math.cos(r) * L, dy = Math.sin(r) * L;
  $("ahiL").setAttribute("d", `M${cx - dx} ${y - dy}L${cx - dx * 0.25} ${y - dy * 0.25}M${cx + dx * 0.25} ${y + dy * 0.25}L${cx + dx} ${y + dy}`);
  $("cross").setAttribute("d", `M${cx - 22} ${cy}h14M${cx + 8} ${cy}h14M${cx} ${cy - 6}v12`);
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
  const on = S.sound && !menuOpen() && (sim.state === "fly" || sim.state === "hold");
  const hoverRpm = Math.sqrt(dr.m * M.G / 4 / dr.Tmax) * dr.wMax0 * 30 / Math.PI;
  audio.update(M.soundState(dr), {on, volume:S.vol, view:S.view, dist:sim.dist, dt, hoverRpm});
}
function idb() { return new Promise((res, rej) => { const r = indexedDB.open("mfpv", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbSet(key, v) { try { const db = await idb(); db.transaction("kv", "readwrite").objectStore("kv").put(v, key); } catch (e) {} }
async function idbGet(key) { try { const db = await idb(); return await new Promise(res => { const q = db.transaction("kv").objectStore("kv").get(key); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); } catch (e) { return null; } }

// ---------- menu: hlavní a ve hře ----------
function selectTab(id) {
  document.querySelectorAll(".tabs button").forEach(x => { x.setAttribute("aria-selected", x.dataset.t === id); $(x.dataset.t).hidden = x.dataset.t !== id; });
  if (id === "tBF") drawCurve();
}
function setMenuMode(mode) {
  menuMode = mode;
  const game = mode === "game";
  $("menu").classList.toggle("ingame", game);
  $("bResume").hidden = !game; $("bMain").hidden = !game;
  document.querySelector('.tabs [data-t="tPlay"]').hidden = game;
  document.querySelector('.tabs [data-t="tPlaces"]').hidden = !game;
  const cur = document.querySelector('.tabs [aria-selected="true"]');
  if (!cur || cur.hidden) selectTab(game ? "tPlaces" : "tPlay");
}
function openMenu(mode) {
  stopListen();
  setMenuMode(mode);
  $("menu").hidden = false;
  buildSets(); buildPad(); buildBF(); buildKeys();
  if (mode === "game") { buildPlaces(); if (dr && sim.enu) { const g = geo(); $("cPos").textContent = t("nowAt") + " " + g.lat.toFixed(4) + ", " + g.lon.toFixed(4); } }
}
function toggleMenu() {
  if (!viewer || sim.state === "loading" || sim.state === "off") return;
  if (menuOpen()) { if (menuMode === "game") { stopListen(); $("menu").hidden = true; last = performance.now(); } }
  else openMenu("game");
}
function showMain() {
  sim.state = "off"; load.active = false;
  $("hud").hidden = true; $("isr").hidden = true;
  if (scene) scene.camera.lookAtTransform(C.Matrix4.IDENTITY);
  fillStart(); setSrc(S.src);
  openMenu("main");
  selectTab("tPlay");
}
$("bMenu").addEventListener("click", toggleMenu);
$("bResume").addEventListener("click", toggleMenu);
$("bMain").addEventListener("click", showMain);
$("bFull").addEventListener("click", () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} });
document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => { stopListen(); selectTab(b.dataset.t); }));
function buildPlaces() {
  const cities = [...new Set(PLACES.map(p => p.c))];
  $("pCount").textContent = t("placesCount", {n:unlocked.size, m:PLACES.length});
  $("placeList").innerHTML = cities.map(c => `<div class="city"><h3>${esc(pcity(c))}</h3><div class="places">` +
    PLACES.filter(p => p.c === c).map(p => unlocked.has(p.id) ? `<button data-id="${esc(p.id)}">${esc(pname(p))}</button>` : `<button disabled>${esc(t("notFound"))}</button>`).join("") + `</div></div>`).join("");
  $("placeList").querySelectorAll("button[data-id]").forEach(b => b.addEventListener("click", () => teleport(PLACES.find(p => p.id === b.dataset.id))));
}
$("fCoord").addEventListener("submit", e => {
  e.preventDefault();
  const m = $("iCoord").value.match(/(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)/);
  if (!m) { $("cPos").textContent = t("coordHelp"); return; }
  const lat = +m[1], lon = +m[2];
  if (Math.abs(lat) > 85 || Math.abs(lon) > 180) { $("cPos").textContent = t("coordRange"); return; }
  teleport({lat, lon, offset:0});
});

// ---------- nastavení ----------
const SETS = [
  {k:"mass", t:"sMass", min:0.2, max:5, step:0.05, u:" kg", drone:true, g:"fly"},
  {k:"twr", t:"sTwr", min:1.5, max:12, step:0.1, u:"×", drone:true, g:"fly"},
  {k:"wind", t:"sWind", min:0, max:15, step:0.5, u:" m/s", g:"fly"},
  {k:"windDir", t:"sWindDir", min:0, max:355, step:5, u:"°", g:"fly"},
  {k:"camTilt", t:"sCam", min:0, max:60, step:1, u:"°", g:"av"},
  {k:"fov", t:"sFov", min:70, max:150, step:1, u:"°", g:"av"},
  {k:"vol", t:"sVol", min:0, max:1, step:0.05, u:"", g:"av"},
  {k:"quality", t:"sQuality", min:4, max:32, step:2, u:"", g:"map"},
  {k:"farLod", t:"sFarLod", min:0, max:64, step:4, u:"", g:"map"},
  {k:"farKm", t:"sFarKm", min:10, max:100, step:5, u:" km", g:"map"},
  {k:"mem", t:"sMem", min:1024, max:8192, step:256, u:" MB", g:"map"},
  {k:"res", t:"sRes", min:50, max:100, step:5, u:" %", g:"map"}
];
const chk = (id, on, txt) => `<div class="row"><input type="checkbox" id="${id}" ${on ? "checked" : ""}><label for="${id}">${esc(txt)}</label></div>`;
const slider = s => `<div class="fld"${s.drone && S.preset !== "custom" ? " hidden" : ""}><label for="s_${s.k}">${esc(t(s.t))} <span class="val" id="v_${s.k}">${fmt(S[s.k])}${s.u}</span></label><input type="range" id="s_${s.k}" min="${s.min}" max="${s.max}" step="${s.step}" value="${S[s.k]}"></div>`;
const opt = (v, cur, txt) => `<option value="${v}" ${cur === v ? "selected" : ""}>${esc(txt)}</option>`;
function buildSets() {
  const presets = Object.keys(M.PRESETS).map(key => opt(key, S.preset, t("pr_" + key))).join("") + opt("custom", S.preset, t("pr_custom"));
  const G = g => SETS.filter(s => s.g === g).map(slider).join("");
  const nat = !!window.mfpvNative;
  $("setList").innerHTML =
    `<h3>${esc(t("grpFlight"))}</h3>` +
    `<div class="fld"><span class="lbl">${esc(t("flightMode"))}</span><div class="row"><button data-m="angle" class="${S.mode === "angle" ? "pri" : ""}">Angle</button><button data-m="acro" class="${S.mode === "acro" ? "pri" : ""}">Acro</button></div></div>` +
    `<div class="fld"><label for="sPreset">${esc(t("drone"))}</label><select id="sPreset">${presets}</select></div>` +
    `<div class="fld"><span class="lbl">${esc(t("simulation"))}</span>${chk("sAssist", S.assist, t("cAssist"))}${chk("sGod", S.god, t("cGod"))}${chk("sInf", !S.battery, t("cInfBat"))}${chk("sTurb", S.turb, t("cTurb"))}${chk("sColl", S.coll, t("cColl"))}</div>` +
    G("fly") +
    `<div class="fld"><label for="sUnits">${esc(t("units"))}</label><select id="sUnits">${opt("metric", S.units, t("unitMetric"))}${opt("imperial", S.units, t("unitImperial"))}</select></div>` +
    `<h3>${esc(t("grpAv"))}</h3>` +
    `<div class="fld"><label for="sVideo">${esc(t("videoLbl"))}</label><select id="sVideo">${opt("digital", S.video, t("vDigital"))}${opt("analog", S.video, t("vAnalog"))}</select></div>` +
    `<div class="fld"><label for="sView">${esc(t("soundLbl"))}</label><select id="sView">${opt("fpv", S.view, t("sndFpv"))}${opt("pilot", S.view, t("sndPilot"))}</select>${chk("sSound", S.sound, t("cSound"))}</div>` +
    G("av") +
    `<div class="fld"><label for="sSample">${esc(t("sample"))}</label><input type="file" id="sSample" accept="audio/*"><div class="row"><button id="sSampleOff" class="sm">${esc(t("synth"))}</button><span class="small" id="sSampleTxt">${esc(audio && audio.src ? t("usingSample") : t("usingSynth"))}</span></div></div>` +
    `<h3>${esc(t("grpMap"))}</h3>` + G("map") +
    `<div class="fld"><span class="lbl">${esc(t("loading"))}</span>${chk("sSkip", S.skipLod, t("cSkipLod"))}<span class="small">${esc(t("mapHelp"))}</span></div>` +
    (nat ? `<div class="fld"><span class="lbl">${esc(t("cacheTitle"))}</span>${chk("sCache", true, t("cCache"))}<label for="sCacheLim" class="small">${esc(t("cacheLimit"))} <span class="val" id="vCacheLim"></span></label><input type="range" id="sCacheLim" min="1" max="40" step="1" value="4"><span class="small" id="cacheInfo"></span><div class="row"><button id="sCacheClear" class="sm">${esc(t("cacheClear"))}</button></div><span class="small">${esc(t("cacheHelp"))}</span></div>` : "") +
    `<div class="fld"><span class="lbl">${esc(t("progress"))}</span><button id="sReset">${esc(t("resetPlaces"))}</button></div>` +
    (NAT && NAT.updCheck ? `<h3>${esc(t("grpApp"))}</h3><div class="fld"><span class="lbl" id="appVer"></span>${chk("sUpdAuto", S.updAuto, t("updAuto"))}<div class="row"><button id="sUpdCheck" class="sm">${esc(t("updCheck"))}</button></div><span class="small" id="updInfo" role="status"></span></div>` : "");
  $("setList").querySelectorAll("button[data-m]").forEach(b => b.addEventListener("click", () => setMode(b.dataset.m)));
  const bind = (id, key, after, inv) => $(id).addEventListener("change", e => { const v = e.target.type === "checkbox" ? e.target.checked : e.target.value; S[key] = inv ? !v : v; saveS(); if (after) after(); });
  bind("sAssist", "assist"); bind("sGod", "god"); bind("sInf", "battery", null, true); bind("sTurb", "turb"); bind("sSound", "sound");
  bind("sColl", "coll", () => { if (!S.coll) sim.groundOk = false; });
  bind("sVideo", "video"); bind("sView", "view"); bind("sUnits", "units");
  bind("sSkip", "skipLod", applySettings);
  bind("sPreset", "preset", () => { swapDrone(); buildSets(); });
  SETS.forEach(s => $("s_" + s.k).addEventListener("input", e => {
    S[s.k] = +e.target.value; $("v_" + s.k).textContent = fmt(S[s.k]) + s.u; saveS(); applySettings();
    if (s.drone) swapDrone();
  }));
  $("sSample").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    initAudio(); if (!audio) return;
    const ab = await f.arrayBuffer();
    const ok = await audio.setSample(ab);
    $("sSampleTxt").textContent = ok ? t("usingSample") + ": " + f.name : t("sampleBad");
    if (ok) idbSet("motor", ab);
  });
  $("sSampleOff").addEventListener("click", () => { if (audio) audio.clearSample(); idbSet("motor", null); $("sSampleTxt").textContent = t("usingSynth"); });
  $("sReset").addEventListener("click", e => {
    if (e.target.dataset.sure) { unlocked = new Set(PLACES.filter(p => p.start).map(p => p.id)); store.set("unlocked", [...unlocked]); refreshLabels(); fillStart(); e.target.textContent = t("resetDone"); }
    else { e.target.dataset.sure = 1; e.target.textContent = t("sure"); }
  });
  if (NAT && NAT.updCheck) {
    NAT.version().then(v => { $("appVer").textContent = t("appVersion", {v}); }).catch(() => {});
    $("sUpdAuto").addEventListener("change", e => { S.updAuto = e.target.checked; saveS(); });
    $("sUpdCheck").addEventListener("click", () => checkUpd(true));
  }
  if (nat) {
    const show = i => {
      if (!i) return;
      $("sCache").checked = i.enabled;
      $("sCacheLim").value = Math.round(i.limit / 1073741824); $("vCacheLim").textContent = Math.round(i.limit / 1073741824) + " GB";
      $("cacheInfo").textContent = t("cacheStat", {n:i.files.toLocaleString(LANG), gb:(i.bytes / 1073741824).toFixed(2)});
    };
    window.mfpvNative.cacheInfo().then(show).catch(() => {});
    $("sCache").addEventListener("change", e => window.mfpvNative.cacheSet({enabled:e.target.checked}).then(show));
    $("sCacheLim").addEventListener("input", e => { $("vCacheLim").textContent = e.target.value + " GB"; });
    $("sCacheLim").addEventListener("change", e => window.mfpvNative.cacheSet({limitMB:+e.target.value * 1024}).then(show));
    $("sCacheClear").addEventListener("click", () => window.mfpvNative.cacheClear().then(show));
  }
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
  scene.camera.frustum.far = S.farKm * 1000; // dál se dlaždice vůbec nenačítají
  viewer.resolutionScale = S.res / 100;
  if (tileset) {
    tileset.maximumScreenSpaceError = S.quality;
    tileset.cacheBytes = S.mem * 1048576;
    tileset.maximumCacheOverflowBytes = S.mem * 1048576;
    tileset.dynamicScreenSpaceError = S.farLod > 0;
    tileset.dynamicScreenSpaceErrorFactor = S.farLod;
    tileset.skipLevelOfDetail = S.skipLod;
  }
}

// ---------- Betaflight ----------
const AX = [["roll", "Roll"], ["pitch", "Pitch"], ["yaw", "Yaw"]];
const RATE_PRESETS = {
  mfpv:{t:"ACTUAL", r:clone(M.BF_DEFAULT.rates)},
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
  $("bfRates").innerHTML = AX.map(([a, n]) => `<tr><td>${n}</td>` + KEYS3.map((kk, i) =>
    `<td><input type="number" data-a="${a}" data-k="${kk}" data-i="${i}" step="${rv.step[i]}" value="${r2(rv.show[i](bf.rates[a][kk]))}" aria-label="${n} ${rv.h[i]}"></td>`).join("") +
    `<td class="maxr" id="mx_${a}">${Math.round(M.bfRate(1, bf.rates[a], bf.ratesType))}</td></tr>`).join("");
  $("bfPid").innerHTML = AX.map(([a, n]) => `<tr><td>${n}</td>` + ["p", "i", "d", "f"].map(kk =>
    `<td><input type="number" data-pa="${a}" data-pk="${kk}" step="1" min="0" max="250" value="${bf.pid[a][kk]}" aria-label="${n} ${kk.toUpperCase()}"></td>`).join("") + `</tr>`).join("");
  const thr = [["thrMid", "Throttle MID (thr_mid)", 0.01, 100], ["thrExpo", "Throttle EXPO (thr_expo)", 0.01, 100], ["thrLimit", "Throttle limit %", 1, 1], ["idle", "Motor idle % (dshot_idle_value)", 0.1, 1], ["angleLimit", "Angle limit ° (angle_limit)", 1, 1]];
  $("bfThr").innerHTML = thr.map(([kk, n, st, div]) => `<tr><td>${n}</td><td><input type="number" data-tk="${kk}" data-div="${div}" step="${st}" value="${r2(bf[kk] / div)}" aria-label="${n}"></td></tr>`).join("");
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
  const {bf, found} = M.parseBetaflight($("bfCli").value, S.bf);
  if (!found) { $("bfMsg").textContent = t("cliNone"); return; }
  S.bf = bf; saveS(); buildBF();
  $("bfMsg").textContent = t("cliLoaded", {n:found, t:bf.ratesType});
});
$("bfCopy").addEventListener("click", async () => {
  const bf = S.bf, L = ["# MFPV Simulator: rates + PID", "rateprofile 0", "set rates_type = " + bf.ratesType];
  for (const [a] of AX) L.push(`set ${a}_rc_rate = ${Math.round(bf.rates[a].rc)}`, `set ${a}_srate = ${Math.round(bf.rates[a].sr)}`, `set ${a}_expo = ${Math.round(bf.rates[a].ex)}`);
  L.push(`set thr_mid = ${Math.round(bf.thrMid)}`, `set thr_expo = ${Math.round(bf.thrExpo)}`, `set throttle_limit_percent = ${Math.round(bf.thrLimit)}`, "profile 0");
  for (const [a] of AX) for (const kk of ["p", "i", "d", "f"]) L.push(`set ${kk}_${a} = ${Math.round(bf.pid[a][kk])}`);
  L.push(`set angle_limit = ${Math.round(bf.angleLimit)}`, "save");
  const txt = L.join("\n");
  $("bfCli").value = txt;
  try { await navigator.clipboard.writeText(txt); $("bfMsg").textContent = t("cliCopied"); }
  catch (e) { $("bfMsg").textContent = t("cliManual"); }
});
$("bfReset").addEventListener("click", () => { S.bf = clone(M.BF_DEFAULT); saveS(); buildBF(); $("bfMsg").textContent = t("bfDefaults"); });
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
  const sx = Math.abs(lastInp.roll);
  g.fillStyle = "#fff"; g.beginPath(); g.arc(pl + sx * pw, 12 + ph - M.bfRate(sx, S.bf.rates.roll, S.bf.ratesType) / top * ph, 4, 0, 7); g.fill();
}
addEventListener("resize", drawCurve);

// ---------- záložka Ovladač ----------
const CH = ["thr", "yaw", "pitch", "roll"];
let listen = null, wiz = null;
function setDev(type) {
  S.pad.type = type; saveS();
  document.querySelectorAll(".dev").forEach(b => b.setAttribute("aria-pressed", b.dataset.dev === type));
}
document.querySelectorAll(".dev").forEach(b => b.addEventListener("click", () => {
  const was = S.pad.type; setDev(b.dataset.dev);
  if (was !== S.pad.type) { // výchozí rozložení pro nový typ
    if (S.pad.type === "rc") Object.assign(S.pad, {roll:{a:0, i:false}, pitch:{a:1, i:false}, thr:{a:2, i:false}, yaw:{a:3, i:false}});
    else Object.assign(S.pad, {yaw:{a:0, i:false}, thr:{a:1, i:true}, roll:{a:2, i:false}, pitch:{a:3, i:true}});
    S.pad.cal = {}; saveS(); buildPad();
  }
}));
const padBindTxt = b => !b ? "" : b.t === "b" ? t("btnN", {n:b.i}) : t("axisN", {n:b.i}) + (b.d > 0 ? " ▲" : " ▼");
function buildPad() {
  setDev(S.pad.type);
  const n = Math.max(8, pad ? pad.axes.length : 0);
  $("padMap").innerHTML = CH.map(c => `<tr><td>${esc(t("ch_" + c))}</td><td><select id="pa_${c}" style="width:100px" aria-label="${esc(t("ch_" + c))}">${Array.from({length:n}, (_, i) => `<option value="${i}" ${S.pad[c].a === i ? "selected" : ""}>${esc(t("axisN", {n:i}))}</option>`).join("")}</select></td>` +
    `<td><input type="checkbox" id="pi_${c}" ${S.pad[c].i ? "checked" : ""} aria-label="${esc(t("invert"))}"></td><td><div class="bar"><i id="pb_${c}"></i></div></td>` +
    `<td><button class="sm" data-lch="${c}">${esc(t("assign"))}</button></td></tr>`).join("");
  CH.forEach(c => {
    $("pa_" + c).addEventListener("change", e => { S.pad[c].a = +e.target.value; saveS(); });
    $("pi_" + c).addEventListener("change", e => { S.pad[c].i = e.target.checked; saveS(); });
  });
  $("padMap").querySelectorAll("button[data-lch]").forEach(b => b.addEventListener("click", () => startListen({kind:"axis", ch:b.dataset.lch, btn:b})));
  $("actMap").innerHTML = ACTS.map(a => { const B = S.binds[a] || {}; return `<tr><td>${esc(t("act_" + a))}</td><td><span class="tag" id="bp_${a}">${esc(padBindTxt(B.pad))}</span></td>` +
    `<td>${B.key ? `<kbd>${esc(keyName(B.key))}</kbd>` : ""}${a === "menu" ? ` <kbd>Esc</kbd>` : ""}</td>` +
    `<td><div class="row" style="gap:6px;flex-wrap:nowrap"><button class="sm" data-la="${a}">${esc(t("assign"))}</button><button class="sm" data-ca="${a}">${esc(t("clear"))}</button></div></td></tr>`; }).join("");
  $("actMap").querySelectorAll("button[data-la]").forEach(b => b.addEventListener("click", () => startListen({kind:"act", a:b.dataset.la, btn:b})));
  $("actMap").querySelectorAll("button[data-ca]").forEach(b => b.addEventListener("click", () => { S.binds[b.dataset.ca] = {pad:null, key:null}; saveS(); buildPad(); buildKeys(); }));
}
function startListen(l) {
  stopListen();
  pad = getPad();
  if (!pad && l.kind === "axis") { $("padName").textContent = t("padNone"); return; }
  l.base = pad ? [...pad.axes] : []; l.btns = pad ? pad.buttons.map(x => x.pressed) : []; l.t0 = performance.now();
  listen = l;
  l.btn.classList.add("listen");
  l.btn.textContent = l.kind === "axis" ? t("move_" + l.ch) : t("pressNow");
}
function stopListen() { if (listen && listen.btn) { listen.btn.classList.remove("listen"); listen.btn.textContent = t("assign"); } listen = null; }
function runListen() {
  if (!listen) return;
  if (performance.now() - listen.t0 > 10000) { stopListen(); return; }
  if (!pad) return;
  const ax = pad.axes;
  if (listen.kind === "axis") {
    let best = -1, bv = 0.5;
    ax.forEach((v, j) => { const d = Math.abs(v - (listen.base[j] ?? 0)); if (d > bv) { bv = d; best = j; } });
    if (best >= 0) {
      const c = listen.ch, dev = ax[best] - listen.base[best];
      S.pad[c] = {a:best, i:dev < 0}; saveS(); stopListen(); buildPad(); padActive = true;
    }
  } else {
    const bi = pad.buttons.findIndex((b, i) => b.pressed && !listen.btns[i]);
    let b = null;
    if (bi >= 0) b = {t:"b", i:bi};
    else ax.forEach((v, j) => { const d = v - (listen.base[j] ?? 0); if (!b && Math.abs(d) > 0.6) b = {t:"a", i:j, d:Math.sign(d), th:(v + listen.base[j]) / 2}; });
    if (b) {
      // stejné tlačítko nesmí mít dvě akce
      for (const a of ACTS) if (a !== listen.a && S.binds[a] && S.binds[a].pad && JSON.stringify(S.binds[a].pad) === JSON.stringify(b)) S.binds[a].pad = null;
      S.binds[listen.a] = Object.assign({}, S.binds[listen.a], {pad:b}); saveS(); stopListen(); buildPad(); buildKeys(); actPrev = {};
    }
  }
}
// průvodce: páky na střed, pak krouživé pohyby se stopkami. Pozná osy, krajní polohy a typ ovladače.
$("bWiz").addEventListener("click", () => {
  pad = getPad();
  if (!pad) { $("padName").textContent = t("padNone"); return; }
  stopListen();
  wiz = {phase:"rest", t0:performance.now(), base:null, min:[], max:[]};
  $("wiz").hidden = false; $("bWizStop").hidden = false; $("bWiz").hidden = true;
});
$("bWizStop").addEventListener("click", () => endWiz());
function endWiz(msg) { wiz = null; $("wiz").hidden = true; $("bWizStop").hidden = true; $("bWiz").hidden = false; if (msg) toast(msg); }
const ARC = 264;
function runWiz() {
  if (!wiz) return;
  if (!pad) { endWiz(t("padLost")); return; }
  const ax = [...pad.axes], now = performance.now(), el = (now - wiz.t0) / 1000;
  if (wiz.phase === "rest") {
    const D = 2.5;
    $("wizStep").textContent = t("wizRest"); $("wizSub").textContent = t("wizRestSub");
    $("wizNum").textContent = Math.ceil(D - el); $("wizArc").setAttribute("stroke-dashoffset", ARC * (1 - el / D));
    $("wizAxes").innerHTML = "";
    if (el >= D) { wiz.base = ax; wiz.min = ax.slice(); wiz.max = ax.slice(); wiz.phase = "circle"; wiz.t0 = now; }
    return;
  }
  const D = 9;
  ax.forEach((v, j) => { wiz.min[j] = Math.min(wiz.min[j] ?? v, v); wiz.max[j] = Math.max(wiz.max[j] ?? v, v); });
  const range = j => (wiz.max[j] ?? 0) - (wiz.min[j] ?? 0);
  const full = ax.map((_, j) => j).filter(j => range(j) > 1.5);
  $("wizStep").textContent = t("wizCircle"); $("wizSub").textContent = t("wizCircleSub");
  $("wizNum").textContent = Math.max(0, Math.ceil(D - el)); $("wizArc").setAttribute("stroke-dashoffset", ARC * Math.max(0, 1 - el / D));
  $("wizAxes").innerHTML = ax.map((_, j) => `<span class="${range(j) > 1.5 ? "on" : ""}">${esc(t("axisN", {n:j}))} ${Math.round(Math.min(1, range(j) / 2) * 100)}%</span>`).join("");
  if (el < D && !(el > 5 && full.length >= 4)) return;
  // vyhodnocení
  const active = ax.map((_, j) => j).filter(j => range(j) > 1.0);
  if (active.length < 4) { endWiz(t("wizFew")); return; }
  const cal = {};
  active.forEach(j => { cal[j] = {min:wiz.min[j], max:wiz.max[j], c:wiz.base[j]}; });
  // osa, která v klidu stojí na kraji, je plyn vysílačky
  const atEdge = active.filter(j => Math.min(Math.abs(wiz.base[j] - wiz.min[j]), Math.abs(wiz.base[j] - wiz.max[j])) < 0.15 * range(j));
  const rc = atEdge.length > 0 || S.pad.type === "rc";
  const map = {};
  if (rc) {
    const thr = atEdge.includes(2) ? 2 : atEdge.length ? atEdge[0] : active[2];
    map.thr = {a:thr, i:Math.abs(wiz.base[thr] - wiz.max[thr]) < Math.abs(wiz.base[thr] - wiz.min[thr])};
    const rest = active.filter(j => j !== thr); // pořadí kanálů AETR (EdgeTX)
    map.roll = {a:rest[0], i:false}; map.pitch = {a:rest[1], i:false}; map.yaw = {a:rest[2], i:false};
  } else {
    const std = [0, 1, 2, 3].every(j => active.includes(j));
    const o = std ? [0, 1, 2, 3] : active.slice(0, 4);
    map.yaw = {a:o[0], i:false}; map.thr = {a:o[1], i:true}; map.roll = {a:o[2], i:false}; map.pitch = {a:o[3], i:true};
  }
  Object.assign(S.pad, map, {type:rc ? "rc" : "spring", cal});
  saveS(); padActive = true;
  endWiz(t("wizDone"));
  buildPad();
}
// živý náhled: pruhy, osy a 3D dron
let curveT = 0, dYaw = 0, propA = 0, prevUi = performance.now();
function updatePadUI() {
  const now = performance.now(), dt = Math.min(0.1, (now - prevUi) / 1000); prevUi = now;
  if (!$("tBF").hidden && now - curveT > 100) { curveT = now; drawCurve(); }
  if ($("tPad").hidden) return;
  runWiz(); runListen();
  $("padName").textContent = pad ? t("padConnected", {id:pad.id}) : t("padNone");
  const v = {};
  CH.forEach(c => { v[c] = pad ? padAxis(c) : 0; setBar($("pb_" + c), v[c]); });
  $("padAxes").innerHTML = pad ? pad.axes.map((x, i) => `${esc(t("axisN", {n:i}))}: <span class="val" style="float:none">${x.toFixed(2)}</span>`).join(" &nbsp; ") : "";
  ACTS.forEach(a => { const el = $("bp_" + a); if (el) el.style.background = bindOn(S.binds[a] && S.binds[a].pad) ? "var(--acc)" : ""; if (el) el.style.color = bindOn(S.binds[a] && S.binds[a].pad) ? "#11160a" : ""; });
  const thr01 = S.pad.type === "rc" ? (v.thr + 1) / 2 : (v.thr + 1) / 2;
  dYaw += (v.yaw * 0.7 - dYaw) * Math.min(1, dt * 6);
  propA += dt * (8 + 50 * thr01);
  drawDrone({thr:thr01, roll:v.roll, pitch:v.pitch, yaw:dYaw, lx:v.yaw, ly:v.thr, rx:v.roll, ry:v.pitch});
}
function setBar(el, x) { if (!el) return; el.style.left = (x < 0 ? 50 + x * 50 : 50) + "%"; el.style.width = Math.abs(x) * 50 + "%"; }
// jednoduchý 3D dron kreslený na plátno (bez knihoven): kvadrokoptéra X, přední ramena zeleně
function drawDrone(s) {
  const cv = $("drone3d"), W = cv.clientWidth, H = cv.clientHeight, dpr = devicePixelRatio || 1;
  if (!W) return;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const roll = s.roll * 0.6, pitch = s.pitch * 0.5, yaw = -s.yaw, lift = (s.thr - 0.5) * 0.9;
  const cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const body = ([x, y, z]) => { // tělo -> svět: roll kolem x, pitch kolem y, yaw kolem z
    let y1 = y * cr - z * sr, z1 = y * sr + z * cr;
    let x2 = x * cp + z1 * sp, z2 = -x * sp + z1 * cp;
    return [x2 * cy - y1 * sy, x2 * sy + y1 * cy, z2 + lift];
  };
  const vAz = 0.5, vEl = 0.5, ca = Math.cos(vAz), sa = Math.sin(vAz), ce = Math.cos(vEl), se = Math.sin(vEl);
  const sc = Math.min(W, H * 1.25) * 0.25, ox = W / 2, oy = H * 0.40;
  const proj = ([x, y, z]) => { // kamera za dronem, kousek zboku a shora, perspektiva
    const xr = x * ca - y * sa, yr = x * sa + y * ca;
    const depth = xr * ce - z * se, up = xr * se + z * ce;
    const f = 9 / (9 + depth);
    return [ox + yr * sc * f * -1, oy - up * sc * f, depth];
  };
  // stín a mřížka na zemi
  const gz = -1.25;
  g.strokeStyle = "rgba(198,255,61,.10)"; g.lineWidth = 1;
  for (let i = -3; i <= 3; i++) { let a = proj([i * 0.6, -1.8, gz]), b = proj([i * 0.6, 1.8, gz]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    a = proj([-1.8, i * 0.6, gz]); b = proj([1.8, i * 0.6, gz]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  const sh = 1.15 - (lift + 0.45) * 0.5;
  g.fillStyle = "rgba(0,0,0,.45)"; g.beginPath();
  for (let i = 0; i <= 24; i++) { const an = i / 24 * Math.PI * 2, p = proj([Math.cos(an) * 0.9 * sh, Math.sin(an) * 0.9 * sh, gz]); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
  g.fill();
  const items = [];
  const A = 0.85, mot = [[A, -A], [A, A], [-A, -A], [-A, A]];
  mot.forEach(([x, y], i) => {
    const a = proj(body([0, 0, 0])), b = proj(body([x, y, 0]));
    items.push({d:(a[2] + b[2]) / 2, draw:() => { g.strokeStyle = x > 0 ? "#9ed12f" : "#b2473a"; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }});
    const m = proj(body([x, y, 0.08]));
    items.push({d:m[2] - 0.01, draw:() => { g.fillStyle = "#1a201e"; g.strokeStyle = "#a9b3ad"; g.lineWidth = 2; g.beginPath(); g.arc(m[0], m[1], 9, 0, 7); g.fill(); g.stroke(); }});
    const disc = [];
    for (let k2 = 0; k2 <= 20; k2++) { const an = k2 / 20 * Math.PI * 2; disc.push(proj(body([x + Math.cos(an) * 0.5, y + Math.sin(an) * 0.5, 0.18]))); }
    const dir = i === 0 || i === 3 ? 1 : -1;
    items.push({d:m[2] - 0.05, draw:() => {
      g.fillStyle = "rgba(220,240,230,.10)"; g.strokeStyle = "rgba(220,240,230,.35)"; g.lineWidth = 1;
      g.beginPath(); disc.forEach((p, j) => j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.fill(); g.stroke();
      g.strokeStyle = "rgba(240,250,245,.7)"; g.lineWidth = 3;
      for (let bl = 0; bl < 3; bl++) { const an = propA * dir + bl * 2.094, e1 = proj(body([x + Math.cos(an) * 0.48, y + Math.sin(an) * 0.48, 0.18])), c0 = proj(body([x, y, 0.18])); g.beginPath(); g.moveTo(c0[0], c0[1]); g.lineTo(e1[0], e1[1]); g.stroke(); }
    }});
  });
  // tělo, baterie a kamera vpředu
  const box = (x0, x1, y0, y1, z0, z1, top, side) => {
    const P2 = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const tp = P2.map(([x, y]) => proj(body([x, y, z1]))), bt = P2.map(([x, y]) => proj(body([x, y, z0])));
    items.push({d:tp.reduce((a, p) => a + p[2], 0) / 4 - 0.2, draw:() => {
      g.fillStyle = side;
      for (let j = 0; j < 4; j++) { const q = [tp[j], tp[(j + 1) % 4], bt[(j + 1) % 4], bt[j]]; g.beginPath(); q.forEach((p, n) => n ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); }
      g.fillStyle = top; g.beginPath(); tp.forEach((p, n) => n ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill();
    }});
  };
  box(-0.45, 0.45, -0.22, 0.22, -0.04, 0.08, "#2c3632", "#1b2220");
  box(-0.3, 0.25, -0.14, 0.14, 0.08, 0.26, "#4a5752", "#2f3835");
  box(0.38, 0.55, -0.09, 0.09, 0.02, 0.16, "#3b4743", "#232a28");
  const lens = proj(body([0.57, 0, 0.09]));
  items.push({d:lens[2] - 0.3, draw:() => { g.fillStyle = "#0b0f0e"; g.strokeStyle = "#5ab8ff"; g.lineWidth = 2; g.beginPath(); g.arc(lens[0], lens[1], 5, 0, 7); g.fill(); g.stroke(); }});
  items.sort((a, b) => b.d - a.d).forEach(it => it.draw());
  // páky vysílačky dole
  const gs = Math.min(64, W * 0.14), gy = H - gs - 14;
  [[16, s.lx, s.ly, t("leftStick")], [W - gs - 16, s.rx, s.ry, t("rightStick")]].forEach(([x, sx, sy, lb]) => {
    g.strokeStyle = "rgba(255,255,255,.25)"; g.lineWidth = 1.5; g.strokeRect(x, gy, gs, gs);
    g.beginPath(); g.moveTo(x + gs / 2, gy); g.lineTo(x + gs / 2, gy + gs); g.moveTo(x, gy + gs / 2); g.lineTo(x + gs, gy + gs / 2); g.stroke();
    g.fillStyle = "#c6ff3d"; g.beginPath(); g.arc(x + gs / 2 + clamp(sx, -1, 1) * gs / 2, gy + gs / 2 - clamp(sy, -1, 1) * gs / 2, 6, 0, 7); g.fill();
    g.fillStyle = "#a9b3ad"; g.font = "12px Chakra Petch, sans-serif"; g.textAlign = "center"; g.fillText(lb, x + gs / 2, gy - 6); g.textAlign = "left";
  });
}

// ---------- klávesnice: přehled ----------
function buildKeys() {
  const uk = keyName(S.binds.unstuck && S.binds.unstuck.key); // popisek na tlačítku Vyprostit podle přiřazené klávesy
  $("kUnstuck").textContent = uk; $("kUnstuck").hidden = !uk;
  const fixed = [[t("ch_thr"), "<kbd>W</kbd> <kbd>S</kbd>"], [t("ch_yaw"), "<kbd>A</kbd> <kbd>D</kbd>"], [t("ch_pitch"), "<kbd>↑</kbd> <kbd>↓</kbd>"], [t("ch_roll"), "<kbd>←</kbd> <kbd>→</kbd>"]];
  const acts = ACTS.filter(a => S.binds[a] && S.binds[a].key).map(a => [t("act_" + a), `<kbd>${esc(keyName(S.binds[a].key))}</kbd>`]);
  const other = [[t("act_menu"), "<kbd>Esc</kbd> <kbd>M</kbd>"], [t("diag"), "<kbd>F3</kbd>"], [t("fullscreen"), "<kbd>F11</kbd>"]];
  $("keyTable").innerHTML = [...fixed, ...acts, ...other].map(([a, b]) => `<tr><td>${esc(a)}</td><td>${b}</td></tr>`).join("");
  $("quickKeys").innerHTML = [...fixed, ...acts.slice(0, 5)].map(([a, b]) => `${b} ${esc(a.toLowerCase())}`).join(", ");
}

// ---------- aktualizace ve hře ----------
let updInfo = null, updBusy = false;
function showUpd(i) {
  updInfo = i;
  $("updTitle").textContent = t("updTitle", {v:i.version});
  $("updText").textContent = t("updText", {c:i.current});
  $("updNotes").innerHTML = (i.notes || []).map(n => `<li>${esc(n)}</li>`).join("");
  $("updStatus").textContent = i.canInstall ? "" : t("updDev");
  $("updGo").textContent = i.canInstall ? t("updNow") : t("updOpenGh");
  $("updProgWrap").hidden = true; $("updBar").style.width = "0";
  ["updGo", "updLater", "updSkip"].forEach(id => { $(id).disabled = false; });
  $("upd").hidden = false; $("updGo").focus();
}
async function checkUpd(manual) {
  if (!NAT || !NAT.updCheck) return;
  const info = $("updInfo");
  if (manual && info) info.textContent = t("updChecking");
  const i = await NAT.updCheck().catch(e => ({ok:false, error:String(e)}));
  if (!i.ok) { if (manual && info) info.textContent = t("updErr", {e:i.error}); return; }
  if (!i.available) { if (manual && info) info.textContent = t("updNone", {v:i.current}); return; }
  if (manual && info) info.textContent = "";
  if (!manual && store.get("skipVer", "") === i.version) return;
  if (!manual && sim.state !== "off") return; // za letu nerušit
  showUpd(i);
}
$("updGo").addEventListener("click", async () => {
  if (!updInfo) return;
  if (!updInfo.canInstall) { NAT.updOpen(); return; }
  updBusy = true;
  ["updGo", "updLater", "updSkip"].forEach(id => { $(id).disabled = true; });
  $("updProgWrap").hidden = false;
  NAT.onUpdProgress(d => {
    $("updBar").style.width = (d.p * 100).toFixed(1) + "%";
    $("updStatus").textContent = t("updDl", {p:Math.round(d.p * 100), mb:Math.round(d.got / 1048576)});
  });
  const r = await NAT.updInstall().catch(e => ({ok:false, error:String(e)}));
  updBusy = false;
  if (!r.ok) {
    $("updStatus").textContent = t("updFail", {e:r.error});
    ["updGo", "updLater", "updSkip"].forEach(id => { $(id).disabled = false; });
  } else if (r.manual) {
    $("updStatus").textContent = t("updMacManual");
    $("updLater").disabled = false; $("updLater").textContent = t("close");
  } else $("updStatus").textContent = t("updRestart");
});
$("updLater").addEventListener("click", () => { $("upd").hidden = true; $("updLater").textContent = t("updLater"); });
$("updSkip").addEventListener("click", () => { if (updInfo) store.set("skipVer", updInfo.version); $("upd").hidden = true; });

// ---------- smyčka menu (běží i bez mapy) ----------
function uiLoop() {
  if (menuOpen()) { pad = getPad(); pollActions(); updatePadUI(); }
  requestAnimationFrame(uiLoop);
}

// ---------- start aplikace ----------
applyLang();
showMain();
requestAnimationFrame(uiLoop);
setTimeout(() => { if (S.updAuto !== false) checkUpd(false); }, 2500);
// testy a ladění
window.__mfpv = {sim, S, load, checkUpd, showUpd, get dr() { return dr; }, altitude:() => altitude(), get viewer() { return viewer; }, t, setLang:l => { LANG = l; applyLang(); }};
}
