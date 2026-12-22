// Cascaded shadow maps in one depth atlas: three dynamic cascades (0-20, 20-80, 80-250 m) plus a static map of the whole circuit.
// Casters live in their own scene of light-weight proxies that share geometry and matrices with the visible meshes.
import * as THREE from 'three';
import { CSM_ATLAS, U } from './shared.ts';

export interface CasterOpts { maxCascade?: number; minCascade?: number; static?: boolean; geometry?: THREE.BufferGeometry; material?: THREE.Material }
interface Proxy { src: THREE.Mesh; mesh: THREE.Mesh; minC: number; maxC: number; stat: boolean }

export class CSM {
  splits = [20, 80, 250]; count = 3; scene = new THREE.Scene(); cams: THREE.OrthographicCamera[] = []; target: THREE.WebGLRenderTarget; proxies: Proxy[] = []; renderer: THREE.WebGLRenderer; mapSize: number; frame = 0; staticDirty = true; enabled = true; rev: boolean;
  staticBox = { x: 90, z: -150, r: 860 }; private depthMat: THREE.MeshBasicMaterial; private depthDouble: THREE.MeshBasicMaterial; /** instanced casters have materials of their own: sharing one between plain and instanced meshes makes three.js look the program up again at every switch */ private depthInst: THREE.MeshBasicMaterial; private depthInstDouble: THREE.MeshBasicMaterial; private mats: THREE.MeshBasicMaterial[]; drawCalls = 0; private light = new THREE.Vector3(-1, 0.2, 0); /** per cascade: redraw every n-th frame */ every = [1, 1, 2, 1]; /** resolution of the moving cascades */ private res = 1;
  constructor(r: THREE.WebGLRenderer) {
    this.renderer = r; this.mapSize = CSM_ATLAS.size / 2; this.rev = !!r.capabilities.reversedDepthBuffer; const n = CSM_ATLAS.size, d = new THREE.DepthTexture(n, n, THREE.FloatType); d.compareFunction = this.rev ? THREE.GreaterEqualCompare : THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
    this.target = new THREE.WebGLRenderTarget(n, n, { depthTexture: d, depthBuffer: true, format: THREE.RedFormat, type: THREE.UnsignedByteType, generateMipmaps: false }); U.csmMap.value = d; this.scene.matrixWorldAutoUpdate = false; this.scene.matrixAutoUpdate = false;
    for (let i = 0; i < 4; i++) { const c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; this.cams.push(c); }
    this.depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.FrontSide, toneMapped: false }); this.depthDouble = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, toneMapped: false });
    this.depthInst = this.depthMat.clone(); this.depthInstDouble = this.depthDouble.clone(); this.mats = [this.depthMat, this.depthDouble, this.depthInst, this.depthInstDouble];
    for (const m of this.mats) { m.fog = false; m.defines = { NO_AERIAL: '' }; m.onBeforeCompile = s => Object.assign(s.uniforms, U); m.customProgramCacheKey = () => 'csm-depth'; m.polygonOffset = true; m.polygonOffsetFactor = this.rev ? -1.6 : 1.6; m.polygonOffsetUnits = this.rev ? -2 : 2; }
  }
  add(src: THREE.Mesh, o: CasterOpts = {}) {
    const im = src as THREE.InstancedMesh, dbl = (src.material as any)?.side === THREE.DoubleSide, own = im.isInstancedMesh ? (dbl ? this.depthInstDouble : this.depthInst) : dbl ? this.depthDouble : this.depthMat, mat: any = o.material ?? (Array.isArray(src.material) && !o.geometry ? [own] : own), g = o.geometry ?? src.geometry; let m: THREE.Mesh; if (im.isInstancedMesh) { const q = new THREE.InstancedMesh(g, mat, 0); q.instanceMatrix = im.instanceMatrix; q.count = im.count; q.boundingSphere = im.boundingSphere; m = q; } else m = new THREE.Mesh(g, mat);
    m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.matrixWorld = src.matrixWorld; m.frustumCulled = src.frustumCulled; m.userData.src = src; this.scene.add(m); const p = { src, mesh: m, minC: o.minCascade ?? 0, maxC: o.maxCascade ?? 3, stat: o.static ?? false }; this.proxies.push(p); this.staticDirty = true; return p;
  }
  remove(src: THREE.Object3D) { const keep: Proxy[] = []; for (const p of this.proxies) { let q: THREE.Object3D | null = p.src, hit = false; while (q) { if (q === src) { hit = true; break; } q = q.parent; } if (hit) this.scene.remove(p.mesh); else keep.push(p); } this.proxies = keep; }
  private visible(o: THREE.Object3D) { let q: THREE.Object3D | null = o; while (q) { if (!q.visible) return false; q = q.parent; } return true; }
  setQuality(count: number, splits: number[], every: number[], res: number) { this.count = count; this.splits = splits; this.every = every; this.res = res; this.staticDirty = true; }
  setLight(dir: THREE.Vector3) { this.light.copy(dir).normalize(); this.staticDirty = true; }
  private fit(i: number, cx: number, cy: number, cz: number, r: number, back: number) {
    const cam = this.cams[i], n = this.mapSize * (i < 3 ? this.res : 1), kf = n / CSM_ATLAS.size, L = this.light, up = Math.abs(L.y) > 0.95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), z = L.clone(), x = new THREE.Vector3().crossVectors(up, z).normalize(), y = new THREE.Vector3().crossVectors(z, x), texel = 2 * r / (n - 8);
    const c = new THREE.Vector3(cx, cy, cz); let u = c.dot(x), v = c.dot(y); u = Math.round(u / texel) * texel; v = Math.round(v / texel) * texel; const w = c.dot(z); c.set(0, 0, 0).addScaledVector(x, u).addScaledVector(y, v).addScaledVector(z, w); // snapped to texels: no shimmering
    cam.matrixWorld.makeBasis(x, y, z).setPosition(c.x + z.x * back, c.y + z.y * back, c.z + z.z * back); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); const h = texel * n / 2; cam.left = -h; cam.right = h; cam.top = h; cam.bottom = -h; cam.near = 0; cam.far = back + r + 60; (cam as any)._reversedDepth = this.rev; cam.updateProjectionMatrix();
    const qx = (i & 1) * 0.5, qy = (i >> 1) * 0.5, bias = new THREE.Matrix4(); const hk = kf / 2; if (this.rev) bias.set(hk, 0, 0, qx + hk, 0, hk, 0, qy + hk, 0, 0, 1, 0, 0, 0, 0, 1); else bias.set(hk, 0, 0, qx + hk, 0, hk, 0, qy + hk, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    (U.csmMat.value[i] as THREE.Matrix4).copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); const e = 4 / CSM_ATLAS.size; U.csmRect.value[i].set(qx + e, qy + e, qx + kf - e, qy + kf - e); U.csmTexel.value.setComponent(i, texel);
  }
  update(view: THREE.PerspectiveCamera) {
    if (!this.enabled) return; const r = this.renderer, old = r.getRenderTarget(), ac = r.autoClear; this.frame++; r.autoClear = false; U.csmCount.value = this.count; const calls0 = r.info.render.calls; const dir = new THREE.Vector3(), eye = new THREE.Vector3(); view.getWorldDirection(dir); eye.setFromMatrixPosition(view.matrixWorld);
    const tv = Math.tan(view.fov * Math.PI / 360), th = tv * view.aspect, k2 = tv * tv + th * th; let near = 0;
    for (let i = 0; i < this.count; i++) {
      const far = this.splits[i], a = near, skip = this.every[i] > 1 && this.frame % this.every[i] !== 0 && !this.staticDirty; near = far; if (skip) continue;
      const zc = Math.min(far, (a + far) / 2 * (1 + k2)), rad = Math.max(Math.hypot(far * Math.sqrt(k2), far - zc), Math.hypot(a * Math.sqrt(k2), zc - a)); this.fit(i, eye.x + dir.x * zc, eye.y + dir.y * zc, eye.z + dir.z * zc, Math.ceil(rad * 4) / 4, i === 2 ? 520 : 380); this.draw(i, false);
    }
    if (this.staticDirty) { const b = this.staticBox; this.fit(3, b.x, 20, b.z, b.r, 1300); this.draw(3, true); this.staticDirty = false; }
    this.drawCalls = r.info.render.calls - calls0; r.setRenderTarget(old); r.autoClear = ac;
  }
  private draw(i: number, stat: boolean) {
    for (const p of this.proxies) { const im = p.src as THREE.InstancedMesh; p.mesh.visible = i >= p.minC && i <= p.maxC && (!stat || p.stat) && (stat ? true : this.visible(p.src)); if (im.isInstancedMesh) { (p.mesh as THREE.InstancedMesh).count = im.count; (p.mesh as THREE.InstancedMesh).boundingSphere = im.boundingSphere; if (!im.count) p.mesh.visible = false; } }
    for (const m of this.mats) { const k = this.rev ? -1 : 1; m.polygonOffsetFactor = k * (stat ? 5 : 1.6); m.polygonOffsetUnits = k * (stat ? 12 : 2); }
    const S = this.mapSize, n = S * (i < 3 ? this.res : 1), x = (i & 1) * S, y = (i >> 1) * S, t = this.target; t.viewport.set(x, y, n, n); t.scissor.set(x, y, n, n); t.scissorTest = true; const r = this.renderer; r.setRenderTarget(t); r.clear(false, true, false); r.render(this.scene, this.cams[i]);
  }
}
