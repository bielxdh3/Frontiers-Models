// Shared uniforms and the material factory. Every lit material in the game is created through lit().
import * as THREE from 'three';
import { installChunks } from './glsl.ts';

export const CSM_ATLAS = { size: 4096 };
const v3 = () => new THREE.Vector3(), v4 = () => new THREE.Vector4();
const tiny = () => { const t = new THREE.DataTexture(new Uint8Array([255, 0, 1, 255]), 1, 1); t.needsUpdate = true; return t; };
/** One object, referenced by every program: updating a value here updates it everywhere. */
export const U: Record<string, THREE.IUniform> = {
  uTime: { value: 0 }, uSunDir: { value: v3().set(-1, 0.2, 0) }, uSunColor: { value: v3() }, uNight: { value: 0 },
  csmMap: { value: null }, csmMat: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) }, csmRect: { value: [0, 1, 2, 3].map(() => v4()) }, csmTexel: { value: v4() }, csmCount: { value: 3 },
  uSkyLut: { value: null }, uFogP: { value: new THREE.Vector4(0.0009, 0.012, 20, 1) }, uFogTint: { value: v3().set(1, 1, 1) },
  uVis: { value: tiny() }, uVisRect: { value: new THREE.Vector4(1e6, 1e6, 1, 1) }, /** light returned by sunlit walls and ground where the sky is hidden, relative to sky light */ uBounce: { value: v3().set(0.72, 0.50, 0.32) }, /** saturation of the diffuse sky light */ uAmbSat: { value: 1 },
  uLampData: { value: null }, uLampGrid: { value: null }, uLampRect: { value: new THREE.Vector4(1e6, 1e6, 1, 1) }, uLampOn: { value: 0 },
  uGlowPos: { value: Array.from({ length: 8 }, v4) }, uGlowCol: { value: Array.from({ length: 8 }, v3) }, uGlowN: { value: 0 }, /** car index that owns each headlight */ uSpotOwn: { value: v4().set(-1, -1, -1, -1) },
  uCarPos: { value: Array.from({ length: 6 }, v4) }, uCarDim: { value: Array.from({ length: 6 }, v4) }, uCarN: { value: 0 },
  uWind: { value: new THREE.Vector4(1, 0.25, 1, 0) },
};
export function initShared() { installChunks(CSM_ATLAS.size); }

export interface LitOpts {
  key?: string; /** car or cockpit: excluded from motion blur */ dyn?: boolean; defines?: Record<string, any>; uniforms?: Record<string, THREE.IUniform>;
  /** text replacements on the final shader source: [stage, anchor, code] - the code replaces the anchor and may contain it */ vert?: [string, string][]; frag?: [string, string][];
  transparentKeepAlpha?: boolean; lamps?: boolean; /** specular light is added on top of the tint instead of being faded with it */ glass?: boolean; /** alpha is MSAA coverage, not the data channel */ coverage?: boolean;
}
const all = new Set<THREE.Material>();
export function lit<T extends THREE.Material>(m: T, o: LitOpts = {}): T {
  const blend = m.transparent; m.defines = { ...(m.defines || {}), ...(o.defines || {}) }; if (!blend && !o.coverage) m.defines.DATA_ALPHA = o.dyn ? '2.0' : '0.0'; (m as any).fog = false;
  if (blend && o.transparentKeepAlpha !== false && m.blending === THREE.NormalBlending) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; }
  if (o.glass) { m.blendSrc = THREE.OneFactor; (o.frag ??= []).push(['#include <opaque_fragment>', 'float gF = clamp( dot( totalSpecular, vec3( 0.3333 ) ) * 0.0 + 0.04 + 0.96 * pow( 1.0 - clamp( dot( normal, geometryViewDir ), 0.0, 1.0 ), 5.0 ), 0.0, 1.0 ); float gA = clamp( diffuseColor.a + gF * ( 1.0 - diffuseColor.a ), 0.0, 1.0 ); gl_FragColor = vec4( totalDiffuse * diffuseColor.a + totalSpecular + totalEmissiveRadiance, gA );']); }
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, o.uniforms || {}); const rep = (src: string, list: [string, string][], st: string) => { for (const [a, b] of list) { if (!src.includes(a)) throw new Error(`shader anchor missing in ${st} (${o.key}): ${a}`); src = src.replace(a, () => b); } return src; };
    sh.vertexShader = rep(sh.vertexShader, o.vert || [], 'vertex'); sh.fragmentShader = rep(sh.fragmentShader, o.frag || [], 'fragment');
  };
  const key = o.key || 'lit'; m.customProgramCacheKey = () => key + (m.defines?.USE_LAMPS !== undefined ? ':L' : '') + (m.defines?.LOW_END !== undefined ? ':l' : ''); m.userData.night = o.lamps !== false; if (lowEnd) m.defines!.LOW_END = ''; if (U.uNight.value > 0.5 && m.userData.night) m.defines!.USE_LAMPS = ''; all.add(m); return m;
}
/** Night builds of the shaders evaluate the lamp grid; golden hour does not pay for it. */
export function setLamps(on: boolean) { for (const m of all) { if (!m.userData.night) continue; const has = m.defines!.USE_LAMPS !== undefined; if (on && !has) { m.defines!.USE_LAMPS = ''; m.needsUpdate = true; } else if (!on && has) { delete m.defines!.USE_LAMPS; m.needsUpdate = true; } } }
/** The Low preset compiles leaner variants: four shadow taps, one scan per surface, plain Lambert lamps. */
let lowEnd = false;
export function setLowEnd(on: boolean) { lowEnd = on; for (const m of all) { const has = m.defines!.LOW_END !== undefined; if (on && !has) { m.defines!.LOW_END = ''; m.needsUpdate = true; } else if (!on && has) { delete m.defines!.LOW_END; m.needsUpdate = true; } } }
export function litMaterials() { return all; }
export function forget(m: THREE.Material) { all.delete(m); }

// ---- full-screen passes -----------------------------------------------------------------------------------
const quadGeo = new THREE.BufferGeometry(); quadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); quadGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
const quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(quadGeo); quad.frustumCulled = false; quadScene.add(quad); quadScene.matrixWorldAutoUpdate = false;
export const FS_VERT = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
export function pass(frag: string, uniforms: Record<string, THREE.IUniform>, defines: Record<string, any> = {}, extra: Partial<THREE.ShaderMaterialParameters> = {}) { return new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false, ...extra }); }
export function blit(r: THREE.WebGLRenderer, m: THREE.Material, target: THREE.WebGLRenderTarget | null, clear = false) { quad.material = m; const a = r.autoClear; r.autoClear = clear; r.setRenderTarget(target); r.render(quadScene, quadCam); r.autoClear = a; }
export { quadScene, quadCam };
