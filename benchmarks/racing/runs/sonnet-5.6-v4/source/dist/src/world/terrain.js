// Heightfield for the whole map: natural landscape (coast, hills, islets, ravine)
// carved to meet the road. Physics samples it, validateWorld checks it and the
// terrain mesh is built from it, so all three always agree.
import { clamp, lerp, saturate, smoothstep } from '../core/math.js';
import { createNoise2D } from '../core/rng.js';

export const CELL = 2;
export const CORRIDOR = 4.0;   // road-level ground beyond the asphalt edge
export const CHUNK = 64;       // cells per terrain chunk
const BOUNDS = { x0: -832, z0: -576, x1: 832, z1: 576 };
const SPLAT = 46;              // road influence radius (m)
const COARSE = 16;

export class Terrain {
  constructor(track, def) {
    this.track = track;
    this.def = def;
    this.x0 = BOUNDS.x0; this.z0 = BOUNDS.z0;
    this.x1 = BOUNDS.x1; this.z1 = BOUNDS.z1;
    this.nx = Math.round((BOUNDS.x1 - BOUNDS.x0) / CELL) + 1;
    this.nz = Math.round((BOUNDS.z1 - BOUNDS.z0) / CELL) + 1;
    const n = this.nx * this.nz;
    this.h = new Float32Array(n);
    this.coast = new Float32Array(n);             // signed distance to the coastline (+ on land)
    this.beach = new Float32Array(n);             // 1 where the nearest coast is a beach
    this.edgeDist = new Float32Array(n).fill(1e3); // lateral distance beyond the asphalt edge
    this.roadS = new Float32Array(n).fill(-1);    // arc length of the nearest road sample
    this.roadSide = new Int8Array(n);
    this.noise = createNoise2D(def.seed + '/land');
    this.detail = createNoise2D(def.seed + '/detail');
    this.segments = coastSegments(def.coast);
    this.ravine = this.#ravineAxis();
    this.hill = this.#villageHillLine();
    this.vista = this.#vistaWedge();
    this.#buildElevationField();
    this.#buildEmbankments();
    this.#compose();
  }

  // ------------------------------------------------------------------ queries
  /** Height at (x, z), triangulated exactly like the near-road terrain mesh. */
  height(x, z) {
    const fx = (x - this.x0) / CELL, fz = (z - this.z0) / CELL;
    const i = clamp(Math.floor(fx), 0, this.nx - 2), j = clamp(Math.floor(fz), 0, this.nz - 2);
    const u = saturate(fx - i), v = saturate(fz - j);
    const k = j * this.nx + i;
    const h = this.h;
    const h00 = h[k], h10 = h[k + 1], h01 = h[k + this.nx], h11 = h[k + this.nx + 1];
    return u > v ? h00 + (h10 - h00) * u + (h11 - h10) * v : h00 + (h11 - h01) * u + (h01 - h00) * v;
  }

  /** Vertex index nearest to (x, z). */
  vertexAt(x, z) {
    const i = clamp(Math.round((x - this.x0) / CELL), 0, this.nx - 1);
    const j = clamp(Math.round((z - this.z0) / CELL), 0, this.nz - 1);
    return j * this.nx + i;
  }

  inBounds(x, z) { return x > this.x0 && x < this.x1 && z > this.z0 && z < this.z1; }

  /** Unit normal from the height gradient. */
  normal(x, z, out) {
    const e = CELL;
    const dx = this.height(x + e, z) - this.height(x - e, z);
    const dz = this.height(x, z + e) - this.height(x, z - e);
    const len = Math.hypot(dx, 2 * e, dz);
    out.x = -dx / len; out.y = (2 * e) / len; out.z = -dz / len;
    return out;
  }

  /** Inside the sight line from the cliff mirador to the waterfront shore. */
  inVista(x, z) { return this.#vistaWeight(x, z) > 0.5; }

  // ------------------------------------------------------------------ build
  /** From track.json: the mirador at arc length s looks back to the shore between two others. */
  #vistaWedge() {
    const v = this.def.vista;
    if (!v) return null;
    const f = this.track.at(v.s), d = -(f.halfW + 7);
    const eye = { x: f.x + f.rx * d, y: f.y + 3.5, z: f.z + f.rz * d };
    const ends = [v.from, v.to].map((s) => {
      const g = this.track.at(s);
      const dx = g.x - g.rx * 32 - eye.x, dz = g.z - g.rz * 32 - eye.z;
      return { bearing: Math.atan2(dx, -dz), range: Math.hypot(dx, dz) };
    }).sort((a, b) => a.bearing - b.bearing);
    return { eye, ends };
  }

  /** (x, z) seen from the mirador: k runs 0 to 1 across the view, far is the shore distance on that bearing. */
  #vistaPolar(x, z) {
    const { eye, ends: [a, b] } = this.vista;
    const dx = x - eye.x, dz = z - eye.z;
    const k = (Math.atan2(dx, -dz) - a.bearing) / (b.bearing - a.bearing);
    return { k, range: Math.hypot(dx, dz), far: lerp(a.range, b.range, saturate(k)) };
  }

  /** How strongly the sight line applies there: 1 inside the view, easing out at every edge. */
  #vistaWeight(x, z) {
    if (!this.vista) return 0;
    const { k, range, far } = this.#vistaPolar(x, z);
    return smoothstep(-0.5, 0.05, k) * (1 - smoothstep(0.95, 1.5, k))
      * smoothstep(10, 45, range) * (1 - smoothstep(far - 45, far - 8, range));
  }

  /** h, lowered where it would hide the shore from the mirador. */
  #vistaCut(x, z, h) {
    const weight = this.#vistaWeight(x, z);
    if (weight <= 0) return h;
    const { eye } = this.vista;
    const { range, far } = this.#vistaPolar(x, z);
    const ceiling = Math.max(0.8, eye.y + (0.6 - eye.y) * (range / far) - 1.4);
    return h > ceiling ? lerp(h, ceiling, weight) : h;
  }

  #ravineAxis() {
    const t = this.track;
    if (!t.bridge) return null;
    const mid = t.bridge.s0 + t.deltaS(t.bridge.s0, t.bridge.s1) / 2;
    const f = t.at(mid);
    return { x: f.x, z: f.z, rx: f.rx, rz: f.rz, floor: t.bridge.floor ?? 6, half: 130 };
  }

  /** Village centreline with a fade at both ends, for the terraces behind it. */
  #villageHillLine() {
    const t = this.track;
    const zone = t.zones.find((z) => z.id === 'Z3');
    if (!zone) return null;
    const length = t.deltaS(zone.s0, zone.s1);
    const points = [];
    const box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
    for (let along = 0; along <= length; along += 6) {
      const f = t.at(zone.s0 + along);
      const taper = smoothstep(0, 110, along) * smoothstep(0, 110, length - along);
      points.push({ x: f.x, z: f.z, rx: f.rx, rz: f.rz, taper });
      box.x0 = Math.min(box.x0, f.x - 200); box.x1 = Math.max(box.x1, f.x + 200);
      box.z0 = Math.min(box.z0, f.z - 200); box.z1 = Math.max(box.z1, f.z + 200);
    }
    return { points, box };
  }

  /** Extra height where the ground climbs away on the village's inland (left) side. */
  #villageHill(x, z) {
    const hill = this.hill;
    if (!hill || x < hill.box.x0 || x > hill.box.x1 || z < hill.box.z0 || z > hill.box.z1) return 0;
    let best = Infinity, hit = null;
    for (const p of hill.points) {
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < best) { best = d; hit = p; }
    }
    if ((x - hit.x) * hit.rx + (z - hit.z) * hit.rz > 0) return 0;
    const d = Math.sqrt(best);
    return 12 * hit.taper * smoothstep(17, 80, d) * (1 - smoothstep(110, 195, d));
  }

  /** Coarse inverse-distance field of road elevation: the landscape follows the road. */
  #buildElevationField() {
    const nx = Math.ceil((this.x1 - this.x0) / COARSE) + 1;
    const nz = Math.ceil((this.z1 - this.z0) / COARSE) + 1;
    const elev = new Float32Array(nx * nz), dist = new Float32Array(nx * nz);
    const pts = this.track.samples.filter((_, i) => i % 9 === 0);
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const x = this.x0 + i * COARSE, z = this.z0 + j * COARSE;
        let sw = 0, sy = 0, min = Infinity;
        for (const p of pts) {
          const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
          if (d2 < min) min = d2;
          const q = d2 + 900;
          const w = 1 / (q * Math.sqrt(q));
          sw += w; sy += w * p.y;
        }
        elev[j * nx + i] = sy / sw;
        dist[j * nx + i] = Math.sqrt(min);
      }
    }
    this.coarse = { nx, nz, elev, dist };
  }

  #coarseSample(field, x, z) {
    const c = this.coarse;
    const fx = clamp((x - this.x0) / COARSE, 0, c.nx - 1.001), fz = clamp((z - this.z0) / COARSE, 0, c.nz - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const k = j * c.nx + i;
    return lerp(lerp(field[k], field[k + 1], u), lerp(field[k + c.nx], field[k + c.nx + 1], u), v);
  }

  /** Per-sample embankment widths and the rock rise of the cliff road's inland side. */
  #buildEmbankments() {
    const t = this.track;
    const n = t.count;
    const widthL = new Float32Array(n), widthR = new Float32Array(n), rise = new Float32Array(n);
    const table = { Z1: [2.2, 9], Z2: [6, 4.5], Z3: [10, 10], Z4: [12, 12] };
    const z2 = t.zones.find((z) => z.id === 'Z2');
    for (let i = 0; i < n; i++) {
      const s = t.samples[i].s;
      const [l, r] = table[t.zoneAt(s)];
      widthL[i] = l; widthR[i] = r;
      if (z2 && t.inRange(s, z2.s0, z2.s1)) {
        const fromStart = t.deltaS(z2.s0, s), toEnd = t.deltaS(s, z2.s1);
        const ramp = smoothstep(20, 90, fromStart) * smoothstep(10, 80, toEnd < 0 ? toEnd + t.length : toEnd);
        rise[i] = ramp * (7 + 6 * this.noise(s / 47, 0.5));
      }
    }
    const smooth = (src, half) => {
      const out = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let k = -half; k <= half; k++) sum += src[(i + k + n) % n];
        out[i] = sum / (2 * half + 1);
      }
      return out;
    };
    this.embankL = smooth(widthL, 22);
    this.embankR = smooth(widthR, 22);
    this.rockRise = smooth(rise, 8);
  }

  #natural(x, z) {
    const c = this.coarse;
    const base = this.#coarseSample(c.elev, x, z);
    const rd = this.#coarseSample(c.dist, x, z);
    const far = smoothstep(35, 190, rd);
    const n1 = this.noise.fbm(x / 140 + 3.1, z / 140 + 1.7, 4) - 0.5;
    const n2 = this.detail.fbm(x / 34, z / 34, 3) - 0.5;
    let h = base + n1 * (5 + 36 * far) + n2 * (1.0 + 3.2 * far);
    // mountains behind the village and along the eastern edge
    h += smoothstep(-350, -560, z) * (46 + 60 * n1);
    h += smoothstep(590, 830, x) * (34 + 40 * n1);
    h += this.#villageHill(x, z);
    return Math.max(h, 1.5 + n2);
  }

  #coastInfo(x, z, out) {
    let inside = false, dBeach = Infinity, dCliff = Infinity;
    for (const s of this.segments) {
      if ((s.az > z) !== (s.bz > z) && x < ((s.bx - s.ax) * (z - s.az)) / (s.bz - s.az) + s.ax) inside = !inside;
      const t = saturate(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.len2);
      const ex = x - (s.ax + s.dx * t), ez = z - (s.az + s.dz * t);
      const d = ex * ex + ez * ez;
      if (s.beach) { if (d < dBeach) dBeach = d; } else if (d < dCliff) dCliff = d;
    }
    dBeach = Math.sqrt(dBeach); dCliff = Math.sqrt(dCliff);
    const d = Math.min(dBeach, dCliff);
    out.signed = inside ? d : -d;
    out.beach = saturate(0.5 + (dCliff - dBeach) / 50);
    return out;
  }

  /** Landscape height before the road is cut into it. */
  #landscape(x, z, coast) {
    const c = coast.signed;
    const rock = this.detail.fbm(x / 11 + 40, z / 11, 3) - 0.5;
    let hb, hc;
    if (c <= 0) {
      hb = Math.max(-13, 0.02 + c * 0.06); // meets the dry sand: a step would pin the waterline to a ruler line
      hc = -Math.min(16, 1.1 - c * 0.2) + rock * 1.6;
    } else {
      const inland = this.#natural(x, z);
      const sand = 0.02 + c * 0.044 + (this.detail(x / 7, z / 7) - 0.5) * 0.14 * saturate(c / 6);
      hb = lerp(sand, inland, smoothstep(29, 52, c));
      const rise = smoothstep(0, 15, c + rock * 9);
      hc = lerp(-1.1, inland, Math.pow(rise, 0.65)) + rock * 3.2 * (1 - smoothstep(10, 30, c)) * saturate(c / 3);
    }
    let h = lerp(hc, hb, coast.beach);

    for (const isl of this.def.islets || []) {
      const d = Math.hypot(x - isl.x, z - isl.z);
      if (d > isl.r * 1.35) continue;
      const rr = d + rock * isl.r * 0.45;
      const v = isl.h * (1 - smoothstep(isl.r * 0.4, isl.r, rr)) - 1.4 * smoothstep(isl.r * 0.75, isl.r * 1.3, rr);
      const edge = smoothstep(isl.r * 1.05, isl.r * 1.35, d);
      h = Math.max(h, lerp(v + rock * 1.8, h, edge));
    }

    const rv = this.ravine;
    if (rv && c > 0) {
      const along = clamp((x - rv.x) * rv.rx + (z - rv.z) * rv.rz, -rv.half, rv.half);
      const dist = Math.hypot(x - rv.x - rv.rx * along, z - rv.z - rv.rz * along);
      const floor = rv.floor + along * 0.012 + rock * 1.2;
      if (dist < 44 && h > floor) h = lerp(floor, h, smoothstep(11, 44, dist));
    }
    return h;
  }

  #compose() {
    const { nx, nz, track } = this;
    const n = nx * nz;
    // nearest road sample for every vertex within SPLAT of the road
    const best = new Float32Array(n).fill(Infinity);
    const idx = new Int32Array(n).fill(-1);
    const r = Math.ceil(SPLAT / CELL);
    for (const p of track.samples) {
      const ci = Math.round((p.x - this.x0) / CELL), cj = Math.round((p.z - this.z0) / CELL);
      for (let j = Math.max(0, cj - r); j <= Math.min(nz - 1, cj + r); j++) {
        const z = this.z0 + j * CELL;
        for (let i = Math.max(0, ci - r); i <= Math.min(nx - 1, ci + r); i++) {
          const x = this.x0 + i * CELL;
          const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
          const k = j * nx + i;
          if (d2 < best[k]) { best[k] = d2; idx[k] = p.i; }
        }
      }
    }

    const coast = {};
    const bridge = track.bridge;
    for (let j = 0; j < nz; j++) {
      const z = this.z0 + j * CELL;
      for (let i = 0; i < nx; i++) {
        const x = this.x0 + i * CELL;
        const k = j * nx + i;
        this.#coastInfo(x, z, coast);
        let h = this.#landscape(x, z, coast);
        this.coast[k] = coast.signed;
        this.beach[k] = coast.beach;

        const si = idx[k];
        if (si >= 0 && best[k] < SPLAT * SPLAT) {
          const p = track.samples[si];
          const dx = x - p.x, dz = z - p.z;
          const d = dx * p.rx + dz * p.rz;
          const along = clamp(dx * p.fx + dz * p.fz, -1.5, 1.5);
          const side = d >= 0 ? 1 : -1;
          const ad = Math.abs(d);
          const e = ad - (p.halfW + CORRIDOR);
          const road = p.y - clamp(d, -p.halfW, p.halfW) * p.tanBank + along * p.grade;
          this.edgeDist[k] = Math.sqrt(best[k]) - p.halfW;
          this.roadS[k] = p.s;
          this.roadSide[k] = side;
          // the first metres of each end stay at road level: they are the abutments
          if (bridge && track.inRange(p.s, bridge.s0 + 5, bridge.s1 - 5)) {
            if (e < 1.5) h = Math.min(h, road - 1.6);
          } else if (e <= 0) {
            h = road - 0.05;
          } else {
            const w = side > 0 ? this.embankR[si] : this.embankL[si];
            let target = h;
            const rr = side > 0 ? this.rockRise[si] : 0;
            if (rr > 0.05) {
              const crag = (this.detail.fbm(x / 6.5, z / 6.5, 3) - 0.5) * 3.4;
              target = lerp(Math.max(h, road + rr + crag), h, smoothstep(15, 34, e));
            }
            h = lerp(road - 0.05, target, smoothstep(0, w, e));
          }
        }
        // the mirador's view: lower whatever hides the shore, well clear of any road
        h = lerp(h, this.#vistaCut(x, z, h), smoothstep(4, 9, this.edgeDist[k]));
        this.h[k] = h;
      }
    }
  }
}

function coastSegments(points) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    const [ax, az, type] = points[i];
    const [bx, bz] = points[(i + 1) % points.length];
    const dx = bx - ax, dz = bz - az;
    out.push({ ax, az, bx, bz, dx, dz, len2: dx * dx + dz * dz || 1, beach: type === 'beach' });
  }
  return out;
}
