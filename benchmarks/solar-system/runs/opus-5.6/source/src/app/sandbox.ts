// The sandbox: a copy of the system in which everything obeys gravity and contact, and nothing runs on rails.
import { DEG, type V3, add, clamp, cross, damp, dist, dot, len, lerp, mad, mul, norm, perp, qConj, qRot, smooth, sub } from '../math.ts';
import type { Clump as Found } from '../sim/cluster.worker.ts';
import { SPEC } from '../sim/catalog.ts';
import { G, Mat } from '../sim/materials.ts';
import { type Adrift, type Domain, GONE, Matter, type Raw } from '../sim/matter.ts';
import type { Mover } from '../sim/nbody.ts';
import type { App } from './app.ts';
import { Happenings } from './happenings.ts';
import { looksOf } from './looks.ts';
import type { Cluster } from './scale.ts';
import { Replay } from './replay.ts';
import { type Body, World, newBody, orbitAbout, orbitPoint } from './world.ts';

/** Two bodies on their way to meet, seen from the lighter one. */
export interface Encounter { a: Body; b: Body; r: V3; v: V3; d: number; /** closest approach and speed there, if nothing else interferes */ near: number; speed: number; /** ks until surfaces touch; until the tide of one starts to work on the other */ contact: number; reach: { a: number; b: number }; hits: boolean; /** somebody threw one at the other */ aimed: boolean; /** nobody else can still pull the two far enough off this course */ sure: boolean; /** closest approach if only these two existed */ alone: number }
/** Something worth slowing down for. */
interface Watch { a: Body; b: Body | null; since: number; /** time of the camera when this began: whoever steers after that is left alone */ from: number; hit: boolean; pace: number; dir: V3; user: boolean; calm: number; tool: boolean; /** time is only being held back while something is prepared */ held?: boolean; /** the bodies will miss each other: the view stays where it is */ keep?: boolean; /** never closer than this */ far?: number }

export class Sandbox {
  world: World; private readonly start: World; private readonly original: World;
  encounters: Encounter[] = [];
  watch: Watch | null = null;
  readonly things: Happenings; readonly replay: Replay;
  private weights = new Map<number, number>(); private real = 0;
  /** rings of a scene that has just been set up are simply there; later ones appear softly */
  private settled = true;
  /** anything a tool wants done once per frame, before motion */
  before: ((dt: number) => void)[] = [];

  constructor(readonly app: App, readonly matter: Matter) {
    this.things = new Happenings(this); this.replay = new Replay(app, this, app.recorder); this.original = app.world; this.start = app.world.clone(); this.world = this.start.clone(); this.reset(); this.use(this.world);
    matter.born = (c, D, at) => this.fragment(c, D, at);
    matter.events = {
      gone: (b, taker) => { // whatever is dark or shining close by has taken it
        const into = taker ?? this.world.bodies.filter((o) => o !== b && o.alive && (o.kind === 'blackhole' || o.kind === 'star') && dist(o.pos, b.pos) < 60 * (o.radius + b.radius)).sort((p, q) => dist(p.pos, b.pos) - dist(q.pos, b.pos))[0] ?? null; app.rings.rehost(b, into); if (app.selected === b.uid) app.selected = into?.uid ?? null; if (app.cam.anchor === b && into) { const c = app.cam, small = into.radius > 4.5 * b.radius && into.kind !== 'blackhole', auto = c.auto; c.rebase(into); if (small && c.mode === 'orbit') { const r = (app.scale.drawn.get(into)?.R ?? into.radius) * 3.1; const sun = app.world.bodies.find((x) => x.alive && x.kind === 'star') ?? into, L = norm(sub(sun.pos, into.pos)), hot = this.matter.tracked(into)?.hot ?? [0, 0, 0], h = len(hot) > 0 ? norm(hot) : norm(c.offset); c.flyTo(into, { off: mul(norm(add(add(norm(c.offset), mul(h, 0.9)), mul(L, 1.0))), r), up: [0, 0, 1], time: 3 }); if (auto !== null) c.auto = r; } } if (this.watch?.b === b) this.watch.b = null; if (this.watch?.a === b && into) this.watch.a = into; },
      swallowed: (by, m, energy, dir) => this.swallowed(by, m, energy, dir), born: () => {},
      rested: (b) => { if (b.id !== 'fragment') return; const h = this.world.hostOf(b), o = h && orbitAbout(b, h, app.nbody.gravity); if (h && o && h.kind !== 'star' && o.e < 1 && o.a * (1 - o.e) > 1.1 * h.radius && b.mass > 3e-4 * h.mass) b.id = 'newmoon'; },
    };
  }
  private timers: { t: number; f: () => void }[] = [];
  later(t: number, f: () => void) { this.timers.push({ t, f }); }
  private reset() { this.replay.stop(); this.replay.forget(); this.timers = []; this.things.clear(); this.app.rings.clear(); this.settled = true; this.trip = null; this.flares = []; this.matter.clear(); this.matter.gravity = this.app.nbody.gravity = 1; this.watch = null; this.app.clock.ceiling = Infinity; this.app.clock.floor = 0; this.weights.clear(); }
  /** Swaps the world under the camera without anything moving on screen. */
  use(w: World) { const { app } = this, a = app.cam.anchor, s = app.selected; this.world = w; app.world = w; app.cam.anchor = a ? (w.byUid(a.uid) ?? null) : null; const f = app.cam.flight, twin = (b: Body | null) => (b ? (w.byUid(b.uid) ?? null) : null); if (f) { /* a flight goes on if everything it refers to exists here too */ const to = twin(f.to), from = twin(f.from.anchor); if ((f.to && !to) || (f.from.anchor && !from)) app.cam.flight = null; else { f.to = to; f.from.anchor = from; f.prev = undefined; f.blend = 1; } } if (app.cam.mode === 'flight' && !app.cam.flight) app.cam.mode = app.cam.anchor ? 'orbit' : 'free'; if (s !== null && !w.byUid(s)) app.selected = null; app.scale.drawn.clear(); }
  restart() { const lost = !this.start.byUid(this.app.cam.anchor?.uid ?? -1); this.reset(); this.use(this.start.clone()); if (lost) this.wide(); }
  clear() { this.reset(); const w = new World(); w.jd = this.world.jd; w.time = this.world.time; w.beltGone = true; this.app.selected = null; this.use(w); }
  leave() { this.reset(); this.use(this.original); if (!this.app.cam.anchor) this.app.overview(); }
  /** Puts a new arrangement on the stage. */
  stage(w: World) { this.reset(); this.app.selected = null; this.use(w); }

  private fragment(c: Found, D: Domain, at: V3): Body { const main = D.bodies[0]?.body; return newBody({ id: 'fragment', kind: main?.kind === 'gas' ? 'gas' : 'rock', mass: c.mass, radius: c.radius, pos: add(D.org, at), vel: add(D.vel, c.v as V3), omega: c.w as V3 }); }
  /** Something has fallen into a whole body: a star flashes, a black hole feeds its disc. */
  protected swallowed(by: Body, m: number, _energy: number, dir: V3) {
    if (by.kind === 'blackhole') { by.radius = this.holeRadius(by.mass); const near = this.matter.domains.flatMap((D) => D.bodies)[0]?.body, L = near ? cross(sub(near.pos, by.pos), sub(near.vel, by.vel)) : ([0, 0, 1] as V3); this.things.feed(by, m, len(L) > 0 ? norm(L) : [0, 0, 1]); return; }
    if (by.kind === 'star') { this.things.ripple(by, mul(dir, by.radius), clamp(0.25 + 0.12 * Math.log10(Math.max(m, 1e-9) / 1e-6), 0.1, 0.9)); this.flare(by, add(by.pos, mul(dir, by.radius)), 0.05); if (Math.random() < 0.4) this.things.flash(by, mul(dir, by.radius), by.radius * 0.22, [1.0, 0.9, 0.7], 22, 0.6); }
  }
  /** Far larger than a real one, so that it can be seen, and it swallows at that size too. */
  holeRadius(mass: number) { return 3.2 * Math.pow(mass / 1.989e6, 0.12); }

  // ---------------------------------------------------------------- what is about to happen
  /** Too small to deform what it hits: a flash and a mark are enough. */
  small(b: Body, a: Body) { return (b.kind === 'asteroid' || b.kind === 'comet') && b.radius < 0.045 * a.radius && b.mass < 2e-4 * a.mass; }
  private foresee() {
    const list = this.world.bodies.filter((b) => b.alive && !b.leaving && b.presence > 0.5 && !b.grabbed), out: Encounter[] = [], g = G * this.app.nbody.gravity;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i].mass >= list[j].mass ? list[i] : list[j], b = a === list[i] ? list[j] : list[i]; if (this.small(b, a) || (a.matter !== null && a.matter === b.matter)) continue;
      const r = sub(b.pos, a.pos), v = sub(b.vel, a.vel), d = len(r), sum = a.radius + b.radius, mu = Math.max(1e-12, g * (a.mass + b.mass)), vr = dot(r, v) / d, v2 = dot(v, v); if (vr >= 0) continue;
      // gravity bends the path towards the other body: the orbit of the pair gives the closest approach
      const h = len(cross(r, v)), e = 0.5 * v2 - mu / d, ec = Math.sqrt(Math.max(0, 1 + (2 * e * h * h) / (mu * mu))), T = this.trip, aimed = !!T && ((T.b === b && T.to === a) || (T.b === a && T.to === b)); const dark = b.kind !== 'star' && b.kind !== 'blackhole' && (a.kind === 'star' || a.kind === 'blackhole'), wide = dark ? b.radius * Math.cbrt((a.mass / b.mass) / 0.02) : 0; let near = (h * h) / (mu * (1 + ec)); const alone = near; if (near > Math.max(6.5 * sum, wide) && !aimed) continue;
      const tide = (x: Body, m: number) => (x.kind === 'star' || x.kind === 'blackhole' ? 0 : Math.min(6 * sum, x.radius * Math.cbrt((m / x.mass) / 0.02))), touch = 1.3 * sum, reach = { a: Math.max(touch, tide(a, b.mass)), b: Math.max(touch, tide(b, a.mass)) };
      if (wide) reach.b = Math.max(reach.b, wide); const crosses = !!a.ring && near < a.ring.outer * 1.08 + b.radius; if (near > Math.max(reach.a, reach.b) && !aimed && !crosses) continue;
      const speed = Math.sqrt(Math.max(0, 2 * (e + mu / Math.max(near, sum)))), contact0 = Math.max(0, d - Math.max(sum, near)) / Math.max(0.5 * (speed - vr), 1e-9); let k = 0, contact = contact0; for (const o of list) if (o !== a && o !== b) k = Math.max(k, (g * o.mass) / Math.min(dist(o.pos, a.pos), dist(o.pos, b.pos)) ** 3);
      // two moons may seem to be on course for each other although their planet carries both around: the forecast counts once third bodies no longer matter
      let sure = 0.5 * k * contact * contact * d < 1.5 * sum; if (!sure && aimed) { sure = true; near = Math.min(near, 0.9 * sum); contact = Math.max(T.at - this.world.time, 0.5 * contact0); } // what was thrown on purpose was aimed with everybody's gravity in mind
      out.push({ a, b, r, v, d, near, speed, contact, reach, hits: near < sum * 1.02, sure, aimed, alone });
    }
    this.encounters = out.sort((x, y) => x.contact - y.contact); this.matter.awaited.clear(); for (const e of out) if (e.hits || e.near < 1.5 * (e.a.radius + e.b.radius)) { const t = 9 * Math.sqrt(e.a.radius ** 3 / (G * e.a.mass)); if (e.contact < t) { this.matter.awaited.add(e.a); this.matter.awaited.add(e.b); } }
  }
  private whole(b: Body) { return b.kind !== 'star' && b.kind !== 'blackhole' && b.matter === null; }

  /** Advances everything by up to `want`; returns what was really done. */
  advance(enc: GPUCommandEncoder, want: number, real: number): number {
    const { matter, app } = this, world = this.world; this.real += real; for (const t of [...this.timers]) if (!app.clock.paused && (t.t -= real) <= 0) { this.timers.splice(this.timers.indexOf(t), 1); t.f(); } for (const f of this.before) f(real); if (matter.again.length) matter.wake(matter.again.splice(0).filter((b) => b.alive && b.rest !== null), looksOf); this.foresee();
    for (const f of this.flares) { f.age += real; f.power *= Math.exp(-real * 0.25); } this.flares = this.flares.filter((f) => f.age < 6 && f.b.alive);
    if (this.trip) { const t = this.trip; if (this.watch || app.clock.touched > app.real - (this.real - t.from)) app.clock.floor = 0; if (!t.b.alive || !t.to.alive || world.time > t.until || dist(t.b.pos, t.to.pos) < 1.1 * (t.b.radius + t.to.radius)) { this.trip = null; app.clock.floor = 0; } }
    let dt = want;
    for (const e of this.encounters) {
      const wake: Body[] = [], speed = Math.max(1e-9, -dot(e.r, e.v) / e.d, e.speed * 0.5), move = want * speed * 1.6, big = Math.max(...[e.a, e.b].map((b) => (b.kind === 'star' || b.kind === 'blackhole' ? 0 : b.mass)));
      for (const [x, R, near] of [[e.a, e.reach.a, e.near], [e.b, e.reach.b, e.near]] as [Body, number, number][]) {
        if (!this.whole(x) || near > R) continue; const o = x === e.a ? e.b : e.a, tide = (o.mass / x.mass) * (x.radius / e.d) ** 3; if (e.d - move <= R && (e.d < 1.35 * (e.a.radius + e.b.radius) || tide > 1.8 * x.strain || e.hits)) { if (e.d <= R * 1.02) { wake.push(x); x.strain = tide; } else dt = Math.min(dt, Math.max((e.d - R) / speed, want * 0.02)); }
      }
      if (wake.length) { const D = matter.wake(wake, looksOf, big); if (D && !this.watch) D.stirred = D.stirred || false; }
      if (e.a.matter !== null && e.b.matter !== null && e.a.matter !== e.b.matter && e.d < 1.6 * (e.a.radius + e.b.radius)) matter.wake([e.a, e.b], looksOf);
    }
    dt = Math.min(dt, matter.maxAdvance());
    const was = new Map<Body | Domain | Adrift, { pos: V3; vel: V3 }>(), movers: Mover[] = []; for (const b of world.bodies) { was.set(b, { pos: [...b.pos] as V3, vel: [...b.vel] as V3 }); (b as Mover).held = b.matter !== null || b.grabbed; movers.push(b); }
    for (const D of matter.domains) { was.set(D, { pos: [...D.org] as V3, vel: [...D.vel] as V3 }); movers.push({ pos: D.org, vel: D.vel, mass: 0, radius: 0, alive: true, dom: D.id }); } for (const A of matter.adrift) { was.set(A, { pos: [...A.org] as V3, vel: [...A.vel] as V3 }); movers.push({ pos: A.org, vel: A.vel, mass: 0, radius: 0, alive: true }); }
    const done = dt > 0 ? app.nbody.advance(movers, dt, matter.clumps()) : 0;
    matter.encode(enc, world, was, done, real, 0.02); matter.follow(done); world.time += done; this.beltWatch(); app.rings.sync(world, !this.settled); this.settled = false; app.rings.encode(enc, world, matter, was, done, real, app.nbody.gravity); for (const b of world.bodies) if (b.matter === null && !b.grabbed) world.turn(b, done);
    for (const b of world.bodies) if (b.leaving) b.presence = Math.max(0, b.presence - real * 2.2); else if (b.presence < 1) b.presence = Math.min(1, b.presence + real * 2.8);
    world.bodies = world.bodies.filter((b) => (b.alive && !b.leaving) || b.presence > 0.01);
    this.meetings(); this.things.update(real, done); this.direct(real); return done;
  }
  /** The belt follows the orbit formula until its star changes or something heavy comes by. */
  private beltWatch() {
    const { world, app } = this; if (world.beltGone || app.rings.belt) return; const sun = world.byId('sun'); let upset = !sun || app.nbody.gravity !== 1 || Math.abs(sun.mass / 1.98841e6 - 1) > 0.02; if (sun && !upset) for (const b of world.bodies) if (b !== sun && b.alive && b.mass > 500 && dist(b.pos, sun.pos) < (b.mass > 1e4 ? 12 : 4.2) * 149597.87) { upset = true; break; } if (upset && sun) this.looseBelt(sun);
  }
  looseBelt(sun: Body) { if (this.world.beltGone) return; this.app.rings.wakeBelt(sun, this.app.extras.rocks, this.world.time); this.world.beltGone = true; }
  after() { this.app.rings.after(); this.matter.after(); this.matter.settle(this.world); }

  /** Whole bodies that end up inside each other without ever becoming matter: stars and black holes. */
  private meetings() {
    const list = this.world.bodies.filter((b) => b.alive && !b.leaving && b.matter === null && !b.grabbed);
    for (const a of list) for (const b of list) {
      if (a === b || a.mass < b.mass || !b.alive || !a.alive) continue; const d = dist(a.pos, b.pos), dark = a.kind === 'blackhole' || b.kind === 'blackhole', shine = a.kind === 'star' && b.kind === 'star'; if (!(dark || shine || a.kind === 'star' || this.small(b, a))) continue;
      if (dark && (a.kind === 'star' || b.kind === 'star') && Math.min(a.mass, b.mass) > 0 && (a.kind === 'star' ? b : a).mass > 0.01 * (a.kind === 'star' ? a : b).mass) continue; // a star is drained, not gulped down
      if (d < a.radius * 0.98 + (dark ? 0 : b.radius * 0.3)) this.absorb(a, b);
    }
  }
  /** One body takes another in: mass, momentum and place. */
  absorb(a: Body, b: Body) {
    const m = a.mass + b.mass; a.vel = mul(add(mul(a.vel, a.mass), mul(b.vel, b.mass)), 1 / m); a.pos = mul(add(mul(a.pos, a.mass), mul(b.pos, b.mass)), 1 / m); if (a.kind === 'star' && b.kind === 'star') { a.radius = Math.cbrt(a.radius ** 3 + b.radius ** 3); a.lum += b.lum * 1.4; } a.mass = m; if (a.kind === 'blackhole') { a.radius = this.holeRadius(m); this.things.feed(a, b.mass, [0, 0, 1]); } else if (a.kind === 'star') { const r = sub(b.pos, a.pos), at = mul(len(r) > 0 ? norm(r) : ([0, 0, 1] as V3), a.radius); this.things.flash(a, at, a.radius * (b.kind === 'star' ? 2.5 : 0.5), [1, 0.92, 0.75], 30, 1.2); this.things.ripple(a, at, b.kind === 'star' ? 1 : 0.8); for (let i = 0; i < 3; i++) this.flare(a, add(a.pos, at), 1); }
    this.app.rings.rehost(b, a); b.alive = false; b.leaving = true; b.matter = GONE; if (this.app.selected === b.uid) this.app.selected = a.uid; if (this.app.cam.anchor === b) this.app.cam.rebase(a);
  }
  /** Takes a body off the stage. */
  remove(b: Body) { this.matter.remove(b); b.alive = false; b.leaving = true; if (b.id === 'sun') this.looseBelt(b); if (this.app.selected === b.uid) this.app.selected = null; }

  // ---------------------------------------------------------------- the clock and the camera during an event
  /** Sets a pace for watching something a tool has just done, and keeps its target in view. */
  attend(b: Body, seconds = 5, per = 2.2, held = false) {
    const tau = Math.sqrt(b.radius ** 3 / (G * Math.max(b.mass, 1e-12))), pace = Math.min(3000, (tau * 1000) / per); if (this.watch && this.watch.a === b) { this.watch.calm = Math.min(this.watch.calm, 0); this.watch.pace = this.watch.held && !held ? pace : Math.min(this.watch.pace, pace); this.watch.held = held; this.watch.hit = true; return; }
    this.watch = { a: b, b: null, since: this.real, from: this.app.cam.clock, hit: true, pace, dir: [0, 0, 1], user: false, calm: -seconds, tool: true, held };
  }
  /** A thrown body is on its way: the clock hurries until the meeting comes into view. */
  private trip: { b: Body; to: Body; at: number; until: number; from: number } | null = null;
  journey(b: Body, to: Body, time: number) { this.trip = { b, to, at: this.world.time + time, until: this.world.time + time * 1.06 + 5 * Math.sqrt(to.radius ** 3 / (G * to.mass)), from: this.real }; this.watch = null; this.app.clock.ceiling = Infinity; this.app.clock.floor = Math.min(4e7, (time * 1000) / 3.4); }
  /** This body is on its way to a meeting, or in the middle of one. */
  travelling(b: Body) { const w = this.watch; return this.trip?.b === b || (!!w && !w.tool && (w.a === b || w.b === b)); }
  /** How far the matter around a body has spread: the radius that holds most of what is still near it. */
  /** Where the bulk of a body's matter is, seen from its centre. */
  private extent(b: Body): V3[] { const D = this.matter.domainOf(b); if (!D) return []; const l = D.clumps.map((c) => ({ s: [c.x - b.pos[0], c.y - b.pos[1], c.z - b.pos[2]] as V3, m: c.m })).sort((x, y) => len(x.s) - len(y.s)), M = l.reduce((a, c) => a + c.m, 0); let m = 0; return l.filter((c) => (m += c.m) - c.m < 0.985 * M).map((c) => c.s); }
  private spread(b: Body): number { const D = this.matter.domainOf(b); if (!D || !D.clumps.length) return 0; const l = D.clumps.map((c) => ({ d: Math.hypot(c.x - b.pos[0], c.y - b.pos[1], c.z - b.pos[2]), m: c.m })).sort((x, y) => x.d - y.d), M = l.reduce((a, c) => a + c.m, 0); let s = 0; for (const c of l) { s += c.m; if (s > 0.86 * M) return c.d; } return l[l.length - 1].d; }
  /** A shot has been fired at close range: the pace that lets it arrive within seconds. */
  shot(b: Body, m: Body, time: number) { this.app.clock.ceiling = Infinity; this.app.clock.floor = Math.min(5000, (time * 1000) / 2.6); this.trip = { b: m, to: b, at: this.world.time + time, until: this.world.time + time * 1.2, from: this.real }; if (this.watch) this.watch = null; }
  /** Gas torn from the surface of a star, or light struck from it: only what leaves becomes matter; the star itself stays whole. */
  flares: { b: Body; dir: V3; power: number; age: number; seed: number }[] = [];
  flare(b: Body, at: V3, power: number) { const n = qRot(qConj(b.q), norm(sub(at, b.pos))), f = this.flares.find((x) => x.b === b && dot(x.dir, n) > 0.97 && x.age < 2.5); if (f) { f.power = Math.min(3, f.power + power); f.age = Math.min(f.age, 0.6); } else if (this.flares.length < 10) this.flares.push({ b, dir: n, power: 0.25 + power, age: 0, seed: Math.random() * 40 }); }

  // ---------------------------------------------------------------- making bodies
  /** The velocity of an even circle around a host, in the sense the planets turn. */
  circular(b: { pos: V3; mass: number }, h: Body): V3 { const r = sub(b.pos, h.pos), d = len(r), up: V3 = [0, 0, 1], t = cross(up, r), l = len(t); return d === 0 ? ([...h.vel] as V3) : add(h.vel, mul(l > 1e-6 * d ? mul(t, 1 / l) : perp(r), Math.sqrt((G * this.app.nbody.gravity * (h.mass + b.mass)) / d))); }
  /** Leaves two bodies circling each other. If they are of similar weight both share the motion, and the pair as a whole keeps its own. */
  pair(b: Body, h: Body) { const v = sub(this.circular(b, h), h.vel), f = h.kind === 'star' || h.kind === 'blackhole' ? 0 : b.mass / (b.mass + h.mass); b.vel = mad(h.vel, v, 1 - f); if (f > 0.002) { h.vel = mad(h.vel, v, -f); const D = this.matter.domainOf(h), t = D && this.matter.tracked(h); if (D && t) this.matter.act(D, { shape: 'ball', soft: 0, at: t.c, radius: h.radius * 1.5, axis: norm(v), along: -f * len(v) }); } }
  /** A body from the catalogue at a place. Sizes of nameless things follow the body they are meant for. */
  make(id: string, pos: V3, vel: V3, near?: Body): Body {
    const R = near && near.kind !== 'star' && near.kind !== 'blackhole' ? near.radius : 6.371, base = { pos: [...pos] as V3, vel: [...vel] as V3 }, SUN = 1.98841e6;
    if (id === 'asteroid') { const r = clamp(0.07 * R, 0.02, 0.45); return newBody({ ...base, id, kind: 'asteroid', radius: r, mass: 3.0e-3 * (4 / 3) * Math.PI * r ** 3, layers: [{ mat: Mat.Rock, to: 1 }], thermal: { surface: 0.2, mantle: 0.25, core: 0.3 }, omega: [0.2 / Math.sqrt(r), 0.1, 0.3] }); }
    if (id === 'ironball') { const r = clamp(0.14 * R, 0.05, 3); return newBody({ ...base, id, kind: 'rock', material: Mat.Iron, radius: r, mass: 7.9e-3 * (4 / 3) * Math.PI * r ** 3, layers: [{ mat: Mat.Iron, to: 1 }], thermal: { surface: 0.25, mantle: 0.4, core: 0.6 } }); }
    const star = ({ star: [1, 695.7, 5.77, 1], reddwarf: [0.25, 190, 3.2, 0.02], bluestar: [8, 2600, 21, 900], whitedwarf: [0.6, 9, 14, 0.01], remnant: [0.55, 5, 28, 0.02] } as Record<string, number[]>)[id]; if (star) return newBody({ ...base, id, kind: 'star', mass: star[0] * SUN, radius: star[1], starTemp: star[2], lum: star[3], omega: [0, 0, 0.0029], layers: [{ mat: Mat.Gas, to: 1 }] });
    if (id === 'blackhole') return newBody({ ...base, id, kind: 'blackhole', mass: SUN, radius: this.holeRadius(SUN), layers: [] });
    const s = SPEC.get(id === 'theia' ? 'mars' : id)!, i = this.start.bodies.find((b) => b.id === id), w = (2 * Math.PI) / (s.day * 3.6), q = i?.q ?? ([0, 0, 0, 1] as [number, number, number, number]);
    return newBody({ ...base, id, kind: s.kind, mass: s.GM / 66743, radius: s.R / 1000, polar: s.Rp ?? 1, layers: s.layers, thermal: s.thermal, omega: i ? ([...i.omega] as V3) : [0, 0, w], q: [...q] as [number, number, number, number], seed: i?.seed ?? 3, ring: id === 'saturn' ? { inner: 69.49, outer: 141.04, kind: 0, strength: 1, normal: i?.ring?.normal ?? qRot(q, [0, 0, 1]) } : undefined, lum: s.kind === 'star' ? 1 : 0, starTemp: s.kind === 'star' ? 5.77 : 0 });
  }
  rock(x: V3, v: V3, r: number, near: Body | null) { this.things.rock(x, v, r, near); }
  flash(b: Body, rel: V3, r: number, color: V3, power: number, life: number) { this.things.flash(b, rel, r, color, power, life); }
  drop(b: Body, rel: V3, n: V3, amount: number) { this.things.drop(b, rel, n, amount); }
  explode(b: Body) { this.things.explode(b); this.watch = null; }
  /** Time all but stands still while something is being prepared. */
  hold(b: Body) { this.attend(b, 1.5, 14, true); }
  /** A black hole sets its own pace: how long its nearest neighbour has left. */
  near(b: Body) { const o = this.world.bodies.filter((x) => x !== b && x.alive && x.kind !== 'blackhole').sort((p, q) => dist(p.pos, b.pos) - dist(q.pos, b.pos))[0]; if (!o || dist(o.pos, b.pos) > 400 * Math.max(o.radius, 6)) return; const t = Math.sqrt(dist(o.pos, b.pos) ** 3 / (G * (b.mass + o.mass))), c = this.app.clock; c.rate = Math.min(c.rate, clamp((t * 1000) / 3.2, 4, 3000)); /* there is no time to brake gently */ this.watch = { a: o, b, since: this.real, from: this.app.cam.clock, hit: true, pace: clamp((t * 1000) / 3.2, 4, 3000), dir: [0, 0, 1], user: false, calm: -14, tool: true }; }
  /** What is left of the star circles the hole: seen from a distance that shows the whole disc. */
  after_feast(hole: Body, R: number) { const cam = this.app.cam, free = this.watch && cam.taken < this.watch.from; this.watch = { a: hole, b: null, since: this.real, from: cam.clock, hit: true, pace: 1500, dir: [0, 0, 1], user: false, calm: -8, tool: true }; if (free && cam.mode === 'orbit') cam.auto = R * 3.4; }
  /** A star is being drained: both stay in view, and the pace follows their dance. */
  feast(star: Body, hole: Body) { const { cam } = this.app, r = sub(hole.pos, star.pos), n = norm(r), side = norm(cross([0, 0, 1], n)), dir = norm(add(mul(isFinite(side[0]) && len(side) > 0.1 ? side : perp(n), Math.cos(38 * DEG)), [0, 0, Math.sin(38 * DEG)])), near = Math.max(star.radius * 5.2, len(r) * 1.5), free = cam.taken < cam.clock - 1.2; this.watch = { a: star, b: hole, since: this.real, from: cam.clock, hit: true, pace: 2000, dir, user: false, calm: -10, tool: false, far: star.radius * 3.4 }; if (free) { cam.flyTo(star, { off: mul(dir, near), up: [0, 0, 1], time: 2.2 }); cam.auto = near; } }
  setGravity(g: number) { const was = this.app.nbody.gravity; this.app.nbody.gravity = this.matter.gravity = g; if (was !== g) { const hot = this.matter.resting.filter((r) => r.heat * this.matter.coolingOf(r) > 1.6 && this.app.project(r.body).r > 30).map((r) => r.body).slice(0, 2); if (hot.length) for (const b of hot) this.matter.wake([b], looksOf); for (const D of this.matter.domains) { D.touched = 0; D.calm = 0; } } }
  giveRing(b: Body, inner: number, outer: number, kind: 1 | 2, normal: V3) { b.ring = { inner, outer, kind, strength: 1, normal: [...normal] as V3 }; }
  /** Heavier, lighter, larger, smaller; the body stays round and calm, and carries its scars along. */
  resize(b: Body, km: number, kr: number) { if (Math.abs(km - 1) < 1e-6 && Math.abs(kr - 1) < 1e-6) return; if (b.matter !== null && b.matter >= 0) { this.matter.pin(b, this.world); return; } const R = this.matter.restOf(b); if (R) this.matter.scale(R, km, kr); b.mass *= km; b.radius *= kr; if (b.ring) { b.ring.inner *= kr; b.ring.outer *= kr; } const cam = this.app.cam, d = this.app.scale.drawn.get(b); if (d && cam.anchor === b && cam.mode === 'orbit' && kr > 1) { const want = d.R * kr * 5.4; if (len(cam.offset) < want) cam.auto = want; } if (b.kind === 'star') b.lum *= Math.pow(km, 2.2); if (b.kind === 'blackhole') b.radius = this.holeRadius(b.mass); }
  /** Turns a body into another material. It keeps its size, and its mass follows. */
  remake(b: Body, m: Mat) {
    this.matter.remove(b); b.matter = null; b.alive = true; b.leaving = false; const R = this.matter.restOf(b); if (R) this.matter.forget(R); b.rest = null; const k = Math.min(1, b.radius / 6.4) ** 1.2, rho = ({ [Mat.Rock]: 3.6e-3 * (1 + 0.42 * k), [Mat.Iron]: 7.6e-3 * (1 + 0.65 * k), [Mat.Ice]: 1.0e-3 * (1 + 0.55 * k), [Mat.Lava]: 3.4e-3 * (1 + 0.40 * k), [Mat.Gas]: 1.05e-3 } as Record<number, number>)[m];
    b.material = m; b.heat = 0; b.frost = 0; b.mass = rho * (4 / 3) * Math.PI * b.radius ** 3; b.kind = m === Mat.Gas ? 'gas' : m === Mat.Ice ? 'ice' : 'rock'; this.things.flash(b, [0, 0, 0], b.radius * 2.6, [1.0, 0.85, 0.65], 1.6, 0.7);
  }
  /** An exact copy, scars, heat and spin included. */
  copy(b: Body): Body | null { const c = newBody({ ...b, uid: undefined as never, pos: [...b.pos] as V3, vel: [...b.vel] as V3, q: [...b.q] as Body['q'], omega: [...b.omega] as V3, ring: b.ring && { ...b.ring, normal: [...b.ring.normal] as V3 }, matter: null, rest: null, presence: 1 }); const R = this.matter.restOf(b); if (R && !this.matter.twin(R, c)) return null; this.world.bodies.push(c); return c; }
  /** Brings a body onto the stage. */
  place(b: Body, soft = false) { b.presence = soft ? 0.02 : 1; this.world.bodies.push(b); return b; }
  private direct(real: number) {
    const { app, matter } = this, c = app.clock, cam = app.cam;
    // the next meeting of large bodies, if it is close enough in time to matter at the present pace
    const e = this.encounters.find((x) => x.sure && (x.a.id !== 'fragment' && x.b.id !== 'fragment' && (x.near < 1.9 * (x.a.radius + x.b.radius) || (x.a.ring && x.near < x.a.ring.outer * 1.08)) && x.b.mass > 2e-6 * x.a.mass || (x.a.kind === 'blackhole' && x.b.matter === null))), rate = Math.max(c.rate, c.chosen ?? 0, 600);
    if (e && !this.watch?.hit && e.contact * 1000 < rate * (e.aimed ? 1.0 : 3.2) && !c.paused) {
      const n = len(cross(e.r, e.v)) > 1e-9 * e.d * len(e.v) ? norm(cross(e.r, e.v)) : ([0, 0, 1] as V3), tau = Math.sqrt(Math.max(e.a.radius, e.a.kind === 'blackhole' ? e.near : 0) ** 3 / (G * e.a.mass)), pace = e.a.kind === 'blackhole' ? clamp((tau * 1000) / 1.7, 4, 3000) : (Math.min(tau, (2 * Math.min(e.a.radius, 4 * e.b.radius)) / Math.max(e.speed, 1e-6)) * 1000) / 1.7;
      if (!this.watch || this.watch.a !== e.a || this.watch.b !== e.b) { this.watch = { a: e.a, b: e.b, since: this.real, from: this.app.cam.clock, hit: false, pace, dir: this.angle(e, n), user: this.watch?.user ?? false, calm: 0, tool: false, keep: !e.hits }; if (!this.watch.user) this.frame(e); } else this.watch.pace = pace;
    }
    const w = this.watch, P = this.things.pace; if (P !== null) { c.ceiling = P; c.floor = P * 0.98; this.lead([0, 0], real); return; } if (!w) { if (!this.trip) c.floor = 0; c.ceiling = Infinity; this.lead([0, 0], real); return; }
    if (c.touched > w.since + app.real - this.real) w.user = true; // the person has set a speed of their own
    if (!w.hit) {
      if (!w.b || !w.a.alive || !w.b.alive) { w.hit = true; w.b = null; } else {
        const x = this.encounters.find((q) => q.a === w.a && q.b === w.b), d = dist(w.a.pos, w.b.pos), sum = w.a.radius + w.b.radius; if (d < 1.05 * sum || w.a.matter !== null && w.a.matter === w.b.matter && d < 1.1 * sum) w.hit = true; else if (!x && d > 2.2 * sum) { this.watch = null; c.ceiling = Infinity; c.floor = 0; return; } // passed by
        if (!w.user) { // the pace shrinks with the time that is left: quickly while the bodies are far apart, gently over the last widths
          c.ceiling = Math.max(w.pace, ((x?.contact ?? 0) * 1000) / lerp(0.42, 1.3, smooth(50, 9, d / sum))); c.floor = x?.aimed || c.chosen === null ? c.ceiling * 0.98 : 0; } else c.floor = 0;
      }
    }
    if (w.hit) {
      const hole = [w.a, w.b].find((x) => x?.kind === 'blackhole'), prey = hole === w.a ? w.b : w.a; if (hole?.alive && prey?.alive) w.pace = clamp((Math.sqrt(dist(hole.pos, prey.pos) ** 3 / (G * hole.mass)) * 1000) / 2.4, 4, 3000); // what is falling sets the pace, faster and faster
      c.floor = 0; const D = matter.domainOf(w.a) ?? matter.domains[0], stir = D ? Math.max(0, ...D.bodies.map((t) => t.stir / Math.sqrt((2 * G * Math.max(t.mass, 1e-12)) / Math.max(t.R, 1e-9)))) : 0; w.calm += D && stir > 0.12 ? -Math.min(w.calm > 0 ? w.calm : 0, real * 2) : real;
      if (!w.user) c.ceiling = w.pace * lerp(1, 9, smooth(0.0, 9, w.calm)) * (D ? 1 : 1 + 40 * smooth(1, 6, w.calm)); if (w.calm > (D ? 22 : 7)) { this.watch = null; c.ceiling = Infinity; }
    }
    // both bodies stay in the frame while they approach; afterwards the view opens a little for the debris
    const S = cam.mode === 'orbit' && cam.auto !== null ? cam : null, tiny = !!w.b && !w.tool && !w.keep && w.a.radius > 4.5 * w.b.radius && w.a.kind !== 'blackhole' && w.a.kind !== 'star';
    if (S && tiny && w.b!.alive) { /* a small world meets a giant: go to where it happens */
      const A = app.scale.drawn.get(w.a), B = app.scale.drawn.get(w.b!), d = dist(w.a.pos, w.b!.pos); if (cam.anchor === w.b) { cam.auto = damp(cam.auto!, 13 * w.b!.radius * (B?.k ?? 1), 1.2, real); this.lead([0, 0.05], real); return; }
      if (A && B && !w.hit && d < 2.4 * (w.a.radius + w.b!.radius) && cam.taken < w.from) { const n = norm(sub(B.x, A.x)); cam.flyTo(w.b!, { off: mul(norm(add(mul(n, 0.62), mul(w.dir, 0.78))), 15 * B.R), up: [0, 0, 1], time: 2.6 }); cam.auto = 15 * B.R; return; }
    }
    if (S && w.keep && !w.hit) this.lead([0, 0], real); else if (S && !w.tool) {
      const A = app.scale.drawn.get(w.a), B = w.b ? app.scale.drawn.get(w.b) : undefined, together = !!w.b && w.b.alive && dist(w.a.pos, w.b.pos) < 13 * (w.a.radius + w.b.radius); if (A && B && (!w.hit || together)) { /* both of them, also when they part again */ const f = this.fit([{ s: [0, 0, 0], r: A.R }, { s: sub(B.x, A.x), r: B.R }]); cam.auto = Math.max(A.R * 5.2, w.far ?? 0, f.D); this.lead(f.lead, real); }
      else { if (A) cam.auto = damp(cam.auto!, Math.min(Math.max(A.R * 7.4, this.spread(w.a) * A.k * 3.3), 34 * w.a.radius * A.k), 1.6, real); this.lead([0, 0], real); }
    } else if (!(w.tool && w.b?.kind === 'blackhole' && w.b.alive && cam.anchor === w.a && cam.taken < w.from)) this.lead([0, 0], real);
    // a tool may scatter its target: the view steps back far enough to see it, unless somebody is steering
    if (w.tool && cam.mode === 'orbit' && cam.anchor === w.a && cam.taken < w.from) {
      const A = app.scale.drawn.get(w.a), H = w.b?.kind === 'blackhole' && w.b.alive ? app.scale.drawn.get(w.b) : undefined, wide = Math.max(this.spread(w.a), w.a.radius); let need = A ? Math.min(wide * A.k * 2.9, 30 * w.a.radius * A.k) : 0;
      if (A && H) { // stand behind the planet and a little to the side, so that the black hole is in the picture too, and swing around with them
        const s = sub(H.x, A.x), far = len(s), u = mul(s, 1 / far), D = len(cam.offset), o = mul(cam.offset, 1 / D), th = 37 * DEG, side = norm(add(mad(o, u, -dot(o, u)), [0, 0, 0.05])), goal = add(mul(u, -Math.cos(th)), mul(side, Math.sin(th))), k = smooth(1500, 900, far) * smooth(5, 14, far / A.R); need = Math.max(need, Math.min(wide * A.k * 4.6, 60 * w.a.radius * A.k), far < D * 1.6 ? far * 1.25 : 0, A.R * 8 * k);
        if (k > 0) { const f = 1 - Math.exp((-real * k) / 0.2); cam.offset = mul(norm(add(mul(o, 1 - f), mul(goal, f))), D); } const seen = this.fit([{ s: [0, 0, 0], r: A.R }, ...this.extent(w.a).map((c) => ({ s: mul(c, 1.12 * A.k), r: 0.6 * A.R })), ...(far < 14 * A.R ? [{ s, r: 5 * H.R }] : [])], [-0.80 * k * dot(u, cam.right), -0.85 * k * dot(u, cam.upv)]); need = Math.max(need, Math.min(seen.D, 70 * A.R)); this.lead(seen.lead, real);
      }
      if (need > len(cam.offset) * 1.01) cam.auto = need;
    }
  }
  /** From how far some things, given from the anchor on, can all be seen, and where in the frame the anchor then has to be: clear of the toolbar below and the panel
   *  on the right, otherwise in the middle, or as near to `wish` as that allows. */
  private fit(list: { s: V3; r: number }[], wish?: [number, number]): { D: number; lead: [number, number] } {
    const { cam } = this.app, t = Math.tan(cam.fov / 2), w = t * (innerWidth / innerHeight), d = len(cam.offset), o = mul(cam.offset, 1 / d), rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, left = 0.88, right = 0.57, top = 0.90, low = 1 - (2 * (cam.bottomClear + 0.8) * rem) / innerHeight; let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    for (const p of list) { const near = clamp(d / Math.max(d - dot(p.s, o), 1e-9), 0.5, 2.2), a = dot(p.s, cam.right) * near, b = dot(p.s, cam.upv) * near, r = p.r * near; x0 = Math.min(x0, a - r); x1 = Math.max(x1, a + r); y0 = Math.min(y0, b - r); y1 = Math.max(y1, b + r); }
    const D = Math.max((x1 - x0) / ((left + right) * w), (y1 - y0) / ((top + low) * t)) * 1.06, X0 = x0 / (d * w), X1 = x1 / (d * w), Y0 = y0 / (d * t), Y1 = y1 / (d * t), into = (g: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : clamp(g, lo, hi));
    return { D, lead: [into(wish ? wish[0] : -(X0 + X1) / 2, -left - X0, right - X1), into(wish ? wish[1] : 0.06 - (Y0 + Y1) / 2, -low - Y0, top - Y1)] };
  }
  private lead(goal: [number, number], real: number) { const l = this.app.cam.lead; l[0] = damp(l[0], clamp(goal[0], -0.8, 0.8), 0.35, real); l[1] = damp(l[1], clamp(goal[1], -0.8, 0.8), 0.35, real); }
  /** Where to stand: beside the line between the bodies, on the lit side, a little above the plane they move in. */
  private angle(e: Encounter, n: V3): V3 {
    // the line between the bodies turns as they fall together: use the one they will have at contact
    const o = orbitAbout({ pos: e.r, vel: e.v, mass: e.b.mass }, { pos: [0, 0, 0], vel: [0, 0, 0], mass: e.a.mass }, this.app.nbody.gravity), rc = Math.max(e.a.radius + e.b.radius, e.near); let s = norm(e.r);
    if (e.alone > 1.6 * (e.a.radius + e.b.radius) && e.aimed) s = norm(mul(e.v, -1)); /* still far out, where others bend its path: it will arrive from where it is coming */ else if (o && o.e > 1e-3) { const c = clamp((o.a * (1 - o.e * o.e) / rc - 1) / o.e, -1, 1), p = orbitPoint(o, [0, 0, 0], -Math.acos(c)); if (isFinite(p[0])) s = norm(add(mul(norm(p), 0.8), mul(s, 0.2))); }
    const up: V3 = n[2] >= 0 ? n : mul(n, -1); let side = norm(cross(up, s)), sun: V3 | null = null, best = 0; for (const b of this.world.bodies) if (b.kind === 'star' && b.alive && b !== e.a) { const f = b.lum / dist(b.pos, e.a.pos) ** 2; if (f > best) { best = f; sun = norm(sub(b.pos, e.a.pos)); } }
    if (!isFinite(side[0])) side = perp(s); const from = norm(sub(this.app.cam.position(), this.app.scale.drawn.get(e.a)?.x ?? [0, 0, 0])); if (dot(side, sun ?? from) < 0) side = mul(side, -1); return norm(add(mul(side, Math.cos(34 * DEG)), mul(up, Math.sin(34 * DEG))));
  }
  private frame(e: Encounter) {
    const cam = this.app.cam, w = this.watch!, near = Math.max(e.a.radius * 5.2, Math.min(e.d, 7 * (e.a.radius + e.b.radius)) * 1.5); if (cam.taken > cam.clock - 1.2 && cam.anchor === e.a && len(cam.offset) < 14 * e.a.radius) return; // someone is already looking
    cam.flyTo(e.a, { off: mul(w.dir, near), up: [0, 0, 1], time: 2.4 }); cam.auto = near;
  }

  // ---------------------------------------------------------------- opening a scene
  private stand(a: Body, dir: V3, near: number) { const { cam, clock, scale } = this.app; clock.paused = false; clock.chosen = null; clock.touched = -1e9; cam.flight = null; cam.mode = 'orbit'; cam.isOverview = false; cam.anchor = a; cam.up = [0, 0, 1]; cam.shift = [0, 0]; cam.lead = [0, 0]; cam.offset = mul(dir, near); cam.auto = near; cam.taken = -1e9; scale.w = 0; this.app.selected = a.uid; }
  /** The camera is already in place and the clock runs at the pace of the meeting. Returns the direction the scene is seen from. */
  film(a: Body, b: Body | null, time: number, near = 0, dir?: V3): V3 {
    let d: V3 = dir ?? norm([-0.55, -0.62, 0.52]); if (b) { this.trip = { b, to: a, at: this.world.time + time, until: this.world.time + time * 1.2, from: this.real }; this.foresee(); const e = this.encounters.find((x) => x.a === a && x.b === b); if (e) { const n = len(cross(e.r, e.v)) > 1e-9 * e.d * len(e.v) ? norm(cross(e.r, e.v)) : ([0, 0, 1] as V3); d = dir ?? this.angle(e, n); near = near || Math.max(a.radius * 5.2, e.d * 1.5); this.watch = { a, b, since: this.real, from: this.app.cam.clock, hit: false, pace: 400, dir: d, user: false, calm: 0, tool: false }; this.app.clock.rate = Math.max(300, (time * 1000) / 1.3); } }
    this.stand(a, d, near || a.radius * 6); return d;
  }
  /** A planet on its way past a black hole: the view stays with the planet, the pace follows the time it has left. */
  fall(e: Body, hole: Body, dir: V3, near: number) { this.stand(e, dir, near); this.near(hole); }
  /** Something crosses the rings of a planet. */
  pass(a: Body, b: Body, time: number, dir: V3) { this.watch = { a, b, since: this.real, from: this.app.cam.clock, hit: false, pace: 900, dir, user: false, calm: 0, tool: false, keep: true }; this.app.clock.rate = Math.max(200, (time * 1000) / 3); this.trip = { b, to: a, at: this.world.time + time, until: this.world.time + time * 1.15, from: this.real }; this.app.clock.floor = Math.min(4000, (time * 1000) / 3); }
  wide() { const { cam, clock, scale } = this.app; clock.paused = false; clock.chosen = null; clock.touched = -1e9; scale.w = 1; cam.anchor = cam.overviewAnchor(); cam.flight = null; cam.mode = 'orbit'; cam.up = [0, 0, 1]; cam.shift = [0, 0]; cam.auto = null; cam.isOverview = true; const az = -1.9, D = cam.overviewDistance(az), p = 25 * DEG; cam.offset = [Math.cos(az) * Math.cos(p) * D, Math.sin(az) * Math.cos(p) * D, Math.sin(p) * D]; }
  /** A body made of a heap of particles somebody has laid out. */
  shape(b: Body, raw: Raw) { const D = this.matter.open([...b.pos] as V3, [...b.vel] as V3, b.radius, 1); this.matter.adopt(D, b); this.matter.paint(D, b, raw, [0, 0, 0]); }

  /** Bodies that share one factor of enlargement, eased so that nothing jumps. */
  clusters(dt: number): Cluster[] {
    const out: Cluster[] = [], seen = new Set<number>();
    const push = (main: Body, members: Body[], extent: number) => { seen.add(main.uid); const w = Math.min(1, (this.weights.get(main.uid) ?? 0) + dt * 0.9); this.weights.set(main.uid, w); out.push({ main, members: new Set([main, ...members]), extent, weight: smooth(0, 1, w) }); };
    for (const D of this.matter.domains) if (D.bodies.length) { const m = D.bodies[0].body, near = this.world.bodies.filter((b) => b.alive && dist(b.pos, m.pos) < 12 * m.radius); push(m, [...D.bodies.map((t) => t.body), ...near], Math.max(6 * m.radius, ...D.bodies.map((t) => dist(t.body.pos, m.pos) + t.R))); }
    for (const A of this.matter.adrift) if (A.near?.alive && !seen.has(A.near.uid)) push(A.near, this.world.bodies.filter((b) => b.alive && dist(b.pos, A.near!.pos) < 14 * A.near!.radius), 10 * A.near.radius);
    for (const e of this.encounters) if (e.sure && (e.near < 1.6 * (e.a.radius + e.b.radius) || (e.a.ring && e.near < e.a.ring.outer * 1.08)) && e.d < 60 * (e.a.radius + e.b.radius) && !seen.has(e.a.uid)) push(e.a, [e.b], e.d + e.b.radius);
    for (const [k, w] of this.weights) if (!seen.has(k)) { const m = this.world.byUid(k), x = w - dt * 0.7; if (!m || x <= 0) this.weights.delete(k); else { this.weights.set(k, x); out.push({ main: m, members: new Set([m]), extent: 6 * m.radius, weight: smooth(0, 1, x) }); } } return out;
  }
}
