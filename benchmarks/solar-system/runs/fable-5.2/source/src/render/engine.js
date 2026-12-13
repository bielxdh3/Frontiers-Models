// WebGL engine: owns the renderer, the scene objects and the per-frame draw. It reads the World
// (physics-derived display state) and the CameraRig, and never changes simulation state.
import * as THREE from 'three';
import { Baker } from './bake.js';
import { BodyView, SunView, DotLayer, sphereGeometries } from './bodies.js';
import { Sky } from './sky.js';
import { OrbitLayer, TrailLayer, HelioRing, Segment } from './orbits.js';
import { Belt, OortCloud, CometTails } from './belts.js';
import { AU_KM, C_KMS, v3 } from '../core/units.js';
import { SIMULATED, BODY } from '../data/catalog.js';

export const QUALITY = {
  low: { pixelRatio: 1, detail: 64, stars: 0.4, belt: 0.3, bump: false, base: 512, minor: 256, detailTex: 0, sky: 1024 },
  medium: { pixelRatio: 1.5, detail: 96, stars: 0.7, belt: 0.6, bump: true, base: 1024, minor: 512, detailTex: 2048, sky: 2048 },
  high: { pixelRatio: 2, detail: 128, stars: 1, belt: 1, bump: true, base: 1024, minor: 512, detailTex: 4096, sky: 2048 },
};
const STAR_COUNT = 9000, MAIN_BELT = 9000, KUIPER = 6500, MAX_PIXELS = 2560 * 1600;
const BAKE_ORDER = ['earth', 'moon', 'mars', 'jupiter', 'saturn', 'venus', 'mercury', 'uranus', 'neptune', 'pluto'];
export const DISTANCE_RINGS_AU = [1, 5, 10, 30, 50, 100];
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

export class EngineUnavailable extends Error {}

export class Engine {
  constructor(canvas, world, rig, { failTextures = false, quality = 'medium' } = {}) {
    this.canvas = canvas; this.world = world; this.rig = rig;
    this.listeners = {};
    this.qualityName = QUALITY[quality] ? quality : 'medium';
    this.quality = QUALITY[this.qualityName];
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance', alpha: false, stencil: false });
    } catch (err) {
      throw new EngineUnavailable(err && err.message ? err.message : 'WebGL unavailable');
    }
    this.renderer = renderer;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.setClearColor(0x000000, 1);
    renderer.debug.onShaderError = (gl, program, vs, fs) => {
      const log = (gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(program) || 'shader error').trim();
      this.shaderErrors.push(log);
      if (this.baker) this.baker.shaderError = log;
      console.error('[shader]', log.slice(0, 600));
    };
    this.shaderErrors = [];
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    this.gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
    this.software = /swiftshader|llvmpipe|software|basic render/i.test(this.gpu);
    this.maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, 1.6, 1e-5, 1e11);
    this.camera.matrixAutoUpdate = false;
    this.view = { width: 1, height: 1, pixelRatio: 1, fov: 45, tanHalf: Math.tan((45 * Math.PI) / 360), pxPerRad: 1, aspect: 1 };
    this.geos = sphereGeometries(this.quality.detail);
    this.env = { scene: this.scene, geos: this.geos, quality: this.quality };
    this.views = {}; this.viewList = [];
    for (const s of world.list) {
      const v = s.id === 'sun' ? new SunView(s, this.env) : new BodyView(s, this.env);
      this.views[s.id] = v; this.viewList.push(v);
    }
    this.dots = new DotLayer(this.viewList, this.env);
    this.sky = new Sky(this.scene, STAR_COUNT);
    this.orbits = new OrbitLayer(this.scene, world);
    this.trails = new TrailLayer(this.scene, world);
    this.mainBelt = new Belt(this.scene, 'main', MAIN_BELT, BODY.asteroidBelt.color);
    this.kuiper = new Belt(this.scene, 'kuiper', KUIPER, BODY.kuiperBelt.color);
    this.oort = new OortCloud(this.scene, 5000);
    this.comet = new CometTails(this.scene);
    this.distanceRings = DISTANCE_RINGS_AU.map((au) => new HelioRing(this.scene, world, au * AU_KM, { color: '#5f7da6', opacity: 0.42, width: 1 }));
    this.helioRings = [
      new HelioRing(this.scene, world, 90 * AU_KM, { color: '#58c8d8', opacity: 0.6, dash: 60, width: 1.2 }),   // termination shock (schematic)
      new HelioRing(this.scene, world, 120 * AU_KM, { color: '#7fd0e6', opacity: 0.7, dash: 90, width: 1.4 }),  // heliopause (schematic)
    ];
    this.pulse = new HelioRing(this.scene, world, 1, { color: '#ffe9a8', opacity: 0.95, width: 2 });
    this.axis = new Segment(this.scene, { color: '#9fd4ff', width: 1.4, opacity: 0.85 });
    this.measure = new Segment(this.scene, { color: '#ffd27a', width: 1.8, dash: 0, opacity: 0.95 });

    this.opts = {
      orbits: true, trails: false, trailIds: [], belts: true, oort: true, heliosphere: false, distanceRings: false,
      atmospheres: true, planetRings: true, stars: true, milkyWay: true, starBrightness: 1,
      kinds: { moon: true, dwarf: true, asteroid: true, comet: true },
      selected: null, hovered: null, ambient: 0.035, gain: 1, nightLights: true, naturalColor: false,
      animate: true, axes: false, pulseKm: null, measure: null, lineScale: 1, faintRings: 1, eclipseShadows: true,
    };
    this.animTime = 0; this.frames = 0; this.lost = false; this.slowGpu = this.software;
    this.baker = new Baker(renderer, { failAll: failTextures });
    this.bakeQueue = []; this.bakeTotal = 0; this.bakeDone = 0; this.baking = false; this.detailIds = [];
    this.frameMs = []; this.lastRenderMs = 0;
    this._basis = new THREE.Matrix4();
    this._applyQuality();

    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; this.bakeQueue.length = 0; this.emit('contextlost'); });
    canvas.addEventListener('webglcontextrestored', () => {
      this.lost = false;
      for (const v of this.viewList) if (v.forgetTextures) v.forgetTextures();
      this.sky.hasMilkyWay = false; this.sky._target = null; this.detailIds = [];
      this.baker.materials.clear(); this.baker._mask = null;
      this.queueBaseTextures();
      this.emit('contextrestored');
    });
  }

  on(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); return () => { this.listeners[type] = this.listeners[type].filter((f) => f !== fn); }; }
  emit(type, data) { for (const fn of this.listeners[type] || []) { try { fn(data); } catch (err) { console.error(err); } } }

  // ---- quality ------------------------------------------------------------------------------
  setQuality(name) {
    if (!QUALITY[name] || name === this.qualityName) return;
    this.qualityName = name; this.quality = QUALITY[name]; this.env.quality = this.quality;
    this._applyQuality(); this.resize();
    this.emit('quality', name);
  }
  _applyQuality() {
    const q = this.quality;
    if (this.geos.hi.parameters.widthSegments !== q.detail) {
      const old = this.geos.hi;
      this.geos.hi = new THREE.SphereGeometry(1, q.detail, q.detail / 2);
      for (const v of this.viewList) if (v.geo === this.geos || v.mesh.geometry === old) v.mesh.geometry = this.geos.hi;
      old.dispose();
    }
    for (const v of this.viewList) {
      if (!v.material || !v.def.visual || !v.def.visual.bump) continue;
      const want = q.bump ? 1 : undefined;
      if (v.material.defines.USE_BUMP !== want) {
        if (want) v.material.defines.USE_BUMP = 1; else delete v.material.defines.USE_BUMP;
        v.material.needsUpdate = true;
      }
    }
    this.sky.stars.geometry.setDrawRange(0, Math.floor(STAR_COUNT * q.stars));
    this.mainBelt.points.geometry.setDrawRange(0, Math.floor(MAIN_BELT * q.belt));
    this.kuiper.points.geometry.setDrawRange(0, Math.floor(KUIPER * q.belt));
  }
  resize() {
    const w = Math.max(1, this.canvas.clientWidth), h = Math.max(1, this.canvas.clientHeight);
    const ratio = Math.max(0.5, Math.min(window.devicePixelRatio || 1, this.quality.pixelRatio, Math.sqrt(MAX_PIXELS / (w * h))));
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    const v = this.view;
    v.width = w; v.height = h; v.pixelRatio = ratio; v.aspect = w / h;
    this.rig.aspect = v.aspect;
    this.dirty = true;
  }

  // ---- textures -----------------------------------------------------------------------------
  queueBaseTextures() {
    const q = this.quality, jobs = [];
    const ids = [...BAKE_ORDER, ...SIMULATED.map((d) => d.id).filter((id) => id !== 'sun' && !BAKE_ORDER.includes(id))];
    for (const id of ids) {
      const major = BAKE_ORDER.includes(id);
      const width = this.slowGpu ? (major ? 512 : 256) : (major ? q.base : q.minor);
      jobs.push({ id, width, level: 1 });
      if (id === 'earth') jobs.push({ id, width, level: 1, aux: true });
      if (id === 'moon') jobs.push({ sky: true, width: this.slowGpu ? 1024 : q.sky });
    }
    this.bakeQueue.push(...jobs); this.bakeTotal += jobs.length;
    this.baker.precompile(jobs.map((j) => (j.sky ? { name: 'milkyway' } : { name: this.views[j.id].def.visual.recipe, entry: j.aux ? 'aux' : 'surface', linear: !!j.aux })));
    this._runQueue();
  }
  async _runQueue() {
    if (this.baking) return;
    this.baking = true;
    while (this.bakeQueue.length && !this.lost) {
      const job = this.bakeQueue.shift();
      const t0 = performance.now();
      let ok = false, baked = null;
      try {
        if (job.sky) {
          baked = await this.baker.bake('milkyway', { width: job.width, mipmaps: false });
          if (baked) { this.sky.setMilkyWay(baked); ok = true; }
        } else {
          const view = this.views[job.id], recipe = view.def.visual.recipe;
          baked = await this.baker.bake(recipe, { width: job.width, entry: job.aux ? 'aux' : 'surface', linear: !!job.aux });
          if (baked && !this.lost) {
            if (job.aux) view.setAux(baked, job.level); else view.setTexture(baked, job.level);
            ok = true;
            if (job.level === 2 && !job.aux) {
              this.detailIds = this.detailIds.filter((id) => id !== job.id); this.detailIds.push(job.id);
              while (this.detailIds.length > 2) { const drop = this.detailIds.shift(); this.views[drop].dropDetail(); }
            }
          }
        }
      } catch (err) { console.warn('[bake]', err); }
      const ms = performance.now() - t0;
      // judge the GPU by fill time only (shader compilation is a one-off cost and says nothing about speed)
      if (baked && job.level === 1 && !this.slowGpu && baked.drawMs > 260 * (job.width / 1024) ** 2) {
        this.slowGpu = true;                        // texture generation is slow here: keep the remaining work small
        for (const j of this.bakeQueue) j.width = Math.min(j.width, j.sky ? 1024 : 512);
      }
      this.bakeDone++; this.dirty = true;
      this.emit('bake', { done: this.bakeDone, total: this.bakeTotal, id: job.id || 'sky', ok, ms, drawMs: baked ? baked.drawMs : 0, failures: this.baker.failures.length });
      await nextFrame();
    }
    this.baking = false;
    if (!this.bakeQueue.length) this.emit('bake-idle', { failures: this.baker.failures.slice() });
  }
  _maybeDetail() {
    const q = this.quality, rig = this.rig;
    if (!q.detailTex || this.slowGpu || this.baking || rig.free || rig.transitioning) return;
    const v = this.views[rig.focusId];
    if (!v || !v.tex || v.textureLevel !== 1 || v.pixelRadius < 120) return;
    const width = Math.min(q.detailTex, this.maxTexture, v.def.kind === 'planet' || v.id === 'moon' ? q.detailTex : 2048);
    if (width <= (v.tex.base ? v.tex.base.width : 0)) return;
    this.bakeQueue.push({ id: v.id, width, level: 2 });
    if (v.def.visual.aux) this.bakeQueue.push({ id: v.id, width, level: 2, aux: true });
    this.bakeTotal += v.def.visual.aux ? 2 : 1;
    this._runQueue();
  }

  // ---- helpers ------------------------------------------------------------------------------
  isShown(def) {
    const k = this.opts.kinds;
    if (def.kind === 'moon') return k.moon && this.isShown(BODY[def.parent]);
    if (def.kind === 'dwarf') return k.dwarf;
    if (def.kind === 'asteroid') return k.asteroid;
    if (def.kind === 'comet') return k.comet;
    return true;
  }
  /** Project an absolute display position to CSS pixels. out.z > 0 means in front of the camera. */
  project(p, out = { x: 0, y: 0, z: 0 }) {
    const r = this.rig, v = this.view;
    const dx = p[0] - r.pos[0], dy = p[1] - r.pos[1], dz = p[2] - r.pos[2];
    const z = dx * r.fwd[0] + dy * r.fwd[1] + dz * r.fwd[2];
    const x = dx * r.right[0] + dy * r.right[1] + dz * r.right[2], y = dx * r.up[0] + dy * r.up[1] + dz * r.up[2];
    out.z = z;
    const zz = Math.abs(z) < 1e-12 ? 1e-12 : Math.abs(z);
    out.x = v.width / 2 + (x / zz) * v.pxPerRad; out.y = v.height / 2 - (y / zz) * v.pxPerRad;
    return out;
  }
  /** Ray direction (display axes) through a CSS pixel. */
  rayThrough(x, y, out = [0, 0, 0]) {
    const r = this.rig, v = this.view;
    const tx = (x - v.width / 2) / v.pxPerRad, ty = -(y - v.height / 2) / v.pxPerRad;
    for (let k = 0; k < 3; k++) out[k] = r.fwd[k] + r.right[k] * tx + r.up[k] * ty;
    return v3.norm(out, out);
  }

  // ---- frame --------------------------------------------------------------------------------
  /** dt: real seconds since the previous frame; simDt: simulated seconds advanced in it (signed). */
  render(dt = 0, simDt = 0) {
    if (this.lost) return false;
    const t0 = performance.now();
    const w = this.world, rig = this.rig, view = this.view, o = this.opts, cam = rig.pos;
    view.fov = rig.fov; view.tanHalf = Math.tan((rig.fov * Math.PI) / 360); view.pxPerRad = view.height / 2 / view.tanHalf;
    const c = this.camera;
    if (c.fov !== rig.fov || c.aspect !== view.aspect) { c.fov = rig.fov; c.aspect = view.aspect; c.updateProjectionMatrix(); }
    this._basis.set(
      rig.right[0], rig.up[0], -rig.fwd[0], 0,
      rig.right[1], rig.up[1], -rig.fwd[1], 0,
      rig.right[2], rig.up[2], -rig.fwd[2], 0,
      0, 0, 0, 1,
    );
    c.matrix.copy(this._basis); c.matrixWorld.copy(this._basis); c.matrixWorldInverse.copy(this._basis).transpose();
    if (o.animate) this.animTime += dt;

    const bodyOpts = {
      atmospheres: o.atmospheres, rings: o.planetRings, ambient: o.ambient, gain: o.gain, nightLights: o.nightLights, naturalColor: o.naturalColor,
      cloudShift: -(((w.jd / 21) % 1) + 1) % 1, animTime: this.animTime, faintRings: o.faintRings, spinStep: simDt, visible: true,
    };
    let smoothed = false;
    const hidden = this._hidden || (this._hidden = new Set());
    hidden.clear();
    for (const v of this.viewList) {
      bodyOpts.visible = this.isShown(v.def);
      if (!bodyOpts.visible) hidden.add(v.id);
      v.update(cam, view, bodyOpts);
      if (v.spinSmoothed && v.mesh.visible && v.pixelRadius > 6) smoothed = true;
    }
    this.spinSmoothed = smoothed;
    this._occluders();
    this.dots.update(view, this.views, { hidden });

    const lineScale = o.lineScale;
    const closeness = rig.free ? 1e9 : rig.dist / Math.max(rig.bodyRadius(rig.focusId), 1e-9);
    // "local" view: the camera is much closer to the focus than the focus is to the Sun (always the case in Relative scale)
    const fs = this.world.get(rig.focusId), ss = this.world.get('sun');
    const local = rig.free || !fs ? 1 : rig.dist / Math.max(Math.hypot(fs.pos[0] - ss.pos[0], fs.pos[1] - ss.pos[1], fs.pos[2] - ss.pos[2]), 1e-9);
    this.orbits.update(cam, view, {
      visible: o.orbits, show: (def) => this.isShown(def), selected: o.selected, hovered: o.hovered, selectedAlways: false,
      opacity: 1, widthScale: lineScale, views: this.views,
      keep: rig.free ? null : rig.focusId, dimOthers: rig.focusId === 'sun' ? 1 : 0.2 + 0.8 * Math.min(smooth(10, 70, closeness), smooth(0.02, 0.25, local)),
    });
    this.trails.update(cam, view, { visible: o.trails, ids: o.trailIds.filter((id) => this.isShown(BODY[id])), selected: o.selected, opacity: 1, widthScale: lineScale });

    const sun = this.views.sun;
    const dSun = sun.distance;
    const fadeIn = (au0, au1) => smooth(w.scale.helioDistance(au0 * AU_KM), w.scale.helioDistance(au1 * AU_KM), dSun);
    this.mainBelt.update(w, cam, view, o.belts, 0.75);
    this.kuiper.update(w, cam, view, o.belts, 0.7 * Math.max(0.35, fadeIn(3, 14)));
    this.oort.update(w, cam, view, o.oort, 0.75 * fadeIn(260, 1500));
    this.comet.update(w, cam, view, this.isShown(BODY.comet));
    for (const r of this.distanceRings) r.update(cam, view, o.distanceRings);
    const helioFade = fadeIn(25, 70);
    for (const r of this.helioRings) r.update(cam, view, o.heliosphere, helioFade);
    if (o.pulseKm !== null && o.pulseKm > 0) { this.pulse.km = o.pulseKm; this.pulse.mix = null; this.pulse.update(cam, view, true); }
    else this.pulse.line.mesh.visible = false;

    const sel = o.axes && o.selected && w.get(o.selected);
    if (sel && this.views[o.selected].pixelRadius > 12) {
      const k = sel.radius * Math.max(sel.shape[1], 1) * 1.75;
      this.axis.set(v3.addScaled(sel.pos, sel.ay, -k), v3.addScaled(sel.pos, sel.ay, k), cam, view);
    } else this.axis.hide();
    if (o.measure && w.get(o.measure[0]) && w.get(o.measure[1])) this.measure.set(w.get(o.measure[0]).pos, w.get(o.measure[1]).pos, cam, view);
    else this.measure.hide();

    this.sky.update(view, o);
    this.renderer.render(this.scene, c);
    // the texture baker shares this renderer and three.js resets the counters on every render call: keep the scene's own
    this.lastCalls = this.renderer.info.render.calls; this.lastTriangles = this.renderer.info.render.triangles;
    this.frames++; this.dirty = false;
    this.lastRenderMs = performance.now() - t0;
    this._maybeDetail();
    return true;
  }

  /**
   * Eclipse shadows are evaluated only in Relative Scale, where the drawn geometry is proportional to
   * the physical one. In Exploration Scale moons are drawn far too large and too close for a drawn
   * shadow to mean anything, so none is shown.
   */
  _occluders() {
    const w = this.world, on = this.opts.eclipseShadows && w.scale.mix >= 0.999;
    for (const v of this.viewList) {
      if (!v.setOccluders || v.id === 'sun') continue;
      if (!on || !v.mesh.visible) { v.setOccluders(EMPTY); continue; }
      const s = v.state, list = [];
      const consider = (o) => {
        if (!o || o.id === s.id || o.id === 'sun') return;
        const rel = v3.sub(o.pos, s.pos);
        const along = v3.dot(rel, s.sunDir);
        if (along <= 0) return;                                           // not on the sunward side
        const perp = Math.sqrt(Math.max(0, v3.dot(rel, rel) - along * along));
        if (perp > (s.radius + o.radius) * 1.6 + along * 0.012) return;    // cannot shade this body now
        list.push([rel[0], rel[1], rel[2], o.radius, perp]);
      };
      if (s.parent && s.parent !== 'sun') { consider(w.get(s.parent)); for (const o of w.list) if (o.parent === s.parent) consider(o); }
      for (const o of w.list) if (o.parent === s.id) consider(o);
      list.sort((a, b) => a[4] - b[4]);
      v.setOccluders(list);
    }
  }

  /** Render one frame at a given pixel size and return it as a 2D canvas (photo mode). */
  capture(width, height) {
    const prevRatio = this.renderer.getPixelRatio(), v = this.view, keep = { ...v };
    this.renderer.setPixelRatio(1); this.renderer.setSize(width, height, false);
    v.width = width; v.height = height; v.aspect = width / height; v.pixelRatio = Math.max(1, height / keep.height);
    const scaleWas = this.opts.lineScale;
    this.opts.lineScale = scaleWas * (height / keep.height);
    // same vertical field of view as the on-screen view; DOM labels are not part of the WebGL frame
    this.render(0, 0);
    const out = document.createElement('canvas'); out.width = width; out.height = height;
    out.getContext('2d').drawImage(this.canvas, 0, 0);
    this.opts.lineScale = scaleWas;
    Object.assign(v, keep);
    this.renderer.setPixelRatio(prevRatio); this.renderer.setSize(keep.width, keep.height, false);
    this.render(0, 0);
    return out;
  }

  loseContextForTest() { this.renderer.forceContextLoss(); }
  restoreContextForTest() { this.renderer.forceContextRestore(); }
  stats() {
    const info = this.renderer.info;
    return { gpu: this.gpu, software: this.software, quality: this.qualityName, pixelRatio: this.view.pixelRatio, calls: this.lastCalls || 0, triangles: this.lastTriangles || 0, textures: info.memory.textures, geometries: info.memory.geometries, renderMs: this.lastRenderMs, slowGpu: this.slowGpu };
  }
  dispose() {
    for (const v of this.viewList) v.dispose();
    this.dots.dispose(); this.sky.dispose(); this.orbits.dispose(); this.trails.dispose(); this.mainBelt.dispose(); this.kuiper.dispose(); this.oort.dispose(); this.comet.dispose();
    this.baker.dispose(); this.renderer.dispose();
  }
}

const EMPTY = [];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export { C_KMS };
