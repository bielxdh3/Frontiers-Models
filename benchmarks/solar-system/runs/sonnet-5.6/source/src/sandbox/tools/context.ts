// The actions every tool is built from: finding what is under the pointer, what
// dominates a place, giving velocity, turning bodies into matter, carrying them.

import { G } from '../../world/ephemeris';
import { type V3, add, sub, mul, len, dot, norm, cross, dist, perpendicular, clamp } from '../../core/math';
import { makeBody, type Body, type World } from '../../world/world';
import type { Clock } from '../../world/clock';
import type { CameraRig } from '../../view/camera';
import type { Overlay } from '../../ui/overlay';
import { lang } from '../../ui/i18n';
import type { BodyDef } from '../../world/catalog';
import { isCompact, type Sandbox } from '../sandbox';
import type { Cluster } from '../matter';
import type { Space } from '../space';
import type { Pointer } from './types';
import { say } from './words';
import { solveThrow, drawThrow, type Throw } from './aim';

export interface Host {
  select(body: Body | null, fly?: boolean): void;
  readonly selected: Body | null;
  /** Re-draws the tool panel. */
  refresh(): void;
  toast(text: string): void;
  /** Puts the sandbox back to the Solar System it started from. */
  restart(): void;
}

const NORTH: V3 = [0, 0, 1];

export const kmsText = (v: number): string => {
  const k = v / 1000;
  return `${(k < 10 ? Math.round(k * 10) / 10 : Math.round(k)).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US')} km/s`;
};

export class ToolContext {
  constructor(
    readonly sb: Sandbox,
    readonly space: Space,
    readonly clock: Clock,
    readonly rig: CameraRig,
    readonly host: Host,
  ) {}

  get world(): World {
    return this.sb.world;
  }

  get matter() {
    return this.sb.matter;
  }

  get extras() {
    return this.sb.extras;
  }

  // ------------------------------------------------------------ under the pointer
  /** The body whose disc (or a generous area around a small one) holds the point. */
  bodyAt(x: number, y: number, slack = 14, accept: (b: Body) => boolean = () => true): Body | null {
    let best: Body | null = null;
    let bestScore = Infinity;
    for (const b of this.world.bodies) {
      if (b.hidden || !accept(b)) continue;
      const d = this.space.disc(b);
      if (!d.visible) continue;
      const off = Math.hypot(x - d.x, y - d.y);
      if (off > Math.max(d.r, slack)) continue;
      // inside a disc wins over near a small one; then the closer to the eye
      const depth = len(sub(b.dpos, this.rig.pos));
      const score = (off <= d.r ? 0 : 1e18) + depth;
      if (score < bestScore) {
        bestScore = score;
        best = b;
      }
    }
    return best;
  }

  surfaceAt(x: number, y: number): { body: Body; point: V3; dir: V3 } | null {
    return this.space.surface(x, y);
  }

  /** A point of loose matter under the pointer. */
  looseAt(x: number, y: number): V3 | null {
    if (!this.matter.busy) return null;
    const r = this.space.ray(x, y);
    return this.matter.probe(r.origin, r.dir, this.space.pixelAngle * 7, this.sb.displayOf);
  }

  // ------------------------------------------------------------ neighbourhoods
  /** What a body at `pos` would orbit. */
  dominantOf(pos: V3, mass: number, exclude?: Body | null): Body | null {
    const bodies = this.world.bodies.filter((b) => !b.hidden && b !== exclude && b.mass > 1e18);
    if (!bodies.length) return null;
    const heavy = bodies.filter(isCompact);
    const central = (heavy.length ? heavy : bodies).reduce((a, b) => (b.mass > a.mass ? b : a));
    let best = central;
    let bestHill = Infinity;
    for (const b of bodies) {
      if (b === central || b.mass < Math.max(3 * mass, 1e20)) continue;
      const hill = dist(b.pos, central.pos) * Math.cbrt(b.mass / (3 * central.mass));
      if (hill < bestHill && dist(pos, b.pos) < 0.6 * hill) {
        best = b;
        bestHill = hill;
      }
    }
    return best;
  }

  /** The velocity of a circular orbit at `pos`, with everything around it. */
  orbitVelocity(pos: V3, mass: number, exclude?: Body | null): V3 {
    const dom = this.dominantOf(pos, mass, exclude);
    if (!dom) return [0, 0, 0];
    const rel = sub(pos, dom.pos);
    const r = len(rel);
    if (r < dom.radius || this.sb.gravity <= 0) return [...dom.vel];
    let t = cross(NORTH, rel);
    t = len(t) < 1e-6 * r ? perpendicular(norm(rel)) : norm(t);
    return add(dom.vel, mul(t, Math.sqrt((this.sb.gravity * G * (dom.mass + mass)) / r)));
  }

  /** At rest relative to whatever dominates there (it will fall). */
  restVelocity(pos: V3, mass: number, exclude?: Body | null): V3 {
    const dom = this.dominantOf(pos, mass, exclude);
    return dom ? [...dom.vel] : [0, 0, 0];
  }

  /** A point on the orbit plane through `origin` under the pointer. */
  planePoint(x: number, y: number, origin: V3, guess: V3 = origin): V3 {
    return this.space.onPlane(x, y, origin, NORTH, guess);
  }

  /** The height of the orbit plane new things are placed on. */
  planeOrigin(): V3 {
    const focus = this.rig.focus();
    if (focus && focus.alive) return focus.pos;
    const sun = this.world.sun;
    return sun ? sun.pos : [0, 0, 0];
  }

  /** The direction in the orbit plane that looks like a screen direction. */
  worldDirection(from: V3, sx: number, sy: number): V3 {
    const at = this.space.screen(from);
    const l = Math.hypot(sx, sy) || 1;
    const q = this.planePoint(at.x + (sx / l) * 48, at.y + (sy / l) * 48, from);
    const d = sub(q, from);
    if (len(d) > 0) return norm(d);
    const axes = this.space.axes();
    return norm(add(mul(axes.right, sx / l), mul(axes.up, -sy / l)));
  }

  // ------------------------------------------------------------ matter
  /** Makes sure a body is particles, ready to be acted on. */
  live(body: Body): Cluster | null {
    if (isCompact(body)) return null;
    let c = this.matter.clusterOf(body);
    if (!c) {
      c = this.matter.engage([body], this.world, this.sb.gravity) ?? undefined;
      if (!c) {
        this.host.toast(say('full'));
        return null;
      }
    }
    c.quiet = 0;
    return c;
  }

  insert(def: BodyDef, pos: V3, vel: V3, opts: Parameters<Sandbox['insert']>[3] = {}): Body {
    const b = this.sb.insert(def, pos, vel, opts);
    b.dpos = this.space.toDisplay(pos);
    return b;
  }

  /** A place next to a body, towards where the pointer is on it. */
  beside(other: Body, radius: number, x: number, y: number): V3 {
    const d = this.space.disc(other);
    let u = Math.hypot(x - d.x, y - d.y) > d.r * 0.15 ? this.worldDirection(other.pos, x - d.x, y - d.y) : this.space.axes().right;
    u = [u[0], u[1], 0];
    u = len(u) > 0.05 ? norm(u) : [1, 0, 0];
    return add(other.pos, mul(u, Math.max(1.9 * (radius + other.radius), other.radius + radius + 2e5)));
  }

  /** `pos`, moved out of any body it would be inside. */
  clearOf(pos: V3, radius: number): V3 {
    let p = pos;
    for (const other of this.world.bodies) {
      if (other.hidden) continue;
      const sum = radius + other.radius;
      const rel = sub(p, other.pos);
      if (len(rel) >= 1.5 * sum) continue;
      let u: V3 = [rel[0], rel[1], 0];
      if (len(u) < 0.1 * sum) u = [this.space.axes().right[0], this.space.axes().right[1], 0];
      p = add(other.pos, mul(norm(u), 1.9 * sum));
    }
    return p;
  }

  /** A stand-in the camera can rest on while the real body is carried away. */
  anchorFor(from: Body): Body {
    const a = makeBody(from.def, `anchor-${from.uid}`);
    a.radius = from.radius;
    a.pos = [...from.pos];
    a.dpos = [...from.dpos];
    a.factor = from.factor;
    a.drawn = from.drawn;
    a.orientation = from.orientation;
    a.frame = from.frame;
    return a;
  }
}

interface Sample {
  x: number;
  y: number;
  t: number;
}

/**
 * Carrying a body by the pointer: time holds still, the body follows in its
 * orbit plane (Shift lifts it), and the way it is let go sets its velocity.
 */
export class Carrier {
  body: Body | null = null;
  private ready = false;
  private offset: [number, number] = [0, 0];
  private origin: V3 = [0, 0, 0];
  private samples: Sample[] = [];
  private wasPaused = false;
  private followed = false;
  private released: Pointer | null = null;
  /** Where the current gesture would send it, shown while it is held. */
  private shot: Throw | null = null;
  private solvedAt = 0;

  constructor(private ctx: ToolContext) {}

  get active(): boolean {
    return this.body !== null;
  }

  async start(body: Body, p: Pointer, resume = this.ctx.clock.paused): Promise<void> {
    const ctx = this.ctx;
    this.body = body;
    this.ready = false;
    this.released = null;
    this.shot = null;
    this.samples = [{ x: p.x, y: p.y, t: p.time }];
    this.wasPaused = resume;
    ctx.clock.paused = true;
    const s = ctx.space.screenOfDisplay(body.dpos);
    this.offset = [s.x - p.x, s.y - p.y];
    this.followed = ctx.rig.focus() === body;
    if (this.followed) ctx.rig.retarget(ctx.anchorFor(body));
    ctx.space.ignore.add(body);
    ctx.matter.keep.add(body);
    if (ctx.matter.clusterOf(body) && !(await ctx.matter.detach(ctx.world, body))) {
      this.finish();
      return;
    }
    if (this.body !== body) return;
    this.origin = [...body.pos];
    this.ready = true;
    if (this.released) this.release(this.released);
    else this.move(p);
  }

  move(p: Pointer): void {
    this.samples.push({ x: p.x, y: p.y, t: p.time });
    while (this.samples.length > 2 && p.time - this.samples[0].t > 140) this.samples.shift();
    const body = this.body;
    if (!body || !this.ready || !body.alive) return;
    const space = this.ctx.space;
    const x = p.x + this.offset[0], y = p.y + this.offset[1];
    if (p.shift) {
      // lift it out of the plane, keeping its place over it
      const f = space.axes().forward;
      const q = space.onPlane(x, y, body.pos, norm([f[0], f[1], 0]), body.pos);
      body.pos = [body.pos[0], body.pos[1], q[2]];
      this.origin = [this.origin[0], this.origin[1], q[2]];
    } else {
      const q = this.ctx.planePoint(x, y, this.origin, body.pos);
      const edgeOn = Math.abs(space.axes().forward[2]) < 0.2;
      body.pos = edgeOn ? q : [q[0], q[1], this.origin[2]];
    }
    body.vel = [0, 0, 0];
  }

  /** The speed the current gesture would give, and its screen direction. */
  gesture(now: number): { speed: number; dx: number; dy: number } {
    const recent = this.samples.filter((s) => now - s.t < 120);
    if (recent.length < 2 || now - this.samples[this.samples.length - 1].t > 90) return { speed: 0, dx: 0, dy: 0 };
    const a = recent[0], b = recent[recent.length - 1];
    const span = Math.max(b.t - a.t, 16);
    const px = (Math.hypot(b.x - a.x, b.y - a.y) / span) * 1000;
    if (px < 90) return { speed: 0, dx: 0, dy: 0 };
    return { speed: 60000 * Math.pow(Math.min(px, 3000) / 3000, 1.4), dx: b.x - a.x, dy: b.y - a.y };
  }

  release(p: Pointer): void {
    const body = this.body;
    if (!body) return;
    if (!this.ready) {
      this.released = p;
      return;
    }
    if (body.alive) {
      const ctx = this.ctx;
      const { speed, dx, dy } = this.gesture(p.time);
      if (speed > 0) {
        body.vel = solveThrow(ctx, body, dx, dy, speed).vel;
        ctx.sb.markThrown(body);
      } else {
        body.vel = ctx.orbitVelocity(body.pos, body.mass, body);
        this.beside(body);
      }
    }
    this.finish();
  }

  /** Dropped onto another body in a wide view: set it just beside, and go there. */
  private beside(body: Body): void {
    const ctx = this.ctx;
    const a = ctx.space.disc(body);
    for (const other of ctx.world.bodies) {
      if (other === body || other.hidden) continue;
      const b = ctx.space.disc(other);
      const sum = body.radius + other.radius;
      const overlapping = dist(body.pos, other.pos) < 1.15 * sum || (b.r > 2 && Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.55);
      if (!overlapping) continue;
      let u = sub(body.pos, other.pos);
      u = [u[0], u[1], 0];
      u = len(u) > sum * 0.1 ? norm(u) : norm([ctx.space.axes().right[0], ctx.space.axes().right[1], 0]);
      body.pos = add(other.pos, mul(u, clamp(1.9 * sum, sum + 2e5, 40 * sum)));
      body.vel = ctx.orbitVelocity(body.pos, body.mass, body);
      if (b.r < 70) ctx.rig.flyTo(other, { dir: this.sideView(other, u), dist: Math.max(other.radius, body.radius) * 8 });
      return;
    }
  }

  private sideView(other: Body, u: V3): V3 {
    const sun = this.ctx.world.sun;
    const s = sun && sun !== other ? norm(sub(sun.pos, other.pos)) : ([0.5, -0.6, 0.6] as V3);
    let n = norm(cross(u, NORTH));
    if (dot(n, s) < 0) n = mul(n, -1);
    return norm(add(add(mul(n, 0.8), mul(s, 0.6)), [0, 0, 0.45]));
  }

  private finish(): void {
    const body = this.body;
    const ctx = this.ctx;
    this.body = null;
    this.ready = false;
    ctx.clock.paused = this.wasPaused;
    if (!body) return;
    ctx.space.ignore.delete(body);
    ctx.matter.keep.delete(body);
    if (this.followed && body.alive) ctx.rig.retarget(body);
  }

  cancel(): void {
    if (this.body) this.finish();
  }

  /** While held and moving: the path it would take if let go now. */
  frame(): void {
    const body = this.body;
    const now = performance.now();
    if (!body || !this.ready || now - this.solvedAt < 70) return;
    this.solvedAt = now;
    const { speed, dx, dy } = this.gesture(now);
    this.shot = speed > 0 ? solveThrow(this.ctx, body, dx, dy, speed) : null;
  }

  draw(o: Overlay, p: Pointer): void {
    const body = this.body;
    if (!body || !this.ready) return;
    const d = this.ctx.space.disc(body);
    o.circle(d.x, d.y, d.r + 6, 'mark');
    if (this.shot) drawThrow(this.ctx, o, this.shot, p.x, p.y);
    else o.tag(p.x + 18, p.y + 16, say(p.shift ? 'lift' : 'held'));
  }
}
