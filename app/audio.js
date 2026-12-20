// MFPV Simulator: zvuk dronu podle skutečné akustiky vrtulí.
// Hlavní tón vrtule je frekvence průchodu listů (BPF = otáčky za sekundu × počet listů).
// Každý motor má vlastní otáčky z fyziky, takže při manévrech slyšíš, jak se motory rozcházejí.
(function (root) {
  "use strict";
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function pinkNoiseBuffer(ac, seconds) {
    const len = Math.floor(ac.sampleRate * seconds), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    }
    return buf;
  }
  function whiteNoiseBuffer(ac, seconds) {
    const len = Math.floor(ac.sampleRate * seconds), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  class DroneAudio {
    constructor(ac) {
      this.ac = ac;
      const t = ac.currentTime;
      this.out = ac.createGain(); this.out.gain.value = 0;
      // poslech ze země: vzdálenost tlumí výšky
      this.air = ac.createBiquadFilter(); this.air.type = "lowpass"; this.air.frequency.value = 18000; this.air.Q.value = 0.5;
      this.comp = ac.createDynamicsCompressor();
      this.comp.threshold.value = -16; this.comp.ratio.value = 4; this.comp.attack.value = 0.005; this.comp.release.value = 0.15;
      const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 45;
      this.bus = ac.createGain();
      this.bus.connect(hp); hp.connect(this.air); this.air.connect(this.comp); this.comp.connect(this.out); this.out.connect(ac.destination);

      // tónová část: 4 vrtule (pila na BPF, měkčí sinus na otáčkách hřídele = nevyváženost)
      this.toneLP = ac.createBiquadFilter(); this.toneLP.type = "lowpass"; this.toneLP.Q.value = 0.7;
      this.peak = ac.createBiquadFilter(); this.peak.type = "peaking"; this.peak.Q.value = 2.2; this.peak.gain.value = 7;
      this.toneG = ac.createGain(); this.toneG.gain.value = 0;
      this.toneLP.connect(this.peak); this.peak.connect(this.toneG); this.toneG.connect(this.bus);
      this.whineG = ac.createGain(); this.whineG.gain.value = 0; this.whineG.connect(this.bus);
      this.props = [0, 1, 2, 3].map(() => {
        const bpf = ac.createOscillator(); bpf.type = "sawtooth";
        const h2 = ac.createOscillator(); h2.type = "triangle";
        const shaft = ac.createOscillator(); shaft.type = "sine";
        const whine = ac.createOscillator(); whine.type = "sine";
        const g = ac.createGain(), g2 = ac.createGain(), gs = ac.createGain(), gw = ac.createGain();
        g.gain.value = 0.18; g2.gain.value = 0.10; gs.gain.value = 0.12; gw.gain.value = 0.25;
        bpf.connect(g); h2.connect(g2); shaft.connect(gs); g.connect(this.toneLP); g2.connect(this.toneLP); gs.connect(this.toneLP);
        whine.connect(gw); gw.connect(this.whineG);
        for (const o of [bpf, h2, shaft, whine]) { o.frequency.value = 200; o.start(t); }
        return {bpf, h2, shaft, whine, g, g2, gs, gw};
      });

      // šumová část: vzduch sekaný listy (šum v pásmu, amplitudově modulovaný frekvencí listů)
      const pink = ac.createBufferSource(); pink.buffer = pinkNoiseBuffer(ac, 3); pink.loop = true;
      const white = ac.createBufferSource(); white.buffer = whiteNoiseBuffer(ac, 2); white.loop = true;
      this.chopBP = ac.createBiquadFilter(); this.chopBP.type = "bandpass"; this.chopBP.Q.value = 0.9;
      this.chopAM = ac.createGain(); this.chopAM.gain.value = 0.55;
      this.chopLFO = ac.createOscillator(); this.chopLFO.type = "sine"; this.chopLFO.frequency.value = 600;
      this.chopDepth = ac.createGain(); this.chopDepth.gain.value = 0.45;
      this.chopLFO.connect(this.chopDepth); this.chopDepth.connect(this.chopAM.gain);
      this.chopG = ac.createGain(); this.chopG.gain.value = 0;
      pink.connect(this.chopBP); this.chopBP.connect(this.chopAM); this.chopAM.connect(this.chopG); this.chopG.connect(this.bus);
      // syčení listů při vysokém zatížení
      this.hissHP = ac.createBiquadFilter(); this.hissHP.type = "highpass"; this.hissHP.frequency.value = 3500;
      this.hissG = ac.createGain(); this.hissG.gain.value = 0;
      white.connect(this.hissHP); this.hissHP.connect(this.hissG); this.hissG.connect(this.bus);
      // vítr podle rychlosti letu
      this.windLP = ac.createBiquadFilter(); this.windLP.type = "lowpass"; this.windLP.frequency.value = 600;
      this.windG = ac.createGain(); this.windG.gain.value = 0;
      pink.connect(this.windLP); this.windLP.connect(this.windG); this.windG.connect(this.bus);
      // prop wash: nízké dunění a třes
      this.pwBP = ac.createBiquadFilter(); this.pwBP.type = "bandpass"; this.pwBP.frequency.value = 260; this.pwBP.Q.value = 1.2;
      this.pwAM = ac.createGain(); this.pwAM.gain.value = 0.5;
      this.pwLFO = ac.createOscillator(); this.pwLFO.frequency.value = 14; const pwD = ac.createGain(); pwD.gain.value = 0.5;
      this.pwLFO.connect(pwD); pwD.connect(this.pwAM.gain);
      this.pwG = ac.createGain(); this.pwG.gain.value = 0;
      pink.connect(this.pwBP); this.pwBP.connect(this.pwAM); this.pwAM.connect(this.pwG); this.pwG.connect(this.bus);
      pink.start(t); white.start(t); this.chopLFO.start(t); this.pwLFO.start(t);
      this.white = white.buffer;

      // vlastní nahrávka
      this.sampleG = ac.createGain(); this.sampleG.gain.value = 0; this.sampleG.connect(this.bus);
      this.src = null;
      this.prevDist = null;
    }

    // st = MFPV.soundState(drone), o = {on, volume, view: "fpv"|"pilot", dist, dt, hoverRpm}
    update(st, o) {
      const ac = this.ac, t = ac.currentTime, k = 0.035;
      let dop = 1, distGain = 1, cutoff = 18000;
      if (o.view === "pilot" && o.dist != null) {
        // Dopplerův jev a útlum vzduchem jako u pilota, který stojí na místě startu
        const vr = this.prevDist == null ? 0 : (o.dist - this.prevDist) / Math.max(o.dt, 1e-3);
        this.prevDist = o.dist;
        dop = clamp(343 / (343 + clamp(vr, -120, 120)), 0.7, 1.4);
        distGain = 1 / Math.max(1, o.dist / 6);
        cutoff = clamp(16000 / (1 + o.dist / 60), 900, 16000);
      } else this.prevDist = null;
      this.air.frequency.setTargetAtTime(cutoff, t, 0.1);

      let avgBpf = 0, load = 0;
      for (let i = 0; i < 4; i++) {
        const shaft = st.rpm[i] / 60 * dop, bpf = shaft * st.blades, P = this.props[i], L = st.load[i];
        P.bpf.frequency.setTargetAtTime(bpf, t, k);
        P.h2.frequency.setTargetAtTime(bpf * 2.0, t, k);
        P.shaft.frequency.setTargetAtTime(shaft, t, k);
        P.whine.frequency.setTargetAtTime(shaft * st.poles, t, k);
        P.g.gain.setTargetAtTime(0.06 + 0.22 * L, t, k);
        P.gw.gain.setTargetAtTime(0.05 + 0.25 * L, t, k);
        avgBpf += bpf / 4; load += L / 4;
      }
      this.toneLP.frequency.setTargetAtTime(clamp(avgBpf * 3.2 + 600, 400, 12000), t, k);
      this.peak.frequency.setTargetAtTime(clamp(avgBpf, 80, 8000), t, k);
      this.chopLFO.frequency.setTargetAtTime(clamp(avgBpf, 20, 6000), t, k);
      this.chopBP.frequency.setTargetAtTime(clamp(avgBpf * 2.2, 200, 9000), t, k);
      const L15 = Math.pow(clamp(load, 0, 1.3), 1.2);
      const syn = this.src ? 0 : 1;
      this.toneG.gain.setTargetAtTime(syn * (0.10 + 0.55 * L15), t, k);
      this.whineG.gain.setTargetAtTime(syn * 0.012 * (0.3 + L15), t, k);
      this.chopG.gain.setTargetAtTime(syn * (0.35 + 1.4 * L15), t, k);
      this.hissG.gain.setTargetAtTime(syn * 0.05 * L15 * L15, t, k);
      const ws = clamp(st.airspeed / 35, 0, 1.6);
      this.windG.gain.setTargetAtTime(ws * ws * 1.1, t, 0.1);
      this.windLP.frequency.setTargetAtTime(300 + ws * 1400, t, 0.1);
      this.pwG.gain.setTargetAtTime(clamp(st.pw, 0, 1) * 1.6, t, 0.05);
      this.pwLFO.frequency.setTargetAtTime(10 + Math.random() * 10, t, 0.2);
      if (this.src) {
        this.src.playbackRate.setTargetAtTime(clamp((st.rpm.reduce((a, b) => a + b, 0) / 4) / (o.hoverRpm || 15000) * dop, 0.3, 3), t, k);
        this.sampleG.gain.setTargetAtTime(0.5 + 0.8 * L15, t, k);
      }
      this.out.gain.setTargetAtTime(o.on ? o.volume * distGain * 0.7 : 0, t, 0.08);
    }

    // náraz: cvaknutí rámu, tupý úder a při silném nárazu i úder vrtulí
    impact(strength) {
      const ac = this.ac, t = ac.currentTime, s = clamp(strength / 12, 0.1, 1);
      const n = ac.createBufferSource(); n.buffer = this.white;
      const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1800; bp.Q.value = 0.8;
      const g = ac.createGain(); g.gain.setValueAtTime(0.9 * s, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09 + 0.1 * s);
      n.connect(bp); bp.connect(g); g.connect(this.bus); n.start(t, Math.random()); n.stop(t + 0.3);
      const th = ac.createOscillator(); th.type = "sine"; th.frequency.setValueAtTime(140, t); th.frequency.exponentialRampToValueAtTime(45, t + 0.15);
      const tg = ac.createGain(); tg.gain.setValueAtTime(1.2 * s, t); tg.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      th.connect(tg); tg.connect(this.bus); th.start(t); th.stop(t + 0.25);
      if (s > 0.45) {
        const n2 = ac.createBufferSource(); n2.buffer = this.white;
        const am = ac.createGain(); am.gain.value = 0;
        const lfo = ac.createOscillator(); lfo.type = "square"; lfo.frequency.value = 55;
        const lg = ac.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
        const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 1;
        const eg = ac.createGain(); eg.gain.setValueAtTime(0.7 * s, t); eg.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        n2.connect(f); f.connect(am); am.connect(eg); eg.connect(this.bus);
        lfo.start(t); n2.start(t, Math.random()); lfo.stop(t + 0.3); n2.stop(t + 0.3);
      }
    }

    async setSample(ab) {
      try {
        const buf = await this.ac.decodeAudioData(ab.slice(0));
        this.clearSample();
        const src = this.ac.createBufferSource(); src.buffer = buf; src.loop = true;
        src.connect(this.sampleG); src.start();
        this.src = src;
        return true;
      } catch (e) { return false; }
    }
    clearSample() { if (this.src) { try { this.src.stop(); } catch (e) {} this.src = null; this.sampleG.gain.value = 0; } }
  }

  root.DroneAudio = DroneAudio;
})(typeof window !== "undefined" ? window : globalThis);
