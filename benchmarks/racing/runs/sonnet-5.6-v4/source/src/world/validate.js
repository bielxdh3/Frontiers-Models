// validateWorld(): geometric invariants of the built world. Runs on load in dev
// mode and in the automated tests. Placement objects use the footprint format
// { kind, x, y, z, h, r } (circle) or { kind, x, y, z, h, w, d, rot } (box),
// where y is the base height; `rigid: false` marks passable decoration.
import { CHECKPOINTS } from '../race/race.js';
import { VERGE } from './world.js';

export const EXCLUSION = 3.0;
const MAX_ERRORS_PER_CODE = 8;

export function footprintPoints(o) {
  if (o.r !== undefined && o.w === undefined) {
    const pts = [[o.x, o.z]];
    for (let i = 0; i < 8; i++) pts.push([o.x + Math.cos((i / 8) * Math.PI * 2) * o.r, o.z + Math.sin((i / 8) * Math.PI * 2) * o.r]);
    return pts;
  }
  const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0);
  const pts = [];
  const nx = Math.max(2, Math.ceil(o.w / 2) + 1), nz = Math.max(2, Math.ceil(o.d / 2) + 1);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      if (i > 0 && i < nx - 1 && j > 0 && j < nz - 1) continue;
      const lx = (i / (nx - 1) - 0.5) * o.w, lz = (j / (nz - 1) - 0.5) * o.d;
      pts.push([o.x + lx * c + lz * s, o.z - lx * s + lz * c]);
    }
  }
  return pts;
}

function boxAxes(o) {
  const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0);
  return [[c, -s], [s, c]];
}

/** Separating-axis overlap test for two oriented boxes on the ground plane. */
export function boxesOverlap(a, b, tolerance = 0.05) {
  const corners = (o) => {
    const [u, v] = boxAxes(o);
    const out = [];
    for (const i of [-0.5, 0.5]) for (const j of [-0.5, 0.5]) out.push([o.x + u[0] * i * o.w + v[0] * j * o.d, o.z + u[1] * i * o.w + v[1] * j * o.d]);
    return out;
  };
  const ca = corners(a), cb = corners(b);
  for (const axis of [...boxAxes(a), ...boxAxes(b)]) {
    const range = (pts) => {
      let lo = Infinity, hi = -Infinity;
      for (const [x, z] of pts) { const p = x * axis[0] + z * axis[1]; lo = Math.min(lo, p); hi = Math.max(hi, p); }
      return [lo, hi];
    };
    const [a0, a1] = range(ca), [b0, b1] = range(cb);
    if (Math.min(a1, b1) - Math.max(a0, b0) <= tolerance) return false;
  }
  return true;
}

export function validateWorld(world, objects = world.objects || []) {
  const { track, layout, terrain } = world;
  const errors = [];
  const count = {};
  const fail = (code, message, data = {}) => {
    count[code] = (count[code] || 0) + 1;
    if (count[code] <= MAX_ERRORS_PER_CODE) errors.push({ code, message, ...data });
  };
  let maxBank = 0, maxGrade = 0, minRadius = Infinity, maxAbove = -Infinity, maxGap = 0;

  // 1. road geometry limits
  for (const p of track.samples) {
    const bank = Math.abs((p.bank * 180) / Math.PI);
    maxBank = Math.max(maxBank, bank);
    maxGrade = Math.max(maxGrade, Math.abs(p.grade));
    const radius = 1 / Math.max(1e-6, Math.abs(p.curv));
    minRadius = Math.min(minRadius, radius);
    if (bank > 12) fail('bank', `bank ${bank.toFixed(1)}° at s=${p.s.toFixed(0)}`, { s: p.s });
    if (Math.abs(p.grade) > 0.14) fail('grade', `grade ${(p.grade * 100).toFixed(1)}% at s=${p.s.toFixed(0)}`, { s: p.s });
    if (radius < 25) fail('radius', `corner radius ${radius.toFixed(1)} m at s=${p.s.toFixed(0)}`, { s: p.s });
  }

  // 2. terrain never pokes through the road; no gap or step at the road edge
  for (let s = 0; s < track.length; s += 1) {
    const f = track.at(s);
    const onBridge = !!track.bridge && track.inRange(s, track.bridge.s0 - 3, track.bridge.s1 + 3);
    for (let d = -f.halfW; d <= f.halfW + 1e-6; d += f.halfW / 8) {
      const x = f.x + f.rx * d, z = f.z + f.rz * d;
      const above = terrain.height(x, z) - world.roadHeight(s, d);
      maxAbove = Math.max(maxAbove, above);
      if (above > 0.02) fail('terrain-above-road', `terrain ${above.toFixed(3)} m above road at s=${s.toFixed(0)} d=${d.toFixed(1)}`, { s, d });
    }
    for (const side of [-1, 1]) {
      const edge = world.roadHeight(s, side * f.halfW);
      for (const over of [0.05, 0.3, 0.6, 1.0]) {
        const step = world.roadHeight(s, side * (f.halfW + over)) - edge;
        if (Math.abs(step) > 0.15) fail('edge-step', `cross-section step ${step.toFixed(2)} m at s=${s.toFixed(0)}`, { s });
      }
      if (onBridge) continue;
      for (const over of [0.2, 1.0, 1.8]) {
        const d = side * (f.halfW + over);
        const x = f.x + f.rx * d, z = f.z + f.rz * d;
        const gap = edge - terrain.height(x, z);
        maxGap = Math.max(maxGap, Math.abs(gap));
        if (Math.abs(gap) > 0.15) fail('edge-gap', `road edge to terrain ${gap.toFixed(2)} m at s=${s.toFixed(0)} side=${side} over=${over}`, { s, side });
      }
    }
  }

  // 3 + 4. obstacle exclusion zone, and nothing floating or buried
  const proj = {};
  for (const o of objects) {
    const pts = footprintPoints(o);
    let minEdge = Infinity, minGround = Infinity, maxGround = -Infinity, at = null;
    for (const [x, z] of pts) {
      track.project(x, z, -1, proj);
      const clear = Math.abs(proj.d) - proj.halfW;
      const under = layout.onBridge(proj.s) && o.y + (o.h || 0) < proj.y - 1.2;
      if (!under && clear < minEdge) { minEdge = clear; at = proj.s; }
      const ground = !under && Math.abs(proj.d) <= proj.halfW + VERGE ? world.roadHeight(proj.s, proj.d) : terrain.height(x, z);
      minGround = Math.min(minGround, ground);
      maxGround = Math.max(maxGround, ground);
    }
    if (o.rigid !== false && minEdge < EXCLUSION - 0.01) {
      fail('obstacle-zone', `${o.kind} ${minEdge.toFixed(2)} m from road edge at s=${at?.toFixed(0)}`, { s: at, x: o.x, z: o.z });
    }
    if (o.grounded !== false && o.kind !== 'rock') {
      const floating = o.y - minGround;
      if (floating > 0.3) fail('floating', `${o.kind} base ${floating.toFixed(2)} m above ground`, { x: o.x, z: o.z });
      // foundations may be sunk into slopes by design (`sunk` = allowed depth)
      const buried = maxGround - o.y - (o.sunk || 0);
      if (buried > 0.3 && o.sunk === undefined) fail('buried', `${o.kind} base ${buried.toFixed(2)} m below ground`, { x: o.x, z: o.z });
    }
  }

  // 5. buildings do not overlap
  const buildings = objects.filter((o) => o.building);
  buildings.sort((a, b) => a.x - b.x);
  for (let i = 0; i < buildings.length; i++) {
    for (let j = i + 1; j < buildings.length; j++) {
      const a = buildings[i], b = buildings[j];
      if (b.x - a.x > 40) break;
      if (Math.abs(a.z - b.z) > 40) continue;
      if (boxesOverlap(a, b)) fail('building-overlap', `buildings overlap near (${a.x.toFixed(0)}, ${a.z.toFixed(0)})`, { x: a.x, z: a.z });
    }
  }

  // 6. checkpoints on the road and strictly in sequence
  let last = -1;
  for (let i = 0; i < CHECKPOINTS; i++) {
    const rel = track.wrapS(track.startS + (i * track.length) / CHECKPOINTS - track.startS);
    if (rel <= last) fail('checkpoint-order', `checkpoint ${i} out of sequence`);
    last = rel;
  }

  const total = Object.values(count).reduce((a, b) => a + b, 0);
  return {
    ok: total === 0,
    errorCount: total,
    errors,
    counts: count,
    stats: {
      length: +track.length.toFixed(1), maxBankDeg: +maxBank.toFixed(2), maxGradePct: +(maxGrade * 100).toFixed(2),
      minRadius: +minRadius.toFixed(2), maxTerrainAboveRoad: +maxAbove.toFixed(3), maxEdgeGap: +maxGap.toFixed(3),
      objects: objects.length, buildings: buildings.length
    }
  };
}
