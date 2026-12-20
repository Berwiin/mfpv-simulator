const M = require("./app/physics.js");
const DT = 1/500, D = 180/Math.PI;
function sim(preset, cfg, secs, inpFn, env = {agl: 50, battery: true, turb: 0, wind: [0,0,0]}, log) {
  const d = M.makeDrone(M.PRESETS[preset]);
  d.p = [0,0,50];
  let t = 0, maxW = 0, nan = false, out = [];
  for (; t < secs; t += DT) {
    const inp = Object.assign({roll:0,pitch:0,yaw:0,s:0,raw:0.5}, inpFn(t, d));
    M.step(d, inp, cfg, Object.assign({}, env, {agl: d.p[2]}), DT);
    if (d.p[2] < 0) M.groundContact(d, d.p[2], DT);
    if (!isFinite(d.p[2]) || !isFinite(d.w[0])) { nan = true; break; }
    if (log && Math.abs((t*1000) % (log*1000)) < DT*1000/2) out.push(log === true ? null : [t.toFixed(2), ...log2(d)]);
  }
  return {d, nan, out};
}
const log2 = d => { const a = M.attitude(d); return [(a.roll*D).toFixed(1),(a.pitch*D).toFixed(1),(d.w[0]*D).toFixed(0), d.v.map(x=>x.toFixed(1)).join("/"), d.p[2].toFixed(1)]; };
const angle = {mode:"angle", assist:true, bf:M.BF_DEFAULT}, acro = {mode:"acro", assist:false, bf:M.BF_DEFAULT};

// rates check vs Betaflight Configurator: ACTUAL 70/670/0 -> max 670; BETAFLIGHT rc 1.0 sr 0.7 ex 0 -> 667
console.log("ACTUAL full", M.bfRate(1, {rc:7,sr:67,ex:0}, "ACTUAL").toFixed(0), "half", M.bfRate(0.5,{rc:7,sr:67,ex:0},"ACTUAL").toFixed(0));
console.log("BF full", M.bfRate(1, {rc:100,sr:70,ex:0}, "BETAFLIGHT").toFixed(0), " KISS full", M.bfRate(1,{rc:100,sr:70,ex:0},"KISS").toFixed(0));

for (const pr of Object.keys(M.PRESETS)) {
  // 1) hover angle assist 5 s
  let r = sim(pr, angle, 5, () => ({}));
  const hov = r.d.p[2].toFixed(2);
  // 2) angle step: full right roll 2 s -> should settle near angleLimit 55
  r = sim(pr, angle, 2, () => ({roll:1}));
  const ang = (M.attitude(r.d).roll*D).toFixed(1);
  // 3) acro: full roll stick 0.5 s -> rate should approach 670 deg/s; measure
  r = sim(pr, acro, 0.6, (t,d) => ({roll:1, raw: Math.sqrt(1/M.PRESETS[pr].twr)}));
  const rate = (r.d.w[0]*D).toFixed(0);
  // 4) step response overshoot of rate: roll 0.5 stick for 0.3s then 0
  let peak = 0; r = sim(pr, acro, 0.5, (t,d) => { if (t<0.3) peak = Math.max(peak, d.w[0]*D); return {roll: t<0.3?0.5:0, raw: Math.sqrt(1/M.PRESETS[pr].twr)}; });
  const target = M.bfRate(0.5,{rc:7,sr:67,ex:0},"ACTUAL");
  const resid = (r.d.w[0]*D).toFixed(0);
  // 5) battery: hover 120 s
  r = sim(pr, angle, 120, () => ({}));
  console.log(pr.padEnd(10), "hover z", hov, "| angle roll", ang, "| acro rate", rate, "| overshoot", (peak/target*100-100).toFixed(0)+"%", "after stop w", resid, "| 2min: V/cell", r.d.vCell.toFixed(2), "A", r.d.amps.toFixed(1), "mAh", r.d.mAh.toFixed(0), "soc", r.d.soc.toFixed(2), r.nan?"NAN":"");
}
// propwash: freestyle, acro, drop then punch
let r = sim("freestyle", acro, 4, (t) => ({raw: t < 1.5 ? 0.08 : 0.45}), undefined, 0.25);
console.log("propwash pw-log:"); console.log(r.out.map(x=>x.join(" ")).join("\n"));
// wind drift in angle with wind 8 m/s east, turb 1
r = sim("heavy", angle, 10, () => ({}), {battery:true, turb:1, wind:[8,0,0]});
console.log("wind 10s drift x", r.d.p[0].toFixed(1), "z", r.d.p[2].toFixed(1));
// high P oscillation check
const hiP = JSON.parse(JSON.stringify(M.BF_DEFAULT)); hiP.pid.roll = {p:120,i:80,d:0,f:120};
peak = 0; r = sim("freestyle", {mode:"acro",bf:hiP}, 0.6, (t,d)=>{ if (t>0.1) peak=Math.max(peak,Math.abs(d.w[0]*D)); return {roll: t<0.1?0.5:0, raw:0.36};});
console.log("P120 D0 ringing after release peak deg/s", peak.toFixed(0), " end", (r.d.w[0]*D).toFixed(1));
// kontroly pro CI
const assert = require("assert");
assert.strictEqual(Math.round(M.bfRate(1, {rc:7, sr:67, ex:0}, "ACTUAL")), 670);
assert.strictEqual(Math.round(M.bfRate(1, {rc:100, sr:70, ex:0}, "BETAFLIGHT")), 667);
for (const pr of Object.keys(M.PRESETS)) {
  const t = sim(pr, angle, 5, () => ({}));
  assert.ok(!t.nan && Math.abs(t.d.p[2] - 50) < 0.5, pr + ": dron neudrží výšku");
}
console.log("Všechny kontroly prošly");
