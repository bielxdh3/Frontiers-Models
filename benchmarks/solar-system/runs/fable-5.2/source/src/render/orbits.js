// Orbit paths, motion trails and line overlays, drawn as screen-space-thick ribbons with
// relative-to-eye precision (vertex = float32 high part + float32 low part of a float64 position).
import * as THREE from 'three';
import { LINE_VERT, LINE_FRAG } from './glsl.js';
import { sampleOrbit, orbitPhase, orbitalPeriodDays, PARENT } from '../core/ephemeris.js';
import { BODY, SIMULATED, drawRadiusKm } from '../data/catalog.js';
import { v3, AU_KM, TIME_RANGE, simMsToJD, JULIAN_YEAR_D } from '../core/units.js';

export class FatLine {
  constructor(scene, maxPoints, { color = '#ffffff', width = 1.5, mode = 2, opacity = 1, renderOrder = 0 } = {}) {
    this.cap = maxPoints + 1;
    const nv = this.cap * 2;
    this.pos = new Float32Array(nv * 3); this.lo = new Float32Array(nv * 3); this.tan = new Float32Array(nv * 3); this.param = new Float32Array(nv);
    const side = new Float32Array(nv);
    for (let k = 0; k < nv; k++) side[k] = k % 2 ? 1 : -1;
    const idx = new (nv > 65535 ? Uint32Array : Uint16Array)(maxPoints * 6);
    for (let k = 0; k < maxPoints; k++) { const a = 2 * k; idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], k * 6); }
    const g = new THREE.BufferGeometry();
    const dyn = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', dyn(this.pos, 3)); g.setAttribute('aLo', dyn(this.lo, 3)); g.setAttribute('aTan', dyn(this.tan, 3));
    g.setAttribute('aParam', dyn(this.param, 1)); g.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.setDrawRange(0, 0);
    this.uniforms = {
      uDHi: { value: new THREE.Vector3() }, uDLo: { value: new THREE.Vector3() }, uWidth: { value: width }, uViewH: { value: 800 }, uTanHalf: { value: 0.41 },
      uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uPhase: { value: 0 }, uBase: { value: 0.3 }, uMode: { value: mode }, uDash: { value: 0 }, uNear: { value: 0 },
    };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, uniforms: this.uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = renderOrder; this.mesh.visible = false;
    this.count = 0; this.scene = scene;
    scene.add(this.mesh);
  }
  /** pts: flat float64 display coordinates relative to the line's anchor. */
  setPoints(pts, n, { closed = false, params = null } = {}) {
    n = Math.min(n, closed ? this.cap - 1 : this.cap);
    const count = n < 2 ? 0 : (closed ? n + 1 : n);
    for (let k = 0; k < count; k++) {
      const i = k % n;
      const ia = closed ? (i - 1 + n) % n : Math.max(0, i - 1), ib = closed ? (i + 1) % n : Math.min(n - 1, i + 1);
      let tx = pts[ib * 3] - pts[ia * 3], ty = pts[ib * 3 + 1] - pts[ia * 3 + 1], tz = pts[ib * 3 + 2] - pts[ia * 3 + 2];
      const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      const x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2];
      const hx = Math.fround(x), hy = Math.fround(y), hz = Math.fround(z);
      const p = params ? (k === n ? params[0] + 1 : params[i]) : (count > 1 ? k / (count - 1) : 0);
      for (let s = 0; s < 2; s++) {
        const v = k * 2 + s, o = v * 3;
        this.pos[o] = hx; this.pos[o + 1] = hy; this.pos[o + 2] = hz;
        this.lo[o] = x - hx; this.lo[o + 1] = y - hy; this.lo[o + 2] = z - hz;
        this.tan[o] = tx; this.tan[o + 1] = ty; this.tan[o + 2] = tz;
        this.param[v] = p;
      }
    }
    const g = this.mesh.geometry;
    for (const name of ['position', 'aLo', 'aTan', 'aParam']) {
      const a = g.attributes[name]; a.clearUpdateRanges(); a.addUpdateRange(0, count * 2 * a.itemSize); a.needsUpdate = true;
    }
    g.setDrawRange(0, Math.max(0, count - 1) * 6);
    this.count = count;
  }
  /** Anchor minus camera, both float64 display coordinates. */
  setOffset(dx, dy, dz) {
    const hx = Math.fround(dx), hy = Math.fround(dy), hz = Math.fround(dz);
    this.uniforms.uDHi.value.set(hx, hy, hz); this.uniforms.uDLo.value.set(dx - hx, dy - hy, dz - hz);
  }
  setView(view) { this.uniforms.uViewH.value = view.height; this.uniforms.uTanHalf.value = view.tanHalf; }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

const lighten = (hex, t) => new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), t);
const HELIO_SAMPLES = 512, SAT_SAMPLES = 192;
const tmp = [0, 0, 0];

/** One closed (or, for the Moon, open) path per simulated body, in the model that moves it. */
export class OrbitLayer {
  constructor(scene, world) {
    this.world = world; this.lines = {};
    for (const def of SIMULATED) {
      if (def.id === 'sun') continue;
      const helio = def.parent === 'sun';
      const line = new FatLine(scene, helio ? HELIO_SAMPLES : SAT_SAMPLES, { color: lighten(def.color, 0.25), width: 1.5, mode: 0 });
      line.def = def; line.helio = helio; line.built = null; line.buf = new Float64Array((helio ? HELIO_SAMPLES : SAT_SAMPLES) * 3);
      this.lines[def.id] = line;
    }
  }
  _build(line) {
    const w = this.world, sc = w.scale, def = line.def, n = line.helio ? HELIO_SAMPLES : SAT_SAMPLES;
    const s = sampleOrbit(def.id, w.jd, n);
    if (!s) return;
    const parentKm = line.helio ? 0 : drawRadiusKm(BODY[def.parent]);
    for (let k = 0; k < n; k++) {
      tmp[0] = s.points[k * 3]; tmp[1] = s.points[k * 3 + 1]; tmp[2] = s.points[k * 3 + 2];
      if (line.helio) sc.helio(tmp, tmp); else sc.local(tmp, parentKm, tmp);
      line.buf[k * 3] = tmp[0]; line.buf[k * 3 + 1] = tmp[1]; line.buf[k * 3 + 2] = tmp[2];
    }
    line.setPoints(line.buf, n, { closed: s.closed, params: s.params });
    line.built = { jd: w.jd, mix: sc.mix, tier: w.tier };
  }
  /**
   * opts: { visible, show(def) -> bool, selected, hovered, opacity, views (id -> BodyView) }
   */
  update(cam, view, opts) {
    const w = this.world;
    for (const id in this.lines) {
      const line = this.lines[id], def = line.def, body = w.get(id);
      let on = opts.visible && opts.show(def);
      const selected = opts.selected === id || opts.hovered === id;
      if (!on && !(selected && opts.selectedAlways)) { line.mesh.visible = false; continue; }
      // rebuild when the model inputs changed enough to move the drawn path
      const b = line.built;
      const stale = !b || b.mix !== w.scale.mix || b.tier !== w.tier
        || Math.abs(w.jd - b.jd) > (id === 'moon' ? 0.12 : (line.helio ? 3652 : Infinity));
      if (stale) this._build(line);
      const anchor = line.helio ? w.get('sun').pos : w.get(def.parent).pos;
      let ax = anchor[0], ay = anchor[1], az = anchor[2];
      const bc = w.barycenters[id];
      if (line.helio && bc) {            // the heliocentric path of Earth / Pluto is the path of the system barycenter
        w.displayOfHelio(bc.km, tmp);
        ax += bc.pos[0] - tmp[0]; ay += bc.pos[1] - tmp[1]; az += bc.pos[2] - tmp[2];
      }
      line.setOffset(ax - cam[0], ay - cam[1], az - cam[2]);
      line.setView(view);
      // fade satellite orbits that are too small on screen to read, and far heliocentric ones seen from inside a moon system
      let alpha = opts.opacity;
      if (!line.helio) {
        const parent = opts.views[def.parent];
        const sizePx = v3.dist(body.pos, w.get(def.parent).pos) / Math.max(parent.distance, 1e-9) * view.pxPerRad;
        alpha *= smooth(7, 22, sizePx);
      }
      // seen from close to a body, the paths of unrelated bodies are only clutter: dim them
      if (opts.dimOthers < 1 && id !== opts.keep && def.parent !== opts.keep && !selected) alpha *= opts.dimOthers;
      const kindAlpha = def.kind === 'planet' ? 0.85 : (def.kind === 'moon' ? 0.7 : 0.6);
      line.uniforms.uOpacity.value = alpha * (selected ? 1 : kindAlpha);
      line.uniforms.uWidth.value = (selected ? 2.4 : (def.kind === 'planet' ? 1.6 : 1.25)) * opts.widthScale;
      line.uniforms.uBase.value = selected ? 0.5 : 0.26;
      line.uniforms.uPhase.value = orbitPhase(id, w.jd);
      line.uniforms.uNear.value = body.radius * 2.2;
      line.mesh.visible = alpha > 0.01 && line.count > 1;
    }
  }
  dispose() { for (const id in this.lines) this.lines[id].dispose(); }
}

/**
 * Trails: where a body actually was, in the active reference frame, over a recent window of time.
 * Computed analytically on a fixed time grid, so a trail is identical however the instant was reached.
 */
const TRAIL_POINTS = 420;
export class TrailLayer {
  constructor(scene, world) { this.world = world; this.scene = scene; this.lines = {}; this.buf = new Float64Array(TRAIL_POINTS * 3); }
  windowDays(id) {
    if (this.world.frame !== 'sun') return 2.2 * JULIAN_YEAR_D;
    if (id === 'sun') return 0;
    return Math.min(0.42 * orbitalPeriodDays(id, this.world.jd), 24 * JULIAN_YEAR_D);
  }
  _line(id) {
    if (!this.lines[id]) {
      const def = BODY[id];
      const line = new FatLine(this.scene, TRAIL_POINTS, { color: lighten(def.color, 0.45), width: 1.7, mode: 1, renderOrder: 1 });
      line.key = null; this.lines[id] = line;
    }
    return this.lines[id];
  }
  update(cam, view, opts) {
    const w = this.world, ids = opts.visible ? opts.ids : [];
    for (const id in this.lines) if (!ids.includes(id)) this.lines[id].mesh.visible = false;
    const jdMin = simMsToJD(TIME_RANGE.MIN_MS);
    for (const id of ids) {
      const W = this.windowDays(id);
      if (!(W > 0)) continue;
      const line = this._line(id), dt = W / (TRAIL_POINTS - 1), cell = Math.floor(w.jd / dt);
      const key = `${cell}|${w.scale.mix}|${w.frame}|${w.tier}`;
      const head = w.get(id).pos;
      if (line.key !== key) {
        let n = 0;
        this.buf[0] = head[0]; this.buf[1] = head[1]; this.buf[2] = head[2]; n = 1;
        line.params = line.params || new Float32Array(TRAIL_POINTS);
        line.params[0] = 0;
        for (let k = 1; k < TRAIL_POINTS; k++) {
          const t = (cell - k + 1) * dt;
          if (t < jdMin) break;
          w.displayAt(id, t, tmp);
          this.buf[n * 3] = tmp[0]; this.buf[n * 3 + 1] = tmp[1]; this.buf[n * 3 + 2] = tmp[2];
          line.params[n] = Math.min(1, (w.jd - t) / W); n++;
        }
        line.setPoints(this.buf, n, { params: line.params });
        line.params[0] = 0; line.key = key; line.n = n;
      } else if (line.count > 0) {      // only the head moved: patch the first vertex pair
        const hx = Math.fround(head[0]), hy = Math.fround(head[1]), hz = Math.fround(head[2]);
        for (let s = 0; s < 2; s++) {
          const o = s * 3;
          line.pos[o] = hx; line.pos[o + 1] = hy; line.pos[o + 2] = hz;
          line.lo[o] = head[0] - hx; line.lo[o + 1] = head[1] - hy; line.lo[o + 2] = head[2] - hz;
        }
        const g = line.mesh.geometry;
        for (const name of ['position', 'aLo']) { const a = g.attributes[name]; a.clearUpdateRanges(); a.addUpdateRange(0, 6); a.needsUpdate = true; }
      }
      line.setOffset(-cam[0], -cam[1], -cam[2]);
      line.setView(view);
      line.uniforms.uOpacity.value = opts.opacity * (opts.selected === id ? 1 : 0.8);
      line.uniforms.uWidth.value = (opts.selected === id ? 2.4 : 1.6) * opts.widthScale;
      line.uniforms.uNear.value = w.get(id).radius * 2.2;
      line.mesh.visible = line.count > 1;
    }
  }
  dispose() { for (const id in this.lines) this.lines[id].dispose(); this.lines = {}; }
}

/** A circle in the ecliptic plane around the Sun, radius given in km (mapped through the display scale). */
export class HelioRing {
  constructor(scene, world, km, { color = '#6f86a8', width = 1.1, dash = 0, opacity = 0.5, samples = 256 } = {}) {
    this.world = world; this.km = km; this.samples = samples; this.mix = null;
    this.line = new FatLine(scene, samples, { color, width, mode: 2, opacity });
    this.line.uniforms.uDash.value = dash;
    this.buf = new Float64Array(samples * 3);
    this.opacity = opacity;
  }
  update(cam, view, visible, fade = 1) {
    const w = this.world;
    this.line.mesh.visible = visible && fade > 0.01;
    if (!this.line.mesh.visible) return;
    if (this.mix !== w.scale.mix) {
      const r = w.scale.helioDistance(this.km);
      for (let k = 0; k < this.samples; k++) {
        const a = (k / this.samples) * Math.PI * 2;
        this.buf[k * 3] = r * Math.cos(a); this.buf[k * 3 + 1] = 0; this.buf[k * 3 + 2] = -r * Math.sin(a);
      }
      this.line.setPoints(this.buf, this.samples, { closed: true });
      this.mix = w.scale.mix; this.radius = r;
    }
    const s = w.get('sun').pos;
    this.line.setOffset(s[0] - cam[0], s[1] - cam[1], s[2] - cam[2]);
    this.line.setView(view);
    this.line.uniforms.uOpacity.value = this.opacity * fade;
  }
  dispose() { this.line.dispose(); }
}

/** A straight segment between two display points (measure tool, spin axes). */
export class Segment {
  constructor(scene, { color = '#ffffff', width = 1.6, dash = 0, opacity = 0.9 } = {}) {
    this.line = new FatLine(scene, 2, { color, width, mode: 2, opacity, renderOrder: 5 });
    this.line.uniforms.uDash.value = dash; this.buf = new Float64Array(6);
  }
  set(a, b, cam, view) {
    this.buf[0] = 0; this.buf[1] = 0; this.buf[2] = 0;
    this.buf[3] = b[0] - a[0]; this.buf[4] = b[1] - a[1]; this.buf[5] = b[2] - a[2];
    this.line.setPoints(this.buf, 2);
    this.line.setOffset(a[0] - cam[0], a[1] - cam[1], a[2] - cam[2]);
    this.line.setView(view);
    this.line.mesh.visible = true;
  }
  hide() { this.line.mesh.visible = false; }
  dispose() { this.line.dispose(); }
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export { PARENT, AU_KM };
