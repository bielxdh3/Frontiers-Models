// Night lighting: street lamps and shop windows in a ground grid (evaluated per pixel with the material's own BRDF), real SpotLight
// headlights with a low-beam pattern on the player and the nearest rivals, faint light cones in the air, tail-light glow on the road.
import * as THREE from 'three';
import { clamp } from '../core/math.ts';
import type { Vehicle } from '../physics/vehicle.ts';
import type { CarModel } from '../car/carModel.ts';
import type { LampLight } from '../world/trackside.ts';
import type { Track } from '../world/track.ts';
import { U, lit } from './shared.ts';

const CELL = 4, SPOTS = 4;
/** Two textures: lamp records, and for every 4 m cell the four lamps that matter most there. */
export function buildLampGrid(L: LampLight[], T: Track) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < T.n; i += 4) { x0 = Math.min(x0, T.px[i]); x1 = Math.max(x1, T.px[i]); z0 = Math.min(z0, T.pz[i]); z1 = Math.max(z1, T.pz[i]); } x0 -= 80; z0 -= 80; x1 += 80; z1 += 80; const w = Math.ceil((x1 - x0) / CELL), h = Math.ceil((z1 - z0) / CELL), n = L.length, d = new Float32Array(n * 3 * 4), best: [number, number][][] = Array.from({ length: w * h }, () => []);
  L.forEach((l, i) => { d.set([l.x, l.y, l.z, l.r], i * 4); d.set([...l.color, 0], (n + i) * 4); const q = l.dir ?? [0, -1, 0], m = Math.hypot(...q) || 1; d.set([q[0] / m, q[1] / m, q[2] / m, l.dir ? l.cone ?? 0 : -2], (2 * n + i) * 4); const lum = l.color[0] * 0.3 + l.color[1] * 0.6 + l.color[2] * 0.1; for (let j = Math.floor((l.z - l.r - z0) / CELL); j <= (l.z + l.r - z0) / CELL; j++) for (let k = Math.floor((l.x - l.r - x0) / CELL); k <= (l.x + l.r - x0) / CELL; k++) { if (j < 0 || k < 0 || j >= h || k >= w) continue; const dx = Math.max(0, Math.abs(x0 + (k + 0.5) * CELL - l.x) - CELL / 2), dz = Math.max(0, Math.abs(z0 + (j + 0.5) * CELL - l.z) - CELL / 2), D = dx * dx + dz * dz; if (D > l.r * l.r) continue; const win = 1 - (D / (l.r * l.r)) ** 2; best[j * w + k].push([i, lum * win * win / (D + 9)]); } });
  const g = new Uint16Array(w * h * 4); best.forEach((b, i) => { b.sort((p, q) => q[1] - p[1]); for (let k = 0; k < 4 && k < b.length; k++) g[i * 4 + k] = b[k][0] + 1; }); const a = new THREE.DataTexture(d, n, 3, THREE.RGBAFormat, THREE.FloatType); a.needsUpdate = true; const t = new THREE.DataTexture(g, w, h, THREE.RGBAIntegerFormat, THREE.UnsignedShortType); t.internalFormat = 'RGBA16UI'; t.needsUpdate = true; U.uLampData.value = a; U.uLampGrid.value = t; U.uLampRect.value.set(x0, z0, 1 / CELL, 1 / CELL);
}
/** Lamp positions on the bodies (x half spacing, y above ground, z along the car). */
const HEAD: Record<string, [number, number, number]> = { coupe: [0.66, 0.66, -1.98], hatch: [0.66, 0.70, -1.90] }, TAIL: Record<string, [number, number, number]> = { coupe: [0.60, 0.72, 2.22], hatch: [0.62, 0.80, 1.98] };
export class NightLights {
  spots: THREE.SpotLight[] = []; cones: THREE.Mesh[] = []; on = false; private coneMat: THREE.ShaderMaterial; private tmp = new THREE.Vector3(); owners = [-1, -1, -1, -1]; /** headlights that really light the scene */ limit = SPOTS;
  constructor(scene: THREE.Scene, late: THREE.Scene) {
    for (let i = 0; i < SPOTS; i++) { const s = new THREE.SpotLight(0xffffff, 0, 105, 0.72, 0.25, 2); s.color.setRGB(1.0, 0.93, 0.80); s.name = 'headlight' + i; s.visible = false; scene.add(s, s.target); this.spots.push(s); }
    const g = new THREE.CylinderGeometry(0.085, 1.55, 15, 28, 14, true); g.translate(0, -7.5, 0); g.rotateX(Math.PI / 2 - 0.045); // apex at the lamp, opening towards -z, dipping a little
    this.coneMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, toneMapped: false, uniforms: { uK: { value: 0.010 } }, vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vL; void main() { vec4 p = modelViewMatrix * vec4( position, 1.0 ); vN = normalize( normalMatrix * normal ); vV = - p.xyz; vL = length( position ) / 15.0; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN; varying vec3 vV; varying float vL; uniform float uK; void main() { float f = abs( dot( normalize( vN ), normalize( vV ) ) ); float a = pow( f, 2.4 ) * pow( max( 1.0 - vL, 0.0 ), 2.2 ) / ( 0.10 + vL * 1.5 ) * smoothstep( 0.0, 0.03, vL ) * smoothstep( 0.6, 3.0, length( vV ) ); gl_FragColor = vec4( vec3( 1.0, 0.92, 0.78 ) * a * uK, 0.0 ); }' });
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(g, this.coneMat); m.name = 'lightCone'; m.visible = false; m.renderOrder = 30; m.frustumCulled = false; late.add(m); this.cones.push(m); }
  }
  set(on: boolean) { this.on = on; U.uLampOn.value = on ? 1 : 0; this.spots.forEach((s, i) => { s.visible = on && i < this.limit; }); if (!on) for (const c of this.cones) c.visible = false; }
  setLimit(n: number) { this.limit = n; this.set(this.on); }
  /** Follows the interpolated car poses; called after the models were posed. */
  update(cars: Vehicle[], models: CarModel[], player: number, cam: THREE.Vector3, firstPerson: boolean, time: number) {
    let g = 0; const glow = (x: number, y: number, z: number, r: number, c: [number, number, number], k: number) => { if (g >= 8 || k <= 0) return; (U.uGlowPos.value[g] as THREE.Vector4).set(x, y, z, r); (U.uGlowCol.value[g] as THREE.Vector3).set(c[0] * k, c[1] * k, c[2] * k); g++; };
    const T = this.tmp, order = cars.map((_, i) => i).sort((a, b) => (a === player ? -1 : b === player ? 1 : models[a].chassis.position.distanceToSquared(cam) - models[b].chassis.position.distanceToSquared(cam))); order.forEach((i, rank) => {
      const v = cars[i], m = models[i], id = v.spec.id, shy = m.shell.position.y, shz = m.shell.position.z, at = (x: number, y: number, z: number) => T.set(x, y + shy, z + shz).applyMatrix4(m.chassis.matrixWorld);
      if (this.on) { const L = TAIL[id]; at(0, L[1] - 0.12, L[2] + 0.42); glow(T.x, T.y, T.z, 5.5, [1.0, 0.018, 0.006], 0.075 + 0.20 * m.brakeGlow); if (rank < this.limit) { const s = this.spots[rank], H = HEAD[id]; at(0, H[1], H[2] + 0.05); s.position.copy(T); at(0, H[1] - 0.62, H[2] - 24); s.target.position.copy(T); s.target.updateMatrixWorld(); s.updateMatrixWorld(); s.intensity = rank === 0 ? 520 : 420; this.owners[rank] = i; } }
      if (v.nitroK > 0.02) { const L = TAIL[id]; at(0, 0.34, L[2] + 0.55); const f = 0.8 + 0.2 * Math.sin(time * 71 + i * 9) * Math.sin(time * 43); glow(T.x, T.y, T.z, 4.5, this.on ? [0.55, 0.42, 1.0] : [1.0, 0.55, 0.25], v.nitroK * f * (this.on ? 0.9 : 7)); }
      const near = models[i].chassis.position.distanceTo(cam) < 160; for (let k = 0; k < 2; k++) { const c = this.cones[i * 2 + k]; if (!c) continue; c.visible = this.on && near && !(firstPerson && i === player); if (c.visible) { const H = HEAD[id]; at((k ? 1 : -1) * H[0], H[1], H[2] - 0.03); c.position.copy(T); c.quaternion.copy(m.chassis.quaternion); } }
    }); U.uGlowN.value = g; (U.uSpotOwn.value as THREE.Vector4).set(this.owners[0], this.owners[1], this.owners[2], this.owners[3]); void clamp; void lit;
  }
}
/** GLSL: low-beam pattern with cut-off, and cars standing in the light. */
export const BEAM_GLSL = /* glsl */`
float headBeam( vec3 r, vec3 f ) { // r: ray from the lamp, f: beam axis (both in view space)
	vec3 up = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz, rt = normalize( cross( f, up ) ), u2 = cross( rt, f ); float c = dot( r, f ); if ( c <= 0.05 ) return 0.0; float x = dot( r, rt ) / c, y = dot( r, u2 ) / c + 0.026; // y = 0: height of the lamps at any distance
	float cut = smoothstep( 0.022 + max( x, 0.0 ) * 0.16, -0.012 + max( x, 0.0 ) * 0.10, y ), hot = exp( - pow( ( x - 0.03 ) / 0.20, 2.0 ) ) * exp( - pow( ( y + 0.022 ) / 0.030, 2.0 ) ), wide = exp( - pow( x / 0.46, 2.0 ) ) * exp( - pow( ( y + 0.040 ) / 0.046, 2.0 ) ) * 0.17, spill = exp( - dot( vec2( x * 1.2, y * 2.0 ), vec2( x * 1.2, y * 2.0 ) ) * 5.0 ) * 0.020;
	float near = 0.014 * exp( - pow( x / 0.62, 2.0 ) ) * smoothstep( -0.62, -0.10, y ) * step( y, -0.05 ); return ( hot + wide ) * cut + spill + near;
}
float carShade( float own, vec3 p, vec3 L ) { float s = 1.0; for ( int j = 0; j < 6; j ++ ) { if ( float( j ) >= uCarN ) break; if ( abs( float( j ) - own ) < 0.5 ) continue; vec4 C = uCarPos[ j ]; vec3 a = p - C.xyz, d = L - p; float c = cos( C.w ), n = sin( C.w ); vec3 o = vec3( a.x * c + a.z * n, a.y - 0.68, - a.x * n + a.z * c ), v = vec3( d.x * c + d.z * n, d.y, - d.x * n + d.z * c ), h = vec3( uCarDim[ j ].x, 0.46, uCarDim[ j ].y ); if ( all( lessThan( abs( o ), h + vec3( 0.16, 0.25, 0.16 ) ) ) ) continue; vec3 iv = 1.0 / ( v + vec3( 1e-5 ) ), t0 = ( - h - o ) * iv, t1 = ( h - o ) * iv, a0 = min( t0, t1 ), a1 = max( t0, t1 ); float n0 = max( max( a0.x, a0.y ), a0.z ), n1 = min( min( a1.x, a1.y ), a1.z ); if ( n1 > max( n0, 0.0 ) && n0 < 1.0 ) s *= 1.0 - smoothstep( 0.0, 0.7, ( n1 - max( n0, 0.0 ) ) * length( v ) ); } return s; }
`;
