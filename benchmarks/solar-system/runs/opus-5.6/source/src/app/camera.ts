// The camera hangs on an anchor body, in drawn space. It orbits, flies between bodies, or drifts freely.
import { AU } from '../sim/catalog.ts';
import { DEG, type Q4, type V3, add, clamp, cross, damp, dist, dot, len, lerp, lerp3, mad, mul, norm, perp, qAxis, qConj, qFromBasis, qMul, qRot, qSlerp, sat, smooth, sub } from '../math.ts';
import { looksOf } from './looks.ts';
import { Places } from './places.ts';
import type { ScaleMap } from './scale.ts';
import type { Body, World } from './world.ts';

export type CamMode = 'orbit' | 'free' | 'flight' | 'script';
interface Flight {
  from: { anchor: Body | null; off: V3; q: Q4 };
  to: Body | null; off: V3; look: V3; up: V3;
  t: number; T: number; d0: number; d1: number;
  prev?: Flight; blend: number;
  ease: (t: number) => number; turn: [number, number];
  overview: boolean; shift: [number, number];
}

export const OVERVIEW_PITCH = 25 * DEG;

export class CameraRig {
  fov = 38 * DEG;
  mode: CamMode = 'orbit';
  anchor: Body | null = null;
  /** camera position relative to the drawn position of the anchor, Mm */
  offset: V3 = [0, -11 * AU, 6 * AU];
  up: V3 = [0, 0, 1];
  q: Q4 = [0, 0, 0, 1];
  flight: Flight | null = null;
  isOverview = false;
  /** where the subject sits in the frame, in half-screens right and up of the centre */
  shift: [number, number] = [0, 0];
  /** a further shift that keeps the subject clear of open panels, eased towards its goal */
  aside = 0; asideGoal = 0;
  /** offset that keeps a second body in the frame, in half-screens */
  lead: [number, number] = [0, 0];
  /** distance the view eases to while nobody touches it; null once the person has taken the camera */
  auto: number | null = null;
  /** when the person last moved the camera, in seconds */
  taken = -1e9; clock = 0;
  private spin: [number, number] = [0, 0]; private zoomGoal = 0; private zoomNow = 0;
  private vel: V3 = [0, 0, 0]; private lookVel: [number, number] = [0, 0];
  keys = new Set<string>();
  /** extra pull-in for near misses with bodies, and other systems that want to nudge the view */
  shake = 0;

  constructor(private world: () => World, private scale: ScaleMap) {}

  // ---------------------------------------------------------------- framing
  private drawnR(b: Body) { return this.scale.drawn.get(b)?.R ?? b.radius; }
  private drawnX(b: Body | null): V3 { return b ? (this.scale.drawn.get(b)?.x ?? this.scale.base(b.pos, this.world().origin)) : [0, 0, 0]; }
  minDistance(b: Body) { return this.drawnR(b) * (1 + looksOf(b).minAlt); }
  poleUp(b: Body | null): V3 {
    if (!b) return [0, 0, 1];
    const w = len(b.omega); if (w === 0) return [0, 0, 1];
    let n = mul(b.omega, 1 / w); if (n[2] < 0) n = mul(n, -1);
    return norm(lerp3([0, 0, 1], n, looksOf(b).upright));
  }

  /** Where to stand on arrival: the Sun well to one side, most of the disc lit, the terminator in view. */
  arrival(b: Body): { off: V3; up: V3; shift: [number, number] } {
    const L = looksOf(b), up = this.poleUp(b), w = this.world();
    let sun: V3 | null = null, best = 0;
    for (const s of w.bodies) if (s.kind === 'star' && s !== b && s.alive) { const d = dist(s.pos, b.pos), f = s.lum / (d * d); if (f > best) { best = f; sun = norm(sub(s.pos, b.pos)); } }
    const here = norm(sub(this.position(), this.drawnX(b)));
    let dir: V3;
    if (sun) {
      const side = norm(cross(up, sun)), front = norm(cross(side, up)), phase = L.phase * DEG;
      // of the two mirror positions take the one closer to where the camera comes from
      const mk = (s: number): V3 => { const flat = norm(add(mul(front, Math.cos(phase)), mul(side, s * Math.sin(phase)))); return norm(add(mul(flat, Math.cos(L.elev * DEG)), mul(up, Math.sin(L.elev * DEG) * L.pole(b, sun!)))); };
      const a = mk(1), c = mk(-1); dir = dot(a, here) > dot(c, here) ? a : c;
      // a famous face is worth walking around for, as long as it is in daylight
      const F = L.face && qRot(b.q, L.face), h = F ? dot(F, sun) : -1;
      if (F && h > -0.05 && h < 0.97) { const t = norm(mad(F, sun, -h)), ph = clamp(Math.acos(h) + 0.12, phase * 0.62, phase * 1.12); dir = norm(add(mul(sun, Math.cos(ph)), mul(t, Math.sin(ph)))); }
    } else { const flat = norm(mad(here, up, -dot(here, up))); dir = norm(add(mul(isFinite(flat[0]) ? flat : perp(up), Math.cos(0.25)), mul(up, Math.sin(0.25)))); }
    if (sun && b.id === 'io') { // walk around a little until a plume stands on the limb
      let best = 0, bd = dir; const side = norm(cross(up, sun)), front = norm(cross(side, up));
      for (let s = -1; s <= 1; s += 2) for (let ph = 50; ph <= 104; ph += 3) for (let el = -16; el <= 22; el += 4) { const f = norm(add(mul(front, Math.cos(ph * DEG)), mul(side, s * Math.sin(ph * DEG)))), d = norm(add(mul(f, Math.cos(el * DEG)), mul(up, Math.sin(el * DEG)))), v = Places.bestIo(b, sun, d, up) * (1 - 0.004 * Math.abs(ph - 72)); if (v > best) { best = v; bd = d; } }
      dir = bd;
    }
    const R = b.radius; // arrivals are at true proportion
    let shift: [number, number] = L.shift ? [...L.shift] as [number, number] : [0, 0];
    if (b.kind === 'comet' && sun && dot(cross(mul(dir, -1), up), sun) < 0) shift = [-shift[0], shift[1]]; // room on the side of the tails
    // the globe stands clear of the controls along the bottom edge: a little higher in the frame and, on small screens, a little farther away
    const H = innerHeight, low = (this.bottomClear + 0.5) * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16), half = (d: number) => (Math.tan(Math.asin(1 / d)) / Math.tan(this.fov / 2)) * (H / 2); let d = L.dist; while (2 * half(d) > H * 0.965 - low && d < 40) d *= 1.02;
    const over = (H / 2) * (1 - shift[1]) + half(d) - (H - low); if (over > 0) shift[1] += over / (H / 2);
    return { off: mul(dir, R * d), up, shift };
  }
  overviewAnchor(): Body | null {
    const w = this.world(), c = w.bodies.filter((b) => b.alive && !b.leaving && b.kind !== 'comet');
    return c.filter((b) => b.kind === 'star').sort((a, b) => b.mass - a.mass)[0] ?? c.sort((a, b) => b.mass - a.mass)[0] ?? null;
  }
  /** set by the owner: which scale the picture is easing towards */
  proportional = false;
  /** height of the interface along the bottom edge, in rem, so that a framed view stays clear of it */
  bottomClear = 8.2;
  /** Distance from which everything that matters is in view, seen from an azimuth in the overview's pitch. */
  overviewDistance(az = 0): number {
    const w = this.world(), a = this.overviewAnchor(), t = Math.tan(this.fov / 2), asp = innerWidth / innerHeight, rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, low = 1 - (2 * this.bottomClear * rem) / innerHeight; let far = 0, need = 0;
    const view: V3 = [Math.cos(az) * Math.cos(OVERVIEW_PITCH), Math.sin(az) * Math.cos(OVERVIEW_PITCH), Math.sin(OVERVIEW_PITCH)], right: V3 = [-Math.sin(az), Math.cos(az), 0], up = cross(view, right);
    for (const b of w.bodies) {
      if (!b.alive || b.leaving || b.kind === 'comet' || b === a || b.mass < 1e-4 && w.bodies.length > 6) continue;
      const d = sub(b.pos, a?.pos ?? w.origin), r = len(d); if (r > 60 * AU || r < 1e-9) continue; const k = this.proportional ? 1 : ScaleMapCompress(r) / r, p = mul(d, k); far = Math.max(far, r * k);
      // the distance at which this body sits inside the frame: a margin at the sides, more room below for the controls
      const x = Math.abs(dot(p, right)), y = dot(p, up), z = dot(p, view); need = Math.max(need, z + x / (t * asp * 0.90), z + (y > 0 ? y / (t * 0.84) : -y / (t * low)));
    }
    const own = a ? a.radius * 14 : 60;
    return Math.max(own, need * 1.02, far * 1.45);
  }

  get right(): V3 { return qRot(this.q, [1, 0, 0]); }
  get upv(): V3 { return qRot(this.q, [0, 1, 0]); }
  get fwd(): V3 { return qRot(this.q, [0, 0, -1]); }
  position(): V3 { return add(this.drawnX(this.anchor), this.offset); }
  /** Turns the view so that whatever was in the centre appears at the wanted place in the frame. */
  private framed(q: Q4, sx: number, sy: number): Q4 {
    if (Math.abs(sx) + Math.abs(sy) < 1e-5) return q; const t = Math.tan(this.fov / 2);
    return qMul(qMul(q, qAxis([0, 1, 0], Math.atan(sx * t * (innerWidth / innerHeight)))), qAxis([1, 0, 0], -Math.atan(sy * t)));
  }
  static lookAt(dir: V3, up: V3): Q4 { const f = norm(dir); let r = cross(f, up); if (len(r) < 1e-6) r = perp(f); r = norm(r); return qFromBasis(r, cross(r, f), mul(f, -1)); }

  // ---------------------------------------------------------------- commands
  /** Eases the distance to the anchor without taking the camera away from the person for longer than that. */
  flyTo(b: Body, o: { off?: V3; up?: V3; time?: number; shift?: [number, number] } = {}) {
    const a = this.arrival(b), off = o.off ?? a.off;
    this.start({ to: b, off, up: o.up ?? a.up, look: [0, 0, 0], shift: o.shift ?? (o.off ? [0, 0] : a.shift), d1: Math.max(len(off) - b.radius * 0.6, b.radius * 0.2), overview: false, T: o.time });
  }
  flyOverview(time?: number, azimuth?: number) {
    const a = this.overviewAnchor();
    const here = sub(this.position(), this.drawnX(a)); let az = azimuth ?? Math.atan2(here[1], here[0]); if (!isFinite(az)) az = -Math.PI / 2; const D = this.overviewDistance(az);
    const off: V3 = [Math.cos(az) * Math.cos(OVERVIEW_PITCH) * D, Math.sin(az) * Math.cos(OVERVIEW_PITCH) * D, Math.sin(OVERVIEW_PITCH) * D];
    this.start({ to: a, off, up: [0, 0, 1], look: [0, 0, 0], shift: [0, 0], d1: D * 0.5, overview: true, T: time });
  }
  private start(o: { to: Body | null; off: V3; up: V3; look: V3; d1: number; overview: boolean; shift: [number, number]; T?: number }) {
    const near = this.anchor, d0 = near ? Math.max(len(this.offset) - this.drawnR(near) * 0.6, this.drawnR(near) * 0.25) : AU * 0.1;
    const D = dist(this.position(), add(this.drawnX(o.to), o.off)), L = Math.log((D / 2 + d0) / d0) + Math.log((D / 2 + o.d1) / o.d1);
    const prev = this.flight ?? undefined; if (prev) prev.prev = undefined;
    this.flight = { from: { anchor: this.anchor, off: [...this.offset] as V3, q: [...this.q] as Q4 }, to: o.to, off: o.off, look: o.look, up: o.up, t: 0, T: o.T ?? clamp(1.5 + 0.36 * L, 1.8, 5.6), d0, d1: o.d1, prev, blend: prev ? 0 : 1, ease: (t) => t * t * t * (t * (t * 6 - 15) + 10), turn: [0.0, 0.72], overview: o.overview, shift: o.shift };
    this.mode = 'flight'; this.auto = null; this.isOverview = o.overview; this.spin = [0, 0]; this.vel = [0, 0, 0]; this.zoomGoal = 0;
  }
  setEase(f: (t: number) => number, turn: [number, number]) { if (this.flight) { this.flight.ease = f; this.flight.turn = turn; } }

  /** Ends a flight where it is: keeps orbiting if the target is close, otherwise drifts freely. */
  interrupt() {
    if (this.mode !== 'flight' || !this.flight) return;
    const f = this.flight; this.flight = null; this.isOverview = this.isOverview && f.t / f.T > 0.8; this.shift = [0, 0];
    const near = this.nearest(); if (near) this.rebase(near);
    if (this.anchor && len(this.offset) < this.drawnR(this.anchor) * 40 && dot(this.fwd, norm(mul(this.offset, -1))) > 0.9 || this.isOverview) { this.mode = 'orbit'; this.up = this.isOverview ? [0, 0, 1] : this.poleUp(this.anchor); }
    else this.mode = 'free';
  }
  private take() { this.auto = null; this.taken = this.clock; }
  orbitBy(dx: number, dy: number) {
    this.take();
    if (this.mode === 'flight') this.interrupt();
    if (this.mode === 'free') { this.lookVel[0] += dx * 0.0016; this.lookVel[1] += dy * 0.0016; return; }
    this.spin[0] -= dx * 0.0052; this.spin[1] += dy * 0.0052;
  }
  zoomBy(d: number) {
    this.take();
    if (this.mode === 'flight') this.interrupt();
    if (this.mode === 'free') { const n = this.nearestGap(); this.vel = mad(this.vel, this.fwd, -d * 0.004 * n); return; }
    this.zoomGoal += clamp(d, -400, 400) * 0.00125; this.isOverview = false;
  }
  enterFree() { this.take(); if (this.mode === 'free') return; if (this.mode === 'flight') { this.flight = null; const n = this.nearest(); if (n) this.rebase(n); } this.mode = 'free'; this.isOverview = false; this.vel = [0, 0, 0]; this.lookVel = [0, 0]; }

  nearest(): Body | null {
    const p = this.position(); let best: Body | null = null, bd = Infinity;
    for (const b of this.world().bodies) { if (!b.alive || b.leaving) continue; const d = dist(p, this.drawnX(b)) * (b === this.anchor ? 0.85 : 1); if (d < bd) { bd = d; best = b; } }
    return best;
  }
  /** Distance to the nearest surface; the plane of a ring counts as one, so that crossing it takes a few seconds. */
  private nearestGap(): number {
    const p = this.position(); let g = Infinity;
    for (const b of this.world().bodies) {
      if (!b.alive) continue; const R = this.drawnR(b), v = sub(p, this.drawnX(b)); g = Math.min(g, len(v) - R);
      if (b.ring && b.ring.strength > 0.05 && this.scale.w < 0.05) { const h = dot(v, b.ring.normal), r = len(mad(v, b.ring.normal, -h)); if (r > b.ring.inner * 0.98 && r < b.ring.outer * 1.02) g = Math.min(g, Math.abs(h) * 0.9 + 0.075); }
    }
    return isFinite(g) ? Math.max(g, 1e-3) : AU;
  }
  /** Hangs the camera on another body without moving it. */
  rebase(b: Body | null) { if (b === this.anchor) return; const p = this.position(); this.anchor = b; this.offset = sub(p, this.drawnX(b)); }

  // ---------------------------------------------------------------- per frame
  private along(f: Flight, dt: number): { p: V3; q: Q4 } {
    f.t = Math.min(f.T, f.t + dt);
    const A = add(this.drawnX(f.from.anchor), f.from.off), B = add(this.drawnX(f.to), f.off), D = Math.max(dist(A, B), 1e-9);
    const L0 = Math.log((D / 2 + f.d0) / f.d0), L1 = Math.log((D / 2 + f.d1) / f.d1), e = f.ease(f.t / f.T), x = e * (L0 + L1);
    const u = x < L0 ? f.d0 * (Math.exp(x) - 1) : D - f.d1 * (Math.exp(L0 + L1 - x) - 1), k = sat(u / D);
    // a gentle bow keeps the path from being a straight line through whatever lies between
    const dir = norm(sub(B, A)), side = norm(sub([0, 0, 1], mul(dir, dir[2]))), bow = Math.sin(Math.PI * k) * D * 0.06;
    let p = lerp3(A, B, k); if (isFinite(side[0])) p = mad(p, side, bow);
    const goal = this.framed(CameraRig.lookAt(sub(add(this.drawnX(f.to), f.look), p), f.up), f.shift[0] + this.aside + this.lead[0], f.shift[1] + this.lead[1]), tn = smooth(f.turn[0], f.turn[1], f.t / f.T);
    return { p, q: qSlerp(f.from.q, goal, tn) };
  }

  update(dt: number) {
    this.clock += dt; this.aside = damp(this.aside, this.asideGoal, 0.22, dt);
    const bodies = this.world().bodies;
    if (this.anchor && !bodies.includes(this.anchor)) { // the body we were with is gone
      const p = this.position(); this.anchor = null; this.offset = p; if (!(this.isOverview && this.mode === 'orbit')) { const n = this.nearest(); if (n) this.rebase(n); if (this.mode === 'orbit') this.mode = 'free'; } // the wide view goes on circling the place where its star was
    }
    if (this.mode === 'flight' && this.flight) {
      const f = this.flight;
      if (f.to && !bodies.includes(f.to)) { this.interrupt(); return; }
      let r = this.along(f, dt);
      if (f.prev && f.blend < 1) { f.blend = Math.min(1, f.blend + dt / 0.9); const o = this.along(f.prev, dt), k = f.blend * f.blend * (3 - 2 * f.blend); r = { p: lerp3(o.p, r.p, k), q: qSlerp(o.q, r.q, k) }; }
      let p = r.p; for (const b of bodies) if (b.alive && b !== f.to) p = this.keepOut(p, b, 1.55);
      if (f.to) p = this.keepOut(p, f.to, 1.02);
      this.anchor = f.to; this.offset = sub(p, this.drawnX(f.to)); this.q = r.q;
      if (f.t >= f.T) { this.flight = null; this.mode = 'orbit'; this.up = f.up; this.shift = f.shift; this.offset = f.off; this.zoomNow = this.zoomGoal = 0; }
      return;
    }
    if (this.mode === 'script') return; // position and view are set from outside
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some((k) => this.keys.has(k))) this.enterFree();
    if (this.mode === 'orbit') {
      // drag with inertia about the local up axis, then zoom in proportion to the height above the ground
      const inert = Math.pow(0.0035, dt); const yaw = this.spin[0] * (1 - inert), pit = this.spin[1] * (1 - inert); this.spin = [this.spin[0] * inert, this.spin[1] * inert];
      let o = qRot(qAxis(this.up, yaw), this.offset); const l = len(o), el = Math.asin(clamp(dot(o, this.up) / l, -1, 1)), ne = clamp(el + pit, -88 * DEG, 88 * DEG), ax = norm(cross(this.up, o));
      if (isFinite(ax[0])) o = qRot(qAxis(ax, -(ne - el)), o);
      const z = this.zoomGoal * (1 - Math.pow(0.0012, dt)); this.zoomGoal -= z;
      if (this.anchor) { const R = this.drawnR(this.anchor), lo = this.minDistance(this.anchor), g = Math.max(l - R * 0.985, 1e-9) * Math.exp(z * 1.15), nl = clamp(R * 0.985 + g, lo, (this.proportional ? 260 : 24) * AU); o = mul(o, nl / l); } else o = mul(o, Math.exp(z));
      if (this.auto !== null) { const k = len(o); if (k > 0) o = mul(o, damp(k, this.auto, 0.55, dt) / k); }
      this.offset = o; this.q = this.framed(CameraRig.lookAt(mul(o, -1), this.up), this.shift[0] + this.aside + this.lead[0], this.shift[1] + this.lead[1]);
      return;
    }
    // free flight: a calm ship whose pace follows the distance to the nearest surface
    const gap = this.nearestGap(), want: V3 = [0, 0, 0], K = this.keys, push = (v: V3, s: number) => { want[0] += v[0] * s; want[1] += v[1] * s; want[2] += v[2] * s; };
    if (K.has('KeyW') || K.has('ArrowUp')) push(this.fwd, 1); if (K.has('KeyS') || K.has('ArrowDown')) push(this.fwd, -1); if (K.has('KeyD') || K.has('ArrowRight')) push(this.right, 1); if (K.has('KeyA') || K.has('ArrowLeft')) push(this.right, -1); if (K.has('KeyE')) push(this.upv, 1); if (K.has('KeyQ')) push(this.upv, -1);
    const wl = len(want), top = 0.75 * gap * (K.has('ShiftLeft') || K.has('ShiftRight') ? 3 : 1), goal = wl > 0 ? mul(want, top / wl) : ([0, 0, 0] as V3), k = 1 - Math.pow(2, -dt / (wl > 0 ? 0.28 : 0.42));
    this.vel = lerp3(this.vel, goal, k); this.offset = mad(this.offset, this.vel, dt);
    const li = Math.pow(0.002, dt), ly = this.lookVel[0] * (1 - li), lp = this.lookVel[1] * (1 - li); this.lookVel = [this.lookVel[0] * li, this.lookVel[1] * li];
    this.q = qMul(qAxis([0, 0, 1], ly), this.q); this.q = qMul(this.q, qAxis([1, 0, 0], lp));
    // slowly level the horizon
    const r = this.right, tilt = Math.asin(clamp(r[2], -1, 1)); if (Math.abs(this.fwd[2]) < 0.97) this.q = qMul(this.q, qAxis([0, 0, 1], -tilt * (1 - Math.exp(-dt * 0.6)) * (this.upv[2] >= 0 ? 1 : -1)));
    let p = this.position(); for (const b of bodies) if (b.alive) { const x = this.drawnX(b), v = sub(p, x), l = len(v), lo = this.minDistance(b); if (l < lo) p = add(x, mul(v, lo / Math.max(l, 1e-9))); } this.offset = sub(p, this.drawnX(this.anchor));
    const n = this.nearest(); if (n) this.rebase(n);
  }
  /** Slides a point around a body instead of through it. */
  private keepOut(p: V3, b: Body, k: number): V3 {
    const d = this.scale.drawn.get(b); if (!d) return p;
    const v = sub(p, d.x), l = len(v), R = d.R * k; if (l >= R * 1.6 || l === 0) return p;
    const t = l / R, nl = t >= 1.6 ? l : R * (1 + 0.6 * Math.pow(Math.max(0, t) / 1.6, 2.6667)); return add(d.x, mul(v, Math.max(nl, l) / l));
  }
}
// kept separate to avoid a cycle between the camera and the scale module at load time
function ScaleMapCompress(r: number): number { const x = r / AU; return AU * (Math.sqrt(x + 0.02) - Math.sqrt(0.02)); }
