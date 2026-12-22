// Offline preparation of calm interiors with the real solver (see tools/settle.mjs).
import { HS } from '../src/sim/build.ts';

/** Volume factors g such that sum_j g_j V W_ij = 1 for every particle, free surface included. */
export function volumeFactors(x: Float32Array, n: number, g: Float32Array, iterations = 60): number {
  const D = Math.cbrt((4 * Math.PI) / 3 / n), H = HS * D, V = D * D * D, WN = 21 / (2 * Math.PI);
  const dim = Math.max(1, Math.floor(2.1 / H)), cs = 2.1 / dim, start = new Int32Array(dim ** 3 + 1), ci = new Int32Array(n), items = new Int32Array(n);
  const cell = (v: number) => Math.min(dim - 1, Math.max(0, Math.floor((v + 1.05) / cs)));
  for (let i = 0; i < n; i++) { const k = (cell(x[i * 3]) * dim + cell(x[i * 3 + 1])) * dim + cell(x[i * 3 + 2]); ci[i] = k; start[k + 1]++; }
  for (let k = 0; k < dim ** 3; k++) start[k + 1] += start[k];
  const at = start.slice(); for (let i = 0; i < n; i++) items[at[ci[i]]++] = i;
  // sparse kernel matrix
  const row = new Int32Array(n + 1), col: number[] = [], val: number[] = [];
  for (let i = 0; i < n; i++) {
    const k = ci[i], c = k % dim, b = Math.floor(k / dim) % dim, a = Math.floor(k / dim / dim), X = x[i * 3], Y = x[i * 3 + 1], Z = x[i * 3 + 2];
    for (let A = Math.max(0, a - 1); A <= Math.min(dim - 1, a + 1); A++) for (let B = Math.max(0, b - 1); B <= Math.min(dim - 1, b + 1); B++) for (let C = Math.max(0, c - 1); C <= Math.min(dim - 1, c + 1); C++) {
      const q = (A * dim + B) * dim + C;
      for (let s = start[q]; s < start[q + 1]; s++) { const j = items[s], r2 = (X - x[j * 3]) ** 2 + (Y - x[j * 3 + 1]) ** 2 + (Z - x[j * 3 + 2]) ** 2; if (r2 < H * H) { const u = Math.sqrt(r2) / H, o = (1 - u) * (1 - u); col.push(j); val.push(((V * WN) / (H * H * H)) * o * o * (1 + 4 * u)); } }
    }
    row[i + 1] = col.length;
  }
  const J = Int32Array.from(col), A = Float64Array.from(val), eta = new Float64Array(n);
  let rms = 0;
  for (let it = 0; it < iterations; it++) {
    rms = 0;
    for (let i = 0; i < n; i++) { let s = 0; for (let k = row[i]; k < row[i + 1]; k++) s += g[J[k]] * A[k]; eta[i] = s; rms += (s - 1) ** 2; }
    for (let i = 0; i < n; i++) g[i] = Math.min(2.4, Math.max(0.5, g[i] * Math.pow(1 / eta[i], 0.7)));
  }
  return Math.sqrt(rms / n);
}
