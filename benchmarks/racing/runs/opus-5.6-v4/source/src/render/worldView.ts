// Turns the generated world data into three.js meshes.
import * as THREE from 'three';
import { mod, smooth } from '../core/math.ts';
import { RacingLine } from '../race/line.ts';
import { Terrain } from '../world/terrain.ts';
import type { World } from '../world/world.ts';
import { lit } from './shared.ts';
import type { MeshData } from '../world/road.ts';
import type { Chunk } from '../world/batch.ts';
import { archGeometry } from './archMaterial.ts';
import { CSM } from './csm.ts';
import { flagMesh, makePart } from './partMaterials.ts';
import { FloraView } from './floraView.ts';
import { Ground, toGeometry } from './ground.ts';
import { Materials } from './materials.ts';
import { RockView } from './rockView.ts';

export class WorldView {
  world: World; ground: Ground; mats: Materials; csm: CSM; group = new THREE.Group(); terrainMeshes: THREE.Mesh[] = []; line: RacingLine; flora!: FloraView; foliage: { map: THREE.Texture; normalMap: THREE.Texture }; r: THREE.WebGLRenderer; decals: THREE.Texture; signs: THREE.Texture; arch: THREE.Material;
  constructor(world: World, ground: Ground, mats: Materials, csm: CSM, line: RacingLine, foliage: { map: THREE.Texture; normalMap: THREE.Texture }, r: THREE.WebGLRenderer, decals: THREE.Texture, signs: THREE.Texture, arch: THREE.Material) { this.arch = arch; this.decals = decals; this.signs = signs; this.foliage = foliage; this.r = r; this.world = world; this.ground = ground; this.mats = mats; this.csm = csm; this.line = line; this.group.name = 'world'; }
  *build(): Generator<{ p: number; label: string }> {
    this.terrainMeshes = this.ground.buildTerrain(this.world.terrain, this.group); for (const m of this.terrainMeshes) { this.csm.add(m, { maxCascade: 1 }); this.csm.add(m, { static: true, minCascade: 2, geometry: m.userData.half }); } yield { p: 0.4, label: 'Terrain' };
    for (const m of this.world.meshes) { this.addMesh(m); m.pos = m.nor = m.uv = m.idx = []; m.col = m.w0 = m.w1 = undefined; } yield { p: 0.6, label: 'Road' };
    this.rocks = new RockView(this.world.rocks, this.ground.rockUniforms, this.csm, this.world.cliffs); this.group.add(this.rocks.group); this.addStream(); yield { p: 0.7, label: 'Rocks' };
    for (const c of this.world.batch.chunks.values()) { this.addChunk(c); c.pos = c.nor = c.uv = c.col = c.layer = c.grime = c.lit = c.idx = c.fine = []; } if (this.world.side.flags.length) this.group.add(flagMesh(this.world.side.flags)); yield { p: 0.8, label: 'Furniture' };
    this.flora = new FloraView(this.r, this.world.flora, this.foliage, this.mats.maps, this.csm); this.group.add(this.flora.group); yield { p: 0.9, label: 'Foliage' };
  }
  private material(name: string) { const M = this.mats; switch (name) { case 'terrain': return this.ground.terrainMat; case 'asphalt': return this.ground.asphaltMat; case 'kerb': return M.get('concrete', { tint: true, key: 'kerb' }); case 'kerbstone': return M.get('paving', { bright: 1.15, key: 'curb' }); case 'paving': return M.get('paving', { bright: 1.0 }); case 'promenade': return M.get('stoneCream', { bright: 0.9, key: 'prom' }); default: return M.get(name); } }
  addMesh(m: MeshData) {
    const g = toGeometry(m); if (m.mat === 'asphalt') this.roadAttributes(g, m); const mesh = new THREE.Mesh(g, this.material(m.mat)); mesh.name = m.name; mesh.userData.s = m.s0; mesh.matrixAutoUpdate = false; mesh.receiveShadow = true; this.group.add(mesh); return mesh;
  }
  /** The brook in the ravine: dark, shallow, moving water that mirrors the sky. The ground rises through it wherever the bed is higher. */
  private addStream() {
    const S = this.world.stream; if (S.length < 2) return; const P: number[] = [], N: number[] = [], V: number[] = [], I: number[] = []; let last = -9; S.forEach((q, i) => { for (const e of [-1, 1]) { P.push(q.x - q.dz * q.w * e, q.y, q.z + q.dx * q.w * e); N.push(0, 1, 0); V.push(e, q.d); } if (i && q.d - last < 4) { const k = i * 2; I.push(k - 2, k - 1, k, k, k - 1, k + 1); } last = q.d; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(V), 2)); g.setIndex(I); g.computeBoundingSphere(); const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.036, 0.038, 0.026), roughness: 0.10, metalness: 0, side: THREE.DoubleSide }); m.name = 'stream';
    lit(m, { key: 'stream', vert: [['#include <common>', '#include <common>\nvarying vec2 vSt;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvSt = uv;']], frag: [['#include <common>', '#include <common>\nvarying vec2 vSt;'], ['#include <normal_fragment_maps>', 'vec3 wpS = wposFromView( - vViewPosition ); vec2 fl = vec2( vSt.y - uTime * 0.9, vSt.x * 1.6 ); fl += 0.55 * vec2( sin( fl.y * 2.1 + fl.x * 0.7 ), sin( fl.x * 1.3 - uTime * 0.5 ) ); float a1 = fl.x * 2.9 + 1.7 * sin( fl.y * 1.9 + fl.x * 0.37 ), a2 = fl.x * 5.3 - fl.y * 3.1 + 2.1 * sin( fl.x * 0.83 ); float calm = 1.0 / ( 1.0 + length( vViewPosition ) * 0.035 ); vec3 nS = normalize( vec3( ( 0.10 * cos( a1 ) + 0.05 * cos( a2 ) ) * calm, 1.0, ( 0.08 * sin( a1 * 0.7 + fl.y ) + 0.05 * sin( a2 ) ) * calm ) ); normal = normalize( ( viewMatrix * vec4( nS, 0.0 ) ).xyz );']] });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'stream'; mesh.matrixAutoUpdate = false; mesh.receiveShadow = true; this.group.add(mesh);
  }
  /** Merged static parts of one material and one stretch of track. */
  private addChunk(c: Chunk) {
    if (c.mat === 'pbr') { const A = archGeometry(c), mesh = new THREE.Mesh(A.geometry, this.arch); mesh.position.set(A.x, 0, A.z); mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.name = 'architecture'; mesh.userData = { cell: c.cell, coarse: A.coarse, total: A.total }; this.group.add(mesh); this.details.push(mesh); const far = new THREE.BufferGeometry(); far.setAttribute('position', A.geometry.attributes.position); far.setIndex(A.geometry.index); far.boundingSphere = A.geometry.boundingSphere; far.setDrawRange(0, A.coarse); this.csm.add(mesh, { static: true, maxCascade: 0 }); this.csm.add(mesh, { static: true, minCascade: 1, geometry: far }); return; }
    const g = new THREE.BufferGeometry(), n = c.pos.length / 3, cx = c.pos[0], cz = c.pos[2], p = new Float32Array(c.pos), nn = new Int8Array(n * 4), idx = c.idx.concat(c.fine); for (let i = 0; i < p.length; i += 3) { p[i] -= cx; p[i + 2] -= cz; } for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nn[i * 4 + k] = Math.round(c.nor[i * 3 + k] * 127); const m = this.partMaterial(c.mat);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c.uv), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c.col), 3)); if (m.userData.litAttr) g.setAttribute('lit', new THREE.BufferAttribute(new Float32Array(c.lit), 1));
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1)); g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, m); mesh.position.set(cx, 0, cz); mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.name = 'part_' + c.mat; mesh.userData.cell = c.cell; this.group.add(mesh); if (!m.userData.noShadow) this.csm.add(mesh, { static: true });
  }
  rocks!: RockView; details: THREE.Mesh[] = []; detailRange = 150; terrainNear = 55; terrainMid = 230;
  /** Drops louvres, tile ends, railing bars and small furniture of distant stretches. */
  update(cam: THREE.PerspectiveCamera) { const zoom = Math.tan(Math.PI / 6) / Math.tan(cam.fov * Math.PI / 360), C = cam.position; this.ground.updateTerrain(this.terrainMeshes, C, zoom, this.terrainNear, this.terrainMid); this.rocks.update(cam, zoom); for (const m of this.details) { const s = m.geometry.boundingSphere!, d = Math.hypot(s.center.x + m.position.x - C.x, s.center.y - C.y, s.center.z + m.position.z - C.z) - s.radius; m.geometry.setDrawRange(0, d > this.detailRange * zoom ? m.userData.coarse : m.userData.total); } }
  parts = new Map<string, THREE.Material>();
  partMaterial(name: string): THREE.Material { let m = this.parts.get(name); if (!m) this.parts.set(name, (m = makePart(name, this.mats, this.decals, this.signs))); return m; }
  /** Per-vertex road data: half width, racing line, braking zones and what the verges spill onto the asphalt. */
  private roadAttributes(g: THREE.BufferGeometry, m: MeshData) {
    const T = this.world.track, G = this.world.terrain, L = this.line, n = m.pos.length / 3, road = new Float32Array(n * 4), dirt = new Float32Array(n * 4); const uv = m.uv; let ls = -1; const v = [0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < n; i++) {
      const s = mod(uv[i * 2 + 1], T.length); if (s !== ls) { ls = s; const f = T.frame(s); v[0] = f.hw; v[1] = L.offset(s); v[2] = smooth(0.2, 2.2, L.speed(s - 14) - L.speed(s + 14)) ; const lat = L.speed(s) ** 2 * Math.abs(L.curv(s)); void lat;
        for (const [q, side] of [[3, -1], [4, 1]] as const) { const e = G.edgeAt(s, side), near = Math.min(...G.edges.filter(x => x.side === side && (x.type === 'walk' || x.type === 'bridge')).map(x => T.rangeDist(s, x)), 99), open = smooth(-1, 5, near), z1 = T.zoneWeight(s, 'Z1', 70), sand = side < 0 ? z1 : z1 * 0.35; v[q] = (e === 'promenade' ? 0.3 : 1) * sand * (side < 0 ? 1 : open * 0.8 + 0.1); v[q + 2] = open * (1 - sand) * (0.55 + 0.45 * T.zoneWeight(s, 'Z2', 40)); } }
      road.set([v[0], v[1], v[2], 0], i * 4); dirt.set([v[3], v[4], v[5], v[6]], i * 4);
    } g.setAttribute('road', new THREE.BufferAttribute(road, 4)); g.setAttribute('dirt', new THREE.BufferAttribute(dirt, 4));
  }
}
export { Terrain };
