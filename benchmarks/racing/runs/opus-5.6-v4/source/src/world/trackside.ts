// Everything placed by arc length along the road: walls, rails, gantry, lamps, flags, boards, signs, beach and roadside furniture.
import { box, merge, move, sheet, tube } from '../car/prims.ts';
import type { Geo } from '../car/prims.ts';
import type { P2, V3 } from '../car/solid.ts';
import { Rng, lerp, mod, noise2, smooth } from '../core/math.ts';
import { Batch } from './batch.ts';
import type { WallKind } from './collider.ts';
import { props } from './propGeo.ts';
import type { PropPart, Rgb } from './propGeo.ts';
import type { World } from './world.ts';

export interface LampLight { x: number; y: number; z: number; r: number; color: Rgb; dir?: [number, number, number]; cone?: number; kind: 'street' | 'flood' | 'window' | 'accent' }
export interface Flag { x: number; y: number; z: number; rot: number; w: number; h: number; c: Rgb; c2: Rgb; phase: number }
export type Face = 'road' | 'away' | 'along' | 'against';
export const STONE: Rgb = [0.40, 0.355, 0.28], PALE: Rgb = [0.52, 0.48, 0.40], STEEL: Rgb = [0.33, 0.34, 0.35], IRON: Rgb = [0.035, 0.040, 0.042];
/** furniture that is not worth drawing beyond the detail range */
const SMALL = new Set(['chair', 'cafe table', 'crate', 'bin', 'bollard', 'planter', 'barrel', 'bench', 'lifebuoy', 'beach fence', 'delineator', 'milestone', 'straw bale', 'fence', 'log pile', 'tyre stack', 'stone post']);
const ID = { x: 0, y: 0, z: 0, rot: 0 };
export const ring = (a: number, b: number, L: number) => { const d = mod(a - b, L); return d > L / 2 ? d - L : d; };

/** Atlas window for one line of lettering: row index, text height in metres, quad size in metres. Faces -z. */
export function printQuad(row: number, cap: number, w: number, h: number, half?: 'L' | 'R'): Geo {
  const k = cap / 50 * 1024, rh = 73.5 / 1024, v1 = 1 - (310.5 + (row === 9 ? 8 : row) * 73.5) / 1024, vc = v1 - rh * 0.5 - 0.004, uc = half === 'L' ? 0.25 : half === 'R' ? 0.75 : 0.5, du = w / k / 2, dv = Math.min(h / k / 2, rh * 0.48);
  const g = sheet('print', [[[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0]], [[-w / 2, h / 2, 0], [w / 2, h / 2, 0]]], {}); for (let i = 0; i < 12; i += 3) { g.nor[i] = 0; g.nor[i + 1] = 0; g.nor[i + 2] = -1; } g.uv = [uc + du, vc - dv, uc - du, vc - dv, uc + du, vc + dv, uc - du, vc + dv]; return g;
}
/** Same quad without lettering (samples an empty part of the atlas). */
export const plain = (g: Geo): Geo => { g.uv = Array.from({ length: g.pos.length / 3 * 2 }, (_, i) => (i & 1 ? 0.737 : 0.5)); return g; };

export class Trackside {
  W: World; B: Batch; rng: Rng; lamps: LampLight[] = []; flags: Flag[] = []; lightPods: { x: number; y: number; z: number; rot: number } | null = null; private rails: { from: number; to: number; side: number }[] = [];
  constructor(W: World, B: Batch) { this.W = W; this.B = B; this.rng = new Rng(W.track.json.seed + ':trackside'); }

  /** Pose of a point at spline coordinates, turned so the front faces the road (or along it). */
  pose(s: number, t: number, face: Face = 'road') {
    const f = this.W.track.frame(s), x = f.x + f.rx * t, z = f.z + f.rz * t, sg = Math.sign(t) || 1, h = Math.atan2(f.tx, -f.tz);
    const rot = face === 'along' ? h : face === 'against' ? h + Math.PI : Math.atan2(-f.rx * sg, f.rz * sg) + (face === 'away' ? Math.PI : 0); return { x, z, rot, y: this.W.groundY(x, z), f };
  }
  put(name: string, parts: PropPart[], x: number, z: number, rot: number, o: { y?: number; r?: number; scale?: number; sink?: number; post?: number } = {}) {
    const y = o.y ?? this.W.groundY(x, z), k = o.scale ?? 1; const small = SMALL.has(name); for (const [mat, g, tint, l] of parts) this.B.add(mat, g, { x, y: y - (o.sink ?? 0), z, rot, sx: k, sy: k, sz: k }, tint, { lit: l, fine: small });
    this.W.place({ kind: 'prop', name, x, z, y, r: o.r ?? 0.3, rigid: false }); if (o.post) this.W.bars.addPost(x, z, o.post, y - 0.5, y + 2.2, 'post');
  }
  at(name: string, parts: PropPart[], s: number, t: number, o: { face?: Face; turn?: number; y?: number; r?: number; scale?: number; sink?: number; post?: number } = {}) { const p = this.pose(s, t, o.face); this.put(name, parts, p.x, p.z, p.rot + (o.turn ?? 0), o); return p; }

  /** Sweeps a profile (offset outwards, absolute height) along the road; the callback receives the base height of each station. */
  sweep(mat: string, from: number, to: number, side: number, off: (s: number) => number, prof: (s: number, y: number, x: number, z: number) => P2[], tint: Rgb, o: { step?: number; caps?: boolean; wall?: WallKind; h?: number; base?: 'platform' | 'ground' } = {}) {
    const T = this.W.track, L = T.length, len = mod(to - from, L), step = o.step ?? 2, n = Math.max(1, Math.round(len / step)), rows: { p: V3[]; s: number; b: V3 }[] = [];
    for (let i = 0; i <= n; i++) { const s = mod(from + len * i / n, L), f = T.frame(s), a = f.hw + off(s), x = f.x + f.rx * side * a, z = f.z + f.rz * side * a, y = o.base === 'ground' ? this.W.groundY(x, z) : this.W.terrain.platformY(f, side * a, this.W.terrain.edgeAt(s, side)); rows.push({ s, b: [x, y, z], p: prof(s, y, x, z).map(([d, h]) => [x + f.rx * side * d, h, z + f.rz * side * d] as V3) }); }
    const C = rows[0].p.length, per = Math.max(1, Math.round(48 / step));
    for (let c0 = 0; c0 < n; c0 += per) {
      const c1 = Math.min(n, c0 + per), g: Geo = { id: 'sweep', pos: [], nor: [], uv: [], idx: [] };
      for (let j = 0; j < C - 1; j++) {
        const b = g.pos.length / 3; let v0 = 0; const P0 = rows[c0].p; for (let q = 0; q < j; q++) v0 += Math.hypot(P0[q + 1][0] - P0[q][0], P0[q + 1][1] - P0[q][1], P0[q + 1][2] - P0[q][2]);
        for (let i = c0; i <= c1; i++) {
          const P = rows[i].p, A = P[j], Q = P[j + 1], R0 = rows[Math.max(0, i - 1)].p[j], R1 = rows[Math.min(n, i + 1)].p[j], d = [Q[0] - A[0], Q[1] - A[1], Q[2] - A[2]], e = [R1[0] - R0[0], R1[1] - R0[1], R1[2] - R0[2]]; let N = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]; const l = (Math.hypot(N[0], N[1], N[2]) || 1) * side; N = N.map(v => v / l);
          const wv = Math.hypot(d[0], d[1], d[2]), u = from + len * i / n; g.pos.push(...A, ...Q); g.nor.push(...N, ...N); g.uv!.push(u, v0, u, v0 + wv); if (i > c0) { const k = b + (i - c0) * 2; g.idx.push(k - 2, k - 1, k, k, k - 1, k + 1); }
        }
      }
      if (o.caps !== false) for (const [i, on, sg] of [[c0, c0 === 0, -1], [c1, c1 === n, 1]] as [number, boolean, number][]) if (on) { const P = rows[i].p, f = T.frame(rows[i].s), b = g.pos.length / 3; let cx = 0, cy = 0, cz = 0; for (const p of P) { cx += p[0] / C; cy += p[1] / C; cz += p[2] / C; } const nn = [f.tx * sg, 0, f.tz * sg]; g.pos.push(cx, cy, cz); g.nor.push(...nn); g.uv!.push(0, cy); P.forEach((p, k) => { g.pos.push(...p); g.nor.push(...nn); g.uv!.push((p[0] - cx) * f.rx + (p[2] - cz) * f.rz, p[1]); if (k) g.idx.push(b, b + k, b + k + 1); }); }
      const mid = rows[(c0 + c1) >> 1].b; this.B.add(mat, g, ID, tint, { cell: this.B.cellOf(mid[0], mid[2]) });
    }
    if (o.wall) for (let i = 0; i < n; i++) { const a = rows[i].b, b = rows[i + 1].b, f = T.frame(rows[i].s); this.W.bars.addWall(a[0], a[2], b[0], b[2], Math.min(a[1], b[1]) - 1.2, Math.max(a[1], b[1]) + (o.h ?? 0.7), o.wall, f.x, f.z); }
    return rows;
  }

  // ---- barriers ------------------------------------------------------------------------------------------
  /** W-beam guardrail with posts, spacers, concrete footings and flared ends. At a bridge it is tied to the parapet instead: bolted to its face where cars
   *  arrive, coming out of the masonry where they leave, so nobody is steered into the end of the wall. */
  guardrail(from: number, to: number, side: number, off = 1.6, tie: { from?: number; to?: number } = {}) {
    this.rails.push({ from: mod(from, this.W.track.length), to: mod(to, this.W.track.length), side });
    const T = this.W.track, L = T.length, len = mod(to - from, L), end = (d: number, at?: number) => at === undefined ? 0.55 * smooth(6, 0, d) : (at - off) * smooth(18, 4, d), flare = (s: number) => off + end(mod(s - from + 1e-6, L), tie.from) + end(mod(to - s + 1e-6, L), tie.to); // the hair of slack keeps rounding from turning 0 into a whole lap
    const beam = (_s: number, y: number): P2[] => ([[0.0, 0.42], [-0.012, 0.445], [-0.062, 0.475], [-0.066, 0.510], [-0.012, 0.555], [-0.010, 0.590], [-0.062, 0.635], [-0.066, 0.672], [-0.012, 0.705], [0.0, 0.735]] as P2[]).map(([d, h]) => [d, y + h] as P2);
    this.sweep('metalPaint', from, to, side, flare, beam, STEEL, { step: 1.5, caps: false, wall: 'rail', h: 0.78 });
    const post = merge('post', [move(box('w', 0.012, 1.15, 0.11, 0.002), 0, 0.17, 0.10), move(box('f1', 0.075, 1.15, 0.010, 0.002), 0, 0.17, 0.05), move(box('f2', 0.075, 1.15, 0.010, 0.002), 0, 0.17, 0.155), move(box('sp', 0.10, 0.20, 0.055, 0.003), 0, 0.575, 0.020)]), foot = box('foot', 0.36, 0.26, 0.36, 0.02), refl = move(box('rf', 0.055, 0.035, 0.05, 0.004), 0, 0.790, 0.02);
    for (let d = 0.6, i = 0; d < len; d += 2.0, i++) { const s = from + d, p = this.pose(s, side * (T.frame(s).hw + flare(mod(s, L)))); this.B.add('metalPaint', post, p, STEEL, { fine: true }); this.B.add('concrete', foot, { x: p.x - Math.sin(p.rot) * 0.10, y: p.y - 0.085, z: p.z + Math.cos(p.rot) * 0.10, rot: p.rot }, [0.42, 0.40, 0.36], { fine: true }); if (i % 6 === 0) this.B.add('reflector', refl, p, side > 0 ? [0.9, 0.35, 0.05] : [0.8, 0.8, 0.8]); }
  }
  /** Masonry wall that reaches down to the ground on its far side, with an overhanging coping. */
  parapet(from: number, to: number, side: number, off: number, h = 0.72, mat = 'stoneDry', tint: Rgb = STONE, cap = true, thick = 0.40) {
    const G = this.W.terrain; this.sweep(mat, from, to, side, () => off, (_s, y, x, z) => { const T = this.W.track.project(x, z).f, low = Math.min(y - 0.35, G.height(x + T.rx * side * thick, z + T.rz * side * thick) - 0.35); return [[thick, low], [thick * 0.96, y + h], [0.01, y + h], [0, y - 0.35]]; }, tint, { step: 1.5, wall: 'stone', h: h + 0.1 });
    if (cap) this.sweep('stoneBlock', from, to, side, () => off, (_s, y) => [[thick + 0.045, y + h - 0.01], [thick + 0.045, y + h + 0.065], [thick + 0.02, y + h + 0.085], [-0.025, y + h + 0.085], [-0.05, y + h + 0.065], [-0.05, y + h - 0.01]], PALE, { step: 1.5 });
  }
  /** Straight flight of stone steps from the promenade down to the sand. */
  private steps(s: number, side: number, off: number, w: number) {
    const f = this.W.track.frame(s), p = this.pose(s, side * (f.hw + off), 'away'), dx = Math.sin(p.rot), dz = -Math.cos(p.rot), top = this.W.terrain.platformY(f, side * (f.hw + off - 0.1), 'promenade');
    for (let i = 0; i < 9; i++) { const d = 0.05 + i * 0.34, x = p.x + dx * (d + 0.17), z = p.z + dz * (d + 0.17), y = top - (i + 1) * 0.165; if (y < this.W.terrain.height(x, z) - 0.10) break; this.B.add('stoneBlock', box('st', w, 0.9, 0.36, 0.012), { x, y: y - 0.285, z, rot: p.rot }, PALE); }
  }

  // ---- start and finish -----------------------------------------------------------------------------------
  gantry(s: number) {
    const T = this.W.track, f = T.frame(s), h = Math.atan2(f.tx, -f.tz), y0 = f.y, half = f.hw + 3.75, H = 5.6, cx = f.x, cz = f.z, bar = (a: V3, b: V3, r = 0.028) => tube('b', [a, b], r, 6), M: Geo[] = [], D = 0.42, at = { x: cx, y: y0, z: cz, rot: h };
    const lattice = (P: (u: number) => V3[], n: number) => { for (let i = 0; i <= n; i++) { const a = P(i / n); for (let k = 0; k < 4; k++) M.push(bar(a[k], a[(k + 1) % 4], 0.016)); if (i < n) { const b = P((i + 1) / n); for (let k = 0; k < 4; k++) { M.push(bar(a[k], b[k], 0.034)); M.push(bar(a[k], b[(k + (i & 1 ? 1 : 3)) % 4], 0.015)); } } } };
    for (const sd of [-1, 1]) { lattice(u => [[sd * half - D / 2, u * (H + 1.0), -D / 2], [sd * half + D / 2, u * (H + 1.0), -D / 2], [sd * half + D / 2, u * (H + 1.0), D / 2], [sd * half - D / 2, u * (H + 1.0), D / 2]], 11); const p = T.point(s, sd * half), gy = this.W.groundY(p.x, p.z); this.B.add('concrete', box('ft', 1.3, 1.1, 1.3, 0.03), { x: p.x, y: gy + 0.10, z: p.z, rot: h }, [0.45, 0.43, 0.40]); this.W.bars.addPost(p.x, p.z, 0.62, gy - 1, gy + 6, 'post'); this.W.place({ kind: 'prop', name: 'gantry foot', x: p.x, z: p.z, y: gy, r: 0.9, rigid: false }); }
    lattice(u => { const x = lerp(-half, half, u); return [[x, H, -D / 2], [x, H + 0.95, -D / 2], [x, H + 0.95, D / 2], [x, H, D / 2]]; }, 22); this.B.add('metalPaint', merge('truss', M), at, [0.60, 0.60, 0.60]);
    const navy: Rgb = [0.012, 0.045, 0.085]; for (const [sg, row] of [[-1, 1], [1, 6]] as [number, number][]) { const face = (g: Geo, z: number) => (sg < 0 ? move(g, 0, H + 0.47, -z) : move(g, 0, H + 0.47, z, 0, Math.PI)); this.B.add('print', face(plain(printQuad(row, 0.1, half * 2 - 0.9, 1.14)), 0.262), at, navy); this.B.add('print', face(printQuad(row, 0.62, 8.6, 0.88), 0.268), at, navy); this.B.add('metalPaint', move(box('fr', half * 2 - 0.86, 1.20, 0.03, 0.004), 0, H + 0.47, sg * 0.243), at, IRON); }
    // start signal: five hooded lamps under the beam, seen from the grid
    const pod = merge('pod', [box('pb', 2.9, 0.62, 0.20, 0.02), ...Array.from({ length: 5 }, (_, i) => move(box('hood', 0.42, 0.05, 0.24, 0.01), -1.12 + i * 0.56, 0.27, 0.18))]); this.lightPods = { x: cx, y: y0 + H - 0.42, z: cz, rot: h }; this.B.add('metalPaint', pod, this.lightPods, IRON);
    for (let i = 0; i < 6; i++) { const u = -half + 1.2 + i * (half * 2 - 2.4) / 5, fx = cx + f.rx * u, fz = cz + f.rz * u; for (const sg of [-1, 1]) { const q = { x: fx + f.tx * sg * 0.3, y: y0, z: fz + f.tz * sg * 0.3, rot: h }; this.B.add('metalPaint', move(box('fl', 0.30, 0.20, 0.16, 0.01), 0, H + 1.10, 0), q, IRON); this.B.add('floodGlass', move(box('fg', 0.26, 0.015, 0.12, 0.002), 0, H + 0.992, 0), q, [1, 1, 1], { lit: 1 }); if (i === 1 || i === 4) this.lamps.push({ x: fx + f.tx * sg * 0.75, y: y0 + H + 1.15, z: fz + f.tz * sg * 0.75, r: 30, color: [62, 56, 46], dir: [f.tx * sg * 0.42, -0.90, f.tz * sg * 0.42], cone: 0.12, kind: 'flood' }); } }
  }
  lamp(s: number, t: number, h = 4.6, o: { color?: Rgb; r?: number } = {}) { const p = this.at('street lamp', props.lamp(h), s, t, { r: 0.25, post: 0.10 }), dx = Math.sin(p.rot), dz = -Math.cos(p.rot); this.lamps.push({ x: p.x + dx * 0.82, y: p.y + h - 0.50, z: p.z + dz * 0.82, r: o.r ?? 21, color: o.color ?? [27, 14.6, 5.6], dir: [dx * 0.18, -0.98, dz * 0.18], cone: 0.02, kind: 'street' }); }

  /** Everything along the waterfront. */
  waterfront() {
    const T = this.W.track, G = this.W.terrain, L = T.length, g = this.rng, P = G.edges.find(e => e.type === 'promenade')!, W = G.edges.find(e => e.type === 'walk' && e.side === 1)!, plen = mod(P.to - P.from, L), S0 = T.startS; this.gantry(S0);
    // sea wall in stretches, with steps down to the beach between them
    const gaps = [0.21, 0.47, 0.78].map(u => u * plen); let a = 0; for (const q of [...gaps, plen]) { this.parapet(P.from + a + (a ? 1.7 : 0), P.from + q - (q < plen ? 1.7 : 0), -1, 3.12, 0.50, 'stoneDry', [0.44, 0.39, 0.31]); a = q; }
    for (const q of gaps) { this.steps(P.from + q, -1, 3.1, 3.3); for (const e of [-1, 1]) { const p = this.pose(P.from + q + e * 1.95, -(T.frame(P.from + q).hw + 3.30)); this.B.add('stoneBlock', box('pier', 0.56, 1.7, 0.56, 0.02), { ...p, y: p.y + 0.02 }, PALE); this.B.add('stoneBlock', move(box('piercap', 0.68, 0.10, 0.68, 0.02), 0, 0.90, 0), p, PALE); } }
    // flags along the wall
    const FL: [Rgb, Rgb][] = [[[0.02, 0.10, 0.26], [0.70, 0.68, 0.62]], [[0.62, 0.05, 0.03], [0.70, 0.68, 0.62]], [[0.70, 0.40, 0.03], [0.03, 0.03, 0.03]], [[0.02, 0.24, 0.16], [0.70, 0.68, 0.62]]]; let fi = 0;
    for (let d = 9; d < plen - 5; d += 17) { if (gaps.some(q => Math.abs(q - d) < 4)) continue; const s = P.from + d, p = this.pose(s, -(T.frame(s).hw + 3.92)), y = G.platformY(p.f, -(p.f.hw + 3.0), 'promenade') - 0.2; for (const [m, q, c] of props.flagPole(6.4)) this.B.add(m, q, { x: p.x, y, z: p.z, rot: p.rot }, c); this.W.place({ kind: 'prop', name: 'flag pole', x: p.x, z: p.z, y: this.W.groundY(p.x, p.z), r: 0.2, rigid: false }); const [c, c2] = FL[fi++ % 4]; this.flags.push({ x: p.x, y: y + 6.25, z: p.z, rot: 0, w: 1.75, h: 1.12, c, c2, phase: g.next() * 6.28 }); }
    // boards on the wall near the grid, facing the road
    const ads: [number, Rgb][] = [[1, [0.012, 0.05, 0.10]], [3, [0.55, 0.32, 0.02]], [2, [0.42, 0.02, 0.015]], [4, [0.62, 0.60, 0.55]], [5, [0.02, 0.16, 0.12]]];
    for (let i = 0; i < 26; i++) { const s = S0 - 74 + i * 5.2; if (gaps.some(q => Math.abs(mod(s - P.from, L) - q) < 5.5) || Math.abs(s - S0) < 2.6) continue; const f = T.frame(s), p = this.pose(s, -(f.hw + 3.02)), [row, bg] = ads[Math.floor(i / 2) % 5], q = { x: p.x, y: G.platformY(f, -(f.hw + 2.9), 'promenade'), z: p.z, rot: p.rot }; this.B.add('print', move(plain(printQuad(row, 0.1, 5.1, 0.70)), 0, 0.40, 0.0), q, bg); this.B.add('print', move(printQuad(row, row === 3 || row === 2 ? 0.36 : 0.40, 4.9, 0.54), 0, 0.40, -0.004), q, bg); this.B.add('metalPaint', move(box('bk', 5.14, 0.74, 0.045, 0.004), 0, 0.40, 0.030), q, IRON); }
    // land side: lamps, benches, bins, planters and bollards in a rhythm
    const wlen = mod(W.to - W.from, L); let k = 0; for (let d = 5; d < wlen - 4; d += 7.75, k++) { const s = W.from + d, f = T.frame(s); if (Math.abs(ring(s, S0, L)) < 7) continue; if (k % 4 === 0) this.lamp(s, f.hw + 3.25, 5.0); else if (k % 4 === 2) { this.at('bench', props.bench(), s, f.hw + 2.55, { r: 0.8 }); if (k % 8 === 2) this.at('bin', props.bin(), s + 1.6, f.hw + 2.6); } if (k % 3 === 1) this.at('planter', props.planter(), s + 3, f.hw + 2.75, { r: 0.4 }); if (k % 6 === 3) this.at('sign', props.sign(k % 3), s + 1.5, f.hw + 3.15, { face: 'against' }); this.at('bollard', props.bollard(), s + 2.4, f.hw + 2.85, { r: 0.15, post: 0.09 }); this.at('bollard', props.bollard(), s + 5.6, f.hw + 2.85, { r: 0.15, post: 0.09 }); }
    this.beach(P.from, P.to, plen);
  }
  private beach(from: number, to: number, plen: number) {
    const T = this.W.track, G = this.W.terrain, L = T.length, g = this.rng; // finds the point at shore distance c on the ray away from the road
    const spot = (s: number, c: number) => { let t = -12; const f = T.frame(s); for (; t > -90; t -= 0.5) { const p = T.point(s, t); if (G.coastDist(p.x, p.z) < c) break; } return { x: f.x + f.rx * t, z: f.z + f.rz * t, h: Math.atan2(f.rx, -f.rz) }; };
    const cloth: Rgb = [0.74, 0.71, 0.64], UC: [Rgb, Rgb][] = [[cloth, [0.55, 0.06, 0.04]], [cloth, [0.03, 0.16, 0.34]], [cloth, [0.70, 0.42, 0.05]]];
    for (const [s0, n, c] of [[from + 18, 9, 0], [from + 205, 10, 1], [from + 330, 9, 2]] as [number, number, number][]) for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const b = spot(s0 + i * 4.6 + g.spread() * 0.4, 21 + r * 5.2 + g.spread() * 0.5); if (G.height(b.x, b.z) < 0.9 || g.chance(0.12)) continue; const o = b.h + Math.PI + g.spread() * 0.08; this.put('umbrella', props.umbrella(...UC[c]), b.x, b.z, g.next() * 6.28, { r: 1.2 }); for (const e of [-0.95, 0.95]) this.put('sunbed', props.sunbed(), b.x + Math.cos(o) * e, b.z + Math.sin(o) * e, o + g.spread() * 0.12, { r: 0.8 }); }
    const BC: Rgb[] = [[0.05, 0.18, 0.32], [0.48, 0.06, 0.04], [0.05, 0.27, 0.22], [0.62, 0.58, 0.50], [0.60, 0.33, 0.05]];
    for (const [d, n] of [[plen * 0.36, 4], [plen + 62, 5], [-52, 3]] as [number, number][]) for (let i = 0; i < n; i++) { const b = spot(from + d + i * 3.3 + g.spread() * 0.5, 13.5 + g.spread() * 1.6); if (G.height(b.x, b.z) < 0.35) continue; this.put('boat', props.boat(BC[(i + n) % 5]), b.x, b.z, b.h + g.spread() * 0.35, { r: 2, sink: 0.05 }); if (i % 2 === 0) this.put('net rack', props.net(), b.x + 2.0, b.z - 4.5, b.h + 1.2, { r: 0.9 }); else for (let q = 0; q < 3; q++) this.put('crate', props.crate(), b.x + 1.4 + q * 0.62, b.z - 3.4 + g.spread() * 0.4, g.next() * 3, { r: 0.4 }); }
    for (const u of [0.1, 0.62, 0.93]) { const b = spot(from + u * plen, 33); this.put('lifebuoy', props.buoy(), b.x, b.z, b.h + Math.PI); if (u > 0.5) this.put('shower', props.shower(), b.x + 4, b.z - 1, b.h, { r: 0.7 }); }
    // open sand verge west and east: slatted fences wandering along the dunes
    const w = (s: number) => -(T.frame(s).hw + 4.6 + 1.6 * noise2(s * 0.035, 3.3, 5)); for (const [a0, a1] of [[mod(to + 6, L), mod(to + 196, L)], [mod(from - 140, L), mod(from - 8, L)]]) { const n = Math.round(mod(a1 - a0, L) / 2.4); for (let i = 0; i < n; i++) { const s = a0 + i * 2.4, p = T.point(s, w(s)), q = T.point(s + 2.4, w(s + 2.4)); if (noise2(s * 0.05, 9.1, 6) < -0.42 || G.cliffiness(p.x, p.z) > 0.5) continue; this.put('beach fence', props.fence(i), (p.x + q.x) / 2, (p.z + q.z) / 2, Math.atan2(q.z - p.z, q.x - p.x), { r: 1.1, sink: 0.05 }); } }
  }
  /** Safety barriers, parapets and signs around the rest of the lap. */
  barriers() {
    const T = this.W.track, G = this.W.terrain, z = (id: string) => T.zones.find(q => q.id === id)!, Z2 = z('Z2'), Z4 = z('Z4'), O = T.features.overlook, br = T.features.bridge;
    this.guardrail(Z2.from - 26, O.from - 74, -1); this.guardrail(O.from - 62, O.from - 34, -1); this.parapet(O.from - 26, O.to + 34, 1, 1.55, 0.62); this.guardrail(O.to + 40, O.to + 118, 1); this.guardrail(Z4.from + 62, Z4.from + 168, 1); this.guardrail(br.from - 92, br.from - 1.5, -1, 1.6, { to: 0.91 }); this.guardrail(br.from - 48, br.from - 1.5, 1, 1.6, { to: 0.91 }); this.guardrail(br.to + 1.5, br.to + 118, -1, 1.6, { from: 1.10 }); this.guardrail(br.to + 1.5, br.to + 26, 1, 1.6, { from: 1.10 }); this.guardrail(Z4.to - 214, Z4.to - 66, -1);
    // chevrons on the outside of every tight bend, a warning sign before it
    for (let i = 0; i < T.n; i++) { const k = T.k[i]; if (Math.abs(k) < 1 / 58 || Math.abs(k) < Math.abs(T.k[(i + 1) % T.n]) || Math.abs(k) <= Math.abs(T.k[(i + T.n - 1) % T.n])) continue; const s = i * T.ds; if (['Z1', 'Z3'].includes(T.zoneAt(s))) continue; const sd = -Math.sign(k); for (const d of [-9, 0, 9]) { const q = this.pose(s + d, sd * (T.frame(s + d).hw + 3.7)); if (this.W.blocked(q.x, q.z, 0.4) || G.normal(q.x, q.z).y < 0.75) continue; this.put('chevron', props.chevron(sd < 0 ? 1 : -1), q.x, q.z, q.rot, { r: 0.5 }); } this.at('sign', props.sign(k > 0 ? 1 : 2), s - 62, T.frame(s - 62).hw + 3.4, { face: 'against' }); }
  }
  /** The open road outside the village: marker posts, hectometre stones, bales in the bends, fences, log piles and marshal posts. */
  countryside() {
    const T = this.W.track, G = this.W.terrain, L = T.length, z = (id: string) => T.zones.find(q => q.id === id)!, Z2 = z('Z2'), Z4 = z('Z4'), br = T.features.bridge, O = T.features.overlook, g = this.rng, has = (s: number, side: number, R: { from: number; to: number; side: number }[]) => R.some(r => r.side === side && T.inRange(mod(s, L), r));
    const free = (s: number, t: number, r = 0.35) => { const p = this.pose(s, t), f = p.f; return !this.W.blocked(p.x, p.z, r) && !['walk', 'promenade', 'bridge'].includes(G.edgeAt(mod(s, L), Math.sign(t))) && T.rangeDist(mod(s, L), br) > 2 && Math.abs(p.y - f.y) < 1.5 && G.normal(p.x, p.z).y > 0.84; }, parapet = (s: number, side: number) => side > 0 && T.rangeDist(mod(s, L), { from: O.from - 28, to: O.to + 36 }) < 0;
    // bales on the outside of tight bends, in front of the chevrons
    for (let i = 0; i < T.n; i++) { const k = T.k[i]; if (Math.abs(k) < 1 / 58 || Math.abs(k) < Math.abs(T.k[(i + 1) % T.n]) || Math.abs(k) <= Math.abs(T.k[(i + T.n - 1) % T.n])) continue; const s = i * T.ds; if (['Z1', 'Z3'].includes(T.zoneAt(s))) continue; const sd = -Math.sign(k); for (let d = -17; d <= 17; d += 1.34) { const q = s + d, t = sd * (T.frame(q).hw + 3.12); if (parapet(q, sd) || !free(q, t, 0.1)) continue; this.at('straw bale', props.bale(i + d), q, t, { turn: g.spread() * 0.10, r: 0.45, post: 0.42 }); } }
    for (const [a, b] of [[Z2.from + 6, Z2.to - 4], [Z4.from + 6, Z4.to + 138]]) {
      for (let s = a, i = 0; s < b; s += 12.5, i++) for (const side of [-1, 1]) { if (parapet(s, side)) continue; const off = has(s, side, this.rails) ? 2.12 : has(s, side, this.W.road.kerbs) ? 1.95 : 1.5, t = side * (T.frame(s).hw + off); if (free(s, t, 0.12)) this.at('delineator', props.delineator(side > 0), s, t, { face: 'against', r: 0.1 }); }
      for (let s = Math.ceil(a / 100) * 100 + 4; s < b; s += 100) for (const side of [1, -1]) { const t = side * (T.frame(s).hw + 2.55); if (parapet(s, side) || !free(s, t, 0.2)) continue; this.at('milestone', props.milestone(Math.floor(s / 100) % 10), s, t, { face: 'road', turn: side * 0.5, r: 0.2 }); break; } }
    // race hoardings on the inner faces of the bridge parapets
    { const AD: [number, Rgb][] = [[1, [0.012, 0.05, 0.10]], [4, [0.62, 0.60, 0.55]], [5, [0.02, 0.16, 0.12]], [2, [0.42, 0.02, 0.015]]]; let i = 0; for (let s = br.from + 4.4; s < br.to - 3; s += 5.35, i++) for (const side of [-1, 1]) { const f = T.frame(s), p = this.pose(s, side * (f.hw + 0.90)), q = { x: p.x, y: T.surfaceY(f, side * f.hw) + 0.10, z: p.z, rot: p.rot }, [row, bg] = AD[(i + (side > 0 ? 2 : 0)) % 4]; this.B.add('print', move(plain(printQuad(row, 0.1, 5.1, 0.66)), 0, 0.46, 0), q, bg); this.B.add('print', move(printQuad(row, 0.36, 4.9, 0.52), 0, 0.46, -0.004), q, bg); this.B.add('metalPaint', move(box('bk', 5.14, 0.70, 0.045, 0.004), 0, 0.46, 0.030), q, IRON); this.W.place({ kind: 'prop', name: 'hoarding', x: p.x, z: p.z, y: q.y, r: 0.1, rigid: false, sunk: true }); } }
    // granite posts along the inner side of the overlook
    for (let s = O.from - 26; s < O.to + 34; s += 5.5) { const t = -(T.frame(s).hw + 3.2); if (free(s, t, 0.2)) this.at('stone post', props.stoneBollard(), s, t, { r: 0.2, post: 0.16 }); }
    // rustic fences where the woods open
    for (const [a, n, side] of [[Z2.from + 372, 14, -1], [Z2.to - 92, 16, 1], [Z4.from + 16, 15, -1], [Z4.from + 176, 18, 1], [br.to + 34, 16, 1], [br.to + 150, 14, -1], [Z4.to - 46, 16, 1]] as [number, number, number][]) for (let i = 0; i < n; i++) { const s = a + i * 2.5, t = side * (T.frame(s).hw + 4.3 + 0.35 * noise2(s * 0.05, 7.7, 5)); if (free(s, t, 0.5)) this.at('fence', props.railFence(i + a), s, t, { r: 1.2 }); }
    for (const [s, side] of [[Z4.from + 112, -1], [Z4.from + 268, 1], [br.to + 88, 1], [br.to + 226, -1], [Z2.to - 40, -1]] as [number, number][]) { const t = side * (T.frame(s).hw + 6.4); if (free(s, t, 1.6)) this.at('log pile', props.logPile(), s, t, { turn: g.spread() * 0.4 + Math.PI / 2, r: 1.5, post: 0.9 }); }
    // marshal posts: parasol, two chairs, a crate and tyre stacks
    for (const [s, side] of [[Z2.from + 150, -1], [Z2.from + 300, 1], [Z2.to - 130, -1], [Z4.from + 80, -1], [br.from - 66, 1], [br.to + 60, 1], [Z4.to - 176, 1]] as [number, number][]) { const hw = T.frame(s).hw, t = side * (hw + 5.2); if (!free(s, t, 1.4)) continue; this.at('umbrella', props.umbrella([0.70, 0.33, 0.04], [0.74, 0.71, 0.64]), s, t, { r: 1.2 }); for (const e of [-0.55, 0.55]) this.at('chair', props.chair([0.10, 0.20, 0.30]), s + e, t + side * 0.35, { turn: g.spread() * 0.3 }); this.at('crate', props.crate(), s + 1.5, t + side * 0.2, { turn: g.next() * 3 }); for (const e of [-3.2, -2.5, 3.0]) if (free(s + e, side * (hw + 3.4), 0.3)) this.at('tyre stack', props.tyreStack(e < 0 ? [0.55, 0.05, 0.03] : [0.62, 0.60, 0.55]), s + e, side * (hw + 3.4), { r: 0.35, post: 0.33 }); }
  }
}
