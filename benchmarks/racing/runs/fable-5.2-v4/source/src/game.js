// Game orchestration: state machine (menu -> garage -> setup -> intro -> countdown -> race -> results), fixed-step loop, pause.
import { unregister } from './materials.js';
import * as THREE from 'three';
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere();
import { Race, LIVERIES, fmtTime } from './race.js';
import { DT } from './vehicle.js';
import { CarView } from './carview.js';
import { buildCar } from './car-model.js';
import { CameraRig } from './camera.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { UI } from './ui.js';
import { clamp, lerp, smoothstep, wrap } from './util.js';

const _v = new THREE.Vector3(), _c = new THREE.Vector3();
const DEFAULTS = { quality: 'high', volMaster: 0.8, volEngine: 0.8, volSfx: 0.8, volAmbience: 0.7, camera: 'chase' };
export class Game {
  constructor({ gfx, assets, world, audio = null, fx = null, uiRoot }) {
    this.gfx = gfx; this.assets = assets; this.world = world; this.audio = audio; this.fx = fx; const T = this.T = world.T;
    this.settings = Object.assign({}, DEFAULTS); try { Object.assign(this.settings, JSON.parse(localStorage.getItem('costa-dourada-settings') || '{}')); } catch (e) { }
    this.sel = { car: 'gt', livery: 0, laps: 3, difficulty: 'normal', mode: 'golden' };
    this.state = 'boot'; this.paused = false; this.timeScale = 1; this.acc = 0; this.views = []; this.race = null; this.showCar = null; this.t = 0; this.stateT = 0; this.autopilot = false;
    this.input = new Input(); this.rig = new CameraRig(gfx, world); this.rig.mode = this.settings.camera; this.hud = new Hud(uiRoot, T); this.ui = new UI(uiRoot, this);
    this.input.onCamera = () => { if (this.inRace && !this.paused) { this.settings.camera = this.rig.toggle(); this.saveSettings(); if (this.audio) this.audio.setCockpit(this.rig.mode === 'cockpit'); } };
    this.input.onPause = () => this.togglePause();
    this.perf = { frames: 0, time: 0, samples: [], rec: false }; this.wrongT = 0; this.frameCount = 0; this.busy = false; this.modeApplied = false;
  }
  get inRace() { return this.state === 'intro' || this.state === 'countdown' || this.state === 'race' || this.state === 'finish'; }
  saveSettings() { try { localStorage.setItem('costa-dourada-settings', JSON.stringify(this.settings)); } catch (e) { } if (this.audio) this.audio.setVolumes(this.settings); }
  // ---------- showroom (menu / garage backdrop): the selected car parked on the start straight with an orbiting camera
  // Car meshes are not frustum-culled individually (32 meshes each), so whole cars are culled here with one sphere test.
  cullCars() { const cam = this.gfx.camera; cam.updateMatrixWorld(); _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm); for (const v of this.views) { if (v.isPlayer) { v.root.visible = true; continue; } _sp.center.copy(v.pos); _sp.radius = 3.2; v.root.visible = _fr.intersectsSphere(_sp) || v.pos.distanceToSquared(cam.position) < 900; } }
  dropShowCar() { const c = this.showCar; if (!c) return; this.gfx.scene.remove(c.root); const own = new Set(Object.values(c.materials)); c.root.traverse(o => { if (o.geometry && !o.userData.glow) o.geometry.dispose(); if (o.material) own.add(o.material); }); for (const m of own) { for (const k in m) { const v = m[k]; if (v && v.isCanvasTexture) v.dispose(); } unregister(m); m.dispose(); } c.cluster.tex.dispose(); this.showCar = null; }
  setShowroom() {
    this.dropShowCar();
    const T = this.T; const c = this.showCar = buildCar(this.sel.car, this.assets, LIVERIES[this.sel.livery]); const fi = wrap(T.startIndex + 5, T.N); const p = T.pos(fi, 0.4); const g = this.world.groundAt(p.x, p.z, Math.round(fi));
    c.root.position.set(p.x, g.y, p.z); c.root.rotation.y = T.heading(fi) + 0.5; this.gfx.scene.add(c.root); this.showFi = fi; if (this.world.setFocus) this.world.setFocus(p.x, p.z);
  }
  clearRace() { for (const v of this.views) v.dispose(); this.views = []; this.race = null; this.pv = null; this.hud.show(false); if (this.fx) this.fx.reset(); if (this.audio) this.audio.stopRace(); }
  async applyMode(mode, quality = this.settings.quality) {
    while (this.busy) await new Promise(r => setTimeout(r, 40));
    if (this.gfx.mode === mode && this.gfx.quality === quality && this.modeApplied) return;
    this.busy = true; this.ui.loading(true, mode === 'night' ? 'Preparing night lighting' : 'Preparing lighting', 0.5);
    await new Promise(r => setTimeout(r, 30));
    this.gfx.configure(quality, mode); if (this.world.setMode) this.world.setMode(mode, quality); for (const v of this.views) v.setNight(mode === 'night', v.isPlayer, quality);
    try { await this.gfx.renderer.compileAsync(this.gfx.scene, this.gfx.camera); } catch (e) { }
    this.modeApplied = true; this.ui.loading(false); this.busy = false;
  }
  goto(state) {
    this.state = state; this.stateT = 0;
    if (state === 'menu' || state === 'garage' || state === 'setup') { if (this.race) this.clearRace(); if (!this.showCar) this.setShowroom(); if (this.audio) this.audio.setScene('menu'); if (this.gfx.mode !== 'golden') { this.modeApplied = false; this.applyMode('golden'); } }
    this.ui.show(state);
  }
  async startRace(over = {}) {
    if (this.starting) return; this.starting = true; try { while (this.busy) await new Promise(r => setTimeout(r, 40)); await this._startRace(over); } finally { this.starting = false; }
  }
  async _startRace(over) {
    Object.assign(this.sel, over.sel || {}); this.autopilot = !!(over.autopilot || this.forceAutopilot); this.clearRace(); this.state = 'loading'; this.ui.show('loading');
    this.dropShowCar();
    this.race = new Race(this.world, { laps: this.sel.laps, difficulty: this.sel.difficulty, playerCar: this.sel.car, playerLivery: this.sel.livery, autopilot: this.autopilot });
    this.views = this.race.entries.map(e => { const v = new CarView(e.car, e.model, this.assets, LIVERIES[e.livery], this.gfx.scene); v.isPlayer = e.isPlayer; v.entry = e; return v; });
    this.pv = this.views.find(v => v.isPlayer); for (const v of this.views) v.update(1, 0, v.isPlayer);
    await this.applyMode(this.sel.mode); for (const v of this.views) v.setNight(this.sel.mode === 'night', v.isPlayer, this.settings.quality);
    try { await this.gfx.renderer.compileAsync(this.gfx.scene, this.gfx.camera); } catch (e) { }
    if (this.audio) { await this.audio.startRace(this.race, this.sel, this.settings); this.audio.setCockpit(this.rig.mode === 'cockpit'); }
    this.hud.show(true); this.hud.setCountdown(''); this.acc = 0; this.rig.snap(); this.paused = false; this.lastLap = 0;
    this.state = over.skipIntro ? 'countdown' : 'intro'; this.stateT = 0; this.ui.show(this.state); if (this.state === 'countdown') this.race.start();
  }
  togglePause(force) { if (!this.inRace || this.state === 'finish' || this.state === 'intro') return; this.paused = force !== undefined ? force : !this.paused; this.ui.show(this.paused ? 'pause' : this.state); if (this.audio) this.audio.setPaused(this.paused); }
  quitToMenu() { this.paused = false; this.clearRace(); this.goto('menu'); }
  restart() { this.paused = false; this.startRace({ skipIntro: true, autopilot: this.autopilot }); }
  // ---------- per-frame
  frame(dt) {
    this.t += dt; this.stateT += dt; this.frameCount++; const gfx = this.gfx; let speedBlur = 0;
    if (this.inRace && this.race && this.pv) {
      const race = this.race, pl = race.player, car = pl.car;
      if (!this.paused) {
        const inp = this.input.update(dt, car.speed * 3.6);
        if (this.state === 'intro') { if (this.stateT > 6.2 || (this.stateT > 0.6 && (inp.throttle > 0.5 || this.input.down('Enter', 'Space')))) { this.state = 'countdown'; this.stateT = 0; this.rig.snap(); this.ui.show('countdown'); race.start(); } }
        this.acc += dt * this.timeScale; let steps = 0; const maxSteps = Math.ceil(14 * this.timeScale);
        while (this.acc >= DT && steps < maxSteps) { race.step(DT, inp); steps++; this.acc -= DT; this.afterStep(DT); }
        if (this.acc > DT) this.acc = 0;
        if (this.state === 'countdown') { const c = race.countdown; this.hud.setCountdown(race.state === 'countdown' ? String(Math.max(1, Math.ceil(c - 0.999))) : 'GO'); if (race.state === 'race') { this.state = 'race'; this.stateT = 0; } }
        else if (this.state === 'race') {
          if (this.stateT > 1.1) this.hud.setCountdown('');
          if (pl.lap !== this.lastLap) { this.lastLap = pl.lap; if (pl.lap === race.opts.laps - 1) this.hud.flash('FINAL LAP', fmtTime(pl.lapTimes[pl.lapTimes.length - 1])); else if (pl.lap < race.opts.laps) this.hud.flash('LAP ' + (pl.lap + 1), fmtTime(pl.lapTimes[pl.lapTimes.length - 1])); }
          if (race.state === 'finished') { this.state = 'finish'; this.stateT = 0; this.hud.flash('FINISH', 'P' + race.results.find(r => r.isPlayer).pos + '  ·  ' + fmtTime(pl.finishTime), 4); }
        }
        else if (this.state === 'finish' && this.stateT > 3.6) { this.state = 'results'; this.ui.show('results'); this.hud.show(false); }
      }
      const alpha = this.paused ? 1 : clamp(this.acc / DT, 0, 1);
      for (const v of this.views) v.update(alpha, dt, v.isPlayer);
      if (this.state === 'intro') this.introCam(dt); else if (!this.paused) this.rig.update(dt, this.pv, car);
      if (this.world.setFocus) this.world.setFocus(this.pv.pos.x, this.pv.pos.z, car.hint);
      this.cullCars();
      this.hud.update(dt, race, this.rig.mode); speedBlur = this.paused ? 0 : smoothstep(40, 210, car.speed * 3.6) * (car.nitroActive ? 1.35 : 1);
      this.updateCarRect();
      if (this.fx && !this.paused) this.fx.update(dt, this.views, this.race, gfx.camera);
      if (this.audio) this.audio.update(dt, this, gfx.camera);
    } else if (this.state === 'results' && this.race) {
      // keep the world alive behind the results: slow orbit around the player's car while the AI finish
      this.acc += dt; let steps = 0; while (this.acc >= DT && steps < 14) { this.race.step(DT, this.input.state); steps++; this.acc -= DT; } for (const v of this.views) v.update(clamp(this.acc / DT, 0, 1), dt, false);
      const a = this.t * 0.12, p = this.pv.pos; gfx.camera.position.set(p.x + Math.sin(a) * 7.5, p.y + 1.9, p.z + Math.cos(a) * 7.5); gfx.camera.lookAt(p.x, p.y + 0.3, p.z); gfx.setFov(48); gfx.carRect.set(2, 2, 2, 2);
      if (this.world.setFocus) this.world.setFocus(p.x, p.z, this.race.player.car.hint); if (this.fx) this.fx.update(dt, this.views, this.race, gfx.camera); if (this.audio) this.audio.update(dt, this, gfx.camera);
    } else if (this.showCar) {
      const c = this.showCar.root.position; const garage = this.state === 'garage'; const a = this.t * (garage ? 0.16 : 0.07) + 0.9; const r = garage ? 6.4 : 8.6, h = garage ? 1.35 : 2.1;
      const g = this.world.groundAt(c.x + Math.sin(a) * r, c.z + Math.cos(a) * r, Math.round(this.showFi)); gfx.camera.position.set(c.x + Math.sin(a) * r, Math.max(c.y + h, g.y + 0.8), c.z + Math.cos(a) * r);
      const side = garage ? 1.1 : 2.3; _v.set(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(side); gfx.camera.lookAt(c.x + _v.x, c.y + 0.62, c.z + _v.z); gfx.setFov(garage ? 40 : 44); gfx.carRect.set(2, 2, 2, 2);
      if (this.audio) this.audio.update(dt, this, gfx.camera);
    }
    if (this.camOverride) { this.camOverride(gfx.camera, this); gfx.carRect.set(2, 2, 2, 2); if (this.world.setFocus) this.world.setFocus(gfx.camera.position.x, gfx.camera.position.z); }
    if (this.world.update) this.world.update(dt, gfx.camera);
    gfx.render(dt, { speedBlur });
    this.perf.frames++; this.perf.time += dt; if (this.perf.rec) this.perf.samples.push(dt);
  }
  afterStep(dt) {
    const car = this.race.player.car, T = this.T; const i = car.hint < 0 ? 0 : car.hint; const dot = car.R[6] * T.tx[i] + car.R[8] * T.tz[i];
    if (dot < -0.35 && car.speed > 4 && !car.reverse) this.wrongT += dt; else this.wrongT = 0; car.wrongWay = this.wrongT > 1.2;
    if (car.impact > 2.5) this.rig.shake = Math.min(0.12, car.impact * 0.012);
    if (this.fx) this.fx.step(dt, this.race); if (this.audio) this.audio.step(dt, this.race);
  }
  introCam(dt) {
    const T = this.T, cam = this.gfx.camera, t = this.stateT; const s0 = T.startIndex; const car = this.race.player.car;
    if (t < 3.3) { const k = t / 3.3; const fi = wrap(s0 + lerp(6, -46, k) / T.ds, T.N); const p = T.pos(fi, lerp(-4.6, 4.2, k)); cam.position.set(p.x, p.y + lerp(1.0, 1.5, k), p.z); const q = T.pos(wrap(fi - 14 / T.ds, T.N), 0); cam.lookAt(q.x, q.y + 0.7, q.z); this.gfx.setFov(42); }
    else { const k = smoothstep(0, 1, (t - 3.3) / 2.9); const a = lerp(2.4, Math.PI, k); const yaw = car.yaw + a; const r = lerp(4.4, 5.6, k); const p = this.pv.pos; cam.position.set(p.x + Math.sin(yaw) * r, p.y + lerp(0.5, 1.5, k), p.z + Math.cos(yaw) * r); cam.lookAt(p.x, p.y + 0.35, p.z); this.gfx.setFov(lerp(38, 56, k)); }
    this.gfx.carRect.set(2, 2, 2, 2);
  }
  updateCarRect() { // screen-space rectangle of the player's car: excluded from the background motion blur
    const cam = this.gfx.camera, r = this.gfx.carRect; if (this.rig.mode === 'cockpit' || this.state === 'intro') { r.set(2, 2, 2, 2); return; }
    let x0 = 2, y0 = 2, x1 = -2, y1 = -2; const D = this.pv.D, q = this.pv.quat, p = this.pv.pos;
    for (let k = 0; k < 8; k++) { _c.set(k & 1 ? 1.05 : -1.05, (k & 2 ? 1.25 : -0.05) - this.pv.cgH, k & 4 ? D.zF + 0.2 : D.zR - 0.2).applyQuaternion(q).add(p).project(cam); if (_c.z > 1) { r.set(2, 2, 2, 2); return; } x0 = Math.min(x0, _c.x); x1 = Math.max(x1, _c.x); y0 = Math.min(y0, _c.y); y1 = Math.max(y1, _c.y); }
    r.set(x0 * 0.5 + 0.5, y0 * 0.5 + 0.5, x1 * 0.5 + 0.5, y1 * 0.5 + 0.5);
  }
}
