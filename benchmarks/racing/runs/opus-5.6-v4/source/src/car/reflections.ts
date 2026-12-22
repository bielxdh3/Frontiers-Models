// Live cube map around the player's car: one face per frame, small and mipmapped, so walls, trees and the sea slide over the paint.
import * as THREE from 'three';
import { CAR_CUBE, CUBE_ON, CUBE_POS } from './carMaterials.ts';
const DIRS: [number[], number[]][] = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]];
/** Layer of the things worth seeing in the paint: sky, ground, buildings, tall trees. */
export const REFLECT = 1; const SEEN = /^(sky|terrain|cliff|architecture|asphalt|sidewalk|treeBillboards|part_awning|part_lampGlass|flora_(pine|olive|palm|cypress|holm|oak))$/;
export function markReflected(root: THREE.Object3D) { root.traverse(o => { if (SEEN.test(o.name) || (o as any).isLight) o.layers.enable(REFLECT); }); }
export class Reflections {
  rt: THREE.WebGLCubeRenderTarget; cam = new THREE.PerspectiveCamera(-90, 1, 0.6, 600); face = 0; primed = false; enabled = true; private back: THREE.WebGLCubeRenderTarget; private r: THREE.WebGLRenderer; pos = new THREE.Vector3();
  constructor(r: THREE.WebGLRenderer, size = 256) { this.r = r; const o = { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter } as const; this.rt = new THREE.WebGLCubeRenderTarget(size, o); this.back = new THREE.WebGLCubeRenderTarget(size, o); this.rt.texture.mapping = this.back.texture.mapping = THREE.CubeReflectionMapping; this.cam.matrixAutoUpdate = true; this.cam.layers.set(REFLECT); CAR_CUBE.value = this.rt.texture; }
  /** Draws the next face(s) from the car's position, with the cars themselves hidden, and swaps when a cube is complete. */
  update(scene: THREE.Scene, at: THREE.Vector3, hide: THREE.Object3D[], all = false) {
    if (!this.enabled) { CUBE_ON.value = 0; return; } const r = this.r, old = r.getRenderTarget(), vis = hide.map(h => h.visible); for (const h of hide) h.visible = false; if (this.face === 0) this.pos.copy(at); const n = all || !this.primed ? 6 : 1; if (n === 6) { this.face = 0; this.pos.copy(at); }
    const on = CUBE_ON.value; CUBE_ON.value = 0; for (let k = 0; k < n; k++) { const [d, u] = DIRS[this.face], c = this.cam; c.position.copy(this.pos); c.up.set(u[0], u[1], u[2]); c.lookAt(this.pos.x + d[0], this.pos.y + d[1], this.pos.z + d[2]); c.updateMatrixWorld(); this.back.texture.generateMipmaps = this.face === 5; r.setRenderTarget(this.back, this.face); r.clear(); r.render(scene, c); if (++this.face === 6) { this.face = 0; const t = this.rt; this.rt = this.back; this.back = t; CAR_CUBE.value = this.rt.texture; CUBE_POS.value.copy(this.pos); this.primed = true; } }
    CUBE_ON.value = this.primed ? 1 : on; hide.forEach((h, i) => { h.visible = vis[i]; }); r.setRenderTarget(old);
  }
}
