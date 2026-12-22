// The sandbox: an exact copy of the observatory in which every body moves only by
// the gravity of all the others. When large bodies are about to touch, or one is
// being pulled apart, they are handed to the particle simulation; when the matter
// calms it comes back as whole bodies.

import { type V3, add, sub, mul, addScaled, len, dot, norm, cross, dist, qMul, qFromAxis, qNorm, qRotate, clamp } from '../core/math';
import { G, poleFrame } from '../world/ephemeris';
import { World, makeBody, type Body } from '../world/world';
import type { BodyDef } from '../world/catalog';
import { NBody, periapsis, type Mover } from './nbody';
import type { Matter, Cluster } from './matter';
import { Extras } from './extras';
import { captureRadius } from './catalogue';

interface State {
  id: string;
  def: BodyDef;
  mass: number;
  radius: number;
  pos: V3;
  vel: V3;
  orientation: [number, number, number, number];
  omega: V3;
  fragment: boolean;
}

/** A moment worth showing: a flash of light at a place. */
export interface Flash {
  pos: V3;
  /** Metres. */
  radius: number;
  strength: number;
  age: number;
  life: number;
}

/** Two bodies heading for each other. */
export interface Encounter {
  big: Body;
  small: Body;
  /** Simulated seconds until they touch (an upper estimate). */
  time: number;
}

export interface Plan {
  span: number;
  steps: number;
  dt: number;
}

export const isCompact = (b: Body): boolean => b.def.kind === 'star' || b.def.kind === 'blackhole';

/** Radius below which a body is too small to make a visible wound. */
const TINY = 9e4;

/** A moment the clock lingers on: from `at`, for `hold` simulated seconds, at `rate`. */
interface Watch {
  at: number;
  hold: number;
  rate: number;
}

/** A small piece born of a collision: it never slows the clock on its own. */
const debris = (a: Body, b: Body): boolean => a.id.startsWith('fragment-') && a.mass < 0.05 * b.mass;

export class Sandbox {
  readonly world = new World(false);
  private nbody = new NBody();
  private initial: State[] = [];
  /** The gravity dial: 0, 1 (normal) or up to 10. */
  gravity = 1;
  flashes: Flash[] = [];
  /** Bumped whenever bodies appear, vanish or change nature. */
  revision = 0;
  /** Bodies thrown by hand or launched: the clock hurries for them. */
  readonly thrown = new WeakSet<Body>();
  /** Counts the viewer's throws, so the camera knows when there is something new to follow. */
  throws = 0;

  markThrown(b: Body): void {
    this.thrown.add(b);
    this.throws++;
  }
  readonly extras: Extras;
  /** Where a physical point is drawn (set by the app, which owns the camera). */
  mapPoint: (p: V3) => V3 = (p) => p;
  private feed = new Map<number, number>();
  private dtReal = 1 / 60;
  /** Mass each star had before a black hole began to drain it. */
  private drained = new Map<Body, { mass: number; radius: number }>();
  private watches = new Map<string, Watch>();
  /** Pairs of large bodies touching right now, and worlds already inside a black hole's tide. */
  private touching = new Set<string>();
  /** Simulated time reached by the last advance. */
  now = 0;

  constructor(readonly matter: Matter) {
    this.world.onRails = false;
    matter.onChange = () => this.revision++;
    this.extras = new Extras(this);
  }

  // ------------------------------------------------------------ lifecycle
  /** Copies the observatory exactly as it is now. */
  enter(source: World): void {
    const states: State[] = source.bodies.map((b) => ({
      id: b.id,
      def: b.def,
      mass: b.mass,
      radius: b.radius,
      pos: [...b.pos],
      vel: [...b.vel],
      orientation: [...b.orientation],
      omega: mul(qRotate(b.frame, [0, 0, 1]), b.spinRate),
      fragment: false,
    }));
    this.initial = states;
    this.load(states);
  }

  /** Back to the copy made on entering. */
  restart(): void {
    this.load(this.initial);
  }

  private load(states: State[]): void {
    this.matter.clear();
    this.world.clear();
    this.forgetEffects();
    for (const s of states) this.spawn(s);
    this.gravity = 1;
    this.revision++;
  }

  private forgetEffects(): void {
    this.flashes = [];
    this.extras.clear();
    this.feed.clear();
    this.drained.clear();
    this.watches.clear();
    this.touching.clear();
  }

  flash(pos: V3, radius: number, strength: number, life: number): void {
    if (this.flashes.length > 40) this.flashes.shift();
    this.flashes.push({ pos, radius, strength, age: 0, life });
  }

  /** How busily a black hole is swallowing, 0 to 1. */
  feeding(b: Body): number {
    return this.feed.get(b.uid) ?? 0;
  }

  private spawn(s: State): Body {
    const b = makeBody(s.def, s.id);
    b.mass = s.mass;
    b.radius = s.radius;
    b.pos = [...s.pos];
    b.vel = [...s.vel];
    b.orientation = [...s.orientation];
    b.frame = [...s.orientation];
    b.spin = 0;
    b.omega = [...s.omega];
    b.spinRate = len(s.omega);
    b.fragment = s.fragment;
    b.drawn = s.radius;
    return this.world.add(b);
  }

  /** Adds a body to the scene (tools and scenarios). */
  insert(def: BodyDef, pos: V3, vel: V3, opts: { mass?: number; radius?: number; omega?: V3; orientation?: [number, number, number, number]; id?: string } = {}): Body {
    const spinRate = (def.rotation[3] * Math.PI) / 180 / 86400;
    // new worlds stand with their real tilt
    const orientation = opts.orientation ?? poleFrame(def.rotation[0], def.rotation[1]);
    const b = this.spawn({
      id: opts.id ?? def.id,
      def,
      mass: opts.mass ?? def.mass,
      radius: opts.radius ?? def.radius,
      pos,
      vel,
      orientation,
      omega: opts.omega ?? mul(qRotate(orientation, [0, 0, 1]), spinRate),
      fragment: true,
    });
    this.revision++;
    return b;
  }

  remove(b: Body): void {
    this.matter.forget(b);
    this.world.remove(b);
    this.revision++;
  }

  clearAll(): void {
    this.matter.clear();
    this.world.clear();
    this.forgetEffects();
    this.gravity = 1;
    this.revision++;
  }

  // ------------------------------------------------------------ who becomes particles
  /** What two bodies need right now, if anything. */
  private assess(a: Body, b: Body): { bodies: Body[] } | { merge: [Body, Body] } | { swallow: [Body, Body] } | null {
    if (a.hidden || b.hidden) return null;
    const ca = this.matter.clusterOf(a), cb = this.matter.clusterOf(b);
    if (ca && ca === cb) return null;
    const [small, big] = a.mass <= b.mass ? [a, b] : [b, a];
    const d = dist(a.pos, b.pos);
    const sum = a.radius + b.radius;
    // tides reach much further than contact, around a black hole above all
    const roche = 1.6 * small.radius * Math.cbrt(big.mass / Math.max(small.mass, 1));
    if (d > Math.max(30 * sum, roche)) return null;
    if (isCompact(a) && isCompact(b)) {
      // a black hole draws a star apart before it swallows the core
      const hole = a.def.kind === 'blackhole' ? a : b.def.kind === 'blackhole' ? b : null;
      const star = hole === a ? b : a;
      if (hole && star.def.kind === 'star') return d < 0.35 * (hole.radius + star.radius) ? { merge: [hole, star] } : null;
      return d < 0.8 * sum ? { merge: [big, small] } : null;
    }

    const r = sub(b.pos, a.pos), v = sub(b.vel, a.vel);
    const approaching = dot(r, v) < 0;
    let hit = d < 1.08 * sum;
    if (!hit && approaching) {
      const lead = clamp(len(v) * 2500, 3 * sum, 12 * sum);
      if (d < lead && periapsis(a, b, this.gravity) < 1.1 * sum) hit = true;
    }
    // close enough to be pulled apart by the other's tide
    const frozen = this.matter.isFrozen(small);
    const tidal = small.radius > TINY && this.gravity > 0 && d < roche * (frozen ? 0.85 : 1) && !isCompact(small);
    if (!hit && !tidal) return null;

    // a small rock leaves nothing but a flash
    const tiny = isCompact(small) ? null : small.radius < TINY && !small.matter ? small : null;
    if (tiny) return hit && d < 1.02 * sum ? { swallow: [big, tiny] } : null;

    // stars and black holes stay whole; what meets them comes apart
    if (isCompact(a) || isCompact(b)) {
      const other = isCompact(a) ? b : a;
      return this.matter.clusterOf(other) ? null : { bodies: [other] };
    }
    // a tide alone only troubles the smaller body, unless the two are alike
    if (!hit && big.mass > 5 * small.mass) return ca || cb ? { bodies: [small, big] } : { bodies: [small] };
    return { bodies: [small, big] };
  }

  private encounters(): void {
    const list = this.world.bodies;
    const todo: NonNullable<ReturnType<Sandbox['assess']>>[] = [];
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const need = this.assess(list[i], list[j]);
        if (need) todo.push(need);
      }
    }
    for (const need of todo) {
      if ('merge' in need) this.mergeCompact(...need.merge);
      else if ('swallow' in need) this.swallow(...need.swallow);
      else {
        const bodies = need.bodies.filter((b) => b.alive);
        if (bodies.length && !(bodies.length === 1 && this.matter.clusterOf(bodies[0]))) this.matter.engage(bodies, this.world, this.gravity);
      }
    }
  }

  private urgent(): boolean {
    const list = this.world.bodies;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) if (this.assess(list[i], list[j])) return true;
    }
    return false;
  }

  private mergeCompact(big: Body, small: Body): void {
    if (!big.alive || !small.alive) return;
    this.drained.delete(small);
    const m = big.mass + small.mass;
    big.pos = mul(add(mul(big.pos, big.mass), mul(small.pos, small.mass)), 1 / m);
    big.vel = mul(add(mul(big.vel, big.mass), mul(small.vel, small.mass)), 1 / m);
    big.radius = big.def.kind === 'blackhole' ? captureRadius(m) : big.radius * (m / big.mass) ** 0.8;
    big.mass = m;
    this.flash(small.pos, big.radius * 3, 3, 2.4);
    this.remove(small);
  }

  private swallow(big: Body, small: Body): void {
    if (!big.alive || !small.alive) return;
    const m = big.mass + small.mass;
    big.vel = mul(add(mul(big.vel, big.mass), mul(small.vel, small.mass)), 1 / m);
    big.mass = m;
    const out = norm(sub(small.pos, big.pos));
    this.flash(addScaled(big.pos, out, big.radius * 1.005), Math.max(small.radius * 30, big.radius * 0.07), 1.4, 1.6);
    if (big.def.kind === 'star') this.extras.addRipple(big, out);
    this.remove(small);
  }

  // ------------------------------------------------------------ motion
  /**
   * Moves everything by up to `requested` simulated seconds. Returns how far it
   * got and the particle steps that must be encoded to match.
   */
  advance(requested: number, time: number): Plan {
    if (requested <= 0) {
      this.matter.placeMembers(time);
      this.extras.advance(0, this.dtReal);
      return { span: 0, steps: 0, dt: 0 };
    }
    this.encounters();
    let plan = this.matter.plan(requested);
    const held = new Set<Body>();
    for (const c of this.matter.clusters) for (const m of c.members) held.add(m);
    const movers: Mover[] = [...this.world.bodies.filter((b) => !held.has(b)), ...this.matter.clusters];
    // stop as soon as something needs the particles, so nothing passes through
    const done = this.nbody.advance(movers, plan.span, this.gravity, 6000, () => this.urgent());
    if (done < plan.span * 0.999) plan = this.matter.plan(done);
    this.matter.placeMembers(time + done);
    for (const b of this.world.bodies) {
      if (held.has(b)) continue;
      const w = len(b.omega);
      if (w <= 0) continue;
      b.orientation = qNorm(qMul(qFromAxis(mul(b.omega, 1 / w), (w * done) % (2 * Math.PI)), b.orientation));
      b.frame = b.orientation;
      b.spinRate = w;
    }
    this.drain(done);
    this.now = time + done;
    this.extras.advance(done, this.dtReal);
    this.observe();
    return { ...plan, span: done };
  }

  // ------------------------------------------------------------ moments worth watching
  /** Asks the clock to show what has just started at a speed worth watching. */
  linger(key: string, hold: number, rate: number): void {
    this.watches.set(key, { at: this.now, hold, rate });
  }

  /** The pace a collision between these two should unfold at, about 5 contact times in 7 s. */
  private impactRate(a: Body, b: Body): { tau: number; rate: number } {
    const sum = a.radius + b.radius;
    const d = Math.max(dist(a.pos, b.pos), sum);
    const v = sub(b.vel, a.vel);
    const speed = Math.sqrt(Math.max(dot(v, v) + 2 * G * this.gravity * (a.mass + b.mass) * (1 / sum - 1 / d), 9e6));
    const tau = sum / speed;
    return { tau, rate: clamp((5 * tau) / 7, 90, 900) };
  }

  /** Notes when large bodies first touch, or a world first feels a black hole's tide. */
  private observe(): void {
    const list = this.world.bodies;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.hidden) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.hidden) continue;
        const key = a.uid < b.uid ? `${a.uid}:${b.uid}` : `${b.uid}:${a.uid}`;
        const hole = a.def.kind === 'blackhole' ? a : b.def.kind === 'blackhole' ? b : null;
        if (hole) {
          const world = hole === a ? b : a;
          if (isCompact(world) || world.radius < TINY || debris(world, hole)) continue;
          const Rt = world.radius * Math.cbrt(hole.mass / Math.max(world.mass, 1));
          if (dist(a.pos, b.pos) > 1.6 * Rt || this.touching.has(key)) continue;
          this.touching.add(key);
          const t = Math.sqrt(Rt ** 3 / (G * Math.max(this.gravity, 0.1) * hole.mass));
          this.linger(key, 3 * t, clamp(t / 4, 90, 400));
          continue;
        }
        if (a.radius < 7e5 || b.radius < 7e5 || (isCompact(a) && isCompact(b)) || debris(a, b) || debris(b, a)) continue;
        const sum = a.radius + b.radius;
        const d = dist(a.pos, b.pos);
        const was = this.touching.has(key);
        if (!was && d < 1.03 * sum) {
          this.touching.add(key);
          const { tau, rate } = this.impactRate(a, b);
          this.linger(key, 6 * tau, rate);
        } else if (was && d > 1.3 * sum) this.touching.delete(key);
      }
    }
  }

  /** The rate the freshest moments ask for, easing back up as they pass. */
  private watchRate(): number {
    let best = Infinity;
    for (const [key, w] of this.watches) {
      const age = this.now - w.at;
      if (age < w.hold) best = Math.min(best, w.rate);
      else if (age < 3 * w.hold) best = Math.min(best, w.rate * 40 ** ((age - w.hold) / (2 * w.hold)));
      else this.watches.delete(key);
    }
    return best;
  }

  /** A world on its way into a black hole's tide: ease down as it gets there. */
  private tidalApproach(): number {
    let best = Infinity;
    const list = this.world.bodies;
    for (const hole of list) {
      if (hole.def.kind !== 'blackhole' || hole.hidden) continue;
      for (const b of list) {
        if (b === hole || b.hidden || isCompact(b) || b.radius < TINY || debris(b, hole)) continue;
        const r = sub(b.pos, hole.pos), v = sub(b.vel, hole.vel);
        const rv = dot(r, v);
        if (rv >= 0) continue;
        const d = len(r);
        const Rt = 1.6 * b.radius * Math.cbrt(hole.mass / Math.max(b.mass, 1));
        if (d < Rt || periapsis(hole, b, this.gravity) > Rt) continue;
        const time = (d - Rt) / Math.max(-rv / d, 1);
        if (time > (this.thrown.has(b) ? 4e7 : 2e4)) continue;
        best = Math.min(best, Math.max(150, time / 2.5));
      }
    }
    return best;
  }

  /** Stars close to a black hole lose gas to it in a bright stream. */
  private drain(span: number): void {
    if (span <= 0) return;
    const holes = this.world.bodies.filter((b) => b.def.kind === 'blackhole');
    if (!holes.length) return;
    for (const star of [...this.world.bodies]) {
      if (star.def.kind !== 'star' || !star.alive) continue;
      for (const hole of holes) {
        const d = dist(star.pos, hole.pos);
        const tidal = star.radius * Math.cbrt(hole.mass / star.mass) * 1.7 + hole.radius;
        if (d > tidal) continue;
        const was = this.drained.get(star) ?? { mass: star.mass, radius: star.radius };
        this.drained.set(star, was);
        const closeness = clamp(1.4 - d / tidal, 0.15, 1);
        const dm = Math.min(star.mass, was.mass * closeness * (span / 9000));
        const m = hole.mass + dm;
        hole.vel = mul(addScaled(mul(hole.vel, hole.mass), star.vel, dm), 1 / m);
        hole.mass = m;
        hole.radius = captureRadius(m);
        star.mass -= dm;
        star.radius = was.radius * Math.max(0.2, star.mass / was.mass) ** 0.8;
        this.feed.set(hole.uid, 1);
        const toHole = norm(sub(hole.pos, star.pos));
        const side = norm(cross(toHole, [0, 0, 1]));
        const rel = sub(hole.vel, star.vel);
        for (let i = 0; i < 6; i++) {
          const jitter = () => (Math.random() - 0.5) * star.radius * 0.35;
          const p: V3 = [star.pos[0] + toHole[0] * star.radius + jitter(), star.pos[1] + toHole[1] * star.radius + jitter(), star.pos[2] + toHole[2] * star.radius + jitter() * 0.3];
          const speed = Math.sqrt((G * this.gravity * hole.mass) / Math.max(d, 1)) * 0.6;
          this.extras.addEmber(p, [star.vel[0] + rel[0] * 0.2 + side[0] * speed * (0.7 + 0.5 * Math.random()), star.vel[1] + rel[1] * 0.2 + side[1] * speed * (0.7 + 0.5 * Math.random()), star.vel[2] + side[2] * speed]);
        }
        if (star.mass < was.mass * 0.06) {
          this.flash(star.pos, star.radius * 4, 2, 2);
          hole.mass += star.mass;
          this.drained.delete(star);
          this.remove(star);
          break;
        }
      }
    }
  }

  /** Mass and momentum swallowed by stars and black holes from the particles. */
  private absorb(): void {
    for (const a of this.matter.absorbed) {
      const b = this.world.bodies.find((x) => x.uid === a.uid);
      if (!b || !isCompact(b) || a.mass <= 0) continue;
      const m = b.mass + a.mass;
      // where it came from, as far as its momentum can tell
      const incoming = norm(sub(mul(a.momentum, 1 / a.mass), b.vel));
      b.vel = mul(addScaled(a.momentum, b.vel, b.mass), 1 / m);
      if (b.def.kind === 'blackhole') {
        b.radius = captureRadius(m);
        this.feed.set(b.uid, Math.min(1, (this.feed.get(b.uid) ?? 0) + a.mass / 2e21));
      } else {
        b.radius *= (m / b.mass) ** 0.8;
        if (a.mass > 1e19) this.extras.addRipple(b, mul(incoming, -1));
      }
      b.mass = m;
    }
    this.matter.absorbed = [];
  }

  tick(dtReal: number): void {
    this.dtReal = dtReal;
    this.absorb();
    for (const [uid, v] of this.feed) this.feed.set(uid, v * Math.exp(-dtReal * 0.5));
    for (const f of this.flashes) f.age += dtReal;
    this.flashes = this.flashes.filter((f) => f.age < f.life);
  }

  // ------------------------------------------------------------ what is coming
  /** The soonest collision between large bodies, if one is on its way. */
  forecast(): Encounter | null {
    let best: Encounter | null = null;
    const list = this.world.bodies;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.hidden || a.radius < 7e5) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.hidden || b.radius < 7e5) continue;
        const r = sub(b.pos, a.pos), v = sub(b.vel, a.vel);
        const rv = dot(r, v);
        if (rv >= 0) continue;
        const d = len(r);
        const sum = a.radius + b.radius;
        if (debris(a, b) && !this.thrown.has(a)) continue;
        if (debris(b, a) && !this.thrown.has(b)) continue;
        const closing = -rv / Math.max(d, 1);
        const time = Math.max(0, d - sum) / Math.max(closing, 1);
        if (best && time >= best.time) continue;
        if (periapsis(a, b, this.gravity) > 1.02 * sum) continue;
        const [small, big] = a.mass <= b.mass ? [a, b] : [b, a];
        // natural far-off meetings are left alone; thrown bodies are hurried along
        if (time > (this.thrown.has(a) || this.thrown.has(b) ? 4e7 : 2e4)) continue;
        best = { big, small, time };
      }
    }
    return best;
  }

  /** The pace the current events ask for, or null when nothing is going on. */
  pace(forecast: Encounter | null): number | null {
    const busy = this.matter.busy;
    // a supernova's shell takes some seconds to cross the inner planets
    if (this.extras.busy) return 2600;
    if (this.extras.blobs.length) return 450;
    const watch = this.watchRate();
    if (forecast && forecast.time > 0) {
      // a throw across the system arrives within a few seconds, then eases in
      const thrown = this.thrown.has(forecast.big) || this.thrown.has(forecast.small);
      const floor = this.impactRate(forecast.big, forecast.small).rate;
      const approach = thrown ? (forecast.time > 3e4 ? forecast.time / 0.6 : Math.max(floor, forecast.time / 1.2)) : Math.max(floor, forecast.time / 3);
      return Math.min(approach, watch, busy ? 1e9 : Infinity);
    }
    const tidal = this.tidalApproach();
    if (tidal < Infinity) return Math.min(tidal, watch);
    // while matter is in motion, run it as fast as the solver can, once the moment has passed
    if (busy) return Math.min(watch, 1e9);
    return watch < Infinity ? watch : null;
  }

  // ------------------------------------------------------------ drawing
  /**
   * Draws each cluster's bodies with one shared enlargement about its main body,
   * so that particles and whole bodies line up.
   */
  share(): void {
    for (const c of this.matter.clusters) {
      const primary = this.primaryOf(c);
      if (!primary) continue;
      const f = primary.factor;
      for (const m of c.members) {
        if (m === primary) continue;
        m.dpos = add(primary.dpos, mul(sub(m.pos, primary.pos), f));
        m.factor = f;
        m.drawn = m.radius * f;
      }
    }
  }

  private primaryOf(c: Cluster): Body | null {
    let best: Body | null = null;
    for (const m of c.members) if (!best || m.mass > best.mass) best = m;
    return best;
  }

  /** Where a cluster's frame origin is drawn, and at what enlargement. */
  private display(c: Cluster): { at: V3; scale: number } {
    const primary = this.primaryOf(c);
    if (!primary) return { at: this.mapPoint(c.pos), scale: 1 };
    return { at: add(primary.dpos, mul(sub(c.pos, primary.pos), primary.factor)), scale: primary.factor };
  }

  present(camera: V3, time: number): void {
    this.matter.present(this.world, camera, time, (c) => this.display(c));
  }

  /** Where each live cluster is drawn (for picking loose matter). */
  displayOf = (c: Cluster): { at: V3; scale: number } => this.display(c);
}
