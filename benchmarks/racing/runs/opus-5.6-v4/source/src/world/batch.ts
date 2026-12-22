// Static geometry collector. Everything made of scanned building materials ends up in ONE chunk per stretch of street (the shader picks the
// scan by layer number), so a street full of detail is a handful of draw calls. Small detail has its own index list and is skipped far away.
import type { Geo } from '../car/prims.ts';

/** Layers of the building-material array texture, in order. */
export const PBR_LAYERS = ['plasterA', 'plasterB', 'plasterC', 'plasterStone', 'stoneCream', 'stoneBlock', 'stoneDry', 'roofTile', 'paving', 'cobble', 'concrete', 'woodPaint', 'woodRaw', 'metalPaint', 'fabric', 'boulder'];
const LAYER = new Map(PBR_LAYERS.map((n, i) => [n, i]));
export interface Chunk { mat: string; cell: number; pos: number[]; nor: number[]; uv: number[]; col: number[]; layer: number[]; grime: number[]; lit: number[]; idx: number[]; fine: number[] }
export type M4 = { x: number; y: number; z: number; rot: number; sx?: number; sy?: number; sz?: number; pitch?: number };
export class Batch {
  chunks = new Map<string, Chunk>(); private cellFn: (x: number, z: number, coarse: boolean) => number; tris = 0; fineTris = 0; /** while set, everything added counts as small detail */ fine = false;
  constructor(cellFn: (x: number, z: number, coarse: boolean) => number) { this.cellFn = cellFn; }
  cellOf(x: number, z: number) { return this.cellFn(x, z, false); }
  /** Adds a part. rot turns clockwise seen from above; the part's own -z then points to heading rot. */
  add(name: string, g: Geo, m: M4, color: [number, number, number] = [1, 1, 1], o: { grimeBase?: number; lit?: number; cell?: number; uvScale?: number; fine?: boolean } = {}) {
    const base = name.split(':')[0], dirty = name.endsWith(':g'), layer = LAYER.get(base), mat = layer === undefined ? name : 'pbr', cell = layer === undefined ? this.cellFn(m.x || g.pos[0], m.z || g.pos[2], true) : o.cell ?? this.cellFn(m.x, m.z, false), key = mat + '|' + cell; let c = this.chunks.get(key); if (!c) this.chunks.set(key, (c = { mat, cell, pos: [], nor: [], uv: [], col: [], layer: [], grime: [], lit: [], idx: [], fine: [] }));
    const cs = Math.cos(m.rot), sn = Math.sin(m.rot), sx = m.sx ?? 1, sy = m.sy ?? 1, sz = m.sz ?? 1, b = c.pos.length / 3, n = g.pos.length / 3, cp = Math.cos(m.pitch ?? 0), sp = Math.sin(m.pitch ?? 0), k = o.uvScale ?? 1, P = c.pos, N = c.nor, gc = (g as any).col as number[] | undefined, lits = (g as any).lits as number[] | undefined, G = g.pos, H = g.nor;
    for (let i = 0; i < n; i++) {
      const j = i * 3, x = G[j] * sx; let y = G[j + 1] * sy, z = G[j + 2] * sz; if (m.pitch) { const t = y * cp - z * sp; z = y * sp + z * cp; y = t; } P.push(m.x + x * cs - z * sn, m.y + y, m.z + x * sn + z * cs);
      const nx = H[j] / sx; let ny = H[j + 1] / sy, nz = H[j + 2] / sz; if (m.pitch) { const t = ny * cp - nz * sp; nz = ny * sp + nz * cp; ny = t; } const l = Math.hypot(nx, ny, nz) || 1; N.push((nx * cs - nz * sn) / l, ny / l, (nx * sn + nz * cs) / l);
      if (g.uv) c.uv.push(g.uv[i * 2] * k, g.uv[i * 2 + 1] * k); else { const ax = Math.abs(H[j]), ay = Math.abs(H[j + 1]), az = Math.abs(H[j + 2]); if (ay > ax && ay > az) c.uv.push(x * k, z * k); else if (ax > az) c.uv.push(z * k, G[j + 1] * sy * k); else c.uv.push(x * k, G[j + 1] * sy * k); }
      if (gc) c.col.push(color[0] * gc[j], color[1] * gc[j + 1], color[2] * gc[j + 2]); else c.col.push(color[0], color[1], color[2]); c.layer.push(layer ?? 0); c.grime.push(dirty && o.grimeBase !== undefined ? m.y + G[j + 1] * sy - o.grimeBase : 9); c.lit.push(lits ? lits[i] : o.lit ?? 0);
    }
    // winding follows the normals, whatever the source or mirroring did
    const put = (I: number[], out: number[]) => { for (let t = 0; t < I.length; t += 3) { const i = I[t] + b, j = I[t + 1] + b, q = I[t + 2] + b, ax = P[i * 3], ay = P[i * 3 + 1], az = P[i * 3 + 2], ux = P[j * 3] - ax, uy = P[j * 3 + 1] - ay, uz = P[j * 3 + 2] - az, wx = P[q * 3] - ax, wy = P[q * 3 + 1] - ay, wz = P[q * 3 + 2] - az, d = (uy * wz - uz * wy) * (N[i * 3] + N[j * 3] + N[q * 3]) + (uz * wx - ux * wz) * (N[i * 3 + 1] + N[j * 3 + 1] + N[q * 3 + 1]) + (ux * wy - uy * wx) * (N[i * 3 + 2] + N[j * 3 + 2] + N[q * 3 + 2]); if (d >= 0) out.push(i, j, q); else out.push(i, q, j); } }, small = o.fine ?? this.fine; put(g.idx, small ? c.fine : c.idx); const F = (g as any).fine as number[] | undefined; if (F) put(F, c.fine);
    this.tris += (g.idx.length + (F?.length ?? 0)) / 3; this.fineTris += ((small ? g.idx.length : 0) + (F?.length ?? 0)) / 3;
  }
}
