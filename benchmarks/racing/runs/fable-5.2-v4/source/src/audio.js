// Audio: recorded loops only (assets/audio, see ASSET-LICENSES.md). Engine = constant-RPM band loops, pitch-shifted + crossfaded,
// never restarted. Buses: engine / sfx / ambience / ai -> master -> limiter -> ceiling (-1 dBFS) -> output (+ PCM tap for verification).
import { clamp, lerp, smoothstep } from './util.js';

const FILES = ['engA_0', 'engA_1', 'engA_2', 'engA_3', 'engA_4', 'engA_5', 'engB_0', 'engB_1', 'engB_2', 'engB_3', 'squeal', 'roll_asphalt', 'roll_gravel', 'roll_dirt', 'wind', 'scrape', 'nitro', 'nitro_start', 'pop', 'impact_a', 'impact_b', 'click',
  'amb_ocean', 'amb_gulls', 'amb_wind', 'amb_village', 'amb_bell', 'amb_birds', 'amb_cicadas', 'amb_crickets'];
// F(rpm): dominant frequency the engine should have at a given normalised rpm; bands are rate-matched to it.
export const ENGINES = {
  gt: { name: 'flat-plane four (OGA racing loops)', bands: [['engA_0', 43], ['engA_1', 59], ['engA_2', 65], ['engA_3', 70], ['engA_4', 72], ['engA_5', 76]], fLo: 39, fHi: 132, curve: 0.9, gain: 1.0, offCut: 420, tone: 2400 },
  hatch: { name: 'cross-plane V8 (Freesound recordings)', bands: [['engB_0', 108], ['engB_1', 143], ['engB_2', 181], ['engB_3', 211]], fLo: 92, fHi: 318, curve: 1.0, gain: 0.8, offCut: 520, tone: 5200 },
};

class EngineVoice {
  constructor(sys, model, dest) {
    const ctx = sys.ctx; this.sys = sys; this.cfg = ENGINES[model] || ENGINES.gt; this.out = ctx.createGain(); this.out.gain.value = 0; this.out.connect(dest);
    // on-throttle layer: full spectrum + presence; off-throttle layer: the same recordings through a low-pass (overrun burble), crossfaded by load
    this.sum = ctx.createGain(); this.on = ctx.createGain(); this.off = ctx.createGain(); this.offLP = ctx.createBiquadFilter(); this.offLP.type = 'lowpass'; this.offLP.frequency.value = this.cfg.offCut; this.offLP.Q.value = 0.7;
    this.onShelf = ctx.createBiquadFilter(); this.onShelf.type = 'highshelf'; this.onShelf.frequency.value = this.cfg.tone; this.onShelf.gain.value = 4;
    this.sum.connect(this.onShelf); this.onShelf.connect(this.on); this.on.connect(this.out); this.sum.connect(this.offLP); this.offLP.connect(this.off); this.off.connect(this.out);
    const n = this.cfg.bands.length; this.bands = this.cfg.bands.map(([name, f0], k) => { const src = ctx.createBufferSource(); src.buffer = sys.buf[name]; src.loop = true; const g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(this.sum); src.start(0, Math.random() * 0.2);
      return { src, g, f0, center: Math.log(lerp(this.cfg.fLo, this.cfg.fHi * 0.9, n === 1 ? 0 : k / (n - 1))) }; });
    this.level = 0; this.restarts = 0;
  }
  // rn: normalised rpm 0..1, load: throttle 0..1, vol: linear gain, rateMul: Doppler etc.
  set(rn, load, vol, rateMul = 1, cut = 1) {
    const c = this.cfg, t = this.sys.ctx.currentTime; const F = lerp(c.fLo, c.fHi, Math.pow(clamp(rn, 0, 1), c.curve)); const lf = Math.log(F); const B = this.bands;
    for (let k = 0; k < B.length; k++) { const b = B[k]; let w; if (k === 0 && lf <= b.center) w = 1; else if (k === B.length - 1 && lf >= b.center) w = 1; else { const lo = k > 0 ? B[k - 1].center : b.center - 1, hi = k < B.length - 1 ? B[k + 1].center : b.center + 1; w = lf < b.center ? (lf - lo) / (b.center - lo) : (hi - lf) / (hi - b.center); w = clamp(w, 0, 1); }
      b.g.gain.setTargetAtTime(Math.sin(w * Math.PI / 2), t, 0.03); b.src.playbackRate.setTargetAtTime(clamp(F / b.f0 * rateMul, 0.3, 3.2), t, 0.025); }
    this.on.gain.setTargetAtTime((0.3 + 0.7 * load) * (0.75 + 0.45 * rn), t, 0.04); this.off.gain.setTargetAtTime((1 - load) * 0.85, t, 0.06); this.offLP.frequency.setTargetAtTime(c.offCut * (0.8 + 1.4 * rn), t, 0.05);
    this.out.gain.setTargetAtTime(vol * c.gain * cut, t, 0.02); this.level = vol; this.F = F;
  }
  stop() { const t = this.sys.ctx.currentTime; this.out.gain.setTargetAtTime(0, t, 0.05); for (const b of this.bands) { try { b.src.stop(t + 0.3); } catch (e) { } } setTimeout(() => { try { this.out.disconnect(); } catch (e) { } }, 500); }
}

export class AudioSys {
  constructor(world) { this.world = world; this.buf = {}; this.ready = false; this.ctx = null; this.race = null; this.cockpit = false; this.scene = 'menu'; this.vol = { volMaster: 0.8, volEngine: 0.8, volSfx: 0.8, volAmbience: 0.7 }; this.ev = { shift: 0, impact: 0, limiter: false }; this.stats = { shots: 0, shifts: 0, impacts: 0, activeAiVoices: 0, engineRestarts: 0 }; this.rec = null; this.night = false; this.t = 0; }
  async load(onProgress = () => { }) {
    const AC = window.AudioContext || window.webkitAudioContext; const ctx = this.ctx = new AC({ sampleRate: 44100, latencyHint: 'interactive' }); let done = 0;
    await Promise.all(FILES.map(async name => { const ab = await (await fetch(`assets/audio/${name}.wav`)).arrayBuffer(); this.buf[name] = await ctx.decodeAudioData(ab); onProgress(++done / FILES.length); }));
    const g = () => ctx.createGain(); const B = this.bus = { engine: g(), sfx: g(), amb: g(), ai: g(), master: g(), car: g() };
    // interior filter for cockpit view (engine + road noise + AI heard through the cabin)
    this.cabin = ctx.createBiquadFilter(); this.cabin.type = 'lowpass'; this.cabin.frequency.value = 20000; this.cabin.Q.value = 0.5; this.cabinAmb = ctx.createBiquadFilter(); this.cabinAmb.type = 'lowpass'; this.cabinAmb.frequency.value = 20000;
    B.engine.connect(B.car); B.sfx.connect(B.car); B.ai.connect(B.car); B.car.connect(this.cabin); this.cabin.connect(B.master); B.amb.connect(this.cabinAmb); this.cabinAmb.connect(B.master);
    // master: bus compressor as limiter, then a fixed ceiling so the output can never exceed -1 dBFS
    this.limiter = ctx.createDynamicsCompressor(); this.limiter.threshold.value = -9; this.limiter.knee.value = 4; this.limiter.ratio.value = 20; this.limiter.attack.value = 0.002; this.limiter.release.value = 0.12;
    this.ceiling = ctx.createWaveShaper(); const N = 2049, curve = new Float32Array(N), CEIL = 0.88; for (let i = 0; i < N; i++) { const x = i / (N - 1) * 2 - 1; curve[i] = Math.tanh(x * 1.6) / Math.tanh(1.6) * CEIL; } this.ceiling.curve = curve; this.ceilingValue = CEIL;
    this.pre = g(); this.pre.gain.value = 0.62; B.master.connect(this.limiter); this.limiter.connect(this.pre); this.pre.connect(this.ceiling); this.ceiling.connect(ctx.destination);
    // verification taps: MediaStream (for the lap video) and raw PCM of the master bus
    this.streamDest = ctx.createMediaStreamDestination(); this.ceiling.connect(this.streamDest);
    this.tap = ctx.createScriptProcessor(4096, 2, 2); this.tap.onaudioprocess = e => { if (!this.rec) return; const l = e.inputBuffer.getChannelData(0), r = e.inputBuffer.getChannelData(1); this.rec.l.push(new Float32Array(l)); this.rec.r.push(new Float32Array(r)); this.rec.n += l.length; }; this.ceiling.connect(this.tap); const mute = g(); mute.gain.value = 0; this.tap.connect(mute); mute.connect(ctx.destination);
    // persistent loops (player car + world); gains start at 0
    const loop = (name, dest, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = this.buf[name]; s.loop = true; s.playbackRate.value = rate; const gn = g(); gn.gain.value = 0; s.connect(gn); gn.connect(dest); s.start(0, Math.random() * s.buffer.duration); return { s, g: gn }; };
    this.rollIn = g(); this.rollIn.connect(B.sfx); this.bridgeBP = ctx.createBiquadFilter(); this.bridgeBP.type = 'bandpass'; this.bridgeBP.frequency.value = 86; this.bridgeBP.Q.value = 5; this.bridgeG = g(); this.bridgeG.gain.value = 0; this.rollIn.connect(this.bridgeBP); this.bridgeBP.connect(this.bridgeG); this.bridgeG.connect(B.sfx);
    this.kerbG = g(); this.kerbG.gain.value = 1; this.kerbG.connect(this.rollIn);
    this.L = { squeal: loop('squeal', B.sfx), asphalt: loop('roll_asphalt', this.rollIn), kerb: loop('roll_gravel', this.kerbG, 1.5), sand: loop('roll_gravel', this.rollIn, 0.8), dirt: loop('roll_dirt', this.rollIn), wind: loop('wind', B.sfx), scrape: loop('scrape', B.sfx), nitro: loop('nitro', B.sfx),
      ocean: loop('amb_ocean', B.amb), cliff: loop('amb_wind', B.amb), village: loop('amb_village', B.amb), birds: loop('amb_birds', B.amb), cicadas: loop('amb_cicadas', B.amb), crickets: loop('amb_crickets', B.amb) };
    this.ready = true; this.setVolumes(this.vol); this.nextGull = 4; this.nextBell = 9;
    const resume = () => { if (ctx.state !== 'running') ctx.resume(); }; window.addEventListener('pointerdown', resume); window.addEventListener('keydown', resume);
  }
  setVolumes(s) { Object.assign(this.vol, s); if (!this.ready) return; const t = this.ctx.currentTime, B = this.bus; B.master.gain.setTargetAtTime(this.vol.volMaster * 1.25, t, 0.05); B.engine.gain.setTargetAtTime(this.vol.volEngine, t, 0.05); B.sfx.gain.setTargetAtTime(this.vol.volSfx, t, 0.05); B.ai.gain.setTargetAtTime(this.vol.volSfx * 0.8, t, 0.05); B.amb.gain.setTargetAtTime(this.vol.volAmbience, t, 0.05); }
  setScene(s) { this.scene = s; }
  setCockpit(on) { this.cockpit = on; if (!this.ready) return; const t = this.ctx.currentTime; this.cabin.frequency.setTargetAtTime(on ? 1500 : 20000, t, 0.08); this.cabinAmb.frequency.setTargetAtTime(on ? 900 : 20000, t, 0.08); }
  setPaused(p) { if (!this.ready) return; if (p) this.ctx.suspend(); else this.ctx.resume(); }
  shot(name, vol = 1, rate = 1, dest = null, pan = 0) { if (!this.ready || !this.buf[name]) return; const ctx = this.ctx; const s = ctx.createBufferSource(); s.buffer = this.buf[name]; s.playbackRate.value = rate; const g = ctx.createGain(); g.gain.value = vol; s.connect(g); if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(dest || this.bus.sfx); } else g.connect(dest || this.bus.sfx); s.start(); this.stats.shots++; }
  click() { if (this.ready && this.ctx.state === 'running') this.shot('click', 0.5, 1, this.bus.master); }
  async startRace(race, sel, settings) {
    if (!this.ready) return; this.stopRace(); this.race = race; this.night = sel.mode === 'night'; const ctx = this.ctx; if (ctx.state !== 'running') ctx.resume().catch(() => { });
    this.player = new EngineVoice(this, race.player.model, this.bus.engine);
    // AI: positional voices (max 5), equal-power panning + inverse distance roll-off; Doppler is applied to the loop rate
    this.ai = race.entries.filter(e => !e.isPlayer).slice(0, 5).map(e => { const p = ctx.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 7; p.maxDistance = 400; p.rolloffFactor = 1.5; p.connect(this.bus.ai); return { e, p, v: new EngineVoice(this, e.model, p), dist: 0, prevDist: null, dop: 1 }; });
    this.ev = { shift: 0, impact: 0, limiter: false, nitroWas: false }; this.limT = 0; this.dip = 0; this.rpmS = 0; this.loadS = 0;
  }
  stopRace() { if (!this.ready) return; if (this.player) { this.player.stop(); this.player = null; } for (const a of (this.ai || [])) { a.v.stop(); setTimeout(() => { try { a.p.disconnect(); } catch (e) { } }, 600); } this.ai = []; this.race = null; const t = this.ctx.currentTime; for (const k of ['squeal', 'asphalt', 'kerb', 'sand', 'dirt', 'wind', 'scrape', 'nitro']) this.L[k].g.gain.setTargetAtTime(0, t, 0.08); this.bridgeG.gain.setTargetAtTime(0, t, 0.1); }
  // per physics step: latch one-frame events
  step(dt, race) { const c = race.player.car; if (c.shiftEvent) this.ev.shift = c.shiftEvent; if (c.impact > this.ev.impact) this.ev.impact = c.impact; }
  update(dt, game, cam) {
    if (!this.ready) return; const ctx = this.ctx, t = ctx.currentTime, L = this.L; this.t += dt; const set = (l, v, tc = 0.06) => l.g.gain.setTargetAtTime(v, t, tc);
    const W = this.world, T = W.T; let px = cam.position.x, pz = cam.position.z, zoneI = T.startIndex, night = this.night;
    if (game && game.sel && !this.race) night = game.sel.mode === 'night';
    // listener
    const m = cam.matrixWorld.elements; const li = ctx.listener; if (li.positionX) { li.positionX.value = m[12]; li.positionY.value = m[13]; li.positionZ.value = m[14]; li.forwardX.value = -m[8]; li.forwardY.value = -m[9]; li.forwardZ.value = -m[10]; li.upX.value = m[4]; li.upY.value = m[5]; li.upZ.value = m[6]; } else { li.setPosition(m[12], m[13], m[14]); li.setOrientation(-m[8], -m[9], -m[10], m[4], m[5], m[6]); }
    const race = this.race;
    if (race && this.player) {
      const c = race.player.car, s = c.spec; zoneI = Math.max(0, c.hint | 0); px = c.p[0]; pz = c.p[2];
      const rn = clamp((c.rpm - s.idle) / (s.maxRpm - s.idle), 0, 1); const thr = clamp(c.input ? c.input.throttle : 0, 0, 1); this.rpmS += (rn - this.rpmS) * Math.min(1, dt * 22); this.loadS += (thr - this.loadS) * Math.min(1, dt * 14);
      // gear shift: brief torque cut (no restart), limiter: rhythmic ignition cut
      if (this.ev.shift) { this.dip = 0.11; this.mark('gear-shift', { gear: c.gear }); this.shot('pop', this.ev.shift > 0 ? 0.42 : 0.26, this.ev.shift > 0 ? 1.0 : 0.8, this.bus.engine); this.stats.shifts++; this.ev.shift = 0; }
      this.dip = Math.max(0, this.dip - dt); let cut = this.dip > 0 ? 0.35 : 1;
      if (c.limiter && thr > 0.5) { this.limT += dt; if ((this.limT * 13) % 1 < 0.45) cut *= 0.3; if (!this.ev.limiter || this.limT > 0.5) { this.shot('pop', 0.2, 1.25, this.bus.engine); this.limT = 0.001; } this.ev.limiter = true; } else { this.ev.limiter = false; this.limT = 0; }
      this.player.set(this.rpmS, this.loadS, 0.62 + 0.3 * this.loadS, 1 + (c.nitroActive ? 0.03 : 0), cut);
      // nitro
      if (c.nitroActive && !this.ev.nitroWas) { this.shot('nitro_start', 0.55); this.mark('nitro-boost'); } this.ev.nitroWas = c.nitroActive; set(L.nitro, c.nitroActive ? 0.5 : 0, c.nitroActive ? 0.08 : 0.18);
      // tyres + surfaces
      const sp = c.speed; let slip = 0; const surf = { asphalt: 0, kerb: 0, sand: 0, dirt: 0, grass: 0, water: 0 }; let contacts = 0;
      for (const w of c.wheels) { if (!w.contact) continue; contacts++; surf[w.surface] = (surf[w.surface] || 0) + 0.25; if (w.surface === 'asphalt' || w.surface === 'kerb') slip = Math.max(slip, Math.abs(w.slipLat) * 1.0, Math.abs(w.slipLong) * 0.8); }
      const sq = smoothstep(0.13, 0.42, slip) * smoothstep(5, 14, sp); if (sq > 0.35) this.mark('tire-slip', { slip: +slip.toFixed(2) }); set(L.squeal, sq * 0.4); L.squeal.s.playbackRate.setTargetAtTime(0.85 + 0.25 * smoothstep(10, 55, sp) + slip * 0.1, t, 0.08);
      const rollV = smoothstep(1, 55, sp); const rate = 0.6 + sp / 55; set(L.asphalt, surf.asphalt * rollV * 0.5); L.asphalt.s.playbackRate.setTargetAtTime(rate, t, 0.1);
      set(L.kerb, surf.kerb * smoothstep(2, 30, sp) * 0.9); this.kerbG.gain.value = surf.kerb > 0 ? (0.45 + 0.55 * (((this.t * sp / 1.6) % 1) < 0.5 ? 1 : 0)) : 1; // kerb stripes: 1.6 m pitch amplitude chop
      set(L.sand, surf.sand * smoothstep(1, 25, sp) * 0.85); set(L.dirt, (surf.dirt + surf.grass + surf.water) * smoothstep(1, 25, sp) * 0.8); L.dirt.s.playbackRate.setTargetAtTime(0.7 + sp / 60, t, 0.1);
      set(L.wind, Math.pow(clamp(sp / 62, 0, 1), 2) * (this.cockpit ? 0.34 : 0.5)); L.wind.s.playbackRate.setTargetAtTime(0.75 + sp / 120, t, 0.1);
      const onBridge = T.bridge[zoneI] > 0.5 && contacts > 0; this.bridgeG.gain.setTargetAtTime(onBridge ? 7 * rollV : 0, t, 0.12); if (onBridge !== !!this.onBridge) this.mark(onBridge ? 'bridge-enter' : 'bridge-exit'); this.onBridge = onBridge;
      // impacts + scrape
      if (this.ev.impact > 1.2) { const k = clamp(this.ev.impact / 14, 0.08, 1); this.shot(this.ev.impact > 6 ? 'impact_a' : 'impact_b', 0.25 + 0.75 * k, 1.15 - 0.3 * k); this.stats.impacts++; this.mark('impact', { speed: +this.ev.impact.toFixed(1) }); } this.ev.impact = 0;
      this.scrS = (this.scrS || 0) + ((c.scrape || 0) - (this.scrS || 0)) * Math.min(1, dt * 10); set(L.scrape, this.scrS * smoothstep(2, 20, sp) * 0.7, 0.05); L.scrape.s.playbackRate.setTargetAtTime(0.8 + sp / 90, t, 0.1);
      // AI voices
      let act = 0; const lx = m[12], ly = m[13], lz = m[14];
      for (const a of this.ai) { const ac = a.e.car, as = ac.spec; const dx = ac.p[0] - lx, dy = ac.p[1] - ly, dz = ac.p[2] - lz; const d = Math.hypot(dx, dy, dz); if (a.p.positionX) { a.p.positionX.value = ac.p[0]; a.p.positionY.value = ac.p[1]; a.p.positionZ.value = ac.p[2]; } else a.p.setPosition(ac.p[0], ac.p[1], ac.p[2]);
        const vr = a.prevDist === null || dt <= 0 ? 0 : clamp((d - a.prevDist) / dt, -90, 90); a.prevDist = d; a.dop += (clamp(343 / (343 + vr), 0.8, 1.25) - a.dop) * Math.min(1, dt * 6);
        const audible = 1 - smoothstep(110, 150, d); if (audible > 0.001) act++; const arn = clamp((ac.rpm - as.idle) / (as.maxRpm - as.idle), 0, 1); const ath = clamp(ac.input ? ac.input.throttle : 0.5, 0, 1); a.v.set(arn, ath, 0.85 * audible, a.dop); if (d < 9 && a.dist >= 9) this.mark('ai-pass-by', { car: a.e.name, dist: +d.toFixed(1) }); a.dist = d; }
      this.stats.activeAiVoices = act; if (this.rec) this.rec.maxVoices = Math.max(this.rec.maxVoices, Object.keys(L).length + this.player.bands.length + this.ai.filter(a => a.v.level > 0.001).reduce((n, a) => n + a.v.bands.length, 0));
    }
    // ---- zone ambience (crossfaded by distance along the lap to the zone borders)
    const zw = [0, 0, 0, 0]; const R = T.zoneRanges; const N = T.N; const fade = 120 / T.ds;
    for (let z = 0; z < 4; z++) { const r = R[z]; let a = zoneI - r.from, b = r.to - zoneI; if (a < -N / 2) a += N; if (b < -N / 2) b += N; zw[z] = clamp(Math.min(a, b) / fade + 0.5, 0, 1); }
    const menu = !race; if (menu) { zw[0] = 1; zw[1] = zw[2] = zw[3] = 0; }
    const coast = clamp(1 - (W.H.coastDist ? W.H.coastDist(px, pz) : 100) / 260, 0, 1);
    set(L.ocean, Math.max(zw[0] * 0.9, coast * 0.6) * (menu ? 0.8 : 1), 0.4); set(L.cliff, zw[1] * 0.9, 0.4); set(L.village, zw[2] * (night ? 0.18 : 0.5), 0.4);
    set(L.birds, zw[3] * (night ? 0 : 0.8), 0.4); set(L.cicadas, (zw[3] * 0.5 + zw[1] * 0.2) * (night ? 0.15 : 0.6), 0.4); set(L.crickets, night ? 0.5 + 0.4 * zw[3] : zw[3] * 0.08, 0.4);
    this.zoneMix = zw;
    this.nextGull -= dt; if (this.nextGull < 0) { this.nextGull = 7 + Math.random() * 9; if (zw[0] > 0.3 && !night) this.shot('amb_gulls', 0.5 * zw[0], 0.9 + Math.random() * 0.2, this.bus.amb, Math.random() * 1.4 - 0.7); }
    this.nextBell -= dt; if (this.nextBell < 0) { this.nextBell = 24 + Math.random() * 14; if (zw[2] > 0.4) this.shot('amb_bell', 0.55 * zw[2], 1, this.bus.amb, 0.3); }
  }
  // number of sounding sources: persistent loops + engine bands (player + AI) — used by the hygiene test
  voiceCount() { let n = 0; if (!this.ready) return 0; n += Object.keys(this.L).length; if (this.player) n += this.player.bands.length; for (const a of (this.ai || [])) n += a.v.bands.length; return n; }
  mark(type, extra) { if (!this.rec) return; const t = this.ctx.currentTime - this.rec.t0; const last = this.rec.last[type]; if (last !== undefined && t - last < 2.5) return; this.rec.last[type] = t; this.rec.events.push(Object.assign({ t: +t.toFixed(2), type }, extra || {})); }
  // ---- verification helpers
  startCapture() { this.rec = { l: [], r: [], n: 0, t0: this.ctx.currentTime, events: [], last: {}, maxVoices: 0 }; }
  stopCapture() { const rec = this.rec; this.rec = null; if (!rec) return null; const n = rec.n; const l = new Float32Array(n), r = new Float32Array(n); let o = 0; for (let k = 0; k < rec.l.length; k++) { l.set(rec.l[k], o); r.set(rec.r[k], o); o += rec.l[k].length; }
    let peak = 0, sum = 0; for (let i = 0; i < n; i++) { const a = Math.max(Math.abs(l[i]), Math.abs(r[i])); if (a > peak) peak = a; sum += l[i] * l[i] + r[i] * r[i]; }
    return { l, r, events: rec.events, maxVoices: rec.maxVoices, sampleRate: this.ctx.sampleRate, seconds: n / this.ctx.sampleRate, peak, peakDb: 20 * Math.log10(peak + 1e-12), rmsDb: 10 * Math.log10(sum / (2 * n) + 1e-12) }; }
  static wav(cap) { const n = cap.l.length; const bytes = new Uint8Array(44 + n * 4); const dv = new DataView(bytes.buffer); const S = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); }; S(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); S(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, cap.sampleRate, true); dv.setUint32(28, cap.sampleRate * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); S(36, 'data'); dv.setUint32(40, n * 4, true);
    let o = 44; for (let i = 0; i < n; i++) { dv.setInt16(o, Math.round(clamp(cap.l[i], -1, 1) * 32767), true); dv.setInt16(o + 2, Math.round(clamp(cap.r[i], -1, 1) * 32767), true); o += 4; } return bytes; }
  describe() { return { sampleRate: this.ctx ? this.ctx.sampleRate : 0, contextState: this.ctx ? this.ctx.state : 'none', files: FILES.length, engines: Object.fromEntries(Object.entries(ENGINES).map(([k, e]) => [k, { name: e.name, rpmBands: e.bands.length, loops: e.bands.map(b => b[0]) }])), buses: ['engine', 'sfx', 'ai', 'ambience', 'master'], limiter: 'DynamicsCompressor 20:1 @ -9 dB + ceiling ' + (20 * Math.log10(this.ceilingValue || 1)).toFixed(2) + ' dBFS', maxAiVoices: 5, stats: this.stats, zoneMix: this.zoneMix, onBridge: !!this.onBridge }; }
}
