// Road assembly: asphalt, kerbs, sidewalks and verge ribbons, all extruded along the spline.
// Every drivable ribbon is handed to the collision grid with the same positions and indices that are rendered.
import { clamp, lerp, mod, sat, smooth } from '../core/math.ts';
import { SURF, TriGrid } from './collider.ts';
import { Terrain } from './terrain.ts';
import type { EdgeType } from './terrain.ts';
import { Track } from './track.ts';
import type { Frame, Range } from './track.ts';

export interface MeshData { name: string; mat: string; pos: number[]; nor: number[]; uv: number[]; idx: number[]; col?: number[]; w0?: number[]; w1?: number[]; s0: number }
type Col = [t: number, y: number, hard?: 1]; // y absolute; hard = crease at this column
export interface RibbonSpec { name: string; mat: string; from: number; to: number; step?: number; surf?: number; cols: (s: number, f: Frame) => Col[]; uv?: (s: number, t: number, i: number) => [number, number]; color?: (s: number, i: number) => [number, number, number]; chunk?: number; splat?: boolean; caps?: boolean }

export const mesh = (name: string, mat: string, s0 = 0): MeshData => ({ name, mat, pos: [], nor: [], uv: [], idx: [], s0 });

export class Road {
  track: Track; terrain: Terrain; tris: TriGrid; meshes: MeshData[] = []; kerbs: (Range & { side: number })[] = [];
  constructor(track: Track, terrain: Terrain, tris: TriGrid) { this.track = track; this.terrain = terrain; this.tris = tris; }

  ribbon(r: RibbonSpec) {
    const T = this.track, len = mod(r.to - r.from, T.length) || T.length, closed = len === T.length, step = r.step ?? 1, chunk = r.chunk ?? 150, nChunks = Math.max(1, Math.round(len / chunk)), out: MeshData[] = [];
    for (let c = 0; c < nChunks; c++) {
      const a = r.from + len * c / nChunks, b = r.from + len * (c + 1) / nChunks, rows = Math.max(1, Math.round((b - a) / step)), m = mesh(r.name, r.mat, mod((a + b) / 2, T.length)); if (r.color) m.col = []; if (r.splat) { m.w0 = []; m.w1 = []; }
      let prevCols = 0; const f: any = {};
      for (let j = 0; j <= rows; j++) {
        let s = lerp(a, b, j / rows); if (closed) s = mod(s, T.length); T.frame(s, f); const cols = r.cols(s, f), sv = lerp(a, b, j / rows); // profile points -> positions, doubled at creases
        const P = cols.map(([t, y]) => [f.x + f.rx * t, y, f.z + f.rz * t, t]), segN: number[][] = []; const g: any = {}; T.frame(s + 0.5, g); const bx = g.x, bz = g.z; void bx; void bz; const dir = [f.tx, f.ty, f.tz];
        for (let i = 0; i < P.length - 1; i++) { const e = [P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1], P[i + 1][2] - P[i][2]]; let n = [e[1] * dir[2] - e[2] * dir[1], e[2] * dir[0] - e[0] * dir[2], e[0] * dir[1] - e[1] * dir[0]]; const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map(v => v / l); segN.push(n); } // cross(right, forward) points up for left-to-right profiles
        const base = m.pos.length / 3; let count = 0;
        const push = (i: number, n: number[]) => { m.pos.push(P[i][0], P[i][1], P[i][2]); const l = Math.hypot(n[0], n[1], n[2]) || 1; m.nor.push(n[0] / l, n[1] / l, n[2] / l); const uv = r.uv ? r.uv(sv, P[i][3], i) : [P[i][3], sv] as [number, number]; m.uv.push(uv[0], uv[1]); if (m.col) m.col.push(...r.color!(s, i)); if (m.w0) { const w = this.terrain.splat(P[i][0], P[i][1], P[i][2], 0.995, s, P[i][3]); m.w0.push(w[0], w[1], w[2], w[3]); m.w1!.push(w[4], w[5], w[6], w[7]); } count++; };
        const index: [number, number][] = []; // per segment: vertex numbers of its left and right column
        for (let i = 0; i < P.length; i++) { const L = segN[i - 1], R = segN[i]; if (cols[i][2] && L && R) { push(i, L); index[i - 1][1] = count - 1; push(i, R); index[i] = [count - 1, 0]; } else { push(i, L && R ? [L[0] + R[0], L[1] + R[1], L[2] + R[2]] : (L || R)); if (index[i - 1]) index[i - 1][1] = count - 1; if (R) index[i] = [count - 1, 0]; } }
        if (j > 0) for (const [l, q] of index) { const a0 = base - prevCols + l, b0 = base - prevCols + q, a1 = base + l, b1 = base + q; m.idx.push(a0, b0, b1, a0, b1, a1); }
        prevCols = count;
        if (r.caps && (j === 0 && c === 0 || j === rows && c === nChunks - 1)) this.cap(m, P, dir, j === 0 ? -1 : 1);
        if (r.caps && j === 0 && c === 0) { /* cap vertices were appended behind this row: re-anchor */ prevCols = m.pos.length / 3 - base; }
      }
      if (r.surf !== undefined) this.tris.add(m.pos, m.idx, r.surf); this.meshes.push(m); out.push(m);
    }
    return out;
  }
  /** Closes the end of a raised profile with a small vertical fan. */
  private cap(m: MeshData, P: number[][], dir: number[], sg: number) {
    const base = m.pos.length / 3, y0 = Math.min(P[0][1], P[P.length - 1][1]) - 0.3; for (const p of P) { m.pos.push(p[0], p[1], p[2], p[0], y0, p[2]); for (let k = 0; k < 2; k++) { m.nor.push(dir[0] * sg, 0, dir[2] * sg); m.uv.push(p[3], k ? y0 : p[1]); if (m.col) m.col.push(1, 1, 1); if (m.w0) { m.w0.push(0, 0, 1, 0); m.w1!.push(0, 0, 0, 0); } } }
    for (let i = 0; i < P.length - 1; i++) { const a = base + i * 2, q = sg > 0 ? [a, a + 2, a + 1, a + 2, a + 3, a + 1] : [a, a + 1, a + 2, a + 2, a + 1, a + 3]; m.idx.push(...q); }
  }

  build() {
    const T = this.track, G = this.terrain, LAT = 14;
    // --- carriageway -----------------------------------------------------------------------------------
    this.ribbon({ name: 'asphalt', mat: 'asphalt', from: 0, to: 0, surf: SURF.asphalt, cols: (_s, f) => Array.from({ length: LAT + 1 }, (_, i) => { const t = -f.hw + 2 * f.hw * i / LAT; return [t, T.surfaceY(f, t)] as Col; }) });
    // --- racing kerbs, from the curvature of the spline (not in the village, where stone kerbs run anyway) -
    this.kerbs = this.findKerbs();
    for (const K of this.kerbs) { const L = mod(K.to - K.from, T.length), sd = K.side; this.ribbon({ name: 'kerb', mat: 'kerb', from: K.from, to: K.to, step: 0.6, surf: SURF.kerb, chunk: 150, caps: false,
      cols: (s, f) => { const a = mod(s - K.from, T.length), e = smooth(0, 5, a) * smooth(0, 5, L - a), y = (o: number) => G.platformY(f, sd * (f.hw + o), 'verge'), w = 1.15; const c: Col[] = [[sd * f.hw, T.surfaceY(f, sd * f.hw) + 0.001], [sd * (f.hw + 0.22 * e + 0.02), y(0.2) + 0.045 * e], [sd * (f.hw + (w - 0.3) * e + 0.04), y(w - 0.3) + 0.055 * e, 1], [sd * (f.hw + w * e + 0.06), y(w) - 0.05]]; return sd > 0 ? c : c.reverse(); },
      uv: (s, t) => [t * 0.5, s * 0.5], color: s => (Math.floor(mod(s - K.from, T.length) / 1.2) & 1 ? [0.92, 0.9, 0.86] : [0.62, 0.075, 0.05]) }); }
    // --- sides ------------------------------------------------------------------------------------------
    for (const side of [-1, 1]) for (const r of this.sideRuns(side)) this.buildSide(side, r);
  }
  /** Contiguous stretches of one edge type on one side. */
  sideRuns(side: number) { const T = this.track, runs: (Range & { type: EdgeType })[] = []; let cur = this.terrain.edgeAt(0, side), start = 0; const own = this.terrain.edges.filter(e => e.side === side).flatMap(e => [e.from, e.to]).sort((a, b) => a - b); for (const b of own) { const t = this.terrain.edgeAt(b + 0.05, side); if (t !== cur) { runs.push({ type: cur, from: start, to: b }); cur = t; start = b; } } if (runs.length && runs[0].type === cur) runs[0].from = start; else runs.push({ type: cur, from: start, to: T.length }); if (!runs.length) runs.push({ type: cur, from: 0, to: 0 }); return runs; }

  private buildSide(side: number, r: Range & { type: EdgeType }) {
    const T = this.track, G = this.terrain, flip = (c: Col[]) => (side > 0 ? c : c.reverse()), cov = Terrain.EDGE_COVER[r.type], raised = r.type === 'walk' || r.type === 'promenade';
    if (raised) {
      const h = 0.13; this.ribbon({ name: 'kerbstone', mat: 'kerbstone', from: r.from, to: r.to, surf: SURF.stone, caps: true, cols: (_s, f) => { const y = T.surfaceY(f, side * f.hw), a = f.hw; return flip([[side * a, y - 0.02], [side * (a + 0.025), y + h - 0.02, 1], [side * (a + 0.05), y + h, 1], [side * (a + 0.3), y + h + 0.002]]); }, uv: (s, _t, i) => [1.40 + [0, 0.135, 0.165, 0.40][side > 0 ? i : 3 - i], s] }); // developed length of the profile, inside one column of slabs of the scan
      this.ribbon({ name: 'sidewalk', mat: r.type === 'walk' ? 'paving' : 'promenade', from: r.from, to: r.to, surf: SURF.stone, caps: true, cols: (_s, f) => { const a = f.hw, y = T.surfaceY(f, side * a) + h; return flip([[side * (a + 0.3), y + 0.002], [side * (a + 1.6), G.platformY(f, side * (a + 1.6), r.type)], [side * (a + cov), G.platformY(f, side * (a + cov), r.type)]] as Col[]); }, uv: (s, t) => [Math.abs(t), s] });
    }
    if (r.type === 'bridge') return; // the bridge module closes its own sides
    // verge ribbon: starts exactly on the edge above and ends just under the terrain surface
    this.ribbon({ name: 'verge', mat: 'terrain', from: r.from, to: r.to, splat: true, surf: r.type === 'sand' ? SURF.sand : raised ? SURF.stone : SURF.gravel,
      cols: (_s, f) => { const a = f.hw + cov, X = (o: number) => [f.x + f.rx * side * (a + o), f.z + f.rz * side * (a + o)], y0 = cov ? G.platformY(f, side * a, r.type) - (raised ? 0.0 : 0) : T.surfaceY(f, side * a), e = X(2.5), m1 = G.platformY(f, side * (a + 0.7), r.type) + 0.012, m2 = G.platformY(f, side * (a + 1.6), r.type) + 0.02, y3 = G.height(e[0], e[1]) - 0.035; return flip([[side * a, y0], [side * (a + 0.7), m1], [side * (a + 1.6), Math.max(m2, lerp(m1, y3, 0.45))], [side * (a + 2.5), y3]] as Col[]); }, uv: (s, t) => [t, s] });
  }
  private findKerbs() {
    const T = this.track, res: (Range & { side: number })[] = [], bad = (s: number) => T.zoneAt(s) === 'Z3' || T.rangeDist(s, T.features.bridge) < 6, add = (from: number, to: number, side: number) => { let a = from, b = to; const L = () => mod(b - a, T.length); while (L() > 1 && L() < T.length - 5 && (bad(a) || this.terrain.edgeAt(a, side) !== 'verge' && this.terrain.edgeAt(a, side) !== 'sand')) a += 1; while (L() > 1 && L() < T.length - 5 && (bad(b) || this.terrain.edgeAt(b, side) !== 'verge' && this.terrain.edgeAt(b, side) !== 'sand')) b -= 1; if (L() > 14 && L() < 400) res.push({ from: mod(a, T.length), to: mod(b, T.length), side }); };
    const lim = 1 / 125; let i = 0; while (i < T.n && Math.abs(T.k[i]) > lim) i++; const st = i; let run: [number, number] | null = null;
    for (let q = 0; q <= T.n; q++) { const j = (st + q) % T.n, on = Math.abs(T.k[j]) > lim && (!run || Math.sign(T.k[j]) === Math.sign(T.k[run[0] % T.n])); if (on && !run) run = [st + q, st + q]; else if (on && run) run[1] = st + q; else if (!on && run) { const sg = Math.sign(T.k[run[0] % T.n]); add(run[0] * T.ds - 6, run[1] * T.ds + 6, sg); add(lerp(run[0], run[1], 0.72) * T.ds, run[1] * T.ds + 34, -sg); run = null; } }
    return res;
  }
}
export { clamp, sat };
