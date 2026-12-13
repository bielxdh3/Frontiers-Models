// Application core: owns the simulation objects, the session state and the frame loop, and exposes
// the small API that every panel, shortcut and tour goes through. It builds no DOM of its own.
import { World } from '../sim/world.js';
import { SimClock, DEFAULT_RATE } from '../core/clock.js';
import { CameraRig } from '../render/camera.js';
import { Engine, EngineUnavailable, QUALITY } from '../render/engine.js';
import { Persist, defaults, defaultSettings, sanitizeSetting, SETTING_SPECS, LIMITS, sanitize, importBundle, exportBundle, mergeBundles, sanitizeCamera } from './persist.js';
import { Actions } from './actions.js';
import { setLang, getLang, T, L } from '../i18n.js';
import { BODY, childrenOf } from '../data/catalog.js';
import { NAMES } from '../data/texts.js';
import { TIME_RANGE, AU_KM, C_KMS, v3 } from '../core/units.js';
import { lightTime, dateUTC } from '../core/format.js';

export const PRESETS = {
  cinematic: { quality: 'high', labels: true, labelDensity: 'few', orbits: false, trails: false, belts: true, oort: true, heliosphere: false, distanceRings: false, atmospheres: true, planetRings: true, stars: true, milkyWay: true, axes: false, barycenters: false, minimap: false, animate: true, autoOrbit: true, starBrightness: 1.15, ambient: 0.02 },
  classroom: { quality: 'medium', labels: true, labelDensity: 'many', orbits: true, trails: false, belts: true, oort: true, heliosphere: false, distanceRings: true, atmospheres: true, planetRings: true, stars: true, milkyWay: false, axes: false, barycenters: true, minimap: true, animate: true, autoOrbit: false, starBrightness: 0.8, ambient: 0.09, textScale: 1.15 },
  study: { quality: 'high', labels: true, labelDensity: 'many', orbits: true, trails: true, belts: true, oort: true, heliosphere: true, distanceRings: true, atmospheres: true, planetRings: true, stars: true, milkyWay: true, axes: true, barycenters: true, minimap: true, animate: true, autoOrbit: false, starBrightness: 1, ambient: 0.06 },
  lowpower: { quality: 'low', labels: true, labelDensity: 'normal', orbits: true, trails: false, belts: false, oort: false, heliosphere: false, distanceRings: false, atmospheres: false, planetRings: true, stars: true, milkyWay: false, axes: false, barycenters: true, minimap: false, animate: false, autoOrbit: false, starBrightness: 0.9, ambient: 0.035 },
};
const PRESET_KEYS = new Set(Object.values(PRESETS).flatMap((p) => Object.keys(p)));
const EARTH_FRAME_TRAILS = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
const SUN_FRAME_TRAILS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const REGION_VIEW = { asteroidBelt: { fitAu: 4.2, el: 0.95, layer: 'belts' }, kuiperBelt: { fitAu: 58, el: 0.8, layer: 'belts' }, heliosphere: { fitAu: 150, el: 0.9, layer: 'heliosphere' }, oortCloud: { fitAu: 9000, el: 0.5, layer: 'oort' } };

function safeStorage() { try { return window.localStorage; } catch { return null; } }

export class App {
  constructor(params = new URLSearchParams()) {
    this.params = params;
    this.topics = new Map();
    this.actions = new Actions();
    this.persist = new Persist(safeStorage(), { disabled: params.get('nostorage') === '1' });
    this.loadInfo = this.persist.load();
    this.data = this.loadInfo.data;
    this.settings = this.data.settings;
    this.overrides = {};
    this.eff = { ...this.settings };
    if (params.get('lang') === 'en' || params.get('lang') === 'pt') this.settings.lang = params.get('lang');
    setLang(this.settings.lang);

    this.state = { selected: null, hovered: null, scale: 'exploration', frame: 'sun', measure: null, compare: [], mode: '3d', gl: 'ok', photo: false, photoHideLabels: false, tour: null, trail: null };
    this.flags = { journeyAu: 0, pulse: false, photo: false, shared: false, fromLink: false };
    this.state.activity = null;
    this.labs = { seasons: { tilt: 23.44, lon: 90, lat: -23, touched: false }, moon: { elong: 180, node: 40, dist: 384400, touched: false }, kepler: { mass: 1, a: 1, e: 0.2, touched: false }, scale: { ref: 'sun', size: 0.2, touched: false } };
    this.pulse = null;
    this.scaleAnim = null;

    this.world = new World();
    this.clock = new SimClock({ playing: params.get('paused') !== '1' });
    this.world.update(this.clock.simMs, true);
    this.rig = new CameraRig(this.world);
    this.rig.onFocusChange = (id) => this.emit('camera', { focus: id });
    this.engine = null; this.controls = null; this.labels = null; this.map = null;
    this.ready = false; this.baked = false; this.frames = 0;
    this.perf = { renders: 0, skipped: 0, slow: 0, acc: 0, n: 0, avgMs: 0, worstMs: 0, downgrades: 0 };
    this.dirty = true; this.last = 0; this.lastRender = 0; this.lastUi = 0; this.errors = 0;
    this._frame = (now) => this.frame(now);
    this._saveT = 0; this._saveWarned = false;

    this.clock.on((e) => this._clockEvent(e));
    document.addEventListener('visibilitychange', () => {
      this.clock.setSuspended(document.hidden);
      this.last = performance.now(); this.dirty = true;
    });
    this.clock.setSuspended(document.hidden);
    if (typeof matchMedia === 'function') {
      const mq = matchMedia('(prefers-reduced-motion: reduce)');
      const onChange = () => { this.applySettings(); this.emit('settings', { key: 'motion' }); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
    }
  }

  // ---- events -------------------------------------------------------------------------------
  on(topic, fn) { if (!this.topics.has(topic)) this.topics.set(topic, new Set()); this.topics.get(topic).add(fn); return () => this.topics.get(topic).delete(fn); }
  emit(topic, detail) { const set = this.topics.get(topic); if (set) for (const fn of [...set]) { try { fn(detail); } catch (err) { console.error(`[${topic}]`, err); } } }

  // ---- engine -------------------------------------------------------------------------------
  /** Try to start the 3D engine on `canvas`. Returns true, or false when WebGL is not available. */
  initEngine(canvas) {
    if (this.params.get('nowebgl') === '1') { this.state.mode = '2d'; this.glError = 'disabled-for-test'; return false; }
    try {
      const forced = this.params.get('q');
      const q = QUALITY[forced] ? forced : (this.settings.quality === 'auto' ? 'medium' : this.settings.quality);
      this.engine = new Engine(canvas, this.world, this.rig, { failTextures: this.params.get('failtex') === '1', quality: q });
    } catch (err) {
      this.engine = null; this.state.mode = '2d';
      this.glError = err instanceof EngineUnavailable ? err.message : String(err && err.message ? err.message : err);
      if (!(err instanceof EngineUnavailable)) console.error(err);
      return false;
    }
    const e = this.engine;
    if (this.settings.quality === 'auto' && e.software && !QUALITY[this.params.get('q')]) e.setQuality('low');
    e.resize();
    e.on('bake', (d) => this.emit('bake', d));
    e.on('bake-idle', (d) => { this.baked = true; this.dirty = true; this.emit('bake', { idle: true, failures: d.failures }); });
    e.on('contextlost', () => { this.state.gl = 'lost'; this.emit('gl', { state: 'lost' }); });
    e.on('contextrestored', () => { this.state.gl = 'ok'; this.baked = false; this.dirty = true; this.emit('gl', { state: 'restored' }); });
    e.on('quality', (name) => this.emit('quality', name));
    e.queueBaseTextures();
    return true;
  }
  /** Leave 3D for the 2D explorer (used when the graphics context cannot be recovered). */
  fallbackTo2D(reason) {
    this.state.mode = '2d'; this.glError = reason || this.glError || 'context-lost';
    this.emit('mode', { mode: '2d' }); this.dirty = true;
  }

  // ---- settings -----------------------------------------------------------------------------
  get reducedMotion() {
    const m = this.settings.motion;
    if (m === 'reduce') return true; if (m === 'full') return false;
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  setSetting(key, value) {
    const v = sanitizeSetting(key, value);
    if (v === undefined) return false;
    const hadOverride = key in this.overrides;
    if (hadOverride) delete this.overrides[key];
    if (this.settings[key] === v && !hadOverride) return false;
    this.settings[key] = v;
    if (PRESET_KEYS.has(key) && this.settings.preset !== 'custom') this.settings.preset = 'custom';
    if (key === 'lang') { setLang(v); this.applySettings(); this.save(); this.emit('lang', v); this.emit('settings', { key }); return true; }
    this.applySettings(); this.save(); this.emit('settings', { key });
    return true;
  }
  toggleSetting(key) { return this.setSetting(key, !this.eff[key]); }
  applyPreset(name) {
    const p = PRESETS[name]; if (!p) return false;
    this.overrides = {};
    for (const [k, v] of Object.entries(p)) this.settings[k] = sanitizeSetting(k, v);
    this.settings.preset = name;
    this.applySettings(); this.save(); this.emit('settings', { key: 'preset' });
    return true;
  }
  resetSettings() {
    const lang = this.settings.lang, done = this.settings.onboardingDone;
    Object.assign(this.settings, defaultSettings(), { lang, onboardingDone: done });
    this.overrides = {};
    this.applySettings(); this.save(); this.emit('settings', { key: '*' });
  }
  /** Transient overrides (tours, activities): shown and applied, never saved. */
  setOverrides(obj) {
    for (const [k, v] of Object.entries(obj || {})) { const s = sanitizeSetting(k, v); if (s !== undefined) this.overrides[k] = s; }
    this.applySettings(); this.emit('settings', { key: '*' });
  }
  clearOverrides() { if (Object.keys(this.overrides).length) { this.overrides = {}; this.applySettings(); this.emit('settings', { key: '*' }); } }

  applySettings() {
    const s = this.eff = { ...this.settings, ...this.overrides };
    const rm = this.reducedMotion, root = document.documentElement;
    root.classList.toggle('hc', !!s.contrast);
    root.classList.toggle('rm', rm);
    root.style.setProperty('--ts', String(s.textScale));
    this.clock.pauseAtModelBoundary = !!s.pauseAtBoundary;
    this.rig.reducedMotion = rm;
    this.rig.sunLock = !!s.sunLock;
    this.rig.autoOrbit = s.autoOrbit && !rm ? 0.035 : 0;
    const e = this.engine;
    if (e) {
      const o = e.opts;
      o.orbits = s.orbits; o.belts = s.belts; o.oort = s.oort; o.heliosphere = s.heliosphere; o.distanceRings = s.distanceRings;
      o.atmospheres = s.atmospheres; o.planetRings = s.planetRings; o.stars = s.stars; o.milkyWay = s.milkyWay; o.starBrightness = s.starBrightness;
      o.ambient = s.ambient; o.nightLights = s.nightLights; o.naturalColor = s.naturalColor; o.animate = s.animate && !rm; o.axes = s.axes; o.eclipseShadows = s.eclipseShadows;
      o.kinds.moon = s.showMoons; o.kinds.dwarf = s.showDwarfs; o.kinds.asteroid = s.showSmall; o.kinds.comet = s.showSmall;
      const forced = this.params.get('q');
      if (!QUALITY[forced]) {
        if (s.quality !== 'auto') e.setQuality(s.quality);
        else e.setQuality(this._autoQuality || (e.software ? 'low' : 'medium'));
      }
      this._trails();
    }
    this.dirty = true;
  }
  _trails() {
    const e = this.engine; if (!e) return;
    const earthFrame = this.state.frame === 'earth';
    e.opts.trails = !!this.eff.trails || earthFrame || !!this.state.trail;
    const ids = this.state.trail ? [...this.state.trail] : (earthFrame ? [...EARTH_FRAME_TRAILS] : [...SUN_FRAME_TRAILS]);
    const sel = this.state.selected;
    if (sel && this.world.get(sel) && !ids.includes(sel) && !(earthFrame && sel === 'earth')) ids.push(sel);
    e.opts.trailIds = ids.filter((id) => !(earthFrame && id === 'earth'));
  }
  /** Whether a body is currently shown given the kind filters. */
  isShown(def) {
    const s = this.eff;
    if (def.kind === 'moon') return s.showMoons && this.isShown(BODY[def.parent]);
    if (def.kind === 'dwarf') return s.showDwarfs;
    if (def.kind === 'asteroid' || def.kind === 'comet') return s.showSmall;
    return true;
  }

  save() {
    clearTimeout(this._saveT);
    this._saveT = setTimeout(() => {
      if (!this.persist.available) return;
      if (!this.persist.save(this.data) && !this._saveWarned) { this._saveWarned = true; this.emit('notice', { kind: 'warn', text: T('Não foi possível salvar neste navegador. Suas alterações valem apenas para esta sessão.', 'Could not save in this browser. Your changes apply to this session only.') }); }
    }, 350);
  }
  saveNow() { clearTimeout(this._saveT); return this.persist.available ? this.persist.save(this.data) : false; }

  // ---- selection, focus, scale, frame --------------------------------------------------------
  name(id) { return NAMES[id] ? L(NAMES[id]) : id; }
  /** Select a catalog entry (or null). opts: { focus, system, quiet } */
  select(id, opts = {}) {
    if (id && !BODY[id]) return false;
    const def = id ? BODY[id] : null;
    if (def && def.sim === 'full' && !this.isShown(def)) {   // selecting a hidden kind makes it visible again
      if (def.kind === 'moon') this.setSetting('showMoons', true);
      if (def.kind === 'dwarf' || (def.kind === 'moon' && BODY[def.parent].kind === 'dwarf')) this.setSetting('showDwarfs', true);
      if (def.kind === 'asteroid' || def.kind === 'comet') this.setSetting('showSmall', true);
    }
    const changed = this.state.selected !== id;
    this.state.selected = id || null;
    if (this.engine) this.engine.opts.selected = def && def.sim === 'full' ? id : null;
    this._trails(); this.dirty = true;
    if (changed || opts.force) this.emit('selection', { id: this.state.selected, quiet: !!opts.quiet });
    if (id && opts.focus) this.focus(id, { system: opts.system });
    return true;
  }
  hover(id) {
    if (this.state.hovered === id) return;
    this.state.hovered = id || null;
    if (this.engine) this.engine.opts.hovered = id && this.world.get(id) ? id : null;
    this.dirty = true; this.emit('hover', id || null);
  }
  /** Fly the camera to a body, or frame a schematic region. */
  focus(id, opts = {}) {
    const def = BODY[id]; if (!def) return false;
    this._settleScale();
    if (def.sim !== 'full') {
      const r = REGION_VIEW[id]; if (!r) return false;
      if (!this.eff[r.layer]) this.setSetting(r.layer, true);
      this.fitAu(r.fitAu, r.el);
      return true;
    }
    if (this.state.mode === '2d') { if (this.view2d) this.view2d({ focus: id, system: opts.system }); this.dirty = true; return true; }
    const zoom = opts.zoom || 1;
    const o = { az: opts.az, el: opts.el, instant: opts.instant, record: opts.record, system: opts.system && childrenOf(id).length > 0 };
    if (opts.dist) o.dist = opts.dist;
    else if (!o.system && zoom !== 1) o.dist = this.rig.defaultDistance(id) * zoom;
    this.rig.focus(id, o);
    this.dirty = true;
    return true;
  }
  viewPreset(name) {
    this.dirty = true; this._settleScale();
    if (this.state.mode === '2d') { if (this.view2d) this.view2d({ preset: name }); return true; }
    return this.rig.preset(name);
  }
  /** Sun-centred view that reaches a heliocentric radius given in AU. */
  fitAu(au, el = 0.6, az = undefined) {
    this.dirty = true; this._settleScale();
    if (this.state.mode === '2d') { if (this.view2d) this.view2d({ fitAu: au }); return true; }
    return this.rig.focus('sun', { dist: this.rig.fitHelio(au * AU_KM, el), el, az });
  }
  resetView() {
    this.dirty = true; this._settleScale();
    if (this.state.mode === '2d') { if (this.view2d) this.view2d({ preset: 'overview' }); return; }
    this.rig.fov = 45; this.rig.preset('inner'); this.emit('camera', { focus: 'sun' });
  }

  /** Which physical extent the camera is looking at, so that a scale change can preserve it. */
  _viewKind() {
    const rig = this.rig;
    if (rig.free) return { kind: 'free' };
    const id = rig.focusId, R = rig.bodyRadius(id), kids = childrenOf(id).length > 0;
    const sys = kids ? rig.systemDistance(id) : 0;
    if (kids && rig.tDist > sys * 0.45 && rig.tDist < sys * 4) return { kind: 'system', f: rig.tDist / sys };
    if (rig.tDist < R * (kids ? 40 : 90) || (kids && rig.tDist <= sys * 0.45)) return { kind: 'close', f: rig.tDist / R };
    return { kind: 'helio', km: this.world.scale.helioDistanceInverseKm(rig.tDist) };
  }
  _distFor(v) {
    const rig = this.rig;
    if (v.kind === 'system') return rig.systemDistance(rig.focusId) * v.f;
    if (v.kind === 'close') return rig.bodyRadius(rig.focusId) * v.f;
    if (v.kind === 'helio') return this.world.scale.helioDistance(v.km);
    return rig.tDist;
  }
  setScale(mode, { instant = false } = {}) {
    if (mode !== 'exploration' && mode !== 'relative') return false;
    const w = this.world, target = mode === 'relative' ? 1 : 0;
    if (this.state.scale === mode && !this.scaleAnim && w.scale.mix === target) return false;
    const rig = this.rig, view = this._viewKind();
    let pivotKm = null;
    if (rig.free) {                                         // keep the free pivot on the same physical point
      const h = v3.add(rig.freePivot, w.frameOrigin), len = v3.len(h);
      pivotKm = len > 0 ? v3.scale(h, w.scale.helioDistanceInverseKm(len) / len) : [0, 0, 0];
      pivotKm = [pivotKm[0], -pivotKm[2], pivotKm[1]];        // renderer axes -> ecliptic
    }
    const from = w.scale.mix, d0 = rig.tDist;
    w.scale.mix = target; w.invalidate(); w.update(this.clock.simMs, true);
    const d1 = Math.max(this._distFor(view), 1e-6);
    this.state.scale = mode;
    if (instant || this.reducedMotion || from === target) {
      rig.tDist = rig.dist = d1; if (rig.trans) rig.trans = null;
      if (pivotKm) w.displayOfHelio(pivotKm, rig.freePivot);
      this.scaleAnim = null;
    } else {
      w.scale.mix = from; w.invalidate(); w.update(this.clock.simMs, true);
      if (rig.trans) rig.trans = null;
      this.scaleAnim = { t: 0, T: 1.4, from, to: target, d0, d1, pivotKm };
    }
    this.dirty = true;
    this.emit('scale', mode);
    return true;
  }
  /** A framing command issued while the scale is still morphing needs final-scale distances: finish the morph first. */
  _settleScale() { const a = this.scaleAnim; if (a) { a.t = a.T; this._stepScaleAnim(0); } }
  _stepScaleAnim(dt) {
    const a = this.scaleAnim; if (!a) return;
    a.t += dt;
    const u = Math.min(1, a.t / a.T), s = u * u * (3 - 2 * u), w = this.world, rig = this.rig;
    w.scale.mix = u >= 1 ? a.to : a.from + (a.to - a.from) * s;
    w.invalidate(); w.update(this.clock.simMs, true);
    rig.dist = rig.tDist = Math.exp(Math.log(a.d0) + (Math.log(a.d1) - Math.log(a.d0)) * s);
    if (a.pivotKm) w.displayOfHelio(a.pivotKm, rig.freePivot);
    rig.moved = true;
    if (u >= 1) this.scaleAnim = null;
  }
  setFrame(frame) {
    if (frame !== 'sun' && frame !== 'earth') return false;
    if (this.state.frame === frame) return false;
    const w = this.world, rig = this.rig, before = v3.copy(w.frameOrigin);
    w.setFrame(frame); w.update(this.clock.simMs, true);
    if (rig.free) for (let k = 0; k < 3; k++) rig.freePivot[k] += before[k] - w.frameOrigin[k];
    this.state.frame = frame;
    this._trails(); this.dirty = true;
    this.emit('frame', frame);
    return true;
  }

  // ---- time ---------------------------------------------------------------------------------
  /** Jump the clock. Returns { ok, clamped }. */
  jumpTo(ms, source = 'user') {
    const r = this.clock.setTime(ms, source);
    this.world.update(this.clock.simMs);
    this.stopPulse(true);
    this.dirty = true;
    return { ok: !r.rejected, clamped: r.clamped };
  }
  goNow() { return this.jumpTo(Date.now(), 'now'); }
  resetSimulation() { this.clock.reset(); this.world.update(this.clock.simMs); this.stopPulse(true); this.dirty = true; }
  _clockEvent(e) {
    this.dirty = true;
    if (e.type === 'jump' || e.type === 'reset') this.world.update(this.clock.simMs);
    this.emit('clock', e);
  }

  // ---- light pulse --------------------------------------------------------------------------
  /** A sphere of light leaving the Sun at the current instant, expanding at c in simulation time. */
  startPulse() {
    if (this.clock.direction < 0) this.clock.setDirection(1);
    this.pulse = { t0: this.clock.simMs, km: 0, arrived: [], pending: ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] };
    this.flags.pulse = true;
    if (!this.clock.playing) this.clock.resume();
    this.emit('pulse', { state: 'start' });
    this.dirty = true;
  }
  stopPulse(silent = false) {
    if (!this.pulse) return;
    this.pulse = null;
    if (this.engine) this.engine.opts.pulseKm = null;
    this.dirty = true;
    this.emit('pulse', { state: 'stop', silent });
  }
  _stepPulse() {
    const p = this.pulse; if (!p) return;
    const elapsed = (this.clock.simMs - p.t0) / 1000;
    if (elapsed < 0) { this.stopPulse(); return; }
    p.km = elapsed * C_KMS; p.elapsed = elapsed;
    if (this.engine) this.engine.opts.pulseKm = p.km > 0 ? p.km : null;
    for (let i = p.pending.length - 1; i >= 0; i--) {
      const id = p.pending[i], d = this.world.get(id).distSunKm;
      if (p.km >= d) { p.pending.splice(i, 1); p.arrived.push({ id, seconds: d / C_KMS }); this.emit('pulse', { state: 'arrive', id, seconds: d / C_KMS }); }
    }
    if (p.km > 130 * AU_KM) this.stopPulse();
  }

  // ---- measure ------------------------------------------------------------------------------
  setMeasure(a, b) {
    const ok = a && b && a !== b && this.world.get(a) && this.world.get(b);
    this.state.measure = ok ? [a, b] : null;
    if (this.engine) this.engine.opts.measure = this.state.measure;
    this.dirty = true; this.emit('measure', this.state.measure);
  }
  distanceKm(a, b) { return v3.dist(this.world.get(a).km, this.world.get(b).km); }

  // ---- scene steps (tours, activities, missions, glossary) ------------------------------------
  applyStep(s) {
    if (!s) return;
    if (s.frame) this.setFrame(s.frame);
    if (s.scale) this.setScale(s.scale, { instant: true });
    if (s.layers) this.setOverrides(s.layers);
    if (s.time) this.jumpTo(Date.parse(s.time), 'step');
    if (s.rate) this.clock.setRate(s.rate);
    if (s.dir) this.clock.setDirection(s.dir);
    if (s.play === true) this.clock.resume(); else if (s.play === false) this.clock.pause('step');
    if ('trail' in s) { this.state.trail = s.trail || null; this._trails(); }
    if ('measure' in s) { if (s.measure) this.setMeasure(s.measure[0], s.measure[1]); else this.setMeasure(null, null); }
    if (s.preset) {
      this.viewPreset(s.preset);
      if (this.state.mode === '3d' && (s.el !== undefined || s.az !== undefined)) this.rig.focus(this.rig.focusId, { dist: this.rig.tDist, el: s.el, az: s.az, record: false });
    } else if (s.fitAu) this.fitAu(s.fitAu, s.el ?? 0.6, s.az);
    else if (s.focus) this.focus(s.focus, { zoom: s.zoom, system: s.system, az: s.az, el: s.el });
    if ('select' in s) this.select(s.select, { quiet: true });
    if (s.pulse) this.startPulse(); else if (this.pulse && s.pulse === false) this.stopPulse(true);
    this.dirty = true;
  }

  // ---- collections --------------------------------------------------------------------------
  _id(prefix) { return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`; }
  isFavorite(id) { return this.data.favorites.includes(id); }
  toggleFavorite(id) {
    if (!BODY[id]) return false;
    const i = this.data.favorites.indexOf(id);
    if (i >= 0) this.data.favorites.splice(i, 1);
    else { if (this.data.favorites.length >= LIMITS.favorites) return false; this.data.favorites.push(id); }
    this.save(); this.emit('collections', { kind: 'favorites' });
    return i < 0;
  }
  currentView() {
    return {
      simMs: this.clock.simMs, cam: this.engine && this.state.mode === '3d' ? this.rig.getState() : null, selected: this.state.selected,
      scale: this.state.scale, frame: this.state.frame, rate: this.clock.rate, playing: this.clock.playing, direction: this.clock.direction, lang: getLang(),
    };
  }
  /** Apply a decoded share link or a saved viewpoint. Unknown or invalid parts are skipped. */
  applyView(v, { instant = true } = {}) {
    if (!v) return;
    if (v.lang && v.lang !== getLang()) this.setSetting('lang', v.lang);
    if (v.frame) this.setFrame(v.frame);
    if (v.scale) this.setScale(v.scale, { instant: true });
    if (Number.isFinite(v.simMs)) this.jumpTo(v.simMs, 'view');
    if (Number.isFinite(v.rate)) this.clock.setRate(v.rate);
    if (v.direction) this.clock.setDirection(v.direction);
    if (v.playing === true) this.clock.resume(); else if (v.playing === false) this.clock.pause('view');
    const cam = v.cam && sanitizeCamera(v.cam);
    if (cam) { this.rig.setState(cam, { instant, record: true }); if (instant) { this.rig.settle(); } }
    if (v.selected !== undefined) this.select(v.selected, { quiet: true });
    this.dirty = true;
  }
  addViewpoint(name) {
    if (this.data.viewpoints.length >= LIMITS.viewpoints) return null;
    const cam = sanitizeCamera(this.rig.getState()); if (!cam) return null;
    const vp = { id: this._id('vp'), name: String(name || '').trim().slice(0, LIMITS.name) || T('Ponto de vista', 'Viewpoint'), cam, simMs: this.clock.simMs, scale: this.state.scale, frame: this.state.frame, created: Date.now() };
    this.data.viewpoints.push(vp); this.save(); this.emit('collections', { kind: 'viewpoints' });
    return vp;
  }
  applyViewpoint(id, { withTime = true } = {}) {
    const vp = this.data.viewpoints.find((x) => x.id === id); if (!vp) return false;
    this.applyView({ cam: vp.cam, scale: vp.scale, frame: vp.frame, simMs: withTime && vp.simMs !== null ? vp.simMs : undefined }, { instant: this.reducedMotion });
    return true;
  }
  addBookmark(name, ms = this.clock.simMs) {
    if (this.data.bookmarks.length >= LIMITS.bookmarks || !Number.isFinite(ms)) return null;
    const bm = { id: this._id('bm'), name: String(name || '').trim().slice(0, LIMITS.name) || dateUTC(ms), simMs: Math.min(TIME_RANGE.MAX_MS, Math.max(TIME_RANGE.MIN_MS, ms)), created: Date.now() };
    this.data.bookmarks.push(bm); this.save(); this.emit('collections', { kind: 'bookmarks' });
    return bm;
  }
  addJournal(text) {
    const clean = String(text || '').trim().slice(0, LIMITS.note);
    if (!clean || this.data.journal.length >= LIMITS.journal) return null;
    const def = this.state.selected && BODY[this.state.selected];
    const j = { id: this._id('jn'), text: clean, simMs: this.clock.simMs, focus: def ? def.id : null, created: Date.now() };
    this.data.journal.unshift(j); this.save(); this.emit('collections', { kind: 'journal' });
    return j;
  }
  removeItem(kind, id) {
    const list = this.data[kind]; if (!Array.isArray(list)) return false;
    const i = list.findIndex((x) => x.id === id); if (i < 0) return false;
    const [item] = list.splice(i, 1);
    this.save(); this.emit('collections', { kind });
    return { item, index: i };
  }
  restoreItem(kind, item, index) {
    const list = this.data[kind]; if (!Array.isArray(list) || !item) return;
    list.splice(Math.min(index, list.length), 0, item); this.save(); this.emit('collections', { kind });
  }
  renameItem(kind, id, name) {
    const it = (this.data[kind] || []).find((x) => x.id === id); if (!it) return false;
    const clean = String(name || '').trim().slice(0, LIMITS.name); if (!clean) return false;
    it.name = clean; this.save(); this.emit('collections', { kind }); return true;
  }
  setProgress(kind, id, value) { this.data.progress[kind][id] = value; this.save(); this.emit('progress', { kind, id }); }

  exportData() { return exportBundle(this.data); }
  /** mode: 'merge' | 'replace'. Returns the importBundle result (with ok false and an error on failure). */
  importData(text, mode = 'merge') {
    const r = importBundle(text);
    if (!r.ok) return r;
    const next = mode === 'replace' ? r.data : mergeBundles(this.data, r.data);
    this._adopt(next);
    return r;
  }
  clearData() { this.persist.clear(); this._adopt(defaults(), { keepLang: true }); }
  _adopt(next, { keepLang = false } = {}) {
    const lang = this.settings.lang;
    const clean = sanitize(next).data;
    for (const k of Object.keys(this.data)) delete this.data[k];
    Object.assign(this.data, clean);
    this.settings = this.data.settings;
    if (keepLang) this.settings.lang = lang;
    this.overrides = {};
    const langChanged = this.settings.lang !== getLang();
    setLang(this.settings.lang);
    this.applySettings(); this.saveNow();
    if (langChanged) this.emit('lang', this.settings.lang);
    this.emit('settings', { key: '*' }); this.emit('collections', { kind: '*' }); this.emit('progress', { kind: '*' });
  }

  /** Context handed to activity checks. */
  activityContext() {
    return {
      selected: this.state.selected, scale: this.state.scale, frame: this.state.frame, measure: this.state.measure, compare: this.state.compare,
      clock: this.clock.snapshot(), settings: this.eff, labs: this.labs, flags: this.flags, focus: this.rig.free ? null : this.rig.focusId,
      counts: { viewpoints: this.data.viewpoints.length, bookmarks: this.data.bookmarks.length, favorites: this.data.favorites.length, journal: this.data.journal.length },
      distSunAu: (id) => (this.world.get(id) ? this.world.get(id).distSunKm / AU_KM : Infinity),
    };
  }

  /** One-paragraph description of the current scene (for the scene-description action and photo captions). */
  describeScene() {
    const st = this.state, parts = [];
    parts.push(`${T('Data', 'Date')}: ${dateUTC(this.clock.simMs)}.`);
    parts.push(st.scale === 'relative' ? T('Escala relativa (proporções reais).', 'Relative scale (true proportions).') : T('Escala de exploração (tamanhos e distâncias comprimidos).', 'Exploration scale (sizes and distances compressed).'));
    parts.push(st.frame === 'earth' ? T('Referencial: Terra.', 'Frame: Earth.') : T('Referencial: Sol.', 'Frame: Sun.'));
    if (st.mode === '3d' && this.engine) {
      parts.push(this.rig.free ? T('Câmera livre.', 'Free camera.') : `${T('Câmera seguindo', 'Camera following')} ${this.name(this.rig.focusId)}.`);
      const vis = this.labels ? this.labels.visible().slice(0, 8).map((v) => this.name(v.id)) : [];
      if (vis.length) parts.push(`${T('Em vista', 'In view')}: ${vis.join(', ')}.`);
    } else parts.push(T('Modo 2D: mapa visto de cima.', '2D mode: map seen from above.'));
    if (st.selected) {
      const b = this.world.get(st.selected);
      parts.push(`${T('Selecionado', 'Selected')}: ${this.name(st.selected)}.`);
      if (b && st.selected !== 'sun') parts.push(T(`A luz do Sol leva ${lightTime(b.distSunKm / C_KMS)} para chegar lá.`, `Sunlight takes ${lightTime(b.distSunKm / C_KMS)} to reach it.`));
    }
    return parts.join(' ');
  }

  // ---- loop ---------------------------------------------------------------------------------
  start() { this.last = performance.now(); requestAnimationFrame(this._frame); }
  frame(now) {
    requestAnimationFrame(this._frame);
    const dt = Math.min(0.25, Math.max(0, (now - this.last) / 1000)); this.last = now;
    if (document.hidden) return;
    try {
      const simDelta = this.clock.advance(dt * 1000);
      this._stepScaleAnim(dt);
      const changed = this.world.update(this.clock.simMs);
      this._stepPulse();
      const e = this.engine;
      if (e && this.state.mode === '3d') {
        if (!e.lost) {
          if (this.controls) this.controls.update(dt);
          this.rig.update(dt);
          const busy = changed || simDelta !== 0 || this.rig.moved || this.rig.transitioning || e.dirty || e.baking || this.dirty || !!this.scaleAnim;
          let render = busy;
          if (!busy && e.opts.animate && now - this.lastRender >= 100) render = true;      // ambient animation at a reduced cadence while idle
          if (render) {
            const rdt = Math.min(0.25, (now - (this.lastRender || now)) / 1000);
            e.render(busy ? dt : rdt, simDelta / 1000);
            if (this.labels) this.labels.update(this._labelOpts());
            if (busy) this._measureFrame(dt);
            this.lastRender = now; this.rig.moved = false; this.dirty = false; this.perf.renders++;
          } else this.perf.skipped++;
        }
      } else if (this.map2dDraw && (changed || this.dirty || simDelta !== 0)) { this.map2dDraw(); this.dirty = false; }
      this.frames++;
      this.emit('animate', now);                 // the one animation pulse: UI animations subscribe here instead of running their own loop
      if (!this.ready) { this.ready = true; this.emit('ready'); }
      if (now - this.lastUi >= 66) { this.lastUi = now; this.emit('tick', now); }
      this.errors = 0;
    } catch (err) {
      console.error(err);
      if (++this.errors === 4) this.emit('fatal', err);
    }
  }
  _labelOpts() {
    const o = this._lo || (this._lo = { isShown: (def) => this.isShown(def) });
    o.enabled = this.eff.labels && !this.state.photoHideLabels; o.density = this.eff.labelDensity; o.selected = this.state.selected; o.hovered = this.state.hovered;
    o.focus = this.rig.free ? null : this.rig.focusId; o.barycenters = this.eff.barycenters;
    return o;
  }
  /** Frame-time bookkeeping and the automatic quality step-down. */
  _measureFrame(dt) {
    const p = this.perf, ms = dt * 1000, e = this.engine;
    // Texture generation stalls frames on purpose (it runs between frames): those stalls say nothing about
    // steady-state speed, so they are neither counted nor allowed to trigger a quality step-down.
    if (e.baking) { p.acc = 0; p.n = 0; p.bakeFrames = (p.bakeFrames || 0) + 1; return; }
    p.acc += ms; p.n++; p.total = (p.total || 0) + 1; if (ms > p.worstMs) p.worstMs = ms; if (ms > 34) p.slow++;
    if (p.n >= 120) {
      p.avgMs = p.acc / p.n;
      if (this.settings.quality === 'auto' && !QUALITY[this.params.get('q')] && !e.baking && p.avgMs > 36 && e.qualityName !== 'low') {
        this._autoQuality = e.qualityName === 'high' ? 'medium' : 'low';
        e.setQuality(this._autoQuality); p.downgrades++;
        this.emit('notice', { kind: 'info', text: T('A qualidade gráfica foi reduzida para manter a fluidez.', 'Graphics quality was lowered to keep things smooth.') });
      }
      p.acc = 0; p.n = 0;
    }
  }

  /** Still image of the current view. Returns a 2D canvas, or null when nothing can be captured. */
  capture(width, height) {
    if (this.engine && this.state.mode === '3d' && !this.engine.lost) return this.engine.capture(width, height);
    if (this.map2dCanvas) {
      const out = document.createElement('canvas'); out.width = width; out.height = height;
      const ctx = out.getContext('2d'); ctx.fillStyle = '#05070d'; ctx.fillRect(0, 0, width, height);
      const c = this.map2dCanvas, k = Math.min(width / c.width, height / c.height);
      ctx.drawImage(c, (width - c.width * k) / 2, (height - c.height * k) / 2, c.width * k, c.height * k);
      return out;
    }
    return null;
  }
}

export { DEFAULT_RATE, SETTING_SPECS };
