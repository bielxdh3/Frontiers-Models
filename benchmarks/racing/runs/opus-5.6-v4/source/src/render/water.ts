// The sea: animated multi-frequency waves, refraction with depth absorption, screen-space + sky reflections, sun or moon glitter,
// foam that runs up the beach, rings the rocks and washes the cliff foot.
import * as THREE from 'three';
import { clamp, sat } from '../core/math.ts';
import { Terrain } from '../world/terrain.ts';
import { SHARED_PARS } from './glsl.ts';
import { CSM_ATLAS, U, blit, pass } from './shared.ts';

/** Tileable foam: r, g, b = bubble-cell walls at three sizes, a = slow clumps. Rendered once, mip-mapped, sampled by the sea shader. */
function foamMap(r: THREE.WebGLRenderer) {
  const t = new THREE.WebGLRenderTarget(1024, 1024, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, depthBuffer: false }); t.texture.anisotropy = 8; const m = pass(/* glsl */`varying vec2 vUv;
    vec2 h2( vec2 p, float n ) { p = mod( p, n ); vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) + n * 0.017 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.xx + q.yz ) * q.zy ); }
    float vn( vec2 u, float n ) { vec2 p = u * n, i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i, n ).x, h2( i + vec2( 1.0, 0.0 ), n ).x, f.x ), mix( h2( i + vec2( 0.0, 1.0 ), n ).x, h2( i + vec2( 1.0, 1.0 ), n ).x, f.x ), f.y ); }
    float wall( vec2 u, float n ) { vec2 p = u * n, i = floor( p ), f = fract( p ); float a = 9.0, b = 9.0; for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 g = vec2( x, y ), c = h2( i + g, n ); float d = length( g + c - f ); if ( d < a ) { b = a; a = d; } else if ( d < b ) b = d; } return b - a; }
    void main() { vec2 w = vec2( vn( vUv, 5.0 ) + 0.5 * vn( vUv, 11.0 ) + 0.25 * vn( vUv, 23.0 ), vn( vUv + 0.31, 5.0 ) + 0.5 * vn( vUv + 0.17, 11.0 ) + 0.25 * vn( vUv + 0.53, 23.0 ) ) - 0.875; float a = wall( vUv + w * 0.085, 8.0 ), b = wall( vUv + w * 0.040, 21.0 ), c = wall( vUv + w * 0.012, 58.0 ); float k = vn( vUv, 3.0 ) * 0.42 + vn( vUv, 7.0 ) * 0.28 + vn( vUv, 17.0 ) * 0.18 + vn( vUv, 41.0 ) * 0.12; gl_FragColor = vec4( exp( - a * 5.5 ), exp( - b * 4.6 ), exp( - c * 3.6 ), k ); }`, {}); blit(r, m, t); m.dispose(); return t.texture;
}
export interface RockDisc { x: number; z: number; r: number }
export class Water {
  mesh: THREE.Mesh; foam: THREE.Texture; mat: THREE.ShaderMaterial; map: THREE.DataTexture; private rect = { x: -760, z: -640, w: 1720, h: 1000 };
  constructor(G: Terrain, rocks: RockDisc[], r3: THREE.WebGLRenderer) {
    // map: r = ground height, g = signed shore distance, b = rock proximity (0..1), a = cliffiness
    const W = 860, H = 500, d = new Uint16Array(W * H * 4), R = this.rect, h16 = THREE.DataUtils.toHalfFloat; const grid = new Map<number, RockDisc[]>(), key = (x: number, z: number) => Math.floor(x / 16) * 4096 + Math.floor(z / 16); for (const r of rocks) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = key(r.x + i * 16, r.z + j * 16); (grid.get(k) ?? grid.set(k, []).get(k)!).push(r); }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = R.x + (i + 0.5) / W * R.w, z = R.z + (j + 0.5) / H * R.h, c = G.coastDist(x, z); let y = -20, p = 0; if (c < 60) { y = c > -140 ? G.height(x, z) : -20; for (const r of grid.get(key(x, z)) ?? []) p = Math.max(p, sat(1 - (Math.hypot(r.x - x, r.z - z) - r.r * 0.8) / 4.2)); } else y = 8; const o = (j * W + i) * 4; d[o] = h16(clamp(y, -30, 30)); d[o + 1] = h16(clamp(c, -400, 400)); d[o + 2] = h16(p); d[o + 3] = h16(G.cliffiness(x, z)); }
    const t = this.map = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    this.foam = foamMap(r3);
    // camera-centred disc: fine rings nearby, stretching to the horizon
    const seg = 200, radii = [0]; let r = 1.2; while (r < 8800) { radii.push(r); r = r < 60 ? r + 1.1 + r * 0.022 : r * 1.085; } radii.push(8900); const pos: number[] = [], idx: number[] = []; radii.forEach((q, i) => { for (let s = 0; s < seg; s++) { const a = s / seg * Math.PI * 2; pos.push(Math.cos(a) * q, 0, Math.sin(a) * q); } if (i) for (let s = 0; s < seg; s++) { const a = (i - 1) * seg + s, b = (i - 1) * seg + (s + 1) % seg, c = i * seg + s, e = i * seg + (s + 1) % seg; idx.push(a, b, c, b, e, c); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({ uniforms: { ...U, tMap: { value: t }, uRect: { value: new THREE.Vector4(R.x, R.z, 1 / R.w, 1 / R.h) }, tScene: { value: null }, tDepth: { value: null }, uProj: { value: new THREE.Vector4() }, uRev: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, tEnv: { value: null }, uEnvI: { value: 1 }, uPM: { value: new THREE.Matrix4() }, tFoam: { value: this.foam } }, defines: { SSR: '' }, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: /* glsl */`
uniform float uTime; uniform sampler2D tMap; uniform vec4 uRect; varying vec3 vW; varying float vCrest;
vec4 seaMap( vec2 p ) { vec2 u = ( p - uRect.xy ) * uRect.zw; if ( u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0 ) return vec4( -20.0, -300.0, 0.0, 0.0 ); return texture2D( tMap, u ); }
void main() { vec3 p = position + vec3( cameraPosition.x, 0.0, cameraPosition.z ); vec2 q = p.xz; float L = length( position.xz ), fade = 1.0 - smoothstep( 120.0, 420.0, L ); vec4 m = seaMap( q ); float dep = max( - m.r, 0.0 ), sh = smoothstep( 0.0, 5.0, dep ), h = 0.0; vec2 o = vec2( 0.0 );
	for ( int i = 0; i < 5; i ++ ) { float f = float( i ), a = 1.12 + f * 1.9 + sin( f * 7.3 ) * 0.7, k = 0.16 * pow( 1.62, f ), A = 0.105 / pow( 1.50, f ); vec2 d = vec2( cos( a ), sin( a ) ); float ph = dot( d, q ) * k + uTime * sqrt( 9.8 * k ) * 0.82; h += A * sin( ph ) * sh; o += d * cos( ph ) * A * 0.75 * sh; }
	// swell turning into breakers over the shallows: crests travel along the shore distance
	float cd = - m.g, w = smoothstep( 46.0, 16.0, cd ) * smoothstep( -4.0, 5.0, cd ) * ( 1.0 - m.a * 0.6 ), wob = sin( q.x * 0.021 ) * 2.6 + sin( q.x * 0.057 + 1.3 ) * 1.1, ph = ( cd + wob ) * 0.42 + uTime * 0.78; float cr = pow( 0.5 + 0.5 * sin( ph ), 5.0 ); float set_ = 0.55 + 0.45 * sin( q.x * 0.017 + uTime * 0.13 + floor( ph / 6.2831853 ) * 2.1 ); h += cr * w * 0.34 * set_ * smoothstep( 0.0, 0.9, dep + 0.25 );
	h += ( sin( uTime * 0.62 + q.x * 0.11 + sin( q.x * 0.043 ) * 2.0 ) * 0.060 + sin( uTime * 0.97 - q.x * 0.19 + sin( q.x * 0.071 ) * 1.6 ) * 0.042 + sin( uTime * 0.41 + q.x * 0.37 ) * 0.016 ) * smoothstep( 26.0, 2.0, cd ) * ( 1.0 - m.a * 0.5 ); // run-up
	p.y = h * fade; p.xz += o * fade; vCrest = cr * w * set_ * fade; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 ); }`,
      fragmentShader: SHARED_PARS.replace('CSM_ATLAS', CSM_ATLAS.size.toFixed(1)) + /* glsl */`
uniform sampler2D tMap, tScene, tFoam; uniform highp sampler2D tDepth; uniform vec4 uRect, uProj; uniform float uRev, uEnvI; uniform vec2 uRes; uniform samplerCube tEnv; uniform mat4 uPM; varying vec3 vW; varying float vCrest;
vec4 seaMap( vec2 p ) { vec2 u = ( p - uRect.xy ) * uRect.zw; if ( u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0 ) return vec4( -20.0, -300.0, 0.0, 0.0 ); return texture2D( tMap, u ); }
float vz( float d ) { float n = uRev > 0.5 ? d : d * 2.0 - 1.0; return - uProj.w / ( n + uProj.z ); }
float h21( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
vec2 h22( vec2 p ) { float n = h21( p ); return vec2( n, h21( p + n + 17.3 ) ); }
/** Wave heights as folded sines dragged along their own slope: long swell down to ripples. */
float waves( vec2 p, int n, float t ) { float f = 0.55, s = 1.35, w = 1.0, a = 0.0, sum = 0.0, dir = 0.35; for ( int i = 0; i < 13; i ++ ) { if ( i >= n ) break; vec2 d = vec2( cos( dir ), sin( dir ) ); float x = dot( d, p ) * f + t * s; float e = exp( sin( x ) - 1.0 ), dx = e * cos( x ); p -= d * dx * w * 0.36; a += e * w; sum += w; w *= 0.80; f *= 1.21; s *= 1.075; dir += 2.399 + float( i ) * 0.11; } return a / sum; }
float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h21( i ), h21( i + vec2( 1.0, 0.0 ) ), f.x ), mix( h21( i + vec2( 0.0, 1.0 ) ), h21( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
float fb( vec2 p ) { return vn( p ) * 0.5 + vn( p * 2.07 + 3.1 ) * 0.27 + vn( p * 4.3 - 1.7 ) * 0.15 + vn( p * 8.9 + 5.2 ) * 0.08; }
void main() {
	vec3 V = cameraPosition - vW; float dist = length( V ); V /= dist; vec2 suv = gl_FragCoord.xy / uRes; float zw = - ( viewMatrix * vec4( vW, 1.0 ) ).z, zs0 = - vz( textureLod( tDepth, suv, 0.0 ).x ); vec4 m = seaMap( vW.xz ); float dep = max( vW.y - m.r, 0.0 ), cd = - m.g;
	// normal from the wave field; ripples fade with distance into roughness
	int n = dist < 45.0 ? 13 : dist < 160.0 ? 10 : 7; float e = 0.02 + dist * 0.0022, amp = mix( 0.62, 1.05, smoothstep( 1.0, 9.0, dep ) ) * mix( 1.0, 0.62, smoothstep( 150.0, 1500.0, dist ) ); vec2 p = vW.xz; float t = uTime * 1.05; float a0 = waves( p, n, t ), ax = waves( p + vec2( e, 0.0 ), n, t ), az = waves( p + vec2( 0.0, e ), n, t ); vec3 N = normalize( vec3( - ( ax - a0 ) / e * amp, 1.0, - ( az - a0 ) / e * amp ) ); vec3 gn = normalize( cross( dFdx( vW ), dFdy( vW ) ) ); if ( gn.y < 0.0 ) gn = - gn; if ( dist < 90.0 ) N = normalize( N + vec3( gn.x, 0.0, gn.z ) * 0.8 ); float rough = mix( 0.045, 0.17, smoothstep( 20.0, 900.0, dist ) );
	if ( dot( N, V ) < 0.02 ) N = normalize( N + V * ( 0.02 - dot( N, V ) ) ); float nv = max( dot( N, V ), 0.0 ), F = 0.02 + 0.98 * pow( 1.0 - nv, 5.0 ) * mix( 1.0, 0.72, smoothstep( 40.0, 900.0, dist ) );
	// refraction: what lies under the surface, bent and absorbed
	vec2 bend = N.xz * 0.050 * clamp( ( zs0 - zw ) * 0.5, 0.0, 1.0 ) / max( 1.0, zw * 0.10 ); vec2 ruv = clamp( suv + bend, 0.001, 0.999 ); float zs = - vz( textureLod( tDepth, ruv, 0.0 ).x ); if ( zs < zw ) { ruv = suv; zs = zs0; } vec3 under = textureLod( tScene, ruv, 0.0 ).rgb; float path = clamp( ( zs - zw ) * dist / zw, 0.0, 60.0 ); float dv = min( dep, 30.0 );
	vec3 k = vec3( 0.44, 0.105, 0.075 ), T = exp( - k * ( path * 0.55 + dv * 0.8 ) ); float sunV = sunShadow( vW, vec3( 0.0, 1.0, 0.0 ), 0.5 ); vec3 sky = textureLod( tEnv, vec3( 0.0, 1.0, 0.0 ), 6.0 ).rgb * uEnvI; vec3 E = uSunColor * max( uSunDir.y, 0.0 ) * sunV * 0.9 + sky * 3.14159; vec3 sc = mix( vec3( 0.0020, 0.0135, 0.0215 ), vec3( 0.0050, 0.0420, 0.0430 ), exp( - dv * 0.20 ) ); float back = pow( max( dot( - V, normalize( uSunDir + N * 0.45 ) ), 0.0 ), 3.0 ); vec3 body = sc * E * ( 0.55 + 0.45 * a0 ) + vec3( 0.006, 0.055, 0.050 ) * uSunColor * back * ( vCrest * 0.45 + a0 * a0 * 0.06 ) * sunV; vec3 refr = under * T + body * ( 1.0 - T );
	// reflection: march the depth buffer first, fall back to the sky
	vec3 R = reflect( - V, N ); R.y = abs( R.y ) + 0.004; R = normalize( R ); vec3 refl = textureLod( tEnv, R, rough * 8.0 + 0.4 ).rgb * uEnvI / max( uEnvI, 1e-3 ) ; refl *= 1.0;
#ifdef SSR
	if ( dist < 700.0 ) { vec3 rp = vW, vp; float st = 0.35 + dist * 0.030, hit = 0.0; vec2 hu = vec2( 0.0 ); float jit = h21( gl_FragCoord.xy * 0.013 ); vec3 q = vW + R * st * jit; for ( int i = 0; i < 22; i ++ ) { q += R * st; st *= 1.17; vec4 c = uPM * vec4( q, 1.0 ); if ( c.w <= 0.0 ) break; vec2 u = c.xy / c.w * 0.5 + 0.5; if ( u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0 ) break; float zz = - vz( textureLod( tDepth, u, 0.0 ).x ), dz = c.w - zz; if ( dz > 0.0 && dz < st * 2.2 && zz < 3000.0 ) { vec3 lo = q - R * st, hi = q; for ( int j = 0; j < 5; j ++ ) { vec3 md = ( lo + hi ) * 0.5; vec4 cc = uPM * vec4( md, 1.0 ); vec2 uu = cc.xy / cc.w * 0.5 + 0.5; if ( cc.w > - vz( textureLod( tDepth, uu, 0.0 ).x ) ) hi = md; else lo = md; hu = uu; } vec2 ed = smoothstep( vec2( 0.0 ), vec2( 0.09 ), hu ) * smoothstep( vec2( 0.0 ), vec2( 0.09 ), 1.0 - hu ); hit = ed.x * ed.y; break; } } vec4 sc4 = textureLod( tScene, hu, 0.0 ); refl = mix( refl, min( sc4.rgb, vec3( 40.0 ) ), hit * 0.92 ); }
#endif
	vec3 col = mix( refr, refl, F );
	// sun / moon glitter
	{ vec3 H = normalize( V + uSunDir ); float nh = max( dot( N, H ), 0.0 ), al = max( rough * rough, 0.0035 ) + 0.004, d = nh * nh * ( al * al - 1.0 ) + 1.0, D = al * al / ( 3.14159 * d * d ); float fh = 0.02 + 0.98 * pow( 1.0 - max( dot( V, H ), 0.0 ), 5.0 ); col += uSunColor * sunV * min( D * fh * 0.25 / max( nv * 0.6 + 0.12, 0.12 ), 60.0 ) * max( uSunDir.y, 0.05 ) * ( 1.0 + 6.0 * uNight ); }
	// foam: swash line, breakers, rock rings, cliff wash
	if ( dist < 620.0 ) { vec2 drift = vec2( sin( uTime * 0.21 + p.x * 0.03 ), cos( uTime * 0.17 + p.y * 0.04 ) ) * 0.05; vec4 fA = texture2D( tFoam, p / 6.1 + N.xz * 0.020 + drift ), fB = texture2D( tFoam, vec2( p.y, - p.x ) / 2.3 + 0.37 + N.xz * 0.030 - drift * 1.7 ); float cl = texture2D( tFoam, p / 23.0 + 0.13 + uTime * 0.0012 ).a; float Hf = fA.r * 0.46 + fA.g * 0.24 + fB.r * 0.13 + fB.g * 0.10 + fB.b * 0.07;
		float wob = sin( p.x * 0.021 ) * 2.6 + sin( p.x * 0.057 + 1.3 ) * 1.1, ph = ( cd + wob ) * 0.42 + uTime * 0.78, crest = pow( 0.5 + 0.5 * sin( ph + 0.35 ), 9.0 ), wake = pow( 0.5 + 0.5 * sin( ph + 1.5 ), 1.6 ), sur = smoothstep( 32.0, 12.0, cd ) * smoothstep( -5.0, 3.0, cd ) * ( 1.0 - m.a ), broken = smoothstep( 0.36, 0.66, cl );
		float D = max( crest * mix( 0.30, 1.0, broken ), wake * 0.46 * broken ) * sur * smoothstep( 0.03, 0.30, dep ); // breakers and the foam they leave behind
		float th = dep - 0.040 * fA.a; D = max( D, 0.93 * smoothstep( 0.045, 0.004, th ) ); D = max( D, ( 0.20 + 0.42 * cl ) * smoothstep( 0.46, 0.05, dep ) ); // edge of the wash, lace behind it
		float pulse = 0.5 + 0.5 * sin( uTime * 1.15 + p.x * 0.35 + p.y * 0.21 ), ring = m.b; D = max( D, smoothstep( 0.30 + 0.22 * pulse, 1.0, ring ) * 0.92 ); D = max( D, smoothstep( 0.05, 0.6, ring ) * 0.44 ); D = max( D, m.a * smoothstep( 9.0 + 3.0 * pulse, 0.5, cd ) * ( 0.42 + 0.42 * cl ) ); D = max( D, smoothstep( 0.30, 0.02, zs0 - zw ) * 0.62 * step( dep, 6.0 ) * smoothstep( 90.0, 40.0, dist ) );
		D = clamp( D, 0.0, 1.0 ) * smoothstep( 620.0, 380.0, dist ); float hs = Hf + ( cl - 0.5 ) * 0.30, soft = mix( 0.13, 0.30, smoothstep( 25.0, 160.0, dist ) ), f = smoothstep( 0.98 - D - soft, 0.98 - D + soft, hs + 0.10 ) * smoothstep( 0.02, 0.12, D ); float film = D * 0.20 * smoothstep( 0.1, 0.5, D );
		float fl = max( dot( normalize( N * vec3( 1.6, 1.0, 1.6 ) + vec3( 0.0, 0.5, 0.0 ) ), uSunDir ), 0.0 ); vec3 fc = vec3( 0.74, 0.77, 0.78 ) / 3.14159 * ( uSunColor * fl * sunV * 1.35 + sky * 3.14159 * 0.92 ) * mix( 0.66, 1.08, clamp( hs * 1.15, 0.0, 1.0 ) ); col = mix( col, fc, clamp( f * 0.95 + film, 0.0, 0.96 ) ); }
	vec4 hz = aerial( vW ); col = mix( col, hz.rgb, hz.a ); gl_FragColor = vec4( col, 0.0 );
}` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.name = 'sea'; this.mesh.renderOrder = -10;
  }
  /** Hands the finished opaque image to the water shader. Runs between the two scene passes. */
  bind(main: { texture: THREE.Texture; depthTexture: THREE.Texture | null; width: number; height: number }, cam: THREE.PerspectiveCamera, env: THREE.Texture | null, envI: number, rev: boolean) { const u = this.mat.uniforms, P = cam.projectionMatrix.elements; u.tScene.value = main.texture; u.tDepth.value = main.depthTexture; u.uProj.value.set(P[0], P[5], P[10], P[14]); u.uRev.value = rev ? 1 : 0; u.uRes.value.set(main.width, main.height); u.tEnv.value = env; u.uEnvI.value = envI; (u.uPM.value as THREE.Matrix4).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); }
  setSSR(on: boolean) { if (on) this.mat.defines.SSR = ''; else delete this.mat.defines.SSR; this.mat.needsUpdate = true; }
}
