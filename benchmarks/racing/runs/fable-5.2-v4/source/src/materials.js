// Asset loading + material factory. All primary surfaces use file-backed scanned PBR sets (Poly Haven / ambientCG, CC0).
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

export const G = { // uniforms shared by every patched material
  uTime: { value: 0 }, uSunDirView: { value: new THREE.Vector3(0, 0.2, -1) }, uFogSun: { value: new THREE.Color(1, 0.7, 0.4) }, uFogSunPow: { value: 6 },
  uWind: { value: new THREE.Vector2(1, 0.3) }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color(1, 0.8, 0.6) }, uNight: { value: 0 },
};
export const registry = new Set(); // every lit material (for CSM setup + pipeline audit)
let maxAniso = 16; let csmRef = null;
export const texInfo = new Map(); // texture.uuid -> {file, w, h}

export function setCSM(csm) { csmRef = csm; for (const m of registry) applyCSM(m); }
function applyCSM(mat) {
  if (!csmRef || mat.userData.noCSM) { install(mat); return; }
  mat.onBeforeCompile = () => { }; csmRef.setupMaterial(mat); mat.userData.csmHook = mat.onBeforeCompile; install(mat); mat.needsUpdate = true;
}
function install(mat) {
  mat.onBeforeCompile = (shader, renderer) => {
    if (mat.userData.csmHook) mat.userData.csmHook(shader, renderer);
    for (const k in G) shader.uniforms[k] = G[k];
    if (mat.isMeshStandardMaterial && mat.fog !== false) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nuniform vec3 uSunDirView; uniform vec3 uFogSun; uniform float uFogSunPow;')
        .replace('#include <fog_fragment>', `#ifdef USE_FOG
          float fogF = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
          float sunAmt = pow( max( dot( normalize( -vViewPosition ), uSunDirView ), 0.0 ), uFogSunPow );
          gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( fogColor, uFogSun, sunAmt ), fogF );
        #endif`);
    }
    for (const p of (mat.userData.patches || [])) p(shader, renderer);
  };
  const key = (mat.userData.pkeys || []).join('|') + (mat.userData.csmHook ? 'csm' : '');
  mat.customProgramCacheKey = () => key;
}
// add a shader patch to a material (chained after CSM + fog patches)
export function patch(mat, key, fn) { (mat.userData.patches ||= []).push(fn); (mat.userData.pkeys ||= []).push(key); install(mat); return mat; }
export function unregister(mat) { registry.delete(mat); }
export function register(mat) { if (!registry.has(mat)) { registry.add(mat); applyCSM(mat); } return mat; }

export class Assets {
  constructor(renderer) {
    this.renderer = renderer; maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy()); this.maxAniso = maxAniso;
    this.manager = new THREE.LoadingManager(); this.loader = new THREE.TextureLoader(this.manager); this.tex = new Map(); this.pending = []; this.total = 0; this.done = 0; this.onProgress = null;
  }
  _track(p) { this.total++; const q = p.then(v => { this.done++; this.onProgress && this.onProgress(this.done, this.total); return v; }); this.pending.push(q); return q; }
  texture(file, { srgb = false, repeat = true, aniso = maxAniso } = {}) {
    const key = file + (srgb ? ':s' : ''); if (this.tex.has(key)) return this.tex.get(key);
    const t = new THREE.Texture(); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.userData.file = file;
    this._track(new Promise((res, rej) => this.loader.load(file, (lt) => { t.image = lt.image; t.needsUpdate = true; texInfo.set(t.uuid, { file, w: lt.image.width, h: lt.image.height }); res(t); }, undefined, () => rej(new Error('texture failed: ' + file)))));
    this.tex.set(key, t); return t;
  }
  set(id) { return { map: this.texture(`assets/tex/${id}_diff.jpg`, { srgb: true }), normalMap: this.texture(`assets/tex/${id}_nor.jpg`), arm: `assets/tex/${id}_arm.jpg` }; }
  // standard PBR material from a scanned set
  pbr(id, { repeat = 1, color = 0xffffff, rough = 1, arm = true, normalScale = 1, side = THREE.FrontSide, vertexColors = false, metal = 0, envInt = 1, noMap = false } = {}) {
    const s = noMap ? { map: null, normalMap: this.texture(`assets/tex/${id}_nor.jpg`), arm: `assets/tex/${id}_arm.jpg` } : this.set(id); const m = new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normalMap, color, roughness: rough, metalness: metal, side, vertexColors, envMapIntensity: envInt });
    m.normalScale.set(normalScale, normalScale);
    if (arm) { const a = this.texture(s.arm); m.roughnessMap = a; m.aoMap = a; if (metal > 0) m.metalnessMap = a; }
    m.userData.pbrSet = id; m.userData.repeat = repeat; m.name = id;
    if (repeat !== 1) patch(m, 'rep' + repeat, sh => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv *= ${repeat.toFixed(4)};\n#endif\n#ifdef USE_NORMALMAP\n vNormalMapUv *= ${repeat.toFixed(4)};\n#endif\n#ifdef USE_ROUGHNESSMAP\n vRoughnessMapUv *= ${repeat.toFixed(4)};\n#endif\n#ifdef USE_AOMAP\n vAoMapUv *= ${repeat.toFixed(4)};\n#endif`); });
    return register(m);
  }
  hdr(file) { return this._track(new Promise((res, rej) => new RGBELoader().setDataType(THREE.FloatType).load(file, t => res(t), undefined, rej))); }
  async ready() { await Promise.all(this.pending); }
}

// Scan an equirect float HDR for the brightest region -> light direction + colour
export function findSun(tex) {
  const { data, width: w, height: h } = tex.image; let best = 0, bi = 0; const st = Math.max(1, Math.floor(w / 1024));
  for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) { const k = (y * w + x) * 4; const l = data[k] * 0.2126 + data[k + 1] * 0.7152 + data[k + 2] * 0.0722; if (l > best) { best = l; bi = k / 4; } }
  const x = bi % w, y = Math.floor(bi / w); const u = (x + 0.5) / w, v = 1 - (y + 0.5) / h;
  // RGBELoader keeps file order (row 0 = top of the panorama) and sets flipY
  const lat = (v - 0.5) * Math.PI, th = (u - 0.5) * Math.PI * 2;
  return { u, v, elevation: lat, theta: th, peak: best };
}
