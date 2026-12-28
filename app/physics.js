// MFPV Simulator: fyzikální model kvadrokoptéry a letový kontrolér.
// Bez závislostí, aby šel testovat v Node.js. Souřadnice: svět ENU (x východ, y sever, z nahoru),
// tělo dronu x dopředu, y doleva, z nahoru. Kvaternion [w, x, y, z] otáčí z těla do světa.
(function (root) {
  "use strict";
  const G = 9.81, RHO = 1.225;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  // ---------- vektory a kvaterniony ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function qmul(a, b) {
    return [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
      a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
      a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
      a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
  }
  function qnorm(q) { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; }
  function qrot(q, v) { // tělo -> svět
    const [w, x, y, z] = q;
    const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
    return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
  }
  const qinvrot = (q, v) => qrot([q[0], -q[1], -q[2], -q[3]], v); // svět -> tělo
  function qaxis(ax, ang) { const s = Math.sin(ang / 2), l = len(ax) || 1; return [Math.cos(ang / 2), ax[0] / l * s, ax[1] / l * s, ax[2] / l * s]; }

  // ---------- šum pro turbulence a prop wash ----------
  function lpNoise(tau) { return {v: 0, tau}; }
  function stepNoise(n, dt, sigma) { // Ornstein–Uhlenbeck: filtrovaný šum s rozptylem sigma²
    const a = Math.exp(-dt / n.tau);
    n.v = n.v * a + sigma * Math.sqrt(1 - a * a) * gauss();
    return n.v;
  }
  function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  // ---------- baterie LiPo: napětí článku naprázdno podle nabití (změřená křivka typického LiPo) ----------
  const OCV = [[0, 3.27], [0.03, 3.45], [0.08, 3.55], [0.15, 3.63], [0.25, 3.69], [0.35, 3.73], [0.45, 3.77], [0.55, 3.81],
    [0.65, 3.86], [0.75, 3.93], [0.85, 4.02], [0.93, 4.10], [1, 4.20]];
  function ocv(soc) {
    for (let i = 1; i < OCV.length; i++) if (soc <= OCV[i][0]) {
      const [a, va] = OCV[i - 1], [b, vb] = OCV[i];
      return va + (vb - va) * (soc - a) / (b - a);
    }
    return 4.2;
  }

  // ---------- předvolby dronů ----------
  // capAh = kapacita baterie, typické sady pro daný dron
  const PRESETS = {
    whoop: {name: "Cinewhoop 3\" (0,35 kg)", mass: 0.35, twr: 5, cells: 4, capAh: 0.85},
    freestyle: {name: "Freestyle 5\" (0,65 kg)", mass: 0.65, twr: 8, cells: 6, capAh: 1.3},
    heavy: {name: "Těžký FPV (1,5 kg)", mass: 1.5, twr: 5.5, cells: 6, capAh: 2.2},
    longrange: {name: "Long range 7\" (1,0 kg)", mass: 1.0, twr: 5, cells: 6, capAh: 3.0},
    lifter: {name: "Cinelifter 8\" (2,8 kg)", mass: 2.8, twr: 3, cells: 6, capAh: 5.0}
  };

  // ---------- konstrukce dronu ----------
  function makeDrone(o) {
    const m = o.mass, s = Math.cbrt(m / 0.65);            // měřítko velikosti proti 5" dronu
    const a = 0.078 * s;                                  // vzdálenost motoru od středu v ose x i y
    const Tmax = o.twr * m * G / 4;                       // max. tah jednoho motoru při plné baterii
    const rpmMax = 39000 / Math.pow(s, 1.3);              // otáčky při plném plynu (větší vrtule = pomalejší)
    const d = {
      m, s, a, Tmax, cells: o.cells || 6,
      I: [0.0030 * m * s * s, 0.0032 * m * s * s, 0.0058 * m * s * s], // setrvačnost (kg m²)
      tauM: 0.020 * Math.pow(s, 1.5),                     // časová konstanta motoru
      kq: 0.015 * s,                                      // reakční moment vrtule na 1 N tahu (m)
      Jm: 2.2e-6 * Math.pow(s, 4),                        // setrvačnost rotoru (kg m²)
      CdA: [0.010 * s * s, 0.011 * s * s, 0.030 * s * s], // odpor rámu v osách těla (m²)
      kH: 0.012,                                          // odpor rotorů do strany (N na N tahu na m/s)
      propR: 0.0635 * s,
      wMax0: rpmMax * Math.PI / 30,
      capAh: o.capAh || 1.3 * m / 0.65,                   // kapacita baterie
      // vnitřní odpor článku: 1300 mAh LiPo kolem 5,5 mΩ, větší sada má odpor menší
      r0: 0.0055 * 1.3 / (o.capAh || 1.3 * m / 0.65),
      // motory: FR, FL, RR, RL; dir +1 = vrtule se točí proti směru hodinek při pohledu shora
      mot: [[a, -a, -1], [a, a, 1], [-a, -a, 1], [-a, a, -1]]
    };
    d.diskA = Math.PI * d.propR * d.propR;
    d.Imax = 0; // jen pro HUD
    reset(d, [0, 0, 0], 0);
    return d;
  }
  function reset(d, pos, headingRad) {
    d.p = pos.slice(); d.v = [0, 0, 0]; d.w = [0, 0, 0];
    d.q = qaxis([0, 0, 1], Math.PI / 2 - headingRad);
    const hover = Math.sqrt(d.m * G / 4 / d.Tmax);
    d.om = [0, 1, 2, 3].map(() => hover * d.wMax0);
    d.soc = 1; d.vCell = 4.2; d.vRest = 4.2; d.amps = 0; d.mAh = 0; d.v1 = 0; d.ampsAvg = 0; d.watts = 0;
    d.iErr = [0, 0, 0]; d.vzI = 0; d.wdPrev = null;
    d.pwN = [lpNoise(0.025), lpNoise(0.025), lpNoise(0.04)]; d.pw = 0;
    d.turb = [lpNoise(1.4), lpNoise(1.4), lpNoise(0.9)];
    d.T = [0, 1, 2, 3].map(() => d.m * G / 4); d.dOm = [0, 0, 0, 0];
    d.contact = false;
  }

  // ---------- pomocné stavy ----------
  function attitude(d) {
    const f = qrot(d.q, [1, 0, 0]), l = qrot(d.q, [0, 1, 0]), u = qrot(d.q, [0, 0, 1]);
    return {pitch: Math.asin(clamp(-f[2], -1, 1)), roll: Math.asin(clamp(l[2], -1, 1)), up: u, fwd: f, heading: Math.atan2(f[0], f[1])};
  }
  const vbat = d => d.vCell * d.cells;
  const wMaxNow = d => d.wMax0 * clamp(d.vCell / 4.2, 0, 1.02);
  // zbývající čas letu v minutách při průměrném odběru (do 20 % kapacity)
  const flightLeft = d => d.ampsAvg > 0.5 ? Math.max(0, d.soc - 0.2) * d.capAh / d.ampsAvg * 60 : null;

  // ---------- Betaflight konfigurace ----------
  // PID jako Betaflight 4.5 pro 5" dron. Rates jsou měkčí než v Betaflightu (70 / 670), aby se dalo létat
  // i s gamepadem: střed 20 °/s, max 500 °/s, expo 0,30. Přesné rates Betaflightu jsou v předvolbách.
  const BF_DEFAULT = {
    ratesType: "ACTUAL",
    rates: {roll: {rc: 2, sr: 50, ex: 30}, pitch: {rc: 2, sr: 50, ex: 30}, yaw: {rc: 3, sr: 35, ex: 20}},
    pid: {roll: {p: 45, i: 80, d: 30, f: 120}, pitch: {p: 47, i: 84, d: 34, f: 125}, yaw: {p: 45, i: 80, d: 0, f: 120}},
    thrMid: 50, thrExpo: 0, thrLimit: 100, idle: 5.5, angleLimit: 45
  };
  // Přesné vzorce z Betaflightu (src/main/fc/rc.c). x = výchylka páky -1..1, výsledek °/s.
  function bfRate(x, r, type) {
    const ax = Math.abs(x);
    if (type === "BETAFLIGHT") {
      let rc = r.rc / 100; if (rc > 2) rc += 14.54 * (rc - 2);
      const ex = r.ex / 100, sr = r.sr / 100;
      let c = x;
      if (ex) c = x * ax ** 3 * ex + x * (1 - ex);
      let rate = 200 * rc * c;
      if (sr) rate *= 1 / clamp(1 - ax * sr, 0.01, 1);
      return clamp(rate, -1998, 1998);
    }
    if (type === "KISS") {
      const ex = r.ex / 100, use = 1 / clamp(1 - ax * r.sr / 100, 0.01, 1);
      const c = (x ** 3 * ex + x * (1 - ex)) * r.rc / 1000;
      return clamp(2000 * use * c, -1998, 1998);
    }
    // ACTUAL: rc = střední citlivost / 10, sr = max. rychlost / 10
    const center = r.rc * 10, max = r.sr * 10, ex = r.ex / 100;
    const expof = ax * (x ** 5 * ex + x * (1 - ex));
    return clamp(x * center + Math.max(0, max - center) * expof, -1998, 1998);
  }
  // křivka plynu jako v Betaflightu (thr_mid, thr_expo, throttle_limit, motor idle)
  function bfThrottle(t, bf) {
    const m = bf.thrMid / 100, e = bf.thrExpo / 100, tmp = t - m, y = tmp > 0 ? 1 - m : m;
    let out = y > 0 ? m + tmp * ((1 - e) + e * tmp * tmp / (y * y)) : t;
    out *= bf.thrLimit / 100;
    const idle = bf.idle / 100;
    return idle + (1 - idle) * clamp(out, 0, 1);
  }
  // Import z Betaflight CLI (výstup příkazu diff all nebo dump).
  function parseBetaflight(text, base) {
    const bf = JSON.parse(JSON.stringify(base || BF_DEFAULT));
    const prof = {}, rprof = {};
    let p = 0, rp = 0, selP = null, selR = null, found = 0;
    const AX = ["roll", "pitch", "yaw"];
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim();
      let m;
      if ((m = line.match(/^profile\s+(\d+)/i))) { p = +m[1]; selP = p; continue; }
      if ((m = line.match(/^rateprofile\s+(\d+)/i))) { rp = +m[1]; selR = rp; continue; }
      if (!(m = line.match(/^set\s+(\w+)\s*=\s*(\S+)/i))) continue;
      const k = m[1].toLowerCase(), v = m[2].toUpperCase();
      const R = rprof[rp] = rprof[rp] || {}, P = prof[p] = prof[p] || {};
      if (k === "rates_type") R.type = v;
      else if ((m = k.match(/^(roll|pitch|yaw)_(rc_rate|srate|expo)$/))) R[m[1] + "_" + m[2]] = +v;
      else if (k === "thr_mid") R.thrMid = +v;
      else if (k === "thr_expo") R.thrExpo = +v;
      else if (k === "throttle_limit_percent") R.thrLimit = +v;
      else if ((m = k.match(/^([pidf])_(roll|pitch|yaw)$/))) P[k] = +v;
      else if (k === "angle_limit" || k === "level_limit") P.angleLimit = +v;
      else if (k === "dshot_idle_value") bf.idle = +v / 100;
      else continue;
      found++;
    }
    // diff all končí výběrem aktivního profilu; ten poslední vyhrává
    const R = rprof[selR ?? 0] || rprof[0] || {}, P = prof[selP ?? 0] || prof[0] || {};
    if (R.type) bf.ratesType = R.type;
    for (const a of AX) {
      if (R[a + "_rc_rate"] != null) bf.rates[a].rc = R[a + "_rc_rate"];
      if (R[a + "_srate"] != null) bf.rates[a].sr = R[a + "_srate"];
      if (R[a + "_expo"] != null) bf.rates[a].ex = R[a + "_expo"];
      for (const t of ["p", "i", "d", "f"]) if (P[t + "_" + a] != null) bf.pid[a][t] = P[t + "_" + a];
    }
    for (const k of ["thrMid", "thrExpo", "thrLimit"]) if (R[k] != null) bf[k] = R[k];
    if (P.angleLimit != null) bf.angleLimit = P.angleLimit;
    return {bf, found};
  }

  // ---------- letový kontrolér (jako Betaflight: rate PID s D a feedforward, Angle, airmode) ----------
  function rateCurve(x, cfg) { // zpětná kompatibilita
    const e = cfg.expo, r = cfg.rate * Math.PI / 180;
    return Math.sign(x) * r * (Math.abs(x) * (1 - e) + Math.abs(x) ** 3 * e);
  }
  const DEG = Math.PI / 180, AXN = ["roll", "pitch", "yaw"];
  function controller(d, inp, cfg, dt) {
    const bf = cfg.bf || BF_DEFAULT;
    const att = attitude(d);
    let wd;
    if (cfg.mode === "angle") {
      const maxA = bf.angleLimit * DEG, k = 6;
      wd = [clamp(k * (inp.roll * maxA - att.roll), -6, 6), clamp(k * (inp.pitch * maxA - att.pitch), -6, 6),
        -bfRate(inp.yaw, bf.rates.yaw, bf.ratesType) * DEG * 0.5];
    } else {
      wd = [bfRate(inp.roll, bf.rates.roll, bf.ratesType) * DEG, bfRate(inp.pitch, bf.rates.pitch, bf.ratesType) * DEG,
        -bfRate(inp.yaw, bf.rates.yaw, bf.ratesType) * DEG];
    }
    // rate smyčka. Základní zesílení odpovídá výchozímu PID Betaflightu, čísla z konfigurace ho škálují.
    // P víc = ostřejší, ale s pomalými motory začne kmitat; D tlumí; I drží směr proti větru; F zrychlí odezvu na páky.
    const kp0 = 0.6 / d.tauM, kd0 = 0.15, kf0 = 0.35;
    if (!d.wdPrev) d.wdPrev = wd.slice(), d.wPrev = d.w.slice(), d.dTerm = [0, 0, 0];
    const tq = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const g = bf.pid[AXN[i]];
      const kp = kp0 * g.p / 45, ki = kp0 * 1.5 * g.i / 80, kd = kd0 * g.d / 30, kf = kf0 * g.f / 120;
      const e = wd[i] - d.w[i];
      d.iErr[i] = clamp(d.iErr[i] + e * dt, -0.6, 0.6);
      const dw = (d.w[i] - d.wPrev[i]) / dt;            // úhlové zrychlení z gyra, filtrované
      d.dTerm[i] += (dw - d.dTerm[i]) * Math.min(1, dt * 2 * Math.PI * 90);
      const ff = clamp((wd[i] - d.wdPrev[i]) / dt, -400, 400);
      tq[i] = d.I[i] * (kp * e + ki * d.iErr[i] - kd * d.dTerm[i] + kf * ff);
    }
    d.wdPrev = wd; d.wPrev = d.w.slice();
    // kolektivní tah
    let Tc;
    if (cfg.mode === "angle" && cfg.assist) {
      // asistence: páka plynu určuje rychlost stoupání (až 16 m/s) a klesání (až 9 m/s)
      const vzT = inp.s > 0 ? inp.s * 16 : inp.s * 9;
      const e = vzT - d.v[2];
      d.vzI = clamp(d.vzI + e * dt, -4, 4);
      Tc = d.m * (G + 6.0 * e + 2.0 * d.vzI) / Math.max(0.45, att.up[2]);
    } else {
      const u = bfThrottle(clamp(inp.raw, 0, 1), bf);
      Tc = 4 * d.Tmax * u * u;
      d.vzI = 0;
    }
    const tAvail = d.Tmax * (wMaxNow(d) / d.wMax0) ** 2, tMin = d.Tmax * 0.0009;
    Tc = clamp(Tc, 4 * tMin, 4 * tAvail);
    // mixer pro X rám
    const T = d.mot.map(([x, y, dir]) => Tc / 4 + tq[0] * Math.sign(y) / (4 * d.a) - tq[1] * Math.sign(x) / (4 * d.a) - tq[2] * dir / (4 * d.kq));
    // airmode: posun celé sady, aby se vešla do rozsahu, přednost má poloha dronu
    const hi = Math.max(...T), lo = Math.min(...T);
    let shift = 0;
    if (hi > tAvail) shift = tAvail - hi;
    if (lo + shift < tMin) shift = tMin - lo;
    const wNow = wMaxNow(d);
    return T.map(t => Math.min(wNow, d.wMax0 * Math.sqrt(clamp(t + shift, tMin, tAvail) / d.Tmax)));
  }

  // ---------- jeden krok simulace ----------
  // env: {agl (výška nad zemí, nebo null), wind [E,N,U] m/s, turb 0..1, battery bool}
  function step(d, inp, cfg, env, dt) {
    const cmd = controller(d, inp, cfg, dt);
    const wNow = wMaxNow(d);
    // motory: první řád, omezené napětím baterie
    for (let i = 0; i < 4; i++) {
      const prev = d.om[i];
      d.om[i] += (Math.min(cmd[i], wNow) - d.om[i]) * Math.min(1, dt / d.tauM);
      d.dOm[i] = (d.om[i] - prev) / dt;
    }
    // vítr a turbulence (silnější výš nad zemí)
    const agl = env.agl == null ? 50 : Math.max(0, env.agl);
    const prof = clamp(Math.log(Math.max(agl, 0.3) / 0.1) / Math.log(40 / 0.1), 0.25, 1.35);
    const wspd = len(env.wind || [0, 0, 0]);
    const sig = (env.turb || 0) * (0.25 + 0.22 * wspd);
    const wind = [(env.wind ? env.wind[0] : 0) * prof + stepNoise(d.turb[0], dt, sig),
      (env.wind ? env.wind[1] : 0) * prof + stepNoise(d.turb[1], dt, sig),
      stepNoise(d.turb[2], dt, sig * 0.5)];
    const vr = qinvrot(d.q, [d.v[0] - wind[0], d.v[1] - wind[1], d.v[2] - wind[2]]); // vzduch v těle
    const hsp = Math.hypot(vr[0], vr[1]);
    // efekt země: víc tahu těsně u povrchu
    const h = Math.max(agl, d.propR * 0.6);
    const ge = clamp(1 / (1 - (d.propR / (4 * h)) ** 2), 1, 1.25);
    // prop wash: klesání do vlastního proudu vzduchu rozkmitá drona a sebere tah
    const Tsum0 = d.om.reduce((acc, o) => acc + d.Tmax * (o / d.wMax0) ** 2, 0);
    d.pw = clamp((-vr[2] - 1.5) / 4, 0, 1) * clamp(1 - hsp / 9, 0, 1) * clamp(Tsum0 / (d.m * G), 0, 1.5);
    const pwLoss = 1 - 0.22 * d.pw;
    // tah motorů
    let Tsum = 0;
    for (let i = 0; i < 4; i++) { d.T[i] = d.Tmax * (d.om[i] / d.wMax0) ** 2 * ge * pwLoss; Tsum += d.T[i]; }
    // síly v těle
    const Fb = [-d.kH * Tsum * vr[0], -d.kH * Tsum * vr[1], Tsum];
    for (let k = 0; k < 3; k++) Fb[k] -= 0.5 * RHO * d.CdA[k] * Math.abs(vr[k]) * vr[k];
    const Fw = qrot(d.q, Fb);
    const acc = [Fw[0] / d.m, Fw[1] / d.m, Fw[2] / d.m - G];
    // momenty
    const tq = [0, 0, 0];
    for (let i = 0; i < 4; i++) {
      const [x, y, dir] = d.mot[i];
      tq[0] += y * d.T[i];
      tq[1] -= x * d.T[i];
      tq[2] -= dir * (d.kq * d.T[i] + d.Jm * d.dOm[i]); // reakce vrtule + roztáčení rotoru
    }
    const pwA = d.pw * d.m * G * d.a * 0.08;
    tq[0] += stepNoise(d.pwN[0], dt, pwA); tq[1] += stepNoise(d.pwN[1], dt, pwA); tq[2] += stepNoise(d.pwN[2], dt, pwA * 0.3);
    for (let k = 0; k < 3; k++) tq[k] -= 0.0009 * d.s ** 4 * d.w[k] * (1 + Math.abs(d.w[k])); // aerodynamické tlumení rotace
    // Eulerovy rovnice
    const Iw = [d.I[0] * d.w[0], d.I[1] * d.w[1], d.I[2] * d.w[2]], gyro = cross(d.w, Iw);
    for (let k = 0; k < 3; k++) d.w[k] += (tq[k] - gyro[k]) / d.I[k] * dt;
    const wm = len(d.w);
    if (wm > 1e-9) d.q = qnorm(qmul(d.q, qaxis(d.w, wm * dt)));
    for (let k = 0; k < 3; k++) { d.v[k] += acc[k] * dt; d.p[k] += d.v[k] * dt; }
    // baterie: výkon z ideálního indukovaného výkonu vrtulí. Účinnost soustavy (vrtule, motor, ESC) klesá
    // při velké zátěži, protože motory se zahřívají. K tomu letový kontrolér, kamera a vysílač videa.
    let P = 0, load = 0;
    for (let i = 0; i < 4; i++) { P += Math.pow(Math.max(0, d.T[i]), 1.5) / Math.sqrt(2 * RHO * d.diskA); load += d.T[i] / d.Tmax / 4; }
    const eta = clamp(0.48 - 0.14 * load * load, 0.3, 0.5);
    P = P / eta + 4.5;
    // model článku: napětí naprázdno, vnitřní odpor (roste u prázdné baterie) a polarizace, která se po
    // ubrání plynu během pár sekund vrátí. Proto napětí při plném plynu spadne a pak se zase zvedne.
    const vOcCell = ocv(d.soc), r0 = d.r0 * (1 + 1.6 * Math.pow(1 - d.soc, 3)), r1 = d.r0 * 0.7;
    const vTermPrev = Math.max(2.5, d.vCell) * d.cells;
    d.amps = P / vTermPrev;
    d.v1 += (d.amps * r1 - d.v1) * Math.min(1, dt / 12);
    d.vCell = Math.max(2.8, vOcCell - d.amps * r0 - d.v1);
    d.vRest = vOcCell;
    d.watts = d.amps * d.vCell * d.cells;
    d.ampsAvg += (d.amps - d.ampsAvg) * Math.min(1, dt / 20);
    d.mAh += d.amps * dt / 3.6; // spotřeba se měří i s neomezenou baterií, jen se nevybíjí
    if (env.battery) d.soc = Math.max(0, d.soc - d.amps * dt / 3600 / d.capAh);
    d.wind = wind;
    return acc;
  }

  // ---------- kontakt se zemí: odraz, tření a uložení na nohy ----------
  // vrací rychlost nárazu kolmo k zemi (m/s), nebo 0
  function groundContact(d, agl, dt) {
    if (agl > 0.04) { d.contact = false; return 0; }
    d.p[2] += 0.04 - agl;
    let impact = 0;
    if (d.v[2] < 0) {
      impact = -d.v[2];
      d.v[2] = impact > 1.5 ? impact * 0.25 : 0;       // odskok jen při tvrdším dopadu
    }
    const f = Math.exp(-dt * 7);
    d.v[0] *= f; d.v[1] *= f;
    // nohy rámu: srovnají drona, když netlačí motory
    const Tsum = d.T.reduce((a, b) => a + b, 0);
    if (Tsum < d.m * G * 0.9) {
      const att = attitude(d);
      d.w[0] += (-att.roll * 18 - d.w[0] * 6) * dt;
      d.w[1] += (-att.pitch * 18 - d.w[1] * 6) * dt;
      d.w[2] *= Math.exp(-dt * 8);
    }
    d.contact = true;
    return impact;
  }

  // ---------- zvukové parametry pro audio engine ----------
  function soundState(d) {
    return {
      rpm: d.om.map(o => o * 30 / Math.PI),
      load: d.T.map(t => clamp(t / d.Tmax, 0, 1.3)),
      pw: d.pw, airspeed: len(d.v), blades: 3, poles: 7
    };
  }

  const API = {G, PRESETS, BF_DEFAULT, flightLeft, ocv, bfRate, bfThrottle, parseBetaflight, makeDrone, reset, step, groundContact, attitude, vbat, soundState, qrot, qinvrot, qmul, qaxis, qnorm, rateCurve};
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.MFPV = API;
})(typeof window !== "undefined" ? window : globalThis);
