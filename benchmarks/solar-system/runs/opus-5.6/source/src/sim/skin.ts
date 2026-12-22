// Ties the vertices of a body's surface mesh to the particles beneath it. Computed once per template, while loading.
import type { Template } from './build.ts';

export const SKIN_K = 28;
export const NONE = 0xffffffff;
export interface SkinTable { grid: number; verts: number; index: Uint32Array }

/** Mesh cells per cube-face edge for a template: a little finer than the particles, so the mesh loses nothing. */
export const skinGrid = (n: number) => (n > 60000 ? 72 : n > 40000 ? 64 : n > 20000 ? 52 : n > 10000 ? 40 : 32);

// columns of the face matrices used by gridDir() in the shaders; the order must match
const FACES = [[0, 1, 0, 0, 0, 1, 1, 0, 0], [0, -1, 0, 0, 0, 1, -1, 0, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [1, 0, 0, 0, 0, 1, 0, -1, 0], [0, 1, 0, -1, 0, 0, 0, 0, 1], [0, 1, 0, 1, 0, 0, 0, 0, -1]];

/** For every surface vertex: the particles closest to it, nearest first. */
export function buildSkin(t: Template): SkinTable {
  const grid = skinGrid(t.n), w = grid + 1, verts = 6 * w * w, index = new Uint32Array(verts * SKIN_K).fill(NONE), s = t.spacing, h = 2.6 * s, cell = h;
  const dim = Math.ceil(2.2 / cell) + 1, at = (x: number) => Math.min(dim - 1, Math.max(0, Math.floor((x + 1.1) / cell))), heads = new Int32Array(dim * dim * dim).fill(-1), next = new Int32Array(t.n).fill(-1);
  for (let i = 0; i < t.n; i++) {
    const x = t.pos[i * 3], y = t.pos[i * 3 + 1], z = t.pos[i * 3 + 2]; if (x * x + y * y + z * z < (1 - 3.2 * s) ** 2) continue;
    const c = at(x) + dim * (at(y) + dim * at(z)); next[i] = heads[c]; heads[c] = i;
  }
  const bd = new Float64Array(SKIN_K), bi = new Int32Array(SKIN_K); let v = 0;
  for (let f = 0; f < 6; f++) for (let j = 0; j < w; j++) for (let i = 0; i < w; i++, v++) {
    const a = Math.tan(((i / grid) * 2 - 1) * (Math.PI / 4)), b = Math.tan(((j / grid) * 2 - 1) * (Math.PI / 4)), M = FACES[f];
    let x = M[0] * a + M[3] * b + M[6], y = M[1] * a + M[4] * b + M[7], z = M[2] * a + M[5] * b + M[8]; const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
    let n = 0; const cx = at(x), cy = at(y), cz = at(z);
    for (let gz = Math.max(0, cz - 1); gz <= Math.min(dim - 1, cz + 1); gz++) for (let gy = Math.max(0, cy - 1); gy <= Math.min(dim - 1, cy + 1); gy++) for (let gx = Math.max(0, cx - 1); gx <= Math.min(dim - 1, cx + 1); gx++) {
      for (let p = heads[gx + dim * (gy + dim * gz)]; p >= 0; p = next[p]) {
        const dx = t.pos[p * 3] - x, dy = t.pos[p * 3 + 1] - y, dz = t.pos[p * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz;
        if (d > h * h || (n === SKIN_K && d >= bd[n - 1])) continue;
        let k = n < SKIN_K ? n++ : n - 1; while (k > 0 && bd[k - 1] > d) { bd[k] = bd[k - 1]; bi[k] = bi[k - 1]; k--; } bd[k] = d; bi[k] = p;
      }
    }
    for (let k = 0; k < n; k++) index[v * SKIN_K + k] = bi[k];
  }
  return { grid, verts, index };
}
