// Prepares calm interiors: evenly spaced, glass-like particle arrangements inside a unit sphere with a smooth
// outer shell. Nothing here knows about impacts. Output: public/data/ball-<n>.bin, 8 bytes per particle
// (int16 x,y,z, uint16 volume correction g/4). Particles are stored from the outside in.
import fs from 'node:fs';

const HS = 2.25; // kernel support in units of mean spacing; must match src/sim/body.ts
const counts = process.argv.slice(2).map(Number);
const list = counts.length ? counts : [2048, 6144, 12288, 24576, 49152, 73728, 98304];

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

class Grid {
  constructor(n, cell) { this.dim = Math.max(1, Math.floor(2.2 / cell)); this.cs = 2.2 / this.dim; this.start = new Int32Array(this.dim ** 3 + 1); this.items = new Int32Array(n); this.ci = new Int32Array(n); }
  build(x, n) {
    const { dim, cs, start, items, ci } = this; start.fill(0);
    for (let i = 0; i < n; i++) { const a = Math.min(dim - 1, Math.floor((x[i * 3] + 1.1) / cs)), b = Math.min(dim - 1, Math.floor((x[i * 3 + 1] + 1.1) / cs)), c = Math.min(dim - 1, Math.floor((x[i * 3 + 2] + 1.1) / cs)); const k = (a * dim + b) * dim + c; ci[i] = k; start[k + 1]++; }
    for (let k = 0; k < start.length - 1; k++) start[k + 1] += start[k];
    const pos = start.slice(); for (let i = 0; i < n; i++) items[pos[ci[i]]++] = i;
  }
  each(i, x, fn) {
    const { dim, start, items, ci } = this; const k = ci[i], c = k % dim, b = Math.floor(k / dim) % dim, a = Math.floor(k / dim / dim);
    for (let da = -1; da <= 1; da++) { const A = a + da; if (A < 0 || A >= dim) continue;
      for (let db = -1; db <= 1; db++) { const B = b + db; if (B < 0 || B >= dim) continue;
        for (let dc = -1; dc <= 1; dc++) { const C = c + dc; if (C < 0 || C >= dim) continue; const q = (A * dim + B) * dim + C;
          for (let s = start[q]; s < start[q + 1]; s++) fn(items[s]); } } }
  }
}

function make(n) {
  const rnd = mulberry(n * 7 + 13), D = Math.cbrt((4 * Math.PI) / 3 / n);
  const x = new Float64Array(n * 3), shell = new Uint8Array(n); let m = 0;
  // two close-packed outer shells give a smooth surface
  const layer = 0.916 * D; const r1 = 1 - 0.5 * layer; const rs = [r1, r1 - layer];
  const golden = Math.PI * (3 - Math.sqrt(5));
  rs.forEach((r, si) => { const c = Math.round((4 * Math.PI * r * r) / (1.0909 * D * D)); const ph = rnd() * 6.28;
    for (let i = 0; i < c; i++) { const z = 1 - (2 * i + 1) / c, s = Math.sqrt(1 - z * z), a = golden * i + ph; x[m * 3] = r * s * Math.cos(a); x[m * 3 + 1] = r * s * Math.sin(a); x[m * 3 + 2] = r * z; shell[m] = si + 1; m++; } });
  const rin = r1 - 1.5 * layer;
  while (m < n) { const a = rnd() * 2 - 1, b = rnd() * 2 - 1, c = rnd() * 2 - 1; if (a * a + b * b + c * c > 1) continue; x[m * 3] = a * rin; x[m * 3 + 1] = b * rin; x[m * 3 + 2] = c * rin; m++; }
  // relax with a short soft repulsion
  const rc = 1.55 * D, grid = new Grid(n, rc), dx = new Float64Array(n * 3); const iters = n > 60000 ? 260 : 360;
  for (let it = 0; it < iters; it++) {
    grid.build(x, n); const t = it / iters, step = D * (0.55 * (1 - t) + 0.10); dx.fill(0);
    for (let i = 0; i < n; i++) { const X = x[i * 3], Y = x[i * 3 + 1], Z = x[i * 3 + 2]; let fx = 0, fy = 0, fz = 0;
      grid.each(i, x, (j) => { if (j === i) return; const a = X - x[j * 3], b = Y - x[j * 3 + 1], c = Z - x[j * 3 + 2], r2 = a * a + b * b + c * c; if (r2 >= rc * rc || r2 === 0) return; const r = Math.sqrt(r2), w = 1 - r / rc, f = (w * w) / r; fx += a * f; fy += b * f; fz += c * f; });
      dx[i * 3] = fx; dx[i * 3 + 1] = fy; dx[i * 3 + 2] = fz; }
    for (let i = 0; i < n; i++) {
      let a = dx[i * 3] * step, b = dx[i * 3 + 1] * step, c = dx[i * 3 + 2] * step; const l = Math.hypot(a, b, c), cap = 0.25 * D; if (l > cap) { a *= cap / l; b *= cap / l; c *= cap / l; }
      let X = x[i * 3] + a, Y = x[i * 3 + 1] + b, Z = x[i * 3 + 2] + c; const r = Math.hypot(X, Y, Z);
      if (shell[i] === 1) { const k = r1 / r; X *= k; Y *= k; Z *= k; } else if (r > r1 - 0.62 * layer) { const k = (r1 - 0.62 * layer) / r; X *= k; Y *= k; Z *= k; }
      x[i * 3] = X; x[i * 3 + 1] = Y; x[i * 3 + 2] = Z; }
  }
  // volume correction: sum_j g_j V W_ij = 1, so the free surface is not under-dense
  const H = HS * D, V = D * D * D, WN = 21 / (2 * Math.PI), g2 = new Grid(n, H); g2.build(x, n);
  const g = new Float64Array(n).fill(1), eta = new Float64Array(n); let rms = 0, nb = 0;
  for (let it = 0; it < 14; it++) { nb = 0;
    for (let i = 0; i < n; i++) { let s = 0; const X = x[i * 3], Y = x[i * 3 + 1], Z = x[i * 3 + 2];
      g2.each(i, x, (j) => { const a = X - x[j * 3], b = Y - x[j * 3 + 1], c = Z - x[j * 3 + 2], r2 = a * a + b * b + c * c; if (r2 >= H * H) return; const q = Math.sqrt(r2) / H, o = (1 - q) * (1 - q); s += ((g[j] * V * WN) / (H * H * H)) * o * o * (1 + 4 * q); nb++; }); eta[i] = s; }
    rms = 0; for (let i = 0; i < n; i++) { rms += (eta[i] - 1) ** 2; g[i] = Math.min(2.2, Math.max(0.6, g[i] * Math.pow(1 / eta[i], 0.6))); } rms = Math.sqrt(rms / n); }
  const ord = [...Array(n).keys()].sort((a, b) => Math.hypot(x[b * 3], x[b * 3 + 1], x[b * 3 + 2]) - Math.hypot(x[a * 3], x[a * 3 + 1], x[a * 3 + 2]));
  const out = Buffer.alloc(n * 8); let gmax = 0;
  ord.forEach((i, k) => { for (let c = 0; c < 3; c++) out.writeInt16LE(Math.round(x[i * 3 + c] * 32767), k * 8 + c * 2); out.writeUInt16LE(Math.round((g[i] / 4) * 65535), k * 8 + 6); gmax = Math.max(gmax, g[i]); });
  fs.writeFileSync(`public/data/ball-${n}.bin`, out);
  console.log(n, 'spacing', D.toFixed(4), 'neighbours', (nb / n).toFixed(1), 'eta rms', rms.toFixed(4), 'g max', gmax.toFixed(2));
}
fs.mkdirSync('public/data', { recursive: true });
for (const n of list) make(n);
