// The circuit: one closed centripetal Catmull-Rom spline defined in track.json.
// Every other system (road, terrain, barriers, props, AI, checkpoints) derives
// from the arc-length samples built here. No DOM or three.js dependencies.
import { clamp, lerp, mod, wrapAngle } from '../core/math.js';

const CELL = 16;

function catmull(p0, p1, p2, p3, t) {
  // centripetal parametrisation avoids cusps and overshoot on uneven spacing
  const d = (a, b) => Math.pow(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), 0.5) || 1e-4;
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
  const u = lerp(t1, t2, t);
  const mix = (a, b, ta, tb) => {
    const k = (u - ta) / (tb - ta);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
  };
  const a1 = mix(p0, p1, t0, t1), a2 = mix(p1, p2, t1, t2), a3 = mix(p2, p3, t2, t3);
  const b1 = mix(a1, a2, t0, t2), b2 = mix(a2, a3, t1, t3);
  return mix(b1, b2, t1, t2);
}

export class Track {
  constructor(def, step = 1.0) {
    this.def = def;
    const pts = def.points;
    const n = pts.length;
    // 1. dense evaluation
    const fine = [];
    for (let i = 0; i < n; i++) {
      const p0 = pts[mod(i - 1, n)], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const sub = 160;
      for (let k = 0; k < sub; k++) {
        const t = k / sub;
        const p = catmull(p0, p1, p2, p3, t);
        fine.push({ ...p, u: i + t });
      }
    }
    let total = 0;
    fine[0].l = 0;
    for (let i = 1; i <= fine.length; i++) {
      const a = fine[i - 1], b = fine[i % fine.length];
      total += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      if (i < fine.length) b.l = total;
    }
    this.length = total;
    this.count = Math.round(total / step);
    this.ds = total / this.count;

    // 2. uniform arc-length samples
    const samples = new Array(this.count);
    let j = 0;
    for (let i = 0; i < this.count; i++) {
      const s = i * this.ds;
      while (j < fine.length - 1 && fine[j + 1].l <= s) j++;
      const a = fine[j], b = fine[(j + 1) % fine.length];
      const bl = j + 1 < fine.length ? b.l : total;
      const k = bl > a.l ? (s - a.l) / (bl - a.l) : 0;
      const bu = j + 1 < fine.length ? b.u : n;
      const u = lerp(a.u, bu, k);
      const i0 = Math.floor(u) % n, i1 = (i0 + 1) % n, f = u - Math.floor(u);
      const fs = f * f * (3 - 2 * f);
      const widthA = pts[i0].w ?? def.width, widthB = pts[i1].w ?? def.width;
      samples[i] = {
        i, s, u,
        x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k),
        halfW: lerp(widthA, widthB, fs) / 2,
        bank: (lerp(pts[i0].bank ?? 0, pts[i1].bank ?? 0, fs) * Math.PI) / 180
      };
    }
    // 3. frames, heading, curvature, grade
    for (let i = 0; i < this.count; i++) {
      const p = samples[i], a = samples[mod(i - 1, this.count)], b = samples[(i + 1) % this.count];
      let fx = b.x - a.x, fz = b.z - a.z;
      const h = Math.hypot(fx, fz) || 1;
      fx /= h; fz /= h;
      p.fx = fx; p.fz = fz;
      p.rx = -fz; p.rz = fx;
      p.heading = Math.atan2(fx, -fz);
      p.grade = (b.y - a.y) / h;
      p.tanBank = Math.tan(p.bank);
    }
    for (let i = 0; i < this.count; i++) {
      // curvature over a short window, positive = turning right
      const a = samples[mod(i - 3, this.count)], b = samples[(i + 3) % this.count];
      samples[i].curv = wrapAngle(b.heading - a.heading) / (6 * this.ds);
    }
    this.samples = samples;

    // 4. spatial hash for global nearest queries
    this.grid = new Map();
    for (const p of samples) {
      const key = this.#key(Math.floor(p.x / CELL), Math.floor(p.z / CELL));
      let list = this.grid.get(key);
      if (!list) this.grid.set(key, (list = []));
      list.push(p.i);
    }

    // zones, start line, features
    this.zones = def.zones.map((z) => ({ ...z, s0: this.sOfPoint(z.from), s1: this.sOfPoint(z.to) }));
    this.startS = this.project(def.start.x, def.start.z).s;
    this.bridge = def.bridge ? { s0: this.sOfPoint(def.bridge.from), s1: this.sOfPoint(def.bridge.to), ...def.bridge } : null;
  }

  #key(cx, cz) { return (cx + 2048) * 4096 + (cz + 2048); }

  /** Arc length of a (possibly fractional) control-point index. */
  sOfPoint(u) {
    const n = this.def.points.length;
    u = mod(u, n);
    const list = this.samples;
    let lo = 0, hi = list.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid].u < u) lo = mid + 1; else hi = mid;
    }
    return list[lo].s;
  }

  wrapS(s) { return mod(s, this.length); }
  /** Signed shortest distance along the loop from a to b. */
  deltaS(a, b) {
    let d = mod(b - a, this.length);
    if (d > this.length / 2) d -= this.length;
    return d;
  }
  inRange(s, s0, s1) { return mod(s - s0, this.length) <= mod(s1 - s0, this.length); }
  zoneAt(s) {
    for (const z of this.zones) if (this.inRange(s, z.s0, z.s1)) return z.id;
    return this.zones[0].id;
  }

  index(s) { return Math.floor(mod(s, this.length) / this.ds) % this.count; }

  /** Interpolated frame at arc length s. */
  at(s, out = {}) {
    const x = mod(s, this.length) / this.ds;
    const i = Math.floor(x) % this.count, j = (i + 1) % this.count, k = x - Math.floor(x);
    const a = this.samples[i], b = this.samples[j];
    out.s = mod(s, this.length);
    out.x = lerp(a.x, b.x, k);
    out.y = lerp(a.y, b.y, k);
    out.z = lerp(a.z, b.z, k);
    let fx = lerp(a.fx, b.fx, k), fz = lerp(a.fz, b.fz, k);
    const h = Math.hypot(fx, fz) || 1;
    out.fx = fx / h; out.fz = fz / h; out.rx = -out.fz; out.rz = out.fx;
    out.heading = Math.atan2(out.fx, -out.fz);
    out.halfW = lerp(a.halfW, b.halfW, k);
    out.tanBank = lerp(a.tanBank, b.tanBank, k);
    out.curv = lerp(a.curv, b.curv, k);
    out.grade = lerp(a.grade, b.grade, k);
    return out;
  }

  /** World position of a point at arc length s, lateral offset d (positive = right). */
  point(s, d, lift = 0) {
    const f = this.at(s);
    return { x: f.x + f.rx * d, y: f.y - d * f.tanBank + lift, z: f.z + f.rz * d };
  }

  /** Road-surface height at (s, d). */
  surfaceY(s, d) {
    const f = this.at(s);
    return f.y - d * f.tanBank;
  }

  nearestIndex(x, z, hint = -1) {
    const list = this.samples;
    if (hint >= 0) {
      // local search around the previous index: never jumps to a parallel section
      let best = hint, bd = (list[hint].x - x) ** 2 + (list[hint].z - z) ** 2;
      for (const dir of [1, -1]) {
        let i = hint;
        for (let k = 0; k < 40; k++) {
          i = mod(i + dir, this.count);
          const d = (list[i].x - x) ** 2 + (list[i].z - z) ** 2;
          if (d < bd) { bd = d; best = i; } else if (d > bd + 120) break;
        }
      }
      if (bd < 900) return best;
    }
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    let best = -1, bd = Infinity;
    for (let ring = 0; ring < 128; ring++) {
      for (let ix = cx - ring; ix <= cx + ring; ix++) {
        for (let iz = cz - ring; iz <= cz + ring; iz++) {
          if (Math.max(Math.abs(ix - cx), Math.abs(iz - cz)) !== ring) continue;
          const bucket = this.grid.get(this.#key(ix, iz));
          if (!bucket) continue;
          for (const i of bucket) {
            const d = (list[i].x - x) ** 2 + (list[i].z - z) ** 2;
            if (d < bd) { bd = d; best = i; }
          }
        }
      }
      if (best >= 0 && bd <= (ring * CELL) ** 2) break;
    }
    return best < 0 ? 0 : best;
  }

  /** World (x,z) -> arc length s and signed lateral offset d. */
  project(x, z, hint = -1, out = {}) {
    const i = this.nearestIndex(x, z, hint);
    const p = this.samples[i];
    const along = clamp((x - p.x) * p.fx + (z - p.z) * p.fz, -this.ds, this.ds);
    const f = this.at(p.s + along);
    out.index = i;
    out.s = f.s;
    out.d = (x - f.x) * f.rx + (z - f.z) * f.rz;
    out.halfW = f.halfW;
    out.y = f.y - out.d * f.tanBank;
    out.heading = f.heading;
    out.dist = Math.abs(out.d) + Math.abs((x - f.x) * f.fx + (z - f.z) * f.fz);
    return out;
  }

  /** Nearest samples from *different* parts of the loop within a radius (for terrain carving). */
  samplesWithin(x, z, radius, visit) {
    const r = Math.ceil(radius / CELL);
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let ix = cx - r; ix <= cx + r; ix++) {
      for (let iz = cz - r; iz <= cz + r; iz++) {
        const bucket = this.grid.get(this.#key(ix, iz));
        if (!bucket) continue;
        for (const i of bucket) {
          const p = this.samples[i];
          const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
          if (d2 <= radius * radius) visit(p, d2);
        }
      }
    }
  }
}
