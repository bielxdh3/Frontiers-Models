// Car materials. Everything that can be shared between the six cars is, with
// per-part colour carried in vertex colours; paint and lamps are per car.
import * as THREE from 'three';
import { saturate } from '../core/math.js';
import { createRng } from '../core/rng.js';

const PAINT_PARS = /* glsl */`
varying vec3 vLocal;
varying vec3 vLocalN;
uniform vec3 baseColor, accentColor;
uniform vec4 layoutA; // door z, door y, roof z, roof y
uniform int pattern;
uniform int carNumber;

float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
// stroke font: x in [-0.5, 0.5], y in [-1, 1], seven segments with an italic lean
float sdDigit(vec2 p, int d) {
  p.x -= p.y * 0.14;
  const float W = 0.34, H = 0.8;
  if (d == 1) return min(sdSeg(p, vec2(0.08, -H), vec2(0.08, H)), sdSeg(p, vec2(0.08, H), vec2(-0.22, H - 0.34)));
  int m = d == 0 ? 63 : d == 2 ? 91 : d == 3 ? 79 : d == 4 ? 102 : d == 5 ? 109 : d == 6 ? 125 : d == 7 ? 7 : d == 8 ? 127 : 111;
  float r = 10.0;
  if ((m & 1) != 0) r = min(r, sdSeg(p, vec2(-W, H), vec2(W, H)));
  if ((m & 2) != 0) r = min(r, sdSeg(p, vec2(W, H), vec2(W, 0.0)));
  if ((m & 4) != 0) r = min(r, sdSeg(p, vec2(W, 0.0), vec2(W, -H)));
  if ((m & 8) != 0) r = min(r, sdSeg(p, vec2(-W, -H), vec2(W, -H)));
  if ((m & 16) != 0) r = min(r, sdSeg(p, vec2(-W, 0.0), vec2(-W, -H)));
  if ((m & 32) != 0) r = min(r, sdSeg(p, vec2(-W, H), vec2(-W, 0.0)));
  if ((m & 64) != 0) r = min(r, sdSeg(p, vec2(-W, 0.0), vec2(W, 0.0)));
  return r;
}
// p in metres around the number centre, h = half height in metres
float sdNumber(vec2 p, float h) {
  vec2 q = p / h;
  float r = sdDigit(carNumber < 10 ? q : q - vec2(0.56, 0.0), carNumber % 10);
  if (carNumber >= 10) r = min(r, sdDigit(q + vec2(0.56, 0.0), carNumber / 10));
  return r;
}
float band(float d, float lo, float hi, float aa) {
  return smoothstep(lo - aa, lo + aa, d) * (1.0 - smoothstep(hi - aa, hi + aa, d));
}
`;

const PAINT_COLOR = /* glsl */`
float graphics = 0.0;
{
  vec3 p = vLocal;
  vec3 n = normalize(vLocalN);
  float ax = abs(p.x);
  float aaX = fwidth(ax) + 1e-5, aaY = fwidth(p.y) + 1e-5, aaZ = fwidth(p.z) + 1e-5;
  float top = smoothstep(0.45, 0.65, n.y);
  float side = smoothstep(0.5, 0.7, abs(n.x));
  vec3 color = baseColor;
  float acc = 0.0;
  if (pattern == 0) {            // twin stripes, nose to tail
    acc = band(ax, 0.075, 0.2, aaX) * max(top, step(p.y, 0.95) * smoothstep(0.3, 0.6, abs(n.z)));
  } else if (pattern == 1) {     // wide spine with pinstripes
    acc = max(1.0 - smoothstep(0.21 - aaX, 0.21 + aaX, ax), band(ax, 0.245, 0.27, aaX)) * top;
  } else if (pattern == 2) {     // rising lower sweep
    float line = 0.34 + 0.13 * smoothstep(-1.4, 1.6, p.z) * 2.0;
    acc = max((1.0 - smoothstep(line - aaY, line + aaY, p.y)) * side, band(p.y, line + 0.035, line + 0.06, aaY) * side);
  } else if (pattern == 3) {     // contrast roof and waist pinstripe
    acc = max(top * smoothstep(0.985, 1.0, p.y) * step(p.z, 1.6), band(p.y, 0.45, 0.485, aaY) * side);
  } else if (pattern == 4) {     // slashes over the rear quarters
    float k = p.z - p.y * 0.85;
    float kk = fwidth(k) + 1e-5;
    acc = (band(k, -0.02, 0.16, kk) + band(k, 0.23, 0.33, kk) + band(k, 0.39, 0.44, kk)) * side;
    acc = max(acc, band(ax, 0.3, 0.34, aaX) * top * (1.0 - smoothstep(-0.75 - aaZ, -0.75 + aaZ, p.z)));
  } else {                       // hood blade and thin gold coachline
    float blade = (1.0 - smoothstep(-aaX, aaX, ax - (0.1 + 0.22 * clamp(-p.z - 0.8, 0.0, 1.4)))) * top * step(p.z, -0.8);
    acc = max(blade, band(p.y, 0.585, 0.6, aaY) * side);
  }
  color = mix(color, accentColor, clamp(acc, 0.0, 1.0));
  graphics = clamp(acc, 0.0, 1.0) * 0.6;

  // door roundels read correctly from both sides, roof number from the chase camera
  vec2 door = vec2((p.z - layoutA.x) * (p.x > 0.0 ? -1.0 : 1.0), p.y - layoutA.y);
  float rd = length(door) - 0.205;
  float aaR = fwidth(rd) + 1e-5;
  float disc = (1.0 - smoothstep(-aaR, aaR, rd)) * side;
  float dn = sdNumber(door, 0.125);
  float aaN = fwidth(dn) + 1e-4;
  float digitSide = (1.0 - smoothstep(0.15 - aaN, 0.15 + aaN, dn)) * disc;
  vec2 roof = vec2(p.x, -(p.z - layoutA.z));
  float rq = max(abs(roof.x) - 0.25, abs(roof.y) - 0.2);
  float aaQ = fwidth(rq) + 1e-5;
  float plate = (1.0 - smoothstep(-aaQ, aaQ, rq)) * top * step(layoutA.w - 0.12, p.y);
  float dr = sdNumber(roof, 0.14);
  float aaM = fwidth(dr) + 1e-4;
  float digitRoof = (1.0 - smoothstep(0.15 - aaM, 0.15 + aaM, dr)) * plate;
  float white = max(disc, plate);
  color = mix(color, vec3(0.86, 0.86, 0.84), white);
  color = mix(color, vec3(0.012), max(digitSide, digitRoof));
  graphics = max(graphics, white);
  diffuseColor.rgb = color;
}
`;

// a bright sky in the clearcoat washes the livery out well before it looks glossier
const PAINT_ENV = 0.9;

// Direct highlights are capped: by night, lacquer and glass would turn the low
// moon and every headlamp into a blown-out dot.
const glints = { value: 8 };
const capGlints = (shader) => {
  shader.uniforms.glintCap = glints;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float glintCap;')
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(glintCap));
      #ifdef USE_CLEARCOAT
        clearcoatSpecularDirect = min(clearcoatSpecularDirect, vec3(glintCap));
      #endif`);
};

function paintMaterial(assets, atmosphere, livery, layout) {
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0.58, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.05,
    normalMap: assets.tiled('paint', 'nor', 0.9), normalScale: new THREE.Vector2(0.035, 0.035)
  });
  const uniforms = {
    baseColor: { value: new THREE.Color(livery.base) },
    accentColor: { value: new THREE.Color(livery.accent) },
    layoutA: { value: new THREE.Vector4(...layout) },
    pattern: { value: livery.pattern },
    carNumber: { value: livery.number }
  };
  material.userData.uniforms = uniforms;
  material.name = 'car-paint';
  atmosphere.register(material, (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocal;\nvarying vec3 vLocalN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vLocal = position;\n  vLocalN = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PAINT_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${PAINT_COLOR}`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = mix(metalnessFactor, 0.05, graphics);');
    capGlints(shader);
  }, 'car-paint');
  return material;
}

/** Tinted glass: the tint fades the background, reflections are added at full strength. */
function glassMaterial(atmosphere) {
  const material = new THREE.MeshPhysicalMaterial({
    color: 0x0a1418, roughness: 0.02, metalness: 0, ior: 2.1, transparent: true, opacity: 0.4,
    depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor
  });
  material.name = 'car-glass';
  atmosphere.register(material, (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float facing = abs(dot(normal, normalize(vViewPosition)));
      float cover = mix(diffuseColor.a, 0.92, pow(1.0 - facing, 3.0));
      gl_FragColor = vec4((totalDiffuse + totalEmissiveRadiance) * cover + totalSpecular, cover);`);
    capGlints(shader);
  }, 'car-glass');
  return material;
}

/** Clear headlamp cover: almost invisible head on, a mirror at grazing angles. */
function lensMaterial(atmosphere) {
  const material = new THREE.MeshPhysicalMaterial({
    color: 0x20262c, roughness: 0.03, metalness: 0, ior: 1.8, transparent: true, opacity: 0.12,
    depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  });
  material.name = 'car-lens';
  atmosphere.register(material, (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor = vec4(totalDiffuse * diffuseColor.a + totalSpecular, diffuseColor.a);');
  }, 'car-lens');
  return material;
}

// A row of LED cells behind the lamp lens: bright cores, dim between. Lamp
// geometry is baked in body space, so the cells follow position.x.
const ledCells = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying float vLed;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vLed = position.x / 0.034;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float vLed;')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float core = abs(fract(vLed) - 0.5) * 2.0;
      float cell = mix(1.45, 0.25, smoothstep(0.35, 0.95, core));
      totalEmissiveRadiance *= mix(cell, 1.03, smoothstep(0.25, 0.7, fwidth(vLed)));`);
};

/** Soft ambient-occlusion pool under each car, shaped like its footprint. */
function contactShadowMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    uniforms: { halfSize: { value: new THREE.Vector2(1, 2.2) } },
    vertexShader: 'varying vec2 vP;\nvoid main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform vec2 halfSize;
      varying vec2 vP;
      void main() {
        vec2 q = abs(vP) - halfSize + 0.42;
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.42;
        float a = 0.62 * (1.0 - smoothstep(-0.5, 0.16, d));
        gl_FragColor = vec4(0.0, 0.0, 0.0, a);
      }`
  });
}

const frac = (x) => x - Math.floor(x);

/**
 * Tread and sidewall relief as a normal map in the tyre lathe's own UV space:
 * one of the 24 pitches around the wheel (u) by the whole profile (v).
 */
function treadNormalTexture() {
  // |y| / half-width at each of the 23 profile points of wheels.js
  const half = [0.82, 0.95, 1.02, 1, 0.93, 0.82, 0.66, 0.4, 0.36, 0.26, 0.22, 0];
  const across = [...half, ...half.slice(0, -1).reverse()];
  const W = 256, H = 512, pitch = 89, profile = 450; // millimetres
  const height = new Float32Array(W * H);
  const cut = (x, width, edge = 0.025) => saturate((width / 2 - Math.abs(x - width / 2)) / edge);
  const rng = createRng('tread');
  for (let j = 0; j < H; j++) {
    const v = (j + 0.5) / H, k = v * (across.length - 1), i = Math.min(across.length - 2, Math.floor(k));
    const a = across[i] + (across[i + 1] - across[i]) * (k - i);
    const onTread = v > 6 / 22 && v < 16 / 22;
    for (let x = 0; x < W; x++) {
      const t = (x + 0.5) / W;
      let h = rng.range(-0.12, 0.12); // rubber grain
      if (onTread) {
        const phase = frac(-t + 0.45 * a);
        if (a > 0.4) h -= 3 * cut(phase, 0.26);
        else if (a > 0.22 && a < 0.4) h -= 2 * cut(a - 0.24, 0.14, 0.02);
        else h -= 1.6 * cut(frac(2 * t - 1.7 * a), 0.09);
      } else {
        const edge = v < 0.5 ? v * 22 : (1 - v) * 22; // profile index from the bead
        h += 1.3 * cut(edge - 0.8, 0.45, 0.12) + 1.0 * cut(edge - 3.1, 0.3, 0.1);
        if (edge > 1.75 && edge < 2.35) h += 0.8 * cut(frac(t * 5), 0.45, 0.05); // moulded lettering blocks
      }
      height[j * W + x] = h;
    }
  }
  const data = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) {
    for (let x = 0; x < W; x++) {
      const du = (height[j * W + ((x + 1) % W)] - height[j * W + ((x + W - 1) % W)]) / ((2 * pitch) / W);
      const dv = (height[Math.min(H - 1, j + 1) * W + x] - height[Math.max(0, j - 1) * W + x]) / ((2 * profile) / H);
      const scale = 0.5 / Math.hypot(du, dv, 1), o = (j * W + x) * 4;
      data[o] = 127.5 - du * scale * 255;
      data[o + 1] = 127.5 - dv * scale * 255;
      data[o + 2] = 127.5 + scale * 255;
      data[o + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, W, H);
  texture.name = 'tyre-tread-normal';
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.set(24, 1);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export function createCarMaterials(assets, atmosphere) {
  const std = (name, options, key = name, hook = null) => {
    const m = new THREE.MeshStandardMaterial(options);
    m.name = `car-${name}`;
    atmosphere.register(m, hook, `car-${key}`);
    return m;
  };
  const gloss = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0, roughness: 0.46, clearcoat: 0.35, clearcoatRoughness: 0.18, specularIntensity: 0.5 });
  gloss.name = 'car-gloss';
  atmosphere.register(gloss, null, 'car-gloss');

  const materials = {
    gloss,
    matte: std('matte', { vertexColors: true, roughness: 0.82, metalness: 0 }),
    cabin: std('cabin', { vertexColors: true, roughness: 0.66, emissive: 0x2c2f35, normalMap: assets.tiled('rubber', 'nor', 0.35), normalScale: new THREE.Vector2(0.3, 0.3) }),
    chrome: std('chrome', { color: 0xaab0b8, metalness: 1, roughness: 0.4, roughnessMap: assets.tiled('metal', 'rough', 0.4), normalMap: assets.tiled('metal', 'nor', 0.4), normalScale: new THREE.Vector2(0.15, 0.15) }),
    alloy: std('alloy', { vertexColors: true, metalness: 0.95, roughness: 1.45, roughnessMap: assets.tiled('metal', 'rough', 0.3), normalMap: assets.tiled('metal', 'nor', 0.3), normalScale: new THREE.Vector2(0.12, 0.12) }),
    tyre: std('tyre', { color: 0x131416, roughness: 0.86, normalMap: treadNormalTexture() }),
    mirror: std('mirror', { color: 0x7d8794, metalness: 1, roughness: 0.045 }, 'mirror', capGlints),
    lamp: std('lamp', { color: 0xe8eef5, emissive: 0xfff1d8, emissiveIntensity: 0.6, roughness: 0.12, metalness: 0.2 }),
    display: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }),
    glass: glassMaterial(atmosphere),
    lens: lensMaterial(atmosphere),
    shadow: contactShadowMaterial()
  };
  materials.display.name = 'car-display';

  const paints = [];
  materials.paint = (livery, layout) => {
    const m = paintMaterial(assets, atmosphere, livery, layout);
    m.clearcoatRoughness = materials.night ? 0.16 : 0.05;
    paints.push(m);
    if (materials.env) Object.assign(m, materials.env, { envMapIntensity: materials.env.envMapIntensity * PAINT_ENV });
    return m;
  };
  materials.tail = () => std('tail', { color: 0x3a0305, emissive: 0xd80104, emissiveIntensity: 0.4, roughness: 0.18, metalness: 0.1 }, 'tail', ledCells);
  materials.reverse = () => std('reverse', { color: 0x6c7076, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.15, metalness: 0.3 }, 'lens');
  materials.night = false;
  materials.env = null;
  materials.setMode = (name) => {
    materials.night = name === 'night';
    materials.lamp.emissiveIntensity = materials.night ? 7 : 0.7;
    glints.value = materials.night ? 0.35 : 8;
    // dipped for the night, or the car ahead throws your headlamps straight back
    materials.mirror.color.set(materials.night ? 0x23272d : 0x7d8794);
    // mirror-smooth glass and lacquer turn every night lamp into a blinding dot
    materials.glass.roughness = materials.night ? 0.16 : 0.02;
    materials.lens.roughness = materials.night ? 0.14 : 0.03;
    for (const m of paints) m.clearcoatRoughness = materials.night ? 0.16 : 0.05;
    // stands in for the light bouncing around the cabin, which nothing traces
    materials.cabin.emissiveIntensity = materials.night ? 0.22 : 1;
    // cars take their reflections a touch hotter than the rest of the scene
    materials.env = { envMap: atmosphere.carEnv[name], envMapIntensity: materials.night ? 0.7 : 1.3 };
    for (const m of [materials.chrome, materials.alloy, materials.glass, materials.lens, materials.mirror]) Object.assign(m, materials.env);
    for (const m of paints) Object.assign(m, materials.env, { envMapIntensity: materials.env.envMapIntensity * PAINT_ENV });
    Object.assign(materials.gloss, materials.env, { envMapIntensity: materials.env.envMapIntensity * 0.45 });
  };
  return materials;
}
