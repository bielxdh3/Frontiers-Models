// Accumulates hand-built geometry for the architecture material. Every vertex
// carries its surface (texture layer, roughness, metalness, kind), a tint and
// a night glow; UVs are world-space planar projections in metres, so adjacent
// coplanar quads tile seamlessly.
import * as THREE from 'three';
import { textStrokes } from '../core/glyphs.js';

export const KIND = { SURFACE: 0, GLASS: 1, FLAT: 2, LAMP: 3, WINDOW: 4 };
const NO_GRIME = -1e4;

export class MeshBuilder {
  constructor() {
    this.pos = []; this.nor = []; this.uv = []; this.col = []; this.surf = []; this.glw = []; this.index = [];
    this.matrix = new THREE.Matrix4();
    this.stack = [];
    this.layer = -1; this.color = [1, 1, 1]; this.rough = 0.8; this.metal = 0; this.kind = KIND.FLAT;
    this.light = [0, 0, 0];
    this.groundY = NO_GRIME;
    this.planar = null; // optional fixed UV frame for curved surfaces
  }

  get vertexCount() { return this.pos.length / 3; }

  // ------------------------------------------------------------------ state
  /** Textured surface. `color` is a linear RGB triple or a hex number. */
  paint(layer, color = 0xffffff, rough = 1, metal = 0, kind = KIND.SURFACE) {
    this.layer = layer; this.color = rgb(color); this.rough = rough; this.metal = metal; this.kind = kind;
    this.light = [0, 0, 0];
    return this;
  }
  /** Untextured paint, metal or fabric. */
  flat(color, rough = 0.6, metal = 0) { return this.paint(-1, color, rough, metal, KIND.FLAT); }
  /** Emissive radiance this surface gains at night (kept until the next paint). */
  glow(color, intensity) {
    const c = rgb(color);
    this.light = [c[0] * intensity, c[1] * intensity, c[2] * intensity];
    return this;
  }
  /** Ground height for the grime band on walls (null = none). */
  ground(y) { this.groundY = y ?? NO_GRIME; return this; }

  // ------------------------------------------------------------------ transform
  push(matrix) {
    this.stack.push(this.matrix.clone());
    this.matrix.multiply(matrix);
    return this;
  }
  at(x, y, z, ry = 0) {
    return this.push(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
  }
  pop() { this.matrix.copy(this.stack.pop()); return this; }

  point(p) {
    const e = this.matrix.elements;
    return [
      e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12],
      e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13],
      e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]
    ];
  }
  direction(n) {
    const e = this.matrix.elements;
    const x = e[0] * n[0] + e[4] * n[1] + e[8] * n[2];
    const y = e[1] * n[0] + e[5] * n[1] + e[9] * n[2];
    const z = e[2] * n[0] + e[6] * n[1] + e[10] * n[2];
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  }

  // ------------------------------------------------------------------ primitives
  vertex(p, n, u, v) {
    this.pos.push(p[0], p[1], p[2]);
    this.nor.push(n[0], n[1], n[2]);
    this.uv.push(u, v);
    this.col.push(this.color[0], this.color[1], this.color[2]);
    this.surf.push(this.layer, this.rough, this.metal, this.kind);
    this.glw.push(this.light[0], this.light[1], this.light[2], this.groundY);
    return this.vertexCount - 1;
  }

  /** Planar UV in metres on the plane with world normal n. */
  project(p, n) {
    let tx = n[2], tz = -n[0];
    const l = Math.hypot(tx, tz);
    if (l < 0.05) { tx = 1; tz = 0; } else { tx /= l; tz /= l; }
    // bitangent = n x t
    const bx = n[1] * tz, by = n[2] * tx - n[0] * tz, bz = -n[1] * tx;
    return [p[0] * tx + p[2] * tz, p[0] * bx + p[1] * by + p[2] * bz];
  }

  /** Quad a-b-c-d counter-clockwise seen from the front; local coordinates. */
  quad(a, b, c, d) {
    const A = this.point(a), B = this.point(b), C = this.point(c), D = this.point(d);
    const n = faceNormal(A, B, C, D);
    const i = [A, B, C, D].map((p) => { const [u, v] = this.project(p, n); return this.vertex(p, n, u, v); });
    this.index.push(i[0], i[1], i[2], i[0], i[2], i[3]);
    return this;
  }

  /** Quad with its own UVs (metres), e.g. along a curved band. */
  quadUV(a, b, c, d, uvs) {
    const A = this.point(a), B = this.point(b), C = this.point(c), D = this.point(d);
    const n = faceNormal(A, B, C, D);
    const i = [A, B, C, D].map((p, k) => this.vertex(p, n, uvs[k][0], uvs[k][1]));
    this.index.push(i[0], i[1], i[2], i[0], i[2], i[3]);
    return this;
  }

  tri(a, b, c) {
    const A = this.point(a), B = this.point(b), C = this.point(c);
    const n = faceNormal(A, B, C, C);
    const i = [A, B, C].map((p) => { const [u, v] = this.project(p, n); return this.vertex(p, n, u, v); });
    this.index.push(i[0], i[1], i[2]);
    return this;
  }

  /** Axis-aligned box from min to max corner; `skip` lists faces: x X y Y z Z. */
  box(x0, y0, z0, x1, y1, z1, skip = '') {
    if (!skip.includes('Z')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    if (!skip.includes('z')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    if (!skip.includes('X')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    if (!skip.includes('x')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    if (!skip.includes('Y')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    if (!skip.includes('y')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    return this;
  }

  /** Box centred on (cx, cz) with base y0, rotated about its own axis. */
  block(cx, y0, cz, w, h, d, ry = 0, skip = '') {
    this.at(cx, y0, cz, ry);
    this.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, skip);
    return this.pop();
  }

  /** Vertical (tapered) cylinder, smooth sides. */
  cylinder(x, y0, z, r0, r1, h, seg = 8, { capTop = true, capBottom = false } = {}) {
    const slope = (r0 - r1) / h;
    const ring = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a);
      const n = this.direction([c, slope, -s]);
      const u = (i / seg) * Math.PI * 2 * Math.max(r0, r1);
      const lo = this.point([x + c * r0, y0, z - s * r0]), hi = this.point([x + c * r1, y0 + h, z - s * r1]);
      ring.push([this.vertex(lo, n, u, lo[1]), this.vertex(hi, n, u, hi[1])]);
    }
    for (let i = 0; i < seg; i++) {
      const [a0, a1] = ring[i], [b0, b1] = ring[i + 1];
      this.index.push(a0, b0, b1, a0, b1, a1);
    }
    const cap = (y, r, up) => {
      const pts = [];
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        pts.push([x + Math.cos(a) * r, y, z - Math.sin(a) * r]);
      }
      for (let i = 1; i < seg - 1; i++) {
        if (up) this.tri(pts[0], pts[i], pts[i + 1]); else this.tri(pts[0], pts[i + 1], pts[i]);
      }
    };
    if (capTop && r1 > 0) cap(y0 + h, r1, true);
    if (capBottom && r0 > 0) cap(y0, r0, false);
    return this;
  }

  /** Smooth tube along local points with per-point radii (branches, pipes). */
  tube(points, radii, seg = 6, { capEnd = false, uScale = 1 } = {}) {
    const P = points.map((p) => new THREE.Vector3(...this.point(p)));
    const scale = new THREE.Vector3().setFromMatrixColumn(this.matrix, 0).length();
    let ref = new THREE.Vector3(1, 0, 0);
    const dir = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
    let prev = null, along = 0;
    for (let k = 0; k < P.length; k++) {
      dir.subVectors(P[Math.min(P.length - 1, k + 1)], P[Math.max(0, k - 1)]).normalize();
      if (Math.abs(dir.dot(ref)) > 0.95) ref = new THREE.Vector3(0, 0, 1);
      side.crossVectors(dir, ref).normalize();
      up.crossVectors(side, dir).normalize();
      // carry this ring's frame forward so consecutive rings do not twist
      ref = up.clone();
      if (k > 0) along += P[k].distanceTo(P[k - 1]);
      const r = (radii[k] ?? radii[radii.length - 1]) * scale;
      const ring = [];
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const nx = side.x * Math.cos(a) + up.x * Math.sin(a);
        const ny = side.y * Math.cos(a) + up.y * Math.sin(a);
        const nz = side.z * Math.cos(a) + up.z * Math.sin(a);
        ring.push(this.vertex([P[k].x + nx * r, P[k].y + ny * r, P[k].z + nz * r], [nx, ny, nz], (i / seg) * Math.PI * 2 * Math.max(r, 0.08) * uScale, along));
      }
      if (prev) for (let i = 0; i < seg; i++) this.index.push(prev[i], ring[i + 1], prev[i + 1], prev[i], ring[i], ring[i + 1]);
      prev = ring;
    }
    if (capEnd) {
      const k = P.length - 1;
      const n = dir.toArray();
      const centre = this.vertex([P[k].x + n[0] * 0.01, P[k].y + n[1] * 0.01, P[k].z + n[2] * 0.01], n, 0, 0);
      for (let i = 0; i < seg; i++) this.index.push(prev[i], centre, prev[i + 1]);
    }
    return this;
  }

  /** Surface of revolution around the local y axis at (x, z); profile [[r, y], ...]. */
  lathe(x, z, profile, seg = 12) {
    let along = 0;
    for (let k = 0; k < profile.length - 1; k++) {
      const [r0, y0] = profile[k], [r1, y1] = profile[k + 1];
      const len = Math.hypot(r1 - r0, y1 - y0);
      if (len < 1e-5) continue;
      const nr = (y1 - y0) / len, ny = -(r1 - r0) / len;
      const ring = [];
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const c = Math.cos(a), s = Math.sin(a);
        const n = this.direction([c * nr, ny, -s * nr]);
        const u = (i / seg) * Math.PI * 2 * Math.max(r0, r1, 0.1);
        ring.push([
          this.vertex(this.point([x + c * r0, y0, z - s * r0]), n, u, along),
          this.vertex(this.point([x + c * r1, y1, z - s * r1]), n, u, along + len)
        ]);
      }
      for (let i = 0; i < seg; i++) {
        const [a0, a1] = ring[i], [b0, b1] = ring[i + 1];
        this.index.push(a0, b0, b1, a0, b1, a1);
      }
      along += len;
    }
    return this;
  }

  /**
   * Painted lettering on the local XY plane at depth z, facing +z, centred on
   * (x, y); shrinks to fit maxWidth.
   */
  text(str, x, y, z, height, { maxWidth = Infinity, weight = 0.15 } = {}) {
    const { strokes, width } = textStrokes(str);
    const k = Math.min(height / 6, maxWidth / width);
    const w = Math.max(0.6, weight * 6) * k / 2;
    const x0 = x - (width * k) / 2, y0 = y - 3 * k;
    let layer = 0;
    for (const line of strokes) {
      for (let i = 0; i < line.length - 1; i++) {
        const ax = x0 + line[i][0] * k, ay = y0 + line[i][1] * k;
        const bx = x0 + line[i + 1][0] * k, by = y0 + line[i + 1][1] * k;
        const len = Math.hypot(bx - ax, by - ay) || 1e-4;
        const ux = ((bx - ax) / len) * w, uy = ((by - ay) / len) * w;
        // a hair of depth per stroke keeps overlapping joints from flickering
        const zz = z + (layer++ % 7) * 0.0004;
        this.quad(
          [ax - ux + uy, ay - uy - ux, zz], [bx + ux + uy, by + uy - ux, zz],
          [bx + ux - uy, by + uy + ux, zz], [ax - ux - uy, ay - uy + ux, zz]
        );
      }
    }
    return this;
  }

  /** Indexed geometry with every attribute, or null if nothing was added. */
  build() {
    if (!this.index.length) return null;
    const g = new THREE.BufferGeometry();
    // normals, surface and glow are packed; uv and colour need float range
    const normal = new Int8Array(this.vertexCount * 4);
    for (let i = 0; i < this.vertexCount; i++) {
      for (let c = 0; c < 3; c++) normal[i * 4 + c] = Math.round(this.nor[i * 3 + c] * 127);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    // Float16BufferAttribute takes already-encoded half floats
    g.setAttribute('surf', new THREE.Float16BufferAttribute(Uint16Array.from(this.surf, THREE.DataUtils.toHalfFloat), 4));
    g.setAttribute('glow', new THREE.Float16BufferAttribute(Uint16Array.from(this.glw, THREE.DataUtils.toHalfFloat), 4));
    g.setIndex(this.vertexCount > 65535 ? new THREE.Uint32BufferAttribute(this.index, 1) : new THREE.Uint16BufferAttribute(this.index, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

const hexCache = new Map();
export function rgb(color) {
  if (Array.isArray(color)) return color;
  let c = hexCache.get(color);
  if (!c) {
    const t = new THREE.Color(color);
    c = [t.r, t.g, t.b];
    hexCache.set(color, c);
  }
  return c;
}

function faceNormal(a, b, c, d) {
  // Newell's method: stable for skewed quads
  let nx = 0, ny = 0, nz = 0;
  const pts = [a, b, c, d];
  for (let i = 0; i < 4; i++) {
    const p = pts[i], q = pts[(i + 1) % 4];
    nx += (p[1] - q[1]) * (p[2] + q[2]);
    ny += (p[2] - q[2]) * (p[0] + q[0]);
    nz += (p[0] - q[0]) * (p[1] + q[1]);
  }
  const l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}
