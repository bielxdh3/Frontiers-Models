// Gravity between whole bodies (and the centres of particle clusters), in double
// precision. Kick-drift-kick leapfrog with a step set by the closest pair, so the
// clock can run fast without the physics taking larger steps than it should.

import { G } from '../world/ephemeris';
import type { V3 } from '../core/math';

export interface Mover {
  pos: V3;
  vel: V3;
  mass: number;
}

/** Bodies lighter than this feel gravity but do not exert it. */
const TEST_MASS = 1e16;
const ETA = 0.04;

export class NBody {
  private acc: number[] = [];
  private dtPair = Infinity;

  private accelerations(list: Mover[], g: number): void {
    const n = list.length;
    const a = this.acc;
    a.length = n * 3;
    a.fill(0);
    let limit = Infinity;
    for (let i = 0; i < n; i++) {
      const p = list[i];
      for (let j = i + 1; j < n; j++) {
        const q = list[j];
        if (p.mass < TEST_MASS && q.mass < TEST_MASS) continue;
        const dx = q.pos[0] - p.pos[0], dy = q.pos[1] - p.pos[1], dz = q.pos[2] - p.pos[2];
        const r2 = dx * dx + dy * dy + dz * dz;
        const r = Math.sqrt(r2);
        if (r <= 0) continue;
        // inside each other (only during visual-only impacts) the pull stays finite
        const soft = Math.max(r2, 1e12);
        const k = (g * G) / (soft * r);
        if (q.mass >= TEST_MASS) {
          a[i * 3] += dx * k * q.mass;
          a[i * 3 + 1] += dy * k * q.mass;
          a[i * 3 + 2] += dz * k * q.mass;
        }
        if (p.mass >= TEST_MASS) {
          a[j * 3] -= dx * k * p.mass;
          a[j * 3 + 1] -= dy * k * p.mass;
          a[j * 3 + 2] -= dz * k * p.mass;
        }
        const mu = G * Math.max(g, 1e-3) * (p.mass + q.mass);
        const dynamic = Math.sqrt((r2 * r) / mu);
        const vx = q.vel[0] - p.vel[0], vy = q.vel[1] - p.vel[1], vz = q.vel[2] - p.vel[2];
        const crossing = r / Math.max(Math.hypot(vx, vy, vz), 1);
        limit = Math.min(limit, dynamic * ETA, crossing * 0.05);
      }
    }
    this.dtPair = limit;
  }

  /**
   * Advances by up to `span` seconds and returns the time actually covered.
   * `stop` is asked after every step and ends the advance early, so an
   * encounter is handed to the particle simulation at the moment it happens.
   */
  advance(list: Mover[], span: number, g: number, maxSteps: number, stop?: () => boolean): number {
    if (span <= 0 || !list.length) return Math.max(span, 0);
    this.accelerations(list, g);
    let done = 0;
    for (let s = 0; s < maxSteps && done < span; s++) {
      const h = Math.min(span - done, Math.max(this.dtPair, 0.5));
      const a = this.acc;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.vel = [p.vel[0] + a[i * 3] * h * 0.5, p.vel[1] + a[i * 3 + 1] * h * 0.5, p.vel[2] + a[i * 3 + 2] * h * 0.5];
        p.pos = [p.pos[0] + p.vel[0] * h, p.pos[1] + p.vel[1] * h, p.pos[2] + p.vel[2] * h];
      }
      this.accelerations(list, g);
      const b = this.acc;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.vel = [p.vel[0] + b[i * 3] * h * 0.5, p.vel[1] + b[i * 3 + 1] * h * 0.5, p.vel[2] + b[i * 3 + 2] * h * 0.5];
      }
      done += h;
      if (stop?.()) break;
    }
    return done;
  }
}

/** Closest distance the two bodies would reach on their two-body orbit. */
export function periapsis(a: Mover, b: Mover, g = 1): number {
  const r: V3 = [b.pos[0] - a.pos[0], b.pos[1] - a.pos[1], b.pos[2] - a.pos[2]];
  const v: V3 = [b.vel[0] - a.vel[0], b.vel[1] - a.vel[1], b.vel[2] - a.vel[2]];
  const mu = G * Math.max(g, 1e-6) * (a.mass + b.mass);
  const hx = r[1] * v[2] - r[2] * v[1], hy = r[2] * v[0] - r[0] * v[2], hz = r[0] * v[1] - r[1] * v[0];
  const h2 = hx * hx + hy * hy + hz * hz;
  const d = Math.hypot(...r);
  const energy = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) / 2 - mu / d;
  const e = Math.sqrt(Math.max(0, 1 + (2 * energy * h2) / (mu * mu)));
  return h2 / (mu * (1 + e));
}
