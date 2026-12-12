// Ocean + hand-modeled props (gantry, lamp posts, flags, beach furniture, rocks, lighthouse, overlook, corner signs)
// and the night-light system (emissive lanterns, glow billboards, a small pool of real lights that follows the camera).
import * as THREE from 'three';
import { GB } from './geo.js';
import { register, patch, G } from './materials.js';
import { jitterGrid } from './scatter.js';
import { clamp, lerp, mulberry32, smoothstep, fbm, wrap } from './util.js';
import { WALL } from './track.js';

// ---------------------------------------------------------------- water
export function buildWater(W, scene) {
  const H = W.H; const N = 256; const data = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) data[j * N + i] = H.heightAt(lerp(H.x0, H.x1, i / (N - 1)), lerp(H.z0, H.z1, j / (N - 1)));
  const depthTex = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.FloatType); depthTex.magFilter = depthTex.minFilter = THREE.LinearFilter; depthTex.needsUpdate = true; depthTex.name = 'seabed-height (data lookup, not a surface texture)';
  const geo = new THREE.PlaneGeometry(9000, 9000, 220, 220); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: 0x0b3a4a, roughness: 0.06, metalness: 0.0, transparent: true, envMapIntensity: 1.35 }); mat.name = 'ocean';
  const U = { tSeabed: { value: depthTex }, uBounds: { value: new THREE.Vector4(H.x0, H.z0, H.x1 - H.x0, H.z1 - H.z0) }, uShallow: { value: new THREE.Color(0x2fb7a8) }, uDeep: { value: new THREE.Color(0x06283a) } };
  patch(mat, 'ocean', sh => {
    Object.assign(sh.uniforms, U);
    const waves = `
      uniform float uTime;
      vec3 wave(vec2 p, vec2 d, float k, float a, float sp, float t) { float f = k * dot(d, p) - sp * t; return vec3(a * sin(f), a * k * d.x * cos(f), a * k * d.y * cos(f)); } // height, d/dx, d/dz
      vec3 seaBig(vec2 p, float t) { vec3 w = wave(p, normalize(vec2(-0.25, -1.0)), 0.085, 0.16, 0.95, t); w += wave(p, normalize(vec2(0.35, -1.0)), 0.15, 0.085, 1.3, t); w += wave(p, normalize(vec2(-0.7, -0.6)), 0.26, 0.04, 1.7, t); return w; }
      vec2 seaFine(vec2 p, float t) { vec2 g = vec2(0.0); float a = 0.03; float k = 0.75; vec2 d = normalize(vec2(-0.3, -1.0));
        for (int i = 0; i < 7; i++) { float f = k * dot(d, p) - (1.2 + 0.35 * float(i)) * t; g += a * k * d * cos(f); d = normalize(d * mat2(0.62, -0.78, 0.78, 0.62) + vec2(0.11, -0.07)); k *= 1.62; a *= 0.63; } return g; }`;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSeaW;' + waves)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 bw = seaBig(position.xz, uTime); transformed.y += bw.x; vSeaW = vec3(position.x, bw.x, position.z);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSeaW; uniform sampler2D tSeabed; uniform vec4 uBounds; uniform vec3 uShallow; uniform vec3 uDeep; uniform float uNight; float seaDepth; float seaFoam;' + waves + `
      float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 suv = (vSeaW.xz - uBounds.xy) / uBounds.zw; float bed = (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) ? -40.0 : texture2D(tSeabed, suv).r; seaDepth = max(0.0, vSeaW.y - bed);
          vec3 wc = mix(uShallow, uDeep, 1.0 - exp(-seaDepth * 0.16)); wc = mix(wc, uShallow * 1.25, exp(-seaDepth * 1.3) * 0.55);
          // foam: bands rolling up the beach + breakup, only in very shallow water
          float n = vnoise(vSeaW.xz * 0.55 + uTime * 0.12) * 0.6 + vnoise(vSeaW.xz * 2.1 - uTime * 0.2) * 0.4;
          float band = sin(seaDepth * 4.2 + uTime * 1.25 + n * 3.0) * 0.5 + 0.5; float shore = exp(-seaDepth * 0.85);
          seaFoam = clamp(smoothstep(0.5, 0.85, band * shore + n * shore * 0.6) * 0.9 + smoothstep(0.3, 0.0, seaDepth) * (0.6 + 0.4 * n), 0.0, 1.0);
          diffuseColor.rgb = mix(wc * mix(1.0, 0.25, uNight), vec3(0.92, 0.95, 0.94) * mix(1.0, 0.35, uNight), seaFoam);
          diffuseColor.a = smoothstep(0.0, 0.34, seaDepth) * 0.97 + seaFoam * 0.3; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(0.055, 0.6, seaFoam);')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        { vec3 bw = seaBig(vSeaW.xz, uTime); float dist = length(vViewPosition); vec2 fg = seaFine(vSeaW.xz, uTime) * (1.0 / (1.0 + dist * 0.004));
          vec3 nW = normalize(vec3(-(bw.y + fg.x), 1.0, -(bw.z + fg.y))); normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz); }`);
  });
  register(mat); const mesh = new THREE.Mesh(geo, mat); mesh.name = 'ocean'; mesh.receiveShadow = true; mesh.renderOrder = 3; mesh.frustumCulled = false; scene.add(mesh);
  return { mesh, mat, stats: { waves: '3 displaced swell trains + 7 fine normal octaves', fresnel: 'PBR specular IBL (roughness 0.055)', depthColour: 'seabed lookup', foam: 'shoreline bands' } };
}

// ---------------------------------------------------------------- helpers
function rockGeo(seed, detail = 12) {
  const gb = new GB(); gb.sphere(0, 0, 0, 1, 1, 1, detail, Math.round(detail * 0.7)); const g = gb.build({ color: false }); const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; let d = 1 + 0.34 * fbm(x * 1.4 + seed, z * 1.4 + y * 1.7, 3, seed) + 0.1 * fbm(x * 5 + y * 3, z * 5 - y * 2, 2, seed + 3); const ySq = y < -0.2 ? 0.55 : 1; p.setXYZ(i, x * d, y * d * 0.78 * ySq, z * d); uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 2); }
  g.computeVertexNormals(); // weld the seam normals
  const n = g.attributes.normal; const seg = detail + 1; for (let j = 0; j * seg < p.count; j++) { const a = j * seg, b = a + detail; if (b >= p.count) break; const nx = n.getX(a) + n.getX(b), ny = n.getY(a) + n.getY(b), nz = n.getZ(a) + n.getZ(b); const l = Math.hypot(nx, ny, nz) || 1; n.setXYZ(a, nx / l, ny / l, nz / l); n.setXYZ(b, nx / l, ny / l, nz / l); }
  g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
const glowGeo = new THREE.PlaneGeometry(1, 1);
function glowMaterial() {
  return new THREE.ShaderMaterial({ uniforms: { uNight: G.uNight, uSize: { value: 1 } },
    vertexShader: `varying vec2 vUv; varying vec3 vCol; varying float vFade;
      void main(){ vUv = uv * 2.0 - 1.0; vec4 c = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(instanceMatrix[0].xyz); vec4 mv = viewMatrix * c; float dist = -mv.z; vFade = smoothstep(900.0, 500.0, dist); mv.xy += position.xy * s * (1.0 + dist * 0.012); gl_Position = projectionMatrix * mv;
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #else
          vCol = vec3(1.0, 0.75, 0.42);
        #endif
      }`,
    fragmentShader: `uniform float uNight; varying vec2 vUv; varying vec3 vCol; varying float vFade; void main(){ float r = length(vUv); float a = exp(-r * r * 6.0) * 0.55 + exp(-r * 18.0) * 1.3; a *= smoothstep(1.0, 0.6, r); gl_FragColor = vec4(vCol * a * uNight * vFade * 1.6, 1.0); }`,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false });
}

// ---------------------------------------------------------------- props
export function buildProps(W, S, assets, scene) {
  const T = W.T, H = W.H; const seed = (W.json.seed || 1) + 99; const F = W.json.features; const lamps = W.lamps || (W.lamps = []);
  const M = { steel: assets.pbr('metal_plate', { color: 0x3a3f45, metal: 0.85 }), white: assets.pbr('metal_plate', { color: 0xdfe2e4, metal: 0.3 }), rust: assets.pbr('rusty_metal_02', { metal: 0.6 }), wood: assets.pbr('weathered_planks', { color: 0xb7a48c }), conc: assets.pbr('concrete_wall_008', {}), rockSea: assets.pbr('seaside_rock', {}), rockDry: assets.pbr('rock_face_03', { color: 0xe6d6c2 }),
    cloth: assets.pbr('leather_white', { vertexColors: true, side: THREE.DoubleSide, repeat: 2 }), plaster: assets.pbr('white_rough_plaster', { vertexColors: true }), paint: assets.pbr('painted_plaster_wall', { vertexColors: true, side: THREE.DoubleSide }), stone: assets.pbr('stone_brick_wall_001', {}) };
  const lampM = W.lampMaterial || register(Object.assign(new THREE.MeshStandardMaterial({ color: 0xfff2d8, roughness: 0.4, emissive: 0xffc070, emissiveIntensity: 0.15 }), { name: 'lantern-glass' })); W.lampMaterial = lampM;
  const stats = { lampPosts: 0, rocks: 0, beach: 0, signs: 0, flags: 0 };
  // ---- instanced kinds
  { const g = new GB(), l = new GB(); g.cyl(0, 0, -0.4, 0.9, 0.11, 0.085, 8, false); g.cyl(0, 0, 0.9, 5.6, 0.07, 0.055, 8, false); g.push(); g.translate(0, 5.6, 0); g.rotZ(-Math.PI / 2 + 0.35); g.cyl(0, 0, 0, 1.5, 0.045, 0.035, 6, false); g.pop(); g.box(1.42, 6.08, 0, 0.6, 0.07, 0.26); l.box(1.42, 6.0, 0, 0.5, 0.1, 0.2);
    S.kind('lamppost', [{ geometry: g.build({ color: false }), material: M.steel }, { geometry: l.build({ color: false }), material: lampM, cast: false }], { far: 700 }); }
  for (let k = 0; k < 4; k++) S.kind('rockS' + k, [{ geometry: rockGeo(seed + k * 11, k < 2 ? 14 : 10), material: M.rockSea, tint: true }], { far: 900 });
  for (let k = 0; k < 3; k++) S.kind('rockD' + k, [{ geometry: rockGeo(seed + 70 + k * 13, 11), material: M.rockDry, tint: true }], { far: 700 });
  { const g = new GB(), c = new GB(); g.cyl(0, 0, -0.3, 2.25, 0.03, 0.025, 6, false); for (let k = 0; k < 8; k++) { const a0 = k / 8 * 6.2832, a1 = (k + 1) / 8 * 6.2832; k % 2 ? c.color(0.95, 0.93, 0.88) : c.color(1, 1, 1); c.quad([Math.cos(a0) * 1.35, 1.95, Math.sin(a0) * 1.35], [Math.cos(a1) * 1.35, 1.95, Math.sin(a1) * 1.35], [0, 2.35, 0], [0, 2.35, 0]); c.quad([Math.cos(a0) * 1.35, 1.8, Math.sin(a0) * 1.35], [Math.cos(a1) * 1.35, 1.8, Math.sin(a1) * 1.35], [Math.cos(a1) * 1.35, 1.95, Math.sin(a1) * 1.35], [Math.cos(a0) * 1.35, 1.95, Math.sin(a0) * 1.35]); }
    S.kind('parasol', [{ geometry: g.build({ color: false }), material: M.white }, { geometry: c.build({ color: true }), material: M.cloth, tint: true }], { far: 420 }); }
  { const g = new GB(), c = new GB(); for (const sx of [-0.28, 0.28]) { g.box(sx, 0.16, 0, 0.04, 0.04, 1.9); g.box(sx, 0.08, -0.8, 0.04, 0.16, 0.04); g.box(sx, 0.08, 0.6, 0.04, 0.16, 0.04); } c.color(1, 1, 1); c.box(0, 0.2, -0.15, 0.6, 0.04, 1.35); c.push(); c.translate(0, 0.2, 0.52); c.rotX(-0.6); c.box(0, 0, 0.3, 0.6, 0.04, 0.7); c.pop();
    S.kind('lounger', [{ geometry: g.build({ color: false }), material: M.wood }, { geometry: c.build({ color: true }), material: M.cloth, tint: true }], { far: 300 }); }
  { const g = new GB(), c = new GB(); g.cyl(0, 0, -0.5, 6.2, 0.05, 0.035, 6, true); for (let k = 0; k < 6; k++) { const x0 = 0.05 + k * 0.22, x1 = x0 + 0.22; const z = (k) => Math.sin(k * 0.9) * 0.09; c.color(1, 1, 1); c.quad([x0, 3.2, z(k)], [x1, 3.2, z(k + 1)], [x1, 6.1, z(k + 1)], [x0, 6.1, z(k)]); }
    S.kind('flag', [{ geometry: g.build({ color: false }), material: M.white }, { geometry: c.build({ color: true }), material: M.cloth, tint: true }], { far: 600 }); }
  { const g = new GB(); g.cyl(0, 0, -0.5, 1.05, 0.09, 0.075, 7, true); S.kind('post', [{ geometry: g.build({ color: false }), material: M.wood }], { far: 260 }); }
  { const g = new GB(), b = new GB(); g.cyl(-0.9, 0, -0.5, 1.9, 0.045, 0.045, 6, false); g.cyl(0.9, 0, -0.5, 1.9, 0.045, 0.045, 6, false); for (let k = 0; k < 3; k++) { const x0 = -1.2 + k * 0.8; b.color(0.95, 0.95, 0.92); b.quad([-1.25, 1.05, -0.03], [1.25, 1.05, -0.03], [1.25, 1.95, -0.03], [-1.25, 1.95, -0.03]); b.color(0.78, 0.1, 0.08); b.quad([x0 + 0.15, 1.15, -0.04], [x0 + 0.5, 1.15, -0.04], [x0 + 0.78, 1.5, -0.04], [x0 + 0.43, 1.5, -0.04]); b.quad([x0 + 0.43, 1.5, -0.04], [x0 + 0.78, 1.5, -0.04], [x0 + 0.5, 1.85, -0.04], [x0 + 0.15, 1.85, -0.04]); }
    S.kind('chevron', [{ geometry: g.build({ color: false }), material: M.steel }, { geometry: b.build({ color: true }), material: M.paint, cast: true }], { far: 500 }); }
  { const g = new GB(); g.color(1, 1, 1); for (let k = 0; k < 9; k++) { const y = 0.25 + k * 0.035; g.push(); g.rotY(k * 0.7); g.translate(0.45 + (k % 3) * 0.16, 0, 0); g.rotZ(Math.PI / 2); g.cyl(0, 0, -1.6, 1.6, 0.16, 0.14, 7, true); g.pop(); } S.kind('logs', [{ geometry: (() => { const q = new GB(); for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - r; k++) { q.push(); q.translate(0, 0.2 + r * 0.36, (k - (2 - r) / 2) * 0.42); q.rotZ(Math.PI / 2); q.cyl(0, 0, -1.5, 1.5, 0.2, 0.19, 8, true); q.pop(); } return q.build({ color: false }); })(), material: assets.pbr('pine_bark', {}) }], { far: 360 }); }
  S.kind('glow', [{ geometry: glowGeo, material: glowMaterial(), cast: false, receive: false, tint: true }], { far: 1400 });
  const addLamp = (x, y, z, col = [1.0, 0.72, 0.4], size = 2.6, power = 1) => { lamps.push({ x, y, z, power, col }); S.place('glow', x, z, { y, scale: size, color: new THREE.Color(col[0], col[1], col[2]), track: false }); };
  for (const l of (W.villageLamps || [])) addLamp(l.x, l.y, l.z, [1.0, 0.68, 0.36], 2.2);
  // ---- lamp posts: promenade (Z1) both sides, sparse elsewhere outside the village core
  for (let i = 0; i < T.N; i += Math.round(34 / T.ds)) { const zi = T.zone[i]; if (zi === 2 && T.village[i]) continue; if (T.bridge[i] > 0.01) continue; if (zi === 1 && (i % 3) !== 0) continue; if (zi === 3 && (i % 2) !== 0) continue;
    for (const side of zi === 0 ? [0, 1] : [(Math.floor(i / 60) % 2)]) { const sg = side ? 1 : -1; if (T.wallType[side][i] === WALL.ROCK || T.wallType[side][i] === WALL.GUARDRAIL) continue; const lat = sg * (T.hw[i] + Math.max(3.6, T.shoulder[side][i] + 1.3)); const p = T.pos(i, lat); const gy = H.heightAt(p.x, p.z); if (gy < 1.0 || Math.abs(gy - T.y[i]) > 1.6) continue; const yaw = Math.atan2(-T.rx[i] * sg, -T.rz[i] * sg) - Math.PI / 2;
      if (S.blocked(p.x, p.z, 0.6)) continue; if (S.place('lamppost', p.x, p.z, { yaw, collider: { r: 0.14, top: 6.3 } })) { stats.lampPosts++; addLamp(p.x - T.rx[i] * sg * 1.42, gy + 5.93, p.z - T.rz[i] * sg * 1.42); } } }
  // plaza lamps
  { const P = T.plaza; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832 + 0.9; const x = P.x + Math.cos(a) * (P.r - 4), z = P.z + Math.sin(a) * (P.r - 4); if (S.blocked(x, z, 0.6)) continue; if (S.place('lamppost', x, z, { yaw: -a, y: P.y, collider: { r: 0.14, top: 6.3 } })) { stats.lampPosts++; addLamp(x + Math.cos(-(-a)) * 0 + Math.cos(a + Math.PI) * 1.42 * 0, P.y + 5.93, z, [1.0, 0.72, 0.4], 2.6); } } }
  // ---- flags along the seawall (Z1) + corner chevrons on the outside of tight corners
  const flagCols = [0xc8202a, 0xf2efe6, 0x1f5fb8, 0xf0b417, 0x1d7a4a];
  { const R0 = T.zoneRanges[0]; let k = 0; for (let i = R0.from + 8; i < R0.to; i += Math.round(26 / T.ds)) { for (const side of [0, 1]) { if (T.wallType[side][i] !== WALL.SEAWALL) continue; const sg = side ? 1 : -1; const p = T.pos(i, sg * (T.hw[i] + 3.75)); if (H.heightAt(p.x, p.z) < 0.9 || S.blocked(p.x, p.z, 0.5)) continue; if (S.place('flag', p.x, p.z, { yaw: T.heading(i) + Math.PI / 2 + 0.4, color: flagCols[k++ % flagCols.length], collider: { r: 0.08, top: 6.2 } })) stats.flags++; } } }
  for (let i = 0; i < T.N; i += Math.round(9 / T.ds)) { const c = T.curv[i]; if (Math.abs(c) < 1 / 62 || (T.zone[i] === 2 && T.village[i]) || T.bridge[i] > 0.01) continue; const side = c > 0 ? 0 : 1; const sg = side ? 1 : -1; const wt = T.wallType[side][i]; if (wt === WALL.ROCK) continue; const lat = sg * (T.hw[i] + Math.max(3.9, T.wallOff[side][i] - T.hw[i] + 1.1)); const p = T.pos(i, lat); const gy = H.heightAt(p.x, p.z); if (gy < 1 || Math.abs(gy - T.y[i]) > 2.2 || S.blocked(p.x, p.z, 1.3)) continue;
    if (S.place('chevron', p.x, p.z, { yaw: Math.atan2(-T.rx[i] * sg, -T.rz[i] * sg) + Math.PI, scale: [c > 0 ? 1 : -1, 1, 1], collider: { r: 0.9, top: 2 } })) stats.signs++; }
  // ---- rocks: shoreline boulders, headland scree, woodland outcrops
  jitterGrid(-900, -800, 900, 200, 7, seed + 1, (x, z, rnd) => { const y = H.heightAt(x, z); const c = H.coastDist(x, z); const nr = T.nearest(x, z, 90); const d = nr ? Math.abs(nr.lat) - T.hw[nr.i] : 200; if (d < 4.6 || d > 150) return; const zi = nr ? T.zone[nr.i] : 0; const slope = H.normalAt(x, z).y; const n = fbm(x / 45, z / 45, 2, seed) * 0.5 + 0.5;
    const shore = y > -0.9 && y < 1.6 && c < 16; let p = shore ? (zi === 1 ? 0.5 : 0.1 + 0.4 * smoothstep(0.55, 0.8, n)) : (zi === 1 ? 0.1 + (slope < 0.8 ? 0.2 : 0) : zi === 3 ? 0.035 : 0.012); if (rnd() > p || S.blocked(x, z, 1.5)) return; if (Math.hypot(x - T.plaza.x, z - T.plaza.z) < T.plaza.r + 10) return;
    const sc = shore ? 0.6 + rnd() * rnd() * 2.6 : 0.35 + rnd() * rnd() * 1.6; const g = 0.78 + rnd() * 0.3; const kind = shore || y < 3 ? 'rockS' + Math.floor(rnd() * 4) : 'rockD' + Math.floor(rnd() * 3);
    if (S.place(kind, x, z, { yaw: rnd() * 6.28, scale: [sc * (0.8 + rnd() * 0.5), sc * (0.7 + rnd() * 0.5), sc * (0.8 + rnd() * 0.5)], sink: sc * 0.22, tilt: [(rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.4], color: new THREE.Color(g, g, g), collider: sc > 0.7 ? { r: sc * 0.8, top: sc } : undefined, rigid: sc > 0.7 ? undefined : 0.3, ground: true })) stats.rocks++; });
  // ---- beach furniture (Z1): parasol + two loungers per set, in rows on the dry sand
  { const cols = [0xd23b2e, 0x2b6cb0, 0xf2c230, 0xf4f1e8, 0x2f8f6b]; jitterGrid(-320, 0, 460, 120, 8.5, seed + 2, (x, z, rnd) => { const y = H.heightAt(x, z); if (y < 1.05 || y > 2.4) return; const nr = T.nearest(x, z, 60); if (!nr || T.zone[nr.i] !== 0) return; const d = Math.abs(nr.lat) - T.hw[nr.i]; if (d < 7 || H.weightAt(H.wSand, x, z) < 0.5 || rnd() > 0.34 || S.blocked(x, z, 2)) return;
      const yaw = Math.atan2(T.tx[nr.i], T.tz[nr.i]) + (rnd() - 0.5) * 0.3; const col = cols[Math.floor(rnd() * cols.length)]; if (!S.place('parasol', x, z, { yaw: rnd() * 6, color: col, collider: { r: 0.12, top: 2.4 }, tilt: [(rnd() - 0.5) * 0.12, (rnd() - 0.5) * 0.12] })) return; stats.beach++;
      for (const sx of [-0.75, 0.75]) { const lx = x + Math.cos(yaw) * sx, lz = z - Math.sin(yaw) * sx; S.place('lounger', lx, lz, { yaw: yaw + Math.PI / 2 + (rnd() - 0.5) * 0.2, color: rnd() < 0.5 ? col : 0xf4f1e8, rigid: 0.5, ground: true }); stats.beach++; } }); }
  // groyne posts running into the sea + log piles in the woods
  for (let k = 0; k < 5; k++) { const i = T.zoneRanges[0].from + Math.round((90 + k * 135) / T.ds); const side = H.coastDist(T.x[i] - T.rx[i] * 30, T.z[i] - T.rz[i] * 30) < H.coastDist(T.x[i] + T.rx[i] * 30, T.z[i] + T.rz[i] * 30) ? 0 : 1; const sg = side ? 1 : -1; for (let m = 0; m < 26; m++) { const p = T.pos(i, sg * (T.hw[i] + 16 + m * 1.15)); const y = H.heightAt(p.x, p.z); if (y > 1.9 || y < -1.3) continue; S.place('post', p.x, p.z, { y: y - 0.1, scale: [1, 0.9 + ((m * 7) % 5) * 0.09, 1], rigid: 0.1, ground: true, sink: 0.1 }); } }
  jitterGrid(-200, -700, 620, 60, 46, seed + 3, (x, z, rnd) => { const nr = T.nearest(x, z, 40); if (!nr || T.zone[nr.i] !== 3) return; const d = Math.abs(nr.lat) - T.hw[nr.i]; if (d < 6 || d > 22 || H.normalAt(x, z).y < 0.93 || S.blocked(x, z, 2.4)) return; S.place('logs', x, z, { yaw: rnd() * 6.28, collider: { r: 1.5, top: 1.3 } }); });
  // ---- unique structures (merged static meshes)
  const U = { steel: new GB(), white: new GB(), paint: new GB(), conc: new GB(), wood: new GB(), stone: new GB(), lamp: new GB(), plaster: new GB(), cloth: new GB() }; U.conc.uvScale = 2; U.stone.uvScale = 1.5; U.plaster.uvScale = 2.5; U.wood.uvScale = 1.5;
  const truss = (g, x0, y0, z0, x1, y1, z1, w = 0.5, n = 8) => { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0; const L = Math.hypot(dx, dy, dz); g.push(); g.translate(x0, y0, z0); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L)); const m4 = new THREE.Matrix4().makeRotationFromQuaternion(q); g.m.multiply(m4);
    for (const sx of [-w / 2, w / 2]) for (const sz of [-w / 2, w / 2]) g.cyl(sx, sz, 0, L, 0.035, 0.035, 5, false); const st = L / n; for (let k = 0; k < n; k++) { const ya = k * st, yb = ya + st; for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const A = [ax * w / 2, ya, az * w / 2], B = [bx * w / 2, yb, bz * w / 2]; const l2 = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); g.push(); g.translate(A[0], A[1], A[2]); const q2 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((B[0] - A[0]) / l2, (B[1] - A[1]) / l2, (B[2] - A[2]) / l2)); g.m.multiply(new THREE.Matrix4().makeRotationFromQuaternion(q2)); g.cyl(0, 0, 0, l2, 0.02, 0.02, 4, false); g.pop(); } } g.pop(); };
  // start/finish gantry
  { const i = T.idx(T.paramToS(F.gantry.point)); const hw = T.hw[i]; const span = hw + 4.4; const yaw = T.heading(i); const base = T.pos(i, 0); const all = Object.values(U); for (const g of all) { g.push(); g.translate(base.x, T.y[i], base.z); g.rotY(yaw); g.rotY(Math.PI / 2); } // local X = across the road? after rotY(PI/2): local Z = road right... use local Z as "across"
    const hgt = 6.6; for (const sz of [-span, span]) { truss(U.steel, 0, -0.4, sz, 0, hgt, sz, 0.7, 9); U.conc.box(0, 0.25, sz, 1.5, 0.9, 1.5); }
    truss(U.steel, 0, hgt - 0.35, -span, 0, hgt - 0.35, span, 0.7, 22); truss(U.steel, 0, hgt - 1.6, -span, 0, hgt - 1.6, span, 0.5, 22);
    // banner: checkered band + colour blocks (pure geometry, no text textures)
    const bw = hw * 2 + 2; const p = U.paint; for (let k = 0; k < 28; k++) for (let r = 0; r < 2; r++) { (k + r) % 2 ? p.color(0.06, 0.06, 0.07) : p.color(0.95, 0.95, 0.93); const z0 = -bw / 2 + bw * k / 28, z1 = z0 + bw / 28; const y0 = hgt - 1.45 + r * 0.42; for (const sx of [-0.37, 0.37]) p.quad([sx, y0, sx < 0 ? z1 : z0], [sx, y0, sx < 0 ? z0 : z1], [sx, y0 + 0.42, sx < 0 ? z0 : z1], [sx, y0 + 0.42, sx < 0 ? z1 : z0]); }
    for (let k = 0; k < 5; k++) { const z0 = -bw / 2 + bw * k / 5 + 0.1, z1 = z0 + bw / 5 - 0.2; const c = new THREE.Color(flagCols[k]); p.color(c.r, c.g, c.b); for (const sx of [-0.38, 0.38]) p.quad([sx, hgt - 0.55, sx < 0 ? z1 : z0], [sx, hgt - 0.55, sx < 0 ? z0 : z1], [sx, hgt - 0.12, sx < 0 ? z0 : z1], [sx, hgt - 0.12, sx < 0 ? z1 : z0]); }
    for (let k = 0; k < 5; k++) { const z = -2.4 + k * 1.2; U.steel.box(-0.5, hgt - 2.1, z, 0.3, 0.75, 0.5); U.lamp.box(-0.67, hgt - 2.1, z, 0.05, 0.42, 0.42); } for (let k = 0; k < 6; k++) { const z = -span + 1.2 + k * (2 * span - 2.4) / 5; U.lamp.box(0, hgt - 1.95, z, 0.5, 0.1, 0.9); }
    for (const g of all) g.pop(); const rr = [T.rx[i], T.rz[i]];
    for (const sz of [-span, span]) { const x = base.x + rr[0] * sz, z = base.z + rr[1] * sz; S.collider({ x, z, r: 0.85, top: T.y[i] + 7, kind: 'gantry' }); S.objects.push({ kind: 'gantry-tower', x, z, y: H.heightAt(x, z), r: 0.85 }); }
    for (let k = 0; k < 4; k++) { const lat = -span + 2 + k * (2 * span - 4) / 3; addLamp(base.x + rr[0] * lat, T.y[i] + hgt - 2.0, base.z + rr[1] * lat, [1.0, 0.92, 0.78], 3.4, 1.6); } stats.gantry = { index: i, span: +(span * 2).toFixed(1) }; }
  // lighthouse on the western headland
  { const L = F.lighthouse; let x = L.x, z = L.z; let gy = H.heightAt(x, z); for (const g of Object.values(U)) { g.push(); g.translate(x, gy, z); }
    U.stone.cyl(0, 0, -2.5, 1.4, 4.4, 4.2, 20, true); U.plaster.color(0.97, 0.96, 0.94); const seg = 7; for (let k = 0; k < seg; k++) { const y0 = 1.4 + k * 3.0, y1 = y0 + 3.0; const r0 = lerp(3.1, 1.9, k / seg), r1 = lerp(3.1, 1.9, (k + 1) / seg); k % 2 ? U.plaster.color(0.78, 0.16, 0.12) : U.plaster.color(0.97, 0.96, 0.94); U.plaster.cyl(0, 0, y0, y1, r0, r1, 20, false); }
    const ty = 1.4 + seg * 3.0; U.steel.cyl(0, 0, ty, ty + 0.25, 2.9, 2.9, 20, true); for (let k = 0; k < 20; k++) { const a = k / 20 * 6.2832; U.steel.box(Math.cos(a) * 2.8, ty + 0.75, Math.sin(a) * 2.8, 0.04, 1.0, 0.04); } U.steel.cyl(0, 0, ty + 1.2, ty + 1.26, 2.84, 2.84, 20, false);
    U.lamp.cyl(0, 0, ty + 0.25, ty + 2.6, 1.45, 1.45, 12, false); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832; U.steel.box(Math.cos(a) * 1.47, ty + 1.42, Math.sin(a) * 1.47, 0.06, 2.35, 0.06); } U.steel.cyl(0, 0, ty + 2.6, ty + 3.9, 1.75, 0.15, 12, true); U.steel.cyl(0, 0, ty + 3.9, ty + 4.7, 0.06, 0.03, 5, true);
    U.wood.box(0, 2.3, -3.12, 1.1, 2.1, 0.12); for (const g of Object.values(U)) g.pop();
    S.collider({ x, z, r: 4.4, top: gy + 30, kind: 'lighthouse' }); S.objects.push({ kind: 'lighthouse', x, z, y: gy, r: 4.4 }); addLamp(x, gy + ty + 1.4, z, [1.0, 0.95, 0.8], 9, 2); W.lighthouse = { x, z, y: gy + ty + 1.4 }; stats.lighthouse = { x, z, height: +(ty + 4.7).toFixed(1) }; }
  // cliff overlook: paved terrace with parapet railing, benches and a coin telescope, on the sea side of Z2
  { const i = T.idx(T.paramToS(F.overlook.point)); const cl = H.coastDist(T.x[i] - T.rx[i] * 30, T.z[i] - T.rz[i] * 30), cr = H.coastDist(T.x[i] + T.rx[i] * 30, T.z[i] + T.rz[i] * 30); const sg = cl < cr ? -1 : 1; const off = T.hw[i] + 9.5; const c = T.pos(i, sg * off); const fy = T.y[i] + 0.05; const yaw = Math.atan2(T.rx[i] * sg, T.rz[i] * sg);
    for (const g of Object.values(U)) { g.push(); g.translate(c.x, fy, c.z); g.rotY(yaw); } const w = 16, d = 9; U.stone.box(0, -3.0, 0, w, 6, d, 'b'); U.conc.box(0, 0.03, 0, w - 0.4, 0.06, d - 0.4, 'b');
    for (const [x0, z0, x1, z1] of [[-w / 2, d / 2, w / 2, d / 2], [-w / 2, -d / 2 + 1.2, -w / 2, d / 2], [w / 2, -d / 2 + 1.2, w / 2, d / 2]]) { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.6); for (let k = 0; k <= n; k++) U.steel.cyl(lerp(x0, x1, k / n), lerp(z0, z1, k / n), 0, 1.08, 0.035, 0.035, 6, false); for (const y of [0.55, 1.08]) { U.steel.push(); U.steel.translate((x0 + x1) / 2, y, (z0 + z1) / 2); U.steel.rotY(Math.atan2(x1 - x0, z1 - z0)); U.steel.rotX(Math.PI / 2); U.steel.cyl(0, 0, -Math.hypot(x1 - x0, z1 - z0) / 2, Math.hypot(x1 - x0, z1 - z0) / 2, 0.03, 0.03, 6, false); U.steel.pop(); } }
    for (const bx of [-4.5, 0, 4.5]) { U.wood.box(bx, 0.46, 1.2, 1.8, 0.06, 0.46); U.wood.box(bx, 0.8, 0.98, 1.8, 0.34, 0.05); U.steel.box(bx - 0.8, 0.23, 1.2, 0.06, 0.46, 0.42); U.steel.box(bx + 0.8, 0.23, 1.2, 0.06, 0.46, 0.42); }
    U.steel.cyl(6.2, 3.4, 0, 1.25, 0.06, 0.05, 8, false); U.steel.push(); U.steel.translate(6.2, 1.38, 3.4); U.steel.rotX(Math.PI / 2 - 0.15); U.steel.cyl(0, 0, -0.3, 0.35, 0.09, 0.11, 10, true); U.steel.pop();
    for (const g of Object.values(U)) g.pop(); S.objects.push({ kind: 'overlook', x: c.x, z: c.z, y: fy, r: 8, deck: true }); stats.overlook = { index: i, side: sg > 0 ? 'right' : 'left' }; W.overlook = { x: c.x, z: c.z, y: fy, i, sg };
    const lp = T.pos(i, sg * (off + 2)); addLamp(lp.x, fy + 1.3, lp.z, [1, 0.75, 0.45], 1.6, 0.5); }
  // lifeguard tower on the beach
  { const i = T.idx(T.paramToS(2.55)); const side = H.coastDist(T.x[i] - T.rx[i] * 30, T.z[i] - T.rz[i] * 30) < H.coastDist(T.x[i] + T.rx[i] * 30, T.z[i] + T.rz[i] * 30) ? 0 : 1; const sg = side ? 1 : -1; let off = T.hw[i] + 14; let p = T.pos(i, sg * off); for (let k = 0; k < 20 && H.heightAt(p.x, p.z) > 2.2; k++) { off += 1.5; p = T.pos(i, sg * off); } const gy = H.heightAt(p.x, p.z); const yaw = Math.atan2(T.rx[i] * sg, T.rz[i] * sg);
    if (gy > 0.8 && !S.blocked(p.x, p.z, 3)) { for (const g of Object.values(U)) { g.push(); g.translate(p.x, gy, p.z); g.rotY(yaw); } for (const sx of [-1.1, 1.1]) for (const sz of [-1.1, 1.1]) U.wood.box(sx, 1.0, sz, 0.14, 3.0, 0.14); U.wood.box(0, 2.35, 0, 2.7, 0.12, 2.7); U.plaster.color(0.95, 0.94, 0.9); U.plaster.box(0, 3.35, -0.2, 2.2, 1.9, 1.9, 'b'); U.plaster.color(0.8, 0.16, 0.12); U.plaster.box(0, 4.42, -0.2, 2.6, 0.14, 2.4);
      for (let k = 0; k < 6; k++) { U.wood.box(0, 0.25 + k * 0.38, 1.5 + (5 - k) * 0.32, 1.0, 0.06, 0.3); } for (const g of Object.values(U)) g.pop(); S.collider({ x: p.x, z: p.z, r: 2.0, top: gy + 4.6, kind: 'lifeguard' }); S.objects.push({ kind: 'lifeguard-tower', x: p.x, z: p.z, y: gy, r: 2.0 }); stats.lifeguard = true; } }
  const group = new THREE.Group(); group.name = 'props';
  const add = (gb, mat, color = false, cast = true) => { if (!gb.count) return; const m = new THREE.Mesh(gb.build({ color }), mat); m.castShadow = cast; m.receiveShadow = true; group.add(m); };
  add(U.steel, M.steel); add(U.white, M.white); add(U.paint, M.paint, true); add(U.conc, M.conc); add(U.wood, M.wood); add(U.stone, M.stone); add(U.lamp, lampM, false, false); add(U.plaster, M.plaster, true); add(U.cloth, M.cloth, true);
  scene.add(group); stats.lamps = lamps.length; return { group, stats };
}

// ---------------------------------------------------------------- night lights
export class NightLights {
  constructor(W, scene, n = 6) { this.W = W; this.lamps = W.lamps || []; this.pool = []; this.on = false; this.n = n; this.scene = scene;
    for (let k = 0; k < n; k++) { const l = new THREE.PointLight(0xffb060, 0, 34, 1.6); l.castShadow = false; l.name = 'streetlamp-pool'; l.visible = false; scene.add(l); this.pool.push({ light: l, lamp: null, cur: 0 }); }
    this.beam = null; if (W.lighthouse) { const g = new THREE.ConeGeometry(14, 260, 20, 1, true); g.translate(0, -130, 0); g.rotateZ(-Math.PI / 2); const m = new THREE.ShaderMaterial({ uniforms: { uNight: G.uNight }, vertexShader: 'varying float vT; void main(){ vT = position.x / 260.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uNight; varying float vT; void main(){ float a = (1.0 - vT) * (1.0 - vT) * 0.085 * uNight; gl_FragColor = vec4(vec3(1.0, 0.95, 0.8) * a, 1.0); }', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide, fog: false }); this.beam = new THREE.Mesh(g, m); this.beam.position.set(W.lighthouse.x, W.lighthouse.y, W.lighthouse.z); this.beam.frustumCulled = false; this.beam.visible = false; scene.add(this.beam); }
  }
  setMode(night, quality) { this.on = night; const n = night ? (quality === 'low' ? 3 : this.n) : 0; this.pool.forEach((p, k) => { p.light.visible = k < n; p.light.intensity = 0; p.cur = 0; p.lamp = null; }); this.active = n; if (this.beam) this.beam.visible = night; if (this.W.lampMaterial) this.W.lampMaterial.emissiveIntensity = night ? 7 : 0.15; }
  update(dt, cam) {
    if (this.beam && this.on) this.beam.rotation.y += dt * 0.55; if (!this.on || !this.active) return; const px = cam.position.x, pz = cam.position.z; const fx = -cam.matrixWorld.elements[8], fz = -cam.matrixWorld.elements[10];
    // score lamps: near and ahead of the camera
    const best = []; for (const l of this.lamps) { const dx = l.x - px, dz = l.z - pz; const d = Math.hypot(dx, dz); if (d > 150) continue; const ahead = (dx * fx + dz * fz) / (d + 1e-3); const s = d * (ahead < -0.2 ? 2.2 : 1) - (l.power || 1) * 4; best.push([s, l]); }
    best.sort((a, b) => a[0] - b[0]); const want = best.slice(0, this.active).map(b => b[1]);
    for (let k = 0; k < this.active; k++) { const p = this.pool[k]; if (p.lamp && !want.includes(p.lamp)) { p.cur -= dt * 5; if (p.cur <= 0) { p.cur = 0; p.lamp = null; } } }
    for (const l of want) { if (this.pool.some(p => p.lamp === l)) continue; const free = this.pool.slice(0, this.active).find(p => !p.lamp); if (!free) break; free.lamp = l; free.cur = 0; free.light.position.set(l.x, l.y - 0.3, l.z); free.light.color.setRGB(l.col[0], l.col[1] * 0.9, l.col[2] * 0.8); }
    for (let k = 0; k < this.active; k++) { const p = this.pool[k]; if (p.lamp && want.includes(p.lamp)) p.cur = Math.min(1, p.cur + dt * 4); p.light.intensity = p.cur * 55 * (p.lamp ? (p.lamp.power || 1) : 0); }
  }
}
