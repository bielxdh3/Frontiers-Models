// Sky, image based light and horizon colour, all from one HDRI so sun, reflections and haze always agree.
import * as THREE from 'three';
import { Assets } from '../core/assets.ts';
import { U, blit, pass } from './shared.ts';

export type TimeOfDay = 'golden' | 'night';
interface Look { srcEl: number; srcAz: number; el: number; az: number; scale: number; sun: [number, number, number]; sunI: number; disc: number; envMax: number; ground: [number, number, number]; exposure: number; fog: [number, number, number, number]; fogTint: [number, number, number]; env: number }
// el/az of the light in the source image and in the world (degrees; world azimuth clockwise from north)
export const LOOKS: Record<TimeOfDay, Look> = {
  golden: { srcEl: 7.6, srcAz: 35.9, el: 11.0, az: 260, scale: 1.0, sun: [1.0, 0.61, 0.31], sunI: 26, disc: 420, envMax: 9, ground: [0.42, 0.32, 0.22], exposure: 0.56, fog: [0.00042, 0.0085, 30, 0.94], fogTint: [0.94, 0.95, 0.98], env: 0.78 },
  night: { srcEl: 13.8, srcAz: 36.1, el: 20, az: 258, scale: 0.0115, sun: [0.62, 0.76, 1.0], sunI: 0.28, disc: 0, envMax: 0.3, ground: [0.008, 0.009, 0.012], exposure: 5.2, fog: [0.00075, 0.010, 20, 1], fogTint: [0.9, 0.95, 1.05], env: 4.7 },
};
const SKY_FN = /* glsl */`
uniform sampler2D tSky; uniform vec4 uMap; uniform vec4 uSrc; uniform vec3 uDisc; uniform vec3 uSunD; uniform float uEnvMax; uniform vec3 uGround;
float starField( vec3 d ) { // sparse points on the faces of a cube, one candidate per cell
	vec3 a = abs( d ); vec2 uv; float f; if ( a.x >= a.y && a.x >= a.z ) { uv = d.yz / a.x; f = d.x > 0.0 ? 0.0 : 1.0; } else if ( a.y >= a.z ) { uv = d.xz / a.y; f = 2.0; } else { uv = d.xy / a.z; f = d.z > 0.0 ? 4.0 : 5.0; }
	float s = 0.0; for ( int k = 0; k < 2; k ++ ) { vec2 g = uv * ( k == 0 ? 34.0 : 78.0 ), id = floor( g ); vec3 h = fract( sin( vec3( dot( id, vec2( 127.1, 311.7 ) ), dot( id, vec2( 269.5, 183.3 ) ), dot( id, vec2( 419.2, 371.9 ) ) ) + f * 17.3 + float( k ) * 41.0 ) * 43758.5453 ); float on = step( k == 0 ? 0.86 : 0.80, h.z ), e = length( fract( g ) - 0.2 - 0.6 * h.xy ) / ( k == 0 ? 0.034 : 0.070 ), m = fract( h.z * 37.7 ); s += on * exp( - e * e ) * ( k == 0 ? 0.22 + 0.95 * m * m * m : 0.03 + 0.15 * m * m ); }
	return s; }
vec3 skyRadiance( vec3 d, float disc, float clampMax ) { // uMap: az offset (turns), elevation factor k, texture vertical extent, brightness
	float el = asin( clamp( d.y, -1.0, 1.0 ) ), e2 = el <= 0.0 ? el * uMap.y : el * mix( uMap.y, 1.0, smoothstep( 0.26, 1.13, el ) );
	float az = atan( d.x, - d.z ) * 0.15915494; vec2 uv = vec2( az + uMap.x, clamp( ( e2 * 57.29578 + uMap.z ) / ( 90.0 + uMap.z ), 0.001, 0.999 ) );
	vec3 c = textureLod( tSky, uv, 0.0 ).rgb * uMap.w; float s = dot( d, uSunD ); if ( clampMax > 0.0 ) { float m = max( c.r, max( c.g, c.b ) ); c *= min( 1.0, clampMax / max( m, 1e-4 ) ); }
	if ( uSrc.x > 0.0 ) { // golden hour: warmer, denser glow around the sun, cooler sky opposite
		vec2 h = normalize( d.xz + 1e-5 ), sh = normalize( uSunD.xz ); float g = pow( max( dot( h, sh ) * 0.5 + 0.5, 0.0 ), 5.0 ) * exp( - max( d.y, 0.0 ) * 2.6 ); float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); c = max( mix( vec3( l ), c, 1.18 ), 0.0 ); c *= mix( vec3( 0.93, 0.98, 1.08 ), vec3( 1.20, 0.86, 0.60 ), g * uSrc.x ); }
	if ( uSrc.y > 0.0 ) { // night: the photograph's wide glare gives way to a compact moon, faint halo and stars
		float th = acos( clamp( s, -1.0, 1.0 ) ) * 57.29578; c *= mix( 0.20, 1.0, smoothstep( 1.0, 34.0, th ) ); c = mix( vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), c, 1.15 ); c += vec3( 0.80, 0.90, 1.0 ) * ( 0.030 * exp( - th / 2.2 ) + 0.010 * exp( - th / 9.0 ) );
		if ( disc > 0.0 ) { float up = smoothstep( 0.02, 0.22, d.y ); c += vec3( 0.92, 0.96, 1.0 ) * starField( d ) * 0.30 * up * smoothstep( 2.0, 14.0, th ); vec3 mr = normalize( cross( uSunD, vec3( 0.0, 1.0, 0.0 ) ) ), mu = cross( mr, uSunD ); vec2 q = vec2( dot( d, mr ), dot( d, mu ) ) / 0.0113; float rr = length( q ); float mare = 0.5 + 0.5 * sin( q.x * 4.1 + 1.3 * sin( q.y * 3.7 + 0.6 ) ) * sin( q.y * 3.3 + 1.1 * sin( q.x * 2.9 ) ); c = mix( c, vec3( 1.0, 0.97, 0.90 ) * mix( 0.42, 1.0, 1.0 - 0.55 * smoothstep( 0.45, 0.85, mare ) ) * ( 1.0 - 0.25 * rr * rr ) * 1.05, smoothstep( 1.06, 0.94, rr ) ); } }
	else if ( disc > 0.0 ) c += uDisc * smoothstep( 0.999965, 0.99998, s ) * disc;
	return c;
}`;
export class Sky {
  mesh: THREE.Mesh; env: THREE.Texture | null = null; look: Look = LOOKS.golden; tod: TimeOfDay = 'golden'; sun = new THREE.DirectionalLight(0xffffff, 1); dir = new THREE.Vector3(); private r: THREE.WebGLRenderer; private maps: Partial<Record<TimeOfDay, { texture: THREE.Texture; below: number }>> = {}; private mat: THREE.ShaderMaterial; private lutMat: THREE.ShaderMaterial; private envMat: THREE.ShaderMaterial; lut: THREE.WebGLRenderTarget; private envRT: THREE.WebGLRenderTarget | null = null; stats: Record<string, any> = {};
  private u = { tSky: { value: null as THREE.Texture | null }, uMap: { value: new THREE.Vector4() }, uSrc: { value: new THREE.Vector4() }, uDisc: { value: new THREE.Vector3() }, uSunD: { value: new THREE.Vector3() }, uEnvMax: { value: 10 }, uGround: { value: new THREE.Vector3() }, uSkyMax: { value: 0 } };
  constructor(r: THREE.WebGLRenderer) {
    this.r = r; const g = new THREE.SphereGeometry(1, 48, 24); this.mat = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, depthTest: true, toneMapped: false, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = p; }', fragmentShader: SKY_FN + 'varying vec3 vD; uniform float uSkyMax; void main() { gl_FragColor = vec4( skyRadiance( normalize( vD ), 1.0, uSkyMax ), 0.0 ); }' });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = -100; this.mesh.name = 'sky'; // drawn first without writing depth
    this.envMat = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, toneMapped: false, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: SKY_FN + 'varying vec3 vD; void main() { vec3 d = normalize( vD ); vec3 c = skyRadiance( normalize( vec3( d.x, max( d.y, 0.0 ), d.z ) ), 0.0, uEnvMax ); vec3 h = skyRadiance( normalize( vec3( d.x, 0.06, d.z ) ), 0.0, uEnvMax ); c = mix( c, mix( h * 0.35, uGround, smoothstep( 0.0, -0.35, d.y ) ), smoothstep( 0.01, -0.05, d.y ) ); gl_FragColor = vec4( c, 1.0 ); }' });
    this.lut = new THREE.WebGLRenderTarget(256, 128, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, depthBuffer: false }); U.uSkyLut.value = this.lut.texture;
    this.lutMat = pass(SKY_FN + /* glsl */`varying vec2 vUv; void main() { float az = ( vUv.x - 0.5 ) * 6.2831853, el = ( vUv.y - 0.5 ) * 3.14159265; vec3 s = vec3( 0.0 ); float w = 0.0;
      for ( int j = -4; j <= 4; j ++ ) for ( int i = -8; i <= 8; i ++ ) { float a = az + float( i ) * 0.022, e = max( el + float( j ) * 0.018, 0.012 ); float k = exp( - float( i * i ) * 0.03 - float( j * j ) * 0.10 ); s += k * skyRadiance( vec3( cos( e ) * cos( a ), sin( e ), cos( e ) * sin( a ) ), 0.0, uEnvMax * 0.55 ); w += k; } gl_FragColor = vec4( s / w, 1.0 ); }`, this.u);
  }
  async load(a: Assets, which: TimeOfDay[]) { await Promise.all(which.map(async k => { if (!this.maps[k]) this.maps[k] = await a.sky(k); })); }
  /** Switches the lighting mode: directional light, IBL, haze and exposure. */
  apply(tod: TimeOfDay, scene: THREE.Scene) {
    const L = this.look = LOOKS[tod], m = this.maps[tod]!, u = this.u, D = Math.PI / 180; this.tod = tod; u.tSky.value = m.texture; const el = L.el * D, az = L.az * D; this.dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    // source azimuth is measured from the image centre, increasing to the right (clockwise seen from above)
    u.uMap.value.set(0.5 + L.srcAz / 360 - L.az / 360, L.srcEl / L.el, m.below, L.scale); u.uSrc.value.set(tod === 'golden' ? 1 : 0, tod === 'night' ? 1 : 0, 0, 0); u.uDisc.value.set(1.0, 0.66, 0.34).multiplyScalar(L.disc); u.uSunD.value.copy(this.dir); u.uEnvMax.value = L.envMax; u.uSkyMax.value = tod === 'night' ? 1.1 : 0; // keeps the moon a disc instead of a flare
    u.uGround.value.set(...L.ground);
    blit(this.r, this.lutMat, this.lut); const es = new THREE.Scene(), em = new THREE.Mesh(this.mesh.geometry, this.envMat); es.add(em); const pm = new THREE.PMREMGenerator(this.r); const old = this.envRT; this.envRT = pm.fromScene(es, 0, 0.1, 10, { size: 512 } as any); pm.dispose(); old?.dispose(); this.env = this.envRT.texture; scene.environment = this.env; scene.environmentIntensity = L.env;
    this.sun.color.setRGB(...L.sun); this.sun.intensity = L.sunI; this.sun.position.copy(this.dir).multiplyScalar(100); this.sun.target.position.set(0, 0, 0); U.uSunDir.value.copy(this.dir); U.uSunColor.value.set(...L.sun).multiplyScalar(L.sunI); U.uNight.value = tod === 'night' ? 1 : 0; U.uFogP.value.set(...L.fog); U.uFogTint.value.set(...L.fogTint); U.uAmbSat.value = tod === 'golden' ? 0.58 : 0.8; if (tod === 'golden') U.uBounce.value.set(0.74, 0.51, 0.32); else U.uBounce.value.set(0.30, 0.26, 0.22); this.measure();
  }
  /** Irradiance of the visible sky on level ground, read back from the horizon table (used to balance sun and exposure). */
  private measure() { const w = 256, h = 128, b = new Uint16Array(w * h * 4); this.r.readRenderTargetPixels(this.lut, 0, 0, w, h, b); const E = [0, 0, 0], hz = [0, 0, 0]; for (let j = h / 2; j < h; j++) { const el = (j + 0.5 - h / 2) / h * Math.PI, k = Math.cos(el) * Math.sin(el) * (Math.PI / h) * (2 * Math.PI / w); for (let i = 0; i < w; i++) for (let c = 0; c < 3; c++) { const v = THREE.DataUtils.fromHalfFloat(b[(j * w + i) * 4 + c]); E[c] += v * k; if (j === h / 2 + 2) hz[c] += v / w; } } this.stats = { skyIrradiance: E.map(v => +v.toFixed(4)), horizon: hz.map(v => +v.toFixed(4)), sunHorizontal: +(this.look.sunI * Math.sin(this.look.el * Math.PI / 180)).toFixed(3) }; }
}
