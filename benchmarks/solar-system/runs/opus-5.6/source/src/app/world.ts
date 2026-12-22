// The state of the universe as whole bodies: real masses, radii, positions and velocities in doubles.
import { type BodyKind, type InitialBody, SPEC, solarSystemAt } from '../sim/catalog.ts';
import { G } from '../sim/materials.ts';
import type { Layer, ThermalSpec } from '../sim/profile.ts';
import { type Q4, type V3, add, cross, dist, len, mul, norm, qAxis, qMul, qNorm, sub } from '../math.ts';
import type { Mover } from '../sim/nbody.ts';

export interface RingSystem { inner: number; outer: number; kind: 0 | 1 | 2; strength: number; normal: V3 }

export interface Body extends Mover {
  uid: number;
  id: string; // catalogue id, decides name and look
  kind: BodyKind;
  pos: V3; vel: V3;
  q: Q4; omega: V3;
  /** 0..1, eased when a body is born or taken away so that nothing around it jumps */
  presence: number; leaving: boolean;
  ring?: RingSystem;
  layers: Layer[]; thermal: ThermalSpec;
  polar: number;
  seed: number;
  /** what a tool changed: material override, warmth, frost */
  material: number | null;
  heat: number; frost: number;
  /** luminosity relative to the Sun, for stars */
  lum: number; starTemp: number;
  /** pixels owned by particles: the calm drawing is hidden while matter stands in for it */
  matter: number | null;
  /** a scarred body at rest: the store of the particles it is made of */
  rest: number | null;
  /** in someone's hand: gravity does not move it */
  grabbed: boolean;
  /** the tide it had already endured when it last came to rest */
  strain: number;
}

let nextUid = 1;
export function makeBody(i: InitialBody): Body {
  const s = i.spec;
  return {
    uid: nextUid++, id: s.id, kind: s.kind, mass: i.mass, radius: i.radius, pos: [...i.pos] as V3, vel: [...i.vel] as V3, q: i.q, omega: i.omega, alive: true, presence: 1, leaving: false,
    ring: s.id === 'saturn' ? { inner: 69.49, outer: 141.04, kind: 0, strength: 1, normal: norm(i.omega) } : undefined,
    layers: s.layers, thermal: s.thermal, polar: s.Rp ?? 1, seed: (s.id.charCodeAt(0) * 13 + s.id.charCodeAt(1) * 7) % 97, material: null, heat: 0, frost: 0,
    lum: s.kind === 'star' ? 1 : 0, starTemp: s.kind === 'star' ? 5.77 : 0, matter: null, rest: null, grabbed: false, strain: 0,
  };
}

/** A body that is not in the catalogue of the running system: fragments, placed bodies, new worlds. */
export function newBody(o: Partial<Body> & { id: string; kind: BodyKind; mass: number; radius: number; pos: V3; vel: V3 }): Body {
  const uid = nextUid++; return { q: [0, 0, 0, 1], omega: [0, 0, 0], alive: true, presence: 1, leaving: false, layers: [{ mat: 1, to: 0.5 }, { mat: 0, to: 1 }], thermal: { surface: 0.28, mantle: 1.3, core: 3 }, polar: 1, seed: (nextUid * 7) % 97, material: null, heat: 0, frost: 0, lum: 0, starTemp: 0, matter: null, rest: null, grabbed: false, strain: 0, ...o, uid };
}

export class World {
  bodies: Body[] = [];
  /** simulated time since the start, ks */
  time = 0;
  jd = 0;
  /** fixed inertial point the overview is compressed about; it never depends on what exists */
  origin: V3 = [0, 0, 0];
  /** the belt population leaves with the star that held it */
  beltGone = false;

  static solarSystem(jd: number): World {
    const w = new World(); w.jd = jd; w.bodies = solarSystemAt(jd).map(makeBody); return w;
  }
  clone(): World {
    const w = new World(); w.time = this.time; w.jd = this.jd; w.beltGone = this.beltGone; w.origin = [...this.origin] as V3;
    w.bodies = this.bodies.filter((b) => b.alive && !b.leaving).map((b) => ({ ...b, pos: [...b.pos] as V3, vel: [...b.vel] as V3, q: [...b.q] as Q4, omega: [...b.omega] as V3, ring: b.ring && { ...b.ring, normal: [...b.ring.normal] as V3 } }));
    return w;
  }
  byId(id: string) { return this.bodies.find((b) => b.id === id && b.alive); }
  byUid(uid: number | null) { return uid === null ? undefined : this.bodies.find((b) => b.uid === uid); }
  stars() { return this.bodies.filter((b) => b.kind === 'star' && b.alive); }

  /** Rotation is integrated from the real spin; nothing about it is decided by the drawing. */
  spin(dt: number) {
    for (const b of this.bodies) this.turn(b, dt);
  }
  turn(b: Body, dt: number) { const w = len(b.omega); if (w === 0 || dt === 0) return; b.q = qNorm(qMul(qAxis(mul(b.omega, 1 / w), (w * dt) % (2 * Math.PI)), b.q)); }
  /** The body whose gravity rules the motion at a place: strongest tide wins, which is what a Hill sphere means. */
  hostOf(b: { pos: V3; mass: number; uid?: number }): Body | undefined {
    let best: Body | undefined, bv = 0;
    for (const o of this.bodies) {
      if (o.uid === b.uid || !o.alive || o.leaving || o.mass <= b.mass) continue;
      const d = dist(o.pos, b.pos), v = o.mass / Math.max(d * d * d, 1e-12); if (v > bv) { bv = v; best = o; }
    }
    return best;
  }
}

export interface Orbit { a: number; e: number; p: V3; q: V3; n: V3; b: number; mu: number; nu: number }
/** Osculating orbit of a body about its host: perihelion direction p, in-plane q, normal n. */
export function orbitAbout(b: { pos: V3; vel: V3; mass: number }, h: { pos: V3; vel: V3; mass: number }, gravity = 1): Orbit | null {
  const r = sub(b.pos, h.pos), v = sub(b.vel, h.vel), mu = G * gravity * (b.mass + h.mass), R = len(r), v2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2;
  if (mu <= 0 || R === 0) return null;
  const hv = cross(r, v), hl = len(hv); if (hl === 0) return null;
  const n = mul(hv, 1 / hl), ev = sub(mul(cross(v, hv), 1 / mu), mul(r, 1 / R)), e = len(ev), a = 1 / (2 / R - v2 / mu);
  const p = e > 1e-7 ? mul(ev, 1 / e) : mul(r, 1 / R), q = cross(n, p), x = r[0] * p[0] + r[1] * p[1] + r[2] * p[2], y = r[0] * q[0] + r[1] * q[1] + r[2] * q[2];
  return { a, e, p, q, n, b: a * Math.sqrt(Math.abs(1 - e * e)), mu, nu: Math.atan2(y, x) };
}
export const orbitPoint = (o: Orbit, host: V3, nu: number): V3 => {
  const r = (o.a * (1 - o.e * o.e)) / (1 + o.e * Math.cos(nu)), c = Math.cos(nu) * r, s = Math.sin(nu) * r;
  return add(host, [o.p[0] * c + o.q[0] * s, o.p[1] * c + o.q[1] * s, o.p[2] * c + o.q[2] * s]);
};
export const catalogueRadius = (id: string) => (SPEC.get(id)?.R ?? 1000) * 1e-3;
