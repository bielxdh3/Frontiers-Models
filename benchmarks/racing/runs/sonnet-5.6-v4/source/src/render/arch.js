// One material for everything built by MeshBuilder: scanned plaster, stone,
// roof tiles, wood and bark in texture arrays, plus flat paint, window glass
// and lamps, chosen per vertex. Night glow and grime live in the same shader.
import * as THREE from 'three';
import { NOISE, addNightLights, addWorldVaryings } from './glsl.js';

export const LAYERS = [
  'white_plaster_02', 'painted_plaster_wall', 'plastered_wall_04', 'red_plaster_weathered',
  'stone_wall', 'rustic_stone_wall_02', 'clay_roof_tiles_02', 'ceramic_roof_01',
  'weathered_brown_planks', 'old_planks_02', 'concrete_wall_003', 'cobblestone_floor_04',
  'pine_bark', 'bark_brown_02', 'palm_tree_bark', 'concrete_floor_worn_001'
];

export const L = Object.freeze({
  whitePlaster: 0, paintedPlaster: 1, plaster: 2, redPlaster: 3, stone: 4, rustic: 5, clayTiles: 6, ceramicTiles: 7,
  planksH: 8, planksV: 9, concrete: 10, cobble: 11, pineBark: 12, bark: 13, palmBark: 14, smooth: 15
});

// metres covered by one texture repeat
const TILE = [2.5, 2.5, 3.0, 2.5, 2.3, 2.4, 2.4, 2.4, 1.5, 1.4, 2.5, 2.0, 1.2, 1.0, 1.0, 2.0];
// plasters and painted woods are normalised to mean 1 so vertex colour is the
// albedo; stone, tiles and bark keep their scanned colour
const GAIN = [4.0, 2.7, 3.9, 1.15, 1.1, 1.35, 1.12, 1.2, 12.0, 11.0, 1.0, 1.15, 1.35, 1.3, 1.1, 10.5];

// Interior mapping: intersect the view ray with a virtual room behind each
// pane, so windows show depth, furniture and shop shelves without geometry.
const ROOM = /* glsl */`
  vec3 roomBehind(vec3 world, float u, float floorY) {
    const vec3 SIZE = vec3(2.6, 2.8, 2.2);
    vec3 V = normalize(world - cameraPosition);
    vec3 N = normalize(cross(dFdx(world), dFdy(world)));
    if (dot(N, V) > 0.0) N = -N;
    vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), N));
    vec3 r = vec3(dot(V, T), V.y, max(-dot(V, N), 0.06));
    float cell = floor(u / SIZE.x);
    vec3 p = vec3(u - cell * SIZE.x, clamp(world.y - floorY, 0.02, SIZE.y - 0.02), 0.0);
    float tx = (r.x > 0.0 ? SIZE.x - p.x : p.x) / max(abs(r.x), 1e-3);
    float ty = (r.y > 0.0 ? SIZE.y - p.y : p.y) / max(abs(r.y), 1e-3);
    float tz = SIZE.z / r.z;
    float t = min(tz, min(tx, ty));
    vec3 h = p + r * t;
    float seed = hash12(vec2(cell, floor(floorY * 2.0)));
    vec3 wall = mix(vec3(0.55, 0.45, 0.33), vec3(0.34, 0.42, 0.47), step(0.55, seed));
    wall = mix(wall, vec3(0.58, 0.36, 0.26), step(0.83, seed));
    vec3 c;
    if (t == ty) c = r.y > 0.0 ? vec3(0.62, 0.58, 0.5) : vec3(0.2, 0.12, 0.08);
    else if (t == tx) c = wall * 0.68;
    else {
      c = wall;
      float row = h.y * 2.3, item = hash12(floor(vec2(h.x * 4.5, row)) + seed * 40.0);
      if (seed > 0.3 && h.y < 2.0) {
        // shelves of goods or books
        vec3 goods = vec3(item, fract(item * 7.3), fract(item * 13.7)) * 0.55 + 0.1;
        c = mix(c, goods, step(0.3, item) * step(0.2, fract(row)) * step(fract(row), 0.78));
        c *= 1.0 - 0.55 * step(0.86, fract(row));
      } else if (abs(h.x - SIZE.x * 0.5) < 0.5 && abs(h.y - 1.55) < 0.34) {
        c = vec3(0.14, 0.1, 0.07) + 0.3 * step(abs(h.x - SIZE.x * 0.5), 0.42) * step(abs(h.y - 1.55), 0.27) * vec3(item, 0.5, 0.45);
      }
    }
    return c * mix(1.0, 0.42, h.z / SIZE.z);
  }
`;

export function createArchMaterial(assets, atmosphere, night, { key = 'arch' } = {}) {
  const size = assets.low ? 512 : 1024;
  const shared = assets.archArrays ||= {
    diff: assets.array(LAYERS, 'diff', size),
    nor: assets.array(LAYERS, 'nor', size),
    arm: assets.array(LAYERS, 'arm', 512)
  };
  const uniforms = {
    aDiff: { value: shared.diff }, aNor: { value: shared.nor }, aArm: { value: shared.arm },
    aTile: { value: TILE }, aGain: { value: GAIN },
    uNight: night.night, time: night.time
  };
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, vertexColors: true });
  material.name = 'architecture';
  atmosphere.register(material, (shader) => {
    addWorldVaryings(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 surf;\nattribute vec4 glow;\nvarying vec4 vSurf;\nvarying vec4 vGlow;\nvarying vec2 vArchUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf;\nvGlow = glow;\nvArchUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2DArray aDiff;
        uniform sampler2DArray aNor;
        uniform sampler2DArray aArm;
        uniform float aTile[16];
        uniform float aGain[16];
        uniform float uNight;
        varying vec4 vSurf;
        varying vec4 vGlow;
        varying vec2 vArchUv;
        ${NOISE}
        ${ROOM}`)
      .replace('#include <map_fragment>', `
        bool textured = vSurf.x > -0.5;
        vec3 room = vec3(0.0);
        float kind = floor(vSurf.w + 0.5);
        // flat paint, metal and fabric take a faint grain from the painted-plaster scan
        bool grain = !textured && kind == 2.0;
        int li = textured ? int(vSurf.x + 0.5) : 1;
        vec2 tuv = vArchUv / (grain ? 1.2 : aTile[li]);
        vec2 ddxT = dFdx(tuv), ddyT = dFdy(tuv);
        vec3 armS = vec3(1.0, 1.0, 0.0);
        vec3 mapN = vec3(0.0, 0.0, 1.0);
        if (textured || grain) {
          vec3 uvw = vec3(tuv, float(li));
          vec3 scan = textureGrad(aDiff, uvw, ddxT, ddyT).rgb * aGain[li];
          mapN = textureGrad(aNor, uvw, ddxT, ddyT).xyz * 2.0 - 1.0;
          if (textured) {
            diffuseColor.rgb *= scan;
            armS = textureGrad(aArm, uvw, ddxT, ddyT).rgb;
            // weathering breaks up the repeat across long walls
            float weather = vnoise(vWPos.xz * 0.34 + vWPos.y * 0.23) * 0.6 + vnoise(vWPos.xz * 1.7 + vWPos.y * 1.3) * 0.4;
            diffuseColor.rgb *= mix(0.86, 1.1, weather);
          } else {
            diffuseColor.rgb *= mix(vec3(1.0), scan, 0.5);
            mapN.xy *= 0.4;
          }
        }
        if (kind == 4.0) room = roomBehind(vWPos, vArchUv.x, vGlow.w);
        if (vGlow.w > -1000.0 && kind < 0.5) {
          float above = vWPos.y - vGlow.w + (vnoise(vec2(vWPos.x + vWPos.z, vWPos.y) * 3.0) - 0.5) * 0.45;
          diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.05, 0.95, above));
        }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = textured ? clamp(armS.g * vSurf.y, 0.05, 1.0) : vSurf.y;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.z;')
      .replace('#include <normal_fragment_maps>', `
        vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
        if (textured || grain) {
          vec3 q1perp = cross(q1, normal), q0perp = cross(normal, q0);
          vec3 T = q1perp * ddxT.x + q0perp * ddyT.x;
          vec3 B = q1perp * ddxT.y + q0perp * ddyT.y;
          float det = max(dot(T, T), dot(B, B));
          float s = det == 0.0 ? 0.0 : inversesqrt(det);
          normal = normalize(T * (mapN.x * s) + B * (mapN.y * s) + normal * max(mapN.z, 0.2));
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (kind == 1.0 || kind == 3.0) totalEmissiveRadiance += vGlow.rgb * (uNight + (kind == 3.0 ? 0.02 : 0.0));
        else if (kind == 4.0) totalEmissiveRadiance += room * mix(vec3(0.24), vGlow.rgb * 1.05 + 0.012, uNight);
        else totalEmissiveRadiance += vGlow.rgb * diffuseColor.rgb * uNight;`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nif (kind == 4.0) material.diffuseColor = vec3(0.0);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= armS.r;');
    addNightLights(shader, night, { cars: true });
  }, key);
  material.userData.textureSources = LAYERS.map((id) => `assets/textures/${id}_diff.jpg`);
  return material;
}
