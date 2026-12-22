// Materials of the static parts: scanned PBR sets tinted per vertex, plus prints, signs, lamp glass, awnings, windows and flags.
import * as THREE from 'three';
import type { Flag } from '../world/trackside.ts';
import { Materials } from './materials.ts';
import { U, lit } from './shared.ts';

const DOUBLE = ['fabric', 'woodPaint', 'woodRaw'];
export function makePart(name: string, M: Materials, decals: THREE.Texture, signs: THREE.Texture): THREE.Material {
  switch (name) {
    case 'lampGlass': case 'floodGlass': {
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0, side: THREE.DoubleSide }); m.name = name; m.userData.noShadow = true;
      return lit(m, { key: name, frag: [['#include <emissivemap_fragment>', name === 'lampGlass' ? 'diffuseColor.rgb = vec3( 0.62, 0.58, 0.48 ); totalEmissiveRadiance = vec3( 1.0, 0.58, 0.24 ) * 1.35 * uNight;' : 'diffuseColor.rgb = vec3( 0.6 ); totalEmissiveRadiance = vec3( 1.0, 0.90, 0.74 ) * mix( 1.5, 2.6, uNight );']] });
    }
    case 'print': case 'shopsign': {
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, side: THREE.DoubleSide }); m.name = name;
      return lit(m, { key: 'print', uniforms: { tDecal: { value: name === 'print' ? decals : signs } }, vert: [['#include <common>', '#include <common>\nvarying vec2 vPU;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvPU = uv;']], frag: [['#include <common>', '#include <common>\nvarying vec2 vPU; uniform sampler2D tDecal;'], ['#include <color_fragment>', 'float ds = texture2D( tDecal, vPU ).r; float ink = clamp( ( ds - 0.5 ) / max( fwidth( ds ), 1e-4 ) + 0.5, 0.0, 1.0 ); float bl = dot( vColor.rgb, vec3( 0.3333 ) ); diffuseColor.rgb = mix( vColor.rgb, bl > 0.30 ? vec3( 0.02, 0.035, 0.06 ) : vec3( 0.78, 0.76, 0.70 ), ink );'], ['#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * uNight * 0.10;']] });
    }
    case 'sign': {
      const m = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0, side: THREE.DoubleSide }); m.name = 'sign'; // uv.x carries the symbol number in steps of two
      return lit(m, { key: 'sign', vert: [['#include <common>', '#include <common>\nvarying vec2 vPU;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvPU = uv;']], frag: [['#include <common>', /* glsl */`#include <common>
varying vec2 vPU; float sf( float d ) { return clamp( 0.5 - d / max( fwidth( d ), 1e-4 ), 0.0, 1.0 ); } float sbox( vec2 p, vec2 b ) { vec2 q = abs( p ) - b; return max( q.x, q.y ); }`], ['#include <color_fragment>', /* glsl */`
	float kd = floor( vPU.x * 0.5 ); vec2 q = vec2( vPU.x - kd * 2.0, vPU.y ) - 0.5; vec3 sc; float r = length( q );
	if ( kd > 3.5 ) { float w = abs( q.y ) * 0.62; float x = fract( ( q.x + 0.5 + w ) * 2.0 ) - 0.5; sc = mix( vec3( 0.55, 0.025, 0.015 ), vec3( 0.78, 0.76, 0.72 ), sf( abs( x ) - 0.24 ) ); }
	else if ( kd < 0.5 ) { sc = mix( vec3( 0.60, 0.02, 0.015 ), vec3( 0.80, 0.78, 0.74 ), sf( sbox( q, vec2( 0.30, 0.075 ) ) ) ); }
	else { float s = kd < 1.5 ? 1.0 : - 1.0; vec2 a = vec2( q.x * s, q.y ); float d = sbox( a + vec2( 0.13, 0.10 ), vec2( 0.048, 0.20 ) ); d = min( d, sbox( a - vec2( -0.01, 0.075 ), vec2( 0.165, 0.048 ) ) ); float hd = max( abs( a.y - 0.075 ) - ( 0.30 - a.x ) * 0.95, 0.13 - a.x ); d = min( d, hd ); sc = mix( vec3( 0.80, 0.78, 0.74 ), vec3( 0.02 ), sf( d ) ); sc = mix( sc, vec3( 0.60, 0.02, 0.015 ), sf( 0.41 - r ) ); }
	diffuseColor.rgb = sc;`]] });
    }
    case 'glassWin': {
      // window glass: dark room behind, curtains, reflection of the sky dimmed towards the horizon; at night some rooms are lit
      const m = new THREE.MeshStandardMaterial({ roughness: 0.07, metalness: 0 }); m.name = name; m.userData.litAttr = true; m.userData.noShadow = true;
      return lit(m, { key: 'glassWin', vert: [['#include <common>', '#include <common>\nattribute float lit; varying float vLit; varying vec2 vWU;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit; vWU = uv;']], frag: [['#include <common>', '#include <common>\nvarying float vLit; varying vec2 vWU; uniform float uWinGlow; float wh( float n ) { return fract( sin( n * 91.17 ) * 4375.54 ); }'], ['#include <color_fragment>', /* glsl */`
	float wS = floor( vLit + 0.001 ), wB = fract( vLit + 0.0001 ); float wC = 0.10 + 0.30 * wh( wS ), wD = min( vWU.x, 1.0 - vWU.x ); float fold = 0.72 + 0.28 * sin( vWU.x * ( 60.0 + 40.0 * wh( wS + 3.0 ) ) ); float cur = smoothstep( wC + 0.02, wC - 0.02, wD + 0.05 * ( vWU.y - 0.5 ) ) * step( 0.35, wh( wS + 7.0 ) ); float lace = step( 0.72, wh( wS + 11.0 ) ) * smoothstep( 0.52, 0.50, vWU.y );
	vec3 room = vec3( 0.020, 0.017, 0.014 ) * ( 0.5 + vWU.y ); diffuseColor.rgb = mix( room, vec3( 0.40, 0.36, 0.30 ) * fold * 0.55, clamp( cur + lace * 0.7, 0.0, 1.0 ) ); float roomLight = wB * ( 0.35 + 0.65 * smoothstep( 1.25, 0.35, length( ( vWU - vec2( 0.5, 0.78 ) ) * vec2( 1.0, 1.15 ) ) ) ); vec3 warm = mix( vec3( 1.0, 0.50, 0.17 ), vec3( 1.0, 0.72, 0.42 ), wh( wS + 5.0 ) );`], ['#include <lights_fragment_maps>', `#include <lights_fragment_maps>
	{ vec3 rW = ( vec4( reflect( - geometryViewDir, geometryNormal ), 0.0 ) * viewMatrix ).xyz; float up = smoothstep( -0.05, 0.42, rW.y ); radiance *= mix( vec3( 0.20, 0.155, 0.115 ), vec3( 1.0 ), up ); }`], ['#include <emissivemap_fragment>', 'totalEmissiveRadiance = warm * roomLight * ( 1.0 - 0.45 * cur * fold ) * uNight * uWinGlow;']], uniforms: { uWinGlow: { value: 0.42 } } });
    }
    case 'clockFace': { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }); m.name = name; return lit(m, { key: 'clock', frag: [['#include <emissivemap_fragment>', 'totalEmissiveRadiance = vec3( 1.0, 0.80, 0.52 ) * uNight * 0.30;']] }); }
    case 'poolWater': { const m = new THREE.MeshStandardMaterial({ color: 0x0a2a2c, roughness: 0.05, metalness: 0 }); m.name = name; m.userData.noShadow = true; return lit(m, { key: 'pool', frag: [['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 pw = wposFromView( - vViewPosition ); vec2 q = vec2( 0.0 ); for ( int i = 0; i < 4; i ++ ) { float a = float( i ) * 1.7, k = 9.0 + float( i ) * 6.0; vec2 d = vec2( cos( a ), sin( a ) ); q += d * cos( dot( d, pw.xz ) * k + uTime * ( 3.0 + float( i ) ) ) * 0.05; } normal = normalize( normal + ( viewMatrix * vec4( q.x, 0.0, q.y, 0.0 ) ).xyz ); }']] }); }
    case 'soil': { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); m.name = name; return lit(m, { key: 'soil' }); }
    case 'rubber': { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); m.name = name; return lit(m, { key: 'rubberpart' }); }
    case 'reflector': { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2 }); m.name = name; m.userData.noShadow = true; return lit(m, { key: 'reflector', frag: [['#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor.rgb * uNight * 0.10;']] }); }
    case 'awning': return M.get('fabric', { tint: true, side: THREE.DoubleSide, key: 'awning', lit: { defines: { USE_TRANSLUCENCY: '' }, uniforms: { uTransl: { value: new THREE.Vector3(1, 0.95, 0.85) } }, frag: [['#include <common>', '#include <common>\nuniform vec3 uTransl;'], ['#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nvec3 translCol = diffuseColor.rgb * 0.22;']] } });
    default: { const [base, opt] = name.split(':'), m = M.get(base, { tint: true, scale: base === 'roofTile' ? 1.95 : undefined, grime: opt === 'g', side: DOUBLE.includes(base) ? THREE.DoubleSide : THREE.FrontSide, key: 'part' + (opt ?? '') }); if (opt === 'g') m.userData.grime = true; return m; }
  }
}

/** All flags as one instanced cloth that waves in the vertex shader and glows when backlit. */
export function flagMesh(F: Flag[]) {
  const g0 = new THREE.PlaneGeometry(1, 1, 16, 8).translate(0.5, -0.5, 0), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', g0.attributes.position); g.setAttribute('normal', g0.attributes.normal); g.setAttribute('uv', g0.attributes.uv); g.setIndex(g0.index);
  const a = new Float32Array(F.length * 4), b = new Float32Array(F.length * 4), c = new Float32Array(F.length * 4); F.forEach((f, i) => { a.set([f.x, f.y, f.z, f.phase], i * 4); b.set([f.c[0], f.c[1], f.c[2], f.w], i * 4); c.set([f.c2[0], f.c2[1], f.c2[2], f.h], i * 4); }); g.setAttribute('fA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('fB', new THREE.InstancedBufferAttribute(b, 4)); g.setAttribute('fC', new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = F.length;
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }); m.name = 'flag';
  lit(m, { key: 'flag', defines: { USE_TRANSLUCENCY: '' }, uniforms: { uTimeW: U.uTime, uWind: U.uWind, uTransl: { value: new THREE.Vector3(1, 0.96, 0.9) } }, vert: [['#include <common>', /* glsl */`#include <common>
attribute vec4 fA, fB, fC; varying vec3 vF1; varying vec3 vF2; varying vec2 vFU; uniform float uTimeW; uniform vec4 uWind;
vec3 cloth( vec2 p ) { float t = uTimeW * 4.2 + fA.w, x = p.x; float w = sin( x * 6.2 - t ) * 0.10 * x + sin( x * 11.0 - t * 1.7 + p.y * 2.0 ) * 0.045 * x; float hang = 0.16 * x * x * ( 0.7 + 0.3 * sin( uTimeW * 0.6 + fA.w ) ); vec2 d = normalize( vec2( uWind.x, uWind.y ) + vec2( 0.0001 ) ); vec3 along = vec3( d.x, 0.0, d.y ), side = vec3( - d.y, 0.0, d.x ); return along * x * fB.w * 0.96 + side * w * fB.w + vec3( 0.0, ( p.y - hang ) * fC.w, 0.0 ); }`], ['#include <beginnormal_vertex>', 'vec3 c0 = cloth( position.xy ), cx = cloth( position.xy + vec2( 0.01, 0.0 ) ), cy = cloth( position.xy + vec2( 0.0, 0.01 ) ); vec3 objectNormal = normalize( cross( cx - c0, cy - c0 ) ); vF1 = fB.rgb; vF2 = fC.rgb; vFU = uv;'], ['#include <begin_vertex>', 'vec3 transformed = fA.xyz + c0;']],
    frag: [['#include <common>', '#include <common>\nvarying vec3 vF1; varying vec3 vF2; varying vec2 vFU; uniform vec3 uTransl;'], ['#include <color_fragment>', 'float fs = clamp( 0.5 - ( abs( vFU.y - 0.5 - 0.10 * sin( vFU.x * 6.283 ) ) - 0.10 ) / max( fwidth( vFU.y ), 1e-4 ), 0.0, 1.0 ); diffuseColor.rgb = mix( vF1, vF2, fs );'], ['#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nvec3 translCol = diffuseColor.rgb * 0.24;']] });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.name = 'flags'; return mesh;
}
