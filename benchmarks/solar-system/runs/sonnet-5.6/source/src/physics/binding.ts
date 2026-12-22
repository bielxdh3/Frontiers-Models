// How a settled interior is dressed for drawing: each particle's rest
// neighbours (to follow its rotation and notice when matter tears apart) and a
// cube-sphere skin whose every vertex rides on the four nearest surface particles.

import { cubeSphereData } from '../gfx/mesh';
import type { Template } from './templates';

export const NEIGHBOURS = 8;
/** Bytes per skin vertex: direction, four particle indices, four weights. */
export const SKIN_VERTEX = 12 + 16 + 16;

export interface SkinMesh {
  vertices: ArrayBuffer;
  indices: Uint32Array;
}

export interface TemplateBinding {
  neighbours: Uint32Array; // count * NEIGHBOURS, template-relative
  surface: Uint8Array; // 1 for particles of the outer shell
  mesh: SkinMesh;
}

/** A hashed grid over points in the unit ball. */
class Grid {
  private heads: Int32Array;
  private next: Int32Array;
  private readonly n: number;

  constructor(private pos: Float32Array, ids: number[], private cell: number) {
    this.n = Math.ceil(2.6 / cell) + 2;
    this.heads = new Int32Array(this.n ** 3).fill(-1);
    this.next = new Int32Array(pos.length / 3).fill(-1);
    for (const i of ids) {
      const k = this.index(this.coord(pos[i * 3]), this.coord(pos[i * 3 + 1]), this.coord(pos[i * 3 + 2]));
      this.next[i] = this.heads[k];
      this.heads[k] = i;
    }
  }

  private coord(v: number): number {
    return Math.min(this.n - 1, Math.max(0, Math.floor((v + 1.3) / this.cell)));
  }

  private index(x: number, y: number, z: number): number {
    return x + this.n * (y + this.n * z);
  }

  /** The `k` nearest points to (x,y,z), sorted by distance, searching outwards. */
  nearest(x: number, y: number, z: number, k: number, skip: number, ids: Int32Array, d2: Float64Array): number {
    let found = 0;
    const cx = this.coord(x), cy = this.coord(y), cz = this.coord(z);
    const push = (j: number, q: number) => {
      if (found === k && q >= d2[k - 1]) return;
      let s = found === k ? k - 1 : found;
      while (s > 0 && d2[s - 1] > q) {
        d2[s] = d2[s - 1];
        ids[s] = ids[s - 1];
        s--;
      }
      d2[s] = q;
      ids[s] = j;
      if (found < k) found++;
    };
    for (let ring = 1; ring <= this.n; ring++) {
      for (let dz = -ring; dz <= ring; dz++) {
        for (let dy = -ring; dy <= ring; dy++) {
          for (let dx = -ring; dx <= ring; dx++) {
            // only the new outer layer of cells after the first pass
            if (ring > 1 && Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) < ring) continue;
            const gx = cx + dx, gy = cy + dy, gz = cz + dz;
            if (gx < 0 || gy < 0 || gz < 0 || gx >= this.n || gy >= this.n || gz >= this.n) continue;
            for (let j = this.heads[this.index(gx, gy, gz)]; j >= 0; j = this.next[j]) {
              if (j === skip) continue;
              const ex = this.pos[j * 3] - x, ey = this.pos[j * 3 + 1] - y, ez = this.pos[j * 3 + 2] - z;
              push(j, ex * ex + ey * ey + ez * ez);
            }
          }
        }
      }
      // everything closer than one more ring of cells has now been seen
      if (found === k && Math.sqrt(d2[k - 1]) <= ring * this.cell) break;
    }
    return found;
  }
}

export function skinResolution(count: number): number {
  return count >= 16000 ? 128 : count >= 5000 ? 96 : 64;
}

const meshes = new Map<number, ReturnType<typeof cubeSphereData>>();

export function bindTemplate(t: Template): TemplateBinding {
  const n = t.count;
  const pos = t.pos;
  const sp = t.spacing;
  const surface = new Uint8Array(n);
  const outer: number[] = [];
  const all: number[] = [];
  for (let i = 0; i < n; i++) {
    all.push(i);
    if (Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]) > 1 - 1.35 * sp) {
      surface[i] = 1;
      outer.push(i);
    }
  }

  const grid = new Grid(pos, all, sp * 1.3);
  const neighbours = new Uint32Array(n * NEIGHBOURS);
  const ids = new Int32Array(NEIGHBOURS), d2 = new Float64Array(NEIGHBOURS);
  for (let i = 0; i < n; i++) {
    const found = grid.nearest(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], NEIGHBOURS, i, ids, d2);
    for (let k = 0; k < NEIGHBOURS; k++) neighbours[i * NEIGHBOURS + k] = ids[Math.min(k, found - 1)];
  }

  const res = skinResolution(n);
  let data = meshes.get(res);
  if (!data) {
    data = cubeSphereData(res);
    meshes.set(res, data);
  }
  const verts = data.verts.length / 3;
  const buffer = new ArrayBuffer(verts * SKIN_VERTEX);
  const f = new Float32Array(buffer), u = new Uint32Array(buffer);
  const shell = new Grid(pos, outer, sp * 1.6);
  const four = new Int32Array(4), q = new Float64Array(4);
  const depth = 1 - 0.45 * sp;
  const soft = (0.75 * sp) ** 2;
  for (let v = 0; v < verts; v++) {
    const x = data.verts[v * 3], y = data.verts[v * 3 + 1], z = data.verts[v * 3 + 2];
    const found = shell.nearest(x * depth, y * depth, z * depth, 4, -1, four, q);
    let sum = 0;
    const w = [0, 0, 0, 0];
    for (let k = 0; k < 4; k++) {
      // Gaussian weights, relative to the closest so they never all vanish
      w[k] = k < found ? Math.exp(-(q[k] - q[0]) / soft) : 0;
      sum += w[k];
    }
    const o = (v * SKIN_VERTEX) / 4;
    f[o] = x;
    f[o + 1] = y;
    f[o + 2] = z;
    for (let k = 0; k < 4; k++) {
      u[o + 3 + k] = four[Math.min(k, found - 1)];
      f[o + 7 + k] = w[k] / sum;
    }
  }
  return { neighbours, surface, mesh: { vertices: buffer, indices: data.idx } };
}
