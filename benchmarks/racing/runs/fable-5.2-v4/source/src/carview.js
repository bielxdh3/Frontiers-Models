// Binds a physics Vehicle to its procedural model: interpolated pose, suspension/steer/spin on chassis-parented wheels,
// steering wheel + live instrument cluster, brake/reverse/tail lights, night headlights (real SpotLights) and glow billboards.
import * as THREE from 'three';
import { buildCar } from './car-model.js';
import { G as PG } from './vehicle.js';
import { clamp, lerp } from './util.js';
import { unregister } from './materials.js';

const glowGeo = new THREE.PlaneGeometry(1, 1);
export function makeGlow(color, size, opts = {}) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uSize: { value: size }, uI: { value: 1 }, uDir: { value: new THREE.Vector3(0, 0, opts.dir || 0) } },
    vertexShader: `uniform float uSize; uniform vec3 uDir; varying vec2 vUv; varying float vFace;
      void main(){ vUv = uv * 2.0 - 1.0; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 d = normalize(mat3(modelViewMatrix) * uDir); vFace = length(uDir) < 0.5 ? 1.0 : smoothstep(-0.05, 0.45, dot(d, normalize(-mv.xyz)));
        mv.xy += position.xy * uSize * (0.6 + 0.4 * vFace); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uI; varying vec2 vUv; varying float vFace;
      void main(){ float r = length(vUv); float a = exp(-r * r * 5.0) * 0.9 + exp(-r * 22.0) * 1.6; a *= smoothstep(1.0, 0.7, r); gl_FragColor = vec4(uColor * a * uI * vFace, 1.0); }`,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false,
  });
  const m = new THREE.Mesh(glowGeo, mat); m.frustumCulled = false; m.renderOrder = 20; m.userData.glow = true; return m;
}

export class CarView {
  constructor(vehicle, model, assets, livery, scene) {
    this.v = vehicle; this.car = buildCar(model, assets, livery); this.model = model; this.scene = scene; const s = vehicle.spec;
    this.sag = s.mass * PG / (4 * s.k); this.cgH = s.radius + s.restLen - this.sag - s.mountY;
    this.root = this.car.root; this.car.chassis.position.y = -this.cgH; scene.add(this.root);
    this.pos = new THREE.Vector3(); this.quat = new THREE.Quaternion(); this.fwd = new THREE.Vector3(); this.up = new THREE.Vector3(); this.left = new THREE.Vector3();
    const D = this.car.design; this.D = D; const hx = 0.62, hy = model === 'gt' ? 0.5 : 0.56;
    this.lightPos = { head: [[hx, hy, D.zF - 0.02], [-hx, hy, D.zF - 0.02]], tail: [[0.62, model === 'gt' ? 0.66 : 0.72, D.zR - 0.03], [-0.62, model === 'gt' ? 0.66 : 0.72, D.zR - 0.03]] };
    this.glows = { head: [], tail: [] }; this.spots = []; this.night = false; this.clusterT = 0; this.brakeI = 0;
    for (const p of this.lightPos.head) { const g = makeGlow(0xfff0d0, 1.5, { dir: 1 }); g.position.set(p[0], p[1], p[2] + 0.05); g.visible = false; this.car.chassis.add(g); this.glows.head.push(g); }
    for (const p of this.lightPos.tail) { const g = makeGlow(0xff2a10, 0.9, { dir: -1 }); g.position.set(p[0], p[1], p[2] - 0.05); g.visible = false; this.car.chassis.add(g); this.glows.tail.push(g); }
  }
  // night: real spot lights. Player gets two (one shadow-casting); AI cars one each.
  setNight(on, isPlayer, quality) {
    this.night = on; const M = this.car.materials; for (const g of [...this.glows.head, ...this.glows.tail]) g.visible = on;
    M.head.emissiveIntensity = on ? 6 : 0.25; M.tail.emissiveIntensity = on ? 2.4 : 0.35;
    for (const sp of this.spots) { this.car.chassis.remove(sp); this.car.chassis.remove(sp.target); sp.dispose(); } this.spots = [];
    if (!on) return; const n = isPlayer ? 2 : (quality === 'low' ? 0 : 1);
    for (let k = 0; k < n; k++) { const sp = new THREE.SpotLight(0xffe9c4, isPlayer ? 260 : 150, isPlayer ? 95 : 60, isPlayer ? 0.52 : 0.46, 0.55, 1.45); const p = n === 1 ? [0, this.lightPos.head[0][1], this.D.zF] : this.lightPos.head[k];
      sp.position.set(p[0] * 0.9, p[1], p[2] - 0.1); sp.target.position.set(p[0] * 1.6, p[1] - 0.42, p[2] + 14); sp.castShadow = false; sp.name = 'headlight'; this.car.chassis.add(sp); this.car.chassis.add(sp.target); this.spots.push(sp); }
  }
  update(alpha, dt, isPlayer) {
    const v = this.v, c = this.car; const a = alpha, b = 1 - alpha;
    this.pos.set(v.pp[0] * b + v.p[0] * a, v.pp[1] * b + v.p[1] * a, v.pp[2] * b + v.p[2] * a);
    let d = v.pq[0] * v.q[0] + v.pq[1] * v.q[1] + v.pq[2] * v.q[2] + v.pq[3] * v.q[3]; const sg = d < 0 ? -1 : 1;
    this.quat.set(v.pq[0] * b + sg * v.q[0] * a, v.pq[1] * b + sg * v.q[1] * a, v.pq[2] * b + sg * v.q[2] * a, v.pq[3] * b + sg * v.q[3] * a).normalize();
    this.root.position.copy(this.pos); this.root.quaternion.copy(this.quat);
    this.left.set(1, 0, 0).applyQuaternion(this.quat); this.up.set(0, 1, 0).applyQuaternion(this.quat); this.fwd.set(0, 0, 1).applyQuaternion(this.quat);
    const s = v.spec;
    for (let i = 0; i < 4; i++) { const w = v.wheels[i], m = c.wheels[i]; const travel = clamp(w.comp - this.sag, -0.11, 0.09); m.hub.position.y = this.D.wheelR + travel; if (m.front) m.steer.rotation.y = v.steer; m.spin.rotation.x = w.spin % (Math.PI * 2); }
    c.steeringWheel.rotation.z = -v.steer / s.steerMax * 1.9 * clamp(Math.abs(v.steer) / (s.steerMax * 0.2) + 0.35, 0.35, 1) ;
    const braking = v.input.brake > 0.05 && !v.reverse; this.brakeI += ((braking ? 1 : 0) - this.brakeI) * Math.min(1, dt * 25);
    const M = c.materials; M.brake.emissiveIntensity = 0.25 + this.brakeI * (this.night ? 9 : 5); M.reverse.emissiveIntensity = v.reverse ? 3 : 0;
    if (this.night) for (const g of this.glows.tail) g.material.uniforms.uI.value = 0.55 + this.brakeI * 1.3;
    if (isPlayer) { this.clusterT -= dt; if (this.clusterT <= 0) { this.clusterT = 0.05; this.drawCluster(); } }
  }
  drawCluster() {
    const v = this.v, cv = this.car.cluster.canvas, x = cv.getContext('2d'); const W = cv.width, H = cv.height; const s = v.spec;
    x.fillStyle = '#05070a'; x.fillRect(0, 0, W, H);
    const cx = 130, cy = 108, r = 78; const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2; const f = clamp(v.rpm / s.maxRpm, 0, 1);
    x.lineWidth = 10; x.strokeStyle = '#1b222b'; x.beginPath(); x.arc(cx, cy, r, a0, a1); x.stroke();
    x.strokeStyle = '#7a1612'; x.beginPath(); x.arc(cx, cy, r, lerp(a0, a1, 0.88), a1); x.stroke();
    x.strokeStyle = f > 0.9 ? '#ff4a2e' : '#e9eef2'; x.beginPath(); x.arc(cx, cy, r, a0, lerp(a0, a1, f)); x.stroke();
    x.fillStyle = '#9fb0bd'; x.font = '600 15px Arial'; x.textAlign = 'center'; for (let k = 0; k <= Math.floor(s.maxRpm / 1000); k++) { const a = lerp(a0, a1, k * 1000 / s.maxRpm); x.fillText(String(k), cx + Math.cos(a) * (r - 20), cy + Math.sin(a) * (r - 20) + 5); }
    x.fillStyle = '#ffffff'; x.font = '700 54px Arial'; x.fillText(v.reverse ? 'R' : String(v.gear), cx, cy + 20);
    x.textAlign = 'right'; x.font = '700 78px Arial'; x.fillText(String(Math.round(v.speed * 3.6)), 400, 118); x.font = '600 20px Arial'; x.fillStyle = '#9fb0bd'; x.fillText('km/h', 400, 146);
    x.fillStyle = '#1b222b'; x.fillRect(430, 30, 22, 130); x.fillStyle = v.nitroActive ? '#7fe3ff' : '#2aa7e0'; const nh = 130 * clamp(v.nitro, 0, 1); x.fillRect(430, 160 - nh, 22, nh); x.fillStyle = '#9fb0bd'; x.font = '600 14px Arial'; x.textAlign = 'center'; x.fillText('N2O', 441, 180);
    this.car.cluster.tex.needsUpdate = true;
  }
  dispose() { this.scene.remove(this.root); this.root.traverse(o => { if (o.geometry && o.geometry !== glowGeo) o.geometry.dispose(); }); for (const sp of this.spots) { sp.dispose(); if (sp.shadow && sp.shadow.map) sp.shadow.map.dispose(); } this.spots = []; const own = new Set(); this.root.traverse(o => { if (o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) own.add(m); }); for (const m of Object.values(this.car.materials)) own.add(m); for (const m of own) { for (const k in m) { const v = m[k]; if (v && v.isCanvasTexture) v.dispose(); } unregister(m); m.dispose(); } this.car.cluster.tex.dispose(); }
}
