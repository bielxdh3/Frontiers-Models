// Double-precision gravity of whole bodies. Fourth-order symplectic (PEFRL), with a step chosen from the fastest pair,
// so the shortest moon orbit and a close fly-by are both resolved and nothing drifts over centuries.
import { G } from './materials.ts';

export interface Mover { pos: number[]; vel: number[]; mass: number; radius: number; alive: boolean; /** made of particles, or held in a hand: neither moved nor felt here */ held?: boolean; /** frame of a group of particles; it does not feel the pull of its own group */ dom?: number }
/** Extra pull that is not a whole body: a clump of simulated matter, moving on evenly during the step. */
export interface Clump { dom: number; m: number; x: number; y: number; z: number; vx: number; vy: number; vz: number }

const XI = 0.1786178958448091, LA = -0.2123418310626054, CHI = -0.06626458266981849;
const STEPS_PER_ORBIT = 26;

export class NBody {
  gravity = 1;
  /** wall-clock budget per call, ms; the clock slows down instead of the physics getting coarser */
  budget = 5;
  lastSteps = 0;
  private x = new Float64Array(0); private v = new Float64Array(0); private a = new Float64Array(0); private gm = new Float64Array(0);
  private n = 0; private clumps: Clump[] = []; private t = 0;

  private load(b: Mover[]) {
    const n = b.length;
    if (this.x.length !== n * 3) { this.x = new Float64Array(n * 3); this.v = new Float64Array(n * 3); this.a = new Float64Array(n * 3); this.gm = new Float64Array(n); }
    this.n = n;
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { this.x[i * 3 + k] = b[i].pos[k]; this.v[i * 3 + k] = b[i].vel[k]; } this.gm[i] = b[i].alive && !b[i].held ? G * this.gravity * b[i].mass : 0; }
  }
  private store(b: Mover[]) { for (let i = 0; i < this.n; i++) if (!b[i].held) for (let k = 0; k < 3; k++) { b[i].pos[k] = this.x[i * 3 + k]; b[i].vel[k] = this.v[i * 3 + k]; } }

  private accel(b: Mover[]) {
    const { x, a, gm, n } = this;
    a.fill(0);
    for (let i = 0; i < n; i++) {
      const xi = x[i * 3], yi = x[i * 3 + 1], zi = x[i * 3 + 2], gi = gm[i];
      let ax = 0, ay = 0, az = 0;
      for (let j = i + 1; j < n; j++) {
        const gj = gm[j];
        if (gi === 0 && gj === 0) continue;
        const dx = x[j * 3] - xi, dy = x[j * 3 + 1] - yi, dz = x[j * 3 + 2] - zi;
        const soft = (b[i].radius + b[j].radius) * 0.35, r2 = Math.max(dx * dx + dy * dy + dz * dz, soft * soft), f = 1 / (r2 * Math.sqrt(r2));
        ax += gj * f * dx; ay += gj * f * dy; az += gj * f * dz;
        a[j * 3] -= gi * f * dx; a[j * 3 + 1] -= gi * f * dy; a[j * 3 + 2] -= gi * f * dz;
      }
      a[i * 3] += ax; a[i * 3 + 1] += ay; a[i * 3 + 2] += az;
    }
    const g = G * this.gravity, t = this.t;
    for (const c of this.clumps) {
      const X = c.x + c.vx * t, Y = c.y + c.vy * t, Z = c.z + c.vz * t, m = g * c.m;
      for (let i = 0; i < n; i++) { if (b[i].held || b[i].dom === c.dom) continue; const dx = X - x[i * 3], dy = Y - x[i * 3 + 1], dz = Z - x[i * 3 + 2], s = b[i].radius * 0.7, r2 = Math.max(dx * dx + dy * dy + dz * dz, s * s, 1e-6), f = m / (r2 * Math.sqrt(r2)); a[i * 3] += f * dx; a[i * 3 + 1] += f * dy; a[i * 3 + 2] += f * dz; }
    }
  }

  /** The longest step that still resolves the fastest pair. */
  stepLimit(b: Mover[]): number {
    const { x, v, gm, n } = this;
    let best = 1e9;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const mu = gm[i] + gm[j];
      if (mu === 0 || b[i].held || b[j].held) continue;
      const dx = x[j * 3] - x[i * 3], dy = x[j * 3 + 1] - x[i * 3 + 1], dz = x[j * 3 + 2] - x[i * 3 + 2], r2 = dx * dx + dy * dy + dz * dz, r = Math.max(Math.sqrt(r2), 0.5 * (b[i].radius + b[j].radius));
      const w2 = mu / (r * r * r);
      // orbital time of the pair, and the time to cross their distance
      const dvx = v[j * 3] - v[i * 3], dvy = v[j * 3 + 1] - v[i * 3 + 1], dvz = v[j * 3 + 2] - v[i * 3 + 2], cross2 = (dvx * dvx + dvy * dvy + dvz * dvz) / (r * r);
      const t = (2 * Math.PI) / Math.sqrt(w2);
      if (t < best) best = t;
      if (cross2 > 2.5 * w2) { const c = 9 / Math.sqrt(cross2); if (c < best) best = c; }
    }
    for (const c of this.clumps) { const m = G * this.gravity * c.m; for (let i = 0; i < n; i++) { if (b[i].held || b[i].dom === c.dom) continue; const r = Math.max(Math.hypot(c.x - x[i * 3], c.y - x[i * 3 + 1], c.z - x[i * 3 + 2]), b[i].radius), w = m / (r * r * r); if (w > 0) best = Math.min(best, (2 * Math.PI) / Math.sqrt(w)); } }
    return best / STEPS_PER_ORBIT;
  }

  /** Advances by `dt` (ks) or as much as the time budget allows; returns the time really advanced. */
  advance(b: Mover[], dt: number, clumps: Clump[] = [], maxStep = Infinity): number {
    if (!b.length || dt === 0) return dt;
    this.load(b); this.clumps = clumps; this.t = 0;
    const t0 = performance.now();
    let left = dt, steps = 0;
    while (left > 1e-12) {
      const lim = Math.min(this.stepLimit(b), maxStep);
      const n = Math.max(1, Math.ceil(left / lim)), h = left / n;
      // a few equal steps, then look again: equal steps keep the scheme symplectic in calm systems
      const batch = Math.min(n, 32);
      for (let s = 0; s < batch; s++) this.pefrl(b, h);
      left -= h * batch; steps += batch;
      if (performance.now() - t0 > this.budget) break;
    }
    this.lastSteps = steps;
    this.store(b);
    return dt - Math.max(0, left);
  }

  private drift(c: number) { this.t += c; const { x, v } = this; for (let i = 0; i < x.length; i++) x[i] += c * v[i]; }
  private kick(c: number) { const { a, v } = this; for (let i = 0; i < v.length; i++) v[i] += c * a[i]; }
  private pefrl(b: Mover[], h: number) {
    this.drift(XI * h);
    this.accel(b); this.kick((1 - 2 * LA) * 0.5 * h);
    this.drift(CHI * h);
    this.accel(b); this.kick(LA * h);
    this.drift((1 - 2 * (CHI + XI)) * h);
    this.accel(b); this.kick(LA * h);
    this.drift(CHI * h);
    this.accel(b); this.kick((1 - 2 * LA) * 0.5 * h);
    this.drift(XI * h);
  }
}
