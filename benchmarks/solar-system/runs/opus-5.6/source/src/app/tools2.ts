// Create, destroy, transform, universe: sixteen tools made of the same few actions on matter.
import { type V3, add, clamp, cross, damp, dist, dot, len, lerp, mad, mul, norm, qAxis, qRot, smooth, sub } from '../math.ts';
import { G, Mat } from '../sim/materials.ts';
import type { Domain } from '../sim/matter.ts';
import { heap } from './shapes.ts';
import type { Hit } from './aim.ts';
import { START_JD } from './app.ts';
import type { Pointer } from './input.ts';
import { looksOf } from './looks.ts';
import { BRASS, COOL, HOT, IVORY, SpotTool, Thrower, Tool, type Toolbox, binding, vEsc } from './tools.ts';
import { type Body, World, newBody } from './world.ts';

export const EARTH_MASS = 5.9722, SUN_MASS = 1.98841e6;
const isStar = (b: Body) => b.kind === 'star';
/** Energy per mass that melts and boils the stuff a body is mostly made of, MJ/kg. */
const warmth = (b: Body) => (b.kind === 'gas' || b.material === Mat.Gas ? 60 : b.kind === 'ice' || b.material === Mat.Ice ? 1.6 : 6);

/** Temperature at which that stuff runs like water, 1000 K. */
const molten = (b: Body) => (b.kind === 'gas' || b.material === Mat.Gas ? 3.4 : b.kind === 'ice' || b.material === Mat.Ice ? 0.45 : 2.5);

// ==================================================================== create
export class Bodies extends Tool {
  readonly id = 'bodies'; what = 'earth'; orbit = false; private b: Body | null = null; private seen: V3 = [0, 0, 0]; private was = false; private th: Thrower; private from = { x: 0, y: 0 };
  words: { speed(v: number): string; impact(f: NonNullable<Thrower['flight']>): string } = { speed: () => '', impact: () => '' };
  constructor(box: Toolbox) {
    super(box); this.th = new Thrower(box);
    this.settings = [
      { kind: 'catalogue', get: () => this.what, set: (id) => { if (id === 'solar') { this.sb.stage(World.solarSystem(START_JD)); this.app.cam.flyOverview(2.4); return; } this.what = id; } },
      { kind: 'seg', label: ['Ao soltar', 'When placed'], options: [{ label: ['Em repouso', 'At rest'], value: false }, { label: ['Em órbita', 'In orbit'], value: true }], get: () => this.orbit, set: (v: never) => { this.orbit = v; } },
    ];
  }
  /** The place in space that the cursor means: on the plane of the orbits, or right in front of the camera when nothing is there. */
  private place(p: Pointer, R: number): V3 {
    const far = this.afar(); if (far) return mul(this.app.ray(p.x, p.y), far.d); const { app } = this, a = app.cam.anchor && app.scale.drawn.get(app.cam.anchor); if (!a) return mul(app.ray(p.x, p.y), R * 6.2);
    const c = sub(a.x, app.camPos), q = this.aim.level(p.x, p.y, c), h = app.pick(p.x, p.y, 0); if (!h) return q;
    const d = app.scale.drawn.get(h)!; return add(sub(d.x, app.camPos), mul(app.cam.right, d.R * 1.5 + R * d.k * 1.5));
  }
  /** Next to a planet there is no room for a star: it is set into the sky behind the cursor, as far away as makes for a pleasant day. */
  private afar(): { n: Body; d: number } | null { const { app } = this, n = app.cam.anchor; if (!n || !n.alive || n.kind === 'star' || app.scale.w > 0.3) return null; const s = this.sb.make(this.what, [0, 0, 0], [0, 0, 0]); return s.kind === 'star' ? { n, d: Math.max(149597.87 * Math.sqrt(s.lum), 40 * s.radius, 60 * n.radius) } : null; }
  override down(p: Pointer): boolean {
    const far = this.afar(); if (far) { this.p = p; const s = this.sb.make(this.what, mad(far.n.pos, this.app.ray(p.x, p.y), far.d), [...far.n.vel] as V3); this.sb.place(s, true); if (this.orbit) this.sb.pair(far.n, s); return true; }
    this.p = p; const { app, sb } = this, w = app.world, probe = sb.make(this.what, [0, 0, 0], [0, 0, 0], w.byUid(app.selected)), empty = !w.bodies.some((b) => b.alive); this.seen = this.place(p, probe.radius); if (w.bodies.length > 60) return true;
    const at = empty ? add(w.origin, add(this.seen, app.camPos)) : this.aim.truth(this.seen, probe.radius, probe.radius), b = sb.make(this.what, at, [0, 0, 0], w.byUid(app.selected)); sb.place(b); b.grabbed = true;
    this.b = b; this.held = true; this.from = { x: p.x, y: p.y }; this.was = app.clock.paused; app.clock.paused = true; app.selected = b.uid; if (empty) this.first(b); return true;
  }
  /** The first body in an empty space: the camera settles in front of it. */
  private first(b: Body) { const { app } = this; app.cam.anchor = null; app.cam.offset = [...app.camPos] as V3; app.scale.update(app.world.bodies, app.world.origin, null, app.cam.offset, [], 1); app.cam.rebase(b); app.cam.mode = 'orbit'; app.cam.up = [0, 0, 1]; app.cam.flyTo(b, { off: mul(norm(app.cam.offset), b.radius * 5.4), up: [0, 0, 1], time: 1.1 }); }
  private pull() { const p = this.p!, dx = this.from.x - p.x, dy = this.from.y - p.y, l = Math.hypot(dx, dy); return { dx, dy, v: 60 * Math.pow(clamp((l - 14) / 300, 0, 1), 1.25) }; }
  override up(p: Pointer) {
    this.p = p; const b = this.b; this.held = false; if (!b) return; const s = this.pull(), h = this.app.world.hostOf(b); b.grabbed = false; this.app.clock.paused = this.was; this.b = null;
    if (s.v > 0.4) { this.th.speed = s.v; this.th.release(b); } else if (!h) b.vel = [0, 0, 0]; else if (this.orbit) this.sb.pair(b, h); else b.vel = [...h.vel] as V3; this.th.clear();
  }
  override cancel() { if (this.b) { this.sb.remove(this.b); this.app.clock.paused = this.was; this.b = null; } this.th.clear(); super.cancel(); }
  override frame(dt: number) {
    const { app, box } = this, p = this.p, b = this.b; if (!p) return;
    if (b) {
      const s = this.pull(), d = app.scale.drawn.get(b); if (!d) return; const c = sub(d.x, app.camPos); if (s.v <= 0.4) return;
      box.lines.push(this.aim.segment(c, this.aim.facing(p.x, p.y, c), IVORY, 1.4, 1.5)); this.th.update(b, b, c, s.dx, s.dy, s.v, p.shift || p.alt, dt); this.th.draw(b, d.R);
      box.readout = { x: p.x, y: p.y, text: this.words.speed(this.th.shown), sub: this.th.flight?.hit && this.th.lock ? this.words.impact(this.th.flight) : undefined }; return;
    }
    if (!app.input.overScene) return; const R = this.sb.make(this.what, [0, 0, 0], [0, 0, 0], app.world.byUid(app.selected)).radius, q = this.place(p, R), k = Math.max(R, len(q) * 0.012);
    box.lines.push(this.aim.circle(q, k, app.cam.fwd, BRASS, 1.5)); if (Math.abs(app.cam.fwd[2]) > 0.12) box.lines.push(this.aim.circle(q, k * 1.7, [0, 0, 1], IVORY, 1.1, 0.12));
  }
}

export class Swarm extends Tool {
  readonly id = 'swarm'; count = 0.5; speed = 0.4; private last: V3 | null = null; private dir: V3 = [1, 0, 0]; private owed = 0; private depth: V3 = [0, 0, 1]; private near: Body | null = null;
  constructor(box: Toolbox) {
    super(box); this.settings = [
      { kind: 'slider', label: ['Quantidade', 'Amount'], min: 0, max: 1, get: () => this.count, set: (v) => { this.count = v; }, show: (v) => (v < 0.34 ? box.say(['algumas', 'a few']) : v < 0.67 ? box.say(['muitas', 'many']) : box.say(['um enxame', 'a storm'])) },
      { kind: 'slider', label: ['Velocidade', 'Speed'], min: 0, max: 1, get: () => this.speed, set: (v) => { this.speed = v; }, show: () => `${Math.round(this.kms())} km/s` },
    ];
  }
  private kms() { const b = this.near ?? this.app.world.byUid(this.app.selected), v = b && !isStar(b) ? vEsc(b) : 11; return v * lerp(0.15, 3.2, this.speed ** 1.4); }
  private pick(p: Pointer) { const { app } = this; let b: Body | null = null, s = 1e9; for (const o of app.world.bodies) { if (!o.alive || o.leaving || o.presence < 0.5) continue; const q = app.project(o), d = Math.hypot(q.x - p.x, q.y - p.y) - q.r; if (q.front && q.r > 12 && d < s) { s = d; b = o; } } return b ?? app.cam.anchor; }
  override down(p: Pointer): boolean {
    this.p = p; const { app } = this; this.near = this.pick(p); const b = this.near, d = b && app.scale.drawn.get(b); if (b && this.size(b) < 26) { app.selected = b.uid; app.cam.flyTo(b, { off: mul(norm(app.cam.arrival(b).off), b.radius * 7), time: 1.6 }); }
    this.held = true; this.depth = d ? sub(d.x, app.camPos) : mul(app.cam.fwd, 40); this.last = null; this.owed = 0; return true;
  }
  override up() { this.held = false; this.last = null; }
  override frame() {
    const { app, box } = this, p = this.p; if (!p) return; if (!this.held) this.near = this.pick(p); const b = this.near, d = b && app.scale.drawn.get(b), R = b ? b.radius : 6, k = d?.k ?? 1; if (d) this.depth = sub(d.x, app.camPos);
    const q = this.aim.facing(p.x, p.y, this.depth), brush = R * k * 0.34; box.lines.push(this.aim.circle(q, brush, app.cam.fwd, this.held ? HOT : BRASS, 1.6, 0.12)); if (!this.held || app.cam.mode === 'flight') return;
    if (!this.last) { this.last = q; return; } const m = sub(q, this.last), l = len(m); if (l < brush * 0.05) return; this.last = q; this.dir = norm(add(mul(this.dir, 0.55), mul(norm(m), 0.45))); this.owed += (l / brush) * lerp(1.2, 14, this.count);
    let at = b ? mad(b.pos, sub(q, sub(d!.x, app.camPos)), 1 / k) : this.aim.truth(q), dir = this.dir; const v0 = b?.vel ?? ([0, 0, 0] as V3), r = () => Math.random() * 2 - 1;
    if (b) { // over a planet, the rocks appear above the side that faces the viewer, and come down on it
      const c = this.depth, u = norm(q), top = Math.min(2.1 * R * k, 0.62 * len(c)), t = dot(c, u), m2 = dot(c, c) - t * t; if (m2 < top * top) { const h = Math.sqrt(top * top - m2); at = mad(b.pos, sub(mul(u, t - h), c), 1 / k); dir = norm(mad(this.dir, u, (0.8 * h) / top)); }
    }
    while (this.owed >= 1) { this.owed--; const o: V3 = [r(), r(), r()]; this.sb.rock(mad(at, o, R * 0.30), add(v0, mul(norm(mad(dir, [r(), r(), r()], 0.05)), this.kms() * (0.85 + 0.3 * Math.random()))), R * (0.010 + 0.022 * Math.random() ** 3), b); }
    if (b) this.sb.attend(b, 4, 2.2);
  }
}

export class Ring extends Tool {
  readonly id = 'ring'; kind: 1 | 2 = 1; private b: Body | null = null; private r0 = 0; private r1 = 0;
  constructor(box: Toolbox) { super(box); this.not = ['blackhole']; this.settings = [{ kind: 'seg', label: ['Feito de', 'Made of'], options: [{ label: ['Gelo', 'Ice'], value: 1 }, { label: ['Rocha', 'Rock'], value: 2 }], get: () => this.kind, set: (v: never) => { this.kind = v; } }]; }
  private normal(b: Body): V3 { const w = len(b.omega), n: V3 = w > 0 ? mul(b.omega, 1 / w) : [0, 0, 1]; return Math.abs(dot(n, norm(this.app.cam.offset))) < 0.08 ? norm(add(n, mul(this.app.cam.upv, 0.4))) : n; }
  private radius(p: Pointer, b: Body): number { const { app } = this, d = app.scale.drawn.get(b)!, c = sub(d.x, app.camPos), q = this.aim.plane(p.x, p.y, c, this.normal(b)); return q ? len(sub(q, c)) / d.R : 1; }
  override down(p: Pointer): boolean { this.p = p; const b = this.app.pick(p.x, p.y, 30); if (!b) return false; if (!this.can(b)) { this.box.refuse(p, b); return true; } this.held = true; this.b = b; this.r0 = this.r1 = 0; this.app.selected = b.uid; if (this.size(b) < 34) this.app.cam.flyTo(b, { time: 1.6 }); return true; }
  override up() { const b = this.b; this.held = false; this.b = null; if (!b || !b.alive) return; let a = this.r0, c = this.r1; if (c - a < 0.12) { a = 1.45; c = 2.35; } this.sb.giveRing(b, a * b.radius, c * b.radius, this.kind, this.normal(b)); }
  override frame() {
    const { app, box } = this, p = this.p; if (!p) return; const b = this.b ?? app.pick(p.x, p.y, 16); if (!b || !this.can(b)) return; const d = app.scale.drawn.get(b)!, c = sub(d.x, app.camPos), n = this.normal(b);
    if (this.b && app.cam.mode !== 'flight') { const r = clamp(this.radius(p, b), 1, 9); if (r > 1.16) { if (!this.r0) this.r0 = r; this.r0 = Math.max(1.16, Math.min(this.r0, r)); this.r1 = Math.max(this.r0, r); } }
    const a = this.r0 || 1.45, e = this.r0 ? this.r1 : 2.35; box.lines.push(this.aim.circle(c, a * d.R, n, this.b ? HOT : BRASS, 1.7), this.aim.circle(c, e * d.R, n, this.b ? HOT : BRASS, 1.7)); for (let i = 1; i < 4; i++) box.lines.push(this.aim.circle(c, lerp(a, e, i / 4) * d.R, n, IVORY, 1, 0.1));
  }
}

/** Painting with rock in empty space. Time waits; on release gravity takes the shape. */
export class Sculpt extends Tool {
  readonly id = 'sculpt'; brush = 0.35; mat: Mat = Mat.Rock; private cells = new Map<string, V3>(); private D: Domain | null = null; b: Body | null = null; private board0: V3 | null = null; private wait = 0; private dirty = false; private last: V3 | null = null; private readonly s = 0.42;
  constructor(box: Toolbox) {
    super(box); this.settings = [
      { kind: 'slider', label: ['Pincel', 'Brush'], min: 0, max: 1, get: () => this.brush, set: (v) => { this.brush = v; }, show: () => `${Math.round(this.R() * 1000).toLocaleString()} km` },
      { kind: 'seg', label: ['Feito de', 'Made of'], options: [{ label: ['Rocha', 'Rock'], value: Mat.Rock }, { label: ['Ferro', 'Iron'], value: Mat.Iron }, { label: ['Gelo', 'Ice'], value: Mat.Ice }], get: () => this.mat, set: (v: never) => { this.mat = v; this.dirty = this.cells.size > 0; } },
      { kind: 'button', label: ['Soltar à gravidade', 'Let gravity have it'], run: () => this.release(), on: () => this.cells.size > 30 },
    ];
  }
  private R() { return lerp(1.1, 5.2, this.brush); }
  override exit() { super.exit(); if (this.b) this.release(); }
  /** A board in front of the camera, 42 thousand kilometres high. */
  private middle(): V3 { const c = this.app.cam; return mul(c.fwd, 42 / (2 * Math.tan(c.fov / 2))); }
  override down(p: Pointer): boolean {
    this.p = p; this.held = true; const { app, sb } = this;
    if (!this.b) {
      const o = this.middle(), w = app.world, at = w.bodies.length ? this.aim.truth(o) : add(w.origin, add(o, app.camPos)), h = w.hostOf({ pos: at, mass: 0 }), b = newBody({ id: 'world', kind: 'rock', mass: 1e-4, radius: 6, pos: at, vel: h ? sb.circular({ pos: at, mass: 0 }, h) : [0, 0, 0] }); app.clock.paused = true; sb.place(b); this.b = b; this.cells.clear(); this.board0 = o;
      const D = sb.matter.open([...at] as V3, [...b.vel] as V3, 6, 1); this.D = D; sb.matter.adopt(D, b); const cam = app.cam; cam.anchor = b; cam.offset = mul(o, -1); cam.up = cam.upv; /* what is on the screen stays where it is */ cam.mode = 'orbit'; cam.flight = null; cam.auto = null; cam.shift = [0, 0]; app.selected = b.uid;
    }
    this.last = null; this.dab(p); return true;
  }
  /** Position on the board, relative to its middle. */
  private board(p: Pointer): V3 { const { app } = this, d = app.scale.drawn.get(this.b!), c = d ? sub(d.x, app.camPos) : this.board0!; return sub(this.aim.facing(p.x, p.y, c), c); }
  private dab(p: Pointer) { const q = this.board(p), a = this.last ?? q, n = Math.max(1, Math.ceil(len(sub(q, a)) / (this.R() * 0.35))); for (let i = 1; i <= n; i++) this.stamp(add(a, mul(sub(q, a), i / n))); this.last = q; }
  /** Close-packed places inside the brush; what is already painted stays as it is. */
  private stamp(c: V3) {
    const R = this.R(), s = this.s, h = s * 0.8660254, l = s * 0.8164966; if (this.cells.size > 56000) return;
    for (let z = Math.ceil((c[2] - R) / l); z * l <= c[2] + R; z++) for (let y = Math.ceil((c[1] - R) / h) - 1; y * h <= c[1] + R; y++) for (let x = Math.ceil((c[0] - R) / s) - 1; x * s <= c[0] + R; x++) {
      const X: V3 = [(x + 0.5 * (y & 1) + 0.5 * (z & 1)) * s, (y + (z & 1) / 3) * h, z * l]; if (dist(X, c) > R) continue; const k = `${x},${y},${z}`; if (!this.cells.has(k)) { this.cells.set(k, X); this.dirty = true; }
    }
  }
  override move(p: Pointer) { this.p = p; if (this.held && this.b) this.dab(p); }
  override up() { this.held = false; this.last = null; }
  private flush() { if (!this.b || !this.D || !this.cells.size) return; let m = 0; const x: V3 = [0, 0, 0]; for (const c of this.cells.values()) { x[0] += c[0]; x[1] += c[1]; x[2] += c[2]; m++; } this.sb.matter.paint(this.D, this.b, heap(this.cells.values(), this.mat, this.s), mul(x, 1 / m)); this.dirty = false; }
  /** Closes the painting: gravity does the rest. */
  release() { const b = this.b; if (!b) return; if (this.dirty) this.flush(); if (!this.cells.size) this.sb.remove(b); this.b = null; this.D = null; this.cells.clear(); this.app.clock.paused = false; this.sb.attend(b, 12, 2.6); if (this.box.active === this) this.box.select('hand'); }
  override frame(dt: number) {
    const { app, box } = this, p = this.p; if (!p) return; if (this.b && !this.b.alive) { this.b = null; this.D = null; this.cells.clear(); } if (this.b && !app.clock.paused) { this.release(); return; } // pressing play lets it go as well
    this.wait -= dt; if (this.dirty && this.wait <= 0) { this.flush(); this.wait = 0.09; }
    const d = this.b && app.scale.drawn.get(this.b), c = d ? sub(d.x, app.camPos) : this.middle(); if (app.input.overScene) box.lines.push(this.aim.circle(this.aim.facing(p.x, p.y, c), this.R(), app.cam.fwd, this.held ? HOT : BRASS, 1.7));
  }
}

// ==================================================================== destroy
export class Laser extends SpotTool {
  readonly id = 'laser'; power = 0.5; width = 0.35; private depth = 0; private at: V3 = [0, 0, 0]; protected override pace = 3.6;
  constructor(box: Toolbox) {
    super(box); this.not = ['blackhole']; const pc = (v: number) => `${Math.round(v * 100)}%`;
    this.settings = [{ kind: 'slider', label: ['Potência', 'Power'], min: 0.1, max: 1, get: () => this.power, set: (v) => { this.power = v; }, show: pc }, { kind: 'slider', label: ['Largura', 'Width'], min: 0, max: 1, get: () => this.width, set: (v) => { this.width = v; }, show: pc }];
  }
  protected override reach(h: Hit) { return h.body.radius * lerp(0.05, 0.16, this.width); }
  protected override start(h: Hit) { this.depth = 0; this.at = sub(h.at, h.body.pos); }
  protected work(h: Hit, dt: number) {
    const b = h.body, { app, sb } = this, R = b.radius, a = this.reach(h), rel = sub(h.at, b.pos), moved = len(sub(rel, this.at)); this.at = rel; this.depth = Math.min(2.4 * R, this.depth * Math.exp(-moved / (2.5 * a)) + dt * R * lerp(0.10, 0.55, this.power));
    const d = app.scale.drawn.get(b)!, hit = add(sub(d.x, app.camPos), mul(rel, d.k)), ray = norm(hit), px = (len(hit) * app.cam.fov) / innerHeight;
    // the beam comes from beside the viewer and ends in the wound
    const from = add(add(mul(app.cam.right, len(hit) * 0.30), mul(app.cam.upv, -len(hit) * 0.26)), mul(app.cam.fwd, len(hit) * 0.12)); app.fx.beams.push({ from, to: mad(hit, ray, a * d.k * 0.5), width: Math.max(px * 9, a * d.k * 0.9), color: [1.0, 0.30, 0.10], power: 1.5 + this.power * 1.5 }); app.fx.glows.push({ at: hit, r: a * d.k * 5, color: mul([1.0, 0.55, 0.25], 1.5 + 2 * this.power), sharp: 5 });
    if (isStar(b)) { sb.flare(b, h.at, dt * 1.6 * this.power); return; } const m = this.matter(b); if (!m) return; const v = vEsc(b), P = this.local(m.D, mad(h.at, ray, -0.2 * R));
    // molten rock is thrown clear like sparks from a torch: back out of the cut and onward the way the beam pushes
    const beam = norm(sub(hit, from)), skim = mad(beam, ray, -dot(beam, ray)), away = norm(add(mul(ray, -0.9), len(skim) > 1e-3 ? mul(norm(skim), 0.42) : [0, 0, 0])), reach = 0.2 * R + 0.10 * R + this.depth;
    // only what the light can reach is touched, so the trench deepens layer by layer until the beam comes out on the other side
    this.op(m.D, { shape: 'beam', soft: 0.6, at: P, axis: ray, length: reach, radius: a * 1.25, toT: molten(b) * lerp(0.8, 1.3, this.power), crack: true, open: true }); this.op(m.D, { shape: 'beam', soft: 0.25, at: P, axis: ray, length: reach, radius: a, open: true, drive: add(m.t.v, mul(away, v * lerp(0.85, 1.5, this.power))), grip: 1 - Math.exp(-dt * lerp(8, 26, this.power)) });
  }
}

export class Slice extends Tool {
  readonly id = 'slice'; push = 0.35; private from: { x: number; y: number } | null = null; private later: { b: Body; n: V3 } | null = null;
  constructor(box: Toolbox) { super(box); this.not = ['star', 'blackhole']; this.settings = [{ kind: 'slider', label: ['Afastar as metades', 'Push the halves apart'], min: 0, max: 1, get: () => this.push, set: (v) => { this.push = v; }, show: (v) => (v < 0.03 ? box.say(['nada', 'not at all']) : v < 0.3 ? box.say(['elas voltam', 'they fall back']) : v < 0.72 ? box.say(['quase escapam', 'they nearly escape']) : box.say(['para sempre', 'for good'])) }]; }
  override down(p: Pointer): boolean { this.p = p; this.from = { x: p.x, y: p.y }; this.held = true; return true; }
  private target(a: { x: number; y: number }, b: { x: number; y: number }): Body | null {
    let best: Body | null = null, s = 0; for (const o of this.app.world.bodies) { if (!o.alive || o.leaving || o.presence < 0.5) continue; const q = this.app.project(o); if (!q.front) continue; const dx = b.x - a.x, dy = b.y - a.y, l = Math.max(Math.hypot(dx, dy), 1e-3), t = clamp(((q.x - a.x) * dx + (q.y - a.y) * dy) / (l * l), 0, 1), d = Math.hypot(a.x + dx * t - q.x, a.y + dy * t - q.y); if (d < Math.max(q.r * 0.96, 9) && q.r > s) { s = q.r; best = o; } } return best;
  }
  override up(p: Pointer) {
    const a = this.from; this.from = null; this.held = false; if (!a) return; let e = { x: p.x, y: p.y }; if (Math.hypot(p.x - a.x, p.y - a.y) < 10) { a.y -= 40; e = { x: p.x + 22, y: p.y + 40 }; } // a click cuts too, a little askew
    const b = this.target(a, e); if (!b) return; if (!this.can(b)) { this.box.refuse(p, b); return; } const n = norm(cross(this.app.ray(a.x, a.y), this.app.ray(e.x, e.y)));
    if (this.size(b) < 60) { this.app.selected = b.uid; this.app.cam.flyTo(b, { time: 1.6 }); const c = this.app.cam; this.later = { b, n: [dot(n, c.right), dot(n, c.upv), 0] }; } else this.cut(b, n, this.app.camPos);
  }
  private cut(b: Body, n: V3, through: V3 | null) {
    const { app, sb } = this, m = this.matter(b); if (!m) return; const d = app.scale.drawn.get(b)!, off = clamp(through ? dot(sub(through, d.x), n) / d.k : 0, -0.93 * b.radius, 0.93 * b.radius), at = mad(m.t.c, n, off), v = vEsc(b) * 1.35 * Math.pow(this.push, 1.25); sb.matter.cut(m.D, at, n);
    this.op(m.D, { shape: 'side', at, axis: n, radius: b.radius * 0.05, heat: warmth(b) * 0.05, crack: true }); this.op(m.D, { shape: 'side', at, axis: n, radius: 0, out: v }); sb.attend(b, 7, 3.6); app.selected = b.uid;
  }
  override cancel() { this.from = null; super.cancel(); }
  override frame() {
    const { app, box } = this, p = this.p; if (this.later && app.cam.mode !== 'flight') { const l = this.later, c = app.cam; this.later = null; if (l.b.alive) this.cut(l.b, norm(add(mul(c.right, l.n[0]), mul(c.upv, l.n[1]))), null); } if (!p) return;
    if (!this.from) { const h = app.pick(p.x, p.y, 0); if (h && this.can(h)) { const d = app.scale.drawn.get(h)!; box.lines.push(this.aim.circle(sub(d.x, app.camPos), d.R * 1.06, app.cam.fwd, BRASS, 1.3, 0.12)); } return; }
    const b = this.target(this.from, p), a = app.cam.anchor && app.scale.drawn.get(app.cam.anchor), d = b && app.scale.drawn.get(b), z: V3 = d ? mad(sub(d.x, app.camPos), app.cam.fwd, -d.R * 1.05) : a ? sub(a.x, app.camPos) : mul(app.cam.fwd, 30); box.lines.push(this.aim.segment(this.aim.facing(this.from.x, this.from.y, z), this.aim.facing(p.x, p.y, z), b ? HOT : BRASS, 2.2));
    if (d) { const n = norm(cross(app.ray(this.from.x, this.from.y), app.ray(p.x, p.y))), o = dot(sub(app.camPos, d.x), n), r2 = d.R * d.R - o * o; if (r2 > 0) box.lines.push(this.aim.circle(mad(sub(d.x, app.camPos), n, o), Math.sqrt(r2) * 1.01, n, HOT, 1.6)); }
  }
}

export class Bomb extends SpotTool {
  readonly id = 'bomb'; deep = false; protected override readonly tapFor = 0; protected override pace = 5; private charge = 0;
  constructor(box: Toolbox) { super(box); this.not = ['blackhole']; this.settings = [{ kind: 'seg', label: ['Onde', 'Where'], options: [{ label: ['Na superfície', 'At the surface'], value: false }, { label: ['No núcleo', 'In the core'], value: true }], get: () => this.deep, set: (v: never) => { this.deep = v; } }]; }
  protected override reach(h: Hit) { return h.body.radius * lerp(0.10, 0.34, this.charge); }
  protected override start() { this.charge = 0.08; }
  protected work(h: Hit, dt: number) {
    this.charge = Math.min(1, this.charge + dt / 2.0); const { app } = this, d = app.scale.drawn.get(h.body)!, c = sub(d.x, app.camPos), beat = 0.75 + 0.25 * Math.sin(this.time * (8 + 26 * this.charge)); if (this.p) this.box.readout = { x: this.p.x, y: this.p.y, text: `${Math.round(this.charge * 100)}%` };
    if (this.deep) app.fx.glows.push({ at: mad(c, app.cam.fwd, -d.R * 1.05), r: d.R * lerp(0.2, 1.1, this.charge), color: mul([1.0, 0.35, 0.10], 0.25 * beat + 0.8 * this.charge), sharp: 2 }); else app.fx.glows.push({ at: mad(add(c, mul(sub(h.at, h.body.pos), d.k)), h.n, d.R * 0.02), r: d.R * lerp(0.10, 0.45, this.charge), color: mul([1.0, 0.52, 0.20], 0.6 * beat + 1.4 * this.charge), sharp: 4 }); this.sb.hold(h.body);
  }
  protected override end() { if (this.spot) this.detonate(this.spot, this.charge); this.charge = 0; }
  /** Energy is measured against what holds the target together: a full charge in the core takes a world apart. */
  private detonate(h: Hit, c: number) {
    const b = h.body, { sb } = this; if (!b.alive) return; sb.flash(b, this.deep ? [0, 0, 0] : sub(h.at, b.pos), b.radius * lerp(0.5, 1.5, c), [1.0, 0.74, 0.46], 3 + 4 * c, 0.8); const r3 = (): V3 => [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]; if (isStar(b)) { for (let i = 0; i < 3 + 5 * c; i++) sb.flare(b, add(h.at, mul(r3(), b.radius * 0.8)), 0.8 + 2 * c); const n = h.n; sb.things.ripple(b, mul(n, b.radius), 0.4 + 0.6 * c); sb.things.tear(b, mul(n, b.radius * 1.14), mul(norm(add(n, mul(r3(), 0.3))), vEsc(b) * lerp(0.55, 1.25, c)), b.radius * lerp(0.10, 0.20, c), b.mass * 2e-5 * (0.2 + c), Math.round(lerp(2500, 7000, c)), 1.5); sb.attend(b, 9, 1.6); return; }
    const m = this.matter(b); if (!m) return; const R = b.radius, r = R * (this.deep ? lerp(0.20, 0.44, c) : lerp(0.13, 0.36, c)), E = binding(b) * c * c * (this.deep ? 3.0 : 0.05), mass = Math.max(1e-12, b.mass * Math.min(0.6, (r / R) ** 3 * (this.deep ? 2.1 : 0.5))), v = Math.min(6 * vEsc(b), Math.sqrt((2 * E * 0.62) / mass)), P = this.deep ? m.t.c : this.local(m.D, mad(h.at, h.n, -0.32 * r));
    this.op(m.D, { shape: 'ball', soft: 1, at: P, radius: r * 1.5, out: v, heat: Math.min(60, (this.deep ? 0.18 : 0.05) * E / mass + warmth(b) * (0.12 + 0.25 * c)), crack: true }); sb.attend(b, 8, this.deep ? 4.5 : 5.5);
  }
}

export class Hole extends Tool {
  readonly id = 'hole'; mass = 0.40;
  static of(v: number) { return EARTH_MASS * Math.pow((30 * SUN_MASS) / EARTH_MASS, v); }
  words: (m: number) => string = () => '';
  constructor(box: Toolbox) { super(box); this.settings = [{ kind: 'slider', label: ['Massa', 'Mass'], min: 0, max: 1, get: () => this.mass, set: (v) => { this.mass = v; }, show: (v) => this.words(Hole.of(v)) }]; }
  private place(p: Pointer): V3 { const { app } = this, a = app.cam.anchor && app.scale.drawn.get(app.cam.anchor); return a ? this.aim.level(p.x, p.y, sub(a.x, app.camPos)) : mul(app.ray(p.x, p.y), 60); }
  override down(p: Pointer): boolean {
    this.p = p; const { app, sb } = this, h = app.pick(p.x, p.y, 12); if (h?.kind === 'blackhole') { sb.remove(h); return true; } const M = Hole.of(this.mass); let q = this.place(p);
    if (h) { const d = app.scale.drawn.get(h)!, c = sub(d.x, app.camPos), o = sub(q, c), R = d.R * 3.2; if (len(o) < R) q = add(c, mul(len(o) > 1e-9 ? norm(o) : app.cam.right, R)); }
    const w = app.world, at = w.bodies.length ? this.aim.truth(q) : add(w.origin, add(q, app.camPos)), host = w.bodies.filter((b) => b.alive).sort((a, b) => b.mass / dist(b.pos, at) ** 3 - a.mass / dist(a.pos, at) ** 3)[0], b = sb.make('blackhole', at, host ? host.vel : [0, 0, 0]); if (host && host.kind !== 'star' && dist(host.pos, at) < 40 * host.radius) { const r = sub(at, host.pos), t = cross([0, 0, 1], r); if (len(t) > 1e-6) b.vel = mad(host.vel, norm(t), 0.42 * Math.sqrt((G * app.nbody.gravity * (M + host.mass)) / len(r))); } b.mass = M; // a slight drift past its neighbour: what it tears off winds up instead of dropping straight in
    b.radius = sb.holeRadius(M); sb.place(b); app.clock.paused = false; app.selected = b.uid; sb.near(b);
    if (!w.bodies.some((o) => o !== b && o.alive)) { app.cam.anchor = b; app.cam.offset = mul(q, -1); app.cam.mode = 'orbit'; app.cam.up = app.cam.upv; } return true;
  }
  override up() {}
  override frame() {
    const p = this.p, { app, box } = this; if (!p || !app.input.overScene) return; const h = app.pick(p.x, p.y, 12), q = this.place(p); if (h?.kind === 'blackhole') { const d = app.scale.drawn.get(h)!; box.lines.push(this.aim.circle(sub(d.x, app.camPos), d.R * 1.6, app.cam.fwd, HOT, 2)); return; }
    const r = Math.max(this.sb.holeRadius(Hole.of(this.mass)), len(q) * 0.010); box.lines.push(this.aim.circle(q, r, app.cam.fwd, BRASS, 1.8), this.aim.circle(q, r * 2.6, [0, 0, 1], IVORY, 1.1, 0.12));
  }
}

// ==================================================================== transform
export class Mass extends Tool {
  readonly id = 'mass'; private m0 = 1; private r0 = 1; private of: Body | null = null; m = 0; r = 0; onPick: (() => void) | null = null; words: { mass(m: number): string; size(r: number): string } = { mass: () => '', size: () => '' };
  constructor(box: Toolbox) { super(box); this.settings = [{ kind: 'slider', label: ['Massa', 'Mass'], min: -1, max: 1, get: () => this.m, set: (v) => { this.m = v; this.apply(); }, show: () => (this.of ? this.words.mass(this.of.mass) : '–'), live: true }, { kind: 'slider', label: ['Tamanho', 'Size'], min: -1, max: 1, get: () => this.r, set: (v) => { this.r = v; this.apply(); }, show: () => (this.of ? this.words.size(this.of.radius) : '–'), live: true }]; }
  override enter() { this.take(this.app.world.byUid(this.app.selected) ?? null); }
  private take(b: Body | null) { if (b === this.of) return; this.of = b; this.m = this.r = 0; if (b) { this.m0 = b.mass; this.r0 = b.radius; } this.onPick?.(); }
  override down(p: Pointer): boolean { const b = this.app.pick(p.x, p.y, 20); if (!b) return false; this.app.selected = b.uid; this.take(b); return true; }
  override up() {}
  private apply() { const b = this.of; if (!b || !b.alive) return; this.sb.resize(b, (this.m0 * Math.pow(30, this.m)) / b.mass, b.kind === 'blackhole' ? 1 : (this.r0 * Math.pow(3, this.r)) / b.radius); }
  override frame() { const b = this.of; if (!b || !b.alive) { if (b) this.take(null); return; } const d = this.app.scale.drawn.get(b); if (d) this.box.lines.push(this.aim.circle(sub(d.x, this.app.camPos), d.R * 1.14, this.app.cam.fwd, BRASS, 1.5, 0.12)); }
}

export class Heat extends SpotTool {
  readonly id = 'heat'; power = 0.55; area = 0.45; protected override pace = 3.4;
  constructor(box: Toolbox) {
    super(box); this.not = ['blackhole']; const pc = (v: number) => `${Math.round(v * 100)}%`;
    this.settings = [{ kind: 'slider', label: ['Intensidade', 'Intensity'], min: 0.1, max: 1, get: () => this.power, set: (v) => { this.power = v; }, show: pc }, { kind: 'slider', label: ['Área', 'Area'], min: 0.1, max: 1, get: () => this.area, set: (v) => { this.area = v; }, show: pc }];
  }
  protected override reach(h: Hit) { return h.body.radius * lerp(0.2, 1.1, this.area); }
  protected work(h: Hit, dt: number) {
    const b = h.body, p = this.p, cold = !!p && (p.shift || p.alt), { sb, app } = this, d = app.scale.drawn.get(b)!, at = add(sub(d.x, app.camPos), mul(sub(h.at, b.pos), d.k)); if (isStar(b)) { if (!cold) sb.flare(b, h.at, dt * this.power); return; }
    app.fx.glows.push({ at: mad(at, h.n, d.R * 0.05), r: this.reach(h) * d.k * 1.3, color: cold ? mul([0.35, 0.65, 1.0], 0.10 * this.power) : mul([1.0, 0.45, 0.15], 0.16 * this.power), sharp: 1.2 });
    if (cold) { // a whole world frosts over; matter that has been hot loses its heat
      b.frost = Math.min(1, b.frost + dt * 0.45 * this.power); sb.hold(b); if (b.matter === null && b.rest === null) return; const m = this.matter(b); if (m) this.op(m.D, { shape: 'ball', soft: 0.8, at: this.local(m.D, h.at), radius: this.reach(h) * 1.1, cool: Math.min(0.9, dt * 2.4 * this.power) }); return;
    }
    if (b.frost > 0.02) { b.frost = Math.max(0, b.frost - dt * 0.9 * this.power); if (b.frost > 0.3) return; } const m = this.matter(b); if (m) this.op(m.D, { shape: 'ball', soft: 0.85, at: this.local(m.D, h.at), radius: this.reach(h), heat: dt * this.power * warmth(b) * 0.95 });
    // melt, then vapour: what boils at the surface leaves for good
    if (m) this.op(m.D, { shape: 'ball', soft: 0.7, at: this.local(m.D, h.at), radius: this.reach(h) * 0.95, open: true, boiling: true, drive: add(m.t.v, mul(h.n, vEsc(b) * 1.15)), grip: 1 - Math.exp(-dt * 2.4 * this.power) });
  }
}

export class Material extends Tool {
  readonly id = 'material'; what: Mat = Mat.Lava;
  constructor(box: Toolbox) { super(box); this.not = ['star', 'blackhole']; this.settings = [{ kind: 'seg', label: ['Transformar em', 'Turn it into'], options: [{ label: ['Rocha', 'Rock'], value: Mat.Rock }, { label: ['Ferro', 'Iron'], value: Mat.Iron }, { label: ['Gelo', 'Ice'], value: Mat.Ice }, { label: ['Lava', 'Lava'], value: Mat.Lava }, { label: ['Gás', 'Gas'], value: Mat.Gas }], get: () => this.what, set: (v: never) => { this.what = v; } }]; }
  override down(p: Pointer): boolean { const b = this.app.pick(p.x, p.y, 20); if (!b) return false; if (!this.can(b)) { this.box.refuse(p, b); return true; } this.app.selected = b.uid; if (this.size(b) < 34) this.app.cam.flyTo(b, { time: 1.6 }); this.sb.remake(b, this.what); return true; }
  override up() {}
  override frame() { const p = this.p; if (!p) return; const b = this.app.pick(p.x, p.y, 12); if (!b || !this.can(b)) return; const d = this.app.scale.drawn.get(b)!; this.box.lines.push(this.aim.circle(sub(d.x, this.app.camPos), d.R * 1.1, this.app.cam.fwd, BRASS, 1.7)); }
}

export class Clone extends Tool {
  readonly id = 'clone'; private src: Body | null = null; private b: Body | null = null; private seen: V3 = [0, 0, 0]; private was = false;
  override down(p: Pointer): boolean { this.p = p; const b = this.app.pick(p.x, p.y, 22); if (!b) return false; this.src = b; this.held = true; if (b.matter !== null) this.sb.matter.pin(b, this.app.world); return true; }
  override move(p: Pointer) { this.p = p; if (this.src && !this.b && p.moved && !(this.src.matter !== null && this.src.matter >= 0)) { this.was = this.app.clock.paused; this.app.clock.paused = true; const d = this.app.scale.drawn.get(this.src)!; this.seen = sub(d.x, this.app.camPos); const c = this.sb.copy(this.src); if (!c) { this.app.clock.paused = this.was; this.src = null; return; } c.grabbed = true; this.b = c; this.app.selected = c.uid; } }
  override up() {
    const b = this.b, s = this.src; this.held = false; this.src = this.b = null; if (s) this.sb.matter.unpin(s); if (!b || !s) return; b.grabbed = false; this.app.clock.paused = this.was; const r = sub(b.pos, s.pos), d = len(r), sum = (s.radius + b.radius) * 1.7; if (d < sum) b.pos = mad(s.pos, d > 1e-6 ? norm(r) : this.app.cam.right, sum);
    const h = this.app.world.hostOf({ pos: b.pos, mass: b.mass * 0.99, uid: b.uid }); if (h) this.sb.pair(b, h); else b.vel = [...s.vel] as V3;
  }
  override cancel() { if (this.b) { this.sb.remove(this.b); this.app.clock.paused = this.was; } if (this.src) this.sb.matter.unpin(this.src); this.b = this.src = null; super.cancel(); }
  override frame() {
    const p = this.p, { app } = this; if (!p) return; if (this.b) { this.seen = this.aim.level(p.x, p.y, this.seen); this.b.pos = this.aim.truth(this.seen, this.b.radius, app.scale.drawn.get(this.b)?.R ?? this.b.radius); app.scale.pin(this.b, add(this.seen, app.camPos)); return; }
    const b = this.src ?? app.pick(p.x, p.y, 14); if (b) { const d = app.scale.drawn.get(b); if (!d) return; const c = sub(d.x, app.camPos); this.box.lines.push(this.aim.circle(c, d.R * 1.08, app.cam.fwd, BRASS, 1.6), this.aim.circle(add(c, mul(app.cam.right, d.R * 0.28)), d.R * 1.08, app.cam.fwd, IVORY, 1.1, 0.12)); }
  }
}

// ==================================================================== universe
export class Gravity extends Tool {
  readonly id = 'gravity';
  constructor(box: Toolbox) {
    super(box); this.settings = [
      { kind: 'slider', label: ['Força', 'Strength'], min: 0, max: 1, get: () => Gravity.back(this.app.nbody.gravity), set: (v) => this.sb.setGravity(Gravity.of(v)), show: () => { const g = this.app.nbody.gravity; return g === 1 ? box.say(['normal', 'normal']) : g === 0 ? box.say(['nenhuma', 'none']) : `× ${g < 1 ? g.toFixed(2) : g.toFixed(1)}`; }, live: true },
      { kind: 'button', label: ['Voltar ao normal', 'Back to normal'], quiet: true, run: () => this.sb.setGravity(1), on: () => this.app.nbody.gravity !== 1 },
    ];
  }
  /** The left half of the dial runs from nothing to normal, the right half to ten times normal; the middle clicks into place. */
  static of(v: number) { return Math.abs(v - 0.5) < 0.018 ? 1 : v < 0.5 ? Math.round(v * 200) / 100 : Math.round(Math.pow(10, (v - 0.5) * 2) * 20) / 20; }
  static back(g: number) { return g <= 1 ? g / 2 : 0.5 + Math.log10(g) / 2; }
  override down(): boolean { return false; }
}

export class Supernova extends Tool {
  readonly id = 'supernova';
  override down(p: Pointer): boolean {
    const { app, sb } = this; let b = app.pick(p.x, p.y, 30); if (b && !isStar(b)) b = undefined; if (!b) b = app.world.stars()[0];
    if (!b) { // no star in the scene: it brings one
      const a = app.cam.anchor && app.scale.drawn.get(app.cam.anchor), q = a ? this.aim.level(p.x, p.y, mad(sub(a.x, app.camPos), app.cam.fwd, 9000)) : mul(app.ray(p.x, p.y), 5200), t = app.world.bodies.length ? this.aim.truth(q) : add(app.world.origin, add(q, app.camPos)); b = sb.place(sb.make('star', t, [0, 0, 0]), true); if (!app.world.bodies.some((o) => o !== b && o.alive)) { app.cam.anchor = b; app.cam.offset = mul(q, -1); app.cam.mode = 'orbit'; app.cam.up = app.cam.upv; }
    }
    sb.explode(b); return true;
  }
  override up() {}
  override frame() { const p = this.p, { app } = this; if (!p) return; let b = app.pick(p.x, p.y, 26); if (!b || !isStar(b)) b = app.world.stars()[0]; const d = b && app.scale.drawn.get(b); if (!b || !d) return; this.box.target = b; this.box.lines.push(this.aim.circle(sub(d.x, app.camPos), d.R * 1.35, app.cam.fwd, HOT, 1.9), this.aim.circle(sub(d.x, app.camPos), d.R * 1.6, app.cam.fwd, BRASS, 1.2, 0.12)); }
}

export class Antimatter extends SpotTool {
  readonly id = 'antimatter'; amount = 0.55; protected override readonly tapFor = 0; protected override pace = 3.6;
  constructor(box: Toolbox) { super(box); this.not = ['blackhole']; this.settings = [{ kind: 'slider', label: ['Tamanho do pedaço', 'Size of the piece'], min: 0, max: 1, get: () => this.amount, set: (v) => { this.amount = v; }, show: (v) => (v < 0.25 ? box.say(['uma migalha', 'a crumb']) : v < 0.6 ? box.say(['uma montanha', 'a mountain']) : v < 0.88 ? box.say(['um continente', 'a continent']) : box.say(['uma lua', 'a moon'])) }]; }
  protected override reach(h: Hit) { return h.body.radius * lerp(0.09, 0.32, this.amount); }
  protected override start(h: Hit) { this.sb.drop(h.body, sub(h.at, h.body.pos), h.n, this.amount); }
  protected work() {}
}

/** A way of looking: the body opens along a plane, and the particles' own layers and heat show. */
export class Xray extends Tool {
  readonly id = 'xray'; readonly always = true; body: Body | null = null; n: V3 = [0, 0, 1]; depth = 0; open = 0;
  constructor(box: Toolbox) {
    super(box); this.not = ['blackhole']; this.settings = [
      { kind: 'slider', label: ['Profundidade do corte', 'Depth of the cut'], min: -0.9, max: 0.9, get: () => this.depth, set: (v) => { this.depth = v; }, show: (v) => (Math.abs(v) < 0.04 ? box.say(['pelo centro', 'through the centre']) : `${Math.round((1 - Math.abs(v)) * 100)}%`) },
      { kind: 'button', label: ['Fechar', 'Close it'], quiet: true, run: () => { this.body = null; }, on: () => this.body !== null },
    ];
  }
  override enter() { const b = this.app.world.byUid(this.app.selected); if (b && b.alive && this.can(b) && this.size(b) > 60) this.look(b); }
  override exit() { super.exit(); this.body = null; }
  private look(b: Body) { this.body = b; this.app.selected = b.uid; const c = this.app.cam; this.n = norm(add(add(mul(c.fwd, -0.9), mul(c.right, 0.40)), mul(c.upv, 0.16))); this.depth = 0; this.open = 0; if (!isStar(b)) this.sb.matter.wake([b], looksOf); }
  override down(p: Pointer): boolean { this.p = p; const b = this.app.pick(p.x, p.y, 20); if (!b && !this.body) return false; if (b && !this.can(b)) { this.box.refuse(p, b); return true; } this.held = true; if (b && b !== this.body) { this.look(b); if (this.size(b) < 60) this.app.cam.flyTo(b, { time: 1.6 }); } return true; }
  override move(p: Pointer) { this.p = p; if (!this.held || !this.body || !p.moved) return; const c = this.app.cam; this.n = norm(qRot(qAxis(c.upv, p.dx * 0.008), qRot(qAxis(c.right, p.dy * 0.008), this.n))); }
  override up() { this.held = false; }
  override frame(dt: number) {
    const b = this.body, active = this.box.active === this; if (!b) this.open = 0; else { if (!b.alive || !active) { this.body = null; return; } this.open = Math.min(1, damp(this.open, 1.02, 0.12, dt)); if (!isStar(b) && b.matter === null) this.sb.matter.wake([b], looksOf); const D = this.sb.matter.domainOf(b); if (D) D.touched = 0; } if (!active) return;
    const p = this.p; if (!b && p) { const o = this.app.pick(p.x, p.y, 12); if (o && this.can(o)) { const d = this.app.scale.drawn.get(o)!; this.box.lines.push(this.aim.circle(sub(d.x, this.app.camPos), d.R * 1.08, this.app.cam.fwd, COOL, 1.7)); } }
  }
  /** The plane in drawn space relative to the camera; everything on its side is left out of the picture. */
  plane(star: boolean): [number, number, number, number] | null { const b = this.body, d = b && this.app.scale.drawn.get(b); if (!b || !d || isStar(b) !== star) return null; return [...this.n, dot(sub(d.x, this.app.camPos), this.n) + lerp(1.15, this.depth, smooth(0, 1, this.open)) * d.R]; }
}
void G;
