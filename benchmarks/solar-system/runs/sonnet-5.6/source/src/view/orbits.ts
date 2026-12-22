// Thin orbit lines, drawn through the display mapping, fading with distance and
// disappearing up close: sampled from the ephemeris in observation, and from each
// body's present position and velocity in the sandbox.

import { type V3, sub, len, clamp, smoothstep, add, mul, dot, cross, norm, dist } from '../core/math';
import { orbitPath, orbitPeriod, G } from '../world/ephemeris';
import type { Body, World } from '../world/world';
import type { ScaleSystem } from './scale';
import type { Line } from '../gfx/renderer';

interface Orbit {
  samples: V3[];
  at: number;
  buffer: Float32Array;
}

type Tint = [number, number, number, number];
const PLANET: Tint = [0.45, 0.56, 0.76, 0.2];
const MOON: Tint = [0.45, 0.54, 0.7, 0.17];
const SMALL: Tint = [0.5, 0.52, 0.58, 0.04];
const COMET: Tint = [0.42, 0.62, 0.8, 0.14];
const CHOSEN: Tint = [0.24, 0.7, 0.6, 0.55];

export class OrbitLines {
  private cache = new Map<string, Orbit>();
  /** How much the wide-view guides show: 0 close to a world, 1 far away. */
  wide = 1;
  /** Extra fade set by the opening. */
  dim = 1;

  private orbit(id: string, t: number): Orbit {
    let o = this.cache.get(id);
    const stale = id === 'moon' ? orbitPeriod(id) / 40 : orbitPeriod(id) * 4;
    if (!o || Math.abs(t - o.at) > stale) {
      const n = id === 'encke' ? 720 : 360;
      const samples = orbitPath(id, t, n);
      o = { samples, at: t, buffer: o?.buffer ?? new Float32Array(samples.length * 4) };
      this.cache.set(id, o);
    }
    return o;
  }

  private live = new Map<Body, { rel: V3[]; buffer: Float32Array }>();

  /** Where worlds have been since there was nothing left to circle. */
  private trails = new Map<Body, { at: V3[]; buffer: Float32Array }>();

  /** Forgets the paths drawn so far (the scene was swapped). */
  reset(): void {
    this.trails.clear();
  }

  /**
   * With no star (or other sun-sized mass) there are no orbits: the line behind
   * a world shows where it has gone, straight if nothing pulls on it.
   */
  private paths(world: World, scale: ScaleSystem, cam: V3, selected: Body | null, strength: number, lines: Line[]): void {
    for (const b of world.bodies) {
      if (b.hidden || b.fragment || b.mass < 1e22 || (b.parentBody && b.childWeight > 0.5)) continue;
      let t = this.trails.get(b);
      if (!t) this.trails.set(b, (t = { at: [[...b.pos]], buffer: new Float32Array(513 * 4) }));
      const last = t.at[t.at.length - 1];
      if (dist(last, b.pos) > 1e8 + 0.01 * len(b.pos)) t.at.push([...b.pos]);
      // when full, keep every other point of the older half
      if (t.at.length > 511) t.at = t.at.filter((_, i) => i > 255 || i % 2 === 0);
      const n = t.at.length + 1;
      if (n < 3) continue;
      for (let i = 0; i < n; i++) {
        const p = scale.mapPoint(i < n - 1 ? t.at[i] : b.pos);
        const x = p[0] - cam[0], y = p[1] - cam[1], z = p[2] - cam[2];
        t.buffer[i * 4] = x;
        t.buffer[i * 4 + 1] = y;
        t.buffer[i * 4 + 2] = z;
        t.buffer[i * 4 + 3] = 0.15 + 0.85 * (i / (n - 1));
      }
      const tint = selected === b ? CHOSEN : b.def.kind === 'planet' ? PLANET : SMALL;
      lines.push({ key: `trail-${b.uid}`, points: t.buffer, count: n, color: [tint[0], tint[1], tint[2], Math.max(tint[3], 0.2) * 1.6 * strength], width: 1.3 });
    }
    for (const b of this.trails.keys()) if (!b.alive) this.trails.delete(b);
  }

  /** The ellipse a body would follow about `primary` if nothing else pulled on it. */
  private osculating(b: Body, primary: Body): { rel: V3[]; buffer: Float32Array } | null {
    const r = sub(b.pos, primary.pos), v = sub(b.vel, primary.vel);
    const mu = G * (b.mass + primary.mass);
    const d = len(r);
    const a = 1 / (2 / d - dot(v, v) / mu);
    if (!(a > 0) || a > 2e13) return null;
    const h = cross(r, v);
    const ev = sub(mul(cross(v, h), 1 / mu), mul(r, 1 / d));
    const e = len(ev);
    if (e > 0.985) return null;
    const P = e > 1e-6 ? norm(ev) : norm(r);
    const Q = norm(cross(norm(h), P));
    const minor = a * Math.sqrt(1 - e * e);
    // start at the body, so the line passes exactly through it
    const E0 = Math.atan2(dot(r, Q) / minor, dot(r, P) / a + e);
    let o = this.live.get(b);
    if (!o) {
      o = { rel: [], buffer: new Float32Array(361 * 4) };
      this.live.set(b, o);
    }
    for (let i = 0; i <= 360; i++) {
      const E = E0 + (i / 360) * Math.PI * 2;
      o.rel[i] = add(mul(P, a * (Math.cos(E) - e)), mul(Q, minor * Math.sin(E)));
    }
    return o;
  }

  /** Lines for a scene that moves by gravity. */
  buildLive(world: World, scale: ScaleSystem, cam: V3, selected: Body | null, pixelAngle: number): Line[] {
    const lines: Line[] = [];
    const global = this.closeness(world, cam);
    if (global <= 0.002) return lines;
    const adrift = !world.bodies.some((b) => !b.hidden && (b.def.kind === 'star' || (b.def.kind === 'blackhole' && b.mass > 1e29)));
    if (adrift) {
      this.paths(world, scale, cam, selected, global * this.dim, lines);
      return lines;
    }
    this.trails.clear();
    let heaviest: Body | null = null;
    for (const b of world.bodies) if (!heaviest || b.mass > heaviest.mass) heaviest = b;
    let hub = world.sun ?? heaviest;
    // a world circling a close pair of stars circles their common centre
    const stars = world.bodies.filter((b) => b.def.kind === 'star' && !b.hidden);
    let pair: Body | null = null;
    if (stars.length === 2 && hub) {
      const [s1, s2] = stars;
      const M = s1.mass + s2.mass;
      const mix = (a: V3, b: V3): V3 => mul(add(mul(a, s1.mass), mul(b, s2.mass)), 1 / M);
      pair = { ...hub, mass: M, pos: mix(s1.pos, s2.pos), vel: mix(s1.vel, s2.vel), dpos: mix(s1.dpos, s2.dpos) };
    }
    const spread = stars.length === 2 ? dist(stars[0].pos, stars[1].pos) : 0;
    for (const b of world.bodies) {
      if (b.hidden || b === hub || (b.fragment && b.radius < 4e5 && b !== selected)) continue;
      const parent = b.parentBody && b.childWeight > 0.5 ? b.parentBody : null;
      const primary = parent ?? (pair && b.def.kind !== 'star' && dist(b.pos, pair.pos) > 2 * spread ? pair : hub);
      if (!primary || primary.mass < b.mass * 2) continue;
      let strength = global * this.dim;
      if (parent) {
        const screen = len(sub(b.dpos, parent.dpos)) / Math.max(len(sub(parent.dpos, cam)), 1) / pixelAngle;
        strength *= smoothstep(28, 90, screen);
        if (strength <= 0.002) continue;
      }
      const o = this.osculating(b, primary);
      if (!o) continue;
      const tint = selected === b ? CHOSEN : parent ? MOON : b.def.kind === 'planet' ? PLANET : b.def.kind === 'comet' ? COMET : SMALL;
      const buf = o.buffer;
      const near = parent ? 0.04 : 0.12;
      const ref = parent ? Math.max(len(sub(parent.dpos, cam)), 1) : Math.max(len(sub(primary.dpos, cam)), 1);
      for (let i = 0; i < o.rel.length; i++) {
        const p = parent ? scale.mapAround(parent, o.rel[i]) : scale.mapPoint(add(primary.pos, o.rel[i]));
        const x = p[0] - cam[0], y = p[1] - cam[1], z = p[2] - cam[2];
        const d = Math.hypot(x, y, z);
        buf[i * 4] = x;
        buf[i * 4 + 1] = y;
        buf[i * 4 + 2] = z;
        buf[i * 4 + 3] = clamp(d / (ref * near), 0, 1) * clamp((ref / d) ** 0.7, 0.3, 1);
      }
      lines.push({ key: `live-${b.uid}`, points: buf, count: o.rel.length, color: [tint[0], tint[1], tint[2], tint[3] * strength], width: selected === b ? 1.5 : 1.15 });
    }
    for (const b of this.live.keys()) if (!b.alive) this.live.delete(b);
    return lines;
  }

  /** 0 close to a world, 1 far from everything. */
  private closeness(world: World, cam: V3): number {
    let closeness = Infinity;
    for (const b of world.bodies) if (!b.hidden) closeness = Math.min(closeness, len(sub(b.dpos, cam)) / b.drawn);
    const global = smoothstep(Math.log(14), Math.log(60), Math.log(Math.max(closeness, 1)));
    this.wide = global;
    return global;
  }

  build(world: World, scale: ScaleSystem, t: number, cam: V3, selected: Body | null, pixelAngle: number): Line[] {
    const lines: Line[] = [];
    // how close the camera is to anything, measured in that body's drawn radii
    const global = this.closeness(world, cam);
    if (global <= 0.002) return lines;
    const sun = world.sun;
    const hubDist = Math.max(len(sub(sun ? sun.dpos : [0, 0, 0], cam)), 1);

    for (const b of world.bodies) {
      if (b.hidden || !b.def.parent || b.def.kind === 'star') continue;
      const moon = b.def.kind === 'moon';
      const parent = moon ? world.get(b.def.parent) : undefined;
      if (moon && !parent) continue;
      let strength = global * this.dim;
      if (moon) {
        const mapped = len(sub(b.dpos, parent!.dpos));
        const screen = mapped / Math.max(len(sub(parent!.dpos, cam)), 1) / pixelAngle;
        strength *= smoothstep(28, 90, screen);
        if (strength <= 0.002) continue;
      }
      const o = this.orbit(b.def.id, t);
      const tint = selected === b ? CHOSEN : moon ? MOON : b.def.kind === 'planet' ? PLANET : b.def.kind === 'comet' ? COMET : SMALL;
      const buf = o.buffer;
      const near = moon ? 0.04 : 0.12;
      const ref = moon ? Math.max(len(sub(parent!.dpos, cam)), 1) : hubDist;
      for (let i = 0; i < o.samples.length; i++) {
        const p = moon ? scale.mapAround(parent!, o.samples[i]) : sun ? add(sun.dpos, scale.mapPoint(o.samples[i])) : scale.mapPoint(o.samples[i]);
        const x = p[0] - cam[0], y = p[1] - cam[1], z = p[2] - cam[2];
        const d = Math.hypot(x, y, z);
        buf[i * 4] = x;
        buf[i * 4 + 1] = y;
        buf[i * 4 + 2] = z;
        buf[i * 4 + 3] = clamp(d / (ref * near), 0, 1) * clamp((ref / d) ** 0.7, 0.3, 1);
      }
      lines.push({ key: b.id, points: buf, count: o.samples.length, color: [tint[0], tint[1], tint[2], tint[3] * strength], width: selected === b ? 1.5 : 1.15 });
    }
    return lines;
  }
}
