// Terrain: one splat material over eight scanned surfaces (triplanar rock on
// steep faces, wet sand at the waterline) and chunked LOD meshes built from the
// same heightfield the physics uses.
import * as THREE from 'three';
import { saturate, smoothstep, lerp } from '../core/math.js';
import { createNoise2D } from '../core/rng.js';
import { CELL } from '../world/terrain.js';
import { NOISE, addNightLights, addWorldVaryings } from './glsl.js';

export const LAYERS = ['sand_01', 'gravelly_sand', 'sparse_grass', 'forrest_ground_01', 'aerial_grass_rock', 'rock_face_03', 'pavement_02', 'coast_sand_01'];
const TILE = [3.1, 2.3, 2.3, 3.0, 12, 8.5, 3.4, 3.6];
const BUMP = [0.6, 1.0, 1.0, 0.9, 0.7, 1.5, 0.9, 1.0];
const TINT = [[1.5, 1.34, 1.26], [1.0, 1.06, 1.16], [1.55, 1.95, 1.45], [0.95, 0.92, 0.82], [0.92, 1.1, 1.3], [1.55, 1.68, 1.8], [0.98, 0.96, 0.94], [1.12, 1.08, 1.02]];

export function createGroundMaterial(assets, atmosphere, night) {
  const size = assets.low ? 512 : 1024;
  const uniforms = {
    gDiff: { value: assets.array(LAYERS, 'diff', size) },
    gNor: { value: assets.array(LAYERS, 'nor', size) },
    gArm: { value: assets.array(LAYERS, 'arm', 512) },
    gTile: { value: TILE },
    gBump: { value: BUMP },
    gTint: { value: TINT.map((t) => new THREE.Vector3(...t)) },
    time: night.time
  };
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  atmosphere.register(material, (shader) => {
    addWorldVaryings(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 splatA;\nattribute vec4 splatB;\nvarying vec4 vSplatA;\nvarying vec4 vSplatB;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSplatA = splatA;\nvSplatB = splatB;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2DArray gDiff;
        uniform sampler2DArray gNor;
        uniform sampler2DArray gArm;
        uniform float gTile[8];
        uniform float gBump[8];
        uniform vec3 gTint[8];
        uniform float time;
        varying vec4 vSplatA;
        varying vec4 vSplatB;
        ${NOISE}`)
      .replace('#include <map_fragment>', GROUND_FRAGMENT)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gNormalW, 0.0)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gAO;\nreflectedLight.indirectSpecular *= gAO;');
    addNightLights(shader, night, { cars: true });
  }, 'ground');
  material.userData.textureSources = LAYERS.map((id) => `assets/textures/${id}_diff.jpg`);
  material.name = 'ground-splat';
  return material;
}

const GROUND_FRAGMENT = /* glsl */`
  vec3 gPos = vWPos;
  vec3 gN = normalize(vWNormal);
  float macroA = fbm3(gPos.xz * 0.037);
  float macroB = fbm3(gPos.xz * 0.21 + 31.0);
  // MSAA extrapolates varyings past sliver edges; negative weights would cancel
  // the total below and blow single pixels up into bloom-sized fireflies
  vec4 sa = clamp(vSplatA, 0.0, 1.0), sb = clamp(vSplatB, 0.0, 1.0);
  float w[8];
  w[0] = sa.x; w[1] = sa.y; w[2] = sa.z; w[3] = sa.w;
  w[4] = sb.x; w[5] = sb.y; w[6] = sb.z; w[7] = sb.w;
  float total = 1e-4;
  for (int i = 0; i < 8; i++) {
    if (w[i] > 0.001) w[i] = pow(w[i], 1.7) * (0.3 + 1.4 * vnoise(gPos.xz * 0.45 + float(i) * 17.3));
    total += w[i];
  }
  float rockSlope = smoothstep(0.17, 0.4, (1.0 - gN.y) + (macroB - 0.5) * 0.16);
  for (int i = 0; i < 8; i++) w[i] = w[i] / total * (1.0 - rockSlope);
  w[5] += rockSlope;

  vec2 planar = vec2(gPos.x, -gPos.z);
  vec2 ddxP = dFdx(planar), ddyP = dFdy(planar);
  vec3 dpx = dFdx(gPos), dpy = dFdy(gPos);
  float altMix = smoothstep(0.38, 0.62, macroA);
  vec3 albedo = vec3(0.0);
  vec2 nTS = vec2(0.0);
  float gAO = 0.0, gRough = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i == 5 || w[i] < 0.012) continue;
    float t = gTile[i];
    vec2 uv = planar / t;
    vec3 uvw = vec3(uv, float(i));
    vec3 c = textureGrad(gDiff, uvw, ddxP / t, ddyP / t).rgb;
    // a second, rotated and larger sample everywhere keeps the repeat from reading
    mat2 rot = mat2(0.79, 0.61, -0.61, 0.79);
    vec3 uvw2 = vec3(rot * uv * 0.27 + 0.37, float(i));
    vec2 ddx2 = rot * ddxP * 0.27 / t, ddy2 = rot * ddyP * 0.27 / t;
    float blend = 0.28 + altMix * 0.55;
    vec3 c2 = textureGrad(gDiff, uvw2, ddx2, ddy2).rgb;
    albedo += w[i] * mix(c, c2, blend) * gTint[i];
    vec2 n = textureGrad(gNor, uvw, ddxP / t, ddyP / t).xy * 2.0 - 1.0;
    vec2 n2 = textureGrad(gNor, uvw2, ddx2, ddy2).xy * 2.0 - 1.0;
    nTS += w[i] * mix(n, n2 * rot, blend) * gBump[i];
    vec3 arm = textureGrad(gArm, uvw, ddxP / t, ddyP / t).rgb;
    gAO += w[i] * arm.r;
    gRough += w[i] * arm.g;
  }
  vec3 planarN = normalize(vec3(gN.x + nTS.x, gN.y, gN.z - nTS.y));
  vec3 gNormalW = planarN;
  if (w[5] > 0.012) {
    float t = gTile[5];
    vec3 bl = pow(abs(gN), vec3(5.0));
    bl /= (bl.x + bl.y + bl.z);
    vec2 ux = gPos.zy / t, uy = gPos.xz / t, uz = gPos.xy / t;
    vec3 cx = textureGrad(gDiff, vec3(ux, 5.0), dpx.zy / t, dpy.zy / t).rgb;
    vec3 cy = textureGrad(gDiff, vec3(uy, 5.0), dpx.xz / t, dpy.xz / t).rgb;
    vec3 cz = textureGrad(gDiff, vec3(uz, 5.0), dpx.xy / t, dpy.xy / t).rgb;
    vec3 rock = cx * bl.x + cy * bl.y + cz * bl.z;
    // sedimentary banding so tall faces never read as one stretched sheet
    float strata = vnoise(vec2(gPos.y * 0.85 + vnoise(gPos.xz * 0.06) * 4.0, 3.7));
    float big = vnoise(gPos.xz * 0.045 + gPos.y * 0.02);
    rock *= mix(0.72, 1.18, strata) * mix(0.85, 1.14, big);
    vec3 tx = textureGrad(gNor, vec3(ux, 5.0), dpx.zy / t, dpy.zy / t).xyz * 2.0 - 1.0;
    vec3 ty = textureGrad(gNor, vec3(uy, 5.0), dpx.xz / t, dpy.xz / t).xyz * 2.0 - 1.0;
    vec3 tz = textureGrad(gNor, vec3(uz, 5.0), dpx.xy / t, dpy.xy / t).xyz * 2.0 - 1.0;
    tx = vec3(tx.xy * gBump[5] + gN.zy, abs(tx.z) * gN.x);
    ty = vec3(ty.xy * gBump[5] + gN.xz, abs(ty.z) * gN.y);
    tz = vec3(tz.xy * gBump[5] + gN.xy, abs(tz.z) * gN.z);
    vec3 rockN = normalize(tx.zyx * bl.x + ty.xzy * bl.y + tz.xyz * bl.z);
    vec3 arm = textureGrad(gArm, vec3(ux, 5.0), dpx.zy / t, dpy.zy / t).rgb * bl.x
             + textureGrad(gArm, vec3(uy, 5.0), dpx.xz / t, dpy.xz / t).rgb * bl.y
             + textureGrad(gArm, vec3(uz, 5.0), dpx.xy / t, dpy.xy / t).rgb * bl.z;
    albedo += w[5] * rock * gTint[5];
    gNormalW = normalize(mix(planarN, rockN, clamp(w[5], 0.0, 1.0)));
    gAO += w[5] * arm.r;
    gRough += w[5] * arm.g;
  }
  albedo *= mix(0.84, 1.14, macroA);
  albedo *= mix(vec3(1.0), vec3(1.09, 1.02, 0.88), smoothstep(0.42, 0.72, macroB) * 0.6);
  // landscape patches on natural ground: scrub, sun-bleached grass and red soil
  float natural = clamp(w[2] + w[3] + w[4], 0.0, 1.0);
  float region = fbm3(gPos.xz * 0.0093 + 7.0);
  float patches = fbm3(gPos.xz * 0.034 + 53.0) + (macroB - 0.5) * 0.3;
  albedo *= mix(vec3(1.0), vec3(0.5, 0.7, 0.42), smoothstep(0.47, 0.63, patches) * natural);
  albedo *= mix(vec3(1.0), vec3(1.34, 1.22, 0.96), smoothstep(0.53, 0.68, region) * natural);
  albedo *= mix(vec3(1.0), vec3(0.98, 0.7, 0.55), smoothstep(0.46, 0.3, region) * natural * 0.85);
  // grey outcrops where slopes shed their soil
  float outcrop = smoothstep(0.04, 0.13, 1.0 - gN.y) * smoothstep(0.52, 0.68, fbm3(gPos.xz * 0.06 + 11.0)) * natural;
  albedo = mix(albedo, vec3(dot(albedo, vec3(0.3333))) * vec3(1.3, 1.3, 1.34), outcrop * 0.85);
  // waterline: sand darkens and turns glossy where the swash reaches
  float swash = swashLevel(gPos.xz, time);
  float wet = 1.0 - smoothstep(swash + 0.03, swash + 0.2, gPos.y);
  // damp sand left by the last waves: darker than dry, without the mirror sheen
  float damp = 1.0 - smoothstep(0.24, 0.5, gPos.y + (vnoise(gPos.xz * 0.33) - 0.5) * 0.14);
  albedo *= mix(1.0, 0.5, max(wet, damp * 0.82));
  gRough = mix(mix(gRough, 0.58, damp), 0.3, wet);
  gNormalW = normalize(mix(gNormalW, gN, wet * 0.6));
  diffuseColor.rgb = albedo;
`;

// ----------------------------------------------------------------- weights
const noise = createNoise2D('ground-weights');

/**
 * Splat weights [sand, gravel, grass, forest, dry, rock, paving, coastSand].
 * info: { coast, beach, zone, edge (m beyond asphalt), side (+1 right) }.
 */
export function groundWeights(x, z, info, out) {
  out.fill(0);
  const n1 = noise.fbm(x / 26, z / 26, 3);
  const n2 = noise.fbm(x / 9 + 50, z / 9, 2);
  const c = info.coast;
  const shore = smoothstep(42, 26, c);
  const sandy = info.beach * shore;
  const rocky = (1 - info.beach) * smoothstep(17, 5, c);
  const land = saturate(1 - sandy - rocky);
  out[0] = sandy * smoothstep(-1, 6, c);
  out[7] = sandy * (1 - smoothstep(-1, 6, c)) + rocky * 0.35;
  out[5] = rocky * (0.6 + 0.5 * n2);
  const grass = smoothstep(0.42, 0.62, n1);
  switch (info.zone) {
    case 'Z1':
      out[4] += land * (1 - grass) * 0.8;
      out[2] += land * grass;
      break;
    case 'Z2':
      out[4] += land * (1 - grass * 0.5);
      out[2] += land * grass * 0.4;
      out[5] += land * smoothstep(0.58, 0.72, n2) * 0.8;
      break;
    case 'Z3': {
      const town = smoothstep(52, 34, info.edge);
      const garden = smoothstep(0.56, 0.66, n1);
      out[6] += land * town * (1 - garden);
      out[2] += land * (town * garden + (1 - town) * grass);
      out[4] += land * (1 - town) * (1 - grass);
      break;
    }
    default:
      out[3] += land * (0.45 + 0.55 * (1 - grass));
      out[2] += land * grass * 0.6;
      out[4] += land * smoothstep(0.6, 0.75, n2) * 0.5;
  }
  // the strip beside the asphalt
  const t = smoothstep(5.6, 3.0, info.edge);
  if (t > 0) {
    const v = [0, 0, 0, 0, 0, 0, 0, 0];
    const gap = smoothstep(0.35, 0.65, n2);
    if (info.zone === 'Z1') {
      if (info.side < 0) { v[0] = 0.55 + 0.45 * gap; v[1] = 0.45 * (1 - gap); }
      else { v[6] = 0.75; v[1] = 0.25; }
    } else if (info.zone === 'Z2') { v[1] = 1; v[4] = gap * 0.35; }
    else if (info.zone === 'Z3') v[6] = 1;
    else { v[3] = 0.4 + 0.4 * gap; v[1] = 0.55 * (1 - gap); v[2] = 0.15; }
    for (let i = 0; i < 8; i++) out[i] = lerp(out[i], v[i], t);
  }
  return out;
}

/** Zone lookup on a coarse grid for vertices far from the road. */
export function zoneGrid(track) {
  const cell = 40, map = new Map();
  const pts = track.samples.filter((_, i) => i % 6 === 0).map((p) => ({ x: p.x, z: p.z, zone: track.zoneAt(p.s) }));
  return (x, z) => {
    const key = Math.floor(x / cell) * 4096 + Math.floor(z / cell);
    let zone = map.get(key);
    if (zone) return zone;
    const cx = (Math.floor(x / cell) + 0.5) * cell, cz = (Math.floor(z / cell) + 0.5) * cell;
    let best = Infinity;
    for (const p of pts) {
      const d = (p.x - cx) ** 2 + (p.z - cz) ** 2;
      if (d < best) { best = d; zone = p.zone; }
    }
    map.set(key, zone);
    return zone;
  };
}

// ----------------------------------------------------------------- meshes
const CHUNK_CELLS = 32;

export function buildTerrain(world, material, { low = false } = {}) {
  const t = world.terrain;
  const track = world.track;
  const zones = zoneGrid(track);
  const group = new THREE.Group();
  group.name = 'terrain';
  const weights = new Float32Array(8);
  const nxCells = t.nx - 1, nzCells = t.nz - 1;
  for (let j0 = 0; j0 < nzCells; j0 += CHUNK_CELLS) {
    for (let i0 = 0; i0 < nxCells; i0 += CHUNK_CELLS) {
      let minEdge = 1e3, maxH = -1e3;
      for (let j = j0; j <= j0 + CHUNK_CELLS; j++) {
        for (let i = i0; i <= i0 + CHUNK_CELLS; i++) {
          const k = j * t.nx + i;
          if (t.edgeDist[k] < minEdge) minEdge = t.edgeDist[k];
          if (t.h[k] > maxH) maxH = t.h[k];
        }
      }
      if (maxH < -4.5) continue; // open sea: the water surface is opaque here
      const step = low ? (minEdge < 24 ? 1 : minEdge < 100 ? 4 : 8) : (minEdge < 40 ? 1 : minEdge < 130 ? 2 : 4);
      const cols = CHUNK_CELLS / step + 1;
      const pos = [], nor = [], sa = [], sb = [], index = [];
      const vertex = (i, j, drop = 0) => {
        const k = j * t.nx + i;
        const x = t.x0 + i * CELL, z = t.z0 + j * CELL;
        pos.push(x, t.h[k] - drop, z);
        const hx = t.h[j * t.nx + Math.min(t.nx - 1, i + step)] - t.h[j * t.nx + Math.max(0, i - step)];
        const hz = t.h[Math.min(t.nz - 1, j + step) * t.nx + i] - t.h[Math.max(0, j - step) * t.nx + i];
        const ny = 2 * step * CELL;
        const len = Math.hypot(hx, ny, hz);
        nor.push(-hx / len, ny / len, -hz / len);
        const s = t.roadS[k];
        const zone = s >= 0 ? track.zoneAt(s) : zones(x, z);
        groundWeights(x, z, { coast: t.coast[k], beach: t.beach[k], zone, edge: t.edgeDist[k], side: t.roadSide[k] || 1 }, weights);
        sa.push(weights[0], weights[1], weights[2], weights[3]);
        sb.push(weights[4], weights[5], weights[6], weights[7]);
        return pos.length / 3 - 1;
      };
      for (let r = 0; r < cols; r++) for (let c = 0; c < cols; c++) vertex(i0 + c * step, j0 + r * step);
      for (let r = 0; r < cols - 1; r++) {
        for (let c = 0; c < cols - 1; c++) {
          const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
          index.push(a, e, b, a, d, e);
        }
      }
      // skirts hide cracks between levels of detail
      const depth = 1.2 + step * 1.2;
      const edge = (fn) => {
        let prevTop = null, prevLow = null;
        for (let n = 0; n < cols; n++) {
          const [i, j, top] = fn(n);
          const lower = vertex(i, j, depth);
          if (prevTop !== null) index.push(prevTop, prevLow, lower, prevTop, lower, top, prevTop, lower, prevLow, prevTop, top, lower);
          prevTop = top; prevLow = lower;
        }
      };
      edge((n) => [i0 + n * step, j0, n]);
      edge((n) => [i0 + n * step, j0 + CHUNK_CELLS, (cols - 1) * cols + n]);
      edge((n) => [i0, j0 + n * step, n * cols]);
      edge((n) => [i0 + CHUNK_CELLS, j0 + n * step, n * cols + cols - 1]);

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geometry.setAttribute('splatA', new THREE.Float32BufferAttribute(sa, 4));
      geometry.setAttribute('splatB', new THREE.Float32BufferAttribute(sb, 4));
      geometry.setIndex(index);
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry, material);
      mesh.receiveShadow = true;
      mesh.castShadow = minEdge < 90 && maxH > 4;
      mesh.matrixAutoUpdate = false;
      mesh.name = `terrain_${i0 / CHUNK_CELLS}_${j0 / CHUNK_CELLS}`;
      group.add(mesh);
    }
  }
  return group;
}
