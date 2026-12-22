// Small deterministic math toolbox shared by the world generator, physics and renderer.
export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const sat = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smoother = (a: number, b: number, v: number) => { const t = sat((v - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
export const mod = (a: number, n: number) => ((a % n) + n) % n;
/** Signed shortest difference a-b on a ring of length n. */
export const ringDiff = (a: number, b: number, n: number) => { const d = mod(a - b, n); return d > n / 2 ? d - n : d; };
/** Frame-rate independent exponential approach. */
export const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);
/** Smooth minimum / maximum (polynomial, k = blend width). */
export const smin = (a: number, b: number, k: number) => { const h = sat(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

/** Seeded generator (mulberry32). Every generator in the world owns a derived stream, so edits stay local. */
export class Rng {
  private s: number;
  constructor(seed: number | string) { this.s = typeof seed === 'string' ? hashStr(seed) : seed >>> 0; }
  next() { let t = (this.s = (this.s + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a: number, b: number) { return a + (b - a) * this.next(); }
  int(a: number, b: number) { return Math.floor(this.range(a, b + 1)); }
  pick<T>(list: readonly T[]): T { return list[Math.floor(this.next() * list.length)]; }
  chance(p: number) { return this.next() < p; }
  /** Triangular-ish value around 0 in [-1,1]. */
  spread() { return this.next() + this.next() - 1; }
  weighted<T>(list: readonly (readonly [T, number])[]): T { let s = 0; for (const [, w] of list) s += w; let r = this.next() * s; for (const [v, w] of list) { r -= w; if (r <= 0) return v; } return list[list.length - 1][0]; }
}
export function hashStr(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function hash2(x: number, y: number, seed = 0) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

/** Gradient noise in [-1,1] with C2 interpolation; used for terrain shape and scatter masks only, never as a texture. */
const GRAD = new Float64Array(512); for (let i = 0; i < 256; i++) { const a = (i + 0.5) / 256 * TAU; GRAD[i * 2] = Math.cos(a) * 1.5; GRAD[i * 2 + 1] = Math.sin(a) * 1.5; }
const PERM = new Uint8Array(1024); { const p = Array.from({ length: 256 }, (_, i) => i); let s = 90210; for (let i = 255; i > 0; i--) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; const j = (s >>> 8) % (i + 1); const t = p[i]; p[i] = p[j]; p[j] = t; } for (let i = 0; i < 1024; i++) PERM[i] = p[i & 255]; }
export function noise2(x: number, y: number, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, X = xi & 255, Y = (yi + seed * 37) & 255, sd = seed & 255;
  const A = PERM[X + sd] + Y, B = PERM[X + 1 + sd] + Y, g00 = PERM[A] * 2, g10 = PERM[B] * 2, g01 = PERM[A + 1] * 2, g11 = PERM[B + 1] * 2;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = GRAD[g00] * fx + GRAD[g00 + 1] * fy, b = GRAD[g10] * (fx - 1) + GRAD[g10 + 1] * fy, c = GRAD[g01] * fx + GRAD[g01 + 1] * (fy - 1), d = GRAD[g11] * (fx - 1) + GRAD[g11 + 1] * (fy - 1);
  const t = a + (b - a) * u; return t + (c + (d - c) * u - t) * v;
}
export function fbm2(x: number, y: number, oct = 4, seed = 0, gain = 0.5, lac = 2.03) { let a = 1, s = 0, n = 0; for (let i = 0; i < oct; i++) { s += a * noise2(x, y, seed + i * 17); n += a; a *= gain; x = x * lac + 13.7; y = y * lac - 7.1; } return s / n; }
/** Ridged variant for rocky crests, 0..1. */
export function ridge2(x: number, y: number, oct = 4, seed = 0) { let a = 1, s = 0, n = 0; for (let i = 0; i < oct; i++) { const v = 1 - Math.abs(noise2(x, y, seed + i * 29)); s += a * v * v; n += a; a *= 0.5; x = x * 2.07 + 5.3; y = y * 2.07 + 9.1; } return s / n; }
