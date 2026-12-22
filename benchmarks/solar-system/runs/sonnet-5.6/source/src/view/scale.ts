// The two display scales. Physics stays in true units; this module only decides
// where and how large things are drawn.
//
// Exploration: distances from the origin are compressed logarithmically, moons are
// drawn just outside their enlarged parents, and every enlargement factor depends
// on how close the camera is to that body's system. Where drawn shapes would
// overlap, or bodies are about to touch, they share one factor.

import { type V3, add, sub, mul, len, dist, clamp, smoothstep, lerp3, slerpDir } from '../core/math';
import { AU } from '../world/catalog';
import type { Body, World } from '../world/world';

const K = 1.5e10;
const R1 = 0.2 * AU;
/** Camera distance (in parent radii) under which a system is drawn in true proportion. */
const NEAR_RADII = 12;
const SLOPE = 0.6;
/** Largest apparent radius (radians) that enlargement may give a body. */
const MAX_ANGLE = 0.0092;

export function helio(x: V3): V3 {
  const r = len(x);
  if (r === 0) return [0, 0, 0];
  return mul(x, (K * Math.log(1 + r / R1)) / r);
}

/** Widest-view enlargement of a planet-like body of this radius. */
export const farFactor = (radius: number): number => clamp(19 * (radius / 7e7) ** -0.72, 1, 600);

// Stars: apparent size never grows as the camera backs away (piecewise in log-log).
const STAR_CURVE: [number, number][] = [
  [4e9, 1],
  [2.7e10, 0.45],
  [1.24e11, 1.9],
  [6e11, 2.6],
];
export function starFactor(d: number): number {
  const x = Math.log(Math.max(d, 1));
  if (x <= Math.log(STAR_CURVE[0][0])) return 1;
  for (let i = 1; i < STAR_CURVE.length; i++) {
    const [d0, e0] = STAR_CURVE[i - 1], [d1, e1] = STAR_CURVE[i];
    if (x <= Math.log(d1)) {
      const t = (x - Math.log(d0)) / (Math.log(d1) - Math.log(d0));
      return Math.exp(Math.log(e0) + (Math.log(e1) - Math.log(e0)) * t);
    }
  }
  return STAR_CURVE[STAR_CURVE.length - 1][1];
}

/** 0 when the camera is close (true proportion), 1 in wide views. */
function ramp(d: number, near: number, far: number): number {
  const span = Math.log(far) / SLOPE;
  return smoothstep(0, 1, Math.log(Math.max(d, 1) / near) / Math.max(span, 1e-3));
}

/** Drawn distance of a moon from its parent, in parent radii at the widest view. */
function moonUnits(r: number, ringed: boolean): number {
  const c = (ringed ? 2.3 : 1.35) + 0.35 * Math.log2(Math.max(r, 1));
  // soft minimum of the true and compressed distance, so falling moons stay monotonic
  return (Math.max(r, 1e-6) ** -6 + c ** -6) ** (-1 / 6);
}

function blendRadial(a: V3, b: V3, t: number): V3 {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const la = len(a), lb = len(b);
  if (la < 1 || lb < 1) return lerp3(a, b, t);
  const l = Math.exp(Math.log(la) * (1 - t) + Math.log(lb) * t);
  return mul(slerpDir(mul(a, 1 / la), mul(b, 1 / lb), t), l);
}

/**
 * How far around a body the camera is at counts as its neighbourhood: a black
 * hole is tiny but what it does spans far more.
 */
export const focusRadius = (b: Body): number => (b.def.kind === 'blackhole' ? Math.max(b.radius, 4e7) : b.radius);

export class ScaleSystem {
  /** Current blend towards proportional scale (animated). */
  proportional = 0;
  target = 0;
  private order: Body[] = [];

  update(dt: number): void {
    const k = 1 - Math.exp(-dt * 3.2);
    this.proportional += (this.target - this.proportional) * k;
    if (Math.abs(this.target - this.proportional) < 0.001) this.proportional = this.target;
  }

  compute(world: World, cam: V3, focus: Body | null): void {
    const bodies = world.bodies;
    this.order = bodies.slice().sort((a, b) => b.mass - a.mass);
    const order = this.order;

    // ---- parents (moons): a much heavier non-stellar body nearby
    for (const b of order) {
      b.parentBody = null;
      b.childWeight = 0;
      if (b.def.kind === 'star') continue;
      let best = 0;
      for (const p of order) {
        if (p === b) break;
        if (p.def.kind === 'star' || p.mass < b.mass * 1.2) continue;
        const reach = 5.5 * Math.cbrt(p.mass);
        const d = dist(p.pos, b.pos);
        if (d > 2 * reach) continue;
        const w = (1 - smoothstep(reach, 2 * reach, d)) * smoothstep(1.2, 3, p.mass / b.mass);
        if (w > best) {
          best = w;
          b.parentBody = p;
          b.childWeight = w;
        }
      }
    }

    // ---- closeness ramp per system
    for (const b of order) {
      if (b.parentBody && b.childWeight > 0) continue;
      let d = len(sub(b.dpos, cam));
      for (const c of order) if (c.parentBody === b) d = Math.min(d, len(sub(c.dpos, cam)) + 8 * b.radius);
      b.wide = ramp(d, NEAR_RADII * b.radius, farFactor(b.radius));
    }

    // ---- positions and factors
    for (const b of order) {
      const solo = b.def.kind === 'star';
      let pos = helio(b.pos);
      let factor: number;
      b.capped = 1;
      if (solo) {
        factor = starFactor(len(sub(b.dpos, cam)));
      } else {
        const own = b.parentBody && b.childWeight > 0.999 ? b.parentBody.wide : ramp(len(sub(b.dpos, cam)), NEAR_RADII * b.radius, farFactor(b.radius));
        if (!b.parentBody) factor = Math.pow(farFactor(b.radius), b.wide);
        else factor = Math.pow(farFactor(b.radius), own);
        // enlargement never makes a body loom: its apparent size stops growing
        const limit = Math.max(1, (MAX_ANGLE * len(sub(pos, cam))) / b.radius);
        if (factor > limit) {
          b.capped = limit / factor;
          factor = limit;
        }
      }
      const p = b.parentBody;
      if (p && b.childWeight > 0) {
        const w = p.wide;
        const farP = farFactor(p.radius);
        // moons keep a believable size relative to their parent
        const farM = clamp((0.6 * Math.sqrt(b.radius / p.radius) * p.radius * farP) / b.radius, farP, 600);
        let childFactor = Math.max(1, Math.pow(farM, w) * p.capped);
        const v = sub(b.pos, p.pos);
        const r = len(v);
        const s = r / (p.radius + b.radius);
        childFactor = Math.exp(Math.log(childFactor) + (Math.log(p.factor) - Math.log(childFactor)) * smoothstep(5, 2.2, s));
        const units = moonUnits(r / p.radius, !!p.def.appearance.rings);
        const mapped = r > 0 ? Math.exp(Math.log(r) * (1 - w) + Math.log(Math.max(r, units * p.radius * farP * p.capped)) * w) : 0;
        const childPos = add(p.dpos, r > 0 ? mul(v, mapped / r) : [0, 0, 0]);
        pos = lerp3(pos, childPos, b.childWeight);
        factor = Math.exp(Math.log(factor) + (Math.log(childFactor) - Math.log(factor)) * b.childWeight);
        b.wide = w;
      }
      b.dpos = pos;
      b.factor = factor;
    }

    // ---- overlapping or nearly touching bodies share one factor
    for (let i = 0; i < order.length; i++) {
      const a = order[i];
      for (let j = i + 1; j < order.length; j++) {
        const b = order[j];
        if (b.parentBody === a) continue;
        const trueSep = dist(a.pos, b.pos);
        const s = trueSep / (a.radius + b.radius);
        const drawnSep = dist(a.dpos, b.dpos) / (a.radius * a.factor + b.radius * b.factor);
        const p = Math.max(smoothstep(2.2, 1.3, drawnSep), smoothstep(12, 6, s));
        if (p <= 0) continue;
        const k = Math.min(a.factor, b.factor);
        const ma = a.mass / (a.mass + b.mass), mb = 1 - ma;
        const c = add(mul(a.pos, ma), mul(b.pos, mb));
        const dc = add(mul(a.dpos, ma), mul(b.dpos, mb));
        for (const body of [a, b]) {
          const target = add(dc, mul(sub(body.pos, c), k));
          body.dpos = lerp3(body.dpos, target, p);
          body.factor = Math.exp(Math.log(body.factor) + (Math.log(k) - Math.log(body.factor)) * p);
        }
      }
    }

    // ---- the neighbourhood of the body the camera is at is drawn true to scale
    if (focus && focus.alive) {
      const d = len(sub(focus.dpos, cam));
      const R = focusRadius(focus);
      const q = 1 - smoothstep(Math.log(60 * R), Math.log(600 * R), Math.log(Math.max(d, 1)));
      if (q > 0) {
        for (const b of order) {
          if (b === focus || b.def.kind === 'star') continue;
          const sep = dist(b.pos, focus.pos);
          const w = q * (1 - smoothstep(300 * R, 600 * R, sep));
          if (w <= 0) continue;
          b.dpos = lerp3(b.dpos, add(focus.dpos, sub(b.pos, focus.pos)), w);
          b.factor = Math.pow(b.factor, 1 - w);
        }
      }
    }

    // ---- proportional scale
    const s = this.proportional;
    if (s > 0) {
      const before = new Map<Body, V3>();
      for (const b of order) before.set(b, b.dpos);
      for (const b of order) {
        const p = b.parentBody;
        if (p && b.childWeight > 0.5) {
          const rel = blendRadial(sub(before.get(b)!, before.get(p)!), sub(b.pos, p.pos), s);
          b.dpos = add(p.dpos, rel);
        } else {
          b.dpos = blendRadial(b.dpos, b.pos, s);
        }
        b.factor = Math.pow(b.factor, 1 - s);
      }
    }
    for (const b of order) b.drawn = b.radius * b.factor;
  }

  /** Roughly how large a lone body this far from the camera would be drawn. */
  estimate(radius: number, d: number, star = false): number {
    if (star) return radius * starFactor(d);
    let f = Math.pow(farFactor(radius), ramp(d, NEAR_RADII * radius, farFactor(radius)));
    f = Math.min(f, Math.max(1, (MAX_ANGLE * d) / radius));
    return radius * Math.pow(f, 1 - this.proportional);
  }

  /** Display position of a free point around the Sun (orbit lines, belt). */
  mapPoint(x: V3): V3 {
    return blendRadial(helio(x), x, this.proportional);
  }

  /** Display position of a point near a parent, using the parent's moon mapping. */
  mapAround(p: Body, v: V3): V3 {
    const r = len(v);
    if (r === 0) return p.dpos;
    const w = p.wide;
    const farP = farFactor(p.radius);
    const units = moonUnits(r / p.radius, !!p.def.appearance.rings);
    const mapped = Math.exp(Math.log(r) * (1 - w) + Math.log(Math.max(r, units * p.radius * farP * p.capped)) * w);
    const rel = blendRadial(mul(v, mapped / r), v, this.proportional);
    return add(p.dpos, rel);
  }
}

/** Compression constants, shared with shaders that map points on the GPU. */
export const HELIO = { k: K, r1: R1 };
