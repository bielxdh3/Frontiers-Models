// Terrain and road materials. All albedo/normal/roughness detail comes from scanned textures; the shaders only blend them.
import * as THREE from 'three';
import { Assets } from '../core/assets.ts';
import { PBR_TILE, TERRAIN_TILES } from '../world/tiles.ts';
import { TILE, Terrain } from '../world/terrain.ts';
import type { Tile } from '../world/terrain.ts';
import type { MeshData } from '../world/road.ts';
import { U, lit } from './shared.ts';

export const LAYERS = ['sandDry', 'sandWet', 'sandRipple', 'gravel', 'scree', 'grassDry', 'grassSoil', 'forestFloor'];
const rock2 = /* glsl */`
uniform sampler2D tRockC, tRockN, tRockA, tRock2C, tRock2N; uniform vec4 uRock; // tile sizes, blend scale, brightness
vec3 rockAlb; vec3 rockNrm; float rockRough; float rockAo;
/** Triplanar projection of two scans in world space, blended at low frequency. Vertical faces never stretch. */
void triRock( vec3 p, vec3 n ) {
#ifdef LOW_END
	vec3 w = pow( abs( n ), vec3( 5.0 ) ); vec3 q = p / uRock.x, dx = dFdx( q ), dy = dFdy( q ), s = sign( n ); bool side = w.x > w.z; vec2 u = side ? vec2( - s.x * q.z, q.y ) : vec2( s.z * q.x, q.y ), gx = side ? vec2( - s.x * dx.z, dx.y ) : vec2( s.z * dx.x, dx.y ), gy = side ? vec2( - s.x * dy.z, dy.y ) : vec2( s.z * dy.x, dy.y ); if ( w.y > max( w.x, w.z ) ) { u = vec2( q.x, - q.z ); gx = vec2( dx.x, - dx.z ); gy = vec2( dy.x, - dy.z ); }
	vec3 t = textureGrad( tRockN, u, gx, gy ).xyz * 2.0 - 1.0; rockAlb = textureGrad( tRockC, u, gx, gy ).rgb * uRock.w; rockRough = 0.86; rockAo = 0.9; rockNrm = normalize( w.y > max( w.x, w.z ) ? vec3( n.x + t.x, n.y, n.z - t.y ) : side ? vec3( n.x, n.y + t.y, n.z - s.x * t.x ) : vec3( n.x + s.z * t.x, n.y + t.y, n.z ) );
#else
	vec3 w = pow( abs( n ), vec3( 5.0 ) ); w /= w.x + w.y + w.z; vec3 q = p / uRock.x, q2 = p / uRock.y; vec3 dx = dFdx( q ), dy = dFdy( q ), ex = dFdx( q2 ), ey = dFdy( q2 );
	float m = smoothstep( 0.38, 0.62, textureLod( tRockC, p.xz / 71.0 + p.y / 53.0, 3.0 ).g * 1.6 ); vec3 c = vec3( 0.0 ), s = sign( n ), N = vec3( 0.0 ); float r = 0.0, a = 0.0;
	if ( w.x > 0.02 ) { vec2 u = vec2( -s.x * q.z, q.y ), v = vec2( -s.x * q2.z, q2.y ); vec2 gx = vec2( -s.x * dx.z, dx.y ), gy = vec2( -s.x * dy.z, dy.y ), hx = vec2( -s.x * ex.z, ex.y ), hy = vec2( -s.x * ey.z, ey.y ); vec3 t = mix( textureGrad( tRockN, u, gx, gy ).xyz, textureGrad( tRock2N, v, hx, hy ).xyz, m ) * 2.0 - 1.0; c += w.x * mix( textureGrad( tRockC, u, gx, gy ).rgb, textureGrad( tRock2C, v, hx, hy ).rgb, m ); vec3 g = textureGrad( tRockA, u, gx, gy ).rgb; r += w.x * g.g; a += w.x * g.r; N += w.x * vec3( n.x, n.y + t.y * 1.0, n.z - s.x * t.x ); }
	if ( w.z > 0.02 ) { vec2 u = vec2( s.z * q.x, q.y ), v = vec2( s.z * q2.x, q2.y ); vec2 gx = vec2( s.z * dx.x, dx.y ), gy = vec2( s.z * dy.x, dy.y ), hx = vec2( s.z * ex.x, ex.y ), hy = vec2( s.z * ey.x, ey.y ); vec3 t = mix( textureGrad( tRockN, u, gx, gy ).xyz, textureGrad( tRock2N, v, hx, hy ).xyz, m ) * 2.0 - 1.0; c += w.z * mix( textureGrad( tRockC, u, gx, gy ).rgb, textureGrad( tRock2C, v, hx, hy ).rgb, m ); vec3 g = textureGrad( tRockA, u, gx, gy ).rgb; r += w.z * g.g; a += w.z * g.r; N += w.z * vec3( n.x + s.z * t.x, n.y + t.y, n.z ); }
	if ( w.y > 0.02 ) { vec2 u = vec2( q.x, -q.z ), v = vec2( q2.x, -q2.z ); vec2 gx = vec2( dx.x, -dx.z ), gy = vec2( dy.x, -dy.z ), hx = vec2( ex.x, -ex.z ), hy = vec2( ey.x, -ey.z ); vec3 t = mix( textureGrad( tRockN, u, gx, gy ).xyz, textureGrad( tRock2N, v, hx, hy ).xyz, m ) * 2.0 - 1.0; c += w.y * mix( textureGrad( tRockC, u, gx, gy ).rgb, textureGrad( tRock2C, v, hx, hy ).rgb, m ); vec3 g = textureGrad( tRockA, u, gx, gy ).rgb; r += w.y * g.g; a += w.y * g.r; N += w.y * vec3( n.x + t.x, n.y, n.z - t.y ); }
	rockAlb = c * uRock.w; rockNrm = normalize( N ); rockRough = r; rockAo = a;
#endif
}`;
export { rock2 as TRI_ROCK };

/** Index lists for three detail levels of a tile. Every level keeps all vertices on the rim, so tiles of different levels meet without cracks. */
function tileLevels(): number[][] {
  const N = TILE + 1; return [1, 2, 4].map(st => { const I: number[] = []; for (let j = 0; j < TILE; j += st) for (let i = 0; i < TILE; i += st) {
    const a = j * N + i, b = a + st, c = a + st * N, d = c + st, l = i === 0, r = i + st === TILE, t = j === 0, u = j + st === TILE; if (st === 1 || !(l || r || t || u)) { I.push(a, c, b, b, c, d); continue; }
    const m = a + st / 2 * N + st / 2, P: number[] = [], walk = (from: number, to: number, unit: number, rim: boolean) => { const k = rim ? st : 1, D = (to - from) / k; void unit; for (let q = 0; q < k; q++) P.push(from + D * q); }; walk(a, c, N, l); walk(c, d, 1, u); walk(d, b, N, r); walk(b, a, 1, t); P.push(a); for (let q = 0; q + 1 < P.length; q++) I.push(m, P[q], P[q + 1]); } return I; });
}
interface TileRef { x: number; z: number; s: number; q: number; near: number; top: number }
export class Ground {
  terrainMat!: THREE.MeshStandardMaterial; asphaltMat!: THREE.MeshStandardMaterial; asphaltUniforms: Record<string, THREE.IUniform> = { uStart: { value: new THREE.Vector4(0, 0, 0, 3462) } }; rockUniforms!: Record<string, THREE.IUniform>; layerUniforms!: Record<string, THREE.IUniform>;
  async load(a: Assets) {
    const [tC, tN, cA, cB, asp, crack, macro] = await Promise.all([a.array(LAYERS.map(l => `terrain/${l}_ch`), true), a.array(LAYERS.map(l => `terrain/${l}_nra`), false), a.pbr('cliffA'), a.pbr('cliffB'), a.pbr('asphalt'), a.pbr('asphaltCrack'), a.tex('asphaltMacro_c', true)]);
    this.rockUniforms = { tRockC: { value: cA.map }, tRockN: { value: cA.normalMap }, tRockA: { value: cA.arm }, tRock2C: { value: cB.map }, tRock2N: { value: cB.normalMap }, uRock: { value: new THREE.Vector4(PBR_TILE.cliffA, PBR_TILE.cliffB, 1, 1.0) } };
    const tint = { sandDry: [1.30, 1.27, 1.22], sandWet: [1.02, 0.98, 0.92], sandRipple: [1, 1, 1], gravel: [0.92, 0.86, 0.78], scree: [0.95, 0.9, 0.82], grassDry: [0.90, 0.98, 0.74], grassSoil: [0.80, 0.90, 0.68], forestFloor: [0.84, 0.90, 0.72] } as Record<string, number[]>;
    this.layerUniforms = { tLayC: { value: tC }, tLayN: { value: tN }, uTile: { value: LAYERS.map(l => 1 / TERRAIN_TILES[l]) }, uTint: { value: LAYERS.map(l => new THREE.Vector3(...tint[l])) } };
    this.terrainMat = this.makeTerrain(a); this.asphaltMat = this.makeAsphalt(asp, crack, macro);
  }
  private makeTerrain(_a: Assets) {
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.name = 'terrain';
    return lit(m, { key: 'terrain', uniforms: { ...this.rockUniforms, ...this.layerUniforms }, defines: { SHADOW_NORMAL: 'geoN', CAR_AO: '', HEAD_GAIN: '2.6' }, vert: [['#include <common>', '#include <common>\nattribute vec4 w0; attribute vec4 w1; varying vec4 vW0; varying vec4 vW1; varying vec3 vWN;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvW0 = w0; vW1 = w1; vWN = normal;']],
      frag: [['#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray tLayC, tLayN; uniform float uTile[ 8 ]; uniform vec3 uTint[ 8 ]; varying vec4 vW0; varying vec4 vW1; varying vec3 vWN;`],
      ['void main() {', `${rock2}
vec3 gAlb = vec3( 0.0 ); vec3 gN = vec3( 0.0, 1.0, 0.0 ); float gRough = 1.0, gAo = 1.0; // detail normals fade out where they would only sparkle
void ground( vec3 wp, vec3 n, float dist ) {
	float w[ 8 ]; w[ 0 ] = vW0.x; w[ 1 ] = vW0.y; w[ 2 ] = 0.0; w[ 3 ] = vW0.z; w[ 4 ] = vW0.w; w[ 5 ] = vW1.x; w[ 6 ] = vW1.y; w[ 7 ] = vW1.z; float rk = vW1.w;
	vec2 p = wp.xz, px = dFdx( p ), py = dFdy( p ); const mat2 R = mat2( 0.8253, 0.5646, -0.5646, 0.8253 ); float far = smoothstep( 14.0, 70.0, dist );
	float macro = textureLod( tLayC, vec3( p / 47.0, 5.0 ), 2.0 ).g * 0.6 + textureLod( tLayC, vec3( R * p / 131.0, 7.0 ), 1.0 ).g * 0.6;
	vec4 C[ 8 ]; vec4 N[ 8 ]; float best = 0.0; for ( int i = 0; i < 8; i ++ ) { if ( w[ i ] < 0.02 ) continue; float k = uTile[ i ]; vec2 u = p * k; vec2 v = R * p * k * 0.187 + 0.37;
		vec4 c = textureGrad( tLayC, vec3( u, float( i ) ), px * k, py * k ), nn = textureGrad( tLayN, vec3( u, float( i ) ), px * k, py * k );
		#ifndef LOW_END
		vec4 c2 = textureGrad( tLayC, vec3( v, float( i ) ), R * px * k * 0.187, R * py * k * 0.187 ), n2 = textureGrad( tLayN, vec3( v, float( i ) ), R * px * k * 0.187, R * py * k * 0.187 ); float f = 0.30 + 0.45 * far; c = mix( c, c2, f ); nn = mix( nn, n2, f );
		#endif
		c.rgb *= uTint[ i ]; C[ i ] = c; N[ i ] = nn; w[ i ] = w[ i ] + ( c.a - 0.5 ) * 0.45 * min( 1.0, w[ i ] * 4.0 ); best = max( best, w[ i ] ); }
	float sum = 0.0, r = 0.0, ao = 0.0; vec3 a = vec3( 0.0 ); vec2 nx = vec2( 0.0 ); for ( int i = 0; i < 8; i ++ ) { if ( w[ i ] < 0.02 ) continue; float k = max( w[ i ] - best + 0.22, 0.0 ); if ( k <= 0.0 ) continue; a += C[ i ].rgb * k; nx += ( N[ i ].xy * 2.0 - 1.0 ) * k; r += N[ i ].z * k; ao += N[ i ].w * k; sum += k; }
	sum = max( sum, 1e-4 ); a /= sum; nx /= sum; r /= sum; ao /= sum;
	if ( vW0.x + vW0.y > 0.05 ) { float rip = textureLod( tLayC, vec3( p / 30.0, 2.0 ), 0.0 ).g; vec2 rn = textureGrad( tLayN, vec3( p / 30.0, 2.0 ), px / 30.0, py / 30.0 ).xy * 2.0 - 1.0; float k = clamp( vW0.x + vW0.y, 0.0, 1.0 ); a *= mix( 1.0, 0.72 + rip * 0.75, k * 0.8 ); nx += rn * k * 0.9; float wet = clamp( vW0.y * 1.25, 0.0, 1.0 ); r = mix( r, 0.19, wet ); nx *= 1.0 - wet * 0.80; a *= mix( 1.0, 0.86, wet ); }
	a *= mix( 0.72, 1.22, clamp( macro * 1.7, 0.0, 1.0 ) );
	// hillsides too far away for individual shrubs carry a mottled cover of maquis
	{ float sc = smoothstep( 130.0, 380.0, dist ) * smoothstep( 0.58, 0.78, n.y ) * ( 1.0 - clamp( ( vW0.x + vW0.y ) * 2.0, 0.0, 1.0 ) ); if ( sc > 0.0 ) { float fl = log2( dist * 1.9 ); float s1 = textureLod( tLayC, vec3( R * p / 83.0, 5.0 ), max( 1.0, fl - 6.4 ) ).g / 0.2436, s2 = textureLod( tLayC, vec3( p / 31.0, 7.0 ), max( 1.0, fl - 4.95 ) ).g / 0.0924, s3 = textureLod( tLayC, vec3( p / 263.0, 5.0 ), max( 2.0, fl - 8.0 ) ).g / 0.2436; float cov = smoothstep( 0.72, 1.12, s1 * 0.42 + s2 * 0.24 + s3 * 0.34 + 0.16 ); a = mix( a, vec3( 0.050, 0.058, 0.026 ) * ( 0.62 + 0.5 * s2 ), cov * sc * 0.88 ); } } vec3 T = normalize( vec3( n.y, - n.x, 0.0 ) ), B = cross( T, n ); gN = normalize( n + ( T * nx.x - B * -nx.y ) * mix( 1.0, 0.6, far ) ); gAlb = a; gRough = r; gAo = ao;
	if ( rk > 0.02 ) { triRock( wp, n ); { float fr = smoothstep( 260.0, 700.0, dist ); rockAlb = mix( rockAlb, vec3( dot( rockAlb, vec3( 0.36, 0.44, 0.20 ) ) ) * vec3( 0.86, 0.84, 0.78 ), fr * 0.72 ); float gs = textureLod( tLayC, vec3( p / 57.0, 7.0 ), max( 1.0, log2( dist * 1.9 ) - 5.8 ) ).g / 0.0924; rockAlb = mix( rockAlb, vec3( 0.055, 0.060, 0.030 ), fr * smoothstep( 0.42, 0.66, n.y ) * smoothstep( 0.7, 1.2, gs ) * 0.75 ); } float h = clamp( ( rk * 1.6 - 0.3 ) + ( rockAlb.g - 0.25 ) * 0.9, 0.0, 1.0 ); h = rk > 0.95 ? 1.0 : h; gAlb = mix( gAlb, rockAlb, h ); gN = normalize( mix( gN, normalize( mix( rockNrm, n, smoothstep( 250.0, 900.0, dist ) * 0.8 ) ), h ) ); gRough = mix( gRough, rockRough, h ); gAo = mix( gAo, rockAo, h ); }
}
void main() {`],
      ['#include <map_fragment>', 'vec3 wpG = wposFromView( - vViewPosition ); vec3 wnG = normalize( vWN ); ground( wpG, wnG, length( vViewPosition ) ); diffuseColor.rgb = gAlb;'],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( gRough, 0.06, 1.0 );'],
      ['#include <normal_fragment_maps>', 'normal = normalize( ( viewMatrix * vec4( gN, 0.0 ) ).xyz );'],
      ['#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gAo; reflectedLight.indirectSpecular *= gAo;']] });
  }
  private makeAsphalt(A: any, C: any, macro: THREE.Texture) {
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.name = 'asphalt'; m.userData.maps = { value: A.map };
    return lit(m, { key: 'asphalt', defines: { SHADOW_SOFT: '0.35', CAR_AO: '', HEAD_GAIN: '5.0' }, uniforms: { ...this.layerUniforms, tA: { value: A.map }, tAN: { value: A.normalMap }, tAA: { value: A.arm }, tCr: { value: C.map }, tCrN: { value: C.normalMap }, tMac: { value: macro }, ...this.asphaltUniforms },
      vert: [['#include <common>', '#include <common>\nattribute vec4 road; attribute vec4 dirt; varying vec4 vRoad; varying vec4 vDirt; varying vec2 vTS; varying vec3 vWN;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvRoad = road; vDirt = dirt; vTS = uv; vWN = normal;']],
      frag: [['#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray tLayC, tLayN; uniform vec3 uTint[ 8 ]; uniform float uTile[ 8 ];
uniform sampler2D tA, tAN, tAA, tCr, tCrN, tMac; uniform vec4 uStart; varying vec4 vRoad; varying vec4 vDirt; varying vec2 vTS; varying vec3 vWN; // road: half width, racing line offset, braking 0..1, slide marks 0..1; dirt: left sand, right sand, left gravel, right gravel`],
      ['void main() {', `
/** Scan detail without the lighting gradient of the source tile: colour divided by its own blurred mip level. */
vec3 even( sampler2D m, vec2 u ) { return texture2D( m, u ).rgb / max( textureLod( m, u, 7.0 ).rgb, vec3( 0.004 ) ); }
vec3 evenN( sampler2D m, vec2 u ) { vec3 n = texture2D( m, u ).xyz * 2.0 - 1.0; n.xy -= textureLod( m, u, 7.0 ).xy * 2.0 - 1.0; return n; }
float band( float x, float a, float b, float s ) { return smoothstep( a - s, a + s, x ) * ( 1.0 - smoothstep( b - s, b + s, x ) ); }
void main() {`],
      ['#include <map_fragment>', /* glsl */`
	float t = vTS.x, sR = vTS.y, hw = vRoad.x, dist = length( vViewPosition ); vec3 wpA = wposFromView( - vViewPosition ); vec2 p = wpA.xz; vec2 pq = fwidth( vTS ) * 0.6;
	vec2 u1 = p / 2.0, u2 = vec2( 0.7431 * p.x - 0.6691 * p.y, 0.6691 * p.x + 0.7431 * p.y ) / 3.37; float mix2 = textureLod( tMac, p / 13.0, 2.0 ).g; mix2 = smoothstep( 0.25, 0.75, mix2 * 2.0 ) * 0.7 + 0.15;
#ifdef LOW_END
	vec3 aC = even( tA, u1 ) * vec3( 0.088, 0.085, 0.081 ), aN = evenN( tAN, u1 ), aA = vec3( 0.93, 0.80, 0.0 );
#else
	vec3 aC = mix( even( tA, u1 ), even( tA, u2 ), mix2 ) * vec3( 0.088, 0.085, 0.081 ); vec3 aN1 = evenN( tAN, u1 ), aN2 = evenN( tAN, u2 ); aN2.xy = vec2( 0.7431 * aN2.x + 0.6691 * aN2.y, - 0.6691 * aN2.x + 0.7431 * aN2.y ); vec3 aN = mix( aN1, aN2, mix2 ); vec3 aA = mix( texture2D( tAA, u1 ).rgb - textureLod( tAA, u1, 7.0 ).rgb, texture2D( tAA, u2 ).rgb - textureLod( tAA, u2, 7.0 ).rgb, mix2 ) + vec3( 0.93, 0.80, 0.0 );
#endif
	vec3 mac = texture2D( tMac, vec2( t, sR ) / 30.0 ).rgb; float mL = dot( mac, vec3( 0.3333 ) ) / 0.13; aC *= mix( 1.0, mL, 0.42 );
	// older, cracked surfacing appears in irregular fields; resurfaced strips keep a sealed joint
	float field = textureLod( tMac, p / 97.0 + 0.31, 3.0 ).r * 2.2 + textureLod( tMac, p / 41.0, 2.0 ).g * 1.4; float crk = smoothstep( 0.42, 0.62, field * 0.9 + vDirt.w * 0.2 + vDirt.z * 0.2 - 0.05 ); vec3 cC = even( tCr, p / 3.0 ) * vec3( 0.105, 0.102, 0.096 ); aC = mix( aC, cC, crk * 0.8 );
#ifndef LOW_END
	vec3 cN = evenN( tCrN, p / 3.0 ); aN = mix( aN, cN, crk * 0.8 );
#endif
 float rough = mix( aA.g, 0.86, crk * 0.5 );
	// rubbered racing line, polished wheel tracks and tyre marks into the braking zones
	float d = t - vRoad.y, rub = exp( - d * d * 0.42 ) * ( 0.45 + 0.55 * vRoad.z ); float tr = exp( - pow( ( abs( d ) - 0.78 ) * 3.0, 2.0 ) ); float brk = smoothstep( 0.3, 0.9, textureLod( tMac, vec2( t * 0.9, sR * 0.11 ), 1.0 ).g * 3.6 ); aC *= 1.0 - 0.26 * rub * ( 0.6 + 0.4 * brk ) - 0.30 * tr * vRoad.z * brk - 0.05 * tr; rough = mix( rough, rough * 0.86, clamp( rub * 0.6 + tr * 0.5 * brk, 0.0, 1.0 ) );
	float seam = 1.0 - smoothstep( 0.012 + pq.x * 0.6, 0.03 + pq.x, abs( t - 0.35 + ( mL - 1.0 ) * 0.05 ) ); aC *= 1.0 - seam * 0.45 * ( 1.0 - smoothstep( 40.0, 90.0, dist ) );
	// worn paint: edge lines, start line, grid boxes
	float s2 = mod( sR - uStart.x + uStart.w * 0.5, uStart.w ) - uStart.w * 0.5; float wear = smoothstep( 0.16, 0.5, texture2D( tCr, p / 1.7 ).g * 1.25 + textureLod( tMac, p / 9.0, 1.0 ).g * 0.9 ); float pt = band( abs( t ), hw - 0.42, hw - 0.27, 0.006 + pq.x );
	if ( abs( s2 ) < 130.0 ) { float ln = band( s2, -0.45, 0.45, 0.004 + pq.y ) * step( abs( t ), hw - 0.5 ); vec2 ch = floor( vec2( t / 0.45, s2 / 0.45 ) ); float chk = mod( ch.x + ch.y, 2.0 ); pt = max( pt, ln * chk ); aC = mix( aC, aC * 0.55, ln * ( 1.0 - chk ) );
		for ( int g = 0; g < 6; g ++ ) { float gx = ( g & 1 ) == 0 ? -2.35 : 2.35, gs = -8.0 - float( g ) * 8.0; vec2 q = vec2( t - gx, s2 - gs ); float b = band( q.x, -1.25, 1.25, 0.006 + pq.x ) * band( q.y, -0.18, 0.0, 0.006 + pq.y ) + ( band( q.x, -1.25, -1.13, 0.006 + pq.x ) + band( q.x, 1.13, 1.25, 0.006 + pq.x ) ) * band( q.y, -1.5, -0.1, 0.006 + pq.y ); pt = max( pt, clamp( b, 0.0, 1.0 ) ); } }
	pt *= mix( 1.0, wear, 0.75 ); aC = mix( aC, vec3( 0.62, 0.60, 0.55 ), pt * 0.92 ); rough = mix( rough, 0.62, pt );
	// sand drifts, gravel and dust creep in from the verges with ragged, height-aware borders
	float eL = hw + t, eR = hw - t, ns = textureLod( tMac, p / 6.3, 1.0 ).g * 2.6 + textureLod( tMac, p / 21.0, 2.0 ).r * 2.6; vec2 reach = vec2( vDirt.x, vDirt.y ) * ( 0.35 + 2.3 * smoothstep( 0.35, 1.05, ns * 0.8 ) ); vec2 grv = vec2( vDirt.z, vDirt.w ) * ( 0.15 + 0.75 * ns );
	vec4 sC = texture( tLayC, vec3( p * uTile[ 0 ], 0.0 ) ), sN = texture( tLayN, vec3( p * uTile[ 0 ], 0.0 ) ), gC = texture( tLayC, vec3( p * uTile[ 3 ], 3.0 ) ), gNn = texture( tLayN, vec3( p * uTile[ 3 ], 3.0 ) );
	float sand = max( smoothstep( reach.x, reach.x * 0.25, eL + ( 0.5 - sC.a ) * 0.5 ) * step( 0.01, vDirt.x ), smoothstep( reach.y, reach.y * 0.25, eR + ( 0.5 - sC.a ) * 0.5 ) * step( 0.01, vDirt.y ) ); float grav = max( smoothstep( grv.x, grv.x * 0.45, eL + ( 0.5 - gC.a ) * 0.45 ) * step( 0.01, vDirt.z ), smoothstep( grv.y, grv.y * 0.45, eR + ( 0.5 - gC.a ) * 0.45 ) * step( 0.01, vDirt.w ) );
	float film = clamp( max( vDirt.x * exp( - eL * 0.55 ), vDirt.y * exp( - eR * 0.55 ) ) * 0.5 * ns, 0.0, 0.5 ); aC = mix( aC, sC.rgb * uTint[ 0 ] * 0.8, film ); aC = mix( aC, gC.rgb * uTint[ 3 ], grav ); aC = mix( aC, sC.rgb * uTint[ 0 ], sand ); rough = mix( rough, 0.95, max( sand, grav ) ); vec2 nn = mix( mix( aN.xy, gNn.xy * 2.0 - 1.0, grav ), sN.xy * 2.0 - 1.0, sand );
	diffuseColor.rgb = aC; float aoA = mix( aA.r, 1.0, 0.3 );`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( rough, 0.2, 1.0 );'],
      ['#include <normal_fragment_maps>', 'vec3 wnA = normalize( vWN ); wnA = normalize( wnA + vec3( nn.x, 0.0, nn.y ) * 1.05 ); normal = normalize( ( viewMatrix * vec4( wnA, 0.0 ) ).xyz );'],
      ['#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= aoA;']] });
  }
  /** Picks a level for every tile and joins equal neighbours of a patch into one draw. Road tiles never drop to the coarsest level. */
  private lodAt = new THREE.Vector3(1e9, 0, 0); private lodR = 0;
  updateTerrain(meshes: THREE.Mesh[], C: THREE.Vector3, zoom: number, near: number, mid: number) {
    if (this.lodAt.distanceToSquared(C) < 9 && this.lodR === near * zoom) return; this.lodAt.copy(C); this.lodR = near * zoom; const R0 = near * zoom, R1 = mid * zoom;
    for (const m of meshes) { const D = m.userData as { tiles: TileRef[]; base: number[]; step: number[]; lv: Uint8Array }, T = D.tiles, lv = D.lv, n = T.length; let same = true, runs = 1; for (let i = 0; i < n; i++) { const t = T[i], dx = Math.max(t.x - C.x, 0, C.x - t.x - t.s), dz = Math.max(t.z - C.z, 0, C.z - t.z - t.s), dy = Math.max(0, C.y - t.top), d = Math.sqrt(dx * dx + dz * dz + dy * dy) / Math.max(1, t.q * 0.7), l = d < R0 ? 0 : d < R1 || t.near < 14 ? 1 : 2; if (lv[i] !== l) { lv[i] = l; same = false; } if (i && lv[i] !== lv[i - 1]) runs++; } if (same) continue; const flat = runs > 3, g = m.geometry; g.clearGroups(); // many short runs cost more than their triangles
      for (let i = 0; i < n;) { const l = flat && lv[i] === 2 ? 1 : lv[i]; let j = i + 1; while (j < n && (flat && lv[j] === 2 ? 1 : lv[j]) === l) j++; g.addGroup(D.base[l] + i * D.step[l], (j - i) * D.step[l], 0); i = j; } }
  }
  // ---- geometry ------------------------------------------------------------------------------------------
  /** Quadtree tiles (their vertices equal the physics samples) merged into patches of at least 128 m, one draw call each. */
  buildTerrain(G: Terrain, group: THREE.Group) {
    const N = TILE + 1, T = G.track, w: number[] = [], hAt = (x: number, z: number) => G.height(x, z), meshes: THREE.Mesh[] = [], patches = new Map<string, Tile[]>(), LV = tileLevels(); const PATCH = 128;
    for (const t of G.tiles) { let mx = -1e9; for (const v of t.h) if (v > mx) mx = v; if (mx < -16) continue; const S = Math.max(PATCH, t.size), k = `${S}|${Math.floor((t.x - G.rootX) / S)}|${Math.floor((t.z - G.rootZ) / S)}`; (patches.get(k) ?? patches.set(k, []).get(k)!).push(t); } // deep sea floor is never visible
    for (const L of patches.values()) {
      const V = N * N, x0 = Math.min(...L.map(t => t.x)), z0 = Math.min(...L.map(t => t.z)), pos = new Float32Array(V * L.length * 3), nor = new Int16Array(V * L.length * 4), w0 = new Uint8Array(V * L.length * 4), w1 = new Uint8Array(V * L.length * 4); let o = 0, near = 1e9;
      for (const t of L) { const q = t.q; near = Math.min(near, t.near);
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const v = j * N + i, u4 = (o + v) * 4, x = t.x + i * q, z = t.z + j * q, y = t.h[v]; pos[(o + v) * 3] = x - x0; pos[(o + v) * 3 + 1] = y; pos[(o + v) * 3 + 2] = z - z0; const e = Math.max(1, q);
          const l = i > 0 ? t.h[v - 1] : hAt(x - e, z), r = i < TILE ? t.h[v + 1] : hAt(x + e, z), u = j > 0 ? t.h[v - N] : hAt(x, z - e), d = j < TILE ? t.h[v + N] : hAt(x, z + e), dx = (l - r) / ((i > 0 ? q : e) + (i < TILE ? q : e)), dz = (u - d) / ((j > 0 ? q : e) + (j < TILE ? q : e)), m = 1 / Math.hypot(dx, 1, dz); nor[u4] = Math.round(dx * m * 32767); nor[u4 + 1] = Math.round(m * 32767); nor[u4 + 2] = Math.round(dz * m * 32767);
          let s = 0, tt = 999; if (t.near < 100) { const p = T.project(x, z); s = p.s; tt = p.t; } G.splat(x, y, z, m, s, tt, w); for (let c = 0; c < 4; c++) { w0[u4 + c] = Math.round(w[c] * 255); w1[u4 + c] = Math.round(w[c + 4] * 255); }
        } o += V; }
      const idx = new Uint16Array(L.length * (LV[0].length + LV[1].length + LV[2].length)), base = [0, L.length * LV[0].length, L.length * (LV[0].length + LV[1].length)]; LV.forEach((I, l) => { for (let t = 0; t < L.length; t++) for (let q = 0, o = base[l] + t * I.length; q < I.length; q++) idx[o + q] = I[q] + t * V; });
      const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('w0', new THREE.BufferAttribute(w0, 4, true)); g.setAttribute('w1', new THREE.BufferAttribute(w1, 4, true)); g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, [this.terrainMat]); mesh.position.set(x0, 0, z0); mesh.name = 'terrain'; mesh.userData = { near, base, step: LV.map(I => I.length), tiles: L.map(t => ({ x: t.x, z: t.z, s: t.size, q: t.q, near: t.near, top: Math.max(...t.h) })), lv: new Uint8Array(L.length) }; g.addGroup(0, L.length * LV[0].length, 0); { const far: number[] = []; L.forEach((t, i) => { for (const v of LV[t.near < 40 ? 1 : 2]) far.push(v + i * V); }); const h = new THREE.BufferGeometry(); h.setAttribute('position', g.attributes.position); h.setIndex(new THREE.BufferAttribute(new Uint16Array(far), 1)); h.boundingSphere = g.boundingSphere; mesh.userData.half = h; } mesh.matrixAutoUpdate = false; mesh.updateMatrix(); mesh.receiveShadow = true; group.add(mesh); meshes.push(mesh);
    } return meshes;
  }
}
/** MeshData -> BufferGeometry, recentred for precision. */
export function toGeometry(m: MeshData) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(m.nor), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(m.uv), 2)); if (m.col) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(m.col), 3)); if (m.w0) { g.setAttribute('w0', new THREE.BufferAttribute(new Uint8Array(m.w0.map(v => Math.round(v * 255))), 4, true)); g.setAttribute('w1', new THREE.BufferAttribute(new Uint8Array(m.w1!.map(v => Math.round(v * 255))), 4, true)); }
  g.setIndex(m.pos.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(m.idx), 1) : new THREE.BufferAttribute(new Uint16Array(m.idx), 1)); g.computeBoundingSphere(); return g;
}
export { U };
export type { Tile };
