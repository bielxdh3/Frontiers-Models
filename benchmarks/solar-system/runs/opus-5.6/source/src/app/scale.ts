// From true space to the picture. Physics never sees any of this.
//
// Exploration scale. Everything depends on `s`, the distance from the camera to the nearest body:
//  - distances from a fixed inertial origin are compressed with an openness w(s): none near a body, full in the overview;
//  - a body has a smallest apparent size, so coming closer can only make it larger on screen;
//  - two bodies are drawn apart by (Ri + Rj)(1 + c ln x), where x is their true distance in units of their true radii.
//    x = 1 is contact in both worlds: nothing looks as if it touched before it does.
// Around debris, and for large bodies about to meet, one single factor applies to sizes and distances alike.
import { AU } from '../sim/catalog.ts';
import { type V3, add, clamp, dist, len, lerp, mad, mul, sat, sub } from '../math.ts';
import type { Body } from './world.ts';

const NEAR = Math.log(2.2e4), FAR = Math.log(1.25e6); // Mm: where compression begins and where it is complete
const E0 = 0.02, SPREAD = 0.45, FLOOR = 0.0037;

export interface Cluster { main: Body; members: Set<Body>; /** true radius of the region that must keep its proportions, Mm */ extent: number; weight: number }

export interface Drawn { x: V3; R: number; k: number }

export class ScaleMap {
  /** 1 exploration, 0 proportional; eased by the owner */
  mode = 1;
  w = 1;
  s = 1e6;
  drawn = new Map<Body, Drawn>();
  private smoothW = -1;
  private pins = new Map<Body, V3>();
  /** A body held in a hand is drawn exactly under the cursor, whatever the map would do with its place. */
  pin(b: Body, x: V3) { this.pins.set(b, x); const d = this.drawn.get(b); if (d) d.x = x; }

  /** The eased state between frames, for whoever leaves the scene for a while and comes back. */
  save(): number[] { return [this.w, this.s, this.smoothW, this.mode]; }
  restore(a: number[]) { [this.w, this.s, this.smoothW, this.mode] = a; }

  static compress(r: number): number { const x = r / AU; return AU * (Math.sqrt(x + E0) - Math.sqrt(E0)); }

  openness(s: number): number { const t = sat((Math.log(Math.max(s, 1)) - NEAR) / (FAR - NEAR)); return t * t * (3 - 2 * t); }

  /** Base position: compressed about the origin, relative to it. */
  base(p: V3, origin: V3, w = this.w): V3 {
    const u = sub(p, origin), r = len(u); if (r < 1e-9 || w <= 0) return u;
    return mul(u, Math.exp(w * Math.log(ScaleMap.compress(r) / r)));
  }
  private floorAngle(b: Body): number { return FLOOR * Math.pow(b.radius / 6.371, b.radius < 6.371 ? 0.46 : 0.35); }

  /**
   * Computes where and how large every body is drawn. `cam` returns the camera in drawn coordinates given the drawn
   * position of its anchor, so the same call works for any anchor. `dt` smooths the openness against feedback.
   */
  update(bodies: Body[], origin: V3, anchor: Body | null, camOffset: V3, clusters: Cluster[], dt: number): { cam: V3 } {
    // distance to the nearest body, from the previous picture
    let s = Infinity;
    const prevAnchor = anchor ? this.drawn.get(anchor)?.x : undefined;
    const camPrev = prevAnchor ? add(prevAnchor, camOffset) : anchor ? add(this.base(anchor.pos, origin), camOffset) : camOffset;
    for (const b of bodies) { const d = this.drawn.get(b); const x = d ? d.x : this.base(b.pos, origin); const q = dist(x, camPrev); if (b.presence > 0.02) s = Math.min(s, q / Math.max(b.presence, 0.05)); }
    if (!isFinite(s)) s = 1e6;
    this.s = s;
    const goal = this.openness(s) * this.mode;
    this.smoothW = this.smoothW < 0 || dt > 0.5 ? goal : lerp(this.smoothW, goal, 1 - Math.exp(-dt * 14));
    this.w = this.smoothW;

    const n = bodies.length, X: V3[] = new Array(n), R = new Float64Array(n), Reff = new Float64Array(n), Rf = new Float64Array(n), K = new Float64Array(n);
    for (let i = 0; i < n; i++) X[i] = this.base(bodies[i].pos, origin);
    const ai = anchor ? bodies.indexOf(anchor) : -1, cam = ai >= 0 ? add(X[ai], camOffset) : camOffset;
    for (let i = 0; i < n; i++) {
      const b = bodies[i], d = Math.max(dist(X[i], cam), b.radius), floor = this.floorAngle(b) * Math.pow(Math.min(1, s / d), 0.16) * d;
      const big = Math.pow(Math.pow(b.radius, 5) + Math.pow(floor, 5), 0.2);
      R[i] = b.radius * Math.pow(big / b.radius, this.mode);
      Reff[i] = b.ring && b.ring.strength > 0.05 ? Math.max(b.radius, b.ring.outer * 1.02) : b.radius;
    }
    for (const c of clusters) {
      const m = bodies.indexOf(c.main); if (m < 0 || c.weight <= 0) continue;
      const k0 = R[m] / bodies[m].radius, k = Math.min(k0, Math.max(1, (0.10 * AU) / Math.max(c.extent, 1e-6))), g = c.weight;
      for (const b of c.members) { const i = bodies.indexOf(b); if (i >= 0) R[i] = Math.exp(lerp(Math.log(R[i]), Math.log(k * b.radius), g)); }
      if (!c.members.has(c.main)) R[m] = Math.exp(lerp(Math.log(R[m]), Math.log(k * c.main.radius), g));
    }
    for (let i = 0; i < n; i++) { K[i] = R[i] / bodies[i].radius; Rf[i] = Reff[i] * K[i]; }

    // keep apart: heavier bodies move least, so a moon steps aside for its planet and a pair shares the step
    if (this.mode > 0.001) for (let pass = 0; pass < 3; pass++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = bodies[i], b = bodies[j], d = sub(b.pos, a.pos), S = Math.max(len(d), 1e-9), pr = Math.min(a.presence, b.presence);
      if (pr <= 0) continue;
      const x = S / (Reff[i] + Reff[j]), g2 = x >= 1 ? 1 + SPREAD * Math.log(x) : x;
      let L = (Rf[i] + Rf[j]) * g2, tight = 0;
      for (const c of clusters) if ((c.main === a || c.members.has(a)) && (c.main === b || c.members.has(b))) { tight = Math.max(tight, c.weight); }
      if (tight > 0) L = Math.exp(lerp(Math.log(L), Math.log(S * Math.min(K[i], K[j])), tight));
      const now = dist(X[i], X[j]), delta = L - now, E = (Rf[i] + Rf[j]) / (Reff[i] + Reff[j]), soft = 0.1 * L * (1 - 1 / Math.max(E, 1));
      if (tight === 0 && delta < -0.75 * L) continue;
      const push = lerp(0.5 * (delta + Math.sqrt(delta * delta + soft * soft)), delta, tight) * pr;
      if (Math.abs(push) < 1e-9 * L) continue;
      const u = mul(d, push / S), m = a.mass + b.mass, fa = m > 0 ? b.mass / m : 0.5;
      X[i] = mad(X[i], u, -fa); X[j] = mad(X[j], u, 1 - fa);
    }
    this.drawn.clear();
    for (let i = 0; i < n; i++) this.drawn.set(bodies[i], { x: this.pins.get(bodies[i]) ?? X[i], R: R[i], k: K[i] }); this.pins.clear();
    return { cam: ai >= 0 ? add(X[ai], camOffset) : camOffset };
  }

  /** Where a passing point would be drawn: used for orbits and predicted paths, consistent with the bodies themselves. */
  point(p: V3, origin: V3, hosts: Body[], radius: number, drawnRadius: number): V3 {
    let x = this.base(p, origin);
    for (const h of hosts) {
      const dh = this.drawn.get(h); if (!dh) continue;
      const d = sub(p, h.pos), S = Math.max(len(d), 1e-9), he = h.ring && h.ring.strength > 0.05 ? Math.max(h.radius, h.ring.outer * 1.02) : h.radius;
      const y = S / (he + radius), L = (he * dh.k + drawnRadius) * (y >= 1 ? 1 + SPREAD * Math.log(y) : y);
      // relative to the host as drawn, so that the path stays with it
      const baseH = this.base(h.pos, origin), rel = sub(x, baseH), now = len(rel), near = clamp(1.6 * L / Math.max(now, 1e-9), 0, 1);
      x = add(add(baseH, rel), mul(sub(dh.x, baseH), near));
      const cur = dist(x, dh.x), delta = L - cur, soft = 0.1 * L * (1 - 1 / Math.max(dh.k, 1));
      if (delta > -0.75 * L && this.mode > 0.001) x = mad(x, d, (0.5 * (delta + Math.sqrt(delta * delta + soft * soft))) / S);
    }
    return x;
  }
}
