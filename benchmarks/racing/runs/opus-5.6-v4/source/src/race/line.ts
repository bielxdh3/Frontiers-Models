// Racing line: minimum-curvature path inside the road, plus a target speed profile from grip, power and grade.
import { clamp, mod } from '../core/math.ts';
import { Track } from '../world/track.ts';

export class RacingLine {
  track: Track; n: number; ds: number; off: Float64Array; k: Float64Array; v: Float64Array; x: Float64Array; z: Float64Array; /** limit from corners and braking alone; between corners it is far above what the engine can reach */ vb: Float64Array;
  constructor(track: Track, margin = 1.75) {
    this.track = track; const ds = 4, n = this.n = Math.round(track.length / ds); this.ds = track.length / n; const F = () => new Float64Array(n); this.off = F(); this.k = F(); this.v = F(); this.x = F(); this.z = F(); this.vb = F(); const cx = F(), cz = F(), rx = F(), rz = F(), lim = F();
    for (let i = 0; i < n; i++) { const f = track.frame(i * this.ds); cx[i] = f.x; cz[i] = f.z; rx[i] = f.rx; rz[i] = f.rz; lim[i] = f.hw - margin; } const e = this.off, X = this.x, Z = this.z; const pos = () => { for (let i = 0; i < n; i++) { X[i] = cx[i] + rx[i] * e[i]; Z[i] = cz[i] + rz[i] * e[i]; } }; pos();
    // coarse-to-fine relaxation of the squared second difference (bending energy)
    for (const h of [16, 8, 4, 2, 1]) for (let it = 0; it < 260; it++) for (let i = 0; i < n; i++) { const a = mod(i - 2 * h, n), b = mod(i - h, n), c = mod(i + h, n), d = mod(i + 2 * h, n); const tx = (4 * (X[b] + X[c]) - X[a] - X[d]) / 6, tz = (4 * (Z[b] + Z[c]) - Z[a] - Z[d]) / 6; const w = (tx - cx[i]) * rx[i] + (tz - cz[i]) * rz[i]; e[i] = clamp(e[i] + 0.65 * (w - e[i]), -lim[i], lim[i]); X[i] = cx[i] + rx[i] * e[i]; Z[i] = cz[i] + rz[i] * e[i]; }
    for (let i = 0; i < n; i++) { const a = mod(i - 1, n), b = mod(i + 1, n), x1 = X[i] - X[a], z1 = Z[i] - Z[a], x2 = X[b] - X[i], z2 = Z[b] - Z[i], l1 = Math.hypot(x1, z1), l2 = Math.hypot(x2, z2); this.k[i] = Math.asin(clamp((x1 * z2 - z1 * x2) / (l1 * l2), -1, 1)) / ((l1 + l2) / 2); } // + = right
    const s = F(); for (let it = 0; it < 2; it++) { for (let i = 0; i < n; i++) s[i] = (this.k[mod(i - 1, n)] + 2 * this.k[i] + this.k[mod(i + 1, n)]) / 4; this.k.set(s); }
    this.speeds();
  }
  /** Speed profile for lateral acceleration a_lat = mu*g*(1 + aero), braking `brk` and power-limited drive. */
  speeds(mu = 1.34, brk = 10.5, power = 150, top = 55, aero = 0.00006, drag = 0.00089) {
    const { n, ds, k, v, track: T } = this, g = 9.81; for (let i = 0; i < n; i++) { const f = T.frame(i * ds), K = Math.abs(k[i]), bank = 1 + Math.sign(k[i]) * Math.tan(f.bank) * 0.6; let u = Math.sqrt(mu * g * bank / Math.max(K, 1e-5)); u = Math.sqrt(mu * g * bank * (1 + aero * u * u * 10) / Math.max(K, 1e-5)); v[i] = Math.min(top, u); }
    const back = (v: Float64Array) => { for (let q = 2 * n; q > 0; q--) { const i = q % n, p = mod(i - 1, n), lat = v[i] * v[i] * Math.abs(k[i]) / (mu * g), gr = T.frame(p * ds).grade; v[p] = Math.min(v[p], Math.sqrt(v[i] ** 2 + 2 * ds * (brk * Math.sqrt(Math.max(0.05, 1 - lat * lat)) + g * gr + drag * v[i] ** 2))); } };
    for (let i = 0; i < n; i++) this.vb[i] = Math.min(90, Math.sqrt(mu * g / Math.max(Math.abs(k[i]), 1e-5))); back(this.vb);
    for (let it = 0; it < 2; it++) { for (let q = 2 * n; q > 0; q--) { const i = q % n, p = mod(i - 1, n), lat = v[i] * v[i] * Math.abs(k[i]) / (mu * g), gr = T.frame(p * ds).grade; v[p] = Math.min(v[p], Math.sqrt(v[i] ** 2 + 2 * ds * (brk * Math.sqrt(Math.max(0.05, 1 - lat * lat)) + g * gr + drag * v[i] ** 2))); } for (let q = 0; q < 2 * n; q++) { const i = q % n, p = (i + 1) % n, lat = v[i] * v[i] * Math.abs(k[i]) / (mu * g), a = Math.min(9.0 * Math.sqrt(Math.max(0.05, 1 - lat * lat)), power * 1000 / 1300 / Math.max(v[i], 5)) - drag * v[i] ** 2 - g * T.frame(i * ds).grade; v[p] = Math.min(v[p], Math.sqrt(Math.max(9, v[i] ** 2 + 2 * ds * a))); } }
  }
  private lp(a: Float64Array, s: number) { const u = mod(s, this.track.length) / this.ds, i = Math.floor(u) % this.n, j = (i + 1) % this.n, f = u - Math.floor(u); return a[i] + (a[j] - a[i]) * f; }
  offset(s: number) { return this.lp(this.off, s); } speed(s: number) { return this.lp(this.v, s); } brakeSpeed(s: number) { return this.lp(this.vb, s); } curv(s: number) { return this.lp(this.k, s); }
  lapTime() { let t = 0; for (let i = 0; i < this.n; i++) t += this.ds / this.v[i]; return t; }
}
