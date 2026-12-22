// Recognises bodies in a cloud of particles: which ones hang together, how they move and turn, and what is left over.
// Runs beside the page, on a copy of the solver's own state.
export interface ClusterJob { id: number; n: number; pos: Float32Array; vel: Float32Array; mat: Uint32Array; surf: Float32Array; ref: Uint32Array; ranges: [number, number][]; G: number; minMass: number }
export interface Clump {
  mass: number; count: number; c: [number, number, number]; v: [number, number, number]; w: [number, number, number]; radius: number; rms: number; escape: number; /** share of its particles that still move briskly, however small their mass */ brisk: number; heat: number; range: number;
  /** orientation of the matter of each relic inside this clump: slot, share of the clump's mass, quaternion */
  slots: { slot: number; share: number; mass: number; q: [number, number, number, number]; fit: number }[];
}
export interface ClusterResult { id: number; label: Int16Array; clumps: Clump[]; loose: { bound: number; free: number; count: number; reach: number } }

const GAS = 3;
function run(j: ClusterJob): ClusterResult {
  const { n, pos, vel, surf, ref, G } = j, fm = new Float32Array(j.mat.buffer, j.mat.byteOffset, j.mat.length), rf = new Float32Array(ref.buffer, ref.byteOffset, ref.length);
  const label = new Int16Array(n).fill(-2), clumps: Clump[] = [], parent = new Int32Array(n);
  const thinOut = (i: number) => surf[i * 4 + 3] < 0.34; // compression, or for gas how full the neighbourhood is
  const find = (a: number) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
  let bound = 0, free = 0, count = 0, reach = 0;
  j.ranges.forEach(([lo, hi], range) => {
    for (let i = lo; i < hi; i++) { parent[i] = i; if (pos[i * 4 + 3] > 0) label[i] = -1; } // -1 loose, -2 empty slot
    // spatial hash with cells of the typical linking length
    let H = 0, k = 0; for (let i = lo; i < hi; i += 7) if (pos[i * 4 + 3] > 0) { H = Math.max(H, 0) + vel[i * 4 + 3]; k++; } if (!k) return; const L = (H / k) * 0.62, size = 1 << 17, head = new Int32Array(size).fill(-1), next = new Int32Array(hi - lo);
    const cell = (i: number, a: number) => Math.floor(pos[i * 4 + a] / L), key = (x: number, y: number, z: number) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & (size - 1);
    for (let i = lo; i < hi; i++) { if (pos[i * 4 + 3] <= 0) continue; const h = key(cell(i, 0), cell(i, 1), cell(i, 2)); next[i - lo] = head[h]; head[h] = i; }
    for (let i = lo; i < hi; i++) {
      if (pos[i * 4 + 3] <= 0 || thinOut(i)) continue; const cx = cell(i, 0), cy = cell(i, 1), cz = cell(i, 2);
      for (let z = 0; z <= 1; z++) for (let y = z ? -1 : 0; y <= 1; y++) for (let x = z || y ? -1 : 0; x <= 1; x++) {
        for (let q = head[key(cx + x, cy + y, cz + z)]; q >= 0; q = next[q - lo]) {
          if (q === i || thinOut(q)) continue; const dx = pos[q * 4] - pos[i * 4], dy = pos[q * 4 + 1] - pos[i * 4 + 1], dz = pos[q * 4 + 2] - pos[i * 4 + 2]; if (dx * dx + dy * dy + dz * dz > L * L) continue;
          const a = find(i), b = find(q); if (a !== b) parent[a < b ? b : a] = a < b ? a : b;
        }
      }
    }
    const mass = new Map<number, [number, number]>(); let total = 0;
    for (let i = lo; i < hi; i++) { const m = pos[i * 4 + 3]; if (m <= 0) continue; total += m; const r = find(i), e = mass.get(r); if (e) { e[0] += m; e[1]++; } else mass.set(r, [m, 1]); }
    const big = [...mass].filter(([, e]) => e[1] >= 40 && e[0] > j.minMass * total).sort((a, b) => b[1][0] - a[1][0]).slice(0, 24), of = new Map(big.map(([r], c) => [r, clumps.length + c]));
    const base = clumps.length; for (let i = lo; i < hi; i++) if (pos[i * 4 + 3] > 0) label[i] = of.get(find(i)) ?? -1;
    // stray particles that sit inside or on a clump belong to it
    for (const [, e] of big) clumps.push({ mass: e[0], count: e[1], c: [0, 0, 0], v: [0, 0, 0], w: [0, 0, 0], radius: 0, rms: 0, escape: 0, brisk: 0, heat: 0, range, slots: [] });
    const measure = () => {
      for (let c = base; c < clumps.length; c++) { const C = clumps[c]; C.mass = C.count = C.heat = 0; C.c = [0, 0, 0]; C.v = [0, 0, 0]; }
      for (let i = lo; i < hi; i++) { const c = label[i]; if (c < base) continue; const C = clumps[c], o = i * 4, m = pos[o + 3]; C.mass += m; C.count++; C.heat += m * fm[o + 2]; for (let a = 0; a < 3; a++) { C.c[a] += m * pos[o + a]; C.v[a] += m * vel[o + a]; } }
      for (let c = base; c < clumps.length; c++) { const C = clumps[c]; for (let a = 0; a < 3; a++) { C.c[a] /= C.mass; C.v[a] /= C.mass; } C.heat /= C.mass; }
    };
    measure();
    const dists: number[][] = clumps.map(() => []);
    for (let i = lo; i < hi; i++) { const c = label[i]; if (c >= base) { const C = clumps[c].c, o = i * 4; dists[c].push(Math.hypot(pos[o] - C[0], pos[o + 1] - C[1], pos[o + 2] - C[2])); } }
    // a drawn-out clump is no larger than its own volume allows, whatever the length of its tail
    const vol = clumps.map(() => 0); for (let i = lo; i < hi; i++) { const c = label[i]; if (c >= base) vol[c] += ((j.mat[i * 4 + 3] & 7) === GAS ? 0.0877915 * vel[i * 4 + 3] ** 3 : fm[i * 4]) / Math.max(0.5, surf[i * 4 + 3]); }
    for (let c = base; c < clumps.length; c++) { const d = dists[c].sort((a, b) => a - b); clumps[c].radius = Math.min(d[Math.min(d.length - 1, Math.floor(d.length * 0.93))] * 1.03, 1.3 * Math.cbrt((3 * vol[c]) / (4 * Math.PI))); }
    for (let i = lo; i < hi; i++) {
      const o = i * 4, m = pos[o + 3]; if (m <= 0 || label[i] >= 0) continue; let best = -1, bs = 0;
      for (let c = base; c < clumps.length; c++) { const C = clumps[c], d = Math.hypot(pos[o] - C.c[0], pos[o + 1] - C.c[1], pos[o + 2] - C.c[2]); if (d < C.radius * 1.015) { label[i] = c; break; } const s = C.mass / (d * d); if (s > bs) { bs = s; best = c; } }
      if (label[i] >= 0) continue; count++;
      if (best >= 0) { const C = clumps[best], d = Math.hypot(pos[o] - C.c[0], pos[o + 1] - C.c[1], pos[o + 2] - C.c[2]), v2 = (vel[o] - C.v[0]) ** 2 + (vel[o + 1] - C.v[1]) ** 2 + (vel[o + 2] - C.v[2]) ** 2; if (0.5 * v2 < (G * C.mass) / d) bound += m; else free += m; reach = Math.max(reach, d / C.radius); } else free += m;
    }
    measure();
    // spin from angular momentum and the inertia tensor; what motion is left tells whether the clump is calm
    for (let c = base; c < clumps.length; c++) {
      const C = clumps[c], Lm = [0, 0, 0], I = [0, 0, 0, 0, 0, 0], per = new Map<number, Float64Array>(); C.escape = Math.sqrt((2 * G * C.mass) / C.radius);
      for (let i = lo; i < hi; i++) {
        if (label[i] !== c) continue; const o = i * 4, m = pos[o + 3], x = pos[o] - C.c[0], y = pos[o + 1] - C.c[1], z = pos[o + 2] - C.c[2], u = vel[o] - C.v[0], v = vel[o + 1] - C.v[1], w = vel[o + 2] - C.v[2];
        Lm[0] += m * (y * w - z * v); Lm[1] += m * (z * u - x * w); Lm[2] += m * (x * v - y * u); I[0] += m * (y * y + z * z); I[1] += m * (x * x + z * z); I[2] += m * (x * x + y * y); I[3] -= m * x * y; I[4] -= m * x * z; I[5] -= m * y * z;
        const s = (ref[o + 3] >>> 4) & 63; let q = per.get(s); if (!q) per.set(s, (q = new Float64Array(16))); q[0] += m; q[1] += m * x; q[2] += m * y; q[3] += m * z; const a = rf[o], b = rf[o + 1], d = rf[o + 2]; q[4] += m * a; q[5] += m * b; q[6] += m * d;
        q[7] += m * x * a; q[8] += m * x * b; q[9] += m * x * d; q[10] += m * y * a; q[11] += m * y * b; q[12] += m * y * d; q[13] += m * z * a; q[14] += m * z * b; q[15] += m * z * d;
      }
      C.w = solve3(I, Lm); let e = 0, fast = 0; const lively = (0.1 * C.escape) ** 2;
      for (let i = lo; i < hi; i++) { if (label[i] !== c) continue; const o = i * 4, x = pos[o] - C.c[0], y = pos[o + 1] - C.c[1], z = pos[o + 2] - C.c[2]; const s2 = (vel[o] - C.v[0] - C.w[1] * z + C.w[2] * y) ** 2 + (vel[o + 1] - C.v[1] - C.w[2] * x + C.w[0] * z) ** 2 + (vel[o + 2] - C.v[2] - C.w[0] * y + C.w[1] * x) ** 2; e += pos[o + 3] * s2; if (s2 > lively) fast++; }
      C.rms = Math.sqrt(e / C.mass); C.brisk = fast / Math.max(1, C.count);
      for (const [slot, q] of per) {
        const M = q[0], A = [q[7] - q[1] * q[4] / M, q[8] - q[1] * q[5] / M, q[9] - q[1] * q[6] / M, q[10] - q[2] * q[4] / M, q[11] - q[2] * q[5] / M, q[12] - q[2] * q[6] / M, q[13] - q[3] * q[4] / M, q[14] - q[3] * q[5] / M, q[15] - q[3] * q[6] / M];
        const r = polar(A); C.slots.push({ slot, mass: M, share: M / C.mass, q: r.q, fit: r.fit });
      }
      C.slots.sort((a, b) => b.mass - a.mass);
    }
  });
  return { id: j.id, label, clumps, loose: { bound, free, count, reach } };
}
/** Solves I w = L for a symmetric tensor stored as xx, yy, zz, xy, xz, yz. */
function solve3(I: number[], L: number[]): [number, number, number] {
  const [a, b, c, d, e, f] = I, A = b * c - f * f, B = e * f - d * c, C = d * f - b * e, det = a * A + d * B + e * C; if (Math.abs(det) < 1e-300) return [0, 0, 0];
  const D = a * c - e * e, E = d * e - a * f, F = a * b - d * d; return [(A * L[0] + B * L[1] + C * L[2]) / det, (B * L[0] + D * L[1] + E * L[2]) / det, (C * L[0] + E * L[1] + F * L[2]) / det];
}
/** The rotation closest to a 3x3 matrix (row major), found by following the torque that aligns them. */
function polar(A: number[]): { q: [number, number, number, number]; fit: number } {
  let q: [number, number, number, number] = [0, 0, 0, 1]; const s = Math.hypot(...A); if (s < 1e-300) return { q, fit: 0 }; const M = A.map((x) => x / s);
  // eigenvector of Davenport's matrix for the largest eigenvalue, by shifted power iteration
  const [xx, xy, xz, yx, yy, yz, zx, zy, zz] = M, K = [[xx - yy - zz, yx + xy, zx + xz, zy - yz], [yx + xy, yy - xx - zz, zy + yz, xz - zx], [zx + xz, zy + yz, zz - xx - yy, yx - xy], [zy - yz, xz - zx, yx - xy, xx + yy + zz]];
  let best = -9; for (const start of [[0, 0, 0, 1], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]) {
    let v = start.slice(); for (let it = 0; it < 220; it++) { const w = [0, 1, 2, 3].map((r) => K[r][0] * v[0] + K[r][1] * v[1] + K[r][2] * v[2] + K[r][3] * v[3] + 2.2 * v[r]), l = Math.hypot(...w); v = w.map((x) => x / l); }
    const l = [0, 1, 2, 3].reduce((a, r) => a + v[r] * (K[r][0] * v[0] + K[r][1] * v[1] + K[r][2] * v[2] + K[r][3] * v[3]), 0); if (l > best + 1e-9) { best = l; q = [v[0], v[1], v[2], v[3]]; }
  }
  return { q, fit: best / Math.sqrt(3) };
}
/** Deep inside a body two neighbours can be computed as one heavier particle: nobody sees them, and time runs faster. */
export interface ThinJob { id: number; thin: true; pos: Float32Array; vel: Float32Array; mat: Uint32Array; surf: Float32Array; ref: Uint32Array; lo: number; hi: number; /** per relic slot: distance from its centre inside which particles may be joined */ deep: number[]; cap: number }
export interface ThinResult { id: number; pairs: Uint32Array; singles: Uint32Array }
function thin(j: ThinJob): ThinResult {
  const { pos, vel, mat, surf, ref, lo, hi, deep, cap } = j, rf = new Float32Array(ref.buffer, ref.byteOffset, ref.length), can: number[] = [], used = new Uint8Array(hi - lo), pairs: number[] = [], singles: number[] = []; let H = 0;
  for (let i = lo; i < hi; i++) { const o = i * 4; if (pos[o + 3] <= 0) continue; if (Math.hypot(surf[o], surf[o + 1], surf[o + 2]) < 0.14 && pos[o + 3] < cap && Math.hypot(rf[o], rf[o + 1], rf[o + 2]) < (deep[(ref[o + 3] >>> 4) & 63] ?? 0)) { can.push(i); H += vel[o + 3]; } }
  if (can.length > 200) {
    const L = (H / can.length) * 0.6, size = 1 << 16, head = new Int32Array(size).fill(-1), next = new Int32Array(hi - lo), c = (i: number, a: number) => Math.floor(pos[i * 4 + a] / L), key = (x: number, y: number, z: number) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & (size - 1);
    for (const i of can) { const h = key(c(i, 0), c(i, 1), c(i, 2)); next[i - lo] = head[h]; head[h] = i; }
    for (const i of can) {
      if (used[i - lo]) continue; let best = -1, bd = L * L; const m = pos[i * 4 + 3], id = mat[i * 4 + 3] & 7;
      for (let z = -1; z <= 1; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) for (let q = head[key(c(i, 0) + x, c(i, 1) + y, c(i, 2) + z)]; q >= 0; q = next[q - lo]) {
        if (q === i || used[q - lo] || (mat[q * 4 + 3] & 7) !== id) continue; const r = pos[q * 4 + 3] / m; if (r > 2.6 || r < 0.38) continue; const d = (pos[q * 4] - pos[i * 4]) ** 2 + (pos[q * 4 + 1] - pos[i * 4 + 1]) ** 2 + (pos[q * 4 + 2] - pos[i * 4 + 2]) ** 2; if (d < bd) { bd = d; best = q; }
      }
      if (best >= 0) { used[i - lo] = used[best - lo] = 1; pairs.push(i, best); }
    }
  }
  for (let i = lo; i < hi; i++) if (pos[i * 4 + 3] > 0 && !used[i - lo]) singles.push(i);
  return { id: j.id, pairs: new Uint32Array(pairs), singles: new Uint32Array(singles) };
}
self.onmessage = (e: MessageEvent<ClusterJob | ThinJob>) => {
  const post = (m: unknown, t: ArrayBuffer[]) => (self as unknown as Worker).postMessage(m, t);
  if ('thin' in e.data) { const r = thin(e.data); post(r, [r.pairs.buffer as ArrayBuffer, r.singles.buffer as ArrayBuffer]); } else { const r = run(e.data); post(r, [r.label.buffer as ArrayBuffer]); }
};
