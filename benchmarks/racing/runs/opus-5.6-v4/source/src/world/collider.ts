// Collision data. Drivable surfaces are the very triangles that get rendered; walls are 2D segments with a height span.
import { clamp } from '../core/math.ts';

export const SURF = { asphalt: 0, kerb: 1, stone: 2, sand: 3, gravel: 4, grass: 5, rock: 6 } as const;
export const SURF_NAMES = ['asphalt', 'kerb', 'stone', 'sand', 'gravel', 'grass', 'rock'];

/** Uniform XZ grid over triangles with exact height queries. */
export class TriGrid {
  private P: number[] = []; private S: number[] = []; private cells = new Map<number, number[]>(); private c = 3; count = 0;
  add(pos: ArrayLike<number>, idx: ArrayLike<number>, surf: number) {
    for (let k = 0; k < idx.length; k += 3) {
      const a = idx[k] * 3, b = idx[k + 1] * 3, d = idx[k + 2] * 3, ax = pos[a], az = pos[a + 2], bx = pos[b], bz = pos[b + 2], cx = pos[d], cz = pos[d + 2];
      const area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax); if (Math.abs(area) < 1e-7) continue; const id = this.count++;
      this.P.push(ax, pos[a + 1], az, bx, pos[b + 1], bz, cx, pos[d + 1], cz); this.S.push(surf);
      const c = this.c, x0 = Math.floor(Math.min(ax, bx, cx) / c), x1 = Math.floor(Math.max(ax, bx, cx) / c), z0 = Math.floor(Math.min(az, bz, cz) / c), z1 = Math.floor(Math.max(az, bz, cz) / c);
      for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const key = (i + 4096) * 8192 + j + 4096; let l = this.cells.get(key); if (!l) this.cells.set(key, (l = [])); l.push(id); }
    }
  }
  /** Highest triangle at (x,z) that is not above yMax. Returns its height or -Infinity; o receives normal and surface. */
  height(x: number, z: number, yMax: number, o?: { x: number; y: number; z: number; surf: number }) {
    const l = this.cells.get((Math.floor(x / this.c) + 4096) * 8192 + Math.floor(z / this.c) + 4096); let best = -Infinity, bi = -1; if (!l) return best; const P = this.P;
    for (const id of l) {
      const i = id * 9, ax = P[i], az = P[i + 2], ux = P[i + 3] - ax, uz = P[i + 5] - az, vx = P[i + 6] - ax, vz = P[i + 8] - az, d = ux * vz - uz * vx, px = x - ax, pz = z - az, a = (px * vz - pz * vx) / d, b = (ux * pz - uz * px) / d;
      if (a < -1e-5 || b < -1e-5 || a + b > 1.00001) continue; const y = P[i + 1] + a * (P[i + 4] - P[i + 1]) + b * (P[i + 7] - P[i + 1]); if (y <= yMax && y > best) { best = y; bi = id; }
    }
    if (o && bi >= 0) { const i = bi * 9, ux = P[i + 3] - P[i], uy = P[i + 4] - P[i + 1], uz = P[i + 5] - P[i + 2], vx = P[i + 6] - P[i], vy = P[i + 7] - P[i + 1], vz = P[i + 8] - P[i + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const n = (ny < 0 ? -1 : 1) / Math.hypot(nx, ny, nz); nx *= n; ny *= n; nz *= n; o.x = nx; o.y = ny; o.z = nz; o.surf = this.S[bi]; }
    return best;
  }
}

export type WallKind = 'rail' | 'stone' | 'building' | 'rock' | 'wood' | 'post';
/** Vertical wall piece. (nx,nz) points to the side cars come from. */
export interface Wall { ax: number; az: number; bx: number; bz: number; y0: number; y1: number; nx: number; nz: number; kind: WallKind; /** how far the wall counts beyond its ends A and B */ ext: [number, number]; /** wall that meets it at an angle there, -1 if none */ nb: [number, number] }
export interface Post { x: number; z: number; r: number; y0: number; y1: number; kind: WallKind }

export class Barriers {
  walls: Wall[] = []; posts: Post[] = []; private cells = new Map<number, number[]>(); private pc = new Map<number, number[]>(); private c = 8;
  private key(i: number, j: number) { return (i + 4096) * 8192 + j + 4096; }
  addWall(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, kind: WallKind, towardX: number, towardZ: number) {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (l < 1e-4) return; let nx = dz / l, nz = -dx / l; if ((towardX - ax) * nx + (towardZ - az) * nz < 0) { nx = -nx; nz = -nz; }
    const id = this.walls.push({ ax, az, bx, bz, y0, y1, nx, nz, kind, ext: [0.12, 0.12], nb: [-1, -1] }) - 1, n = Math.max(1, Math.ceil(l / 4)); const seen = new Set<number>(); for (let k = 0; k <= n; k++) { const x = ax + dx * k / n, z = az + dz * k / n; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = this.key(Math.floor((x + i * 1.5) / this.c), Math.floor((z + j * 1.5) / this.c)); if (seen.has(q)) continue; seen.add(q); let L = this.cells.get(q); if (!L) this.cells.set(q, (L = [])); L.push(id); } }
  }
  /** Closed convex footprint (counter-clockwise or clockwise), facing outwards. */
  addBox(pts: [number, number][], y0: number, y1: number, kind: WallKind) { let cx = 0, cz = 0; for (const p of pts) { cx += p[0] / pts.length; cz += p[1] / pts.length; } for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; this.addWall(a[0], a[1], b[0], b[1], y0, y1, kind, a[0] + b[0] - cx, a[1] + b[1] - cz); } }
  addPost(x: number, z: number, r: number, y0: number, y1: number, kind: WallKind) { const id = this.posts.push({ x, z, r, y0, y1, kind }) - 1, e = Math.max(0, r - 1), c = this.c; for (let j = Math.floor((z - e) / c); j <= Math.floor((z + e) / c); j++) for (let i = Math.floor((x - e) / c); i <= Math.floor((x + e) / c); i++) { const k = this.key(i, j); let L = this.pc.get(k); if (!L) this.pc.set(k, (L = [])); L.push(id); } } // boulders are filed in every cell they reach
  /** Cars touch the thin wall lines with their four corners only. A free wall end or a sharp outer corner could therefore enter the body between two of them:
   *  each gets a round core just behind its faces, which the closest-point test of the posts finds everywhere. Inner corners are closed instead, by letting
   *  both walls count beyond the joint. Runs last and moves nothing. */
  cores(R = 0.12) {
    type End = { x: number; z: number; ux: number; uz: number; w: Wall; id: number; i: 0 | 1 }; const ends: End[] = [], grid = new Map<number, End[]>(), key = (i: number, j: number) => (i + 8192) * 32768 + j + 8192, seen = new Set<End>(); let free = 0, corner = 0;
    for (const [id, w] of this.walls.entries()) { const l = Math.hypot(w.bx - w.ax, w.bz - w.az), ux = (w.bx - w.ax) / l, uz = (w.bz - w.az) / l; for (const e of [{ x: w.ax, z: w.az, ux, uz, w, id, i: 0 }, { x: w.bx, z: w.bz, ux: -ux, uz: -uz, w, id, i: 1 }] as End[]) { ends.push(e); const k = key(Math.floor(e.x), Math.floor(e.z)); (grid.get(k) ?? grid.set(k, []).get(k)!).push(e); } }
    for (const e of ends) {
      if (seen.has(e)) continue; const at: End[] = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const q of grid.get(key(Math.floor(e.x) + i, Math.floor(e.z) + j)) ?? []) if (Math.hypot(q.x - e.x, q.z - e.z) < 0.08 && q.w.y0 < e.w.y1 && q.w.y1 > e.w.y0) at.push(q); for (const q of at) seen.add(q);
      const on = (p: End, q: End) => p.ux * q.ux + p.uz * q.uz < -0.9, through = at.some(p => at.some(q => on(p, q))); // two of them form one continuous front
      for (const p of at) { const next = at.some(q => on(p, q)), side = at.find(q => q !== p && Math.abs(p.ux * q.ux + p.uz * q.uz) < 0.9); p.w.ext[p.i] = next ? 0.12 : through ? -0.5 : 0; p.w.nb[p.i] = !through && side ? side.id : -1; } // a wall that vanishes between two fronts starts counting half a metre in
      if (at.length === 1) { free++; this.addPost(e.x + (e.ux - e.w.nx) * R, e.z + (e.uz - e.w.nz) * R, R, e.w.y0, e.w.y1, e.w.kind); continue; }
      if (through) continue;
      const a = at[0], b = at[1], c = a.ux * b.ux + a.uz * b.uz; if (c > 0.98 || b.ux * a.w.nx + b.uz * a.w.nz > -0.05) continue; // opens towards the road: the walls themselves catch the car
      const mx = a.ux + b.ux, mz = a.uz + b.uz, m = R / Math.sqrt((1 - c) / 2) / Math.hypot(mx, mz); corner++; this.addPost(e.x + mx * m, e.z + mz * m, R, Math.min(a.w.y0, b.w.y0), Math.max(a.w.y1, b.w.y1), a.w.kind);
    }
    return { free, corner };
  }
  /** Reach of a wall beyond end i for a car at (x,z): an inner corner is closed for whoever stands on the open side of both walls. */
  reach(w: Wall, i: 0 | 1, x: number, z: number) {
    if (w.nb[i] < 0) return w.ext[i]; const q = this.walls[w.nb[i]], L = Math.hypot(w.bx - w.ax, w.bz - w.az), M = Math.hypot(q.bx - q.ax, q.bz - q.az), s = i ? -1 : 1, ex = i ? w.bx : w.ax, ez = i ? w.bz : w.az, r = Math.hypot(q.ax - ex, q.az - ez) < 0.08 ? 1 : -1, ux = (w.bx - w.ax) / L * s, uz = (w.bz - w.az) / L * s, vx = (q.bx - q.ax) / M * r, vz = (q.bz - q.az) / M * r;
    const a = Math.sign((x - w.ax) * w.nx + (z - w.az) * w.nz), b = Math.sign((x - q.ax) * q.nx + (z - q.az) * q.nz); return (vx * w.nx + vz * w.nz) * a > 0.42 && (ux * q.nx + uz * q.nz) * b > 0.42 ? 1.5 : w.ext[i];
  }
  /** Collects ids of walls and posts near a point. */
  near(x: number, z: number, r: number, walls: number[], posts: number[]) {
    walls.length = 0; posts.length = 0; const c = this.c, x0 = Math.floor((x - r) / c), x1 = Math.floor((x + r) / c), z0 = Math.floor((z - r) / c), z1 = Math.floor((z + r) / c);
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const k = this.key(i, j), a = this.cells.get(k), b = this.pc.get(k); if (a) for (const q of a) if (!walls.includes(q)) walls.push(q); if (b) for (const q of b) if (!posts.includes(q)) posts.push(q); }
  }
  /** Distance along a horizontal ray to the first wall higher than y, or max. Used by the chase camera. */
  ray(x: number, y: number, z: number, dx: number, dz: number, max: number) {
    const w: number[] = [], p: number[] = []; this.near(x + dx * max / 2, z + dz * max / 2, max / 2 + 1, w, p); let best = max;
    for (const i of w) { const s = this.walls[i]; if (y > s.y1 + 0.2 || y < s.y0 - 0.5) continue; const ex = s.bx - s.ax, ez = s.bz - s.az, d = dx * ez - dz * ex; if (Math.abs(d) < 1e-9) continue; const t = ((s.ax - x) * ez - (s.az - z) * ex) / d, u = ((s.ax - x) * dz - (s.az - z) * dx) / d; if (t > 0 && t < best && u >= 0 && u <= 1) best = t; }
    for (const i of p) { const s = this.posts[i]; if (y > s.y1) continue; const ox = s.x - x, oz = s.z - z, t = clamp(ox * dx + oz * dz, 0, max), d = Math.hypot(ox - dx * t, oz - dz * t), r = s.r + 0.1; if (d < r) best = Math.min(best, Math.max(0, t - Math.sqrt(r * r - d * d))); } return best;
  }
}
