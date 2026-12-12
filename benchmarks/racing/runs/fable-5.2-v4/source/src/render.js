// Desktop rendering pipeline: HDRI IBL + cascaded shadow maps + N8AO + MSAA/SMAA + bloom + god rays + AgX tone mapping + background-only motion blur.
import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, SMAAEffect, SMAAPreset, Effect, EffectAttribute, BlendFunction, VignetteEffect, GodRaysEffect, KernelSize } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { CSM } from 'three/addons/csm/CSM.js';
import { G, setCSM, findSun } from './materials.js';

const motionBlurFrag = /* glsl */`
uniform mat4 uInvViewProj; uniform mat4 uPrevViewProj; uniform float uStrength; uniform vec4 uCarRect; uniform float uNearProtect;
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec4 ndc = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec4 wp = uInvViewProj * ndc; wp /= wp.w;
  vec4 pp = uPrevViewProj * wp; vec2 puv = pp.xy / pp.w * 0.5 + 0.5;
  vec2 vel = (uv - puv) * uStrength;
  float vz = -getViewZ(depth);
  float protect = smoothstep(uNearProtect, uNearProtect * 2.2, vz);
  vec2 d = max(uCarRect.xy - uv, uv - uCarRect.zw);
  float inside = 1.0 - smoothstep(-0.015, 0.03, max(d.x, d.y));
  vel *= protect * (1.0 - inside);
  float l = length(vel); if (l > 0.035) vel *= 0.035 / l;
  vec4 acc = inputColor; float wsum = 1.0;
  for (int i = 1; i < 9; i++) {
    vec2 suv = uv - vel * (float(i) / 8.0);
    vec2 d2 = max(uCarRect.xy - suv, suv - uCarRect.zw);
    float w = smoothstep(-0.01, 0.02, max(d2.x, d2.y)); // never drag car pixels into the blur
    acc += texture2D(inputBuffer, suv) * w; wsum += w;
  }
  outputColor = acc / wsum;
}`;
class MotionBlurEffect extends Effect {
  constructor() { super('BgMotionBlur', motionBlurFrag, { attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION, uniforms: new Map([['uInvViewProj', new THREE.Uniform(new THREE.Matrix4())], ['uPrevViewProj', new THREE.Uniform(new THREE.Matrix4())], ['uStrength', new THREE.Uniform(0.6)], ['uCarRect', new THREE.Uniform(new THREE.Vector4(2, 2, 2, 2))], ['uNearProtect', new THREE.Uniform(3.0)]]) }); }
}
const gradeFrag = /* glsl */`
uniform float uExposure; uniform float uSaturation; uniform float uContrast; uniform vec3 uTint; uniform vec2 uSunUv; uniform float uFlare; uniform vec3 uFlareColor; uniform float uAspect;
float ring(vec2 p, float r, float w) { return smoothstep(w, 0.0, abs(length(p) - r)); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  if (uFlare > 0.001) { // subtle procedural lens flare (ghosts + halo) along the sun -> centre axis
    vec2 a = vec2(uAspect, 1.0); vec2 s = (uSunUv - 0.5) * a; vec2 p = (uv - 0.5) * a; vec3 f = vec3(0.0);
    float glow = exp(-length(p - s) * 5.5) * 0.35; f += uFlareColor * glow;
    f += vec3(1.0, 0.6, 0.3) * exp(-length(p + s * 0.35) * 26.0) * 0.10;
    f += vec3(0.4, 0.7, 1.0) * exp(-length(p + s * 0.8) * 18.0) * 0.06;
    f += vec3(0.9, 0.5, 1.0) * ring(p + s * 0.55, 0.07, 0.012) * 0.035;
    f += vec3(1.0, 0.8, 0.5) * ring(p - s * 0.4, 0.035, 0.01) * 0.04;
    float streak = exp(-abs(p.y - s.y) * 90.0) * exp(-abs(p.x - s.x) * 2.2) * 0.22; f += uFlareColor * streak;
    c += f * uFlare;
  }
  c *= uExposure;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSaturation) * uTint;
  c = max(vec3(0.0), (c - 0.18) * uContrast + 0.18);
  outputColor = vec4(c, inputColor.a);
}`;
class GradeEffect extends Effect {
  constructor() { super('Grade', gradeFrag, { uniforms: new Map([['uExposure', new THREE.Uniform(1)], ['uSaturation', new THREE.Uniform(1.05)], ['uContrast', new THREE.Uniform(1.04)], ['uTint', new THREE.Uniform(new THREE.Vector3(1, 1, 1))], ['uSunUv', new THREE.Uniform(new THREE.Vector2(0.5, 0.5))], ['uFlare', new THREE.Uniform(0)], ['uFlareColor', new THREE.Uniform(new THREE.Vector3(1, 0.75, 0.45))], ['uAspect', new THREE.Uniform(16 / 9)]]) }); }
}

export const MODES = {
  golden: { hdr: 'assets/hdri/qwantani_sunset_puresky.hdr', sunAzimuth: [-1, 0, 0.42], minElevation: 0.16, sunColor: [1.0, 0.63, 0.36], sunIntensity: 7.5, envIntensity: 0.62, bgIntensity: 1.0, exposure: 0.82, fog: [0.80, 0.60, 0.50], fogSun: [1.6, 0.95, 0.5], fogDensity: 0.00042, tint: [1.03, 1.0, 0.96], night: 0 },
  night: { hdr: 'assets/hdri/qwantani_moonrise_puresky.hdr', sunAzimuth: [-0.75, 0, 1], minElevation: 0.3, sunColor: [0.55, 0.68, 1.0], sunIntensity: 0.55, envIntensity: 0.16, bgIntensity: 0.22, exposure: 1.0, fog: [0.02, 0.03, 0.055], fogSun: [0.06, 0.08, 0.13], fogDensity: 0.0008, tint: [0.96, 1.0, 1.06], night: 1 },
};
export const QUALITY = {
  high: { cascades: 3, shadowSize: 2048, msaa: 4, smaa: false, ao: true, aoHalf: false, aoSamples: 16, scale: 1, godrays: true, motionBlur: true, bloom: true, shadowFar: 200, flora: 1 },
  low: { cascades: 2, shadowSize: 1024, msaa: 0, smaa: true, ao: true, aoHalf: true, aoSamples: 8, scale: 0.75, godrays: false, motionBlur: false, bloom: true, shadowFar: 140, flora: 0.5 },
};

export class Gfx {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: true, preserveDrawingBuffer: true });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setPixelRatio(1); r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.12, 6000);
    this.scene.fog = new THREE.FogExp2(0xcc9977, 0.001);
    this.quality = 'high'; this.mode = 'golden'; this.hdrs = {}; this.envs = {}; this.sunDir = new THREE.Vector3(0.9, 0.2, -0.3).normalize();
    this.prevViewProj = new THREE.Matrix4(); this.pipeline = {}; this.carRect = new THREE.Vector4(2, 2, 2, 2); this.sunVisible = 0; this.blurStrength = 0.6;
    this.pmrem = new THREE.PMREMGenerator(r);
    // sun proxy for god rays
    this.sunMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false, depthWrite: false, transparent: true }));
    this.sunMesh.frustumCulled = false; this.sunMesh.renderOrder = -10;
  }
  size() { const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight; return [w, h]; }
  async loadEnv(assets) {
    for (const k of Object.keys(MODES)) { const t = await assets.hdr(MODES[k].hdr); t.mapping = THREE.EquirectangularReflectionMapping; this.hdrs[k] = t; this.envs[k] = this.pmrem.fromEquirectangular(t).texture; MODES[k].sun = findSun(t); }
  }
  // (re)build CSM + composer for a quality preset and lighting mode
  configure(quality, mode) {
    this.quality = quality; this.mode = mode; const Q = QUALITY[quality], M = MODES[mode]; const [w, h] = this.size(); const scene = this.scene, camera = this.camera, r = this.renderer;
    // --- sky / IBL
    const sun = M.sun; const az = Math.atan2(M.sunAzimuth[2], M.sunAzimuth[0]); const rot = sun.theta - az;
    scene.background = this.hdrs[mode]; scene.environment = this.envs[mode]; scene.backgroundRotation.set(0, rot, 0); scene.environmentRotation.set(0, rot, 0);
    scene.backgroundIntensity = M.bgIntensity; scene.environmentIntensity = M.envIntensity;
    const el = Math.max(sun.elevation, M.minElevation); // light elevation (kept a little above the disc so the low sun still lights the road)
    this.sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).normalize();
    this.sunDiscDir = new THREE.Vector3(Math.cos(az) * Math.cos(sun.elevation), Math.sin(sun.elevation), Math.sin(az) * Math.cos(sun.elevation)).normalize();
    scene.fog.color.setRGB(...M.fog); scene.fog.density = M.fogDensity; G.uFogSun.value.setRGB(...M.fogSun); G.uNight.value = M.night; G.uFogSunPow.value = M.night ? 3 : 5;
    G.uSunDir.value.copy(this.sunDir); G.uSunColor.value.setRGB(...M.sunColor).multiplyScalar(M.sunIntensity);
    // --- cascaded shadow maps
    if (this.csm) { this.csm.remove(); this.csm.dispose(); }
    const far = Q.shadowFar; const splits = Q.cascades === 3 ? [20 / far, 80 / far, 1] : [28 / far, 1];
    this.csm = new CSM({ maxFar: far, cascades: Q.cascades, mode: 'custom', customSplitsCallback: (n, near, f, out) => { for (const s of splits) out.push(s); }, parent: scene, shadowMapSize: Q.shadowSize, lightDirection: this.sunDir.clone().negate(), camera, lightIntensity: M.sunIntensity, lightMargin: 260, shadowBias: -0.00012 });
    this.csm.fade = true;
    for (const l of this.csm.lights) { l.color.setRGB(...M.sunColor); l.shadow.normalBias = 0.035; l.shadow.radius = 2.2; l.shadow.blurSamples = 12; }
    setCSM(this.csm);
    // --- post-processing
    if (this.composer) this.composer.dispose();
    r.setPixelRatio(Q.scale); r.setSize(w, h, false);
    const composer = this.composer = new EffectComposer(r, { frameBufferType: THREE.HalfFloatType, multisampling: Q.msaa });
    composer.addPass(new RenderPass(scene, camera));
    this.ao = null;
    if (Q.ao) { const ao = this.ao = new N8AOPostPass(scene, camera, w, h); ao.configuration.aoRadius = 1.7; ao.configuration.distanceFalloff = 1.2; ao.configuration.intensity = M.night ? 2.2 : 3.2; ao.configuration.aoSamples = Q.aoSamples; ao.configuration.denoiseSamples = 6; ao.configuration.denoiseRadius = 10; ao.configuration.halfRes = Q.aoHalf; ao.configuration.gammaCorrection = false; ao.configuration.color = new THREE.Color(0.02, 0.025, 0.05); composer.addPass(ao); }
    this.mb = null;
    if (Q.motionBlur) { this.mb = new MotionBlurEffect(); composer.addPass(new EffectPass(camera, this.mb)); }
    const fx = [];
    this.godrays = null;
    if (Q.godrays && !M.night) { this.sunMesh.material.color.setRGB(1.0, 0.72, 0.42); this.godrays = new GodRaysEffect(camera, this.sunMesh, { resolutionScale: 0.5, density: 0.93, decay: 0.93, weight: 0.38, exposure: 0.36, samples: 48, clampMax: 1, blur: true, kernelSize: KernelSize.SMALL }); fx.push(this.godrays); }
    if (Q.bloom) { this.bloom = new BloomEffect({ luminanceThreshold: M.night ? 0.7 : 1.15, luminanceSmoothing: 0.25, mipmapBlur: true, intensity: M.night ? 0.9 : 0.55, radius: 0.72, levels: 7 }); fx.push(this.bloom); }
    this.grade = new GradeEffect(); this.grade.uniforms.get('uExposure').value = M.exposure; this.grade.uniforms.get('uTint').value.set(...M.tint); this.grade.uniforms.get('uAspect').value = w / h; fx.push(this.grade);
    fx.push(new ToneMappingEffect({ mode: ToneMappingMode.AGX }));
    fx.push(new VignetteEffect({ offset: 0.32, darkness: 0.42 }));
    composer.addPass(new EffectPass(camera, ...fx));
    if (Q.smaa) composer.addPass(new EffectPass(camera, new SMAAEffect({ preset: SMAAPreset.HIGH })));
    composer.setSize(w, h);
    this.sunMesh.visible = !M.night;
    this.pipeline = { quality, mode, csmCascades: Q.cascades, csmShadowMapSize: Q.shadowSize, csmFar: far, ao: Q.ao ? 'N8AO' : 'off', aoHalfRes: Q.aoHalf, toneMapping: 'AgX', msaaSamples: Q.msaa, smaa: Q.smaa, postProcessing: 'EffectComposer(postprocessing)', bloom: Q.bloom, godRays: !!this.godrays, motionBlur: Q.motionBlur, renderScale: Q.scale, anisotropy: 0, hdri: M.hdr, sunElevationDeg: el * 180 / Math.PI };
    camera.aspect = w / h; camera.updateProjectionMatrix(); this.csm.updateFrustums();
  }
  resize() { const [w, h] = this.size(); if (!this.composer) return; this.renderer.setSize(w, h, false); this.composer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.csm.updateFrustums(); this.grade.uniforms.get('uAspect').value = w / h; }
  setFov(fov) { if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); this.csm.updateFrustums(); } }
  render(dt, { sunOccluded = false, speedBlur = 1 } = {}) {
    const cam = this.camera; cam.updateMatrixWorld(); G.uTime.value += dt;
    G.uSunDirView.value.copy(this.sunDiscDir).transformDirection(cam.matrixWorldInverse);
    this.sunMesh.position.copy(cam.position).addScaledVector(this.sunDiscDir, 4000); this.sunMesh.scale.setScalar(150); this.sunMesh.updateMatrix(); this.sunMesh.updateMatrixWorld(true);
    this.csm.update();
    // Staggered cascades: the near cascade renders every frame, the far ones take turns. A skipped cascade keeps its
    // previous shadow map AND its previous shadow matrix (three only refreshes the matrix when it renders the map),
    // so static shadows stay world-stable; only the coverage box lags by one frame.
    { const L = this.csm.lights; this.csmTick = (this.csmTick || 0) + 1; const far = L.length - 1; for (let i = 0; i < L.length; i++) { const sh = L[i].shadow; if (i === 0 || far <= 1 || this.csmTick < 4) { sh.autoUpdate = true; } else { sh.autoUpdate = false; sh.needsUpdate = (this.csmTick % far) === (i - 1); } } }
    const vp = _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (this.mb) { const u = this.mb.uniforms; u.get('uInvViewProj').value.copy(vp).invert(); u.get('uPrevViewProj').value.copy(this.prevViewProj); u.get('uStrength').value = this.blurStrength * speedBlur * Math.min(2, (1 / 60) / Math.max(dt, 1e-3)); u.get('uCarRect').value.copy(this.carRect); }
    // lens flare visibility
    const sp = _v.copy(this.sunMesh.position).project(cam); const onScreen = sp.z < 1 && Math.abs(sp.x) < 1.15 && Math.abs(sp.y) < 1.15;
    const target = (onScreen && !sunOccluded && !MODES[this.mode].night) ? 1 : 0; this.sunVisible += (target - this.sunVisible) * Math.min(1, dt * 6);
    this.grade.uniforms.get('uSunUv').value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5); this.grade.uniforms.get('uFlare').value = this.sunVisible * 0.8;
    this.renderer.info.reset();
    this.composer.render(dt);
    this.prevViewProj.copy(vp);
  }
}
const _m = new THREE.Matrix4(), _v = new THREE.Vector3();
