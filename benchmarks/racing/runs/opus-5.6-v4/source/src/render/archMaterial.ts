// One material for everything built from scanned plaster, stone, tiles, wood and metal: albedo, normal and AO/roughness come from array
// textures, the vertex stores which scan to use, its tint and its height above the pavement (for grime).
import * as THREE from 'three';
import { Assets } from '../core/assets.ts';
import type { Chunk } from '../world/batch.ts';
import { PBR_LAYERS } from '../world/batch.ts';
import { PBR_TILE } from '../world/tiles.ts';
import { lit } from './shared.ts';

/** Per layer: share of a second, rotated sampling (breaks up repeats), strength of large stains, normal strength, enlargement of the scan. */
const LOOK: Record<string, [number, number, number, number]> = { plasterA: [0.55, 0.8, 1.0, 1.9], plasterB: [0.55, 0.7, 0.9, 2.9], plasterC: [0.35, 0.5, 1.0, 2.0], plasterStone: [0, 0.5, 1.0, 1.25], stoneCream: [0, 0.5, 1.0, 1.15], stoneBlock: [0, 0.55, 1.0, 1], stoneDry: [0, 0.45, 1.0, 1.1], roofTile: [0, 0.55, 1.0, 1.95], paving: [0, 0.35, 1, 1], cobble: [0, 0.4, 1, 1], concrete: [0.4, 0.6, 1, 1], woodPaint: [0, 0.35, 0.8, 1], woodRaw: [0, 0.3, 1, 1], metalPaint: [0.4, 0.2, 0.6, 1], fabric: [0, 0.1, 0.8, 1], boulder: [0.4, 0.3, 1, 1] };
export async function loadArch(a: Assets, means: Record<string, number[]>) {
  const kilo = new Set(['stoneCream', 'roofTile']), [al, no, ar] = await Promise.all([a.array(PBR_LAYERS.map(n => n + (kilo.has(n) ? '_k' : '_c')), true, 1024), a.array(PBR_LAYERS.map(n => n + '_n'), false, 1024), a.array(PBR_LAYERS.map(n => n + '_a'), false, 1024)]), N = PBR_LAYERS.length;
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.name = 'architecture'; m.userData.maps = { map: al.userData.file, normalMap: no.userData.file, size: 1024 };
  return lit(m, { key: 'arch', uniforms: { tAl: { value: al }, tNo: { value: no }, tAr: { value: ar }, uLay: { value: PBR_LAYERS.map(n => new THREE.Vector4(...LOOK[n])) }, uLayS: { value: PBR_LAYERS.map(n => 1 / (PBR_TILE[n] * LOOK[n][3])) }, uMean: { value: PBR_LAYERS.map(n => new THREE.Vector3(...(means[n] ?? [0.4, 0.4, 0.4]).map(v => 1 / Math.max(v, 0.02)))) } }, defines: { LAYERS: N },
    vert: [['#include <common>', '#include <common>\nattribute vec4 aC; attribute vec4 aN; varying vec4 vC; varying vec2 vAU; varying float vGr; uniform float uLayS[ LAYERS ];'], ['#include <begin_vertex>', '#include <begin_vertex>\nvC = vec4( aC.rgb * aC.rgb, floor( aC.a * 255.0 + 0.5 ) ); vGr = aN.w * 3.0; vAU = uv * uLayS[ int( vC.a ) ];']],
    frag: [['#include <common>', /* glsl */`#include <common>
precision highp sampler2DArray; uniform sampler2DArray tAl, tNo, tAr; uniform vec4 uLay[ LAYERS ]; uniform vec3 uMean[ LAYERS ]; varying vec4 vC; varying vec2 vAU; varying float vGr;
mat3 archFrame( vec3 e, vec3 n, vec2 uv ) { vec3 q0 = dFdx( e ), q1 = dFdy( e ); vec2 s0 = dFdx( uv ), s1 = dFdy( uv ); vec3 a = cross( q1, n ), b = cross( n, q0 ); vec3 T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float d = max( dot( T, T ), dot( B, B ) ), k = d == 0.0 ? 0.0 : inversesqrt( d ); return mat3( T * k, B * k, n ); }`],
      ['#include <map_fragment>', /* glsl */`
	float aL = floor( vC.a + 0.5 ); int aI = int( aL ); vec4 aP = uLay[ aI ]; vec3 aW = wposFromView( - vViewPosition ); vec3 aAlb = texture( tAl, vec3( vAU, aL ) ).rgb, aNt = texture( tNo, vec3( vAU, aL ) ).xyz * 2.0 - 1.0, aAr = texture( tAr, vec3( vAU, aL ) ).rgb;
#ifdef LOW_END
	float sv = 1.0; diffuseColor.rgb = aAlb * uMean[ aI ] * vC.rgb; float gm = smoothstep( 1.1, 0.0, vGr ) * 0.8; diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.50, 0.45, 0.38 ), gm ); float aRough = mix( aAr.g, 0.95, gm );
#else
	if ( aP.x > 0.0 ) { vec2 u2 = vec2( 0.8290 * vAU.x - 0.5592 * vAU.y, 0.5592 * vAU.x + 0.8290 * vAU.y ) * 0.61 + 0.37; vec3 n2 = texture( tNo, vec3( u2, aL ) ).xyz * 2.0 - 1.0; n2.xy = vec2( 0.8290 * n2.x + 0.5592 * n2.y, - 0.5592 * n2.x + 0.8290 * n2.y ); aAlb = mix( aAlb, texture( tAl, vec3( u2, aL ) ).rgb, aP.x ); aNt = mix( aNt, n2, aP.x ); }
	float hz = aW.x * 0.83 + aW.z * 0.56, st = texture( tAl, vec3( hz * 0.047, aW.y * 0.031 + aW.x * 0.009, 1.0 ) ).g * uMean[ 1 ].g, sv = texture( tAl, vec3( hz * 0.21, aW.y * 0.034, 1.0 ) ).g * uMean[ 1 ].g; // blotches and rain streaks
	diffuseColor.rgb = aAlb * uMean[ aI ] * vC.rgb * mix( 1.0, clamp( st * 0.75 + sv * 0.25, 0.35, 1.45 ), aP.y );
	float gn = texture( tAr, vec3( aW.xz * 0.11 + aW.y * 0.07, 0.0 ) ).g, gm = smoothstep( 1.25, 0.0, vGr + ( gn - 0.6 ) * 0.9 + ( sv - 1.0 ) * 0.6 ) * 0.85; diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.50, 0.45, 0.38 ), gm ); float aRough = mix( aAr.g, 0.95, gm );
#endif`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( aRough, 0.12, 1.0 );'],
      ['#include <normal_fragment_maps>', 'aNt.xy *= aP.z; normal = normalize( archFrame( - vViewPosition, normal, vAU ) * aNt );'],
      ['#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= aAr.r; reflectedLight.indirectSpecular *= mix( 0.4, 1.0, aAr.r );']] });
}
/** Packs a chunk: position, normal + grime, uv in metres, tint (square-root coded) + layer. Coarse triangles come first in the index. */
export function archGeometry(c: Chunk) {
  const n = c.pos.length / 3, g = new THREE.BufferGeometry(); let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < n; i++) { const x = c.pos[i * 3], z = c.pos[i * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, p = new Float32Array(n * 3), nn = new Int8Array(n * 4), cc = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const a = i * 3, b = i * 4; p[a] = c.pos[a] - cx; p[a + 1] = c.pos[a + 1]; p[a + 2] = c.pos[a + 2] - cz; nn[b] = Math.round(c.nor[a] * 127); nn[b + 1] = Math.round(c.nor[a + 1] * 127); nn[b + 2] = Math.round(c.nor[a + 2] * 127); nn[b + 3] = Math.round(Math.max(0, Math.min(1, c.grime[i] / 3)) * 127); for (let k = 0; k < 3; k++) cc[b + k] = Math.round(Math.sqrt(Math.max(0, Math.min(1, c.col[a + k]))) * 255); cc[b + 3] = c.layer[i]; }
  const N = new THREE.BufferAttribute(nn, 4, true), idx = c.idx.concat(c.fine); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', N); g.setAttribute('aN', N); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c.uv), 2)); g.setAttribute('aC', new THREE.BufferAttribute(cc, 4, true)); g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return { geometry: g, x: cx, z: cz, coarse: c.idx.length, total: idx.length };
}
