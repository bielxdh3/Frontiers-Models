// Shared shader pieces: macro-breakup noise, world-space varyings, and the
// night lights that are too numerous to be real light objects (street lamps
// baked into an irradiance map, tail-light glow on the asphalt).
import * as THREE from 'three';

export const NOISE = /* glsl */`
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}
// height of the sea's edge: a slow swash with scallops, shared by water and sand
float swashLevel(vec2 p, float t) {
  return 0.09 + 0.06 * sin(t * 0.8 + vnoise(p * 0.05) * 9.0)
    + (vnoise(p * 0.085 + 3.7) - 0.5) * 0.13                       // beach cusps
    + (vnoise(p * 0.24 + vec2(t * 0.05, 0.0)) - 0.5) * 0.07
    + (vnoise(p * 0.71 - vec2(0.0, t * 0.17)) - 0.5) * 0.025;
}
float fbm3(vec2 p) {
  return vnoise(p) * 0.55 + vnoise(p * 2.17 + 7.1) * 0.3 + vnoise(p * 4.63 + 3.3) * 0.15;
}
`;

const emptyMap = () => {
  const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  t.needsUpdate = true;
  return t;
};

/** Uniforms shared by every surface that receives lamp and tail-light glow. */
export function createNightUniforms() {
  return {
    lampMap: { value: emptyMap() },
    lampRect: { value: new THREE.Vector4(0, 0, 1, 1) },
    lampStrength: { value: 0 },
    tailLights: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
    headLights: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, // xyz, strength
    headDirs: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) },   // dir x, dir z, reach
    time: { value: 0 },
    night: { value: 0 }           // 0 golden hour, 1 night: lit windows, lamps
  };
}

const NIGHT_PARS = /* glsl */`
uniform sampler2D lampMap;
uniform vec4 lampRect;
uniform float lampStrength;
uniform vec4 tailLights[8];
uniform vec4 headLights[6];
uniform vec4 headDirs[6];

// The low-beam pool on the ground. A physical spot grazes the road at a few
// degrees and all but vanishes there, so the pool is drawn as its own term.
vec3 headlightPool(vec3 wp, float up) {
  float sum = 0.0;
  for (int i = 0; i < 6; i++) {
    if (headLights[i].w <= 0.0) continue;
    vec3 d = wp - headLights[i].xyz;
    float f = dot(d.xz, headDirs[i].xy), reach = headDirs[i].z;
    if (f < 0.0 || f > reach || abs(d.y + 0.6) > 1.2 + f * 0.16) continue;
    float l = d.x * headDirs[i].y - d.z * headDirs[i].x;
    float spread = 1.2 + f * 0.17;
    float shape = exp(-(l * l) / (spread * spread)) * smoothstep(0.6, 5.0, f) * (1.0 - smoothstep(0.45, 1.0, f / reach));
    sum += headLights[i].w * shape / (1.0 + f * f / 600.0);
  }
  sum /= 1.0 + 0.4 * sum; // a packed grid stacks six pools: soft knee instead of white-out
  return vec3(1.0, 0.9, 0.74) * sum * smoothstep(0.25, 0.75, up);
}

vec3 nightLight(vec3 wp, vec3 n, bool cars) {
  vec3 sum = vec3(0.0);
  if (lampStrength > 0.0) {
    vec2 uv = (wp.xz + n.xz * 0.8 - lampRect.xy) * lampRect.zw;
    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
      vec4 l = texture2D(lampMap, uv);
      float above = wp.y - l.a * 64.0;
      float fall = above > 0.0 ? 1.0 / (1.0 + 0.09 * above * above) : 1.0;
      // the map is flat: keep a cliff-top lamp off the beach far below
      float below = max(0.0, -above - 7.0);
      fall /= 1.0 + 0.12 * below * below;
      sum += l.rgb * lampStrength * fall * (0.55 + 0.45 * clamp(n.y + 0.4, 0.0, 1.0));
    }
  }
  if (cars) {
    sum += headlightPool(wp, n.y);
    for (int i = 0; i < 8; i++) {
      if (tailLights[i].w <= 0.0) continue;
      vec3 L = tailLights[i].xyz - wp;
      float d2 = dot(L, L);
      if (d2 > 36.0) continue;
      float ndl = max(dot(n, L * inversesqrt(max(d2, 0.01))), 0.0);
      sum += vec3(1.0, 0.045, 0.018) * tailLights[i].w * (0.25 + ndl) / (0.7 + d2) * (1.0 - d2 / 36.0);
    }
  }
  return sum;
}
`;

/** Adds vWPos / vWNormal to a standard material shader. */
export function addWorldVaryings(shader) {
  if (shader.vertexShader.includes('varying vec3 vWPos;')) return;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNormal;')
    .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      {
        vec4 wp = vec4(transformed, 1.0);
        vec3 wn = objectNormal;
        #ifdef USE_BATCHING
          wp = batchingMatrix * wp;
          wn = mat3(batchingMatrix) * wn;
        #endif
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
          wn = mat3(instanceMatrix) * wn;
        #endif
        vWPos = (modelMatrix * wp).xyz;
        vWNormal = normalize(mat3(modelMatrix) * wn);
      }`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNormal;');
}

/** Adds lamp and tail-light glow as albedo-tinted emission. */
export function addNightLights(shader, night, { cars = false } = {}) {
  addWorldVaryings(shader);
  Object.assign(shader.uniforms, { lampMap: night.lampMap, lampRect: night.lampRect, lampStrength: night.lampStrength, tailLights: night.tailLights, headLights: night.headLights, headDirs: night.headDirs });
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', `${NIGHT_PARS}\nvoid main() {`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += nightLight(vWPos, normalize(vWNormal), ${cars}) * diffuseColor.rgb;`);
}
