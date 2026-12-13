// Geometry builder: every mesh in the game (cars, buildings, trees, props, road furniture) is authored in code through this.
import * as THREE from 'three';

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m3 = new THREE.Matrix3();

export class GB {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.idx = []; this.m = new THREE.Matrix4(); this.stack = []; this.col = [1, 1, 1]; this.uvScale = 1; this.useColor = false; this.extra = null; }
  get count() { return this.p.length / 3; }
  push() { this.stack.push(this.m.clone()); return this; }
  pop() { this.m.copy(this.stack.pop()); return this; }
  translate(x, y, z) { this.m.multiply(new THREE.Matrix4().makeTranslation(x, y, z)); return this; }
  rotY(a) { this.m.multiply(new THREE.Matrix4().makeRotationY(a)); return this; }
  rotX(a) { this.m.multiply(new THREE.Matrix4().makeRotationX(a)); return this; }
  rotZ(a) { this.m.multiply(new THREE.Matrix4().makeRotationZ(a)); return this; }
  scale(x, y, z) { this.m.multiply(new THREE.Matrix4().makeScale(x, y, z)); return this; }
  color(r, g, b) { this.col = [r, g, b]; this.useColor = true; return this; }
  vert(x, y, z, nx, ny, nz, u, v) {
    _v.set(x, y, z).applyMatrix4(this.m); _m3.getNormalMatrix(this.m); _n.set(nx, ny, nz).applyMatrix3(_m3).normalize();
    this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z); this.uv.push(u, v); this.c.push(this.col[0], this.col[1], this.col[2]);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) { this.idx.push(a, b, c); }
  quadIdx(a, b, c, d) { this.idx.push(a, b, c, a, c, d); }
  // flat quad from 4 points (counter-clockwise seen from the front). UVs: explicit [u0,v0,u1,v1] or world-planar.
  quad(p0, p1, p2, p3, uv = null) {
    const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], bx = p3[0] - p0[0], by = p3[1] - p0[1], bz = p3[2] - p0[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    let u0, v0, u1, v1;
    if (uv) { [u0, v0, u1, v1] = uv; } else { const w = Math.hypot(ax, ay, az), h = Math.hypot(bx, by, bz); u0 = 0; v0 = 0; u1 = w / this.uvScale; v1 = h / this.uvScale; }
    const a = this.vert(p0[0], p0[1], p0[2], nx, ny, nz, u0, v0), b = this.vert(p1[0], p1[1], p1[2], nx, ny, nz, u1, v0), c = this.vert(p2[0], p2[1], p2[2], nx, ny, nz, u1, v1), d = this.vert(p3[0], p3[1], p3[2], nx, ny, nz, u0, v1);
    this.quadIdx(a, b, c, d); return this;
  }
  // axis-aligned box centred at (cx,cy,cz) in the current transform. faces: string of letters to skip, e.g. 'b' (bottom) 't' 'n'(−z) 's'(+z) 'w'(−x) 'e'(+x)
  box(cx, cy, cz, sx, sy, sz, skip = '', uvOff = [0, 0]) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2; const s = this.uvScale, [uo, vo] = uvOff;
    const f = (p0, p1, p2, p3, w, h, ub = 0) => this.quad(p0, p1, p2, p3, [uo + ub / s, vo + y0 / s * 0, uo + (ub + w) / s, vo + h / s]);
    if (!skip.includes('s')) f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], sx, sy);
    if (!skip.includes('n')) f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], sx, sy, sx + sz);
    if (!skip.includes('e')) f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], sz, sy, sx);
    if (!skip.includes('w')) f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], sz, sy, 2 * sx + sz);
    if (!skip.includes('t')) f([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], sx, sz);
    if (!skip.includes('b')) f([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], sx, sz);
    return this;
  }
  // cylinder / cone / frustum along +Y from y0 to y1
  cyl(cx, cz, y0, y1, r0, r1 = r0, seg = 12, caps = true, uvRep = 1) {
    const base = this.count; const slope = (r0 - r1) / (y1 - y0);
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); const u = i / seg * uvRep;
      this.vert(cx + c * r0, y0, cz + s * r0, c, slope, s, u, y0 / this.uvScale); this.vert(cx + c * r1, y1, cz + s * r1, c, slope, s, u, y1 / this.uvScale); }
    for (let i = 0; i < seg; i++) { const a = base + i * 2; this.idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    if (caps) { if (r1 > 0) this.disc(cx, y1, cz, r1, seg, 1); if (r0 > 0) this.disc(cx, y0, cz, r0, seg, -1); }
    return this;
  }
  disc(cx, y, cz, r, seg = 12, dir = 1) {
    const c0 = this.vert(cx, y, cz, 0, dir, 0, 0.5, 0.5); const b = this.count;
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; this.vert(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, 0, dir, 0, 0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5); }
    for (let i = 0; i < seg; i++) dir > 0 ? this.idx.push(c0, b + i + 1, b + i) : this.idx.push(c0, b + i, b + i + 1);
    return this;
  }
  // smooth UV sphere / ellipsoid
  sphere(cx, cy, cz, rx, ry = rx, rz = rx, seg = 12, rings = 8) {
    const base = this.count;
    for (let j = 0; j <= rings; j++) { const ph = j / rings * Math.PI, sp = Math.sin(ph), cp = Math.cos(ph);
      for (let i = 0; i <= seg; i++) { const th = i / seg * Math.PI * 2; const x = Math.cos(th) * sp, z = Math.sin(th) * sp;
        this.vert(cx + x * rx, cy + cp * ry, cz + z * rz, x / rx, cp / ry, z / rz, i / seg, j / rings); } }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i, b = a + seg + 1; this.idx.push(a, a + 1, b + 1, a, b + 1, b); }
    return this;
  }
  // grid patch from a function f(u,v)->[x,y,z]; smooth normals computed from finite differences. flip reverses winding.
  patch(f, nu, nv, { flip = false, uv = null, uvScaleU = 1, uvScaleV = 1 } = {}) {
    const base = this.count; const P = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
    const at = (i, j) => P[Math.min(nv, Math.max(0, j)) * (nu + 1) + Math.min(nu, Math.max(0, i))];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = at(i, j), a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), d = at(i, j - 1);
      const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; const s = flip ? -1 : 1;
      const tu = uv ? uv(i / nu, j / nv) : [i / nu * uvScaleU, j / nv * uvScaleV];
      this.vert(p[0], p[1], p[2], s * nx / l, s * ny / l, s * nz / l, tu[0], tu[1]);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1; flip ? this.idx.push(a, c, b, a, d, c) : this.idx.push(a, b, c, a, c, d); }
    return this;
  }
  // extrude a 2D profile (array of [x,y], open polyline, x = lateral, y = up) along a 3D path of frames {p:[x,y,z], r:[x,y,z] right, u:[x,y,z] up}
  extrude(profile, frames, { closed = false, vScale = 1, smooth = false } = {}) {
    const np = profile.length; let acc = [0]; for (let i = 1; i < np; i++) acc.push(acc[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
    let dist = 0;
    for (let s = 0; s < np - 1; s++) { // one strip per profile segment (flat shaded across, smooth along)
      const a = profile[s], b = profile[s + 1]; let nx2 = (b[1] - a[1]), ny2 = -(b[0] - a[0]); const l = Math.hypot(nx2, ny2) || 1; nx2 /= l; ny2 /= l;
      const base = this.count; dist = 0;
      for (let k = 0; k < frames.length; k++) { const fr = frames[k]; if (k > 0) { const q = frames[k - 1].p; dist += Math.hypot(fr.p[0] - q[0], fr.p[1] - q[1], fr.p[2] - q[2]); }
        for (const pt of [a, b]) { const x = fr.p[0] + fr.r[0] * pt[0] + fr.u[0] * pt[1], y = fr.p[1] + fr.r[1] * pt[0] + fr.u[1] * pt[1], z = fr.p[2] + fr.r[2] * pt[0] + fr.u[2] * pt[1];
          this.vert(x, y, z, fr.r[0] * nx2 + fr.u[0] * ny2, fr.r[1] * nx2 + fr.u[1] * ny2, fr.r[2] * nx2 + fr.u[2] * ny2, (pt === a ? acc[s] : acc[s + 1]) / this.uvScale, dist / this.uvScale * vScale); } }
      for (let k = 0; k < frames.length - 1; k++) { const i0 = base + k * 2; this.idx.push(i0, i0 + 2, i0 + 3, i0, i0 + 3, i0 + 1); }
    }
    return this;
  }
  merge(g) { const base = this.count; for (const k of ['p', 'n', 'uv', 'c']) for (let i = 0; i < g[k].length; i++) this[k].push(g[k][i]); for (const i of g.idx) this.idx.push(base + i); if (g.useColor) this.useColor = true; return this; }
  build({ color = this.useColor } = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
  get triangles() { return this.idx.length / 3; }
}
