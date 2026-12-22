// Parametric car surface. Key cross-sections ("stations") along the length are
// splined, with hard breaks where panels meet; wheel wells are cut straight
// into the same surface. Only the right half is described, the left is its mirror.
import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/math.js';

export class Loft {
  /**
   * stations: [{ z, p: [[x, y] × K] }] front (-z) to back.
   * hardZ: station z values with a crease; hardT: ring indices with a sharp
   * edge (split normals); softT: character lines that stay smoothly shaded.
   * wells: [{ z, y, r, inner }] wheel wells; vents with `recess` are scooped in.
   */
  constructor({ stations, hardZ = [], hardT = [], softT = [], wells = [], vents = [] }) {
    this.stations = stations;
    this.hard = new Set(hardZ);
    this.hardT = new Set(hardT);
    this.softT = new Set(softT);
    this.wells = wells;
    this.recesses = vents.filter((v) => v.recess);
    this.K = stations[0].p.length;
    this.zMin = stations[0].z;
    this.zMax = stations[stations.length - 1].z;
    this._cache = new Map();
  }

  /** Control points of the ring at z. */
  ring(z) {
    const key = Math.round(z * 1e5);
    let ring = this._cache.get(key);
    if (ring) return ring;
    const st = this.stations;
    let i = 0;
    while (i < st.length - 2 && st[i + 1].z <= z) i++;
    const a = st[i], b = st[i + 1];
    const h = b.z - a.z;
    const u = clamp((z - a.z) / h, 0, 1);
    const u2 = u * u, u3 = u2 * u;
    const prev = i > 0 && !this.hard.has(a.z) ? st[i - 1] : null;
    const next = i + 2 < st.length && !this.hard.has(b.z) ? st[i + 2] : null;
    ring = [];
    for (let k = 0; k < this.K; k++) {
      const point = [];
      for (let c = 0; c < 2; c++) {
        const p0 = a.p[k][c], p1 = b.p[k][c];
        const slope = (p1 - p0) / h;
        let m0 = prev ? (p1 - prev.p[k][c]) / (b.z - prev.z) : slope;
        let m1 = next ? (next.p[k][c] - p0) / (next.z - a.z) : slope;
        // limit tangents so the surface never overshoots its stations
        if (slope === 0) m0 = m1 = 0;
        else {
          m0 = m0 / slope < 0 ? 0 : Math.abs(m0) > 2.5 * Math.abs(slope) ? 2.5 * slope : m0;
          m1 = m1 / slope < 0 ? 0 : Math.abs(m1) > 2.5 * Math.abs(slope) ? 2.5 * slope : m1;
        }
        point.push((2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * h * m1);
      }
      ring.push(point);
    }
    this._cache.set(key, ring);
    return ring;
  }

  /** Surface of the ring without wells at ring parameter t in [0, K-1]. */
  #raw(ring, t) {
    const last = this.K - 1;
    const i = Math.min(Math.floor(t), last - 1);
    const u = t - i;
    const get = (k) => (k < 0 ? [-ring[1][0], ring[1][1]] : k > last ? [-ring[last - 1][0], ring[last - 1][1]] : ring[k]);
    const p0 = ring[i], p1 = ring[i + 1];
    const u2 = u * u, u3 = u2 * u;
    const out = [0, 0];
    for (let c = 0; c < 2; c++) {
      const chord = p1[c] - p0[c];
      let m0 = this.hardT.has(i) ? chord : (p1[c] - get(i - 1)[c]) / 2;
      let m1 = this.hardT.has(i + 1) ? chord : (get(i + 2)[c] - p0[c]) / 2;
      // a soft crease pinches the spline toward its chord without splitting it
      if (this.softT.has(i)) m0 = (m0 + chord) / 2;
      if (this.softT.has(i + 1)) m1 = (m1 + chord) / 2;
      out[c] = (2 * u3 - 3 * u2 + 1) * p0[c] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1[c] + (u3 - u2) * m1;
    }
    return out;
  }

  wellAt(z) {
    for (const w of this.wells) {
      const dz = z - w.z;
      if (Math.abs(dz) < w.r) return { w, top: w.y + Math.sqrt(w.r * w.r - dz * dz) };
    }
    return null;
  }

  /** Where the body side reaches height y (ring parameter), for arch lips and decals. */
  tAtHeight(z, y, from = 1.6, to = 6) {
    const ring = this.ring(z);
    let lo = from, hi = to;
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      if (this.#raw(ring, mid)[1] < y) lo = mid; else hi = mid;
    }
    return hi;
  }

  /** Point [x, y] of the right half at (z, t), wheel wells and intakes included. */
  xy(z, t) {
    const p = this.#welled(z, t);
    for (const v of this.recesses) {
      const k = (t - v.t0) / (v.t1 - v.t0);
      const u = (z - v.z0) / (v.z1 - v.z0) - v.slant * (k - 0.5);
      if (u <= -0.1 || u >= 1.12 || k <= -0.14 || k >= 1.14) continue;
      // steep leading wall, gentle ramp out at the back: reads as a scoop
      const depth = v.recess * smoothstep(-0.14, 0.1, k) * (1 - smoothstep(0.9, 1.14, k))
        * smoothstep(-0.1, 0.05, u) * (1 - smoothstep(0.62, 1.12, u));
      p[0] -= depth;
    }
    return p;
  }

  #welled(z, t) {
    const ring = this.ring(z);
    const p = this.#raw(ring, t);
    const well = this.wellAt(z);
    if (!well) return p;
    const { w, top } = well;
    const floor = ring[0][1];
    if (top <= floor) return p;
    if (t <= 1) return [Math.min(p[0], w.inner), p[1]];
    // the well only opens the flank: a hood or deck dipping below the arch top stays put
    if (p[1] >= top || t >= 6.5) return p;
    const lip = this.#raw(ring, this.tAtHeight(z, top))[0];
    // the liner slopes down toward the inner wall so it never pokes through a low hood
    const roof = Math.min(top, Math.min(ring[7][1], ring[8][1], ring[9][1], ring[10][1], ring[11][1]) - 0.022);
    if (t <= 2) return [w.inner, lerp(floor, roof, t - 1)];
    if (t <= 3) return [lerp(w.inner, lip, t - 2), lerp(roof, top, t - 2)];
    return [lip, top];
  }

  /** True where a wheel well has pushed the surface away from the plain loft. */
  cut(z, t) {
    if (!this.wellAt(z)) return false;
    const [x, y] = this.#raw(this.ring(z), t), [cx, cy] = this.#welled(z, t);
    return Math.abs(x - cx) > 1e-4 || Math.abs(y - cy) > 1e-4;
  }

  point(z, t, side = 1, out = new THREE.Vector3()) {
    const [x, y] = this.xy(z, t);
    return out.set(x * side, y, z);
  }

  normal(z, t, side = 1, out = new THREE.Vector3()) {
    const e = 0.012, et = 0.04;
    const last = this.K - 1;
    const a = this.point(z, clamp(t - et, 0, last), side), b = this.point(z, clamp(t + et, 0, last), side);
    const c = this.point(Math.max(this.zMin, z - e), t, side), d = this.point(Math.min(this.zMax, z + e), t, side);
    out.crossVectors(b.sub(a), d.sub(c)).normalize();
    if (side < 0) out.negate();
    return out;
  }

  /** Station positions for meshing: even spacing plus every feature edge. */
  samples(extra = [], spacing = 0.06) {
    const list = [this.zMin, this.zMax, ...this.stations.map((s) => s.z), ...extra];
    for (let z = this.zMin; z < this.zMax; z += spacing) list.push(z);
    for (const w of this.wells) {
      for (let a = 0; a <= 180; a += 10) list.push(w.z + w.r * 0.9995 * Math.cos((a * Math.PI) / 180));
      list.push(w.z - w.r - 0.006, w.z + w.r + 0.006);
    }
    list.sort((a, b) => a - b);
    const out = [];
    for (const z of list) {
      if (z < this.zMin - 1e-6 || z > this.zMax + 1e-6) continue;
      if (!out.length || z - out[out.length - 1] > 0.0045) out.push(z);
    }
    return out;
  }

  /** Ring parameters: each control segment subdivided. */
  ringSamples(divisions) {
    const out = [];
    for (let k = 0; k < this.K - 1; k++) for (let i = 0; i < divisions[k]; i++) out.push(k + i / divisions[k]);
    out.push(this.K - 1);
    return out;
  }
}

/** Collects triangles per material, sharing vertices except across creases. */
export class Shell {
  constructor() { this.groups = new Map(); }
  group(name) {
    let g = this.groups.get(name);
    if (!g) this.groups.set(name, (g = { pos: [], index: [], map: new Map() }));
    return g;
  }
  vertex(name, key, p) {
    const g = this.group(name);
    let i = key === null ? undefined : g.map.get(key);
    if (i === undefined) {
      i = g.pos.length / 3;
      g.pos.push(p.x, p.y, p.z);
      if (key !== null) g.map.set(key, i);
    }
    return i;
  }
  tri(name, a, b, c) { this.group(name).index.push(a, b, c); }
  geometries() {
    const out = new Map();
    for (const [name, g] of this.groups) {
      if (!g.index.length) continue;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
      geometry.setIndex(g.index);
      geometry.computeVertexNormals();
      // planar-ish uvs so detail normal maps and merging work
      const uv = new Float32Array((g.pos.length / 3) * 2);
      for (let i = 0; i < g.pos.length / 3; i++) {
        uv[i * 2] = g.pos[i * 3 + 2] + g.pos[i * 3] * 0.5;
        uv[i * 2 + 1] = g.pos[i * 3 + 1] + g.pos[i * 3] * 0.5;
      }
      geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.set(name, geometry);
    }
    return out;
  }
}

/**
 * Skin the loft. classify(zMid, segment) -> material name. `inner` optionally
 * returns a material for an inward-facing copy (cabin trim seen from the seat).
 */
export function skin(loft, shell, { zs, ts, classify, inner = null, innerOffset = 0.022 }) {
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  const emit = (name, i, j, di, dj, side, offset) => {
    const z = zs[i + di], t = ts[j + dj];
    const hardZ = loft.hard.has(z), hardT = loft.hardT.has(t);
    const key = `${i + di}:${j + dj}:${side}:${hardZ ? i : 'z'}:${hardT ? j : 't'}`;
    loft.point(z, t, side, p);
    if (offset) p.addScaledVector(loft.normal(z, t, side, n), -offset);
    return shell.vertex(name, key, p);
  };
  for (let i = 0; i < zs.length - 1; i++) {
    const zMid = (zs[i] + zs[i + 1]) / 2;
    for (let j = 0; j < ts.length - 1; j++) {
      const tMid = (ts[j] + ts[j + 1]) / 2;
      const name = classify(zMid, Math.floor(tMid), tMid, zs[i], zs[i + 1], ts[j], ts[j + 1]);
      const back = inner ? inner(zMid, Math.floor(tMid), name) : null;
      for (const side of [1, -1]) {
        if (name) {
          const A = emit(name, i, j, 0, 0, side), B = emit(name, i, j, 1, 0, side), C = emit(name, i, j, 1, 1, side), D = emit(name, i, j, 0, 1, side);
          if (side > 0) { shell.tri(name, A, D, C); shell.tri(name, A, C, B); }
          else { shell.tri(name, A, C, D); shell.tri(name, A, B, C); }
        }
        if (back) {
          const A = emit(back, i, j, 0, 0, side, innerOffset), B = emit(back, i, j, 1, 0, side, innerOffset), C = emit(back, i, j, 1, 1, side, innerOffset), D = emit(back, i, j, 0, 1, side, innerOffset);
          if (side > 0) { shell.tri(back, A, C, D); shell.tri(back, A, B, C); }
          else { shell.tri(back, A, D, C); shell.tri(back, A, C, B); }
        }
      }
    }
  }
}

/**
 * Close the nose or tail with a rounded crown grown from the end ring. The rim
 * shares its vertices with the skin, so the crown shades as one surface.
 */
export function cap(loft, shell, ts, end, iz, name, bulge = 0.03, classify = null) {
  const z = end < 0 ? loft.zMin : loft.zMax;
  const ring = ts.map((t) => loft.point(z, t, 1));
  const cy = (ring[0].y + ring[ring.length - 1].y) / 2;
  const LEVELS = 6;
  const p = new THREE.Vector3();
  for (let j = 0; j < ts.length - 1; j++) {
    const mat = classify ? classify(ts[j]) : name;
    for (const side of [1, -1]) {
      const vertex = (jj, level) => {
        const k = 1 - level / LEVELS; // 1 on the rim, 0 at the centre
        p.set(ring[jj].x * k * side, cy + (ring[jj].y - cy) * k, z + end * bulge * Math.sqrt(1 - k * k));
        const crease = loft.hardT.has(ts[jj]) ? j : 't';
        const key = level === 0 ? `${iz}:${jj}:${side}:z:${crease}` : level === LEVELS ? `cap${end}` : `cap${end}:${jj}:${level}:${side}:${crease}`;
        return shell.vertex(mat, key, p);
      };
      const flip = (end < 0) === (side > 0);
      const tri = (a, b, c) => (flip ? shell.tri(mat, a, b, c) : shell.tri(mat, a, c, b));
      for (let l = 0; l < LEVELS; l++) {
        const a = vertex(j, l), b = vertex(j + 1, l), am = vertex(j, l + 1);
        tri(am, b, a);
        if (l < LEVELS - 1) tri(am, vertex(j + 1, l + 1), b);
      }
    }
  }
}

/** A conforming patch of the surface (lights, vents, grilles), mirrored. */
export function patch(loft, shell, name, { z0, z1, t0, t1, offset = 0.004, nz = 8, nt = 8, sides = [1, -1], shape = null }) {
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (const side of sides) {
    const ids = [];
    for (let i = 0; i <= nz; i++) {
      const u = i / nz;
      for (let j = 0; j <= nt; j++) {
        const v = j / nt;
        const [su, sv] = shape ? shape(u, v) : [u, v];
        const z = lerp(z0, z1, su), t = lerp(t0, t1, sv);
        loft.point(z, t, side, p).addScaledVector(loft.normal(z, t, side, n), offset);
        ids.push(shell.vertex(name, null, p));
      }
    }
    for (let i = 0; i < nz; i++) {
      for (let j = 0; j < nt; j++) {
        const A = ids[i * (nt + 1) + j], B = ids[(i + 1) * (nt + 1) + j], C = ids[(i + 1) * (nt + 1) + j + 1], D = ids[i * (nt + 1) + j + 1];
        if ((side > 0) === (z1 > z0) === (t1 > t0)) { shell.tri(name, A, D, C); shell.tri(name, A, C, B); }
        else { shell.tri(name, A, C, D); shell.tri(name, A, B, C); }
      }
    }
  }
}

/** A thin ribbon lying on the surface through (z, t) knots: panel gaps, frames. */
export function seam(loft, shell, name, knots, { width = 0.008, offset = 0.0025, sides = [1, -1], steps = 14 } = {}) {
  const points = [];
  for (let k = 0; k < knots.length - 1; k++) {
    const [z0, t0] = knots[k], [z1, t1] = knots[k + 1];
    for (let i = 0; i < steps; i++) points.push([lerp(z0, z1, i / steps), lerp(t0, t1, i / steps)]);
  }
  points.push(knots[knots.length - 1]);
  const p = new THREE.Vector3(), n = new THREE.Vector3(), dir = new THREE.Vector3(), across = new THREE.Vector3(), next = new THREE.Vector3();
  for (const side of sides) {
    let prev = null;
    for (let i = 0; i < points.length; i++) {
      const [z, t] = points[i];
      loft.point(z, t, side, p);
      loft.normal(z, t, side, n);
      const [za, ta] = points[Math.max(0, i - 1)], [zb, tb] = points[Math.min(points.length - 1, i + 1)];
      loft.point(zb, tb, side, next).sub(loft.point(za, ta, side, dir));
      across.crossVectors(n, next).normalize().multiplyScalar(width / 2);
      p.addScaledVector(n, offset);
      const l = shell.vertex(name, null, dir.copy(p).add(across));
      const r = shell.vertex(name, null, dir.copy(p).sub(across));
      if (prev) { shell.tri(name, prev[0], prev[1], r); shell.tri(name, prev[0], r, l); }
      prev = [l, r];
    }
  }
}
