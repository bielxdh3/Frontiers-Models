// Ocean: analytic multi-frequency waves, Fresnel reflection of the real sky HDRI
// (plus a marched reflection of the coast), depth colour from the same terrain
// heightfield, and animated swash and rock foam. Reaches the horizon.
import * as THREE from 'three';
import { CELL } from '../world/terrain.js';
import { NOISE } from './glsl.js';

export const MAX_FOAM_ROCKS = 96;
const SEA_LEVEL = 0.09; // the swash mean: open water lies here
const BLOCK = 16;       // terrain cells per side of a sea block (32 m)

function heightTexture(terrain) {
  const data = new Uint16Array(terrain.nx * terrain.nz);
  for (let i = 0; i < data.length; i++) data[i] = THREE.DataUtils.toHalfFloat(terrain.h[i]);
  const t = new THREE.DataTexture(data, terrain.nx, terrain.nz, THREE.RedFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/**
 * Open sea as large quads, plus a grid at terrain resolution along the shore that
 * the vertex shader drapes onto the swash, so the water's edge meets the sand
 * instead of hovering over it on one flat plane.
 */
function seaGeometry(terrain) {
  const { nx, nz, h, x0, z0 } = terrain;
  const position = [], index = [], ids = new Map();
  const vertex = (x, z) => position.push(x, SEA_LEVEL, z) / 3 - 1;
  const face = (a, b, c, d) => index.push(a, d, c, a, c, b); // a b over d c, seen from above
  const node = (i, j) => {
    let v = ids.get(j * nx + i);
    if (v === undefined) ids.set(j * nx + i, (v = vertex(x0 + i * CELL, z0 + j * CELL)));
    return v;
  };
  const cell = (i0, j0, i1, j1) => face(node(i0, j0), node(i1, j0), node(i1, j1), node(i0, j1));
  for (let j0 = 0; j0 < nz - 1; j0 += BLOCK) {
    for (let i0 = 0; i0 < nx - 1; i0 += BLOCK) {
      const i1 = Math.min(nx - 1, i0 + BLOCK), j1 = Math.min(nz - 1, j0 + BLOCK);
      let low = Infinity, high = -Infinity;
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          low = Math.min(low, h[j * nx + i]);
          high = Math.max(high, h[j * nx + i]);
        }
      }
      if (low > 0.35) continue;                            // dry land
      if (high < -0.6) { cell(i0, j0, i1, j1); continue; } // open water: flat, so no seams
      for (let j = j0; j < j1; j++) {
        for (let i = i0; i < i1; i++) {
          const k = j * nx + i;
          if (Math.min(h[k], h[k + 1], h[k + nx], h[k + nx + 1]) <= 0.35) cell(i, j, i + 1, j + 1);
        }
      }
    }
  }
  // out to the horizon beyond the map
  const ax = x0, az = z0, bx = x0 + (nx - 1) * CELL, bz = z0 + (nz - 1) * CELL, far = 7000;
  const quad = (xa, za, xb, zb) => face(vertex(xa, za), vertex(xb, za), vertex(xb, zb), vertex(xa, zb));
  quad(-far, -far, far, az);
  quad(-far, bz, far, far);
  quad(-far, az, ax, bz);
  quad(bx, az, far, bz);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeBoundingSphere();
  return g;
}

const VERTEX = /* glsl */`
  uniform sampler2D heightMap;
  uniform vec4 heightRect;
  uniform vec2 heightTexel;
  uniform float time;
  varying vec3 vWorld;
  ${NOISE}
  #include <fog_pars_vertex>
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    // by the shore the surface rides the swash; offshore it lies at its mean
    vec2 uv = (world.xz - heightRect.xy) * heightRect.zw + heightTexel * 0.5;
    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
      float shore = smoothstep(-0.6, 0.0, textureLod(heightMap, uv, 0.0).r);
      world.y = mix(world.y, swashLevel(world.xz, time), shore);
    }
    vWorld = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const FRAGMENT = /* glsl */`
  #include <common>
  #include <fog_pars_fragment>
  uniform sampler2D heightMap;
  uniform vec4 heightRect;
  uniform vec2 heightTexel;
  uniform sampler2D skyMap;
  uniform float skyIntensity;
  uniform vec3 sunDir;
  uniform vec3 sunLight;
  uniform float glitter;
  uniform vec3 ambient;
  uniform vec3 shallowColor;
  uniform vec3 deepColor;
  uniform float time;
  uniform float coastSteps;
  uniform vec4 rocks[${MAX_FOAM_ROCKS}];
  uniform int rockCount;
  varying vec3 vWorld;
  ${NOISE}

  // bubbly foam lace: bright walls between cells, dark holes inside them
  float bubbles(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    float a = 8.0, b = 8.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 r = g + vec2(hash12(i + g), hash12(i + g + 17.3)) - f;
      float d = dot(r, r);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return 1.0 - smoothstep(0.03, 0.42, sqrt(b) - sqrt(a));
  }

  float bottom(vec2 p) {
    vec2 uv = (p - heightRect.xy) * heightRect.zw + heightTexel * 0.5;
    if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return -16.0;
    return textureLod(heightMap, uv, 0.0).r;
  }

  vec2 noiseGrad(vec2 p) {
    float e = 0.12;
    float a = vnoise(p);
    return vec2(vnoise(p + vec2(e, 0.0)) - a, vnoise(p + vec2(0.0, e)) - a) / e;
  }

  void wave(inout vec2 grad, vec2 p, vec2 dir, float len, float amp) {
    float k = 6.28318 / len;
    float phase = dot(dir, p) * k - time * sqrt(9.81 * k);
    grad += dir * (amp * k * cos(phase));
  }

  // px = metres of sea under one pixel. A wave only a few pixels long is faded
  // out, or the grazing far field breaks into moire stripes
  float keep(float len, float px) { return 1.0 - smoothstep(len * 0.07, len * 0.22, px); }

  vec3 waveNormal(vec2 p, float dist, float px) {
    vec2 grad = vec2(0.0);
    vec2 warp = vec2(vnoise(p * 0.021), vnoise(p * 0.021 + 9.0)) * 9.0;
    float far = 1.0 / (1.0 + dist * 0.0035);
    // swell travels in groups: unbroken crests would rule lines to the horizon
    float set1 = 0.2 + 1.6 * vnoise(p * 0.034 + vec2(time * 0.04, 3.1));
    float set2 = 0.2 + 1.6 * vnoise(p * 0.057 - vec2(time * 0.05, 8.2));
    wave(grad, p + warp, normalize(vec2(0.22, -0.97)), 31.0, 0.2 * set1 * keep(31.0, px));
    wave(grad, p + warp * 0.7, normalize(vec2(-0.45, -0.89)), 17.0, 0.1 * set2 * keep(17.0, px));
    wave(grad, p - warp * 0.4, normalize(vec2(0.71, -0.7)), 9.3, 0.055 * far * keep(9.3, px));
    wave(grad, p + warp * 0.3, normalize(vec2(-0.9, -0.43)), 5.1, 0.028 * far * keep(5.1, px));
    grad += noiseGrad(p * 0.42 + time * vec2(0.55, -0.31)) * 0.085 * far * keep(2.4, px);
    grad += noiseGrad(p * 1.35 - time * vec2(0.4, 0.62)) * 0.05 * far * far * keep(0.75, px);
    return normalize(vec3(-grad.x, 1.0, -grad.y));
  }

  vec2 equirect(vec3 d) {
    return vec2(atan(d.z, d.x) * RECIPROCAL_PI2 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * RECIPROCAL_PI + 0.5);
  }

  void main() {
    vec2 p = vWorld.xz;
    float px = max(length(dFdx(p)), length(dFdy(p)));
    float ground = bottom(p);
    float swash = swashLevel(p, time);
    float depth = swash - ground;
    if (depth < 0.0) discard;
    vec3 toCam = cameraPosition - vWorld;
    float dist = length(toCam);
    vec3 V = toCam / dist;
    vec3 N = waveNormal(p, dist, px);
    float NdV = max(dot(N, V), 0.001);
    // over bright sand in the shallows the bed outshines the mirror, so the reflection fades out
    float fresnel = (0.02 + 0.98 * pow(1.0 - NdV, 5.0)) * mix(0.3, 1.0, smoothstep(0.1, 1.7, depth));

    // wind lanes: long patches where the surface is choppier or calmer
    float lanes = vnoise(vec2(dot(p, vec2(0.96, 0.28)) * 0.006, dot(p, vec2(-0.28, 0.96)) * 0.028) + time * 0.012) * 0.65
      + vnoise(p * vec2(0.031, 0.047) - time * 0.02) * 0.35;
    lanes = mix(vnoise(p * 0.0045 + time * 0.006), lanes, keep(36.0, px));
    // far off, the facets facing the eye tilt the reflection up into bluer sky
    float far = smoothstep(25.0, 420.0, dist);
    vec3 R = reflect(-V, N);
    R.y = max(R.y, 0.015) + far * (0.035 + 0.11 * lanes);
    R = normalize(R);
    vec3 sky = texture2D(skyMap, equirect(R)).rgb * skyIntensity;
    sky = min(sky, vec3(9.0)) * mix(1.0, 0.72 + 0.5 * lanes, far);
    // coast reflection: march the reflected ray over the heightfield
    if (coastSteps > 0.0 && dist < 900.0) {
      float t = 2.0;
      for (int i = 0; i < 20; i++) {
        vec3 q = vWorld + R * t;
        float h = bottom(q.xz);
        if (h > q.y && h > 0.35) {
          vec3 land = mix(vec3(0.11, 0.085, 0.05), vec3(0.05, 0.075, 0.03), vnoise(q.xz * 0.06));
          float fade = smoothstep(900.0, 500.0, dist) * smoothstep(0.35, 1.5, h);
          fade *= smoothstep(0.0, 0.9, h - q.y);
          sky = mix(sky, land * (sunLight * 0.12 + ambient * 1.4), fade * 0.85);
          break;
        }
        t *= 1.23;
      }
    }

    // body colour by depth
    float deepness = 1.0 - exp(-max(depth, 0.0) * 0.34);
    vec3 albedo = mix(shallowColor, deepColor, deepness);
    float lit = max(dot(N, sunDir), 0.0) * 0.55 + 0.45 * max(sunDir.y, 0.0);
    // water absorbs the red of a low sun: keep its own colour from turning brown
    vec3 wet = mix(sunLight, vec3(dot(sunLight, vec3(0.3333))), 0.6);
    vec3 body = albedo * (wet * lit * 0.55 + ambient * 1.5);
    // sunlight scattering through wave crests
    body += albedo * sunLight * 0.12 * pow(max(dot(V, -vec3(sunDir.x, 0.0, sunDir.z)), 0.0), 3.0) * (1.0 - N.y) * 18.0;

    vec3 H = normalize(sunDir + V);
    float NdH = max(dot(N, H), 0.0);
    float glint = pow(NdH, mix(900.0, 240.0, far)) * 11.0 + pow(NdH, mix(130.0, 36.0, far)) * mix(0.3, 0.62, far);
    // sparkle: tiny facets catching the sun, coarser with distance so it never shimmers
    float spark = step(0.62, vnoise(p * mix(2.3, 0.45, far) + time * mix(1.3, 0.5, far)));
    spark = mix(0.3, spark, keep(1.0 / mix(2.3, 0.45, far), px * 0.35));
    glint *= 0.55 + 1.2 * spark * mix(1.0, 0.6 + 0.8 * lanes, far);
    vec3 color = mix(body, sky, fresnel) + sunLight * glint * (0.25 + fresnel) * glitter;

    // foam: swash lip, breaking bands in the shallows, rings around rocks
    float n1 = vnoise(p * 0.9 + vec2(time * 0.21, -time * 0.13));
    float n2 = vnoise(p * 3.1 - vec2(time * 0.34, time * 0.2));
    float lace = smoothstep(0.3, 0.82, n1 * 0.6 + n2 * 0.55);
    if (depth < 2.4 && dist < 130.0) {
      // froth gathers in ragged clumps, speckled with fine bubbles
      vec2 q = p + vec2(n1, n2) * 0.5;
      float clumps = n1 * 0.45 + vnoise(q * 2.6 + time * vec2(0.1, -0.07)) * 0.35 + vnoise(q * 7.9 - time * 0.2) * 0.2;
      float speck = bubbles(q * 6.5 + time * vec2(0.09, 0.05)) * 0.65 + bubbles(q * 14.0 - time * 0.11) * 0.35;
      float froth = smoothstep(0.38, 0.68, clumps) * (0.5 + 0.75 * speck);
      lace = mix(lace, froth, smoothstep(130.0, 60.0, dist));
    }
    float lip = 1.0 - smoothstep(0.02, 0.08 + 0.13 * n1, depth);
    float surf = sin(depth * 7.5 + time * 1.7 + vnoise(p * 0.11) * 7.0);
    float bands = smoothstep(0.72, 0.98, surf) * smoothstep(1.9, 0.25, depth) * lace;
    float foam = max(lip * (0.16 + 0.84 * lace), bands);
    // the leading edge: a ragged line of froth, thick here, broken there
    foam = max(foam, (1.0 - smoothstep(0.004, 0.012 + 0.05 * n2 * n2, depth)) * (0.4 + 0.6 * max(lace, n1)));
    for (int i = 0; i < ${MAX_FOAM_ROCKS}; i++) {
      if (i >= rockCount) break;
      vec2 q = p - rocks[i].xy;
      float d2 = dot(q, q);
      float r = rocks[i].z;
      if (d2 > (r + 3.0) * (r + 3.0)) continue;
      // broken, lopsided rings: a clean circle reads as a decal from above
      float d = sqrt(d2) - r + (vnoise(p * 1.15) - 0.5) * 1.3 + (vnoise(p * 3.1) - 0.5) * 0.45;
      float ring = 1.0 - smoothstep(0.1, 0.55 + 0.9 * n1 + 0.35 * sin(time * 1.4 + float(i)), d);
      float outer = smoothstep(0.85, 1.0, sin(d * 4.0 - time * 2.1 + n1 * 4.0)) * smoothstep(2.8, 0.8, d);
      foam = max(foam, max(ring * (0.2 + 0.8 * lace), outer * lace * 0.8));
    }
    vec3 foamColor = vec3(0.9, 0.93, 0.93) * (sunLight * 0.2 + ambient * 1.6);
    foam = clamp(foam * smoothstep(380.0, 160.0, dist) + foam * 0.3, 0.0, 1.0);
    color = mix(color, foamColor, foam * 0.86);

    // slant path, not just depth: at a grazing angle shallow water already hides its bed
    float path = depth / max(V.y, 0.12);
    float alpha = clamp(smoothstep(0.0, 2.2, path) * 0.86 + 0.14 * smoothstep(0.0, 0.1, depth) + fresnel * 0.6, 0.0, 1.0);
    alpha = max(alpha, foam) * smoothstep(-0.002, 0.016, depth);
    gl_FragColor = vec4(color, alpha);
    #include <fog_fragment>
  }
`;

export function createWater(world, atmosphere, night, { low = false } = {}) {
  const terrain = world.terrain;
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
  atmosphere.addFog(uniforms);
  Object.assign(uniforms, {
    heightMap: { value: heightTexture(terrain) },
    heightRect: { value: new THREE.Vector4(terrain.x0, terrain.z0, 1 / (terrain.nx * CELL), 1 / (terrain.nz * CELL)) },
    heightTexel: { value: new THREE.Vector2(1 / terrain.nx, 1 / terrain.nz) },
    skyMap: { value: null },
    skyIntensity: { value: 1 },
    sunDir: { value: new THREE.Vector3(0, 1, 0) },
    sunLight: { value: new THREE.Color() },
    glitter: { value: 1 },
    ambient: { value: new THREE.Color() },
    shallowColor: { value: new THREE.Color() },
    deepColor: { value: new THREE.Color() },
    coastSteps: { value: low ? 0 : 1 },
    rocks: { value: Array.from({ length: MAX_FOAM_ROCKS }, () => new THREE.Vector4()) },
    rockCount: { value: 0 },
    time: night.time
  });
  const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, fog: true, transparent: true });
  material.name = 'ocean';
  const geometry = seaGeometry(terrain);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'ocean';
  mesh.renderOrder = -1;

  return {
    mesh,
    setRocks(list) {
      const count = Math.min(list.length, MAX_FOAM_ROCKS);
      for (let i = 0; i < count; i++) uniforms.rocks.value[i].set(list[i].x, list[i].z, list[i].r, 0);
      uniforms.rockCount.value = count;
    },
    setMode(name, atm) {
      const night = name === 'night';
      uniforms.skyMap.value = atm.assets.skies[name].texture;
      uniforms.skyIntensity.value = atm.params.background;
      uniforms.sunDir.value.copy(atm.lightDir).lerp(atm.sunDir, 0.6).normalize();
      uniforms.sunLight.value.setHex(atm.params.sunColor).multiplyScalar(atm.params.sunIntensity);
      uniforms.glitter.value = night ? 7 : 1; // the moon is weak: without this its path never reads
      uniforms.ambient.value.setRGB(...(night ? [0.035, 0.055, 0.095] : [0.33, 0.4, 0.52]));
      uniforms.shallowColor.value.setRGB(0.02, 0.36, 0.33);
      uniforms.deepColor.value.setRGB(0.005, 0.05, 0.088);
    }
  };
}
