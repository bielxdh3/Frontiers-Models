// Game core: owns renderer, world, physics, cars and the frame loop. Menus, race rules and audio plug into it from app/.
import * as THREE from 'three';
import { Assets } from './core/assets.ts';
import { CarKit, CarModel, carShared } from './car/carModel.ts';
import type { CarShared } from './car/carModel.ts';
import type { CarGeo } from './car/carGeo.ts';
import { LIVERIES } from './car/livery.ts';
import { Reflections, markReflected } from './car/reflections.ts';
import { clamp, damp, lerp, ringDiff, smooth } from './core/math.ts';
import { Vehicle } from './physics/vehicle.ts';
import { DT, PhysicsWorld } from './physics/world.ts';
import { SPECS } from './physics/specs.ts';
import { RacingLine } from './race/line.ts';
import { loadArch } from './render/archMaterial.ts';
import { Effects } from './render/effects.ts';
import { Ground } from './render/ground.ts';
import { Materials } from './render/materials.ts';
import { NightLights, buildLampGrid } from './render/nightLights.ts';
import { Pipeline, QUALITY } from './render/pipeline.ts';
import { U, initShared, setLamps, setLowEnd } from './render/shared.ts';
import { Sky } from './render/sky.ts';
import type { TimeOfDay } from './render/sky.ts';
import { buildSkyVis } from './render/skyvis.ts';
import { StartLights } from './render/startLights.ts';
import { Water } from './render/water.ts';
import { WorldView } from './render/worldView.ts';
import { validateWorld } from './world/validate.ts';
import { World } from './world/world.ts';

export type QualityName = 'high' | 'low';
export interface FreeCam { pos: number[]; look: number[]; fov: number; up?: number[] }
export class Game {
  canvas: HTMLCanvasElement; renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); late = new THREE.Scene(); camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.2, 9000); assets: Assets; pipe: Pipeline; sky: Sky; world!: World; view!: WorldView; water!: Water; physics!: PhysicsWorld; line!: RacingLine; mats = new Materials(); ground = new Ground(); effects!: Effects; night!: NightLights; startLights!: StartLights; arch!: THREE.Material; foliage!: { map: THREE.Texture; normalMap: THREE.Texture };
  time = 0; acc = 0; last = 0; paused = false; /** cars are placed by hand (garage) */ still = false; /** simulation speed for automated tests; the step length never changes */ turbo = 1; onProgress: (p: number, label: string) => void = () => {}; report: any = null; freeCam: FreeCam | null = null; frameHook: ((dt: number) => void)[] = []; preRender: ((dt: number) => void)[] = []; postRender: ((dt: number) => void)[] = []; player = 0; models: CarModel[] = []; kits: Record<string, CarKit> = {}; shared!: CarShared; refl: Reflections; manual = false; view1 = false; quality: QualityName = 'high'; frames = 0; camLog = { chaseHits: 0, minGround: 9 };
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas; initShared(); this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', reversedDepthBuffer: true } as any); this.renderer.setPixelRatio(1); this.renderer.debug.checkShaderErrors = import.meta.env.DEV; this.renderer.shadowMap.enabled = false; this.renderer.info.autoReset = false;
    this.assets = new Assets(this.renderer); this.pipe = new Pipeline(this.renderer, this.scene, this.late, this.camera); this.sky = new Sky(this.renderer); this.refl = new Reflections(this.renderer); this.pipe.afterShadows = () => { const m = this.models[this.player]; if (m) this.refl.update(this.scene, m.chassis.position, this.models.map(q => q.chassis)); }; this.scene.add(this.sky.mesh, this.sky.sun, this.sky.sun.target); addEventListener('resize', () => this.resize()); this.resize();
  }
  get rev() { return !!this.renderer.capabilities.reversedDepthBuffer; }
  resize() { const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.pipe.resize(w, h); }

  async load(tod: TimeOfDay = 'golden', quality: QualityName = 'high') {
    const json = await this.assets.json('track.json'); this.assets.onProgress = (p, l) => this.onProgress(p * 0.5, 'Loading ' + l.replace(/^terrain\//, '').replace(/_\w+$/, '')); const tex = Promise.all([this.ground.load(this.assets), this.mats.load(this.assets), this.sky.load(this.assets, [tod]), this.loadCars(), this.assets.json('assets/tex/means.json').then(async m => { this.arch = await loadArch(this.assets, m); }), Promise.all([this.assets.tex('foliage_c', true, false), this.assets.tex('foliage_n', false, false)]).then(([map, normalMap]) => { this.foliage = { map, normalMap }; })]);
    const rest = () => new Promise(r => setTimeout(r)); this.world = new World(json); await tex; let t = performance.now(); for (const s of this.world.build()) if (performance.now() - t > 30) { this.onProgress(0.5 + s.p * 0.2, s.label); await rest(); t = performance.now(); }
    this.line = new RacingLine(this.world.track); this.ground.asphaltUniforms.uStart.value.set(this.world.track.startS, 0, 0, this.world.track.length); this.view = new WorldView(this.world, this.ground, this.mats, this.pipe.csm, this.line, this.foliage, this.renderer, await this.assets.tex('decals_n'), await this.assets.tex('signs_n'), this.arch); for (const s of this.view.build()) { this.onProgress(0.7 + s.p * 0.12, 'Building ' + s.label.toLowerCase()); await rest(); } this.scene.add(this.view.group);
    buildSkyVis(this.world); buildLampGrid(this.world.side.lamps, this.world.track); this.night = new NightLights(this.scene, this.late); this.startLights = new StartLights(this.scene, this.world.side.lightPods!); markReflected(this.scene); this.effects = new Effects(this.scene, this.late); this.effects.setReversed(this.rev);
    this.water = new Water(this.world.terrain, this.world.rocks.filter(r => r.sea && !r.small).map(r => ({ x: r.x, z: r.z, r: r.s })), this.renderer); this.late.add(this.water.mesh); this.pipe.preTransparent = () => { const s = this.pipe.source; this.water.bind(s, this.camera, this.sky.env, this.scene.environmentIntensity, this.rev); this.effects.bind(s.depthTexture!, s.width, s.height, this.camera, this.rev, this.water.foam); };
    this.physics = new PhysicsWorld(this.world.track, this.world.terrain, this.world.tris, this.world.bars); this.physics.onEvent = e => { const c = this.physics.cars[e.car]; this.effects.impact(e, c?.vx, c?.vz); }; this.setTime(tod); this.setQuality(quality); this.report = validateWorld(this.world); if (!this.report.ok) console.error('validateWorld failed', this.report.errors);
  }
  /** Car meshes are generated in workers while the textures stream in. */
  private async loadCars() {
    const a = this.assets, build = (k: string) => new Promise<CarGeo>((ok, no) => { const w = new Worker(new URL('./car/build.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = e => { ok(e.data); w.terminate(); }; w.onerror = e => no(new Error('car worker: ' + e.message)); w.postMessage(k); });
    const [c, h, tyre, decals, leather, suede, means] = await Promise.all([build('coupe'), build('hatch'), a.tex('tyre_n'), a.tex('decals_n'), a.pbr('leather'), a.pbr('suede'), a.json('assets/tex/means.json')]); this.kits = { coupe: new CarKit(c), hatch: new CarKit(h) }; this.shared = carShared(tyre, decals, { leather, suede, means });
  }
  /** Compiles all shader variants in parallel and waits for them. Asks only programs that are still alive, which three's compileAsync does not guarantee. */
  async compile() { const r = this.renderer; r.compile(this.scene, this.camera); r.compile(this.late, this.camera); const t = performance.now(); while (performance.now() - t < 30000 && !(r.info.programs as any[]).every(p => p.isReady())) await new Promise(e => setTimeout(e, 12)); }
  /** Compiles every program up front and draws the lap once out of sight, so that nothing hitches later. */
  async warmUp(onProgress: (p: number) => void) {
    onProgress(0.05); await this.compile(); onProgress(0.4); const T = this.world.track, n = 14, was = this.manual, cam = this.freeCam, cars = this.models.map(m => m.chassis.visible); void cars; this.manual = true; for (let i = 0; i < n; i++) { const p = T.point(i / n * T.length, 0), q = T.point(i / n * T.length + 20, 0); this.freeCam = { pos: [p.x, p.y + 2, p.z], look: [q.x, q.y + 1.2, q.z], fov: 62 }; this.pipe.cut(); this.frame(1 / 60); this.frame(1 / 60); onProgress(0.4 + 0.6 * (i + 1) / n); await new Promise(e => setTimeout(e)); } this.manual = was; this.freeCam = cam; this.pipe.cut(); this.last = performance.now();
  }
  setTime(t: TimeOfDay) { this.sky.apply(t, this.scene); this.late.environment = this.scene.environment; this.late.environmentIntensity = this.scene.environmentIntensity; this.pipe.exposure = this.sky.look.exposure; this.pipe.csm.setLight(this.sky.dir); setLamps(t === 'night'); this.night.set(t === 'night'); this.pipe.sunVis = t === 'golden' ? 1 : 0; const s = this.sky.stats.skyIrradiance; this.effects.amb.set(s[0], s[1], s[2]).multiplyScalar(this.sky.look.env / Math.PI * 1.15); this.pipe.cut(); }
  setQuality(q: QualityName) { this.quality = q; const Q = QUALITY[q]; this.pipe.setQuality(Q); this.water.setSSR(Q.ssr); this.refl.enabled = Q.reflections; this.refl.primed = false; this.refl.face = 0; const V = this.view, F = V.flora, hi = q === 'high'; setLowEnd(!hi); this.night.setLimit(hi ? 4 : 2); F.density = Q.foliage; F.setCut(Q.msaa > 0); F.lodNear = hi ? 42 : 20; F.lodFar = hi ? 135 : 62; F.shadowNear = hi ? 95 : 55; F.shadowFine = hi ? 30 : 12; F.shadowFar = hi ? 330 : 120; F.shrubFar = hi ? 95 : 70; V.detailRange = hi ? 150 : 42; V.terrainNear = hi ? 55 : 22; V.terrainMid = hi ? 230 : 95; V.rocks.lodAt = hi ? 42 : 14; V.rocks.range = hi ? 105 : 60; CarModel.lodScale = hi ? 1 : 0.32; this.effects.density = q === 'high' ? 1 : 0.55; this.pipe.csm.staticDirty = true; }

  addCar(kind: 'coupe' | 'hatch', livery: number, s: number, t: number, speed = 0) { const i = this.physics.cars.length, m = new CarModel(this.kits[kind], this.shared, SPECS[kind], LIVERIES[livery], this.pipe.csm); m.addTo(this.scene, this.late); this.models.push(m); this.physics.add(new Vehicle(SPECS[kind], i)); this.physics.spawn(i, s, t, speed); this.effects.attach(this.models); return i; }
  clearCars() { this.effects.attach([]); this.effects.reset(); for (const m of this.models) m.remove(); this.models = []; const P = this.physics; P.cars.length = 0; P.state.length = 0; P.events.length = 0; P.time = 0; Object.assign(P.stats, { safetyResets: 0, autoResets: 0, maxWheelGap: 0, minClearance: 9, steps: 0, tunnels: 0, maxWallPen: 0, minCore: 9 }); U.uCarN.value = 0; this.player = 0; this.camReady = false; }

  start() { this.last = performance.now(); const loop = (now: number) => { requestAnimationFrame(loop); if (this.manual) return; const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.frame(dt); }; requestAnimationFrame(loop); }
  frame(dt: number) {
    const live = !this.paused; if (live && !this.still) { this.acc = Math.min(this.acc + dt * this.turbo, 0.12 * this.turbo); while (this.acc >= DT) { for (const f of this.frameHook) f(DT); this.physics.step(); this.acc -= DT; } } if (live) this.time += dt; U.uTime.value = this.time; for (const f of this.preRender) f(dt);
    this.updateCamera(dt); const a = clamp(this.acc / DT, 0, 1), night = this.sky.tod === 'night', C = this.physics.cars; U.uCarN.value = Math.min(6, this.models.length); this.models.forEach((m, i) => { m.firstPerson = this.view1 && i === this.player && !this.freeCam; m.update(C[i], a, dt, night, this.camera.position, i); }); this.lateCamera(); this.night.update(C, this.models, this.player, this.camera.position, this.view1 && !this.freeCam, this.time); this.effects.update(live ? dt * Math.min(this.turbo, 3) : 0, C, this.models, this.physics.state, this.camera.position, night); this.view.update(this.camera); this.view.flora.update(this.camera, this.rev);
    const pm = this.models[this.player]; if (pm) { const v = C[this.player]; pm.gauges(v.speed * 3.6, v.rpm, v.reverse ? 0 : v.gear, v.nitro, v.spec.redline, this.time); } this.pipe.dt = Math.max(dt, 1 / 240); this.pipe.blurAmount = live ? 1 : 0; this.pipe.render(this.sky.dir, this.sky.sun.color, this.sky.sun.intensity); this.frames++; for (const f of this.postRender) f(dt);
  }
  // --- cockpit camera: rides on the interpolated chassis, the head leans against the acceleration -----------
  private head = new THREE.Vector3(); private headV = new THREE.Vector3();
  private lateCamera() {
    const c = this.physics?.cars[this.player], m = this.models[this.player]; if (!c || !m || !this.view1 || this.freeCam) return; const dt = this.pipe.dt, e = this.kits[c.spec.id].geo.cabin.eye, sh = m.shell.position, t = new THREE.Vector3(clamp(-c.ay * 0.0032, -0.055, 0.055), clamp(Math.abs(c.ax) * -0.0008, -0.01, 0.0), clamp(c.ax * 0.0042, -0.05, 0.045)); this.headV.addScaledVector(t.sub(this.head), 90 * dt).multiplyScalar(Math.exp(-13 * dt)); this.head.addScaledVector(this.headV, dt); this.head.set(clamp(this.head.x, -0.06, 0.06), clamp(this.head.y, -0.02, 0.02), clamp(this.head.z, -0.06, 0.06)); const v = Math.abs(c.speed), rough = c.wheels.some(w => w.surf > 0 && w.grounded) ? 1 : 0.22, vib = smooth(10, 55, v) * 0.0011 * rough * (this.paused ? 0 : 1), T = this.time;
    const p = new THREE.Vector3(e[0] + sh.x + this.head.x, e[1] + sh.y + this.head.y + Math.sin(T * 71) * vib + Math.sin(T * 113) * vib * 0.6, e[2] + sh.z + this.head.z); const cam = this.camera; m.chassis.updateMatrixWorld(); cam.position.copy(p).applyMatrix4(m.chassis.matrixWorld); const look = clamp(c.steer * 0.55, -0.22, 0.22); cam.quaternion.copy(m.chassis.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.100 + this.head.z * 0.35, -look, -this.head.x * 0.6, 'YXZ'))); const f = 60 + smooth(20, 58, v) * 5 + c.nitroK * 3; if (Math.abs(cam.fov - f) > 0.02) { cam.fov = f; cam.updateProjectionMatrix(); }
  }
  // --- chase camera: spring-damped heading, pulled in front of walls and kept above the ground ---------------
  private cp = new THREE.Vector3(); private look = new THREE.Vector3(); private yaw = 0; private camReady = false; private reach = 1; chaseFov = 60; /** camera ray from the car, used by the tests */ chase = { back: 0, wanted: 0 };
  resetCamera() { this.camReady = false; this.pipe.cut(); }
  updateCamera(dt: number) {
    const cam = this.camera, near = this.view1 && !this.freeCam ? 0.05 : 0.2; if (cam.near !== near) { cam.near = near; cam.updateProjectionMatrix(); } if (this.freeCam) { const f = this.freeCam; cam.position.set(f.pos[0], f.pos[1], f.pos[2]); if (f.up) cam.up.set(f.up[0], f.up[1], f.up[2]); else cam.up.set(0, 1, 0); cam.lookAt(f.look[0], f.look[1], f.look[2]); if (cam.fov !== f.fov) { cam.fov = f.fov; cam.updateProjectionMatrix(); } return; }
    const c = this.physics?.cars[this.player]; if (!c || this.view1) { this.camReady = false; return; } const a = clamp(this.acc / DT, 0, 1), p = c.prev, x = lerp(p.px, c.px, a), y = lerp(p.py, c.py, a), z = lerp(p.pz, c.pz, a), v = Math.hypot(c.vx, c.vz); const hd = c.heading, vd = v > 4 ? Math.atan2(c.vx, -c.vz) : hd, want = hd + clamp(ringDiff(vd, hd, Math.PI * 2), -0.5, 0.5) * 0.55 * smooth(4, 14, v); const f = lerp(60, 67, smooth(10, 55, v)) + c.nitroK * 4; if (!this.camReady) { this.yaw = want; this.camReady = true; this.reach = 1; this.chaseFov = f; }
    this.yaw += ringDiff(want, this.yaw, Math.PI * 2) * (1 - Math.exp(-7.5 * dt)); const full = 5.9 + v * 0.012, h = 1.85, dx = Math.sin(this.yaw), dz = -Math.cos(this.yaw), grade = Math.atan2(c.vy, Math.max(v, 6)); const hit = this.world.bars.ray(x, y + 0.75, z, -dx, -dz, full + 0.55); const free = Math.max(1.5, hit - 0.55) / full, r = Math.min(1, free); this.reach = r < this.reach ? r : damp(this.reach, r, 3.2, dt); if (r < 1) this.camLog.chaseHits++; const back = full * this.reach; this.chase.back = back; this.chase.wanted = full;
    const px = x - dx * back, pz = z - dz * back; let py = y + h - Math.sin(grade) * back * 0.75 + (1 - this.reach) * 0.7; const gy = this.physics.ground(px, pz, py + 3, { x: 0, y: 1, z: 0, surf: 0 }), g2 = this.physics.ground(x - dx * back * 0.6, z - dz * back * 0.6, py + 3, { x: 0, y: 1, z: 0, surf: 0 }); py = Math.max(py, gy + 0.75, g2 + 0.55); this.camLog.minGround = Math.min(this.camLog.minGround, py - gy); this.cp.set(px, py, pz); cam.position.copy(this.cp); this.look.set(x + dx * 8, y + 0.62 + Math.sin(grade) * 8 * 0.8, z + dz * 8); cam.up.set(0, 1, 0); cam.lookAt(this.look); this.chaseFov = damp(this.chaseFov, f, 5, dt); if (Math.abs(cam.fov - this.chaseFov) > 0.01) { cam.fov = this.chaseFov; cam.updateProjectionMatrix(); }
  }
}
