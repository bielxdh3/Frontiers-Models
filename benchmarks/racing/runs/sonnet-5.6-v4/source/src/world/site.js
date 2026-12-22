// Placement helpers shared by every scenery pass: ground height (the same rule
// validateWorld checks), clearance from every part of the road, zones and a
// spatial hash that keeps objects from overlapping. DOM-free.
import { clamp, saturate } from '../core/math.js';
import { createRng } from '../core/rng.js';
import { boxesOverlap } from './validate.js';
import { VERGE } from './world.js';

const CELL = 12;

export class Site {
  constructor(world) {
    this.world = world;
    this.track = world.track;
    this.terrain = world.terrain;
    this.layout = world.layout;
    this.hash = new Map();
    this.objects = [];       // footprints handed to validateWorld
    this._p = {};
  }

  rng(name) { return createRng(`${this.world.seed}/${name}`); }

  /** Ground under (x, z): road/sidewalk cross-section beside the track, else terrain. */
  ground(x, z) {
    if (this.farDistance(x, z) > 40) return this.terrain.height(x, z); // skip the road search
    const p = this.track.project(x, z, -1, this._p);
    if (Math.abs(p.d) <= p.halfW + VERGE) return this.world.roadHeight(p.s, p.d);
    return this.terrain.height(x, z);
  }

  /** Lowest and highest ground over points [[x, z], ...]. */
  groundRange(points) {
    let lo = Infinity, hi = -Infinity;
    for (const [x, z] of points) {
      const g = this.ground(x, z);
      lo = Math.min(lo, g); hi = Math.max(hi, g);
    }
    return [lo, hi];
  }

  /** Base height and allowed burial for a round footprint resting on the ground. */
  footing(x, z, r) {
    const pts = [[x, z]];
    for (let i = 0; i < 8; i++) pts.push([x + Math.cos((i / 8) * Math.PI * 2) * r, z + Math.sin((i / 8) * Math.PI * 2) * r]);
    const [lo, hi] = this.groundRange(pts);
    return { y: lo - 0.05, sunk: hi - lo + 0.1, top: hi };
  }

  /** Horizontal distance from (x, z) to the nearest asphalt edge of any section. */
  clearance(x, z, radius = 40) {
    let best = radius;
    this.track.samplesWithin(x, z, radius + 8, (p, d2) => {
      const c = Math.sqrt(d2) - p.halfW;
      if (c < best) best = c;
    });
    return best;
  }

  /** Coarse distance to the road centreline, valid anywhere on the map. */
  farDistance(x, z) {
    const c = this.terrain.coarse, t = this.terrain;
    const fx = clamp((x - t.x0) / 16, 0, c.nx - 1.001), fz = clamp((z - t.z0) / 16, 0, c.nz - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * c.nx + i;
    const d = c.dist;
    return (d[k] * (1 - u) + d[k + 1] * u) * (1 - v) + (d[k + c.nx] * (1 - u) + d[k + c.nx + 1] * u) * v;
  }

  coast(x, z) { return this.terrain.coast[this.terrain.vertexAt(x, z)]; }
  beach(x, z) { return this.terrain.beach[this.terrain.vertexAt(x, z)]; }
  steepness(x, z) { return 1 - this.terrain.normal(x, z, this._n ||= {}).y; }

  zone(x, z) {
    const k = this.terrain.vertexAt(x, z);
    let s = this.terrain.roadS[k];
    if (s < 0) s = this.track.project(x, z, -1, this._p).s;
    return this.track.zoneAt(s);
  }

  /** World point at arc length s, lateral d (right positive). */
  offset(s, d) {
    const f = this.track.at(s);
    return { x: f.x + f.rx * d, z: f.z + f.rz * d, f };
  }

  /** Rotation that turns local +z to face the road from the given side. */
  facing(s, side) {
    const f = this.track.at(s);
    return Math.atan2(-side * f.rx, -side * f.rz);
  }

  // ------------------------------------------------------------------ occupancy
  #cells(shape) {
    const r = shape.r ?? Math.hypot(shape.w, shape.d) / 2;
    const out = [];
    for (let i = Math.floor((shape.x - r) / CELL); i <= Math.floor((shape.x + r) / CELL); i++) {
      for (let j = Math.floor((shape.z - r) / CELL); j <= Math.floor((shape.z + r) / CELL); j++) out.push(i * 8192 + j);
    }
    return out;
  }

  /** True if the circle or box would overlap anything already reserved. */
  occupied(shape, margin = 0) {
    for (const key of this.#cells(shape)) {
      for (const other of this.hash.get(key) || []) if (overlaps(shape, other, margin)) return true;
    }
    return false;
  }

  reserve(shape) {
    for (const key of this.#cells(shape)) {
      let list = this.hash.get(key);
      if (!list) this.hash.set(key, (list = []));
      list.push(shape);
    }
    return shape;
  }

  /** Register a solid footprint: reserved and validated. */
  object(shape) {
    this.objects.push(shape);
    this.reserve(shape);
    return shape;
  }
}

function overlaps(a, b, margin) {
  if (a.r !== undefined && b.r !== undefined) return Math.hypot(a.x - b.x, a.z - b.z) < a.r + b.r + margin;
  if (a.r !== undefined) return circleBox(a, b, margin);
  if (b.r !== undefined) return circleBox(b, a, margin);
  return boxesOverlap({ ...a, w: a.w + margin * 2, d: a.d + margin * 2 }, b, 0);
}

function circleBox(circle, box, margin) {
  const c = Math.cos(box.rot || 0), s = Math.sin(box.rot || 0);
  const dx = circle.x - box.x, dz = circle.z - box.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  const ex = lx - clamp(lx, -box.w / 2, box.w / 2), ez = lz - clamp(lz, -box.d / 2, box.d / 2);
  return Math.hypot(ex, ez) < circle.r + margin;
}

/** Corners, edge midpoints and centre of an oriented box. */
export function boxPoints(x, z, w, d, rot) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const out = [];
  for (const lx of [-w / 2, 0, w / 2]) for (const lz of [-d / 2, 0, d / 2]) out.push([x + lx * c + lz * s, z - lx * s + lz * c]);
  return out;
}

export { saturate };
