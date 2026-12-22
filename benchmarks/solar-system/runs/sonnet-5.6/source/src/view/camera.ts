// The camera: orbiting a body or the whole system, flying between places, and free
// flight. Positions are display-space metres in double precision.

import { type V3, add, sub, mul, addScaled, len, norm, dot, cross, clamp, smoothstep, smootherstep, slerpDir, rotateAround, qRotate } from '../core/math';
import { G, spinAxis } from '../world/ephemeris';
import type { Body, World } from '../world/world';
import type { ScaleSystem } from './scale';
import { VENTS } from '../world/catalog';

export const FOV_Y = (40 * Math.PI) / 180;
export const OVERVIEW_EXPLORE = 1.24e11;
const OVERVIEW_TRUE = 7.5e12;
const UP: V3 = [0, 0, 1];
/** Ring radii of Saturn in planet radii, matching the ring map. */
export const RING_INNER = 66900e3 / 58232e3;
export const RING_OUTER = 141000e3 / 58232e3;

export type CameraMode = 'orbit' | 'flight' | 'free' | 'script';

/** Lowest height above a body, in radii, at which its surface still looks sharp. */
export function minAltitude(b: Body): number {
  if (b.def.kind === 'star') return 0.1;
  if (b.def.kind === 'comet') return 2;
  const a = b.def.appearance;
  let alt = a.style === 'earth' ? 0.2 : a.style === 'gas' ? 0.28 : a.style === 'cloud' ? 0.25 : 0.3;
  if (a.atmosphere) alt = Math.max(alt, (a.atmosphere.height / b.def.radius) * 1.15);
  return alt;
}

export const dirFrom = (az: number, el: number): V3 => [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)];
export const anglesOf = (d: V3): [number, number] => [Math.atan2(d[1], d[0]), Math.asin(clamp(d[2] / (len(d) || 1), -1, 1))];

interface Flight {
  view?: V3;
  from: Body | null;
  to: Body | null;
  startRel: V3;
  startFwd: V3;
  altitude: number;
  endDist: number;
  bulge: number;
  /** Anchor progress from departure to arrival, sampled along the flight. */
  table: Float64Array;
  t: number;
  duration: number;
  /** A requested viewpoint, instead of the usual arrival. */
  custom?: { dir: V3; dist: number };
}

const TABLE = 64;

export class CameraRig {
  pos: V3 = [0, -1e11, 5e10];
  forward: V3 = [0, 1, 0];
  mode: CameraMode = 'orbit';
  /** Body being orbited; null means the system as a whole. */
  target: Body | null = null;
  az = -1.95;
  el = 0.5;
  dist = OVERVIEW_EXPLORE;
  private goal = OVERVIEW_EXPLORE;
  private zoom = 1;
  private zoomGoal = 1;
  private spinAz = 0;
  private spinEl = 0;
  private dragging = false;
  private lookBlend = 0;
  private lookFrom: V3 = [0, 1, 0];
  private flight: Flight | null = null;
  private vel: V3 = [0, 0, 0];
  private anchor: Body | null = null;
  private anchorPrev: V3 = [0, 0, 0];
  private anchorWeight = 0;
  /** Offset of the point looked at from the orbited body, to keep a second one in view. */
  private aim: V3 = [0, 0, 0];
  private aimGoal: V3 = [0, 0, 0];
  readonly keys = new Set<string>();
  /** A fixed point the overview looks at instead of the centre of mass, when set. */
  pin: V3 | null = null;
  /** When the viewer last moved the camera (ms), so it is not taken back from them. */
  movedAt = -1e9;
  /** Screen-up: world north, eased onto the ring normal when flying near rings. */
  up: V3 = [0, 0, 1];

  constructor(private world: World, private scale: ScaleSystem) {}

  /** The whole view as it is, to come back to after looking around elsewhere. */
  save(): () => void {
    const { mode, target, az, el, dist, goal, zoom, zoomGoal, aim, aimGoal, pos, forward, up, pin, movedAt, anchor, anchorPrev, anchorWeight } = this;
    return () => {
      Object.assign(this, { mode, target, az, el, dist, goal, zoom, zoomGoal, aim, aimGoal, pos, forward, up, pin, movedAt, anchor, anchorPrev, anchorWeight });
      this.flight = null;
      this.lookBlend = 0;
      this.spinAz = this.spinEl = 0;
      this.vel = [0, 0, 0];
    };
  }

  /** Moves the camera to another scene, keeping its view; bodies are matched by id. */
  setWorld(world: World): void {
    this.world = world;
    const match = (b: Body | null): Body | null => (b ? world.get(b.id) ?? null : null);
    if (this.flight) {
      this.flight.from = match(this.flight.from);
      this.flight.to = match(this.flight.to);
    }
    this.target = match(this.target);
    this.anchor = match(this.anchor);
  }

  /** Moves further from the orbited body if it is closer than `dist`. */
  pullBack(body: Body, dist: number): void {
    if (this.mode === 'orbit' && this.target === body && !this.dragging) this.goal = Math.max(this.goal, dist);
  }

  /** Shifts the point looked at away from the orbited body, smoothly. */
  lead(offset: V3): void {
    this.aimGoal = offset;
  }

  /** Takes up the requested offset at once (after a jump). */
  settleLead(): void {
    this.aim = this.aimGoal;
  }

  private centred(): void {
    this.aim = [0, 0, 0];
    this.aimGoal = [0, 0, 0];
  }

  /** The offset in use: it gives way as the viewer closes in. */
  private offset(): V3 {
    const t = this.target;
    const l = len(this.aim);
    if (!t || l < 1) return [0, 0, 0];
    const room = Math.max(0, 0.55 * (this.dist - 2 * this.minDistance(t)));
    return l > room ? mul(this.aim, room / l) : this.aim;
  }

  /** Orbits another body from where the camera stands. */
  retarget(body: Body | null): void {
    if (this.mode === 'script') return;
    this.flight = null;
    this.adopt(body);
  }

  get dragged(): boolean {
    return this.dragging;
  }

  /** Keeps a framed body at a comfortable distance while something approaches it. */
  follow(body: Body, dist: number): void {
    if (this.mode === 'orbit' && this.target === body && !this.dragging) this.goal = Math.max(dist, this.minDistance(body));
    else if (this.mode === 'flight' && this.flight!.to === body && this.flight!.custom) this.flight!.custom.dist = dist;
  }

  /** Centre of the overview: the star (or the stars' common centre), else the centre of mass. */
  hub(): V3 {
    if (this.pin) return this.pin;
    const stars = this.world.bodies.filter((b) => b.def.kind === 'star' && !b.hidden);
    if (stars.length === 1) return stars[0].dpos;
    let m = 0;
    let c: V3 = [0, 0, 0];
    for (const b of stars.length ? stars : this.world.bodies) {
      if (b.hidden) continue;
      c = addScaled(c, b.dpos, b.mass);
      m += b.mass;
    }
    return m > 0 ? mul(c, 1 / m) : [0, 0, 0];
  }

  overviewBase(): number {
    return Math.exp(Math.log(OVERVIEW_EXPLORE) * (1 - this.scale.proportional) + Math.log(OVERVIEW_TRUE) * this.scale.proportional);
  }

  private center(b: Body | null): V3 {
    return b ? b.dpos : this.hub();
  }

  minDistance(b: Body): number {
    return b.radius * (1 + minAltitude(b));
  }

  get flightTarget(): Body | null | undefined {
    return this.flight ? this.flight.to : undefined;
  }

  /** The body the viewer is at, which the scale system draws in true proportion. */
  focus(): Body | null {
    if (this.mode === 'flight') return this.flight!.to;
    if (this.mode === 'orbit') return this.target;
    return this.anchor;
  }

  /** Vertical angle of one pixel is needed for drag sensitivity near surfaces. */
  private dragGain(): number {
    if (this.mode === 'free') return 0.0032;
    if (!this.target) return 0.0052;
    return 0.0052 * clamp(1 - this.target.drawn / this.dist, 0.1, 1);
  }

  // ------------------------------------------------------------------ input
  dragStart(): void {
    this.movedAt = performance.now();
    this.aimGoal = this.aim;
    if (this.mode === 'flight') this.endFlight();
    this.dragging = true;
    this.spinAz = this.spinEl = 0;
  }

  drag(dx: number, dy: number, dt: number): void {
    if (this.mode === 'script') return;
    const k = this.dragGain();
    if (this.mode === 'free') {
      // yaw and pitch about the current screen-up
      const e3 = this.up;
      const e1 = norm(cross([0, 1, 0], e3));
      const e2 = cross(e3, e1);
      const [yaw, pitch] = anglesOf([dot(this.forward, e1), dot(this.forward, e2), dot(this.forward, e3)]);
      const d = dirFrom(yaw + dx * k, clamp(pitch + dy * k, -1.52, 1.52));
      this.forward = add(add(mul(e1, d[0]), mul(e2, d[1])), mul(e3, d[2]));
      return;
    }
    this.az -= dx * k;
    this.el = clamp(this.el + dy * k, -1.5, 1.5);
    const h = Math.max(dt, 1 / 120);
    this.spinAz = (-dx * k) / h;
    this.spinEl = (dy * k) / h;
  }

  dragEnd(): void {
    this.dragging = false;
  }

  stopSpin(): void {
    this.spinAz = this.spinEl = 0;
  }

  wheel(delta: number): void {
    if (this.mode === 'script') return;
    this.movedAt = performance.now();
    this.aimGoal = this.aim;
    if (this.mode === 'flight') this.endFlight();
    const f = Math.exp(clamp(delta, -400, 400) * 0.0013);
    if (this.mode === 'free') {
      const h = this.altitude();
      this.vel = addScaled(this.vel, this.forward, -Math.sign(delta) * clamp(h * 0.7, 40, 3e11));
      return;
    }
    if (this.target) {
      const r = Math.max(this.target.radius, Math.min(this.target.drawn, this.goal * 0.9));
      const floor = this.target.radius * minAltitude(this.target);
      this.goal = clamp(r + Math.max(floor, (this.goal - r) * f), this.minDistance(this.target), 3e13);
    } else {
      this.zoomGoal = clamp(this.zoomGoal * f, 0.02, 3.5);
    }
  }

  // ------------------------------------------------------------------ travel
  /** Where to arrive at a body: three-quarter light, large, with room around it. */
  arrival(body: Body | null, previous?: V3): { dir: V3; dist: number } {
    if (!body) {
      const [az] = anglesOf(sub(this.pos, this.hub()));
      return { dir: dirFrom(az, 0.5), dist: this.overviewBase() };
    }
    const here = norm(sub(this.pos, body.dpos));
    if (body.def.kind === 'star') {
      const [az] = anglesOf(here);
      return { dir: dirFrom(az, 0.18), dist: body.radius * 4.6 };
    }
    const sun = this.world.sun;
    const s = sun ? norm(sub(sun.pos, body.pos)) : here;
    if (body.def.appearance.plume) return this.plumeArrival(body, s, previous ?? here, previous ? 0.6 : 0.06);
    if (body.def.appearance.rings) {
      // rings open towards the viewer, on their sunlit side
      let pole = spinAxis(body.frame);
      if (dot(pole, s) < 0) pole = mul(pole, -1);
      const flat = norm(addScaled(s, pole, -dot(s, pole)));
      const a = norm(addScaled(mul(rotateAround(flat, pole, 0.95), Math.cos(0.36)), pole, Math.sin(0.36)));
      const b = norm(addScaled(mul(rotateAround(flat, pole, -0.95), Math.cos(0.36)), pole, Math.sin(0.36)));
      return { dir: dot(a, here) > dot(b, here) ? a : b, dist: body.radius * 6.4 };
    }
    // about sixty degrees from the Sun line, a little above the orbit plane
    const flat = norm([s[0], s[1], 0]);
    const a = norm(add(rotateAround(flat, UP, 1.08), [0, 0, 0.24]));
    const b = norm(add(rotateAround(flat, UP, -1.08), [0, 0, 0.24]));
    const dir = dot(a, here) > dot(b, here) ? a : b;
    const radii = body.def.kind === 'comet' ? 16 : 5.2;
    return { dir, dist: body.radius * radii };
  }

  /** Jets on the limb against black sky, back lit enough to glow. */
  private plumeArrival(body: Body, sunDir: V3, here: V3, loyalty: number): { dir: V3; dist: number } {
    const vent = VENTS.find((v) => v.body === body.def.id)!;
    const la = (vent.lat * Math.PI) / 180;
    const lo = (vent.lon * Math.PI) / 180;
    const ice = body.def.id === 'enceladus';
    // Enceladus' fissures surround the pole itself
    const local: V3 = ice ? [0, 0, -1] : [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
    const up = qRotate(body.orientation, local);
    const parent = body.def.parent ? this.world.get(body.def.parent) : undefined;
    const toParent = parent ? norm(sub(parent.pos, body.pos)) : null;
    const phase = Math.cos(ice ? 2.45 : 1.8);
    let best: V3 = here;
    let score = -Infinity;
    const N = 900;
    for (let i = 0; i < N; i++) {
      const z = 1 - (2 * (i + 0.5)) / N;
      const a = i * 2.399963;
      const r = Math.sqrt(1 - z * z);
      const n: V3 = [r * Math.cos(a), r * Math.sin(a), z];
      let q = -5 * (dot(n, up) + 0.05) ** 2 - 2.6 * (dot(n, sunDir) - phase) ** 2 - 2 * Math.max(0, Math.abs(z) - 0.55) + loyalty * dot(n, here);
      if (toParent && dot(n, toParent) < -0.72) q -= 1.5;
      if (q > score) {
        score = q;
        best = n;
      }
    }
    return { dir: best, dist: body.radius * (ice ? 6.4 : 4.6) };
  }

  flyTo(body: Body | null, custom?: { dir: V3; dist: number }): void {
    const fromBody = this.mode === 'orbit' ? this.target : this.nearestBody();
    const startRel = sub(this.pos, this.center(fromBody));
    const a = Math.max(len(startRel), 1);
    const view = custom ?? this.arrival(body);
    const L = len(sub(this.center(body), this.center(fromBody)));
    const d1 = view.dist;
    const bulge = Math.max(0, Math.log((0.55 * L) / Math.sqrt(a * d1)));
    const table = new Float64Array(TABLE + 1);
    const height = (s: number) => Math.exp(Math.log(a) * (1 - s) + Math.log(d1) * s + bulge * Math.sin(Math.PI * s));
    for (let i = 1; i <= TABLE; i++) table[i] = table[i - 1] + height((i - 0.5) / TABLE);
    for (let i = 1; i <= TABLE; i++) table[i] /= table[TABLE];
    const span = Math.abs(Math.log(d1 / a)) + 2 * bulge;
    this.flight = {
      from: fromBody,
      to: body,
      startRel,
      startFwd: this.forward,
      altitude: a,
      endDist: d1,
      bulge,
      table,
      t: 0,
      duration: custom ? clamp(1.1 + 0.14 * span, 1.2, 2.6) : clamp(1.7 + 0.2 * span, 1.8, 4.6),
      custom,
    };
    this.mode = 'flight';
    this.centred();
    this.spinAz = this.spinEl = 0;
    this.lookBlend = 0;
    this.vel = [0, 0, 0];
  }

  /** Ends a flight where it is; the camera stays put and control passes to the viewer. */
  endFlight(): void {
    const f = this.flight;
    if (!f) return;
    this.flight = null;
    const c = this.center(f.to);
    const rel = sub(this.pos, c);
    const d = len(rel);
    if (d < f.endDist * 3.5) {
      this.adopt(f.to);
    } else {
      this.mode = 'free';
      this.anchor = null;
    }
  }

  /** Orbit a body from wherever the camera is now, easing the view onto it. */
  private adopt(body: Body | null): void {
    this.centred();
    const rel = sub(this.pos, this.center(body));
    this.mode = 'orbit';
    this.target = body;
    [this.az, this.el] = anglesOf(rel);
    this.dist = this.goal = len(rel);
    this.zoom = this.zoomGoal = body ? 1 : this.dist / this.overviewBase();
    this.lookFrom = this.forward;
    this.lookBlend = 1;
  }

  /** Jump without animation (used when the scene is replaced). */
  place(body: Body | null, az: number, el: number, dist: number): void {
    this.centred();
    this.flight = null;
    this.mode = 'orbit';
    this.target = body;
    this.az = az;
    this.el = el;
    this.dist = this.goal = dist;
    this.zoom = this.zoomGoal = body ? 1 : dist / this.overviewBase();
    this.lookBlend = 0;
    this.spinAz = this.spinEl = 0;
    this.vel = [0, 0, 0];
  }

  private nearestBody(): Body | null {
    let best: Body | null = null;
    let score = Infinity;
    for (const b of this.world.bodies) {
      if (b.hidden) continue;
      const h = (len(sub(b.dpos, this.pos)) - b.drawn) / b.drawn;
      if (h < score) {
        score = h;
        best = b;
      }
    }
    return score < 60 ? best : null;
  }

  /** Height above the closest surface or ring plane; sets the flying speed. */
  private altitude(): number {
    let h = Infinity;
    for (const b of this.world.bodies) {
      if (b.hidden) continue;
      const rel = sub(this.pos, b.dpos);
      const d = len(rel);
      h = Math.min(h, d - b.drawn);
      if (b.def.appearance.rings) {
        const pole = spinAxis(b.frame);
        const z = dot(rel, pole);
        const r = len(addScaled(rel, pole, -z)) / b.drawn;
        const out = Math.max(RING_INNER - r, r - RING_OUTER, 0) * b.drawn;
        h = Math.min(h, Math.hypot(z, out) + 60);
      }
    }
    return Number.isFinite(h) ? Math.max(h, 1) : 1e10;
  }

  /** Near a ring the camera keeps pace with the orbiting ice. */
  private shareRingMotion(simDt: number): void {
    for (const b of this.world.bodies) {
      if (!b.def.appearance.rings || b.hidden) continue;
      const rel = sub(this.pos, b.dpos);
      const pole = spinAxis(b.frame);
      const z = dot(rel, pole);
      const r = len(addScaled(rel, pole, -z));
      const rr = r / b.drawn;
      if (rr < RING_INNER * 0.97 || rr > RING_OUTER * 1.03) continue;
      const w = 1 - smoothstep(0.002, 0.02, Math.abs(z) / b.drawn);
      if (w <= 0) continue;
      const omega = Math.sqrt((G * b.mass) / (r * r * r));
      const turned = rotateAround(rel, pole, omega * simDt * w);
      this.pos = add(b.dpos, turned);
      this.forward = rotateAround(this.forward, pole, omega * simDt * w);
      if (this.mode === 'orbit' && this.target === b) [this.az, this.el] = anglesOf(turned);
    }
  }

  // ------------------------------------------------------------------ per frame
  /** Advances the camera using last frame's body positions; see `reanchor`. */
  update(dt: number, simDt: number): void {
    if (this.mode === 'script') return;
    const moving = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some((k) => this.keys.has(k));
    if (moving) this.movedAt = performance.now();
    if (moving && this.mode !== 'free') {
      if (this.mode === 'flight') this.flight = null;
      this.mode = 'free';
      this.lookBlend = 0;
      this.anchor = this.nearestBody();
      if (this.anchor) this.anchorPrev = this.anchor.dpos;
      this.vel = [0, 0, 0];
    }

    if (this.mode === 'flight') this.fly(dt);
    else if (this.mode === 'orbit') this.orbit(dt);
    else this.drift(dt);
    if (this.mode !== 'flight' && simDt !== 0) this.shareRingMotion(simDt);
    this.alignUp(dt);
  }

  private alignUp(dt: number): void {
    let target: V3 = UP;
    if (this.mode === 'free') {
      for (const b of this.world.bodies) {
        if (!b.def.appearance.rings || b.hidden) continue;
        const rel = sub(this.pos, b.dpos);
        let pole = spinAxis(b.frame);
        if (pole[2] < 0) pole = mul(pole, -1);
        const z = dot(rel, pole);
        const r = len(addScaled(rel, pole, -z)) / b.drawn;
        const w = (1 - smoothstep(0.03, 0.3, Math.abs(z) / b.drawn)) * smoothstep(1.0, 1.15, r) * (1 - smoothstep(2.4, 2.9, r));
        if (w > 0) target = norm(add(mul(UP, 1 - w), mul(pole, w)));
      }
    }
    const k = 1 - Math.exp(-dt * 1.3);
    this.up = norm(add(this.up, mul(sub(target, this.up), k)));
  }

  private orbit(dt: number): void {
    if (!this.dragging) {
      this.az += this.spinAz * dt;
      this.el = clamp(this.el + this.spinEl * dt, -1.5, 1.5);
      const k = Math.exp(-dt * 5.5);
      this.spinAz *= k;
      this.spinEl *= k;
    } else {
      this.spinAz *= Math.exp(-dt * 14);
      this.spinEl *= Math.exp(-dt * 14);
    }
    const k = 1 - Math.exp(-dt * 9);
    if (this.target) {
      if (!this.target.alive) {
        this.adopt(null);
        return;
      }
      this.goal = Math.max(this.goal, this.minDistance(this.target));
      this.dist = Math.exp(Math.log(this.dist) + (Math.log(this.goal) - Math.log(this.dist)) * k);
    } else {
      this.zoom = Math.exp(Math.log(this.zoom) + (Math.log(this.zoomGoal) - Math.log(this.zoom)) * k);
      this.dist = this.overviewBase() * this.zoom;
    }
    if (this.lookBlend > 0) this.lookBlend = Math.max(0, this.lookBlend - dt * 1.4);
    this.aim = addScaled(this.aim, sub(this.aimGoal, this.aim), 1 - Math.exp(-dt * 2.5));
    this.placeOrbit();
  }

  private placeOrbit(): void {
    const n = dirFrom(this.az, this.el);
    this.pos = addScaled(add(this.center(this.target), this.offset()), n, this.dist);
    const toTarget: V3 = [-n[0], -n[1], -n[2]];
    this.forward = this.lookBlend > 0 ? slerpDir(toTarget, this.lookFrom, smootherstep(0, 1, this.lookBlend)) : toTarget;
  }

  private fly(dt: number): void {
    const f = this.flight!;
    f.t = Math.min(1, f.t + dt / f.duration);
    this.stepFlight(f);
    if (f.t >= 1) {
      const view = f.custom ?? this.arrival(f.to, f.view);
      this.flight = null;
      this.mode = 'orbit';
      this.target = f.to;
      [this.az, this.el] = anglesOf(view.dir);
      this.dist = this.goal = f.custom ? f.custom.dist : f.endDist;
      this.zoom = this.zoomGoal = 1;
      this.lookBlend = 0;
      this.placeOrbit();
    }
  }

  private stepFlight(f: Flight): void {
    const s = smootherstep(0, 1, f.t);
    const x = s * TABLE;
    const i = Math.min(TABLE - 1, Math.floor(x));
    const g = f.table[i] + (f.table[i + 1] - f.table[i]) * (x - i);
    // the choice follows the previous frame's, so it cannot jump between two good views
    const view = f.custom ?? this.arrival(f.to, f.view);
    if (f.to?.def.appearance.plume) f.view = view.dir;
    const from = this.center(f.from);
    const to = this.center(f.to);
    const anchor = add(from, mul(sub(to, from), g));
    const height = Math.exp(Math.log(f.altitude) * (1 - s) + Math.log(f.custom ? f.custom.dist : f.endDist) * s + f.bulge * Math.sin(Math.PI * s));
    const dir = slerpDir(norm(f.startRel), view.dir, s);
    let p = addScaled(anchor, dir, height);
    // never through anything: bodies push the path aside
    for (const b of this.world.bodies) {
      if (b.hidden) continue;
      const v = sub(p, b.dpos);
      const d = len(v);
      let r = b.drawn * 1.3;
      // never push at the very ends, where the camera already is outside
      r = Math.min(r, len(sub(addScaled(from, norm(f.startRel), f.altitude), b.dpos)) * 0.97 + s * r);
      if (d < r * 2.5 && r > 0) {
        const soft = (d ** 6 + r ** 6) ** (1 / 6);
        p = add(b.dpos, mul(d > 1 ? mul(v, 1 / d) : UP, soft));
      }
    }
    this.pos = p;
    const look = norm(sub(to, p));
    this.forward = slerpDir(f.startFwd, look, smootherstep(0, 0.5, f.t));
  }

  private drift(dt: number): void {
    const has = (a: string, b?: string) => (this.keys.has(a) || (b !== undefined && this.keys.has(b)) ? 1 : 0);
    const fwd = this.forward;
    let right = cross(fwd, this.up);
    right = len(right) < 1e-6 ? [1, 0, 0] : norm(right);
    let input: V3 = [0, 0, 0];
    input = addScaled(input, fwd, has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown'));
    input = addScaled(input, right, has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft'));
    input = addScaled(input, this.up, has('KeyE') - has('KeyQ'));
    const h = this.altitude();
    const boost = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 4 : 1;
    const speed = clamp(h * 0.9, 45, 2e11) * boost;
    const desired = len(input) > 0 ? mul(norm(input), speed) : ([0, 0, 0] as V3);
    const k = 1 - Math.exp(-dt * 2.4);
    this.vel = add(this.vel, mul(sub(desired, this.vel), k));
    const cap = Math.max(speed * 1.6, h * 2);
    const sp = len(this.vel);
    if (sp > cap) this.vel = mul(this.vel, cap / sp);
    this.pos = addScaled(this.pos, this.vel, dt);
  }

  /** Call after the scale system has moved the bodies for this frame. */
  reanchor(): void {
    if (this.mode === 'script') return;
    if (this.mode === 'orbit') {
      this.placeOrbit();
    } else if (this.mode === 'flight') {
      this.stepFlight(this.flight!);
    } else {
      if (this.anchor && this.anchor.alive) {
        this.pos = addScaled(this.pos, sub(this.anchor.dpos, this.anchorPrev), this.anchorWeight);
      }
      // choose what to travel with next
      const next = this.nearestBody();
      this.anchor = next;
      if (next) {
        this.anchorPrev = next.dpos;
        const h = (len(sub(next.dpos, this.pos)) - next.drawn) / next.drawn;
        this.anchorWeight = 1 - smoothstep(6, 40, h);
      }
      this.collide();
    }
  }

  /** The camera cannot enter a body. */
  private collide(): void {
    for (const b of this.world.bodies) {
      if (b.hidden) continue;
      const v = sub(this.pos, b.dpos);
      const d = len(v);
      const min = b.drawn * (1 + minAltitude(b));
      if (d < min) {
        const n: V3 = d > 1 ? mul(v, 1 / d) : [0, 0, 1];
        this.pos = addScaled(b.dpos, n, min);
        const vn = dot(this.vel, n);
        if (vn < 0) this.vel = addScaled(this.vel, n, -vn);
      }
    }
  }
}
