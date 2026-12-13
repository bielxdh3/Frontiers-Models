// Terrain render mesh (built from the same heightfield grid the physics samples) + splat/triplanar material.
import * as THREE from 'three';
import { register, patch } from './materials.js';
import { fbm, smoothstep, clamp } from './util.js';

export function terrainMaterial(assets) {
  const L = { sand: assets.set('coast_sand_01'), dirt: assets.set('rocky_terrain_02'), grass: assets.set('sparse_grass'), forest: assets.set('forest_ground_04'), rock: assets.set('rock_face_03') };
  const m = new THREE.MeshStandardMaterial({ map: L.sand.map, normalMap: L.sand.normalMap, roughness: 1, metalness: 0, envMapIntensity: 0.55 });
  m.userData.pbrSet = 'terrain-splat'; m.userData.layers = L; m.userData.triplanar = true; m.name = 'terrain';
  const U = { tDirt: { value: L.dirt.map }, tGrass: { value: L.grass.map }, tForest: { value: L.forest.map }, tRock: { value: L.rock.map }, nDirt: { value: L.dirt.normalMap }, nGrass: { value: L.grass.normalMap }, nForest: { value: L.forest.normalMap }, nRock: { value: L.rock.normalMap } };
  patch(m, 'terrain', sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW; varying vec4 vW; varying vec3 vWPos; varying vec3 vWNrm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = aW; vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vWNrm = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tDirt, tGrass, tForest, tRock, nDirt, nGrass, nForest, nRock; varying vec4 vW; varying vec3 vWPos; varying vec3 vWNrm;
      vec3 terrNrmW; float terrRough;
      vec3 macroMix(sampler2D t, vec2 uv) { vec3 a = texture2D(t, uv).rgb; vec3 b = texture2D(t, uv * 0.137 + 0.31).rgb; return a * (0.55 + 0.9 * b / (dot(b, vec3(0.333)) + 0.25) * 0.5); }
      vec2 nxy(sampler2D t, vec2 uv) { return texture2D(t, uv).xy * 2.0 - 1.0; }`)
      .replace('#include <map_fragment>', `
        vec3 Nw = normalize(vWNrm); float slope = 1.0 - Nw.y;
        float rockW = smoothstep(0.20, 0.40, slope + (vW.y - 0.5) * 0.06);
        vec2 uv = vWPos.xz;
        vec4 w = vW; w /= max(1e-4, w.x + w.y + w.z + w.w);
        vec3 alb = macroMix(map, uv / 4.5) * w.x + macroMix(tDirt, uv / 6.0) * w.y + macroMix(tGrass, uv / 5.0) * w.z * vec3(0.92, 0.9, 0.72) + macroMix(tForest, uv / 5.0) * w.w;
        vec2 nf = nxy(normalMap, uv / 4.5) * w.x + nxy(nDirt, uv / 6.0) * w.y + nxy(nGrass, uv / 5.0) * w.z + nxy(nForest, uv / 5.0) * w.w;
        vec3 nFlat = normalize(Nw + vec3(nf.x, 0.0, nf.y) * 0.9);
        // triplanar rock on steep faces (no stretched UVs on cliffs)
        vec3 bw = pow(abs(Nw), vec3(5.0)); bw /= (bw.x + bw.y + bw.z);
        float rs = 1.0 / 9.0;
        vec3 rx = macroMix(tRock, vWPos.zy * rs), ry = macroMix(tRock, vWPos.xz * rs), rz = macroMix(tRock, vWPos.xy * rs);
        vec3 rockAlb = rx * bw.x + ry * bw.y + rz * bw.z;
        vec2 tx = nxy(nRock, vWPos.zy * rs), ty = nxy(nRock, vWPos.xz * rs), tz = nxy(nRock, vWPos.xy * rs);
        vec3 nRockW = normalize(Nw + (vec3(0.0, tx.y, tx.x) * bw.x + vec3(ty.x, 0.0, ty.y) * bw.y + vec3(tz.x, tz.y, 0.0) * bw.z) * 1.3);
        alb = mix(alb, rockAlb * vec3(1.06, 0.98, 0.9), rockW); terrNrmW = normalize(mix(nFlat, nRockW, rockW));
        terrRough = mix(mix(0.93, 0.86, w.x), 0.82, rockW);
        // wet sand band at the waterline + submerged darkening
        float wet = (1.0 - smoothstep(0.15, 1.25, vWPos.y)) * (1.0 - rockW * 0.5);
        alb *= mix(1.0, 0.52, wet); terrRough = mix(terrRough, 0.28, wet * 0.85);
        diffuseColor.rgb *= alb;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = terrRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(terrNrmW, 0.0)).xyz);');
  });
  return register(m);
}

export function buildTerrain(H, mat, scene) {
  const group = new THREE.Group(); group.name = 'terrain';
  const CH = 64; const { nx, nz, x0, z0, cell } = H; let tris = 0;
  const nrm = (ix, iz) => { const a = H.h[iz * nx + Math.max(0, ix - 1)], b = H.h[iz * nx + Math.min(nx - 1, ix + 1)], c = H.h[Math.max(0, iz - 1) * nx + ix], d = H.h[Math.min(nz - 1, iz + 1) * nx + ix]; const l = Math.hypot(a - b, 2 * cell, c - d); return [(a - b) / l, 2 * cell / l, (c - d) / l]; };
  for (let cz = 0; cz < nz - 1; cz += CH) for (let cx = 0; cx < nx - 1; cx += CH) {
    const w = Math.min(CH, nx - 1 - cx), h = Math.min(CH, nz - 1 - cz); const n = (w + 1) * (h + 1);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), aw = new Uint8Array(n * 4); const idx = new Uint32Array(w * h * 6); let k = 0;
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const ix = cx + i, iz = cz + j, g = iz * nx + ix; pos[k * 3] = x0 + ix * cell; pos[k * 3 + 1] = H.h[g]; pos[k * 3 + 2] = z0 + iz * cell; const q = nrm(ix, iz); nor[k * 3] = q[0]; nor[k * 3 + 1] = q[1]; nor[k * 3 + 2] = q[2]; uv[k * 2] = pos[k * 3] / 5; uv[k * 2 + 1] = pos[k * 3 + 2] / 5; aw[k * 4] = H.wSand[g]; aw[k * 4 + 1] = H.wDirt[g]; aw[k * 4 + 2] = H.wGrass[g]; aw[k * 4 + 3] = H.wForest[g]; k++; }
    k = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + 1, c = a + w + 1, d = c + 1; idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aW', new THREE.BufferAttribute(aw, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; { let lo = 1e9, hi = -1e9; for (let q = 1; q < pos.length; q += 3) { if (pos[q] < lo) lo = pos[q]; if (pos[q] > hi) hi = pos[q]; } mesh.castShadow = hi - lo > 5; /* flat chunks cast nothing visible */ } mesh.matrixAutoUpdate = false; group.add(mesh); tris += idx.length / 3;
  }
  // far backdrop ring (coarse) generated from the same natural() function
  const FC = 32, R = 2600; const fx0 = Math.floor((x0 - R) / FC) * FC, fz0 = Math.floor((z0 - R) / FC) * FC, fnx = Math.ceil((H.x1 + R - fx0) / FC) + 1, fnz = Math.ceil((H.z1 + R - fz0) / FC) + 1;
  const seed = 77; const P = [], Nn = [], UV = [], W = [], I = []; const hh = new Float32Array(fnx * fnz);
  const farH = (px, pz) => { const dOut = Math.max(x0 - px, px - H.x1, z0 - pz, pz - H.z1, 0); const c = H.coastDist(px, pz); let y = H.natural(px, pz); if (c > 0) y += smoothstep(0, 1400, dOut) * smoothstep(60, 500, c) * (150 * (fbm(px / 900, pz / 900, 4, seed) * 0.5 + 0.5) + 240 * Math.max(0, fbm(px / 1700, pz / 1700, 3, seed + 3))); return y; };
  for (let j = 0; j < fnz; j++) for (let i = 0; i < fnx; i++) { const px = fx0 + i * FC, pz = fz0 + j * FC; const inside = px > x0 && px < H.x1 && pz > z0 && pz < H.z1; hh[j * fnx + i] = inside ? H.heightAt(px, pz) - 2.5 : farH(px, pz); }
  for (let j = 0; j < fnz; j++) for (let i = 0; i < fnx; i++) { const px = fx0 + i * FC, pz = fz0 + j * FC; const y = hh[j * fnx + i]; P.push(px, y, pz); const a = hh[j * fnx + Math.max(0, i - 1)], b = hh[j * fnx + Math.min(fnx - 1, i + 1)], c = hh[Math.max(0, j - 1) * fnx + i], d = hh[Math.min(fnz - 1, j + 1) * fnx + i]; const l = Math.hypot(a - b, 2 * FC, c - d); Nn.push((a - b) / l, 2 * FC / l, (c - d) / l); UV.push(px / 5, pz / 5); const cd = H.coastDist(px, pz); const sand = clamp(1 - smoothstep(30, 90, cd), 0, 1) * (1 - smoothstep(4, 9, y)); const gr = (1 - sand) * (0.45 + 0.4 * fbm(px / 300, pz / 300, 2, 5)); W.push(255 * sand, 255 * Math.max(0, 1 - sand - gr), 255 * gr * 0.6, 255 * gr * 0.4); }
  for (let j = 0; j < fnz - 1; j++) for (let i = 0; i < fnx - 1; i++) { const px = fx0 + i * FC, pz = fz0 + j * FC; if (px >= x0 + FC && px + FC <= H.x1 - FC && pz >= z0 + FC && pz + FC <= H.z1 - FC) continue; const a = j * fnx + i, b = a + 1, c = a + fnx, d = c + 1; I.push(a, c, b, b, c, d); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); fg.setAttribute('aW', new THREE.BufferAttribute(new Uint8Array(W), 4, true)); fg.setIndex(I); fg.computeBoundingSphere();
  const far = new THREE.Mesh(fg, mat); far.receiveShadow = true; far.matrixAutoUpdate = false; far.name = 'terrain-far'; group.add(far);
  group.userData.triangles = tris + I.length / 3; scene.add(group); return group;
}
