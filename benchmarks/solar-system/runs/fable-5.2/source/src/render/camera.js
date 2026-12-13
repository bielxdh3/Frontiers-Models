// Camera rig. All math is float64 in display units; the renderer only ever sees the camera at the
// origin (see engine.js). The rig orbits a pivot: a followed body (plus an optional pan offset) or a
// free point in space. Follow is inertial: the camera translates with the body but does not co-rotate.
import { v3, clamp } from '../core/units.js';

const EL_MAX = 1.553;       // ~89 degrees: keeps "up" well defined
const TAU_SMOOTH = 0.085;   // seconds: input smoothing time constant
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);

export class CameraRig {
  constructor(world) {
    this.world = world;
    this.focusId = 'sun';
    this.free = false;
    this.freePivot = [0, 0, 0];
    this.pan = [0, 0, 0];
    this.az = 0.62; this.el = 0.46; this.dist = 640;
    this.tAz = this.az; this.tEl = this.el; this.tDist = this.dist;
    this.fov = 45; this.aspect = 1.6;
    this.pos = [0, 0, 640]; this.pivot = [0, 0, 0];
    this.right = [1, 0, 0]; this.up = [0, 1, 0]; this.fwd = [0, 0, -1];
    this.trans = null;
    this.reducedMotion = false;
    this.sunLock = false; this._sunAz = null;
    this.history = []; this.histIndex = -1;
    this.autoOrbit = 0;                 // radians per second (cinematic drift), 0 = off
    this.onFocusChange = null;
    this.moved = true;
  }

  // ---- limits and framing -----------------------------------------------------------------
  bodyRadius(id) { const b = this.world.get(id); return b ? b.radius * Math.max(b.shape[0], b.shape[1], b.shape[2]) : 0.001; }
  minDistance() { return this.free ? 1e-3 : this.bodyRadius(this.focusId) * 1.12 + 1e-6; }
  maxDistance() { return 3e10; }
  /** Narrowest half field of view in radians (portrait screens are limited horizontally). */
  halfFovMin() {
    const v = (this.fov * Math.PI) / 360;
    return Math.min(v, Math.atan(Math.tan(v) * this.aspect));
  }
  /** Distance at which a sphere of radius r (display units) fills `fill` of the narrow screen dimension. */
  distanceToFit(r, fill = 0.42) { return r / Math.sin(Math.min(1.5, this.halfFovMin() * fill * 2 * 0.5 + 1e-6)) ; }
  defaultDistance(id) {
    const b = this.world.get(id); if (!b) return this.dist;
    const rings = b.def.visual && b.def.visual.rings && !b.def.visual.rings.faint ? b.def.visual.rings.outer : 1;
    return this.distanceToFit(this.bodyRadius(id) * rings, rings > 1 ? 0.62 : 0.44);
  }
  /** Distance that frames a body together with its displayed moons. */
  systemDistance(id) {
    const b = this.world.get(id); if (!b) return this.dist;
    let reach = this.bodyRadius(id);
    for (const c of this.world.list) if (c.parent === id) reach = Math.max(reach, v3.dist(c.pos, b.pos) + c.radius);
    return this.distanceToFit(reach, 0.8);
  }
  /** Distance from which a circle of heliocentric radius km in the ecliptic fits the view at elevation el. */
  fitHelio(km, el = this.tEl) {
    const R = this.world.scale.helioDistance(km) * 1.1, v = (this.fov * Math.PI) / 360;
    const h = Math.atan(Math.tan(v) * this.aspect);
    return Math.max(R / Math.tan(h), (R * Math.abs(Math.sin(el))) / Math.tan(v) + R * Math.cos(el));
  }

  // ---- user input ---------------------------------------------------------------------------
  rotate(dAz, dEl) { this.tAz += dAz; this.tEl = clamp(this.tEl + dEl, -EL_MAX, EL_MAX); this.autoOrbit = 0; this.moved = true; }
  zoom(factor) {
    this.tDist = clamp(this.tDist * factor, this.minDistance(), this.maxDistance());
    if (this.trans) this.trans.d1 = this.tDist;
    this.moved = true;
  }
  /** Pan in view-plane units of "fractions of the current distance". */
  panBy(dx, dy) {
    const s = this.dist;
    const o = this.free ? this.freePivot : this.pan;
    for (let k = 0; k < 3; k++) o[k] += (-dx * this.right[k] + dy * this.up[k]) * s;
    this.moved = true;
  }
  recenter() { this.pan = [0, 0, 0]; this.moved = true; }
  isPanned() { return !this.free && v3.len(this.pan) > this.dist * 1e-4; }
  /** Detach from the followed body: the pivot becomes a fixed point in the current reference frame. */
  detach() {
    if (this.free) return;
    v3.copy(this.pivot, this.freePivot); this.free = true; this.pan = [0, 0, 0]; this.trans = null;
    if (this.onFocusChange) this.onFocusChange(null);
  }

  // ---- focus and transitions ---------------------------------------------------------------
  anchorOf(id, pan) {
    const b = this.world.get(id);
    return b ? v3.add(b.pos, pan || [0, 0, 0]) : [0, 0, 0];
  }
  /**
   * Fly to a body. opts: { dist, az, el, instant, record (default true), system }
   */
  focus(id, opts = {}) {
    const b = this.world.get(id); if (!b) return false;
    const from = v3.copy(this.pivot);
    const d1 = clamp(opts.dist ?? (opts.system ? this.systemDistance(id) : this.defaultDistance(id)), this.bodyRadius(id) * 1.12, this.maxDistance());
    const travel = v3.dist(from, b.pos);
    const same = !this.free && this.focusId === id && !this.isPanned();
    const instant = opts.instant || this.reducedMotion;
    const T = instant ? 0 : clamp(1.05 + 0.3 * Math.log10(1 + travel / Math.max(1e-9, Math.min(this.dist, d1))), 1.05, 2.9);
    this.trans = {
      t: 0, T, fromId: this.free ? null : this.focusId, fromPoint: from, fromPan: this.free ? [0, 0, 0] : v3.copy(this.pan),
      d0: this.dist, d1, az0: this.az, el0: this.el, az1: opts.az, el1: opts.el,
      bump: same ? 0 : Math.max(0, Math.log(Math.max(1e-9, travel * 0.55)) - Math.max(Math.log(this.dist), Math.log(d1))),
    };
    const changed = this.free || this.focusId !== id;
    this.focusId = id; this.free = false; this.pan = [0, 0, 0];
    this.tDist = d1; if (opts.az !== undefined) this.tAz = nearestAngle(opts.az, this.az); if (opts.el !== undefined) this.tEl = clamp(opts.el, -EL_MAX, EL_MAX);
    this._sunAz = null; this.moved = true;
    if (T === 0) this._finishTransition();
    if (opts.record !== false) this.record();
    if (changed && this.onFocusChange) this.onFocusChange(id);
    return true;
  }
  _finishTransition() {
    const tr = this.trans; if (!tr) return;
    this.dist = this.tDist;
    if (tr.az1 !== undefined) this.az = this.tAz;
    if (tr.el1 !== undefined) this.el = this.tEl;
    this.trans = null;
  }
  get transitioning() { return !!this.trans; }

  // ---- per-frame update ----------------------------------------------------------------------
  update(dt) {
    const w = this.world;
    // keep the lighting phase steady while following a body around the Sun
    if (this.sunLock && !this.free && this.focusId !== 'sun') {
      const b = w.get(this.focusId);
      const a = Math.atan2(b.sunDir[0], b.sunDir[2]);
      if (this._sunAz !== null) { let d = a - this._sunAz; d = Math.atan2(Math.sin(d), Math.cos(d)); this.az += d; this.tAz += d; }
      this._sunAz = a;
    } else this._sunAz = null;
    if (this.autoOrbit && !this.reducedMotion) { this.tAz += this.autoOrbit * dt; }

    const k = this.reducedMotion ? 1 : 1 - Math.exp(-dt / TAU_SMOOTH);
    const before = this.az + this.el + this.dist;
    this.az += (this.tAz - this.az) * k;
    this.el += (this.tEl - this.el) * k;
    let anchor;
    if (this.trans) {
      const tr = this.trans;
      tr.t += dt;
      const s = tr.T > 0 ? ease(Math.min(1, tr.t / tr.T)) : 1;
      const a0 = tr.fromId ? this.anchorOf(tr.fromId, tr.fromPan) : tr.fromPoint;
      const a1 = this.anchorOf(this.focusId, this.pan);
      anchor = v3.lerp(a0, a1, s);
      this.dist = Math.exp(Math.log(tr.d0) + (Math.log(tr.d1) - Math.log(tr.d0)) * s + tr.bump * Math.sin(Math.PI * s));
      if (tr.T === 0 || tr.t >= tr.T) { this.dist = tr.d1; this.tDist = tr.d1; this.trans = null; }
      this.moved = true;
    } else {
      this.tDist = clamp(this.tDist, this.minDistance(), this.maxDistance());
      this.dist = Math.exp(Math.log(this.dist) + (Math.log(this.tDist) - Math.log(this.dist)) * k);
      anchor = this.free ? v3.copy(this.freePivot) : this.anchorOf(this.focusId, this.pan);
    }
    if (Math.abs(this.az + this.el + this.dist - before) > 1e-9) this.moved = true;
    v3.copy(anchor, this.pivot);
    const ce = Math.cos(this.el), se = Math.sin(this.el), sa = Math.sin(this.az), ca = Math.cos(this.az);
    const o = [ce * sa, se, ce * ca];
    v3.addScaled(anchor, o, this.dist, this.pos);
    v3.scale(o, -1, this.fwd);
    v3.norm(v3.cross(this.fwd, [0, 1, 0], this.right), this.right);
    v3.cross(this.right, this.fwd, this.up);
  }

  // ---- presets, history, serialisation ---------------------------------------------------------
  preset(name) {
    const au = 149597870.7;
    switch (name) {
      case 'overview': return this.focus('sun', { dist: this.fitHelio(30.6 * au, 0.52), el: 0.52, az: 0.62 });
      case 'inner': return this.focus('sun', { dist: this.fitHelio(1.72 * au, 0.46), el: 0.46, az: 0.62 });
      case 'outer': return this.focus('sun', { dist: this.fitHelio(52 * au, 0.6), el: 0.6 });
      case 'top': return this.focus(this.free ? 'sun' : this.focusId, { dist: this.dist, el: EL_MAX });
      case 'side': return this.focus(this.free ? 'sun' : this.focusId, { dist: this.dist, el: 0.012 });
      case 'earthMoon': return this.focus('earth', { system: true, el: 0.3 });
      default: return false;
    }
  }
  getState() {
    return {
      focus: this.free ? null : this.focusId, pivot: this.free ? v3.copy(this.freePivot) : null, pan: v3.copy(this.pan),
      az: this.tAz, el: this.tEl, dist: this.tDist, fov: this.fov,
    };
  }
  /** Restore a saved view. Returns false (and changes nothing) if the state is not usable. */
  setState(s, { instant = false, record = false } = {}) {
    if (!s || ![s.az, s.el, s.dist].every(Number.isFinite) || s.dist <= 0) return false;
    if (s.fov && Number.isFinite(s.fov)) this.fov = clamp(s.fov, 12, 80);
    if (s.focus && this.world.get(s.focus)) {
      this.focus(s.focus, { dist: s.dist, az: s.az, el: s.el, instant, record });
      if (Array.isArray(s.pan) && s.pan.length === 3 && s.pan.every(Number.isFinite)) this.pan = s.pan.slice();
    } else if (Array.isArray(s.pivot) && s.pivot.length === 3 && s.pivot.every(Number.isFinite)) {
      this.free = true; this.freePivot = s.pivot.slice(); this.trans = null;
      this.tAz = s.az; this.tEl = clamp(s.el, -EL_MAX, EL_MAX); this.tDist = clamp(s.dist, 1e-3, this.maxDistance());
      if (instant || this.reducedMotion) { this.az = this.tAz; this.el = this.tEl; this.dist = this.tDist; }
      if (this.onFocusChange) this.onFocusChange(null);
    } else return false;
    this.moved = true;
    return true;
  }
  record() {
    const s = this.getState();
    this.history = this.history.slice(0, this.histIndex + 1);
    this.history.push(s);
    if (this.history.length > 40) this.history.shift();
    this.histIndex = this.history.length - 1;
  }
  canBack() { return this.histIndex > 0; }
  canForward() { return this.histIndex < this.history.length - 1; }
  back() { if (!this.canBack()) return false; this.histIndex--; return this.setState(this.history[this.histIndex]); }
  forward() { if (!this.canForward()) return false; this.histIndex++; return this.setState(this.history[this.histIndex]); }
  /** Snap smoothed values to their targets (used after programmatic changes under reduced motion). */
  settle() { this.az = this.tAz; this.el = this.tEl; this.dist = this.tDist; if (this.trans) { this.trans.t = this.trans.T; } this.moved = true; }
}

function nearestAngle(target, ref) {
  let d = target - ref; d = Math.atan2(Math.sin(d), Math.cos(d));
  return ref + d;
}
