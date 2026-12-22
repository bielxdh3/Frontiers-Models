// validateWorld(): the structural invariants of the spec, measured on the final triangles rather than on the formulas.
import { mod, ringDiff } from '../core/math.ts';
import { Terrain } from './terrain.ts';
import type { World, WorldObject } from './world.ts';

export interface ValidationReport { ok: boolean; errors: string[]; metrics: Record<string, number>; checked: Record<string, number> }

const inside = (x: number, z: number, P: [number, number][]) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
/** Separating-axis overlap depth of two convex polygons (0 = apart). */
export function overlap(A: [number, number][], B: [number, number][]) { let best = Infinity; for (const P of [A, B]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; let nx = b[1] - a[1], nz = a[0] - b[0]; const l = Math.hypot(nx, nz); nx /= l; nz /= l; let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (const p of A) { const d = p[0] * nx + p[1] * nz; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const p of B) { const d = p[0] * nx + p[1] * nz; b0 = Math.min(b0, d); b1 = Math.max(b1, d); } const o = Math.min(a1, b1) - Math.max(a0, b0); if (o <= 0) return 0; best = Math.min(best, o); } return best; }

export function validateWorld(W: World): ValidationReport {
  const T = W.track, G = W.terrain, errors: string[] = [], m: Record<string, number> = {}, n: Record<string, number> = {}, fail = (s: string) => { if (errors.length < 60) errors.push(s); };
  // 1. terrain above the carriageway; 2. step between road edge and the ground beside it
  let up = -Infinity, step = 0; n.roadSamples = 0;
  for (let s = 0; s < T.length; s += 0.75) {
    const f = T.frame(s); for (let i = 0; i <= 12; i++) { const t = -f.hw + 2 * f.hw * i / 12, x = f.x + f.rx * t, z = f.z + f.rz * t, y = W.tris.height(x, z, f.y + 3); n.roadSamples++; if (y === -Infinity) { if (i > 0 && i < 12) fail(`no road collider at s=${s.toFixed(1)} t=${t.toFixed(1)}`); continue; } const d = G.height(x, z) - y; if (d > up) up = d; if (d > 0.02) fail(`terrain ${d.toFixed(3)} m above road at s=${s.toFixed(1)} t=${t.toFixed(1)}`); }
    for (const side of [-1, 1]) { // walk outwards from the asphalt edge over whatever surface is there; raised kerbs (<= 0.15 m) are allowed
      if (G.onBridge(s, 1) || G.onBridge(s, 0)) continue; let py = T.surfaceY(f, side * f.hw); for (let o = 0.04; o <= Terrain.EDGE_COVER[G.edgeAt(s, side)] + 3.2; o += 0.08) { const t = side * (f.hw + o), x = f.x + f.rx * t, z = f.z + f.rz * t, y = Math.max(G.height(x, z), W.tris.height(x, z, f.y + 3)), d = Math.abs(y - py); if (d > step) step = d; if (d > 0.15) { fail(`${d.toFixed(2)} m step beside the road at s=${s.toFixed(1)} t=${t.toFixed(2)}`); break; } py = y; } }
  }
  m.terrainAboveRoad = up; m.edgeStep = step;
  // 3. spline limits
  let bank = 0, grade = 0, radius = Infinity; for (let i = 0; i < T.n; i++) { bank = Math.max(bank, Math.abs(T.bank[i]) * 57.2958); grade = Math.max(grade, Math.abs(T.ty[i]) / Math.hypot(T.tx[i], T.tz[i])); radius = Math.min(radius, 1 / Math.max(1e-6, Math.abs(T.k[i]))); }
  m.maxBankDeg = bank; m.maxGrade = grade; m.minRadius = radius; m.length = T.length; if (bank > 12) fail(`banking ${bank.toFixed(1)} deg`); if (grade > 0.14) fail(`grade ${(grade * 100).toFixed(1)} %`); if (radius < 25) fail(`corner radius ${radius.toFixed(1)} m`); if (T.length < 2500 || T.length > 3500) fail(`track length ${T.length.toFixed(0)} m`);
  // 4. objects: exclusion zone, grounding, building overlaps
  let minClear = Infinity, float = 0; const B: WorldObject[] = []; n.objects = W.objects.length;
  for (const o of W.objects) {
    const pts: [number, number][] = o.box ?? [[o.x, o.z]]; let c = Infinity; if (o.box) { for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let j = 0; j < k; j++) c = Math.min(c, W.clearance(a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k)); } const near = T.project(o.x, o.z); if (inside(near.f.x, near.f.z, pts)) c = -1; } else c = W.clearance(o.x, o.z) - o.r;
    if (o.rigid) { minClear = Math.min(minClear, c); if (c < 3 - 1e-3 && (o.kind === 'building' || o.kind === 'tree' || o.kind === 'boulder')) fail(`${o.kind} "${o.name}" ${c.toFixed(2)} m from the road edge at s=${o.s.toFixed(0)}`); }
    if (!o.sunk) { const g = W.groundY(o.x, o.z), d = Math.abs(o.y - g); float = Math.max(float, d); if (d > 0.3) fail(`${o.kind} "${o.name}" ${(o.y - g).toFixed(2)} m off the ground at s=${o.s.toFixed(0)}`); } else if (o.box) { for (const p of o.box) { const g = G.height(p[0], p[1]); if (o.y > g + 0.05) fail(`foundation of "${o.name}" ends ${(o.y - g).toFixed(2)} m above the terrain`); } }
    if (o.kind === 'building' && o.box) B.push(o);
  }
  m.minRigidClearance = minClear; m.maxBaseOffset = float; let ov = 0; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { if (Math.hypot(B[i].x - B[j].x, B[i].z - B[j].z) > B[i].r + B[j].r + 1) continue; const d = overlap(B[i].box!, B[j].box!); if (d > 0.02) { ov++; fail(`buildings "${B[i].name}" and "${B[j].name}" overlap by ${d.toFixed(2)} m`); } } m.overlappingBuildings = ov; n.buildings = B.length;
  // 5. checkpoints on the road and in order
  let prev = -1; for (const c of W.checkpoints) { const d = mod(c.s - T.startS, T.length); if (d <= prev && c.i > 0) fail(`checkpoint ${c.i} out of order`); prev = d; const p = T.point(c.s, 0); if (Math.abs(ringDiff(T.project(p.x, p.z).s, c.s, T.length)) > 1.5 || W.tris.height(p.x, p.z, p.y + 1) === -Infinity) fail(`checkpoint ${c.i} is not on the road`); } n.checkpoints = W.checkpoints.length;
  for (const k in m) m[k] = Math.round(m[k] * 1000) / 1000; return { ok: errors.length === 0, errors, metrics: m, checked: n };
}
