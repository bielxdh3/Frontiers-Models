// Terrain: one analytic height function derived from the track, baked into a restricted quadtree of 32x32 tiles.
// The tiles are what is rendered AND what the physics queries (same vertices, same triangle diagonal).
import { clamp, fbm2, lerp, mod, noise2, ridge2, sat, smooth, smoother, smin } from '../core/math.ts';
import { Track } from './track.ts';

export const TILE = 32;
export interface Tile { x: number; z: number; q: number; size: number; h: Float32Array; near: number }

/** Regular grid with bilinear lookup for slowly varying helper fields. */
class Field {
  d: Float32Array; x0: number; z0: number; c: number; w: number; h: number;
  constructor(x0: number, z0: number, x1: number, z1: number, c: number, f: (x: number, z: number) => number) {
    this.x0 = x0; this.z0 = z0; this.c = c; this.w = Math.ceil((x1 - x0) / c) + 1; this.h = Math.ceil((z1 - z0) / c) + 1; this.d = new Float32Array(this.w * this.h);
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) this.d[j * this.w + i] = f(x0 + i * c, z0 + j * c);
  }
  at(x: number, z: number) { const u = clamp((x - this.x0) / this.c, 0, this.w - 1.001), v = clamp((z - this.z0) / this.c, 0, this.h - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * this.w + i, d = this.d; return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + this.w] * (1 - a) + d[k + this.w + 1] * a) * b; }
}

export type EdgeType = 'promenade' | 'walk' | 'verge' | 'sand' | 'bridge';
export interface Edge { side: number; type: EdgeType; from: number; to: number }

export class Terrain {
  track: Track; edges: Edge[]; tiles: Tile[] = []; index = new Map<number, Tile>(); rootSize = 0; rootX = 0; rootZ = 0; minQ = 1;
  private coastD!: Field; private coastQ!: Field; private baseF!: Field; private trackD!: Field; private coast: [number, number, number][] = []; private T: any;
  static EDGE_COVER: Record<EdgeType, number> = { promenade: 3.05, walk: 3.0, verge: 0, sand: 0, bridge: 1.3 };

  constructor(track: Track) {
    this.track = track; this.T = track.json.terrain; const p = (u: number) => track.param(u);
    this.edges = this.T.edges.map((e: any) => ({ side: e.side === 'L' ? -1 : 1, type: e.type, from: p(e.from), to: p(e.to) }));
    this.cuts = this.T.cuts.map((k: any) => ({ ...k, side: k.side === 'L' ? -1 : 1, from: p(k.from), to: p(k.to) })); this.tiers = (this.T.tiers ?? []).map((k: any) => ({ ...k, side: k.side === 'L' ? -1 : 1, from: p(k.from), to: p(k.to) }));
    this.buildCoast(); this.buildBase();
  }

  // ---- coast ------------------------------------------------------------------------------------------
  private buildCoast() {
    const P = track3(this.track.json.coast as any), n = P.length, C: [number, number, number][] = []; // centripetal-ish smoothing of the authored polyline
    for (let i = 0; i < n - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n - 1, i + 2)], m = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 9)); for (let j = 0; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t, f = (k: number) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3); C.push([f(0), f(1), sat(lerp(b[2], c[2], t))]); } }
    C.push(P[n - 1]); this.coast = C;
    // land or sea is decided by an even-odd test against the closed sea outline; the side of the nearest segment is ambiguous at its corners
    const ring = [...C.map(c => [c[0], c[1]]), [9000, C[n0(C)][1]], [9000, 9000], [-9000, 9000], [-9000, C[0][1]]], row = { z: NaN, x: [] as number[] }, atSea = (x: number, z: number) => { if (row.z !== z) { row.z = z; row.x = []; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z) row.x.push((ring[j][0] - ring[i][0]) * (z - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]); } let k = 0; for (const e of row.x) if (x < e) k++; return (k & 1) === 1; };
    const signed = (x: number, z: number) => { let bd = Infinity, q = 0, sg = 1; for (let i = 0; i < C.length - 1; i++) { const a = C[i], b = C[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = sat(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), ex = a[0] + dx * t - x, ez = a[1] + dz * t - z, d = ex * ex + ez * ez; if (d < bd - 1e-9) { bd = d; q = lerp(a[2], b[2], t); } } sg = atSea(x, z) ? -1 : 1; return [Math.sqrt(bd) * sg, q]; };
    const X0 = -1150, Z0 = -1150, X1 = 1500, Z1 = 560, c = 5; const w = Math.ceil((X1 - X0) / c) + 1, tmpQ: number[] = []; this.coastD = new Field(X0, Z0, X1, Z1, c, (x, z) => { const [d, q] = signed(x, z); tmpQ.push(q); return d; }); let k = 0; this.coastQ = new Field(X0, Z0, X1, Z1, c, () => tmpQ[k++]); void w;
  }
  /** Signed distance to the mean shoreline, positive on land. */
  coastDist(x: number, z: number) { const wob = noise2(x * 0.021, z * 0.021, 91) * 3.2 + noise2(x * 0.067, z * 0.067, 92) * 1.1; return this.coastD.at(x, z) + wob * lerp(0.55, 1.9, this.cliffiness(x, z)); }
  cliffiness(x: number, z: number) { return this.coastQ.at(x, z); }

  // ---- natural ground ---------------------------------------------------------------------------------
  /** Shepard interpolation of the road heights: ground that already wants to be where the road is. */
  private buildBase() {
    const T = this.track, step = 7, S: number[][] = []; for (let i = 0; i < T.n; i += step) S.push([T.px[i], T.pz[i], T.py[i]]);
    this.trackD = new Field(-1150, -1150, 1500, 560, 20, (x, z) => { let b = 1e12; for (const p of S) b = Math.min(b, (p[0] - x) ** 2 + (p[1] - z) ** 2); return Math.sqrt(b); });
    this.baseF = new Field(-1150, -1150, 1500, 560, 10, (x, z) => { let s = 0, w = 0; for (const p of S) { const d2 = (p[0] - x) ** 2 + (p[1] - z) ** 2 + 60, k = 1 / (d2 * Math.sqrt(d2)); s += p[2] * k; w += k; } return s / w; });
  }
  natural(x: number, z: number, s: number, t: number) { // t = signed lateral offset; plain distance is enough far away
    const T = this.T, c = this.coastDist(x, z), q = this.cliffiness(x, z); let h = this.baseF.at(x, z);
    const far = smooth(60, 260, Math.abs(t));
    let hill = 0; for (const H of T.hills) { const u = (x - H.x) / H.rx, v = (z - H.z) / H.rz, d2 = u * u + v * v; if (d2 < 1) hill += H.h * smoother(1, 0, Math.sqrt(d2)); }
    if (hill > 0) h += far > 0 ? hill * lerp(1, 0.62 + 0.62 * ridge2(x * 0.0019, z * 0.0019, 3, 5), far) : hill;
    // rolling relief, stronger away from the road
    h += (fbm2(x * 0.011, z * 0.011, 4, 21) * 7.5 + fbm2(x * 0.045, z * 0.045, 3, 33) * 1.2) * smooth(14, 90, Math.abs(t));
    // rock cuts: the hill the road was blasted into
    if (Math.abs(t) < 90) for (const K of this.cuts) if (Math.sign(t) === K.side) { const ends = smooth(0, K.fade, -this.track.rangeDist(s, K)); if (ends > 0) { const a = Math.abs(t); h += K.height * ends * smooth(K.width, 12, a) * (0.8 + 0.35 * noise2(x * 0.035, z * 0.035, 61)); } }
    // terraces on the village slopes (dry-stone walls sit on the steps)
    const tw = T.terrace ? smooth(T.terrace.blend, 0, boxDist(x, z, T.terrace)) : 0; if (tw > 0) { const st = T.terrace.step, k = h / st, f = k - Math.floor(k), r = (Math.floor(k) + smoother(0.62, 1.0, f)) * st; h = lerp(h, r, tw * smooth(24, 40, Math.abs(t))); }
    // building ground of the village: level tiers that climb (or drop) away from the street
    if (Math.abs(t) < 116) { const q = this.tier(s, t); if (q.w > 0) h = lerp(h, this.baseF.at(x, z) + q.y, q.w); }
    // ravine
    const R = this.ravineAt(x, z); if (R.w > 0) h = lerp(h, Math.min(h, R.y), R.w);
    // coast profile: beach where cliffiness is low, rock face where it is high
    const floor = -1.2 * sat(-c / 6) * q - 0.05 * Math.max(0, -c) * (1 + 1.1 * q * smooth(90, 20, -c)); if (c < -8) return Math.max(floor + noise2(x * 0.04, z * 0.04, 72) * 0.5, -24);
    if (c > 110) return h;
    const cusp = noise2(x * 0.055, z * 0.02, 74) * 0.20 + noise2(x * 0.16, z * 0.05, 75) * 0.06, beach = c < 0 ? floor + cusp * smooth(-7, 0, c) : cusp * smooth(16, 2, c) + 0.058 * c + 0.9 * smooth(16, 34, c) + noise2(x * 0.05, z * 0.05, 71) * 0.28 * smooth(5, 20, c), beachH = lerp(smin(beach, h, 2.2), h, smooth(34, 100, c));
    const face = 5 + 9 * q + 5 * noise2(x * 0.03, z * 0.03, 41), rock = lerp(floor - 1.2, h, smoother(-6, face, c)) + (ridge2(x * 0.055, z * 0.055, 3, 43) - 0.55) * 5 * smooth(-8, 3, c) * smooth(26, 8, c);
    return Math.max(lerp(beachH, rock, smooth(0.25, 0.75, q)), -24);
  }
  tiers: { side: number; from: number; to: number; fade: number; reach: number; steps: [number, number, number][] }[] = [];
  /** Height of the village tier above the street and how strongly it overrides the natural ground. */
  tier(s: number, t: number) { const a = Math.abs(t), sg = t < 0 ? -1 : 1; let W = 0, y = 0, R = 0; for (const K of this.tiers) { if (K.side !== sg) continue; const e = smooth(-K.fade / 2, K.fade / 2, -this.track.rangeDist(s, K)); if (e <= 0) continue; let r = 0; for (const [d0, d1, dh] of K.steps) r += dh * smoother(d0, d1, a); W += e; y += e * r; R += e * K.reach; } if (W <= 0) return { w: 0, y: 0 }; R /= W; return { w: Math.min(1, W) * smooth(R + 30, R, a), y: y / W }; }
  cuts: { side: number; from: number; to: number; height: number; width: number; fade: number }[] = [];
  private ravineAt(x: number, z: number) {
    const L = this.T.ravine as number[][]; if (!L) return { w: 0, y: 0 }; let bd = Infinity, y = 0, hw = 10; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = sat(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); if (d < bd) { bd = d; y = lerp(a[2], b[2], t); hw = lerp(a[3], b[3], t); } }
    const wob = noise2(x * 0.03, z * 0.03, 77) * 4; const d = Math.max(0, bd + wob); if (d > hw * 3.2) return { w: 0, y: 0 }; return { w: smooth(hw * 3.1, hw * 1.25, d), y: y + 0.012 * d * d * (18 / hw) + noise2(x * 0.09, z * 0.09, 78) * 0.7 };
  }
  ravineDist(x: number, z: number) { const L = this.T.ravine as number[][]; let bd = Infinity; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = sat(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); bd = Math.min(bd, Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z)); } return bd; }

  // ---- road platform ----------------------------------------------------------------------------------
  edgeAt(s: number, side: number): EdgeType { for (const e of this.edges) if (e.side === side && this.track.inRange(s, e)) return e.type; return 'verge'; }
  /** Width beside the asphalt that is covered by road-assembly meshes. */
  cover(s: number, side: number) { return Terrain.EDGE_COVER[this.edgeAt(s, side)]; }
  /** Height of the finished ground just outside the asphalt, following the cross fall of the road. */
  platformY(f: any, t: number, type: EdgeType) { const a = Math.abs(t), sg = Math.sign(t), y0 = this.track.surfaceY(f, sg * f.hw), out = a - f.hw; const lift = type === 'walk' || type === 'promenade' ? 0.13 : 0; return y0 - sg * Math.tan(f.bank) * out * Math.exp(-out * 0.35) * 0.6 + lift - (type === 'verge' || type === 'sand' ? 0.03 * Math.min(out, 3.4) : 0.012 * Math.min(out, 3)); }

  /** Analytic terrain height. `ref` = height of the finished platform around the road, before the hidden dip. */
  sample(x: number, z: number) {
    const b = this.trackD.at(x, z); if (b > 130) return this.natural(x, z, 0, b);
    const p = this.track.project(x, z), a = Math.abs(p.t); if (p.d > 90) return this.natural(x, z, p.s, p.t);
    const f = p.f, side = p.t < 0 ? -1 : 1, type = this.edgeAt(p.s, side), PLAT = f.hw + 3.4, nat = this.natural(x, z, p.s, p.t), dist = Math.max(a, p.d); // d keeps open ends of tight bends round
    if (this.onBridge(p.s, 10) && a < f.hw + 1.6) { const under = this.track.surfaceY(f, p.t) - (this.onBridge(p.s, 0) ? 0.9 : 0.42); if (this.onBridge(p.s, 0)) return Math.min(under, nat); }
    if (this.onBridge(p.s, 0) && type === 'bridge') { const e = smooth(0, 5, -this.track.rangeDist(p.s, this.track.features.bridge)); const pl = this.platformY(f, side * PLAT, type) - 0.6; return dist < PLAT + 14 ? lerp(this.blendOut(dist, PLAT, pl, nat), nat, e) : nat; }
    if (dist < PLAT) { const out = a - f.hw, cov = this.cover(p.s, side), y = this.platformY(f, side * Math.max(f.hw + 0.001, Math.min(a, PLAT)), type); const dip = 0.42 * smooth(cov + 1.35, cov + 0.35, out); return (out < 0 ? this.track.surfaceY(f, p.t) : y) - dip; }
    return this.blendOut(dist, PLAT, this.platformY(f, side * PLAT, type), nat);
  }
  private blendOut(a: number, plat: number, py: number, nat: number) { const W = clamp(6 + Math.abs(nat - py) * 0.55, 6, 15); return lerp(py, nat, nat > py + 5 ? smooth(0, Math.min(W, 7.5), a - plat) : smooth(0, W, a - plat)); }
  onBridge(s: number, margin = 0) { return this.track.rangeDist(s, this.track.features.bridge) < margin; }

  /**
   * Material weights at a point: [sand, wet sand, gravel, scree | dry grass, soil, forest floor, rock].
   * ny = up component of the surface normal, s/t = track coordinates (t only matters near the road).
   */
  splat(x: number, y: number, z: number, ny: number, s: number, t: number, o: number[] = []) {
    const c = this.coastDist(x, z), q = this.cliffiness(x, z), T = this.track, below = Math.abs(t) < 24 && this.onBridge(s, 8) && y < T.frame(s).y - 2.2, a = below ? 48 : Math.abs(t), hw = T.hw[Math.floor(mod(s, T.length) / T.ds) % T.n], out = a - hw, near = a < 90;
    const n1 = noise2(x * 0.045, z * 0.045, 101), n2 = noise2(x * 0.16, z * 0.16, 102), n3 = noise2(x * 0.012, z * 0.012, 103), slope = Math.acos(clamp(ny, 0, 1)) * 57.2958;
    const z1 = near ? T.zoneWeight(s, 'Z1', 60) : 0, z2 = near ? T.zoneWeight(s, 'Z2', 40) : 0, z4 = near ? T.zoneWeight(s, 'Z4', 60) : 0;
    let rock = smooth(33, 46, slope + n2 * 5) , sand = (1 - smooth(0.25, 0.6, q)) * smooth(58, 40, c + n1 * 7) * smooth(5.4, 3.6, y); if (c < 0) sand = Math.max(sand, 1 - q * smooth(-30, -2, c)); if (y < -0.4 && c < 2) rock *= q;
    sand = Math.max(sand, z1 * smooth(9, 1.5, out + n2 * 2.5 - (t < 0 ? 5 : 0)) * 0.95 * (t < 0 || out < 0.6 ? 1 : 0.55)); const wet = smooth(0.62, 0.22, y + n2 * 0.1 + n1 * 0.06) * sand;
    let gravel = near ? Math.max(z2, z4 * 0.75, 0.25) * smooth(3.1, 0.7, out + n2 * 1.2) : 0; const scree = Math.max(z2 * smooth(7.5, 3.4, out + n1 * 1.5) * smooth(1.2, 3, out) * (t > 0 ? 0.9 : 0.35), smooth(24, 33, slope + n2 * 4) * 0.8 * (1 - z4 * 0.6));
    const rd = this.ravineDist(x, z), bed = rd < 24 ? smooth(9, 3, rd + n2 * 3 + n1 * 2) : 0, bank = rd < 24 ? smooth(17, 8, rd + n1 * 5) * smooth(-0.5, 0.4, n2 + n1 * 0.5) : 0, wrack = q < 0.4 && c > 0 && c < 14 ? smooth(1.3, 0.35, Math.abs(c - 6.2 - n1 * 2.2 - n2 * 0.5)) * smooth(-0.15, 0.30, n1 * 0.6 + n2 * 0.7 + n3 * 0.5) * 0.85 : 0;
    const wood = Math.max(z4 * smooth(70, 45, a), smooth(0.1, 0.5, n3 + 0.12) * smooth(300, 700, x)), forest = wood * smooth(-0.35, 0.35, n1 + 0.25 * n2 + 0.2), soil = smooth(-0.2, 0.5, n1 * 0.8 + n2 * 0.45 + 0.05);
    const w = [sand - wet, wet, gravel, scree, 0, 0, 0, 0]; let left = 1; const take = (i: number, v: number) => { const k = left * sat(v); o[i] = k; left -= k; }; take(7, rock); take(6, wrack); const rest = left; take(1, w[1]); take(0, w[0]); take(2, Math.max(gravel, bed * (0.35 + 0.4 * n2))); take(3, Math.max(scree, bed * 0.85, bank * 0.6)); { const v = o[6]; take(6, forest); o[6] += v; } void rest; take(5, soil); o[4] = left; return o;
  }

  // ---- quadtree ---------------------------------------------------------------------------------------
  /** Bakes the tiles. `onProgress` is called with 0..1. Quad sizes run from 1 m beside the road to 64 m far away. */
  *bake(): Generator<number> {
    const T = this.track; this.rootSize = 8192; this.rootX = -4096 + 100; this.rootZ = -4096 - 100; const dist = (x: number, z: number, s: number) => { let best = Infinity; const cx = x + s / 2, cz = z + s / 2, r = s * 0.7072; for (let i = 0; i < T.n; i += 8) { const d = Math.hypot(T.px[i] - cx, T.pz[i] - cz) - r; if (d < best) best = d; } return Math.max(0, best); };
    interface Node { x: number; z: number; s: number; kids?: Node[]; d: number }
    const maxSize = (d: number) => (d < 34 ? 32 : d < 110 ? 64 : d < 260 ? 128 : d < 560 ? 256 : d < 1200 ? 512 : d < 2400 ? 1024 : 2048);
    const build = (x: number, z: number, s: number): Node => { const d = dist(x, z, s), shore = d < 120 && s <= 128 && this.cliffiness(x + s / 2, z + s / 2) < 0.4 && Math.abs(this.coastDist(x + s / 2, z + s / 2)) < s * 0.75 + 7, n: Node = { x, z, s, d }; if (s > (shore ? 32 : maxSize(d))) { const h = s / 2; n.kids = [build(x, z, h), build(x + h, z, h), build(x, z + h, h), build(x + h, z + h, h)]; } return n; };
    const root = build(this.rootX, this.rootZ, this.rootSize);
    const find = (x: number, z: number): Node | null => { if (x < this.rootX || z < this.rootZ || x >= this.rootX + this.rootSize || z >= this.rootZ + this.rootSize) return null; let n = root; while (n.kids) { const h = n.s / 2; n = n.kids[(x >= n.x + h ? 1 : 0) + (z >= n.z + h ? 2 : 0)]; } return n; };
    // restrict: neighbours may differ by one level only
    for (let changed = true; changed;) { changed = false; const leaves: Node[] = []; const walk = (n: Node) => { if (n.kids) n.kids.forEach(walk); else leaves.push(n); }; walk(root); for (const n of leaves) { const e = 0.5, m = n.s / 2; for (const [x, z] of [[n.x - e, n.z + m], [n.x + n.s + e, n.z + m], [n.x + m, n.z - e], [n.x + m, n.z + n.s + e]]) { const q = find(x, z); if (q && !q.kids && q.s > n.s * 2) { const h = q.s / 2; q.kids = [0, 1, 2, 3].map(i => ({ x: q.x + (i & 1) * h, z: q.z + (i >> 1) * h, s: h, d: dist(q.x + (i & 1) * h, q.z + (i >> 1) * h, h) })); changed = true; } } } }
    const leaves: Node[] = []; const walk = (n: Node) => { if (n.kids) n.kids.forEach(walk); else leaves.push(n); }; walk(root);
    const cache = new Map<number, number>(), key = (x: number, z: number) => Math.round((x - this.rootX) * 2) * 32768 + Math.round((z - this.rootZ) * 2), H = (x: number, z: number) => { const k = key(x, z); let v = cache.get(k); if (v === undefined) { v = this.sample(x, z); cache.set(k, v); } return v; };
    const N = TILE + 1; let done = 0;
    for (const n of leaves) {
      const q = n.s / TILE, h = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = H(n.x + i * q, n.z + j * q);
      const coarse = (x: number, z: number) => { const o = find(x, z); return !!o && o.s > n.s; }, m = n.s / 2, e = 0.5; // snap odd edge vertices onto the coarser neighbour
      if (coarse(n.x - e, n.z + m)) for (let j = 1; j < TILE; j += 2) h[j * N] = (h[(j - 1) * N] + h[(j + 1) * N]) / 2; if (coarse(n.x + n.s + e, n.z + m)) for (let j = 1; j < TILE; j += 2) h[j * N + TILE] = (h[(j - 1) * N + TILE] + h[(j + 1) * N + TILE]) / 2;
      if (coarse(n.x + m, n.z - e)) for (let i = 1; i < TILE; i += 2) h[i] = (h[i - 1] + h[i + 1]) / 2; if (coarse(n.x + m, n.z + n.s + e)) for (let i = 1; i < TILE; i += 2) h[TILE * N + i] = (h[TILE * N + i - 1] + h[TILE * N + i + 1]) / 2;
      const t: Tile = { x: n.x, z: n.z, q, size: n.s, h, near: n.d }; this.tiles.push(t); this.insert(t); if (++done % 24 === 0) yield done / leaves.length;
    }
    yield 1;
  }
  // lookup: hash of 32 m cells for the fine tiles, hash per size for coarser ones
  private insert(t: Tile) { this.index.set(this.tkey(t.size, Math.round((t.x - this.rootX) / t.size), Math.round((t.z - this.rootZ) / t.size)), t); }
  private tkey(size: number, i: number, j: number) { return (Math.log2(size) * 1024 + i) * 1024 + j; }
  tileAt(x: number, z: number): Tile | null { for (let s = TILE * this.minQ; s <= 2048; s *= 2) { const t = this.index.get(this.tkey(s, Math.floor((x - this.rootX) / s), Math.floor((z - this.rootZ) / s))); if (t) return t; } return null; }
  /** Exact height of the rendered triangle under (x,z); optionally returns its normal in n. */
  height(x: number, z: number, n?: { x: number; y: number; z: number }) {
    const t = this.tileAt(x, z); if (!t) { if (n) { n.x = 0; n.y = 1; n.z = 0; } return -26; } const N = TILE + 1, u = clamp((x - t.x) / t.q, 0, TILE - 1e-6), v = clamp((z - t.z) / t.q, 0, TILE - 1e-6), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i, h = t.h, h00 = h[k], h10 = h[k + 1], h01 = h[k + N], h11 = h[k + N + 1];
    let gx, gz, y; if (a + b <= 1) { gx = h10 - h00; gz = h01 - h00; y = h00 + gx * a + gz * b; } else { gx = h11 - h01; gz = h11 - h10; y = h11 - gx * (1 - a) - gz * (1 - b); }
    if (n) { const l = 1 / Math.hypot(gx, t.q, gz); n.x = -gx * l; n.y = t.q * l; n.z = -gz * l; } return y;
  }
  /** Smooth surface normal of the analytic ground (used for shading and scatter orientation). */
  normal(x: number, z: number, e = 0.8, o = { x: 0, y: 1, z: 0 }) { const dx = this.height(x - e, z) - this.height(x + e, z), dz = this.height(x, z - e) - this.height(x, z + e), l = 1 / Math.hypot(dx, 2 * e, dz); o.x = dx * l; o.y = 2 * e * l; o.z = dz * l; return o; }
}
function boxDist(x: number, z: number, b: any) { const dx = Math.max(b.x0 - x, 0, x - b.x1), dz = Math.max(b.z0 - z, 0, z - b.z1); return Math.hypot(dx, dz); }
function track3(c: any[]): [number, number, number][] { return c.map(p => [p[0], p[1], p[2] ?? 0]); }
const n0 = (a: unknown[]) => a.length - 1;
export { mod };
