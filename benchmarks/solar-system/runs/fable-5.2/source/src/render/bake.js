// GPU texture baker: renders a procedural recipe into an equirectangular render target once.
// No image files are downloaded, so the app works offline and canvas capture is never tainted.
import * as THREE from 'three';
import { BAKE_VERT, bakeFrag } from './glsl.js';
import { RECIPES, RECIPE_PARAMS, EARTH_LAND, EARTH_WATER } from './recipes.js';
import { RING_FEATURES } from '../data/catalog.js';
import { mulberry32 } from '../core/units.js';

let _noise = null;
/** Seeded 64^3 RGBA lattice of random bytes: the source of every procedural noise in the app. */
export function noiseTexture() {
  if (_noise) return _noise;
  const N = 64, data = new Uint8Array(N * N * N * 4), rnd = mulberry32(0x5eed1234);
  for (let k = 0; k < data.length; k++) data[k] = (rnd() * 256) | 0;
  const t = new THREE.Data3DTexture(data, N, N, N);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.NoColorSpace;
  t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.wrapR = THREE.RepeatWrapping;
  t.unpackAlignment = 1; t.needsUpdate = true;
  _noise = t;
  return t;
}

export class Baker {
  constructor(renderer, { failAll = false } = {}) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    this.materials = new Map();
    this.maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.failAll = failAll;             // debug switch: simulate texture-generation failure
    this.failures = [];
    this.shaderError = null;
    this._mask = null;
    this._px = new Uint8Array(4);
  }

  /**
   * Start compiling every recipe program at once. With KHR_parallel_shader_compile the driver builds
   * them on worker threads, so the textures become available several times sooner than one by one.
   */
  precompile(jobs) {
    if (this.failAll) return;
    const scene = new THREE.Scene(), seen = new Set();
    for (const job of jobs) {
      const params = RECIPE_PARAMS[job.name] || { recipe: job.name };
      const key = `${params.recipe}:${job.entry || 'surface'}:${!!job.linear}`;
      if (seen.has(key) || !RECIPES[params.recipe]) continue;
      seen.add(key);
      const mat = this._material(params.recipe, job.entry || 'surface', !!job.linear);
      if (params.recipe === 'earth') mat.uniforms.uMask.value = this.earthMask();
      const m = new THREE.Mesh(this.quad.geometry, mat); m.frustumCulled = false; scene.add(m);
    }
    try { this.renderer.compile(scene, this.camera); } catch (err) { console.warn('[bake] precompile', err); }
  }

  /** Low-resolution land mask for Earth, rasterized from the hand-authored outlines. */
  earthMask() {
    if (this._mask) return this._mask;
    const W = 2048, H = 1024;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const X = (lon) => ((lon + 180) / 360) * W, Y = (lat) => ((90 - lat) / 180) * H;
    const draw = (polys, style) => {
      g.fillStyle = style;
      for (const poly of polys) {
        g.beginPath();
        poly.forEach(([lon, lat], k) => (k ? g.lineTo(X(lon), Y(lat)) : g.moveTo(X(lon), Y(lat))));
        g.closePath(); g.fill();
      }
    };
    g.filter = 'blur(3px)';
    draw(EARTH_LAND, '#fff');
    draw(EARTH_WATER, '#000');
    g.filter = 'none';
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
    this._mask = t;
    return t;
  }

  _material(recipeName, entry, linear) {
    const key = `${recipeName}:${entry}:${linear}`;
    let m = this.materials.get(key);
    if (!m) {
      const src = RECIPES[recipeName];
      if (!src) throw new Error(`unknown recipe ${recipeName}`);
      let frag = bakeFrag(src, entry);
      if (linear) frag = frag.replace('pow(clamp(s.rgb, 0.0, 1.0), vec3(1.0 / 2.2))', 'clamp(s.rgb, 0.0, 1.0)');
      m = new THREE.ShaderMaterial({
        vertexShader: BAKE_VERT, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false,
        uniforms: { uNoise: { value: noiseTexture() }, uSeed: { value: 0 }, uMask: { value: null }, uP: { value: new THREE.Vector4() }, uTone: { value: new THREE.Vector3(0.5, 0.5, 0.5) }, uTone2: { value: new THREE.Vector3(0.5, 0.5, 0.5) } },
      });
      this.materials.set(key, m);
    }
    return m;
  }

  /**
   * Bake `name` (a catalog recipe name) into a render target. Returns { target, texture, width, height }
   * or null when generation failed (the caller keeps its flat-colour fallback).
   */
  async bake(name, { width = 1024, entry = 'surface', linear = false, mipmaps = true } = {}) {
    if (this.failAll) { this.failures.push(name); return null; }
    const params = RECIPE_PARAMS[name] || { recipe: name };
    const height = width / 2;
    try {
      const mat = this._material(params.recipe, entry, linear);
      mat.uniforms.uSeed.value = params.seed || 0;
      if (params.uP) mat.uniforms.uP.value.fromArray(params.uP);
      if (params.uTone) mat.uniforms.uTone.value.fromArray(params.uTone);
      if (params.uTone2) mat.uniforms.uTone2.value.fromArray(params.uTone2);
      mat.uniforms.uMask.value = params.recipe === 'earth' ? this.earthMask() : null;
      this.quad.material = mat;
      const target = new THREE.WebGLRenderTarget(width, height, {
        depthBuffer: false, stencilBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat,
        generateMipmaps: mipmaps, minFilter: mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter,
        wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, anisotropy: this.maxAniso, colorSpace: THREE.NoColorSpace,
      });
      this.shaderError = null;
      const t0 = performance.now();
      if (this.renderer.compileAsync) { try { await this.renderer.compileAsync(this.scene, this.camera); } catch { /* fall through to a synchronous compile */ } }
      // other bakes may have run while this one awaited its program: bind this bake's state again
      mat.uniforms.uSeed.value = params.seed || 0;
      if (params.uP) mat.uniforms.uP.value.fromArray(params.uP);
      if (params.uTone) mat.uniforms.uTone.value.fromArray(params.uTone);
      if (params.uTone2) mat.uniforms.uTone2.value.fromArray(params.uTone2);
      this.quad.material = mat;
      const prev = this.renderer.getRenderTarget();
      // Warm-up: some drivers (ANGLE on Direct3D) finish compiling a program only at its first draw.
      // A throw-away draw into a tiny target absorbs that, so drawMs below is fill time and nothing else.
      if (!this._warm) this._warm = new THREE.WebGLRenderTarget(16, 8, { depthBuffer: false, stencilBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, generateMipmaps: false, colorSpace: THREE.NoColorSpace });
      this.renderer.setRenderTarget(this._warm);
      this.renderer.render(this.scene, this.camera);
      this.renderer.readRenderTargetPixels(this._warm, 0, 0, 1, 1, this._px);
      const t1 = performance.now();
      this.renderer.setRenderTarget(target);
      this.renderer.render(this.scene, this.camera);
      this.renderer.readRenderTargetPixels(target, 0, 0, 1, 1, this._px);     // forces completion, so drawMs is real GPU time
      this.renderer.setRenderTarget(prev);
      if (this.shaderError) { target.dispose(); throw new Error(this.shaderError); }
      return { target, texture: target.texture, width, height, compileMs: t1 - t0, drawMs: performance.now() - t1 };
    } catch (err) {
      this.failures.push(name);
      console.warn(`[bake] ${name} failed:`, err && err.message ? err.message : err);
      return null;
    }
  }
  dispose() {
    for (const m of this.materials.values()) m.dispose();
    this.materials.clear();
    if (this._mask) this._mask.dispose(); this._mask = null;
    if (this._warm) this._warm.dispose(); this._warm = null;
  }
}

// ---- ring profiles: colour and opacity as a function of radius, generated on the CPU ------------
const ringCache = new Map();
/**
 * 1D RGBA texture for a ring system. Radial coordinate runs from rings.inner to rings.outer
 * (planet equatorial radii). Opacities are illustrative; faint systems are exaggerated and labelled so.
 */
export function ringTexture(planetId, rings) {
  if (ringCache.has(planetId)) return ringCache.get(planetId);
  const N = 2048, data = new Uint8Array(N * 4), rnd = mulberry32(planetId.length * 7919 + planetId.charCodeAt(0));
  const noise = new Float32Array(N);
  for (let k = 0; k < N; k++) noise[k] = rnd();
  const smooth = (k, w) => { let s = 0; for (let j = -w; j <= w; j++) s += noise[(k + j + N) % N]; return s / (2 * w + 1); };
  const put = (k, r, g, b, a) => { data[k * 4] = r * 255; data[k * 4 + 1] = g * 255; data[k * 4 + 2] = b * 255; data[k * 4 + 3] = Math.max(0, Math.min(1, a)) * 255; };
  const f = RING_FEATURES[planetId];
  for (let k = 0; k < N; k++) {
    const r = rings.inner + ((k + 0.5) / N) * (rings.outer - rings.inner);
    let a = 0, col = [0.8, 0.74, 0.62];
    if (planetId === 'saturn') {
      const fine = 0.55 + 0.9 * (smooth(k, 1) - 0.5) + 0.6 * (smooth(k, 8) - 0.5);
      const band = (id) => f.find((x) => x.id === id);
      const inside = (x) => r >= x.inner && r < x.outer;
      if (inside(band('D'))) { a = 0.02; col = [0.6, 0.58, 0.55]; }
      else if (inside(band('C'))) { a = 0.10 + 0.12 * fine * ((r - 1.239) / 0.288); col = [0.52, 0.47, 0.42]; }
      else if (inside(band('B'))) { a = 0.72 + 0.3 * fine; col = [0.86, 0.78, 0.64]; if (r > 1.9) a *= 1.05; }
      else if (inside(band('cassini'))) { a = 0.05 + 0.06 * fine; col = [0.5, 0.46, 0.42]; }
      else if (inside(band('A'))) { a = 0.48 + 0.2 * fine; col = [0.82, 0.76, 0.66]; }
      else if (inside(band('F'))) { a = 0.3; col = [0.8, 0.78, 0.72]; }
      if (inside(band('encke')) || inside(band('keeler'))) a = 0;
      col = col.map((c) => c * (0.92 + 0.16 * smooth(k, 3)));
    } else if (planetId === 'uranus' || planetId === 'neptune') {
      const base = planetId === 'uranus' ? [0.42, 0.44, 0.46] : [0.5, 0.46, 0.44];
      const half = (rings.outer - rings.inner) / N;
      f.forEach((rc, idx) => {
        const w = planetId === 'uranus' ? (idx === f.length - 1 ? 3.2 : 1.2) * half : (idx === f.length - 1 ? 3.0 : 2.0) * half;
        const d = Math.abs(r - rc) / w;
        if (d < 1) a = Math.max(a, (planetId === 'uranus' ? (idx === f.length - 1 ? 0.75 : 0.45) : (idx === f.length - 1 ? 0.3 : 0.16)) * (1 - d * d));
      });
      col = base;
    } else if (planetId === 'jupiter') {
      const main = f.find((x) => x.id === 'main'), halo = f.find((x) => x.id === 'halo');
      if (r >= main.inner && r < main.outer) a = 0.07 * (0.6 + 0.4 * smooth(k, 4));
      else if (r >= halo.inner && r < halo.outer) a = 0.02 * ((r - halo.inner) / (halo.outer - halo.inner));
      col = [0.62, 0.5, 0.42];
    }
    put(k, col[0], col[1], col[2], a);
  }
  const t = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true; t.needsUpdate = true;
  ringCache.set(planetId, t);
  return t;
}
