// Deterministic placement infrastructure: instanced kinds bucketed in spatial cells (culling + distance LOD),
// collider spatial hash, and the rigid-obstacle exclusion rule (>= 3 m beyond the road edge, barriers exempt).
import * as THREE from 'three';
import { clamp } from './util.js';

const CELL = 256, HASH = 16; export const EXCLUSION = 3.0;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
export class Scatter {
  constructor(world, scene) { this.W = world; this.T = world.T; this.scene = scene; this.kinds = new Map(); this.cells = new Map(); this.colliders = []; this.hash = new Map(); this.objects = []; this.rejected = 0; this.meshes = []; this.counts = {}; this.group = new THREE.Group(); this.group.name = 'scatter'; scene.add(this.group); }
  // parts: [{ geometry, material, cast, receive, lod }]  lod: 0 near only, 1 far only, undefined always
  kind(name, parts, { far = 600, lodDist = 150 } = {}) { this.kinds.set(name, { name, parts, far, lodDist }); this.counts[name] = 0; }
  // distance beyond the asphalt edge (negative = on the road). Infinity when far from the track.
  edge(x, z) { const n = this.T.nearest(x, z, 90); if (!n) return { d: 1e3, n: null }; return { d: Math.abs(n.lat) - this.T.hw[n.i], n }; }
  rigidOk(x, z, r) { const e = this.edge(x, z); if (e.d < EXCLUSION + r) return false; if (e.n && this.T.bridge[e.n.i] > 0.01 && e.d < 14) return false; return true; }
  // place one instance. opts: { yaw, scale | [sx,sy,sz], tilt:[rx,rz], color, sink, collider:{r, top} , rigid }
  place(name, x, z, o = {}) {
    const k = this.kinds.get(name); const r = o.collider ? o.collider.r : (o.rigid || 0);
    if ((o.collider || o.rigid) && !this.rigidOk(x, z, r)) { this.rejected++; return false; }
    const y = o.y !== undefined ? o.y : this.W.H.heightAt(x, z) - (o.sink || 0);
    const sc = o.scale === undefined ? 1 : o.scale; if (Array.isArray(sc)) _s.set(sc[0], sc[1], sc[2]); else _s.set(sc, sc, sc);
    _e.set(o.tilt ? o.tilt[0] : 0, o.yaw || 0, o.tilt ? o.tilt[1] : 0, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _m.compose(_p, _q, _s);
    const ck = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let cell = this.cells.get(ck); if (!cell) { cell = { cx: (Math.floor(x / CELL) + 0.5) * CELL, cz: (Math.floor(z / CELL) + 0.5) * CELL, by: new Map(), meshes: [] }; this.cells.set(ck, cell); }
    let arr = cell.by.get(name); if (!arr) { arr = { m: [], c: [] }; cell.by.set(name, arr); } for (let i = 0; i < 16; i++) arr.m.push(_m.elements[i]); if (o.color) { _c.set(o.color); arr.c.push(_c.r, _c.g, _c.b); } else arr.c.push(1, 1, 1);
    this.counts[name]++; if (o.collider) this.collider({ x, z, r: o.collider.r, top: o.collider.top !== undefined ? y + o.collider.top : undefined, kind: name });
    if (o.track !== false && (o.collider || o.rigid || o.ground)) this.objects.push({ kind: name, x, z, y, r: r || 0.3, sink: o.sink || 0 });
    return true;
  }
  collider(c) { // circle {x,z,r} or oriented box {box:true,x,z,hx,hz,yaw}
    if (c.box) { c.c = Math.cos(c.yaw); c.s = Math.sin(c.yaw); c.R = Math.hypot(c.hx, c.hz); } else c.R = c.r;
    this.colliders.push(c); const r = c.R + 1; for (let a = Math.floor((c.x - r) / HASH); a <= Math.floor((c.x + r) / HASH); a++) for (let b = Math.floor((c.z - r) / HASH); b <= Math.floor((c.z + r) / HASH); b++) { const k = a * 4099 + b; let l = this.hash.get(k); if (!l) { l = []; this.hash.set(k, l); } l.push(c); }
  }
  query(x, z, r) { const out = this._out || (this._out = []); out.length = 0; for (let a = Math.floor((x - r) / HASH); a <= Math.floor((x + r) / HASH); a++) for (let b = Math.floor((z - r) / HASH); b <= Math.floor((z + r) / HASH); b++) { const l = this.hash.get(a * 4099 + b); if (l) for (const c of l) if (!out.includes(c)) out.push(c); } return out; }
  blocked(x, z, r) { for (const c of this.query(x, z, r + 2)) { if (c.box) { const dx = x - c.x, dz = z - c.z; const u = dx * c.c + dz * c.s, w = -dx * c.s + dz * c.c; if (Math.abs(u) < c.hx + r && Math.abs(w) < c.hz + r) return true; } else if (Math.hypot(x - c.x, z - c.z) < c.r + r) return true; } return false; }
  build() {
    let inst = 0, tris = 0;
    for (const cell of this.cells.values()) for (const [name, arr] of cell.by) {
      const k = this.kinds.get(name); const n = arr.m.length / 16;
      for (const part of k.parts) {
        const mesh = new THREE.InstancedMesh(part.geometry, part.material, n); mesh.instanceMatrix.array.set(arr.m); mesh.instanceMatrix.needsUpdate = true;
        if (part.tint) { mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(arr.c), 3); }
        mesh.castShadow = part.cast !== false; mesh.receiveShadow = part.receive !== false; if (part.depth) mesh.customDepthMaterial = part.depth; mesh.computeBoundingSphere(); mesh.computeBoundingBox(); mesh.name = 'inst:' + name; mesh.userData = { kind: k, lod: part.lod, far: part.far };
        this.group.add(mesh); cell.meshes.push(mesh); this.meshes.push(mesh); inst += n; tris += n * (part.geometry.index ? part.geometry.index.count / 3 : part.geometry.attributes.position.count / 3);
      }
      cell.by.delete(name);
    }
    this.stats = { instances: inst, instancedTriangles: Math.round(tris), drawGroups: this.meshes.length, colliders: this.colliders.length, rejectedByExclusion: this.rejected, counts: this.counts };
    return this.stats;
  }
  update(cam, lodScale = 1) {
    const px = cam.position.x, pz = cam.position.z;
    for (const cell of this.cells.values()) { const d = Math.max(0, Math.hypot(cell.cx - px, cell.cz - pz) - CELL * 0.71);
      for (const m of cell.meshes) { const k = m.userData.kind, lod = m.userData.lod; const far = Math.min(k.far, m.userData.far || 1e9) * lodScale, ld = k.lodDist * lodScale; m.visible = lod === 0 ? d < ld : (lod === 1 ? d >= ld && d < far : d < far); } }
  }
}
// seeded jittered-grid iteration over a rectangle: calls fn(x, z, rnd) with a per-cell deterministic RNG
export function jitterGrid(x0, z0, x1, z1, step, seed, fn) {
  for (let ix = Math.floor(x0 / step); ix <= Math.ceil(x1 / step); ix++) for (let iz = Math.floor(z0 / step); iz <= Math.ceil(z1 / step); iz++) {
    let h = (ix * 374761393 + iz * 668265263 + seed * 1442695041) | 0; const rnd = () => { h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    rnd(); fn((ix + rnd()) * step, (iz + rnd()) * step, rnd);
  }
}
