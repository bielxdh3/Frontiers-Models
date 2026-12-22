// Paint, glass, rubber, metal, lamps. Car paint = metallic base under a clear coat, reflecting a live cube map of the surroundings.
import * as THREE from 'three';
import { U, lit } from '../render/shared.ts';
import type { Livery } from './livery.ts';

export const CAR_CUBE = { value: null as THREE.Texture | null }, CUBE_ON = { value: 0 }, CUBE_POS = { value: new THREE.Vector3() };
/** Reflections sample the live cube (parallax corrected against a street-sized box) blended over the sky PMREM. */
const CUBE_PARS = /* glsl */`
uniform samplerCube uCarCube; uniform float uCubeOn; uniform vec3 uCubePos;
#ifndef USE_ENVMAP
vec3 getIBLRadiance( const in vec3 v, const in vec3 n, const in float r ) { return vec3( 0.0 ); }
#endif
vec3 carReflect( vec3 vd, vec3 n, float rough ) {
	vec3 r = normalize( ( vec4( reflect( - vd, n ), 0.0 ) * viewMatrix ).xyz ); vec3 base = getIBLRadiance( vd, n, rough ); if ( uCubeOn <= 0.0 ) return base;
	vec3 p = wposFromView( - vViewPosition ) - uCubePos; vec3 b = vec3( 13.0, 9.0, 13.0 ); vec3 t = ( sign( r ) * b - p ) / ( r + sign( r ) * 1e-4 ); float k = min( t.x, min( t.y, t.z ) ); vec3 q = p + r * max( k, 0.0 ); q = mix( r, normalize( q ), 0.75 );
	vec3 c = textureLod( uCarCube, q, rough * 7.0 ).rgb; return mix( base, c, uCubeOn * ( 1.0 - smoothstep( 0.35, 0.6, rough ) ) );
}`;
const REFL: [string, string][] = [['#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + CUBE_PARS], ['#include <lights_fragment_maps>', '@@MAPS']];
function reflective(frag: [string, string][]): [string, string][] { const maps = THREE.ShaderChunk.lights_fragment_maps.replace('getIBLRadiance( geometryViewDir, geometryNormal, material.roughness )', 'carReflect( geometryViewDir, geometryNormal, material.roughness )').replace('getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness )', 'carReflect( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness )'); return [...REFL.map(([a, b]) => [a, b === '@@MAPS' ? maps : b] as [string, string]), ...frag]; }
const CU = { uCarCube: CAR_CUBE, uCubeOn: CUBE_ON, uCubePos: CUBE_POS };
const v = (c: number[]) => new THREE.Vector3(c[0], c[1], c[2]);

export function paintMaterial(L: Livery, decals: THREE.Texture | null, kind: number) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: L.metal, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.035, side: THREE.FrontSide }); m.name = 'carPaint';
  const u = { uBase: { value: v(L.base) }, uSecond: { value: v(L.second) }, uAccent: { value: v(L.accent) }, uLiv: { value: new THREE.Vector4(L.pattern, L.number, kind, L.metal) }, tDecal: { value: decals }, ...CU }; m.userData.u = u;
  return lit(m, { key: 'paint' + (decals ? 'D' : ''), dyn: true, uniforms: u, defines: { SHADOW_SOFT: '0.5', ...(decals ? { USE_DECALS: '' } : {}) }, vert: [['#include <common>', '#include <common>\nvarying vec3 vCP; varying vec3 vCN;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvCP = position; vCN = normal;']], frag: reflective([['#include <common>', /* glsl */`#include <common>
varying vec3 vCP; varying vec3 vCN; uniform vec3 uBase, uSecond, uAccent; uniform vec4 uLiv; uniform sampler2D tDecal;
float aa( float d ) { float w = max( fwidth( d ), 1e-5 ); return clamp( 0.5 - d / w, 0.0, 1.0 ); } // 1 inside (d < 0)
float bandD( float x, float c, float h ) { return abs( x - c ) - h; }
/** x: secondary colour, y: accent colour */
vec2 livery( vec3 p, vec3 n ) {
	float P = uLiv.x, ax = abs( p.x ), up = smoothstep( 0.25, 0.45, n.y ), sd = 1.0 - smoothstep( 0.35, 0.6, n.y ); vec2 o = vec2( 0.0 ); float slant = p.z - ( p.y - 0.5 ) * 0.75;
	if ( P < 0.5 ) { float b = bandD( ax, 0.195, 0.085 ); o.x = aa( b ); o.y = aa( bandD( ax, 0.315, 0.010 ) ); o *= step( 0.42, p.y ); o.y = max( o.y, sd * aa( bandD( p.y, 0.262, 0.018 ) ) * step( -1.0, p.z ) * step( p.z, 1.0 ) ); }
	else if ( P < 1.5 ) { float w = 0.10 + 0.05 * p.z; o.x = aa( bandD( p.x, 0.34, 0.115 ) ) * step( 0.42, p.y ); o.y = aa( bandD( p.x, 0.17, 0.014 ) ) * step( 0.42, p.y ); o.x = max( o.x, sd * aa( bandD( slant, 0.93, 0.13 ) ) ); o.y = max( o.y, sd * aa( bandD( slant, 0.735, 0.022 ) ) ); }
	else if ( P < 2.5 ) { float e = p.y - ( 0.515 + 0.075 * p.z + 0.03 * sin( p.z * 1.4 ) ); o.x = aa( e ) * smoothstep( 0.0, 0.01, 1.0 ) ; o.y = aa( bandD( e, 0.028, 0.012 ) ); }
	else if ( P < 3.5 ) { float e = - ( slant - 0.62 ); o.x = max( aa( e ) * step( p.y, 2.0 ), up * aa( ax - 0.40 ) * step( p.z, -0.55 ) ); float r = aa( abs( ax - 0.40 ) - 0.012 ) * up * step( p.z, -0.55 ); o.y = max( r, aa( bandD( slant, 0.565, 0.018 ) ) ); }
	else if ( P < 4.5 ) { o.x = aa( bandD( ax, 0.0, 0.150 ) ) * step( 0.42, p.y ); o.y = max( aa( bandD( ax, 0.185, 0.009 ) ) * step( 0.42, p.y ), sd * aa( bandD( p.y - 0.06 * p.z, 0.585, 0.013 ) ) ); }
	else { float k = slant - 0.28; for ( int i = 0; i < 4; i ++ ) { float c = 0.17 * float( i ) + 0.12 * float( i ) * 0.35; float b = aa( bandD( k, c, 0.062 - 0.010 * float( i ) ) ); if ( ( i & 1 ) == 0 ) o.x = max( o.x, b ); else o.y = max( o.y, b ); } o *= sd; o.x = max( o.x, aa( bandD( ax, 0.0, 0.05 ) ) * up * step( 0.42, p.y ) ); }
	return o;
}
#ifdef USE_DECALS
vec4 decalAt( vec2 uv, vec4 r ) { if ( uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0 ) return vec4( 0.0 ); return texture2D( tDecal, r.xy + uv * r.zw ); }
#endif`], ['#include <color_fragment>', /* glsl */`
	vec3 cn = normalize( vCN ); vec2 lv = livery( vCP, cn ); vec3 body = mix( uBase, uSecond, lv.x ); body = mix( body, uAccent, lv.y ); float flat_ = max( lv.x, lv.y ); float dec = 0.0;
	#ifdef USE_DECALS
	{ // number roundels: doors, bonnet and tail; small sponsor strips on the sills and wing mirrors
		float s = sign( vCP.x ); vec2 nPos = uLiv.z < 0.5 ? vec2( 0.035, 0.575 ) : vec2( 0.06, 0.64 ); vec2 q = vec2( - s * ( vCP.z - nPos.x ), vCP.y - nPos.y ) / 0.40 + 0.5; float side = step( 0.5, abs( cn.x ) ) * step( 0.6, abs( vCP.x ) );
		float d10 = floor( uLiv.y / 10.0 + 0.001 ), d1 = uLiv.y - d10 * 10.0; bool two = d10 > 0.5;
		for ( int k = 0; k < 2; k ++ ) { vec2 g = q; float on = side; if ( k == 1 ) { g = vec2( - vCP.x, ( vCP.z + ( uLiv.z < 0.5 ? 1.36 : 1.30 ) ) * 1.02 ) / 0.46 + 0.5; on = step( 0.6, cn.y ) * step( vCP.z, -0.7 ); } if ( on < 0.5 || abs( g.x - 0.5 ) > 0.55 || abs( g.y - 0.5 ) > 0.55 ) continue; float disc = aa( ( length( g - 0.5 ) - 0.49 ) ); body = mix( body, vec3( 0.72, 0.70, 0.65 ), disc ); dec = max( dec, disc ); body = mix( body, uAccent * 0.25, aa( abs( length( g - 0.5 ) - 0.468 ) - 0.008 ) );
			vec2 a = ( g - vec2( two ? 0.5 : 0.31, 0.21 ) ) / vec2( 0.38, 0.58 ); float ink = 0.0; if ( two ) { ink = max( decalAt( a + vec2( 0.93, 0.0 ), vec4( d10 * 0.1, 0.75, 0.1, 0.25 ) ).r, decalAt( a - vec2( -0.03, 0.0 ), vec4( d1 * 0.1, 0.75, 0.1, 0.25 ) ).r ); } else ink = decalAt( a, vec4( d1 * 0.1, 0.75, 0.1, 0.25 ) ).r; body = mix( body, vec3( 0.012 ), clamp( ( ink - 0.5 ) / max( fwidth( ink ), 1e-4 ) + 0.5, 0.0, 1.0 ) * step( length( g - 0.5 ), 0.47 ) ); }
		vec2 sl = vec2( - s * ( vCP.z - 0.02 ) / 0.92 + 0.5, ( vCP.y - ( uLiv.z < 0.5 ? 0.322 : 0.342 ) ) / 0.066 ); float str = decalAt( sl, vec4( 0.0, 0.625, 1.0, 0.0718 ) ).r * step( 0.5, abs( cn.x ) ) * step( 0.6, abs( vCP.x ) ); body = mix( body, dot( body, vec3( 0.33 ) ) > 0.18 ? vec3( 0.015 ) : vec3( 0.70, 0.68, 0.63 ), clamp( ( str - 0.5 ) / max( fwidth( str ), 1e-4 ) + 0.5, 0.0, 1.0 ) ); dec = max( dec, str );
	}
	#endif
	diffuseColor.rgb = body;`], ['#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * ( 1.0 - max( flat_, dec ) * 0.75 );'], ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix( roughness, 0.5, max( flat_, dec ) * 0.6 );']]) });
}
/** Everything opaque that is not paint: colour, roughness and metalness come per vertex. */
export function trimMaterial() { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: THREE.DoubleSide }); m.name = 'carTrim'; return lit(m, { key: 'trim', dyn: true, uniforms: CU, defines: { SHADOW_SOFT: '0.5' }, vert: [['#include <common>', '#include <common>\nattribute vec2 rm; varying vec2 vRM; varying vec3 vCP;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvRM = rm; vCP = position;']], frag: reflective([['#include <common>', '#include <common>\nvarying vec2 vRM; varying vec3 vCP;'], ['#include <color_fragment>', /* glsl */`#include <color_fragment>
	if ( vRM.x > 2.5 ) { vec2 h = vec2( vCP.x + vCP.z * 0.35, vCP.y ) * 62.0; h.x *= 0.866; h.y += mod( floor( h.x ), 2.0 ) * 0.5; vec2 c = abs( fract( h ) - 0.5 ); float e = max( c.x * 0.9 + c.y * 0.5, c.y ); float w = fwidth( e ); diffuseColor.rgb *= mix( mix( 0.12, 1.6, smoothstep( 0.36 - w, 0.42 + w, e ) ), 0.62, smoothstep( 0.15, 0.6, w ) ); }
	else if ( vRM.x > 1.5 ) { vec3 q = vCP * 190.0; float w1 = step( 0.5, fract( ( q.x + q.y + q.z ) * 0.25 ) ), f = clamp( fwidth( q.x ) * 0.5, 0.0, 1.0 ); diffuseColor.rgb *= mix( mix( 0.55, 1.45, w1 ), 1.0, f ); }`], ['#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x > 2.5 ? 0.6 : vRM.x > 1.5 ? 0.46 : vRM.x;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;']]) }); }
export function glassMaterial(tint: number[], opacity: number, name: string) { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(tint[0], tint[1], tint[2]), transparent: true, opacity, roughness: 0.03, metalness: 0, side: THREE.FrontSide, depthWrite: false }); m.name = name; return lit(m, { key: 'glass', dyn: true, glass: true, uniforms: CU, frag: reflective([]) }); }
/** Lamps: vertex attribute lid selects the channel; one uniform vector per car drives them. */
export function lampMaterial() { const u = { uLampK: { value: new THREE.Vector4(0, 0.2, 0, 0) }, uLampR: { value: 0 } }; const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0, side: THREE.DoubleSide }); m.name = 'carLamps'; m.userData.u = u; return lit(m, { key: 'lamps', dyn: true, uniforms: u, vert: [['#include <common>', '#include <common>\nattribute float lid; varying float vLid;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvLid = lid;']], frag: [['#include <common>', '#include <common>\nvarying float vLid; uniform vec4 uLampK; uniform float uLampR;'], ['#include <emissivemap_fragment>', /* glsl */`
	if ( vLid < 1.5 ) { diffuseColor.rgb = vec3( 0.55 ); totalEmissiveRadiance = vec3( 1.0, 0.93, 0.82 ) * uLampK.x; }
	else if ( vLid < 2.5 ) { diffuseColor.rgb = vec3( 0.16, 0.004, 0.003 ); totalEmissiveRadiance = vec3( 1.0, 0.030, 0.012 ) * uLampK.y; }
	else if ( vLid < 3.5 ) { diffuseColor.rgb = vec3( 0.16, 0.004, 0.003 ); totalEmissiveRadiance = vec3( 1.0, 0.045, 0.016 ) * uLampK.z; }
	else if ( vLid < 4.5 ) { diffuseColor.rgb = vec3( 0.02 ); totalEmissiveRadiance = vec3( 0.35, 0.55, 1.0 ) * uLampK.w; }
	else { diffuseColor.rgb = vec3( 0.4 ); totalEmissiveRadiance = vec3( 1.0, 0.95, 0.88 ) * uLampR; }`]] }); }
export function tyreMaterial(n: THREE.Texture | null) { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.018, 0.0178, 0.0175), roughness: 0.86, metalness: 0, normalMap: n }); m.name = 'tyre'; if (n) m.normalScale.set(1.2, 1.2); return lit(m, { key: 'tyre', dyn: true, defines: { SHADOW_SOFT: '0.5' } }); }
export { U };

/** Cabin upholstery: scanned leather and suede mapped along the dominant axis in car space, tinted per vertex. */
export function cabinMaterial(M: { leather: any; suede: any; means: Record<string, number[]> }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide }); m.name = 'cabin'; const inv = (n: string) => new THREE.Vector3(...M.means[n].map(v => 1 / v)); const u = { uCabinM: CABIN_M, tL: { value: M.leather.map }, tLN: { value: M.leather.normalMap }, tLA: { value: M.leather.arm }, tS: { value: M.suede.map }, tSN: { value: M.suede.normalMap }, tSA: { value: M.suede.arm }, uLm: { value: inv('leather') }, uSm: { value: inv('suede') } };
  return lit(m, { key: 'cabin', dyn: true, uniforms: u, defines: { SHADOW_SOFT: '0.4' }, vert: [['#include <common>', '#include <common>\nattribute vec2 rm; varying vec2 vRM; varying vec3 vCP; varying vec3 vCN;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvRM = rm; vCP = position; vCN = normal;']], frag: [['#include <common>', '#include <common>\nvarying vec2 vRM; varying vec3 vCP; varying vec3 vCN; uniform sampler2D tL, tLN, tLA, tS, tSN, tSA; uniform vec3 uLm, uSm;'], ['#include <color_fragment>', /* glsl */`#include <color_fragment>
	vec3 an = abs( vCN ); vec2 cu = an.y > max( an.x, an.z ) ? vCP.xz : an.x > an.z ? vCP.zy : vCP.xy; bool lea = vRM.x < 4.5; cu *= lea ? 3.4 : 4.6; vec3 fx = lea ? texture2D( tL, cu ).rgb * uLm : texture2D( tS, cu ).rgb * uSm; vec3 fa = lea ? texture2D( tLA, cu ).rgb : texture2D( tSA, cu ).rgb; vec3 fn = ( lea ? texture2D( tLN, cu ).xyz : texture2D( tSN, cu ).xyz ) * 2.0 - 1.0; diffuseColor.rgb *= fx;`], ['#include <roughnessmap_fragment>', 'float roughnessFactor = lea ? clamp( fa.g * 0.85, 0.3, 1.0 ) : 0.96;'], ['#include <normal_fragment_maps>', 'vec3 tU = an.y > max( an.x, an.z ) ? vec3( 1.0, 0.0, 0.0 ) : an.x > an.z ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ), tV = an.y > max( an.x, an.z ) ? vec3( 0.0, 0.0, 1.0 ) : vec3( 0.0, 1.0, 0.0 ); normal = normalize( normal + ( normalMatrix_( tU ) * fn.x + normalMatrix_( tV ) * fn.y ) * 0.8 );'], ['void main() {', 'uniform mat4 uCabinM;\nvec3 normalMatrix_( vec3 v ) { return normalize( ( viewMatrix * vec4( mat3( uCabinM ) * v, 0.0 ) ).xyz ); }\nvoid main() {'], ['#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= ( 0.55 + 0.45 * fa.r ) * ( 2.0 + 1.1 * clamp( vCN.y, 0.0, 1.0 ) ) * ( 0.55 + 0.45 * smoothstep( 0.25, 0.85, vCP.y ) ); reflectedLight.indirectSpecular *= 1.1;']] });
}
export const CABIN_M = { value: new THREE.Matrix4() };
/** Instrument cluster and centre display: drawn analytically, digits from the distance-field atlas. */
export function screenMaterial(decals: THREE.Texture | null, centre: boolean) {
  const u = { tDecal: { value: decals }, uGauge: { value: new THREE.Vector4(0, 1000, 1, 0.5) }, uGauge2: { value: new THREE.Vector4(7800, 0, 1, 3) }, uAccentC: { value: new THREE.Vector3(1.0, 0.42, 0.10) } }; const m = new THREE.ShaderMaterial({ uniforms: { ...u, uNight: U.uNight }, side: THREE.DoubleSide, toneMapped: false, defines: centre ? { CENTRE: '' } : {}, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: /* glsl */`
varying vec2 vUv; uniform sampler2D tDecal; uniform vec4 uGauge, uGauge2; uniform vec3 uAccentC; uniform float uNight;
float px; float fill( float d ) { return clamp( 0.5 - d / px, 0.0, 1.0 ); }
float digit( vec2 p, float d, float h ) { vec2 u = p / vec2( h * 0.50, h ) + 0.5; if ( u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0 ) return 0.0; u.y = u.y * 0.86 + 0.09; float s = texture2D( tDecal, vec2( ( d + u.x ) * 0.1, 0.75 + u.y * 0.25 ) ).r; return clamp( ( s - 0.5 ) / max( fwidth( s ), 1e-4 ) + 0.5, 0.0, 1.0 ); }
float number( vec2 p, float n, float h ) { float o = 0.0; float a = floor( n / 100.0 ), b = floor( mod( n, 100.0 ) / 10.0 ), c = floor( mod( n, 10.0 ) ); if ( n >= 100.0 ) o = max( o, digit( p + vec2( h * 0.56, 0.0 ), a, h ) ); if ( n >= 10.0 ) o = max( o, digit( p, b, h ) ); return max( o, digit( p - vec2( h * 0.56, 0.0 ), c, h ) ); }
void main() { vec3 c = vec3( 0.006, 0.008, 0.011 ); float k = mix( 5.2, 0.42, uNight );
#ifdef CENTRE
	vec2 p = ( vUv - 0.5 ) * vec2( 1.64, 1.0 ); px = fwidth( p.y ) * 1.2; float a = atan( p.x, p.y ), r = length( p ); c += vec3( 0.10, 0.16, 0.20 ) * fill( abs( r - 0.36 ) - 0.006 ); c += uAccentC * fill( abs( r - 0.36 ) - 0.022 ) * step( abs( a ) , 3.1416 * uGauge.w ) * step( 0.0, 1.0 ); c += vec3( 0.8, 0.9, 1.0 ) * number( p, floor( uGauge.w * 100.0 ), 0.26 ); for ( int i = 0; i < 3; i ++ ) c += vec3( 0.14, 0.22, 0.27 ) * fill( max( abs( p.x + 0.64 ) - 0.09, abs( p.y - 0.24 + float( i ) * 0.24 ) - 0.012 ) ) + vec3( 0.14, 0.22, 0.27 ) * fill( max( abs( p.x - 0.64 ) - 0.09, abs( p.y - 0.24 + float( i ) * 0.24 ) - 0.012 ) );
#else
	vec2 p = ( vUv - 0.5 ) * vec2( 3.02, 1.0 ); px = fwidth( p.y ) * 1.2; float f = clamp( uGauge.y / uGauge2.x, 0.0, 1.05 ); // sweeping tachometer across the full width
	float x = ( p.x + 1.32 ) / 2.64, yb = 0.255 + 0.10 * sin( clamp( x, 0.0, 1.0 ) * 3.1416 ); float seg = step( 0.12, fract( x * 48.0 ) ); float on = step( x, f ) * step( 0.0, x ) * step( x, 1.0 ); float h = 0.055 + 0.03 * x; float bar = fill( abs( p.y - yb ) - h ) * step( 0.0, x ) * step( x, 1.0 ) * seg; vec3 tc = mix( vec3( 0.75, 0.88, 1.0 ), uAccentC, smoothstep( 0.55, 0.80, x ) ); tc = mix( tc, vec3( 1.0, 0.05, 0.03 ), smoothstep( 0.88, 0.92, x ) ); c += bar * tc * mix( 0.05, 1.0, on );
	float red = step( 0.965, f ) * step( 0.5, fract( uGauge2.y ) ); c += red * vec3( 0.6, 0.02, 0.01 ) * fill( abs( p.y - yb ) - h - 0.02 ); c += vec3( 0.92, 0.96, 1.0 ) * digit( p - vec2( -0.72, -0.12 ), uGauge.z, 0.36 ) * step( 0.5, uGauge.z ); if ( uGauge.z < 0.5 ) c += vec3( 0.92, 0.96, 1.0 ) * fill( min( max( abs( p.x + 0.79 ) - 0.022, abs( p.y + 0.12 ) - 0.15 ), max( abs( length( vec2( p.x + 0.72, ( p.y + 0.04 ) ) ) - 0.075 ) - 0.022, - p.x - 0.79 ) ) );
	c += vec3( 0.85, 0.93, 1.0 ) * number( p - vec2( -0.02, -0.12 ), uGauge.x, 0.48 ); float nx = ( p.x - 0.56 ) / 0.74; float nb = fill( abs( p.y + 0.10 ) - 0.070 ) * step( 0.0, nx ) * step( nx, 1.0 ) * step( 0.08, fract( nx * 10.0 ) ); c += nb * mix( vec3( 0.03, 0.06, 0.08 ), vec3( 0.12, 0.62, 1.0 ), step( nx, uGauge.w ) ); c += vec3( 0.12, 0.17, 0.2 ) * fill( abs( p.y + 0.36 ) - 0.006 );
#endif
	gl_FragColor = vec4( c * k, 2.0 ); }` }); m.name = centre ? 'centreScreen' : 'cluster'; m.userData.u = u; return m;
}
