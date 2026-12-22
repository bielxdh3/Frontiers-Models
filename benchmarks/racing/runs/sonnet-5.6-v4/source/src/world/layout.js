// Per-sample facts derived from track.json: barrier (collision) lines, curbs,
// off-road surface types. Rendering and physics both read this, so what you see
// is exactly what you hit.
import { lerp, mod, saturate } from '../core/math.js';

export const SURFACES = {
  asphalt: { mu: 1.0, drag: 0.0, roll: 'asphalt' },
  kerb: { mu: 0.95, drag: 0.0, roll: 'kerb' },
  sidewalk: { mu: 0.86, drag: 0.012, roll: 'asphalt' },
  gravel: { mu: 0.66, drag: 0.07, roll: 'gravel' },
  sand: { mu: 0.55, drag: 0.13, roll: 'sand' },
  dirt: { mu: 0.62, drag: 0.06, roll: 'grass' }
};

export const BARRIER_HEIGHT = {
  seawall: 0.62, rail: 0.9, parapet: 0.95, rock: 3.0, sidewalk: 1.0, guardrail: 0.85, fence: 1.05
};

export class Layout {
  constructor(track) {
    this.track = track;
    const n = track.count;
    const def = track.def;
    this.left = new Float32Array(n);   // barrier distance from centreline, left side (positive number)
    this.right = new Float32Array(n);
    this.typeL = new Array(n);
    this.typeR = new Array(n);
    this.kerbL = new Uint8Array(n);
    this.kerbR = new Uint8Array(n);
    this.ranges = def.barriers.map((b) => ({ ...b, s0: track.sOfPoint(b.from), s1: track.sOfPoint(b.to) }));

    const offL = new Float32Array(n), offR = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const s = track.samples[i].s;
      for (const side of ['L', 'R']) {
        const r = this.ranges.find((b) => (b.side === side || b.side === 'both') && track.inRange(s, b.s0, b.s1));
        const type = r ? r.type : 'fence';
        const off = r ? r.offset : 3;
        if (side === 'L') { this.typeL[i] = type; offL[i] = off; } else { this.typeR[i] = type; offR[i] = off; }
      }
    }
    // Smooth offset steps so barriers taper instead of jumping (25 m window).
    const half = Math.round(12 / track.ds);
    const smooth = (src) => {
      const out = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let k = -half; k <= half; k++) sum += src[mod(i + k, n)];
        out[i] = sum / (2 * half + 1);
      }
      return out;
    };
    const sl = smooth(offL), sr = smooth(offR);
    for (let i = 0; i < n; i++) {
      const p = track.samples[i];
      this.left[i] = p.halfW + sl[i];
      this.right[i] = p.halfW + sr[i];
    }

    // Kerbs on both edges through meaningful corners, extended past apex.
    const ext = Math.round(14 / track.ds);
    for (let i = 0; i < n; i++) {
      const p = track.samples[i];
      if (Math.abs(p.curv) > 1 / 85) {
        for (let k = -ext; k <= ext; k++) {
          const j = mod(i + k, n);
          if (p.curv > 0) { this.kerbR[j] = 1; if (Math.abs(k) < ext / 2 || k > 0) this.kerbL[j] = 1; }
          else { this.kerbL[j] = 1; if (Math.abs(k) < ext / 2 || k > 0) this.kerbR[j] = 1; }
        }
      }
    }
    // Village and bridge use stone curbs instead of painted kerbs.
    for (let i = 0; i < n; i++) {
      const s = track.samples[i].s;
      if (track.zoneAt(s) === 'Z3' || this.onBridge(s)) { this.kerbL[i] = 0; this.kerbR[i] = 0; }
    }
  }

  onBridge(s) {
    const b = this.track.bridge;
    return !!b && this.track.inRange(s, b.s0, b.s1);
  }

  /** Collision line distance at s on the given side (+1 right, -1 left). */
  barrier(s, side) {
    const x = mod(s, this.track.length) / this.track.ds;
    const i = Math.floor(x) % this.track.count, j = (i + 1) % this.track.count;
    const a = side > 0 ? this.right : this.left;
    return lerp(a[i], a[j], saturate(x - Math.floor(x)));
  }

  barrierType(s, side) {
    const i = this.track.index(s);
    return side > 0 ? this.typeR[i] : this.typeL[i];
  }

  kerbAt(s, side) {
    const i = this.track.index(s);
    return side > 0 ? this.kerbR[i] : this.kerbL[i];
  }

  /** What the tyre is on at lateral offset d. */
  surfaceAt(s, d, halfW) {
    const ad = Math.abs(d);
    const side = d >= 0 ? 1 : -1;
    if (ad <= halfW - 0.05) return SURFACES.asphalt;
    const zone = this.track.zoneAt(s);
    if (this.kerbAt(s, side) && ad <= halfW + 0.9) return SURFACES.kerb;
    if (this.onBridge(s)) return SURFACES.sidewalk;
    if (zone === 'Z3') return SURFACES.sidewalk;
    if (ad <= halfW + 0.25) return SURFACES.asphalt;
    if (zone === 'Z1') return SURFACES.sand;
    if (zone === 'Z2') return SURFACES.gravel;
    return SURFACES.dirt;
  }
}
