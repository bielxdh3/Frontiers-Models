// The toolbox: what every tool shares, and the four ways of moving things. A tool only decides where, how strongly and
// for how long; the matter itself does the rest.
import type { Line } from '../render/renderer.ts';
import { G } from '../sim/materials.ts';
import type { Domain, Op, Tracked } from '../sim/matter.ts';
import { DEG, type V3, add, clamp, cross, dist, dot, len, lerp, mad, mul, norm, perp, smooth, sub } from '../math.ts';
import { Aim, type Flight, type Hit } from './aim.ts';
import type { App } from './app.ts';
import type { LeftHandler, Pointer } from './input.ts';
import { looksOf } from './looks.ts';
import type { Sandbox } from './sandbox.ts';
import type { Body } from './world.ts';

export type Pair = readonly [string, string];
export type Setting =
  | { kind: 'slider'; label: Pair; min: number; max: number; step?: number; get(): number; set(v: number): void; show(v: number): string; live?: boolean }
  | { kind: 'seg'; label: Pair; options: { label: Pair; value: string | number | boolean }[]; get(): string | number | boolean; set(v: never): void }
  | { kind: 'catalogue'; get(): string; set(id: string): void }
  | { kind: 'button'; label: Pair; quiet?: boolean; run(): void; on(): boolean };
export interface Readout { x: number; y: number; text: string; sub?: string }

export const BRASS: [number, number, number] = [0.62, 0.42, 0.13], IVORY: [number, number, number] = [0.42, 0.40, 0.34], HOT: [number, number, number] = [0.85, 0.26, 0.07], COOL: [number, number, number] = [0.20, 0.42, 0.60];
export const vEsc = (b: { mass: number; radius: number }) => Math.sqrt((2 * G * b.mass) / b.radius), tauOf = (b: { mass: number; radius: number }) => Math.sqrt(b.radius ** 3 / (G * Math.max(b.mass, 1e-15)));
export const binding = (b: { mass: number; radius: number }) => (0.63 * G * b.mass * b.mass) / b.radius;

export abstract class Tool implements LeftHandler {
  abstract readonly id: string;
  settings: Setting[] = [];
  /** kinds of body this tool has nothing to offer to */
  not: ('star' | 'blackhole')[] = [];
  protected held = false; protected p: Pointer | null = null;
  constructor(readonly box: Toolbox) {}
  get app(): App { return this.box.app; } get sb(): Sandbox { return this.box.sb; } get aim(): Aim { return this.box.aim; }
  enter() {} exit() { this.cancel(); }
  down(p: Pointer): boolean { this.held = true; this.p = p; return true; }
  move(p: Pointer) { this.p = p; } up(_p: Pointer) { this.held = false; } hover(p: Pointer) { this.p = p; } cancel() { this.held = false; }
  double(_p: Pointer) {}
  frame(_dt: number) {}
  can(b: Body) { return !this.not.includes(b.kind as 'star'); }

  /** The matter of a body, simulated from this moment on; and the place of the body in it. */
  protected matter(b: Body): { D: Domain; t: Tracked } | null { const D = this.sb.matter.wake([b], looksOf), t = D?.bodies.find((x) => x.body === b); return D && t ? { D, t } : null; }
  /** A true position in the frame of a domain. */
  protected local(D: Domain, p: V3): V3 { return sub(p, D.org); }
  protected op(D: Domain, o: Op) { this.sb.matter.act(D, o); }
  /** Apparent radius of a body, in pixels. */
  protected size(b: Body) { return this.app.project(b).r; }
}

/**
 * Tools that act on the spot under the cursor. If the body is still far away the camera goes there first, and the tool
 * starts when it arrives: for as long as the button is held, or for a moment if it was only a click.
 */
export abstract class SpotTool extends Tool {
  protected spot: Hit | null = null; protected time = 0; private coming: { b: Body; tap: boolean } | null = null; protected tapping = 0; protected readonly tapFor: number = 1.1; protected pace = 2.2;
  override down(p: Pointer): boolean { super.down(p); const h = this.aim.hit(p.x, p.y, 20); if (!h) { this.held = false; return false; } if (!this.can(h.body)) { this.box.refuse(p, h.body); this.held = false; return true; } this.time = 0; this.begin(h, p); return true; }
  private begin(h: Hit, _p: Pointer) { if (this.size(h.body) < 64) { this.coming = { b: h.body, tap: false }; this.app.selected = h.body.uid; this.app.cam.flyTo(h.body, { time: 1.7 }); } else { this.spot = h; this.start(h); } }
  override up(p: Pointer) { if (this.coming) this.coming.tap = true; else if (this.spot && this.time < 0.25 && this.tapFor > 0) this.tapping = this.tapFor - this.time; else this.finish(); this.held = false; void p; }
  private finish() { if (this.spot) this.end(); this.spot = null; this.time = 0; this.tapping = 0; }
  override cancel() { this.coming = null; this.finish(); super.cancel(); }
  override frame(dt: number) {
    const { app } = this; if (this.coming) { const c = this.coming; if (!c.b.alive) { this.coming = null; return; } if (app.cam.mode !== 'flight') { this.coming = null; const q = app.project(c.b), h = (!c.tap && this.p && this.aim.hit(this.p.x, this.p.y, 0)) || this.aim.hit(q.x, q.y, 0); if (h) { this.spot = h; this.time = 0; this.start(h); if (c.tap) this.tapping = this.tapFor; } } return; }
    if (this.p && !this.held && !this.tapping) { const h = this.aim.hit(this.p.x, this.p.y, 0); if (h && this.can(h.body)) this.outline(h); return; }
    if (!this.spot) return; if (this.held && this.p) { const h = this.aim.hit(this.p.x, this.p.y, 0); if (h) this.spot = h; else if (this.spot) this.spot = { ...this.spot, at: this.away(this.spot) }; }
    this.time += dt; if (this.spot.body.alive || this.spot.body.matter !== null) { this.sb.attend(this.spot.body, 4, this.pace); this.work(this.spot, dt); this.outline(this.spot); } else { this.finish(); return; }
    if (this.tapping > 0) { this.tapping -= dt; if (this.tapping <= 0) this.finish(); }
  }
  /** Off the disc the tool keeps working at the depth of the body, so that loose matter around it can be reached. */
  private away(h: Hit): V3 { const d = this.app.scale.drawn.get(h.body); if (!d || !this.p) return h.at; const c = sub(d.x, this.app.camPos), q = this.aim.facing(this.p.x, this.p.y, c); return mad(h.body.pos, sub(q, c), 1 / d.k); }
  protected start(_h: Hit) {} protected end() {} protected abstract work(h: Hit, dt: number): void;
  protected reach(h: Hit): number { return h.body.radius * 0.1; }
  protected outline(h: Hit) { const d = this.app.scale.drawn.get(h.body); if (!d) return; const r = this.reach(h) * d.k, at = add(sub(d.x, this.app.camPos), mul(sub(h.at, h.body.pos), d.k)); this.box.lines.push(this.aim.circle(mad(at, h.n, d.R * 0.012), r, h.n, this.held || this.tapping > 0 ? HOT : BRASS, 1.6)); }
}

// ==================================================================== the box
export class Toolbox {
  readonly aim: Aim; readonly tools = new Map<string, Tool>(); active!: Tool;
  lines: Line[] = []; readout: Readout | null = null; target: Body | null = null; private no: { r: Readout; t: number } | null = null;
  onSelect: ((id: string) => void)[] = []; onThrow: ((b: Body, at: Body | null) => void)[] = [];
  constructor(readonly sb: Sandbox) { this.aim = new Aim(sb.app); }
  get app() { return this.sb.app; }
  add(...t: Tool[]) { for (const x of t) this.tools.set(x.id, x); if (!this.active) { this.active = t[0]; this.app.input.left = this.hands; t[0].enter(); } }
  /** The left button belongs to the active tool. Only the hand gives a drag over empty space back to the camera. */
  private readonly hands: LeftHandler = { down: (p) => this.active.down(p) || this.active.id !== 'hand', move: (p) => this.active.move(p), up: (p) => this.active.up(p), hover: (p) => this.active.hover(p), cancel: () => this.active.cancel(), double: (p) => this.active.double(p) };
  select(id: string) { const t = this.tools.get(id); if (!t || t === this.active) return; this.active.exit(); this.active = t; this.app.canvas.style.cursor = ''; t.hover(this.app.input.p); t.enter(); this.target = null; for (const f of this.onSelect) f(id); }
  /** Everything drawn by tools is rebuilt every frame. */
  frame(dt: number) { this.lines = []; this.readout = null; this.target = null; for (const t of this.tools.values()) if (t !== this.active) t.frame === Tool.prototype.frame || (t as { always?: boolean }).always && t.frame(dt); this.active.frame(dt); if (this.no && (this.no.t -= dt) > 0) this.readout = this.no.r; else this.no = null; }
  refuse(p: Pointer, b: Body) { this.no = { r: { x: p.x, y: p.y, text: this.words(b) }, t: 1.6 }; }
  words: (b: Body) => string = () => '';
  /** set by the interface, which knows the language */
  say: (p: Pair) => string = (p) => p[1]; place: (edge: number) => string = () => '';
}

// ==================================================================== move
/** Shared by everything that throws: speed and aim, a target that lights up, the path before it is flown. */
export class Thrower {
  lock: Body | null = null; edge = 0; side: V3 = [0, 0, 1]; speed = 0; dir: V3 = [1, 0, 0]; flight: Flight | null = null; vel: V3 = [0, 0, 0]; /** the speed the throw will really have */ shown = 0; private wait = 0;
  constructor(private box: Toolbox) {}
  clear() { this.lock = null; this.flight = null; this.speed = 0; }
  /** Screen motion (pixels) from a drawn place, as a direction in the plane of the orbits, or in the facing plane when lifted. */
  private world(from: V3, dx: number, dy: number, lift: boolean): V3 { const { app, aim } = this.box, z = Math.max(dot(from, app.cam.fwd), 1e-6), f = innerHeight / 2 / Math.tan(app.cam.fov / 2), v = add(mul(app.cam.right, (dx * z) / f), mul(app.cam.upv, (-dy * z) / f)), to = add(from, v); if (lift || Math.abs(app.cam.fwd[2]) < 0.12) return norm(v); const p = app.projectPoint(to), q = aim.level(p.x, p.y, from), w = sub(q, from); return len(w) > 0 ? norm([w[0], w[1], 0]) : norm(v); }
  /** the hand has already gone past the target: the throw starts from where the gesture began */
  passed = false;
  /** Feeds the present gesture: where the body is drawn, which way and how fast it is meant to go, and where on screen the motion began. */
  update(b: { pos: V3; vel: V3; mass: number; radius: number }, self: Body | null, seen: V3, dx: number, dy: number, speed: number, lift: boolean, dt: number, begun?: { x: number; y: number }) {
    const { app, aim } = this.box, w = app.world, l = Math.hypot(dx, dy), minor = (t: Body) => { const h = w.hostOf(t); return !!h && h.kind !== 'star' && h !== self; }; /* in the wide view a planet counts before its moons */ this.speed = speed; if (l < 1e-3) return; const here = app.projectPoint(seen), o = begun ?? here, ux = dx / l, uy = dy / l, gone = (here.x - o.x) * ux + (here.y - o.y) * uy; let best: Body | null = null, bs = 1e9, off = 0; this.passed = false;
    for (const t of w.bodies) { // whatever the line of the gesture passes close to becomes the target
      if (t === self || !t.alive || t.leaving || t.presence < 0.5) continue; const p = app.project(t); if (!p.front || p.x < -60 || p.y < -60 || p.x > innerWidth + 60 || p.y > innerHeight + 60) continue; const X = p.x - o.x, Y = p.y - o.y, along = X * ux + Y * uy, side = X * -uy + Y * ux, r = Math.max(p.r, 5); if (along < r * 0.6 + 8) continue;
      const miss = Math.abs(side) / (r * 1.25 + 16 + along * 0.10), s = miss - Math.min(0.5, r / 200) - (t === this.lock ? 0.25 : 0) + (t.kind === 'asteroid' || t.kind === 'comet' ? 0.6 : 0) + (t.kind === 'star' ? 0.2 : 0) + along / 4000 + (minor(t) ? 0.45 * app.scale.w : 0); if (miss < 1 && s < bs) { bs = s; best = t; off = side / (r * 1.1 + 8 + along * 0.07); this.passed = gone > along - r * 1.5 - 10; }
    }
    this.lock = best; this.dir = this.world(seen, dx, dy, lift);
    if (best) { const g = Math.abs(off); this.edge += (smooth(0.10, 0.95, g) * 0.92 - this.edge) * Math.min(1, dt * 14); const c = mad(app.cam.right, app.cam.upv, 0), s = add(mul(c, uy * Math.sign(off || 1)), mul(app.cam.upv, ux * Math.sign(off || 1))); this.side = lift ? s : [s[0], s[1], s[2] * 0.15]; if (len(this.side) < 1e-3) this.side = perp(this.dir); }
    this.wait -= dt; if (this.wait > 0 && this.flight) return; this.wait = 0.045; this.compute(b, self);
  }
  compute(b: { pos: V3; vel: V3; mass: number; radius: number }, self: Body | null) {
    const { app, aim } = this.box, T = this.lock; if (T) { const s = aim.solve(b, self, T, this.speed, this.edge, this.side); if (s) { this.vel = s.vel; this.flight = s.flight; this.shown = s.speed; return; } } this.shown = this.speed;
    const host = app.world.hostOf({ pos: b.pos, mass: 0, uid: self?.uid }), v0 = T?.vel ?? host?.vel ?? ([0, 0, 0] as V3); this.vel = mad(v0, this.dir, this.speed); const r = host ? dist(host.pos, b.pos) : 100, horizon = Math.min(3e5, Math.max(3 * b.radius / Math.max(this.speed, 0.5), host ? 0.9 * 2 * Math.PI * Math.sqrt(r ** 3 / (G * (host.mass + 1e-9))) : 40)); this.flight = aim.predict({ ...b, vel: this.vel }, self, null, horizon);
  }
  draw(b: { radius: number }, drawnR: number) {
    const { app, aim } = this.box, f = this.flight; this.box.target = this.lock; if (!f) return; const L = aim.line(f, b.radius, drawnR, this.lock ? BRASS : IVORY); if (L) this.box.lines.push(L);
    if (this.lock) { const d = app.scale.drawn.get(this.lock); if (d) this.box.lines.push(aim.circle(sub(d.x, app.camPos), d.R * 1.12 + len(sub(d.x, app.camPos)) * app.cam.fov / innerHeight * 5, app.cam.fwd, BRASS, 1.8)); }
  }
  /** Lets the body go. The clock hurries through the journey; from here on only gravity and contact act. */
  release(b: Body) { this.compute(b, b); b.vel = [...this.vel] as V3; const h = this.flight?.hit; if (h) this.box.sb.journey(b, h.body, h.time); this.clear(); for (const f of this.box.onThrow) f(b, h?.body ?? null); }
}

export class Hand extends Tool {
  readonly id = 'hand'; private b: Body | null = null; private grab = false; private was = false; private trail: { t: number; x: number; y: number }[] = []; private z = 0; readonly th: Thrower; private pull: { x: number; y: number } | null = null; private seen: V3 = [0, 0, 0]; private start: V3 = [0, 0, 0];
  words: { speed(v: number): string; rel(b: Body): string; impact(f: Flight): string } = { speed: (v) => `${v.toFixed(0)} km/s`, rel: () => '', impact: () => '' };
  constructor(box: Toolbox) { super(box); this.th = new Thrower(box); }
  get busy() { return this.grab || this.pull !== null; }
  /** The launch handle of the selected body: a little ring beside it. */
  private handle(): { b: Body; x: number; y: number; r: number } | null { const b = this.app.world.byUid(this.app.selected); if (!b || !b.alive || b.leaving || this.grab || (b.matter !== null && b.matter >= 0) || this.sb.travelling(b)) return null; const q = this.app.project(b); if (!q.front || q.r > innerHeight * 0.42) return null; const r = Math.max(q.r, 6) + 30; return { b, x: q.x + r * 0.7071, y: q.y - r * 0.7071, r: 11 }; }
  override down(p: Pointer): boolean {
    this.p = p; const h = this.handle(); if (h && Math.hypot(p.x - h.x, p.y - h.y) < 20) { this.b = h.b; this.pull = { x: h.x, y: h.y }; this.hold(); return true; }
    const b = this.app.pick(p.x, p.y, 20); if (!b) return false; this.b = b; this.trail = [{ t: performance.now(), x: p.x, y: p.y }]; return true;
  }
  private hold() { const c = this.app.clock; this.was = c.paused; c.paused = true; const b = this.b!; if (b.matter !== null && b.matter >= 0) this.sb.matter.pin(b, this.app.world); }
  override move(p: Pointer) {
    this.p = p; const b = this.b; if (!b) return; if (this.pull) return; const now = performance.now(); this.trail.push({ t: now, x: p.x, y: p.y }); while (this.trail.length > 2 && now - this.trail[0].t > 900) this.trail.shift();
    if (!this.grab && p.moved) { this.grab = true; this.hold(); this.app.cam.taken = this.app.cam.clock; const d = this.app.scale.drawn.get(b); this.start = d ? sub(d.x, this.app.camPos) : [0, 0, 1]; this.seen = this.start; this.z = 0; this.app.selected = b.uid; b.grabbed = true; if (this.app.cam.anchor === b) { const w = this.app.world, h = w.hostOf(b) ?? w.bodies.find((o) => o !== b && o.alive); this.app.cam.rebase(h ?? null); this.app.cam.mode = this.app.cam.mode === 'orbit' && !h ? 'free' : this.app.cam.mode === 'orbit' ? 'free' : this.app.cam.mode; } }
  }
  /** Pixels per second of the hand in the last moment. */
  private gesture(): { dx: number; dy: number; v: number; from: { x: number; y: number } } { const now = performance.now(), T = this.trail, none = { dx: 0, dy: 0, v: 0, from: this.p! }; if (T.length < 2) return none; const b = T[T.length - 1]; let i = T.length - 2; while (i > 0 && b.t - T[i].t < 85 && T[i].t - T[i - 1].t < 130) i--; const a = T[i], late = now - b.t; // a hiccup of the browser must not turn a throw into a stop
    if (b.t - a.t > 260 || late > 150) return none; const s = Math.max(0.016, (b.t - a.t) / 1000) / smooth(150, 70, late), dx = b.x - a.x, dy = b.y - a.y; const l = Math.hypot(dx, dy); let k = this.trail.length - 1; // back along the stroke to where the hand last rested or turned
    while (k > 0 && l > 0) { const p = this.trail[k - 1], q = this.trail[k], x = q.x - p.x, y = q.y - p.y; if (q.t - p.t > 140 || (x * dx + y * dy) / l < 0.45 * Math.hypot(x, y)) break; k--; } const o = this.trail[Math.min(k, this.trail.indexOf(a))]; return { dx, dy, v: l / s, from: { x: o.x, y: o.y } }; }
  /** Where the throw starts from: the hand itself, or the beginning of the gesture if it has overrun its target. */
  private origin(b: Body, g: { from: { x: number; y: number } }, R: number) { if (!this.th.passed) return b; const q = this.aim.level(g.from.x, g.from.y, this.seen); return { ...b, pos: this.aim.truth(q, b.radius, R) }; }
  static speedOf(px: number) { return 60 * Math.pow(clamp((px - 110) / 2600, 0, 1), 0.62); }
  override up(p: Pointer) {
    this.p = p; const b = this.b; if (!b) return; const c = this.app.clock;
    if (this.pull) { const s = this.slingshot(); if (s.speed > 0.4) { b.grabbed = false; this.th.speed = s.speed; this.th.release(b); this.sb.matter.unpin(b); } this.pull = null; c.paused = this.was; this.b = null; return; }
    if (!this.grab) { this.app.selected = b.uid; this.b = null; return; } // a click only selects
    const g = this.gesture(), v = Hand.speedOf(g.v); b.grabbed = false; this.grab = false; this.b = null; c.paused = this.was;
    if (v > 0.8) { this.th.update(b, b, this.seen, g.dx, g.dy, v, p.shift || p.alt, 1, g.from); b.pos = this.origin(b, g, this.app.scale.drawn.get(b)?.R ?? b.radius).pos; this.th.release(b); } else this.put(b); this.sb.matter.unpin(b); this.th.clear();
  }
  /** Left where it is, a body moves along with its surroundings instead of dropping out of the sky. */
  private put(b: Body) {
    const w = this.app.world, over = w.bodies.find((o) => o !== b && o.alive && !o.leaving && dist(o.pos, b.pos) < (o.radius + b.radius) * 1.6); if (over) { const n = norm(sub(b.pos, over.pos)), dir: V3 = isFinite(n[0]) && len(sub(b.pos, over.pos)) > 1e-6 ? n : [1, 0, 0]; b.pos = mad(over.pos, dir, (over.radius + b.radius) * 3.4); b.vel = [...over.vel] as V3; this.app.selected = b.uid; const s = cross([0, 0, 1], dir), side = len(s) > 0.1 ? norm(s) : perp(dir), big = Math.max(over.radius, b.radius); this.app.cam.flyTo(over, { off: add(mul(side, big * 10), add(mul(dir, big * 1.6), [0, 0, big * 4])), up: [0, 0, 1], time: 1.6 }); this.orbit(b, over); return; }
    const h = w.hostOf(b); if (h) this.orbit(b, h);
  }
  private orbit(b: Body, h: Body) { this.sb.pair(b, h); }
  private slingshot() { const s = this.pull!, dx = s.x - this.p!.x, dy = s.y - this.p!.y, l = Math.hypot(dx, dy); return { dx, dy, speed: 60 * Math.pow(clamp((l - 8) / 300, 0, 1), 1.25) }; }
  override cancel() { const b = this.b; if (b && (this.grab || this.pull)) { b.grabbed = false; this.app.clock.paused = this.was; this.sb.matter.unpin(b); } this.grab = false; this.pull = null; this.b = null; this.th.clear(); }
  override double(p: Pointer) { const b = this.app.pick(p.x, p.y, 20); if (b) this.app.visit(b); }
  override frame(dt: number) {
    const { app, box } = this, b = this.b, p = this.p;
    if (this.grab && b && p) {
      const lift = p.shift || p.alt; if (lift) { const d = this.aim.facing(p.x, p.y, this.seen); this.seen = add([this.seen[0], this.seen[1], d[2]], mul(app.cam.right, dot(sub(d, this.seen), app.cam.right))); } else this.seen = this.aim.level(p.x, p.y, this.seen);
      const d = app.scale.drawn.get(b), R = d?.R ?? b.radius; b.pos = this.aim.truth(this.seen, b.radius, R); app.scale.pin(b, add(this.seen, app.camPos)); const h = app.world.hostOf(b); if (h) b.vel = this.sb.circular(b, h);
      const g = this.gesture(), v = Hand.speedOf(g.v); if (v > 0.8) { this.th.update(this.origin(b, g, R), b, this.seen, g.dx, g.dy, v, lift, dt, g.from); this.th.draw(b, R); this.tell(p.x, p.y, this.th.shown); } else { this.th.clear(); this.tell(p.x, p.y, 0); } return;
    }
    if (this.pull && b && p) {
      const s = this.slingshot(), d = app.scale.drawn.get(b); if (!d) return; const c = sub(d.x, app.camPos), q = app.projectPoint(c); this.line2(q.x, q.y, p.x, p.y, c); if (s.speed > 0.4) { this.th.update(b, b, c, s.dx, s.dy, s.speed, p.shift || p.alt, dt); this.th.draw(b, d.R); } this.tell(p.x, p.y, s.speed > 0.4 ? this.th.shown : 0); return;
    }
    const h = this.handle(); if (h) { const f = this.aim.facing(h.x, h.y, this.at(h.b)), hot = p && Math.hypot(p.x - h.x, p.y - h.y) < 20; const px = len(f) * ((2 * Math.tan(app.cam.fov / 2)) / innerHeight); const c = this.at(h.b), dir = norm(sub(f, c)), tone: [number, number, number] = hot ? [1.0, 0.74, 0.30] : BRASS; box.lines.push(this.aim.circle(f, px * (hot ? 10 : 8), app.cam.fwd, tone, 1.6), this.aim.circle(f, px * 1.6, app.cam.fwd, tone, 3.2), this.aim.segment(mad(f, dir, -px * (hot ? 11 : 9)), mad(f, dir, -px * 27), tone, 1.2, 0, 2)); app.canvas.style.cursor = hot ? 'grab' : ''; }
    else app.canvas.style.cursor = '';
    if (p && !app.input.dragging && app.input.overScene) { const o = app.pick(p.x, p.y, 14); if (o) app.canvas.style.cursor = 'grab'; box.target = null; }
  }
  private at(b: Body): V3 { return sub(this.app.scale.drawn.get(b)!.x, this.app.camPos); }
  private line2(x0: number, y0: number, x1: number, y1: number, depth: V3) { this.box.lines.push(this.aim.segment(this.aim.facing(x0, y0, depth), this.aim.facing(x1, y1, depth), IVORY, 1.4, 1.5, 24)); }
  private tell(x: number, y: number, v: number) { const f = this.th.flight, T = this.th.lock; this.box.readout = v > 0.4 ? { x, y, text: this.words.speed(v), sub: T ? (f?.hit && f.hit.body === T ? this.words.impact(f) : this.words.rel(T)) : undefined } : null; }
}

/** A planetary cannon. */
export class Launch extends Tool {
  readonly id = 'launch'; shot = 'theia'; speed = 0; where = 0; private wait: { b: Body; h: Hit; t: number } | null = null; private shotAt: { x: number; y: number } | null = null; onAim: (() => void) | null = null; aimed: Body | null = null;
  static readonly SHOTS: { id: string; label: Pair; body: string }[] = [{ id: 'asteroid', label: ['Asteroide', 'Asteroid'], body: 'asteroid' }, { id: 'ironball', label: ['Ferro', 'Iron'], body: 'ironball' }, { id: 'moon', label: ['Lua', 'Moon'], body: 'moon' }, { id: 'mars', label: ['Marte', 'Mars'], body: 'mars' }, { id: 'earth', label: ['Terra', 'Earth'], body: 'earth' }, { id: 'jupiter', label: ['Júpiter', 'Jupiter'], body: 'jupiter' }];
  constructor(box: Toolbox) {
    super(box); this.shot = 'mars';
    this.settings = [
      { kind: 'seg', label: ['Projétil', 'Projectile'], options: Launch.SHOTS.map((s) => ({ label: s.label, value: s.id })), get: () => this.shot, set: (v: never) => { this.shot = v; } },
      { kind: 'slider', label: ['Velocidade de impacto', 'Impact speed'], min: 0, max: 1, get: () => this.speed, set: (v) => { this.speed = v; }, show: () => `${Math.round(this.impact())} km/s`, live: true },
      { kind: 'slider', label: ['Onde acertar', 'Where to hit'], min: 0, max: 0.94, get: () => this.where, set: (v) => { this.where = v; }, show: () => this.box.place(this.where) },
    ];
  }
  private probe() { return this.sb.make(this.shot, [0, 0, 0], [0, 0, 0], this.target()); }
  private target() { return this.aimed?.alive ? this.aimed : (this.app.world.byUid(this.app.selected) ?? this.app.world.byId('earth') ?? this.app.world.bodies.find((b) => b.alive && b.kind === 'rock') ?? this.app.world.bodies[0]); }
  /** Impact speed: from the slowest that gravity allows, the pair's mutual escape speed, to far above it. */
  impact() { const t = this.target(); if (!t) return 11; const m = this.probe(), v = Math.sqrt((2 * G * (t.mass + m.mass)) / (t.radius + m.radius)); return v * Math.pow(Math.max(7, 90 / Math.max(v, 1)), this.speed); }
  override down(p: Pointer): boolean { const h = this.aim.hit(p.x, p.y, 22); if (!h) return false; this.aimed = h.body; this.held = true; this.app.selected = h.body.uid; const d = 8.4 * h.body.radius; if (this.size(h.body) > innerHeight * 0.30 || this.size(h.body) < innerHeight * 0.06) { const c = this.app.cam, dir = c.anchor === h.body ? norm(c.offset) : norm(sub(c.position(), this.app.scale.drawn.get(h.body)!.x)); const far = this.size(h.body) < innerHeight * 0.06, a = c.arrival(h.body); c.flyTo(h.body, { off: mul(far ? norm(a.off) : dir, d), up: [0, 0, 1], time: far ? 1.9 : 0.9 }); this.wait = { b: h.body, h, t: 3 }; } else this.fire(h.body, h.n); return true; }
  override frame(dt: number) {
    if (this.wait) { this.wait.t -= dt; if (this.app.cam.mode !== 'flight' || this.wait.t < 0) { const w = this.wait; this.wait = null; if (w.b.alive) this.fire(w.b, this.size(w.b) > 0 ? norm(mul(this.app.cam.offset, 1)) : w.h.n); } }
    const p = this.p; if (!p || this.held || this.wait) return; if (this.shotAt) { if (Math.hypot(p.x - this.shotAt.x, p.y - this.shotAt.y) < 5) return; this.shotAt = null; } /* the marks step aside until the cursor moves again */ const h = this.aim.hit(p.x, p.y, 14); if (!h) return; if (this.aimed !== h.body) { this.aimed = h.body; this.onAim?.(); } this.box.target = h.body; const a = this.path(h.body, h.n), d = this.app.scale.drawn.get(h.body)!; if (this.size(h.body) < 26) return;
    const k = d.k, c = sub(d.x, this.app.camPos); this.box.lines.push({ points: Float32Array.from(a.path.flatMap((q, i) => [...mad(c, q, k), 0.15 + 0.85 * (i / a.path.length)])), color: [...BRASS, 1], width: 1.8, dash: 0.25 }); const u = norm(sub(a.path[a.path.length - 1], a.path[a.path.length - 3])); this.box.lines.push(this.aim.circle(mad(c, a.path[a.path.length - 1], k), a.r * k, u, BRASS, 1.4));
  }
  /** The last stretch of the shot, worked back from the moment of contact so that gravity alone delivers it. */
  private path(b: Body, n: V3) {
    const m = this.probe(), cam = this.app.cam, away = norm(cam.offset), side = norm(cross(cam.upv, away)), v = this.impact(), al = Math.asin(clamp(this.where, 0, 0.97)), mu = G * this.app.nbody.gravity * (b.mass + m.mass), sum = b.radius + m.radius;
    // it comes in from the side, so that the flight and the impact are both in view
    const nn = norm(add(mul(n, 0.8), mul(side, -0.62))), t = norm(sub(mul(cross(nn, cam.upv), 1), mul(nn, dot(nn, cross(nn, cam.upv))))); let x = mul(nn, sum), u = add(mul(nn, -v * Math.cos(al)), mul(t, v * Math.sin(al))); const path: V3[] = [x]; let time = 0; const gap = Math.max(4.2 * Math.max(b.radius, m.radius) + sum, 2.6 * sum);
    for (let i = 0; i < 4000 && len(x) < gap; i++) { const l = len(x), h = -Math.min(0.02 * Math.sqrt(l ** 3 / Math.max(mu, 1e-9)), (0.03 * l) / Math.max(len(u), 1e-9)); u = mad(u, x, (-mu / l ** 3) * h * 0.5); x = mad(x, u, h); u = mad(u, x, (-mu / len(x) ** 3) * h * 0.5); time -= h; if (i % 3 === 0) path.push(x); } path.push(x); return { x, u, time, path: path.reverse(), r: m.radius };
  }
  private fire(b: Body, n: V3) {
    const a = this.path(b, n), m = this.sb.make(this.shot, add(b.pos, a.x), [0, 0, 0], b), M = b.mass + m.mass; // the pair keeps its common motion; each gets its share of the approach
    m.vel = add(b.vel, mul(a.u, b.mass / M)); if (b.kind !== 'star') b.vel = mad(b.vel, a.u, -m.mass / M); else m.vel = add(b.vel, a.u); this.sb.place(m); this.shotAt = this.p && { x: this.p.x, y: this.p.y }; this.app.clock.paused = false; this.app.cam.taken = this.app.cam.clock; this.sb.shot(b, m, a.time);
  }
}

/** A tractor beam: a whole moon follows it gently, or strands of rock lift off a surface. */
export class Pull extends Tool {
  readonly id = 'pull'; private strand = 0; private gas: Domain | null = null; power = 0.55; private b: Body | null = null; private seen: V3 = [0, 0, 0]; private t = 0;
  constructor(box: Toolbox) { super(box); this.settings = [{ kind: 'slider', label: ['Força', 'Strength'], min: 0.05, max: 1, get: () => this.power, set: (v) => { this.power = v; }, show: (v) => (v < 0.35 ? box.say(['move o corpo', 'moves the body']) : box.say(['arranca matéria', 'tears matter'])) }]; }
  override down(p: Pointer): boolean { this.p = p; let b = this.app.pick(p.x, p.y, 40) ?? null; if (!b) { b = this.app.world.byUid(this.app.selected) ?? null; const q = b ? this.app.project(b) : null; if (!b || !q || Math.hypot(q.x - p.x, q.y - p.y) > q.r * 4 + 120) return false; } this.held = true; this.b = b; this.t = 0; if (this.size(b) < 40 && this.power >= 0.35) { this.app.selected = b.uid; this.app.cam.flyTo(b, { time: 1.6 }); } return true; }
  override up() { this.held = false; this.b = null; }
  override frame(dt: number) {
    const b = this.b, p = this.p, { app } = this; if (!p) return; const push = p.shift || p.alt; if (!this.held || !b || !b.alive && b.matter === null || app.cam.mode === 'flight') { const o = app.pick(p.x, p.y, 10); if (o && !this.held) { const d = app.scale.drawn.get(o)!, c = this.aim.facing(p.x, p.y, sub(d.x, app.camPos)); this.box.lines.push(this.aim.circle(c, d.R * 0.42, app.cam.fwd, BRASS, 1.5, 0.12)); } return; }
    this.t += dt; const d = app.scale.drawn.get(b); if (!d) return; const c = sub(d.x, app.camPos), q = this.aim.facing(p.x, p.y, mad(c, app.cam.fwd, -d.R * 0.55)), at = mad(b.pos, sub(q, c), 1 / d.k), sign = push ? -1 : 1, star = b.kind === 'star' || b.kind === 'blackhole'; this.box.lines.push(this.aim.circle(q, d.R * (0.40 + 0.05 * Math.sin(this.t * 9)), app.cam.fwd, push ? COOL : HOT, 2, 0.12));
    if (this.power < 0.35 || star && b.kind === 'blackhole') { // the body as a whole comes along
      const v = vEsc(b), r = sub(at, b.pos), l = len(r), goal = mul(norm(r), Math.min(l / tauOf(b) * 0.4, v * 1.5) * (this.power / 0.35) * sign), host = app.world.hostOf(b), base = host?.vel ?? ([0, 0, 0] as V3); if (l > b.radius * 0.1) { b.vel = add(b.vel, mul(sub(add(base, goal), b.vel), Math.min(1, dt * 0.9))); const t = this.sb.matter.tracked(b); if (t) { const D = this.sb.matter.domainOf(b)!; this.op(D, { shape: 'all', at: t.c, radius: 1, axis: norm(goal), along: len(goal) * dt * 0.9 }); } } this.sb.attend(b, 3); return;
    }
    if (star) { this.sb.flare(b, at, dt * this.power * 1.4); this.strand -= dt; const r = sub(at, b.pos), n = norm(r); if (!push && this.strand <= 0) { this.strand = 0.7; const v = vEsc(b) * lerp(0.35, 0.85, this.power), up = norm(add(mul(n, 1), mul([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5], 0.5))); this.gas = this.sb.things.tear(b, mul(n, b.radius * 1.10), mul(up, v), b.radius * lerp(0.07, 0.12, this.power), b.mass * 4e-6, 1500, 2.4, this.gas) ?? this.gas; } this.sb.attend(b, 6, 1.6); return; }
    const m = this.matter(b); if (!m) return; this.sb.attend(b, 4, 4.5); const g = (G * b.mass) / b.radius ** 2, k = this.app.clock.achieved / 1000, sim = Math.max(1e-5, k * dt), s = (this.power - 0.25) / 0.75; // stronger than the ground can hold on to
    this.op(m.D, { shape: 'ball', soft: 0.75, at: this.local(m.D, at), radius: b.radius * 1.1, pull: sign * g * sim * (1.8 + 7 * s), axis: m.t.v, length: push ? 0 : 1 - Math.exp((-0.9 * sim) / tauOf(b)), heat: dt * 0.8 * s });
  }
}

/** Turns a world faster and faster, until its own matter decides that it is too much. */
export class Spin extends Tool {
  readonly id = 'spin'; private b: Body | null = null; private last: V3 | null = null; private axis: V3 = [0, 0, 1]; private add = 0; push = 1;
  constructor(box: Toolbox) { super(box); this.settings = [{ kind: 'slider', label: ['Ímpeto', 'Momentum'], min: 0.3, max: 3, get: () => this.push, set: (v) => { this.push = v; }, show: (v) => `× ${v.toFixed(1)}` }]; this.not = ['blackhole']; }
  private ball(p: Pointer, b: Body): V3 { const q = this.app.project(b), r = Math.max(q.r, 14) * 1.35, x = (p.x - q.x) / r, y = -(p.y - q.y) / r, l = Math.hypot(x, y), z = l < 0.72 ? Math.sqrt(1 - l * l) : 0.518 / Math.max(l, 1e-6), c = this.app.cam; return norm(add(add(mul(c.right, x), mul(c.upv, y)), mul(c.fwd, -z))); }
  override down(p: Pointer): boolean { this.p = p; const b = this.app.pick(p.x, p.y, 34); if (!b) return false; if (!this.can(b)) { this.box.refuse(p, b); return true; } this.held = true; this.b = b; this.app.selected = b.uid; if (this.size(b) < 50) this.app.cam.flyTo(b, { time: 1.6 }); this.last = this.ball(p, b); return true; }
  override move(p: Pointer) { this.p = p; const b = this.b; if (!b || !this.last || this.app.cam.mode === 'flight') { if (b) this.last = this.ball(p, b); return; } const n = this.ball(p, b), c = cross(this.last, n), a = len(c); this.last = n; if (a < 1e-4) return; const w = mul(c, (this.push * 0.25) / tauOf(b)); this.add += len(w); this.turn(b, w); }
  /** Rotation is given to the matter itself; flattening, bulging and shedding are its own answer. */
  private turn(b: Body, w: V3) {
    this.axis = norm(w); if (b.kind === 'star') { b.omega = add(b.omega, mul(w, 0.5)); const f = clamp(len(b.omega) * tauOf(b), 0, 0.9); b.polar = 1 - 0.42 * f * f; this.sb.attend(b, 3); return; }
    const m = this.matter(b); if (!m) return; const l = len(w); this.op(m.D, { shape: 'ball', soft: 0, at: m.t.c, radius: b.radius * 1.35, axis: norm(w), swirl: l }); m.t.w = add(m.t.w, w); this.sb.attend(b, 5, 2.0);
  }
  override up() { this.held = false; this.b = null; this.last = null; }
  words: (b: Body) => string = () => '';
  override frame() { const p = this.p; if (!p) return; const b = this.b ?? this.app.pick(p.x, p.y, 20); if (!b || !this.can(b)) return; const d = this.app.scale.drawn.get(b); if (!d) return; const c = sub(d.x, this.app.camPos), w = len(b.omega), n = w > 0 ? mul(b.omega, 1 / w) : ([0, 0, 1] as V3); this.box.lines.push(this.aim.circle(c, d.R * 1.28, n, this.held ? HOT : BRASS, 1.7, 0.10)); this.box.lines.push(this.aim.segment(mad(c, n, d.R * 1.1), mad(c, n, d.R * 1.55), BRASS, 1.6), this.aim.segment(mad(c, n, -d.R * 1.1), mad(c, n, -d.R * 1.55), BRASS, 1.6)); this.box.readout = { x: p.x, y: p.y, text: this.words(b) }; }
}
void DEG; void lerp;
