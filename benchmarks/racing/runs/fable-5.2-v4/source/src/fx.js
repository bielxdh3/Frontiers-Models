// Particles: tyre smoke, surface dust and nitro flame. Two pooled THREE.Points clouds (alpha + additive), shader-drawn soft discs.
import * as THREE from 'three';
import { G } from './materials.js';
import { clamp } from './util.js';

class Cloud {
  constructor(scene, n, additive) {
    this.n = n; this.head = 0; this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.dat = new Float32Array(n * 4); // dat: age, life, size0, growth
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aDat', new THREE.BufferAttribute(this.dat, 4).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < n; i++) { this.dat[i * 4] = 1; this.dat[i * 4 + 1] = 1; this.pos[i * 3 + 1] = -999; }
    this.mat = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 800 }, uSun: G.uSunColor, uNight: G.uNight }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false,
      vertexShader: `attribute vec4 aCol; attribute vec4 aDat; uniform float uScale; varying vec4 vCol; varying float vK;
        void main(){ float k = clamp(aDat.x / aDat.y, 0.0, 1.0); vK = k; vCol = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = k >= 1.0 ? 0.0 : (aDat.z + aDat.w * k) * uScale / max(0.5, -mv.z); }`,
      fragmentShader: `varying vec4 vCol; varying float vK; uniform vec3 uSun; uniform float uNight;
        void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p); if (r > 1.0) discard; float a = (1.0 - r) * (1.0 - r) * vCol.a * (1.0 - vK) * smoothstep(0.0, 0.08, vK);
          ${additive ? 'gl_FragColor = vec4(vCol.rgb * a, 1.0);' : 'vec3 lit = vCol.rgb * mix(vec3(0.55) + 0.5 * normalize(uSun + 0.001) , vec3(0.12, 0.13, 0.17), uNight); gl_FragColor = vec4(lit, a);'} }` });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 6; scene.add(this.points); this.live = 0;
  }
  emit(x, y, z, vx, vy, vz, r, g, b, a, life, size, growth) { const i = this.head; this.head = (i + 1) % this.n; this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz; this.col[i * 4] = r; this.col[i * 4 + 1] = g; this.col[i * 4 + 2] = b; this.col[i * 4 + 3] = a; this.dat[i * 4] = 0; this.dat[i * 4 + 1] = life; this.dat[i * 4 + 2] = size; this.dat[i * 4 + 3] = growth; }
  update(dt, drag, rise) { let live = 0; const d = Math.exp(-drag * dt); for (let i = 0; i < this.n; i++) { const a = this.dat[i * 4]; if (a >= this.dat[i * 4 + 1]) continue; live++; this.dat[i * 4] = a + dt; this.vel[i * 3] *= d; this.vel[i * 3 + 2] *= d; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * d + rise * dt; this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt; }
    this.live = live; this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aCol.needsUpdate = true; this.geo.attributes.aDat.needsUpdate = true; }
  clear() { for (let i = 0; i < this.n; i++) this.dat[i * 4] = this.dat[i * 4 + 1]; }
}
const DUST = { sand: [0.86, 0.76, 0.58], dirt: [0.52, 0.42, 0.32], grass: [0.48, 0.44, 0.33], water: [0.9, 0.95, 1.0] };
export class Fx {
  constructor(gfx, world, assets) { this.gfx = gfx; this.smoke = new Cloud(gfx.scene, 900, false); this.flame = new Cloud(gfx.scene, 260, true); this.acc = new Map(); this.emitted = { smoke: 0, dust: 0, flame: 0 }; }
  reset() { this.smoke.clear(); this.flame.clear(); this.acc.clear(); }
  step() { }
  update(dt, views, race, cam) {
    const h = this.gfx.renderer.domElement.height; const sc = h / (2 * Math.tan((cam.fov || 50) * Math.PI / 360)); this.smoke.mat.uniforms.uScale.value = sc; this.flame.mat.uniforms.uScale.value = sc;
    if (race && dt > 0) for (const car of race.cars) { const R = car.R, p = car.p, v = car.v; const dx = p[0] - cam.position.x, dz = p[2] - cam.position.z; if (dx * dx + dz * dz > 220 * 220) continue; let acc = this.acc.get(car) || 0;
      for (let w = 0; w < 4; w++) { const wh = car.wheels[w]; if (!wh.contact || !wh.wp) continue; const slip = Math.max(Math.abs(wh.slipLat), Math.abs(wh.slipLong) * 0.9); const hard = wh.surface === 'asphalt' || wh.surface === 'kerb';
        let rate = 0; if (hard) rate = car.speed > 6 ? clamp((slip - 0.2) * 90, 0, 45) : (w >= 2 && Math.abs(wh.slipLong) > 0.5 ? 30 : 0); else rate = clamp(car.speed * 1.4, 0, 40) * (w >= 2 ? 1 : 0.5);
        if (rate <= 0) continue; acc += rate * dt; while (acc >= 1) { acc -= 1; const j = () => (Math.random() - 0.5);
          if (hard) { this.smoke.emit(wh.wp[0] + j() * 0.3, wh.wp[1] + 0.1, wh.wp[2] + j() * 0.3, v[0] * 0.25 + j() * 1.2, 0.5 + Math.random() * 0.8, v[2] * 0.25 + j() * 1.2, 0.92, 0.92, 0.94, 0.2, 1.1 + Math.random() * 0.8, 0.7, 3.2); this.emitted.smoke++; }
          else { const c = DUST[wh.surface] || DUST.dirt; this.smoke.emit(wh.wp[0] + j() * 0.3, wh.wp[1] + 0.15, wh.wp[2] + j() * 0.3, v[0] * 0.35 + j() * 2, 0.8 + Math.random() * 1.4, v[2] * 0.35 + j() * 2, c[0], c[1], c[2], 0.3, 1.3 + Math.random() * 0.9, 0.8, 4.2); this.emitted.dust++; } } }
      this.acc.set(car, acc);
      if (car.nitroActive) { const hz = car.spec.half[2]; for (const sx of [-0.42, 0.42]) for (let k = 0; k < 2; k++) { const lx = sx, ly = -0.18, lz = -hz - 0.05; const x = p[0] + R[0] * lx + R[3] * ly + R[6] * lz, y = p[1] + R[1] * lx + R[4] * ly + R[7] * lz, z = p[2] + R[2] * lx + R[5] * ly + R[8] * lz; const s = 3 + Math.random() * 5; const hot = Math.random();
          this.flame.emit(x, y, z, v[0] - R[6] * s, v[1] - R[7] * s + 0.3, v[2] - R[8] * s, 0.5 + 0.5 * hot, 0.55 + 0.25 * hot, 1.6, 1.0, 0.09 + Math.random() * 0.08, 0.34, -0.2); this.emitted.flame++; } }
    }
    this.smoke.update(dt, 1.4, 0.5); this.flame.update(dt, 0.5, 0);
  }
}
