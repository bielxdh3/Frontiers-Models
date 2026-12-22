// Track: turns the control points of track.json into the arc-length sampled frame everything else derives from.
// Conventions: x east, y up, z south. t = lateral offset, positive to the RIGHT of the driving direction.
// Curvature is positive in right-hand bends; positive banking raises the left edge (banks into a right-hander).
import { clamp, lerp, mod, ringDiff, smooth } from '../core/math.ts';

export interface TrackPoint { x: number; z: number; y: number; w: number; bank: number }
export interface Range { from: number; to: number } // control-point parameters in the JSON, metres after loading
export interface TrackJson {
  name: string; seed: number; version: number;
  points: TrackPoint[];
  startLine: number;
  zones: ({ id: string; name: string } & Range)[];
  features: Record<string, Range | number>;
  checkpoints: number;
  coast: [number, number][];
  terrain: Record<string, any>;
}

/** Second derivatives of a periodic cubic spline (cyclic tridiagonal system, Sherman-Morrison). */
function periodicSpline(h: number[], v: number[]) {
  const n = v.length, a = new Array(n), b = new Array(n), c = new Array(n), r = new Array(n);
  for (let i = 0; i < n; i++) { const p = (i + n - 1) % n, q = (i + 1) % n; a[i] = h[p]; b[i] = 2 * (h[p] + h[i]); c[i] = h[i]; r[i] = 6 * ((v[q] - v[i]) / h[i] - (v[i] - v[p]) / h[p]); }
  const solve = (d: number[]) => { const cp = new Array(n), dp = new Array(n), bb = b.slice(); bb[0] -= g; bb[n - 1] -= a[0] * c[n - 1] / g; cp[0] = c[0] / bb[0]; dp[0] = d[0] / bb[0]; for (let i = 1; i < n; i++) { const m = bb[i] - a[i] * cp[i - 1]; cp[i] = c[i] / m; dp[i] = (d[i] - a[i] * dp[i - 1]) / m; } for (let i = n - 2; i >= 0; i--) dp[i] -= cp[i] * dp[i + 1]; return dp; };
  const g = -b[0], x = solve(r), u = new Array(n).fill(0); u[0] = g; u[n - 1] = c[n - 1]; const z = solve(u);
  const f = (x[0] + a[0] * x[n - 1] / g) / (1 + z[0] + a[0] * z[n - 1] / g); return x.map((e: number, i: number) => e - f * z[i]);
}

export interface Frame { s: number; x: number; y: number; z: number; tx: number; ty: number; tz: number; rx: number; rz: number; bank: number; hw: number; k: number; grade: number }

/** Nearest point of the centre line: arc length, lateral offset, distance and the frame there. Pass an old one in to reuse it. */
export interface Projection { s: number; t: number; d: number; f: Frame }
export class Track {
  json: TrackJson; length = 0; n = 0; ds = 1;
  px!: Float64Array; py!: Float64Array; pz!: Float64Array; tx!: Float64Array; ty!: Float64Array; tz!: Float64Array; rx!: Float64Array; rz!: Float64Array;
  bank!: Float64Array; hw!: Float64Array; k!: Float64Array;
  /** arc length of every control point */ ctrl: number[] = [];
  zones: ({ id: string; name: string } & Range)[] = []; features: Record<string, any> = {}; startS = 0;
  private cell = 24; private gx0 = 0; private gz0 = 0; private gw = 0; private gh = 0; private grid: Int32Array[] = [];

  constructor(json: TrackJson) {
    this.json = json; const P = json.points, n = P.length;
    const h = P.map((p, i) => { const q = P[(i + 1) % n]; return Math.hypot(q.x - p.x, q.z - p.z, q.y - p.y); });
    const ch = (['x', 'y', 'z'] as const).map(key => { const v = P.map(p => p[key]); return { v, m: periodicSpline(h, v) }; });
    const ev = (c: { v: number[]; m: number[] }, i: number, t: number) => { const j = (i + 1) % n, H = h[i], A = (H - t) / H, B = t / H; return A * c.v[i] + B * c.v[j] + ((A * A * A - A) * c.m[i] + (B * B * B - B) * c.m[j]) * H * H / 6; };
    // dense pass -> arc length table
    const D: number[][] = []; let len = 0; const sub = 0.25;
    for (let i = 0; i < n; i++) { this.ctrl.push(-1); const m = Math.ceil(h[i] / sub); for (let j = 0; j < m; j++) { const t = h[i] * j / m, x = ev(ch[0], i, t), y = ev(ch[1], i, t), z = ev(ch[2], i, t); if (D.length) { const q = D[D.length - 1]; len += Math.hypot(x - q[0], y - q[1], z - q[2]); } if (j === 0) this.ctrl[i] = len; D.push([x, y, z, len, i + j / m]); } }
    const a = D[D.length - 1], b0 = D[0]; len += Math.hypot(a[0] - b0[0], a[1] - b0[1], a[2] - b0[2]); D.push([b0[0], b0[1], b0[2], len, n]);
    this.length = len; const N = this.n = Math.round(len); this.ds = len / N;
    const F = () => new Float64Array(N); this.px = F(); this.py = F(); this.pz = F(); this.tx = F(); this.ty = F(); this.tz = F(); this.rx = F(); this.rz = F(); this.bank = F(); this.hw = F(); this.k = F();
    for (let i = 0, c = 0; i < N; i++) {
      const s = i * this.ds; while (D[c + 1][3] < s) c++; const p = D[c], q = D[c + 1], t = (s - p[3]) / (q[3] - p[3]);
      this.px[i] = lerp(p[0], q[0], t); this.py[i] = lerp(p[1], q[1], t); this.pz[i] = lerp(p[2], q[2], t);
      const u = lerp(p[4], q[4], t), ui = Math.floor(u) % n, uf = smooth(0, 1, u - Math.floor(u)), A = P[ui], B = P[(ui + 1) % n];
      this.hw[i] = lerp(A.w, B.w, uf) / 2; this.bank[i] = lerp(A.bank, B.bank, uf) * Math.PI / 180;
    }
    for (let i = 0; i < N; i++) {
      const p = (i + N - 1) % N, q = (i + 1) % N, dx = this.px[q] - this.px[p], dy = this.py[q] - this.py[p], dz = this.pz[q] - this.pz[p], l = Math.hypot(dx, dy, dz), f = Math.hypot(dx, dz);
      this.tx[i] = dx / l; this.ty[i] = dy / l; this.tz[i] = dz / l; this.rx[i] = -dz / f; this.rz[i] = dx / f;
    }
    const raw = F(); for (let i = 0; i < N; i++) { const p = (i + N - 2) % N, q = (i + 2) % N; const a1 = Math.atan2(this.tx[p], -this.tz[p]), a2 = Math.atan2(this.tx[q], -this.tz[q]); raw[i] = ringDiff(a2, a1, Math.PI * 2) / (4 * this.ds); } // heading measured clockwise from north
    for (let i = 0; i < N; i++) { let s = 0; for (let j = -3; j <= 3; j++) s += raw[(i + j + N) % N]; this.k[i] = s / 7; }
    this.startS = this.param(json.startLine);
    this.zones = json.zones.map(z => ({ ...z, from: this.param(z.from), to: this.param(z.to) }));
    for (const [key, v] of Object.entries(json.features)) this.features[key] = typeof v === 'number' ? this.param(v) : Array.isArray(v) ? (v as any[]).map(a => ({ side: a.side === 'L' ? -1 : 1, s: this.param(a.at) })) : { ...v, from: this.param(v.from), to: this.param(v.to) };
    this.buildGrid();
  }

  /** Control-point parameter (fractional index) -> arc length. */
  param(u: number) { const n = this.json.points.length, i = Math.floor(mod(u, n)), f = mod(u, n) - i, a = this.ctrl[i], b = i + 1 < n ? this.ctrl[i + 1] : this.length; return a + (b - a) * f; }
  inRange(s: number, r: Range) { return r.from <= r.to ? s >= r.from && s <= r.to : s >= r.from || s <= r.to; }
  /** Signed distance (m) to a range: negative inside. */
  rangeDist(s: number, r: Range) { const L = this.length, a = ringDiff(s, r.from, L), len = mod(r.to - r.from, L), x = mod(s - r.from, L); if (x <= len) return -Math.min(x, len - x); return Math.min(Math.abs(a), Math.abs(ringDiff(s, r.to, L))); }
  zoneAt(s: number) { for (const z of this.zones) if (this.inRange(s, z)) return z.id; return this.zones[0].id; }
  /** 0..1 weight of a zone with soft borders. */
  zoneWeight(s: number, id: string, blend = 30) { let w = 0; for (const z of this.zones) if (z.id === id) w = Math.max(w, smooth(blend / 2, -blend / 2, this.rangeDist(s, z))); return w; }

  frame(s: number, o?: Frame): Frame {
    const N = this.n, S = mod(s, this.length), u = S / this.ds, i = Math.floor(u) % N, j = i + 1 === N ? 0 : i + 1, f = u - Math.floor(u), g = 1 - f, r = o ?? { s: 0, x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, rx: 0, rz: 0, bank: 0, hw: 0, k: 0, grade: 0 };
    r.s = S; r.x = this.px[i] * g + this.px[j] * f; r.y = this.py[i] * g + this.py[j] * f; r.z = this.pz[i] * g + this.pz[j] * f; let a = this.tx[i] * g + this.tx[j] * f, b = this.ty[i] * g + this.ty[j] * f, c = this.tz[i] * g + this.tz[j] * f, m = 1 / Math.sqrt(a * a + b * b + c * c); a *= m; b *= m; c *= m; r.tx = a; r.ty = b; r.tz = c; r.grade = b / Math.sqrt(a * a + c * c);
    a = this.rx[i] * g + this.rx[j] * f; c = this.rz[i] * g + this.rz[j] * f; m = 1 / Math.sqrt(a * a + c * c); r.rx = a * m; r.rz = c * m; r.bank = this.bank[i] * g + this.bank[j] * f; r.hw = this.hw[i] * g + this.hw[j] * f; r.k = this.k[i] * g + this.k[j] * f; return r;
  }
  /** Height of the carriageway plane at lateral offset t (banking plus a slight drainage crown). */
  surfaceY(f: Frame, t: number) { const c = Math.min(1, Math.abs(t) / f.hw); return f.y - t * Math.tan(f.bank) - 0.05 * c * c; }
  point(s: number, t: number) { const f = this.frame(s); return { x: f.x + f.rx * t, y: this.surfaceY(f, t), z: f.z + f.rz * t, f }; }
  /** Heading in radians, clockwise from north (-z) seen from above. */
  heading(s: number) { const f = this.frame(s); return Math.atan2(f.tx, -f.tz); }

  private buildGrid() {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < this.n; i++) { x0 = Math.min(x0, this.px[i]); x1 = Math.max(x1, this.px[i]); z0 = Math.min(z0, this.pz[i]); z1 = Math.max(z1, this.pz[i]); }
    const c = this.cell; this.gx0 = x0 - c; this.gz0 = z0 - c; this.gw = Math.ceil((x1 - x0) / c) + 3; this.gh = Math.ceil((z1 - z0) / c) + 3; const L: number[][] = Array.from({ length: this.gw * this.gh }, () => []);
    for (let i = 0; i < this.n; i++) L[Math.floor((this.pz[i] - this.gz0) / c) * this.gw + Math.floor((this.px[i] - this.gx0) / c)].push(i); this.grid = L.map(l => Int32Array.from(l));
  }
  /** Closest point of the centre line: arc length, signed lateral offset and planar distance. `near` keeps parallel legs apart. */
  project(x: number, z: number, near?: number, window = 60, o?: Projection): Projection {
    let best = -1, bd = Infinity; const N = this.n;
    if (near !== undefined) { const c = Math.round(near / this.ds), w = Math.ceil(window / this.ds); for (let k = -w; k <= w; k++) { const i = mod(c + k, N), d = (this.px[i] - x) ** 2 + (this.pz[i] - z) ** 2; if (d < bd) { bd = d; best = i; } } }
    else {
      const c = this.cell, ix = clamp(Math.floor((x - this.gx0) / c), 0, this.gw - 1), iz = clamp(Math.floor((z - this.gz0) / c), 0, this.gh - 1), ex = Math.max(0, this.gx0 - x, x - this.gx0 - this.gw * c), ez = Math.max(0, this.gz0 - z, z - this.gz0 - this.gh * c), extra = Math.hypot(ex, ez);
      for (let r = 0, R = Math.max(this.gw, this.gh); r <= R; r++) { if (best >= 0 && Math.sqrt(bd) < (r - 1) * c + extra * 0) break; for (let j = iz - r; j <= iz + r; j++) for (let i = ix - r; i <= ix + r; i++) { if (Math.max(Math.abs(i - ix), Math.abs(j - iz)) !== r || i < 0 || j < 0 || i >= this.gw || j >= this.gh) continue; for (const q of this.grid[j * this.gw + i]) { const d = (this.px[q] - x) ** 2 + (this.pz[q] - z) ** 2; if (d < bd) { bd = d; best = q; } } } }
    }
    let s = best * this.ds; const f = this.frame(s, o?.f); const ft = Math.sqrt(f.tx * f.tx + f.tz * f.tz); const along = ((x - f.x) * f.tx + (z - f.z) * f.tz) / ft; const cor = clamp(along / Math.max(0.2, 1 - this.k[best] * ((x - f.x) * f.rx + (z - f.z) * f.rz)), -2, 2); s = mod(s + cor / ft, this.length); this.frame(s, f);
    const t = (x - f.x) * f.rx + (z - f.z) * f.rz, d = Math.sqrt((x - f.x) ** 2 + (z - f.z) ** 2); if (!o) return { s, t, d, f }; o.s = s; o.t = t; o.d = d; return o;
  }
}
