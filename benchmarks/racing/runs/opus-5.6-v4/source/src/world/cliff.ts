// Rock cladding of the road cuts: a displaced sheet over the terrain with beds, joints and loose blocks, so the wall has a broken silhouette
// instead of the smooth heightfield. Its rim dips under the ground on all sides.
import { clamp, fbm2, hash2, lerp, mod, noise2, smooth } from '../core/math.ts';
import type { World } from './world.ts';

export interface RockSheet { pos: Float32Array; nor: Float32Array; idx: Uint32Array; s: number }
/** Height field of fractured rock over a wall parametrised by distance along it and height; 0..~1.2 m. */
function fracture(u: number, v: number, seed: number) {
  const tilt = v + u * 0.10 + noise2(u * 0.05, v * 0.08, seed) * 1.3, bed = Math.floor(tilt / 1.55 + noise2(u * 0.021, 3.1, seed + 1) * 0.7), f = tilt / 1.55 + noise2(u * 0.021, 3.1, seed + 1) * 0.7 - bed; let d1 = 9, d2 = 9, id = 0; const x = u * (0.30 + 0.08 * hash2(bed, 5, seed)) + hash2(bed, 1, seed) * 7, y = tilt * 0.62, i0 = Math.floor(x), j0 = Math.floor(y);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = i0 + i, b = j0 + j, px = a + 0.15 + 0.7 * hash2(a, b, seed + 2), py = b + 0.15 + 0.7 * hash2(a, b, seed + 3), d = Math.max(Math.abs(px - x) * 0.9, Math.abs(py - y)) * 0.6 + Math.hypot(px - x, py - y) * 0.4; if (d < d1) { d2 = d1; d1 = d; id = hash2(a, b, seed + 4); } else if (d < d2) d2 = d; }
  const joint = smooth(0.10, 0.0, d2 - d1), lip = smooth(0.0, 0.10, f) * (1 - 0.35 * f); return 0.62 * id + 0.34 * lip * (0.6 + 0.4 * hash2(bed, 9, seed)) - 0.34 * joint + 0.30 * fbm2(u * 0.55, v * 0.6, 3, seed + 5) + 0.35 * noise2(u * 0.09, v * 0.10, seed + 6);
}
export function buildCliffs(W: World): RockSheet[] {
  const T = W.track, G = W.terrain, out: RockSheet[] = [], DS = 0.6, DV = 0.55, ROWS = 34; W.terrain.cuts.forEach((K, ki) => {
    if (K.height < 5) return; const s0 = K.from - 6, len = mod(K.to - K.from, T.length) + 12, chunk = 54, parts = Math.ceil(len / chunk);
    for (let c = 0; c < parts; c++) {
      const a = s0 + len * c / parts, b = s0 + len * (c + 1) / parts, N = Math.round((b - a) / DS), pos = new Float32Array((N + 1) * ROWS * 3), nor = new Float32Array((N + 1) * ROWS * 3), idx: number[] = [], solid: number[] = [];
      for (let i = 0; i <= N; i++) {
        const s = lerp(a, b, i / N), f = T.frame(s), at = (d: number) => { const x = f.x + f.rx * K.side * d, z = f.z + f.rz * K.side * d; return [x, G.height(x, z), z]; }, edge = smooth(0, 7, s - s0) * smooth(0, 7, s0 + len - s); let d = f.hw + 3.75, p = at(d), v = 0, steepest = 0;
        for (let r = 0; r < ROWS; r++) {
          const n = G.normal(p[0], p[2], 1.1), st = smooth(0.90, 0.74, n.y); steepest = Math.max(steepest, st); const rim = smooth(0, 3, r) * smooth(ROWS - 1, ROWS - 5, r), k = st * edge * rim, h = lerp(-0.45, clamp(0.10 + fracture(s, p[1], 700 + ki * 31), -0.3, 1.5), k); let nx = n.x, ny = n.y * 0.55, nz = n.z; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
          let x = p[0] + nx * h, z = p[2] + nz * h; const q = (x - f.x) * f.rx * K.side + (z - f.z) * f.rz * K.side; if (q < f.hw + 3.25) { x += f.rx * K.side * (f.hw + 3.25 - q); z += f.rz * K.side * (f.hw + 3.25 - q); } const o = (i * ROWS + r) * 3; pos[o] = x; pos[o + 1] = p[1] + ny * h; pos[o + 2] = z;
          let g = 0; while (g < DV && d < f.hw + 40) { const w = at(d + 0.12); g += Math.hypot(0.12, w[1] - p[1]); p = w; d += 0.12; } v += g;
        }
        solid.push(steepest * edge);
      }
      for (let i = 0; i < N; i++) for (let r = 0; r < ROWS - 1; r++) { const p = i * ROWS + r, q = p + ROWS; if (K.side > 0) idx.push(p, p + 1, q, q, p + 1, q + 1); else idx.push(p, q, p + 1, q, q + 1, p + 1); }
      for (let t = 0; t < idx.length; t += 3) { const A = idx[t] * 3, B = idx[t + 1] * 3, C = idx[t + 2] * 3, ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], wx = pos[C] - pos[A], wy = pos[C + 1] - pos[A + 1], wz = pos[C + 2] - pos[A + 2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; for (const e of [A, B, C]) { nor[e] += nx; nor[e + 1] += ny; nor[e + 2] += nz; } } let flip = 0; for (let e = 0; e < nor.length; e += 3) { const l = Math.hypot(nor[e], nor[e + 1], nor[e + 2]) || 1; nor[e] /= l; nor[e + 1] /= l; nor[e + 2] /= l; flip += nor[e + 1]; } if (flip < 0) { for (let e = 0; e < nor.length; e++) nor[e] *= -1; for (let t = 0; t < idx.length; t += 3) { const m = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = m; } }
      out.push({ pos, nor, idx: new Uint32Array(idx), s: (a + b) / 2 });
      for (let i = 0; i < N; i += 4) { const j = Math.min(N, i + 4); if (Math.min(solid[i], solid[j]) < 0.6) continue; const q = (k: number) => { const s = lerp(a, b, k / N), f = T.frame(s), d = f.hw + 4.3; return { x: f.x + f.rx * K.side * d, z: f.z + f.rz * K.side * d, y: f.y, f }; }, A = q(i), B = q(j); W.bars.addWall(A.x, A.z, B.x, B.z, Math.min(A.y, B.y) - 2, Math.max(A.y, B.y) + 5, 'rock', A.f.x, A.f.z); }
    }
  }); return out;
}
