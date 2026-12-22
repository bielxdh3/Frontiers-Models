// Body-shop steps shared by both cars: wheel openings, glazing, recessed openings and shut lines, cut out of one implicit shell.
import { clip, hem, mesh, mirror, offset } from './solid.ts';
import type { Fn3, Shell } from './solid.ts';
import type { Part } from './types.ts';
/** half gap between panels */ export const GAP = 0.0021;
const neg = (g: Fn3): Fn3 => (x, y, z) => -g(x, y, z);

export class BodyShop {
  f: Fn3; parts: Part[] = []; body: Shell;
  constructor(f: Fn3, box: { x1: number; y0: number; y1: number; z0: number; z1: number }, h: number) { this.f = f; this.body = mesh(f, box, h); }
  add(mat: string, s: Shell) { if (s.idx.length) this.parts.push({ mat, shell: mirror(s) }); }
  cut(g: Fn3, gap: number, id: string): Shell { const a = clip(this.body, g, gap, this.f, id); this.body = clip(this.body, neg(g), gap, this.f, 'body'); return a; }
  /** Circular opening with a folded sheet-metal lip and a dark liner that both start on the real edge. */
  arch(za: number, rw: number, ra: number) {
    this.body = clip(this.body, (x, y, z) => Math.max(Math.hypot(z - za, y - rw) - ra, 0.52 - x), 0, this.f); const s = this.body, lip: Shell = { id: 'archLip', pos: [], nor: [], idx: [] }, lin: Shell = { id: 'wheelWell', pos: [], nor: [], idx: [] }, m = new Map<string, number[]>();
    for (let t = 0; t < s.idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = s.idx[t + e], b = s.idx[t + (e + 1) % 3], on = (q: number) => s.pos[q * 3] > 0.55 && Math.abs(Math.hypot(s.pos[q * 3 + 2] - za, s.pos[q * 3 + 1] - rw) - ra) < 6e-4; if (on(a) && on(b)) { if (m.has(b + ',' + a)) m.delete(b + ',' + a); else m.set(a + ',' + b, [a, b]); } }
    for (const [a, b] of m.values()) { const q = [a, b].map(i => { const p = [s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]], r = Math.hypot(p[2] - za, p[1] - rw); return { p, n: [0, -(p[1] - rw) / r, -(p[2] - za) / r] }; }), strip = (o: Shell, x0: (p: number[]) => number, x1: (p: number[]) => number, grow: number) => { const c = o.pos.length / 3; for (const { p, n } of q) { o.pos.push(x0(p), p[1] - n[1] * grow, p[2] - n[2] * grow, x1(p), p[1] - n[1] * grow, p[2] - n[2] * grow); o.nor.push(...n, ...n); } o.idx.push(c, c + 1, c + 2, c + 2, c + 1, c + 3); }; strip(lip, p => p[0], p => p[0] - 0.022, 0); strip(lin, p => p[0] - 0.020, () => 0.50, 0.010); }
    const c = lin.pos.length / 3; lin.pos.push(0.50, rw, za); lin.nor.push(1, 0, 0); const N = 28; for (let i = 0; i <= N; i++) { const a = -0.35 + (Math.PI + 0.7) * i / N; lin.pos.push(0.50, rw + Math.sin(a) * (ra + 0.012), za + Math.cos(a) * (ra + 0.012)); lin.nor.push(1, 0, 0); if (i) lin.idx.push(c, c + i, c + i + 1); } this.add('paint', lip); this.add('liner', lin);
  }
  /** Opening, dark ceramic border and a slightly recessed pane. */
  glaze(g: Fn3, id: string, border: number, mat = 'glass', rec = 0.006) { const p = this.cut(g, 0, id), pane = offset(p, -rec, id); this.add('seal', hem(p, rec + 0.004, 0, id + 'Seal')); this.add('frit', clip(pane, neg(g), -border, null, id + 'Rim')); this.add(mat, clip(pane, g, border, null, id)); }
  recess(g: Fn3, id: string, depth: number, mat = 'black') { const p = this.cut(g, 0, id); this.add(mat, hem(p, depth, 0, id + 'Wall')); return p; }
  panel(g: Fn3, id: string, mat = 'paint') { const p = this.cut(g, GAP, id); this.add(mat, p); this.add('gap', hem(p, 0.012, GAP * 2.6, id + 'Hem')); return p; }
}
/** Surface lookups used to attach parts to a body. */
export const hitX = (f: Fn3, y: number, z: number) => { let a = 0.2, b = 1.2; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (f(m, y, z) < 0) a = m; else b = m; } return a; };
export const hitY = (f: Fn3, x: number, z: number) => { let a = 0.5, b = 1.6; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (f(x, m, z) < 0) a = m; else b = m; } return a; };
