// validateWorld(): geometric invariants of the generated world, measured from the same data the game runs on (brief §3.2).
import { trackMetrics } from './track.js';
import { satOverlap } from './village.js';
export const LIMITS = { terrainPoke: 0.02, edgeGap: 0.15, exclusion: 3.0, floating: 0.30, bankDeg: 12, grade: 0.14, minRadius: 25 };
export function validateWorld(W) {
  const T = W.T, H = W.H, N = T.N; const checks = []; const add = (name, value, limit, pass, detail) => checks.push({ name, value: typeof value === 'number' ? +value.toFixed(4) : value, limit, pass: !!pass, detail });
  // 1) terrain poking through the asphalt, 2) gaps at the road edge
  let poke = -1e9, pokeAt = null, gap = -1e9, gapAt = null, samples = 0;
  for (let i = 0; i < N; i++) { if (T.bridge[i] > 0.001) continue; const hw = T.hw[i];
    for (let lat = -hw; lat <= hw + 1e-6; lat += 0.5) { const p = T.pos(i, lat); const d = H.heightAt(p.x, p.z) - p.y; samples++; if (d > poke) { poke = d; pokeAt = { i, lat: +lat.toFixed(2) }; } }
    for (const side of [0, 1]) { const lat = (side ? 1 : -1) * (hw + T.shoulder[side][i]); const p = T.pos(i, lat); const d = p.y - H.heightAt(p.x, p.z); if (d > gap) { gap = d; gapAt = { i, side }; } } }
  add('terrain poke-through above asphalt (m)', poke, '<= ' + LIMITS.terrainPoke, poke <= LIMITS.terrainPoke, { samples, at: pokeAt });
  add('gap between road edge and terrain (m)', gap, '<= ' + LIMITS.edgeGap, gap <= LIMITS.edgeGap, { at: gapAt });
  // 3) rigid obstacles inside the exclusion zone
  const edge = (x, z) => { const n = T.nearest(x, z, 60); return n ? Math.abs(n.lat) - T.hw[n.i] : 1e3; };
  let minClear = 1e9, worst = null, bad = 0;
  for (const c of W.colliders) { let d; if (c.box) { d = 1e9; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) { const lx = u * c.hx, lz = v * c.hz; d = Math.min(d, edge(c.x + c.c * lx - c.s * lz, c.z + c.s * lx + c.c * lz)); } } else d = edge(c.x, c.z) - c.r; if (d < minClear) { minClear = d; worst = { kind: c.kind, x: +c.x.toFixed(1), z: +c.z.toFixed(1) }; } if (d < LIMITS.exclusion - 1e-3) bad++; }
  add('min clearance of rigid obstacles from the asphalt edge (m)', minClear, '>= ' + LIMITS.exclusion, bad === 0, { colliders: W.colliders.length, violations: bad, worst });
  // 4) floating objects
  let fl = -1e9, flAt = null, nObj = 0;
  for (const o of W.objects) { nObj++; let d; if (o.building) { let mn = 1e9; const c = Math.cos(o.yaw), s = Math.sin(o.yaw); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) mn = Math.min(mn, H.heightAt(o.x + c * u * o.hx - s * v * o.hz, o.z + s * u * o.hx + c * v * o.hz)); d = (o.y - 3.0) - mn; /* plinth extends 3 m below the floor */ } else if (o.deck) { d = -1; } else d = o.y - H.heightAt(o.x, o.z); if (d > fl) { fl = d; flAt = { kind: o.kind, x: +o.x.toFixed(1), z: +o.z.toFixed(1) }; } }
  add('max height of an object base above the ground (m)', fl, '<= ' + LIMITS.floating, fl <= LIMITS.floating, { objects: nObj, at: flAt });
  // 5) overlapping buildings
  const B = W.village.buildings; let ov = 0; for (let a = 0; a < B.length; a++) for (let b = a + 1; b < B.length; b++) if (Math.hypot(B[a].x - B[b].x, B[a].z - B[b].z) < 45 && satOverlap(B[a], B[b], -0.02)) ov++;
  add('overlapping building footprints', ov, '0', ov === 0, { buildings: B.length });
  // 6) track geometry
  const m = trackMetrics(T); add('max bank (deg)', m.maxBankDeg, '<= ' + LIMITS.bankDeg, m.maxBankDeg <= LIMITS.bankDeg); add('max grade', m.maxGrade, '<= ' + LIMITS.grade, m.maxGrade <= LIMITS.grade); add('min corner radius (m)', m.minRadius, '>= ' + LIMITS.minRadius, m.minRadius >= LIMITS.minRadius, { at: m.minRadiusAt });
  add('lap length (m)', m.length, '2500..3500', m.length >= 2500 && m.length <= 3500); add('Z2 elevation gain (m)', m.z2Gain, '>= 40', m.z2Gain >= 40);
  // 7) checkpoints + grid + AI line on the road
  let cpBad = 0; for (const cp of T.checkpoints) { const p = T.pos(cp, 0); const g = W.groundAt(p.x, p.z, cp); if (!g.onRoad || Math.abs(g.y - p.y) > 0.05) cpBad++; } add('checkpoints off the track', cpBad, '0', cpBad === 0, { checkpoints: T.checkpoints.length });
  let lineOut = 0; for (let i = 0; i < N; i++) if (Math.abs(W.line.lat[i]) > T.hw[i] - 0.9) lineOut++; add('AI line samples outside the asphalt', lineOut, '0', lineOut === 0);
  let gridBad = 0; for (let k = 0; k < 6; k++) { const fi = ((T.startIndex - (8.9 + 8 * k) / T.ds) % N + N) % N; const p = T.pos(fi, k % 2 === 0 ? -2.6 : 2.6); const g = W.groundAt(p.x, p.z, Math.round(fi)); if (!g.onRoad) gridBad++; } add('grid slots off the road', gridBad, '0', gridBad === 0);
  return { ok: checks.every(c => c.pass), checks, failures: checks.filter(c => !c.pass).map(c => c.name) };
}
