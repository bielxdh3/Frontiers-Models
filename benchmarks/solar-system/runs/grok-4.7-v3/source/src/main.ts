import * as THREE from "three/webgpu";
import { bodyCopy, formatRate, lang, t } from "./i18n";
import { AU, CATALOG, G, catalogById, type Material } from "./catalog";
import {
  Clock,
  circularSpeed,
  cloneBodies,
  createSolarSystem,
  dominantBody,
  KIND_COLOR,
  escapeSpeed,
  nbodyStep,
  resolveContacts,
  visualFactors,
  type AppMode,
  type Body,
  type ScaleMode,
} from "./sim";
import { MAX_PARTICLES, PARTICLE_STRIDE, SphSolver } from "./sph";
import { SpaceView } from "./render";

const canvas = document.getElementById("view") as HTMLCanvasElement;
const uiRoot = document.getElementById("ui")!;
const loadEl = document.getElementById("load")!;
const loadFill = document.getElementById("load-fill")!;
const loadLabel = document.getElementById("load-label")!;
const gpuMissing = document.getElementById("gpu-missing")!;

type ToolId =
  | "hand" | "launch" | "pull" | "spin"
  | "bodies" | "swarm" | "ring" | "sculpt"
  | "laser" | "slice" | "bomb" | "blackhole"
  | "mass" | "heat" | "material" | "clone"
  | "gravity" | "supernova" | "antimatter" | "xray";

const TOOLS: { id: ToolId; group: number }[] = [
  { id: "hand", group: 0 }, { id: "launch", group: 0 }, { id: "pull", group: 0 }, { id: "spin", group: 0 },
  { id: "bodies", group: 1 }, { id: "swarm", group: 1 }, { id: "ring", group: 1 }, { id: "sculpt", group: 1 },
  { id: "laser", group: 2 }, { id: "slice", group: 2 }, { id: "bomb", group: 2 }, { id: "blackhole", group: 2 },
  { id: "mass", group: 3 }, { id: "heat", group: 3 }, { id: "material", group: 3 }, { id: "clone", group: 3 },
  { id: "gravity", group: 4 }, { id: "supernova", group: 4 }, { id: "antimatter", group: 4 }, { id: "xray", group: 4 },
];

const TOOL_HINT: Record<ToolId, string> = {
  hand: t.hintHand, launch: t.hintLaunch, pull: t.hintPull, spin: t.hintSpin,
  bodies: t.hintBodies, swarm: t.hintSwarm, ring: t.hintRing, sculpt: t.hintSculpt,
  laser: t.hintLaser, slice: t.hintSlice, bomb: t.hintBomb, blackhole: t.hintBlackhole,
  mass: t.hintMass, heat: t.hintHeat, material: t.hintMaterial, clone: t.hintClone,
  gravity: t.hintGravity, supernova: t.hintSupernova, antimatter: t.hintAntimatter, xray: t.hintXray,
};

function setLoad(p: number, label: string): void {
  loadFill.style.width = `${Math.round(p * 100)}%`;
  loadLabel.textContent = label;
}

async function boot(): Promise<void> {
  document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
  if (!navigator.gpu) {
    showGpuMissing();
    return;
  }
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
  if (!adapter) {
    showGpuMissing();
    return;
  }

  setLoad(0.08, t.loadingSky);
  const view = new SpaceView(canvas);
  try {
    await view.init();
  } catch {
    showGpuMissing();
    return;
  }
  const device = (view.renderer.backend as unknown as { device: GPUDevice }).device;
  const sph = new SphSolver(device);

  setLoad(0.22, t.loadingMaps);
  await view.maps.loadAll(["earth_day.jpg", "mars.jpg", "moon.jpg", "jupiter.jpg", "mercury.jpg", "venus.jpg", "saturn.jpg", "io.jpg", "europa.jpg", "ganymede.jpg", "callisto.jpg", "titan.jpg", "enceladus.jpg", "uranus.jpg", "neptune.jpg", "triton.jpg", "pluto.jpg", "charon.jpg", "vesta.jpg"]);
  await wait(40);

  const app = new Orbitarium(view, sph);
  setLoad(0.45, t.loadingWorlds);
  await app.settleTemplates();
  setLoad(0.82, t.loadingLight);
  await wait(60);
  setLoad(1, t.loadingLight);
  loadEl.hidden = true;
  app.start();
  (window as unknown as { __orbit: Orbitarium }).__orbit = app;
}

function showGpuMissing(): void {
  loadEl.hidden = true;
  gpuMissing.hidden = false;
  (document.getElementById("gpu-missing-text") as HTMLElement).textContent = t.gpuBody;
  const title = gpuMissing.querySelector("h1");
  if (title) title.textContent = t.gpuTitle;
}

function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

class Orbitarium {
  view: SpaceView;
  sph: SphSolver;
  bodies: Body[] = createSolarSystem();
  observationSave: Body[] = cloneBodies(this.bodies);
  sandboxSave: Body[] = [];
  mode: AppMode = "observation";
  scale: ScaleMode = "exploration";
  clock = new Clock();
  gravityScale = 1;
  selected: string | null = "earth";
  follow: string | null = null;
  tool: ToolId = "hand";
  opening = true;
  openingT = 0;
  userCamera = false;
  flying = false;
  flyT = 0;
  flyFrom = new THREE.Vector3();
  flyTo = new THREE.Vector3();
  camPos = new THREE.Vector3();
  camTarget = new THREE.Vector3();
  camLook = new THREE.Vector3();
  yaw = 0.4;
  pitch = 0.18;
  dist = 18000;
  keys = new Set<string>();
  pointer = { x: 0, y: 0, down: false, button: 0, dragged: false, lx: 0, ly: 0 };
  grab: { id: string; ox: number; oy: number; oz: number; depth: number; samples: { t: number; x: number; y: number; z: number }[] } | null = null;
  grabTarget: string | null = null;
  followBeforeGrab: string | null = null;
  pausedByGrab = false;
  gravityDial = 1;
  particleView = false;
  replay: { frames: Float32Array[]; i: number } | null = null;
  replayBuf: Float32Array[] = [];
  tutorialStep = -1;
  showTutorial = false;
  scenarioOpen = false;
  fps = 60;
  frames = 0;
  fpsT = 0;
  last = performance.now();
  achieved = 0;
  sculpting = false;
  bombCharge = 0;
  sliceA: THREE.Vector3 | null = null;
  sliceTarget: string | null = null;
  launchSpeed = 12;
  launchImpact = 0;
  launchProj = "mars";
  bodyPick = "earth";
  bodyOrbit = false;
  ringMat: Material = "ice";
  materialPick: Material = "rock";
  massMul = 1;
  sizeMul = 1;
  bhMass = 1.9885e30;
  amSize = 80;
  bombCore = false;
  slicePush = 0.72;
  heatSign = 1;
  nextId = 1;
  idleLight = false;
  xrayOn = false;
  supernova: { x: number; y: number; z: number; r: number; age: number } | null = null;
  contactSlow = false;
  cloneFrom: string | null = null;
  laserStart: THREE.Vector3 | null = null;
  ringAnchor: string | null = null;
  sculptHeld = false;

  constructor(view: SpaceView, sph: SphSolver) {
    this.view = view;
    this.sph = sph;
    this.buildUI();
    this.bindInput();
    this.placeOpeningCamera();
  }

  async deviceWait(): Promise<void> {
    await this.sph.download();
  }

  async settleTemplates(): Promise<void> {
    const earth = catalogById("earth")!;
    const mars = catalogById("mars")!;
    const moon = catalogById("moon")!;
    await this.sph.prepareTemplate({ radius: earth.radius, mass: earth.mass, kind: earth.kind, material: "rock" });
    setLoad(0.58, t.loadingWorlds);
    await this.sph.prepareTemplate({ radius: mars.radius, mass: mars.mass, kind: mars.kind, material: "rock" });
    setLoad(0.70, t.loadingWorlds);
    await this.sph.prepareTemplate({ radius: moon.radius, mass: moon.mass, kind: moon.kind, material: "rock" });
    const jupiter = catalogById("jupiter")!;
    await this.sph.prepareTemplate({ radius: jupiter.radius, mass: jupiter.mass, kind: jupiter.kind, material: "gas" });
    this.sph.clear();
  }

  start(): void {
    this.resize();
    window.addEventListener("resize", () => this.resize());
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.tick(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  resize(): void {
    const w = window.innerWidth, h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;
    this.view.resize(w, h);
  }

  placeOpeningCamera(): void {
    this.follow = "earth";
    this.applyOpeningPose(0);
  }

  openingBasis(): { earth: Body; sun: Body; toSun: THREE.Vector3; side: THREE.Vector3; up: THREE.Vector3 } | null {
    const earth = this.bodies.find((b) => b.id === "earth" && b.alive);
    const sun = this.bodies.find((b) => b.id === "sun" && b.alive);
    if (!earth || !sun) return null;
    const toSun = new THREE.Vector3(sun.x - earth.x, sun.y - earth.y, sun.z - earth.z).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3().crossVectors(toSun, up);
    if (side.lengthSq() < 1e-8) side.set(1, 0, 0);
    side.normalize();
    up.crossVectors(side, toSun).normalize();
    return { earth, sun, toSun, side, up };
  }

  applyOpeningPose(time: number): void {
    const basis = this.openingBasis();
    if (!basis) return;
    const { earth, toSun, side, up } = basis;
    const R = earth.radius;
    const hold = 3.4;
    if (time <= hold) {
      const u = time / hold;
      const drift = u * u * (3 - 2 * u);
      this.camPos.set(earth.x, earth.y, earth.z)
        .addScaledVector(toSun, R * (-0.42 + drift * 0.04))
        .addScaledVector(side, R * (1.92 - drift * 0.04))
        .addScaledVector(up, R * (0.08 + drift * 0.02));
      this.camLook.set(earth.x, earth.y, earth.z)
        .addScaledVector(toSun, R * (0.98 + drift * 0.02))
        .addScaledVector(side, R * (0.18 - drift * 0.02))
        .addScaledVector(up, R * 0.01);
      this.camTarget.set(earth.x, earth.y, earth.z);
      this.follow = "earth";
      this.dist = this.camPos.distanceTo(this.camTarget);
      return;
    }
    const k = Math.min(1, (time - hold) / 6.6);
    const s = k * k * (3 - 2 * k);
    const startPos = new THREE.Vector3(earth.x, earth.y, earth.z)
      .addScaledVector(toSun, R * -1.38)
      .addScaledVector(side, R * 1.54)
      .addScaledVector(up, R * 0.23);
    const endTarget = new THREE.Vector3(0, 0, 0);
    const endPos = new THREE.Vector3(
      Math.sin(0.7) * Math.cos(0.55),
      Math.sin(0.55),
      Math.cos(0.7) * Math.cos(0.55),
    ).multiplyScalar(3.6e9);
    this.camTarget.set(earth.x * (1 - s), earth.y * (1 - s), earth.z * (1 - s));
    this.camLook.copy(this.camTarget);
    this.camPos.lerpVectors(startPos, endPos, s);
    this.follow = s < 0.18 ? "earth" : null;
    this.dist = this.camPos.distanceTo(this.camTarget);
    this.yaw = 0.7;
    this.pitch = THREE.MathUtils.lerp(0.12, 0.72, s);
    if (s >= 1) this.endOpening();
  }

  tick(dtReal: number): void {
    this.frames++;
    this.fpsT += dtReal;
    if (this.fpsT > 0.5) {
      this.fps = this.frames / this.fpsT;
      this.frames = 0;
      this.fpsT = 0;
    }

    if (this.opening) {
      this.openingT += dtReal;
      this.applyOpeningPose(this.openingT);
      if (this.openingT > 10) this.endOpening();
    }

    const close = !!this.follow;
    this.clock.suggest(close);
    let simBudget = this.clock.paused || this.replay ? 0 : this.clock.requested * dtReal;
    if (this.supernova) simBudget = Math.min(simBudget, 70 * dtReal);
    if (this.contactSlow && this.sph.count === 0) simBudget = Math.min(simBudget, 420 * dtReal);
    if (this.tool === "bomb" && this.pointer.down) this.bombCharge = Math.min(1, this.bombCharge + dtReal * 0.85);
    if (this.sph.count > 0) simBudget = Math.min(simBudget, (this.contactSlow || this.supernova ? 18 : 280) * dtReal);

    const t0 = performance.now();
    let stepped = 0;
    let maxStep = this.sph.count > 0 ? 4 : 48;
    while (stepped < simBudget && performance.now() - t0 < 8) {
      const stepDt = this.stableStep(simBudget - stepped);
      const dt = Math.min(stepDt, simBudget - stepped);
      this.simulate(dt);
      stepped += dt;
      if (--maxStep <= 0) break;
    }
    this.clock.simTime += stepped;
    this.clock.achieved = dtReal > 0 ? stepped / dtReal : 0;
    this.achieved = this.clock.achieved;
    this.recordReplay();
    this.playReplay(dtReal);

    this.updateFlight(dtReal);
    this.frameEncounter();
    this.frameSupernova();
    this.updateCamera(dtReal);
    this.syncView();
    this.view.render();
    this.refreshUI();
  }

  simulate(dt: number): void {
    if (this.mode === "observation") {
      nbodyStep(this.bodies, dt, 1);
      resolveContacts(this.bodies);
    } else {
      nbodyStep(this.bodies, dt, this.gravityScale);
      this.maybeConvert();
      if (this.sph.count > 0) {
        const grav = this.bodies.filter((b) => b.alive && !b.particles).map((b) => ({
          px: b.x, py: b.y, pz: b.z, mass: b.mass, vx: b.vx, vy: b.vy, vz: b.vz, radius: b.radius,
          kind: b.kind === "star" ? 1 : b.kind === "blackhole" ? 5 : 2,
          id: this.bodyIndex(b),
        }));
        for (const b of this.bodies) {
          if (!b.alive || !b.particles) continue;
          const com = this.sph.com(this.bodyIndex(b));
          if (com.n < 8) continue;
          grav.push({
            px: com.x, py: com.y, pz: com.z, mass: com.mass, vx: com.vx, vy: com.vy, vz: com.vz,
            radius: b.radius, kind: 3, id: this.bodyIndex(b),
          });
        }
        this.sph.writeBodies(grav);
        this.sph.step({
          dt,
          gravityScale: this.gravityScale,
          damping: 1,
          bodyCount: grav.length,
          origin: [this.sph.origin.x, this.sph.origin.y, this.sph.origin.z],
          tool: this.activeToolForce(),
        });
        // Keep particle bodies in sync with COM after a download later.
      }
      resolveContacts(this.bodies);
      this.applySupernova(dt);
    }
    this.detectApproach();
  }

  stableStep(remain: number): number {
    let dt = this.sph.count > 0 ? (this.contactSlow ? 0.12 : 0.22) : Math.min(24, Math.max(2, remain / 10));
    const live = this.bodies.filter((b) => b.alive);
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i], b = live[j];
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
        const r = Math.hypot(dx, dy, dz) || 1;
        const rel = Math.hypot(b.vx - a.vx, b.vy - a.vy, b.vz - a.vz);
        const acc = (G * this.gravityScale * (a.mass + b.mass)) / (r * r);
        if (rel > 0.2) dt = Math.min(dt, (0.035 * r) / rel);
        if (acc > 1e-4) dt = Math.min(dt, 0.18 / acc * Math.max(rel, 4));
      }
    }
    if (this.sph.count > 0) {
      let maxSp = 8;
      const p = this.sph.particles;
      for (let i = 0; i < this.sph.count; i += 7) {
        const o = i * PARTICLE_STRIDE;
        if (p[o + 3] <= 0) continue;
        maxSp = Math.max(maxSp, Math.hypot(p[o + 4], p[o + 5], p[o + 6]));
      }
      dt = Math.min(dt, Math.max(0.08, 90 / maxSp));
    }
    return Math.max(0.05, Math.min(dt, remain || dt));
  }

  maybeConvert(): void {
    const live = this.bodies.filter((b) => b.alive && !b.particles && b.kind !== "star" && b.kind !== "blackhole");
    for (const a of live) {
      for (const b of this.bodies) {
        if (!b.alive || b === a) continue;
        const r = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
        if (b.kind === "blackhole" || b.kind === "star") {
          const tide = b.kind === "blackhole" ? Math.max(520000, b.radius * 40) : b.radius * 3.2;
          if (r < tide) this.toParticles(a);
          continue;
        }
        if (a.id > b.id && !b.particles) continue;
        const tide = (a.radius + b.radius) * (b.mass > a.mass * 20 || a.mass > b.mass * 20 ? 3.8 : 3.3);
        if (r < tide) {
          this.toParticles(a);
          if (!b.particles) this.toParticles(b);
        }
      }
    }
  }

  toParticles(body: Body): void {
    if (body.particles || body.kind === "star" || body.kind === "blackhole") return;
    if (this.sph.count > MAX_PARTICLES - 800) return;
    const id = this.bodyIndex(body);
    this.sph.addSphere({
      bodyId: id,
      cx: body.x, cy: body.y, cz: body.z,
      vx: body.vx, vy: body.vy, vz: body.vz,
      radius: body.radius, mass: body.mass, kind: body.kind, material: body.material,
      spin: body.spin, temp: 280 + body.heat * 2000,
    });
    this.sph.upload();
    body.particles = true;
    body.restRms = this.sph.radiusRms(id) || body.radius * 0.62;
    body.deformed = false;
    body.opened = body.opened ?? false;
  }

  bodyIndex(body: Body): number {
    return this.bodies.indexOf(body) + 1;
  }

  detectApproach(): void {
    this.contactSlow = false;
    const live = this.bodies.filter((b) => b.alive && b.radius > 1600 && b.kind !== "star");
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i], b = live[j];
        if (a.parent === b.id || b.parent === a.id) continue;
        if (a.parent && b.parent && a.parent === b.parent && a.parent !== "sun") continue;
        const r = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
        const reach = (a.kind === "blackhole" || b.kind === "blackhole")
          ? Math.max(720000, (a.radius + b.radius) * 8)
          : (a.radius + b.radius) * 1.7;
        if (r < reach) this.contactSlow = true;
      }
    }
  }

  activeToolForce(): { kind: number; x: number; y: number; z: number; r: number; s: number } | undefined {
    if (!this.pointer.down || this.mode !== "sandbox") return undefined;
    const hit = this.cursorWorld();
    if (!hit) return undefined;
    if (this.tool === "pull") return { kind: 1, x: hit.x, y: hit.y, z: hit.z, r: 18000, s: (this.keys.has("Shift") ? -1 : 1) * 40 };
    if (this.tool === "heat") return { kind: 2, x: hit.x, y: hit.y, z: hit.z, r: 8000, s: this.keys.has("Shift") ? -1 : 1 };
    if (this.tool === "laser") {
      const onBody = this.cursorWorld(true) ?? hit;
      return { kind: 3, x: onBody.x, y: onBody.y, z: onBody.z, r: 1600, s: 1.6 };
    }
    if (this.tool === "spin") return { kind: 5, x: hit.x, y: hit.y, z: hit.z, r: 12000, s: 1 };
    return undefined;
  }

  applySupernova(dt: number): void {
    if (!this.supernova) return;
    this.supernova.age += dt;
    this.supernova.r += 2400000 * dt;
    for (const b of this.bodies) {
      if (!b.alive || b.kind === "star") continue;
      const r = Math.hypot(b.x - this.supernova.x, b.y - this.supernova.y, b.z - this.supernova.z);
      if (Math.abs(r - this.supernova.r) < 70000 && b.scar < 0.5) {
        this.toParticles(b);
        b.opened = true;
        b.heat = Math.min(1, b.heat + 0.55);
        b.scar = 0.7;
        b.deformed = true;
        if (b.particles) {
          const dx = b.x - this.supernova.x, dy = b.y - this.supernova.y, dz = b.z - this.supernova.z;
          const len = Math.hypot(dx, dy, dz) || 1;
          const push = 26;
          this.sph.setBodyVelocity(this.bodyIndex(b), b.vx + (dx / len) * push, b.vy + (dy / len) * push, b.vz + (dz / len) * push);
          this.sph.heatBody(this.bodyIndex(b), 1400);
        }
      }
    }
    if (this.supernova.r > 8e8) this.supernova = null;
  }

  arrivalPoint(b: Body): THREE.Vector3 {
    const sun = this.bodies.find((x) => x.kind === "star" && x.alive);
    const toSun = sun && sun.id !== b.id
      ? new THREE.Vector3(sun.x - b.x, sun.y - b.y, sun.z - b.z).normalize()
      : new THREE.Vector3(0.55, 0.22, 0.8).normalize();
    const side = new THREE.Vector3().crossVectors(toSun, new THREE.Vector3(0, 1, 0));
    if (side.lengthSq() < 1e-8) side.set(1, 0, 0);
    side.normalize();
    const dist = b.radius * (b.kind === "star" ? 4.8 : b.rings ? 5.2 : b.id === "io" ? 3.15 : b.id === "enceladus" ? 5.4 : b.id === "mars" ? 2.8 : 3.4);
    const point = new THREE.Vector3(b.x, b.y, b.z);
    if (b.id === "enceladus") {
      point.addScaledVector(toSun, -dist * 0.42).addScaledVector(side, dist * 0.62).add(new THREE.Vector3(0, -dist * 0.55, 0));
    } else if (b.id === "io") {
      point.addScaledVector(toSun, dist * 0.35).addScaledVector(side, dist * 0.78).add(new THREE.Vector3(0, dist * 0.12, 0));
    } else {
      point.addScaledVector(toSun, dist * 0.78).addScaledVector(side, dist * 0.48).add(new THREE.Vector3(0, dist * 0.16, 0));
    }
    const offset = point.clone().sub(new THREE.Vector3(b.x, b.y, b.z));
    if (offset.lengthSq() > 1e-6) point.copy(new THREE.Vector3(b.x, b.y, b.z)).addScaledVector(offset.normalize(), dist);
    return point;
  }

  updateFlight(dt: number): void {
    if (!this.flying) return;
    const target = this.follow ? this.bodies.find((b) => b.id === this.follow && b.alive) : undefined;
    if (target) this.flyTo.copy(this.arrivalPoint(target));
    this.flyT += dt * 0.55;
    const t = Math.min(1, this.flyT);
    const s = t * t * (3 - 2 * t);
    this.camPos.lerpVectors(this.flyFrom, this.flyTo, s);
    if (t >= 1) {
      this.flying = false;
      this.userCamera = false;
      const offset = this.camPos.clone().sub(this.camTarget);
      this.dist = Math.max(10, offset.length());
      this.pitch = Math.asin(THREE.MathUtils.clamp(offset.y / this.dist, -1, 1));
      this.yaw = Math.atan2(offset.x, offset.z);
    }
  }

  frameEncounter(): void {
    if (this.userCamera || this.flying || this.opening || this.mode !== "sandbox") return;
    const hole = this.bodies.find((b) => b.kind === "blackhole" && b.alive);
    const earth = this.bodies.find((b) => b.id === "earth" && b.alive);
    if (!hole || !earth) return;
    const r = Math.hypot(earth.x - hole.x, earth.y - hole.y, earth.z - hole.z);
    if (r < 700000) {
      this.follow = "earth";
      this.selected = "earth";
      this.camTarget.set(earth.x, earth.y, earth.z);
      this.camLook.copy(this.camTarget);
      this.dist = Math.max(42000, Math.min(90000, r * 0.22));
      const hx = hole.x - earth.x, hz = hole.z - earth.z;
      this.yaw = Math.atan2(hx, hz) + 1.15;
      this.pitch = 0.22;
    }
  }

  frameSupernova(): void {
    if (!this.supernova || this.userCamera || this.flying || this.opening || this.mode !== "sandbox") return;
    this.follow = null;
    this.camTarget.set(this.supernova.x, this.supernova.y, this.supernova.z);
    this.camLook.copy(this.camTarget);
    this.dist = 2.6e8;
    this.pitch = 0.72;
  }

  updateCamera(dt: number): void {
    if (this.opening) return;
    const follow = this.follow ? this.bodies.find((b) => b.id === this.follow && b.alive) : undefined;
    if (follow) this.camTarget.set(follow.x, follow.y, follow.z);
    this.camLook.copy(this.camTarget);

    if (!this.flying) {
      const speed = Math.max(this.dist * 0.6, 20);
      const forward = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
      if (this.keys.has("KeyW")) this.camTarget.addScaledVector(forward, speed * dt);
      if (this.keys.has("KeyS")) this.camTarget.addScaledVector(forward, -speed * dt);
      if (this.keys.has("KeyA")) this.camTarget.addScaledVector(right, -speed * dt);
      if (this.keys.has("KeyD")) this.camTarget.addScaledVector(right, speed * dt);
      if (this.keys.has("KeyQ")) this.camTarget.y -= speed * dt;
      if (this.keys.has("KeyE")) this.camTarget.y += speed * dt;
      if (this.keys.has("KeyW") || this.keys.has("KeyS") || this.keys.has("KeyA") || this.keys.has("KeyD")) {
        this.follow = null;
        this.userCamera = true;
      }
    }

    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const offset = new THREE.Vector3(Math.sin(this.yaw) * cp, sp, Math.cos(this.yaw) * cp).multiplyScalar(this.dist);
    if (!this.flying) this.camPos.copy(this.camTarget).add(offset);

    // Keep camera outside bodies and particle clouds.
    for (const b of this.bodies) {
      if (!b.alive) continue;
      const dx = this.camPos.x - b.x, dy = this.camPos.y - b.y, dz = this.camPos.z - b.z;
      const r = Math.hypot(dx, dy, dz);
      let min = b.radius * 1.08;
      if (b.particles) {
        const rms = this.sph.radiusRms(this.bodyIndex(b));
        if (rms > 0) min = Math.max(min, rms * 2.35);
      }
      if (r < min && r > 0) {
        const k = min / r;
        this.camPos.set(b.x + dx * k, b.y + dy * k, b.z + dz * k);
      }
    }
  }

  endOpening(): void {
    this.opening = false;
    this.follow = null;
    this.selected = null;
    this.dist = 3.8e9;
    this.camTarget.set(0, 0, 0);
    this.camLook.set(0, 0, 0);
    this.pitch = 0.78;
    this.yaw = 0.85;
  }

  syncView(): void {
    const camTrue = this.camPos;
    const nearest = this.nearestBody(camTrue.x, camTrue.y, camTrue.z);
    const focus = (this.follow && this.bodies.find((b) => b.id === this.follow && b.alive)) || nearest;
    const camDist = focus ? Math.hypot(camTrue.x - focus.x, camTrue.y - focus.y, camTrue.z - focus.z) : this.dist;
    const factors = visualFactors({
      mode: this.scale,
      camDist: this.follow ? camDist : Math.max(camDist, this.dist * 0.85),
      nearestRadius: focus?.radius ?? 6371,
      contact: this.contactSlow,
    });

    const origin = this.camTarget;
    this.view.camera.position.set(0, 0, 0);
    this.view.camera.position.set(
      (this.camPos.x - origin.x) * factors.dist,
      (this.camPos.y - origin.y) * factors.dist,
      (this.camPos.z - origin.z) * factors.dist,
    );
    this.view.camera.up.set(0, 1, 0);
    this.view.camera.lookAt(
      (this.camLook.x - origin.x) * factors.dist,
      (this.camLook.y - origin.y) * factors.dist,
      (this.camLook.z - origin.z) * factors.dist,
    );
    this.view.camera.near = Math.max(0.01, this.dist * factors.dist * 0.001);
    this.view.camera.far = 1e10;
    this.view.camera.updateProjectionMatrix();

    this.view.sky.position.copy(this.view.camera.position);
    this.view.sky.scale.setScalar(Math.max(1e6, this.dist * factors.dist * 20));

    const live = new Set<string>();
    const sun = this.bodies.find((b) => b.kind === "star" && b.alive);
    this.idleLight = !sun;
    const broken = this.particleView || this.xrayOn || this.bodies.some((b) => b.particles && b.deformed);
    this.view.fill.intensity = sun ? (broken ? 0.85 : 0.16) : 1.15;
    this.view.fill.color.set(sun ? 0x121820 : 0xc8d0dc);
    if (sun) {
      this.view.sunLight.position.set((sun.x - origin.x) * factors.dist, (sun.y - origin.y) * factors.dist, (sun.z - origin.z) * factors.dist);
      this.view.sunLight.intensity = 2.2;
      this.view.sunDir.position.copy(this.view.sunLight.position);
      this.view.sunDir.target.position.set(0, 0, 0);
      this.view.sunDir.intensity = 2.6;
      this.view.sunGlow.position.copy(this.view.sunLight.position);
      this.view.sunGlow.scale.setScalar(sun.radius * factors.dist * factors.star * 7.5);
      this.view.sunGlow.visible = true;
    } else {
      this.view.sunLight.intensity = 0;
      this.view.sunGlow.visible = false;
    }

    for (const body of this.bodies) {
      if (!body.alive) continue;
      live.add(body.id);
      const vis = this.view.ensureBody(body);
      vis.body = body;
      let px = (body.x - origin.x) * factors.dist;
      let py = (body.y - origin.y) * factors.dist;
      let pz = (body.z - origin.z) * factors.dist;
      const parent = body.parent ? this.bodies.find((b) => b.id === body.parent && b.alive) : undefined;
      if (parent && parent.kind !== "star") {
        const prs = parent.radius * factors.dist * factors.radius;
        const ox = (body.x - parent.x) * factors.dist;
        const oy = (body.y - parent.y) * factors.dist;
        const oz = (body.z - parent.z) * factors.dist;
        const od = Math.hypot(ox, oy, oz) || 1;
        const need = prs * 1.55;
        const boost = Math.max(1, need / od);
        px = (parent.x - origin.x) * factors.dist + ox * boost;
        py = (parent.y - origin.y) * factors.dist + oy * boost;
        pz = (parent.z - origin.z) * factors.dist + oz * boost;
      }
      vis.group.position.set(px, py, pz);
      if (body.kind === "blackhole") {
        const disc = vis.group.getObjectByName("accretion");
        const photon = vis.group.getObjectByName("photon");
        disc?.lookAt(this.view.camera.position);
        photon?.lookAt(this.view.camera.position);
      }
      const rs = body.radius * factors.dist * (body.kind === "star" ? factors.star : factors.radius);
      vis.group.scale.setScalar(rs);
      vis.group.rotation.set(body.tilt, body.angle, 0);
      let shape: ReturnType<SphSolver["bodyShape"]> | null = null;
      if (body.particles) {
        let maxT = 280;
        const pid = this.bodyIndex(body);
        for (let i = 0; i < this.sph.count; i += 3) {
          const o = i * PARTICLE_STRIDE;
          if ((this.sph.particles[o + 10] | 0) === pid && this.sph.particles[o + 3] > 0) maxT = Math.max(maxT, this.sph.particles[o + 7]);
        }
        body.heat = Math.max(body.heat * 0.98, Math.min(1, (maxT - 700) / 2200));
        shape = this.sph.bodyShape(pid, body.radius);
        const rest = body.restRms || body.radius * 0.62;
        const deform = Math.abs(shape.rms - rest) / Math.max(rest, 1);
        const touching = this.bodies.some((o) => o !== body && o.alive && o.kind !== "star" && Math.hypot(o.x - body.x, o.y - body.y, o.z - body.z) < (o.radius + body.radius) * 1.04);
        if (touching) body.scar = Math.max(body.scar, 0.55);
        body.deformed = body.scar > 0.25 || body.heat > 0.28 || deform > 0.05 || touching || shape.escaped > 0.04;
        if (shape.escaped > 0.16 || shape.stretch > 1.72) body.opened = true;
      }
      const keepSurface = !this.particleView && !this.xrayOn && (!body.particles || !body.opened);
      vis.mesh.visible = keepSurface;
      vis.mesh.scale.set(1, 1, 1);
      vis.mesh.quaternion.identity();
      if (keepSurface && body.particles && shape && shape.n > 8) {
        const stretch = Math.min(1.48, Math.max(1, shape.stretch));
        if (stretch > 1.04) {
          const axis = new THREE.Vector3(shape.ax, shape.ay, shape.az);
          axis.applyQuaternion(vis.group.quaternion.clone().invert());
          if (axis.lengthSq() > 1e-6) vis.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), axis.normalize());
          vis.mesh.scale.set(stretch, 1 / Math.sqrt(stretch), 1 / Math.sqrt(stretch));
        }
      }
      if (vis.clouds) vis.clouds.visible = vis.mesh.visible;
      if (vis.atmos) vis.atmos.visible = vis.mesh.visible;
      if (vis.rings) vis.rings.visible = vis.mesh.visible;
      if (body.rings) {
        const ringDist = Math.hypot(this.camPos.x - body.x, this.camPos.y - body.y, this.camPos.z - body.z);
        const closeRings = ringDist < body.radius * 3.4;
        if (vis.rings) vis.rings.visible = vis.mesh.visible && !closeRings;
        this.view.placeRingIce(closeRings, px, py, pz, rs);
      }
      const heat = body.heat;
      const mat = vis.mesh.material as THREE.MeshStandardMaterial;
      if (body.nameId === "earth" || body.id === "earth") {
        if (mat.emissive) mat.emissive.setRGB(1, 0.784, 0.533);
        mat.emissiveIntensity = 0.55 + heat * 0.18;
      } else if (mat.emissive) {
        mat.emissive.setRGB(heat * 0.22, heat * 0.08, heat * 0.015);
      }
      const showLabel = !this.supernova && (this.scale === "proportional" || !this.follow);
      const camDistLabel = this.view.camera.position.distanceTo(vis.group.position);
      const screen = rs / Math.max(camDistLabel, 0.001);
      vis.label.position.set(px, py + rs * 1.28, pz);
      const labelScale = Math.max(0.8, camDistLabel * 0.028);
      vis.label.scale.set(labelScale * 2.8, labelScale * 0.7, 1);
      vis.label.visible = showLabel && body.selectable && (this.scale === "proportional" || screen < 0.42);
    }
    this.view.removeMissing(live);
    if (!this.bodies.some((b) => b.rings && b.alive)) this.view.placeRingIce(false, 0, 0, 0, 1);

    // Belt around sun in visual units.
    if (sun) {
      this.view.belt.visible = true;
      this.view.belt.position.set((sun.x - origin.x) * factors.dist, (sun.y - origin.y) * factors.dist, (sun.z - origin.z) * factors.dist);
      this.view.belt.scale.setScalar(AU * factors.dist);
      this.view.belt.visible = factors.dist < 0.5;
    } else this.view.belt.visible = false;
    if (!this.follow && this.mode === "observation") {
      const orbits = this.bodies
        .filter((b) => b.alive && b.parent === "sun")
        .map((b) => ({ radius: (catalogById(b.id)?.orbitAU ?? 1) * AU, color: 0x8a8478 }));
      this.view.setOrbits(orbits, factors.dist);
      if (sun) this.view.orbits.position.set((sun.x - origin.x) * factors.dist, (sun.y - origin.y) * factors.dist, (sun.z - origin.z) * factors.dist);
    } else this.view.orbits.visible = false;

    const io = this.bodies.find((b) => b.id === "io" && b.alive);
    const ioVis = io ? this.view.visuals.get("io") : undefined;
    if (io && ioVis) {
      const ioR = ioVis.group.scale.x;
      const ioPos = ioVis.group.position;
      const view = this.view.camera.position.clone().sub(ioPos).normalize();
      const limb = new THREE.Vector3().crossVectors(view, new THREE.Vector3(0, 1, 0));
      if (limb.lengthSq() < 1e-6) limb.set(1, 0, 0);
      limb.normalize();
      this.view.ioPlume.position.copy(ioPos).addScaledVector(limb, ioR * 0.92).add(new THREE.Vector3(0, ioR * 0.08, 0));
      this.view.ioPlume.scale.setScalar(ioR * 2.4);
      (this.view.ioPlume.material as THREE.PointsMaterial).size = Math.max(ioR * 0.16, 8);
      this.view.ioPlume.visible = true;
      this.view.ioPlumeGlow.position.copy(ioPos).addScaledVector(limb, ioR * 0.96).add(new THREE.Vector3(0, ioR * 0.28, 0));
      this.view.ioPlumeGlow.scale.set(ioR * 0.42, ioR * 1.35, 1);
      this.view.ioPlumeGlow.visible = true;
    } else {
      this.view.ioPlume.visible = false;
      this.view.ioPlumeGlow.visible = false;
    }
    const enc = this.bodies.find((b) => b.id === "enceladus" && b.alive);
    const encVis = enc ? this.view.visuals.get("enceladus") : undefined;
    if (enc && encVis) {
      const encR = encVis.group.scale.x;
      const encPos = encVis.group.position;
      this.view.encJets.position.copy(encPos).add(new THREE.Vector3(0, -encR * 1.02, 0));
      this.view.encJets.scale.set(encR * 2.2, encR * 6.4, encR * 2.2);
      (this.view.encJets.material as THREE.PointsMaterial).size = Math.max(encR * 0.42, 14);
      (this.view.encJets.material as THREE.PointsMaterial).opacity = 1;
      this.view.encJets.visible = true;
      this.view.encJetGlow.position.copy(encPos).add(new THREE.Vector3(0, -encR * 2.1, 0));
      this.view.encJetGlow.scale.set(encR * 1.15, encR * 2.8, 1);
      this.view.encJetGlow.visible = true;
    } else {
      this.view.encJets.visible = false;
      this.view.encJetGlow.visible = false;
    }

    this.view.showParticlesOnly = this.particleView;
    if (this.supernova) {
      this.view.shell.position.set((this.supernova.x - origin.x) * factors.dist, (this.supernova.y - origin.y) * factors.dist, (this.supernova.z - origin.z) * factors.dist);
      const sunVis = sun ? sun.radius * factors.dist * factors.star : 1;
      this.view.shell.scale.setScalar(Math.max(sunVis * 1.08, this.supernova.r * factors.dist));
      const camToShell = this.view.camera.position.distanceTo(this.view.shell.position);
      this.view.shell.visible = camToShell > this.view.shell.scale.x * 1.35;
      this.view.shellRim.position.copy(this.view.shell.position);
      this.view.shellRim.scale.setScalar(this.view.shell.scale.x);
      this.view.shellRim.lookAt(this.view.camera.position);
      this.view.shellRim.visible = true;
    } else {
      this.view.shell.visible = false;
      this.view.shellRim.visible = false;
    }

    if (this.sph.count > 0) {
      // Download is async; use last CPU copy and request a refresh.
      void this.sph.download();
      const colors = new Map<number, [number, number, number]>();
      this.bodies.forEach((b, i) => colors.set(i + 1, b.color));
      colors.set(70, [0.82, 0.88, 0.94]);
      colors.set(71, [0.55, 0.48, 0.4]);
      colors.set(90, [0.72, 0.66, 0.58]);
      const mapsByBody = new Map<number, string>();
      this.bodies.forEach((b, i) => mapsByBody.set(i + 1, b.map));
      const owned = new Set(this.bodies.filter((b) => b.particles).map((b) => this.bodyIndex(b)));
      let loose = false;
      for (let i = 0; i < this.sph.count; i += 4) {
        const id = this.sph.particles[i * PARTICLE_STRIDE + 10] | 0;
        if (!owned.has(id)) { loose = true; break; }
      }
      const anyBroken = this.particleView || this.xrayOn || loose || this.tool === "sculpt" || this.tool === "ring" || this.tool === "swarm" || this.bodies.some((b) => b.particles);
      if (anyBroken) {
        const hideCore = new Map<number, { x: number; y: number; z: number; r: number }>();
        if (!this.particleView && !this.xrayOn) {
          for (const b of this.bodies) {
            if (!b.alive || !b.particles || b.opened) continue;
            hideCore.set(this.bodyIndex(b), { x: b.x, y: b.y, z: b.z, r: b.radius * 0.98 });
          }
        }
        const anchors = new Map<number, { x: number; y: number; z: number; vx: number; vy: number; vz: number }>();
        for (const b of this.bodies) {
          if (!b.alive) continue;
          const vis = this.view.visuals.get(b.id);
          if (!vis) continue;
          anchors.set(this.bodyIndex(b), {
            x: b.x, y: b.y, z: b.z,
            vx: vis.group.position.x, vy: vis.group.position.y, vz: vis.group.position.z,
          });
        }
        this.view.updateParticles(this.sph.particles, this.sph.count, origin, factors.dist, factors.radius, colors, this.sph.origin, this.sph.h * (this.particleView ? 0.18 : 0.52), mapsByBody, this.xrayOn, hideCore, anchors);
      } else {
        this.view.particlePoints.visible = false;
        for (const mesh of this.view.particleGroups.values()) mesh.count = 0;
      }
      // Sync particle-body centres from COM.
      for (const b of this.bodies) {
        if (!b.particles || !b.alive) continue;
        const com = this.sph.com(this.bodyIndex(b));
        if (com.n > 8) {
          b.x = com.x; b.y = com.y; b.z = com.z;
          b.vx = com.vx; b.vy = com.vy; b.vz = com.vz;
        }
      }
    } else {
      this.view.particlePoints.visible = false;
      for (const mesh of this.view.particleGroups.values()) mesh.count = 0;
    }

    for (const vis of this.view.visuals.values()) {
      vis.group.visible = true;
      if (this.particleView) {
        vis.mesh.visible = false;
        if (vis.clouds) vis.clouds.visible = false;
        if (vis.atmos) vis.atmos.visible = false;
        if (vis.rings) vis.rings.visible = false;
        vis.label.visible = false;
      }
    }
  }

  nearestBody(x: number, y: number, z: number): Body | undefined {
    let best: Body | undefined;
    let bestD = Infinity;
    for (const b of this.bodies) {
      if (!b.alive) continue;
      const d = Math.hypot(b.x - x, b.y - y, b.z - z);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  flyToBody(id: string): void {
    const b = this.bodies.find((x) => x.id === id && x.alive);
    if (!b) return;
    this.selected = id;
    this.follow = id;
    this.flying = true;
    this.flyT = 0;
    this.flyFrom.copy(this.camPos);
    this.flyTo.copy(this.arrivalPoint(b));
    this.dist = this.flyTo.distanceTo(new THREE.Vector3(b.x, b.y, b.z));
    this.camTarget.set(b.x, b.y, b.z);
    this.camLook.copy(this.camTarget);
    this.opening = false;
  }

  viewFactors(): { dist: number; radius: number; star: number } {
    const nearest = this.nearestBody(this.camPos.x, this.camPos.y, this.camPos.z);
    const camDist = nearest ? Math.hypot(this.camPos.x - nearest.x, this.camPos.y - nearest.y, this.camPos.z - nearest.z) : this.dist;
    return visualFactors({
      mode: this.scale,
      camDist: this.follow ? camDist : Math.max(camDist, this.dist * 0.85),
      nearestRadius: nearest?.radius ?? 6371,
      contact: this.contactSlow,
    });
  }

  cursorCarry(body: Body): THREE.Vector3 | null {
    const ndc = new THREE.Vector2((this.pointer.x / window.innerWidth) * 2 - 1, -(this.pointer.y / window.innerHeight) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.view.camera);
    const factors = this.viewFactors();
    const origin = ray.ray.origin;
    const dir = ray.ray.direction.clone().normalize();
    const camTrue = new THREE.Vector3(
      this.camTarget.x + origin.x / factors.dist,
      this.camTarget.y + origin.y / factors.dist,
      this.camTarget.z + origin.z / factors.dist,
    );
    const depth = this.grab?.id === body.id ? this.grab.depth : camTrue.distanceTo(new THREE.Vector3(body.x, body.y, body.z));
    if (!(depth > 1)) return null;
    return camTrue.addScaledVector(dir, depth);
  }

  cursorWorld(onBody = false): THREE.Vector3 | null {
    const ndc = new THREE.Vector2((this.pointer.x / window.innerWidth) * 2 - 1, -(this.pointer.y / window.innerHeight) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.view.camera);
    const factors = this.viewFactors();
    const toTrue = (hit: THREE.Vector3) => new THREE.Vector3(
      this.camTarget.x + hit.x / factors.dist,
      this.camTarget.y + hit.y / factors.dist,
      this.camTarget.z + hit.z / factors.dist,
    );
    if (onBody) {
      let bestBody: Body | null = null;
      let bestHit: THREE.Vector3 | null = null;
      let bestT = Infinity;
      for (const b of this.bodies) {
        if (!b.alive) continue;
        const vis = this.view.visuals.get(b.id);
        if (!vis) continue;
        const sphere = new THREE.Sphere(vis.group.position, Math.max(vis.group.scale.x, 0.001));
        const hit = new THREE.Vector3();
        if (!ray.ray.intersectSphere(sphere, hit)) continue;
        const tHit = hit.distanceTo(ray.ray.origin);
        if (tHit < bestT) {
          bestT = tHit;
          bestHit = hit.clone();
          bestBody = b;
        }
      }
      if (bestHit && bestBody) {
        const vis = this.view.visuals.get(bestBody.id)!;
        const scale = Math.max(factors.dist * factors.radius, 1e-12);
        return new THREE.Vector3(
          bestBody.x + (bestHit.x - vis.group.position.x) / scale,
          bestBody.y + (bestHit.y - vis.group.position.y) / scale,
          bestBody.z + (bestHit.z - vis.group.position.z) / scale,
        );
      }
    }
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    return toTrue(hit);
  }

  pickBody(skipId?: string | null): Body | undefined {
    const px = this.pointer.x;
    const py = this.pointer.y;
    const fov = (this.view.camera.fov * Math.PI) / 180;
    const pxPerUnit = (window.innerHeight * 0.5) / Math.tan(fov * 0.5);
    let best: Body | undefined;
    let bestScore = Infinity;
    for (const b of this.bodies) {
      if (!b.alive || !b.selectable || b.id === skipId) continue;
      const vis = this.view.visuals.get(b.id);
      if (!vis) continue;
      const ndc = vis.group.position.clone().project(this.view.camera);
      if (ndc.z > 1) continue;
      const sx = (ndc.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-ndc.y * 0.5 + 0.5) * window.innerHeight;
      const camDist = vis.group.position.distanceTo(this.view.camera.position);
      const pixR = Math.max(16, (vis.group.scale.x / Math.max(camDist, 0.001)) * pxPerUnit);
      const label = vis.label;
      let labelHit = false;
      if (label.visible) {
        const lp = label.position.clone().project(this.view.camera);
        const lx = (lp.x * 0.5 + 0.5) * window.innerWidth;
        const ly = (-lp.y * 0.5 + 0.5) * window.innerHeight;
        labelHit = Math.abs(px - lx) < 46 && Math.abs(py - ly) < 16;
      }
      const d = Math.hypot(sx - px, sy - py);
      if (d > pixR * 1.25 + 10 && !labelHit) continue;
      const score = labelHit ? d * 0.25 : d;
      if (score < bestScore) {
        bestScore = score;
        best = b;
      }
    }
    return best;
  }

  bindInput(): void {
    window.addEventListener("keydown", (e) => {
      this.keys.add(e.code);
      if (this.opening) this.endOpening();
      if (e.code === "Escape") {
        this.tool = "hand";
        this.flying = false;
        this.follow = this.follow;
      }
      if (e.code === "KeyP") {
        this.particleView = !this.particleView;
        this.view.showParticlesOnly = this.particleView;
      }
      if (e.code === "Space") {
        e.preventDefault();
        this.clock.paused = !this.clock.paused;
      }
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    canvas.addEventListener("pointerdown", (e) => this.onDown(e));
    window.addEventListener("pointermove", (e) => this.onMove(e));
    window.addEventListener("pointerup", (e) => this.onUp(e));
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.dist *= e.deltaY > 0 ? 1.08 : 0.92;
      this.dist = Math.max(10, Math.min(this.dist, 6e9));
      this.userCamera = true;
      if (this.opening) this.endOpening();
    }, { passive: false });
    canvas.addEventListener("dblclick", () => {
      const b = this.pickBody();
      if (b) this.flyToBody(b.id);
    });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  onDown(e: PointerEvent): void {
    this.pointer.down = true;
    this.pointer.button = e.button;
    this.pointer.x = e.clientX;
    this.pointer.y = e.clientY;
    this.pointer.lx = e.clientX;
    this.pointer.ly = e.clientY;
    this.pointer.dragged = false;
    if (this.opening) this.endOpening();
    if (e.button === 2) return;
    if (this.mode === "observation") return;
    const body = this.pickBody();
    if (this.tool === "hand" && body) {
      this.selected = body.id;
      this.grabTarget = body.id;
    } else if (this.tool === "hand") {
      this.grabTarget = null;
    }
    if (this.tool === "blackhole") this.dropBlackHole();
    if (this.tool === "antimatter") this.dropAntimatter();
    if (this.tool === "supernova") {
      const star = body?.kind === "star" ? body : this.bodies.find((b) => b.kind === "star" && b.alive && this.cursorHits(b));
      if (star || !this.bodies.some((b) => b.kind === "star" && b.alive)) this.doSupernova(star ?? undefined);
    }
    if (this.tool === "launch" && body) this.fireLaunch(body);
    if (this.tool === "bodies") this.placeBody();
    if (this.tool === "bomb") this.bombCharge = 0.05;
    if (this.tool === "slice") {
      this.sliceA = this.cursorWorld(true) ?? this.cursorWorld();
      if (body) this.selected = body.id;
      this.sliceTarget = body?.id ?? this.selected;
    }
    if (this.tool === "clone" && body) {
      this.toParticles(body);
      body.opened = true;
      this.cloneFrom = body.id;
    }
    if ((this.tool === "laser" || this.tool === "heat" || this.tool === "pull" || this.tool === "spin" || this.tool === "swarm" || this.tool === "sculpt" || this.tool === "ring") && body) {
      if (this.tool !== "ring" && this.tool !== "swarm") this.toParticles(body);
      if (this.tool === "laser" || this.tool === "heat" || this.tool === "pull" || this.tool === "spin") body.opened = true;
      if (this.tool === "laser") {
        body.deformed = true;
        this.selected = body.id;
        this.laserStart = this.cursorWorld(true);
        this.carveLaser(false);
      }
    }
    if (this.tool === "sculpt" || this.tool === "swarm" || this.tool === "ring") this.clock.paused = true;
    if (this.tool === "sculpt" || this.tool === "swarm") {
      this.sculptHeld = true;
      this.paintAtCursor();
    }
    if (this.tool === "ring" && body) this.ringAnchor = body.id;
  }

  onMove(e: PointerEvent): void {
    const dx = e.clientX - this.pointer.lx;
    const dy = e.clientY - this.pointer.ly;
    this.pointer.x = e.clientX;
    this.pointer.y = e.clientY;
    if (!this.pointer.down) {
      this.pointer.lx = e.clientX;
      this.pointer.ly = e.clientY;
      return;
    }
    if (Math.hypot(dx, dy) > 3) this.pointer.dragged = true;
    const orbit = this.pointer.button === 2 || (this.tool === "hand" && this.pointer.button === 0 && !this.grab && !this.pickBody());
    if (this.pointer.button === 2 || (this.mode === "observation" && this.pointer.button === 0) || (this.tool === "hand" && this.pointer.button === 0 && !this.selectedGrab())) {
      this.yaw -= dx * 0.005;
      this.pitch += dy * 0.005;
      this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch));
      this.userCamera = true;
      this.flying = false;
    }
    if (this.mode === "sandbox" && this.tool === "hand" && this.pointer.button === 0 && this.pointer.dragged) {
      const holdId = this.grab?.id ?? this.grabTarget;
      const body = this.bodies.find((b) => b.id === holdId && b.alive);
      if (body && !this.grab) {
        const hold = this.cursorCarry(body);
        const camTrue = this.carryCamera();
        this.grab = {
          id: body.id,
          ox: hold ? body.x - hold.x : 0,
          oy: hold ? body.y - hold.y : 0,
          oz: hold ? body.z - hold.z : 0,
          depth: camTrue.distanceTo(new THREE.Vector3(body.x, body.y, body.z)),
          samples: [],
        };
        this.followBeforeGrab = this.follow;
        this.follow = null;
        this.pausedByGrab = !this.clock.paused;
        this.clock.paused = true;
      }
      if (this.grab) {
        const b = this.bodies.find((x) => x.id === this.grab!.id);
        const w = b ? this.cursorCarry(b) : null;
        if (w && b) {
          const nx = w.x + this.grab.ox, ny = w.y + this.grab.oy, nz = w.z + this.grab.oz;
          const dx = nx - b.x, dy = ny - b.y, dz = nz - b.z;
          b.x = nx; b.y = ny; b.z = nz;
          if (b.particles) this.sph.shiftBody(this.bodyIndex(b), dx, dy, dz);
          this.grab.samples.push({ t: performance.now(), x: nx, y: ny, z: nz });
          if (this.grab.samples.length > 6) this.grab.samples.shift();
        }
      }
    }
    if (this.tool === "bomb" && this.pointer.down) this.bombCharge = Math.min(1, this.bombCharge + 0.04);
    if ((this.tool === "swarm" || this.tool === "sculpt") && this.pointer.button === 0 && (this.pointer.dragged || this.sculptHeld)) this.paintAtCursor();
    if (this.tool === "laser" && this.pointer.button === 0) this.carveLaser(false);
    if (this.tool === "heat" && this.pointer.button === 0) this.applyHeatBrush();
    this.pointer.lx = e.clientX;
    this.pointer.ly = e.clientY;
  }

  selectedGrab(): boolean {
    return !!this.grab || !!this.grabTarget || (!!this.selected && this.tool === "hand" && !!this.pickBody());
  }

  carryCamera(): THREE.Vector3 {
    const factors = this.viewFactors();
    const origin = this.view.camera.position;
    return new THREE.Vector3(
      this.camTarget.x + origin.x / factors.dist,
      this.camTarget.y + origin.y / factors.dist,
      this.camTarget.z + origin.z / factors.dist,
    );
  }

  onUp(e: PointerEvent): void {
    this.pointer.x = e.clientX;
    this.pointer.y = e.clientY;
    if (this.mode === "observation" && this.pointer.button === 0 && !this.pointer.dragged) {
      const b = this.pickBody();
      if (b) this.flyToBody(b.id);
    }
    if (this.mode === "sandbox" && this.tool === "hand" && this.pointer.button === 0 && !this.pointer.dragged) {
      const b = this.pickBody();
      this.selected = b?.id ?? null;
    }
    if (this.grab) {
      const b = this.bodies.find((x) => x.id === this.grab!.id);
      const samples = this.grab.samples;
      if (b && samples.length >= 2) {
        const a = samples[0], c = samples[samples.length - 1];
        const dt = Math.max(0.016, (c.t - a.t) / 1000);
        let vx = (c.x - a.x) / dt;
        let vy = (c.y - a.y) / dt;
        let vz = (c.z - a.z) / dt;
        const speed = Math.hypot(vx, vy, vz);
        const cap = 60;
        if (speed > cap) {
          vx *= cap / speed; vy *= cap / speed; vz *= cap / speed;
        }
        const hover = this.pickBody(b.id);
        if (speed < 0.4) {
          const dom = dominantBody(this.bodies, b.x, b.y, b.z, b.id);
          if (dom) {
            const r = Math.hypot(b.x - dom.x, b.y - dom.y, b.z - dom.z);
            const vc = circularSpeed(dom.mass, r);
            const tx = -(b.z - dom.z), tz = b.x - dom.x;
            const tl = Math.hypot(tx, tz) || 1;
            b.vx = dom.vx + (tx / tl) * vc;
            b.vy = dom.vy;
            b.vz = dom.vz + (tz / tl) * vc;
          }
        } else if (hover && hover.id !== b.id) {
          const dx = hover.x - b.x, dy = hover.y - b.y, dz = hover.z - b.z;
          const len = Math.hypot(dx, dy, dz) || 1;
          const throwSpeed = Math.min(60, Math.max(speed, 28));
          b.vx = hover.vx + (dx / len) * throwSpeed;
          b.vy = hover.vy + (dy / len) * throwSpeed;
          b.vz = hover.vz + (dz / len) * throwSpeed;
        } else {
          b.vx = vx; b.vy = vy; b.vz = vz;
        }
        if (b.particles) this.sph.setBodyVelocity(this.bodyIndex(b), b.vx, b.vy, b.vz);
      }
      this.grab = null;
      this.follow = this.followBeforeGrab;
      this.followBeforeGrab = null;
      if (this.pausedByGrab) this.clock.paused = false;
      this.pausedByGrab = false;
    }
    this.grabTarget = null;
    if (this.tool === "bomb" && this.bombCharge > 0) this.detonate();
    if (this.tool === "slice" && this.sliceA) this.doSlice();
    if (this.tool === "sculpt" || this.tool === "swarm") this.sculptHeld = false;
    if (this.tool === "mass") this.applyMass();
    if (this.tool === "material") this.applyMaterial();
    if (this.tool === "xray") {
      this.xrayOn = !this.xrayOn;
      const target = this.pickBody() ?? this.bodies.find((b) => b.id === this.selected);
      if (target) {
        this.toParticles(target);
        target.opened = true;
      }
      for (const body of this.bodies) {
        if (body.alive && body.particles) {
          body.deformed = true;
          body.opened = true;
        }
        if (body.alive && body.kind !== "star" && body.kind !== "blackhole" && target && body !== target) {
          const r = Math.hypot(body.x - target.x, body.y - target.y, body.z - target.z);
          if (r < (body.radius + target.radius) * 3.4) this.toParticles(body);
        }
      }
    }
    if (this.tool === "clone" && this.cloneFrom) this.finishClone();
    if (this.tool === "ring" && this.ringAnchor) this.finishRing();
    if (this.tool === "heat") this.applyHeatBrush();
    if (this.tool === "laser") this.finishLaser();
    this.pointer.down = false;
    this.bombCharge = 0;
  }

  paintAtCursor(): void {
    const w = this.cursorWorld();
    if (!w) return;
    const pts = [];
    const n = this.tool === "sculpt" ? 36 : 12;
    const spread = this.tool === "sculpt" ? 520 : 1400;
    for (let i = 0; i < n; i++) {
      pts.push({
        x: w.x + (Math.random() - 0.5) * spread,
        y: w.y + (Math.random() - 0.5) * spread * 0.35,
        z: w.z + (Math.random() - 0.5) * spread,
        vx: this.tool === "swarm" ? (this.pointer.x - this.pointer.lx) * 0.8 : 0,
        vy: 0,
        vz: this.tool === "swarm" ? (this.pointer.y - this.pointer.ly) * 0.8 : 0,
      });
    }
    const massEach = this.tool === "sculpt" ? 4.2e21 : 8e19;
    this.sph.addSwarm({ bodyId: 90, points: pts, massEach, material: "rock" });
    this.sph.upload();
  }

  finishClone(): void {
    const src = this.bodies.find((b) => b.id === this.cloneFrom && b.alive);
    this.cloneFrom = null;
    if (!src) return;
    const w = this.cursorWorld();
    const dx = w ? w.x - src.x : src.radius * 3;
    const dy = w ? w.y - src.y : 0;
    const dz = w ? w.z - src.z : 0;
    const copy: Body = { ...src, id: `${src.id}-c${this.nextId++}`, particles: true, opened: true, color: [...src.color] as [number, number, number] };
    this.bodies.push(copy);
    if (!src.particles) this.toParticles(src);
    this.sph.cloneBody(this.bodyIndex(src), this.bodyIndex(copy), dx, dy, dz);
    copy.x = src.x + dx; copy.y = src.y + dy; copy.z = src.z + dz;
  }

  finishRing(): void {
    const body = this.bodies.find((b) => b.id === this.ringAnchor && b.alive);
    this.ringAnchor = null;
    if (!body) return;
    const w = this.cursorWorld(true) ?? this.cursorWorld();
    let outer = w ? Math.hypot(w.x - body.x, w.y - body.y, w.z - body.z) : body.radius * 2.4;
    outer = Math.max(body.radius * 1.7, Math.min(body.radius * 3.4, outer));
    const inner = Math.max(body.radius * 1.28, Math.min(outer * 0.72, body.radius * 2.2));
    const pts = [];
    for (let i = 0; i < 2400; i++) {
      const a = (i / 2400) * Math.PI * 2;
      const band = (i % 9) / 8;
      const r = inner + (outer - inner) * band;
      const vc = circularSpeed(body.mass, r);
      pts.push({
        x: body.x + Math.cos(a) * r,
        y: body.y + ((i % 5) - 2) * body.radius * 0.012,
        z: body.z + Math.sin(a) * r,
        vx: body.vx - Math.sin(a) * vc,
        vy: body.vy,
        vz: body.vz + Math.cos(a) * vc,
      });
    }
    this.sph.addSwarm({ bodyId: this.ringMat === "ice" ? 70 : 71, points: pts, massEach: 8e16, material: this.ringMat });
    this.sph.upload();
    this.clock.paused = false;
  }

  finishLaser(): void {
    this.carveLaser(true);
    this.laserStart = null;
  }

  carveLaser(finalStroke: boolean): void {
    const body = this.bodies.find((b) => b.id === this.selected && b.alive) ?? this.pickBody();
    const end = this.cursorWorld(true) ?? (body ? this.cursorOnBody(body) : null);
    if (!body || !end || body.kind === "star" || body.kind === "blackhole") return;
    this.toParticles(body);
    body.opened = true;
    body.deformed = true;
    body.scar = 1;
    body.heat = Math.min(1, body.heat + 0.08);
    const inward = new THREE.Vector3(body.x - end.x, body.y - end.y, body.z - end.z);
    if (inward.lengthSq() < 1) inward.set(0, -1, 0);
    inward.normalize();
    const start = end.clone().addScaledVector(inward, -body.radius * 0.08);
    const tip = end.clone().addScaledVector(inward, body.radius * (finalStroke ? 0.92 : 0.55));
    this.sph.carve(this.bodyIndex(body), start.x, start.y, start.z, tip.x, tip.y, tip.z, Math.max(780, body.radius * 0.18));
    this.laserStart = end.clone();
    if (finalStroke) this.laserStart = null;
  }

  cursorHits(body: Body): boolean {
    const vis = this.view.visuals.get(body.id);
    if (!vis) return false;
    const ndc = new THREE.Vector2((this.pointer.x / window.innerWidth) * 2 - 1, -(this.pointer.y / window.innerHeight) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.view.camera);
    const sphere = new THREE.Sphere(vis.group.position, Math.max(vis.group.scale.x, 0.001) * 1.15);
    return !!ray.ray.intersectSphere(sphere, new THREE.Vector3());
  }

  cursorOnBody(body: Body): THREE.Vector3 | null {
    const hit = this.cursorWorld(true);
    if (hit) return hit;
    const w = this.cursorWorld();
    if (!w) return new THREE.Vector3(body.x, body.y + body.radius, body.z);
    const dx = w.x - body.x, dy = w.y - body.y, dz = w.z - body.z;
    const len = Math.hypot(dx, dy, dz) || 1;
    return new THREE.Vector3(body.x + (dx / len) * body.radius, body.y + (dy / len) * body.radius, body.z + (dz / len) * body.radius);
  }

  applyHeatBrush(): void {
    const body = this.pickBody();
    if (!body || body.kind === "star") return;
    this.toParticles(body);
    body.opened = true;
    this.sph.heatBody(this.bodyIndex(body), this.keys.has("Shift") ? -180 : 220);
  }

  dropBlackHole(): void {
    const w = this.cursorWorld();
    if (!w) return;
    const existing = this.pickBody();
    if (existing?.kind === "blackhole") {
      existing.alive = false;
      return;
    }
    this.bodies.push({
      id: `bh${this.nextId++}`, nameId: "blackhole", kind: "blackhole", material: "rock",
      radius: 4200, mass: this.bhMass, x: w.x, y: w.y, z: w.z, vx: 0, vy: 0, vz: 0,
      tilt: 0, spin: 0, angle: 0, alive: true, particles: false, map: "moon.jpg",
      clouds: false, night: false, rings: false, selectable: true, scar: 0, heat: 1, color: [0.1, 0.1, 0.1],
    });
  }

  dropAntimatter(): void {
    const w = this.cursorWorld(true) ?? this.cursorWorld();
    if (!w) return;
    const victim = this.pickBody() ?? this.nearestBody(w.x, w.y, w.z);
    if (victim && victim.kind !== "star" && victim.kind !== "blackhole") {
      this.toParticles(victim);
      victim.opened = true;
      const dx = w.x - victim.x, dy = w.y - victim.y, dz = w.z - victim.z;
      const len = Math.hypot(dx, dy, dz) || 1;
      this.sph.eatNear(
        victim.x + (dx / len) * victim.radius * 0.62,
        victim.y + (dy / len) * victim.radius * 0.62,
        victim.z + (dz / len) * victim.radius * 0.62,
        Math.max(this.amSize * 26, victim.radius * 0.56),
      );
      victim.heat = Math.min(1, victim.heat + 0.45);
      victim.scar = 1;
      victim.deformed = true;
    }
  }

  doSupernova(body?: Body): void {
    const existing = this.bodies.find((b) => b.kind === "star" && b.alive);
    if (existing && body && body.kind !== "star") return;
    let star = body?.kind === "star" ? body : existing;
    if (!star) {
      const cat = catalogById("sun")!;
      const w = this.cursorWorld() ?? new THREE.Vector3();
      star = this.bare("sun", cat, w.x, w.y, w.z, 0, 0, 0);
      this.bodies.push(star);
    }
    this.userCamera = false;
    this.flying = false;
    this.supernova = { x: star.x, y: star.y, z: star.z, r: star.radius, age: 0 };
    star.radius *= 0.18;
    star.mass *= 0.4;
    star.heat = 1;
  }

  fireLaunch(target: Body): void {
    const cat = catalogById(this.launchProj) ?? catalogById("mars")!;
    const dir = new THREE.Vector3(target.x - this.camPos.x, target.y - this.camPos.y, target.z - this.camPos.z).normalize();
    const start = new THREE.Vector3(target.x, target.y, target.z).addScaledVector(dir, -(target.radius * 6 + cat.radius * 2));
    const vesc = escapeSpeed(target.mass, cat.mass, target.radius + cat.radius);
    const speed = Math.max(this.launchSpeed, vesc);
    const body: Body = {
      id: `p${this.nextId++}`, nameId: cat.id, kind: cat.kind, material: cat.kind === "gas" ? "gas" : "rock",
      radius: cat.radius, mass: cat.mass, x: start.x, y: start.y, z: start.z,
      vx: target.vx + dir.x * speed, vy: target.vy + dir.y * speed, vz: target.vz + dir.z * speed,
      tilt: 0, spin: 0, angle: 0, alive: true, particles: false, map: cat.map, normal: cat.normal,
      clouds: false, night: false, rings: false, selectable: true, scar: 0, heat: 0, color: [0.7, 0.5, 0.3],
    };
    this.bodies.push(body);
    this.flyToBody(target.id);
  }

  placeBody(): void {
    const w = this.cursorWorld();
    if (!w) return;
    if (this.bodyPick === "system") {
      this.bodies = createSolarSystem();
      return;
    }
    const cat = catalogById(this.bodyPick) ?? catalogById("earth")!;
    const dom = dominantBody(this.bodies, w.x, w.y, w.z);
    const body: Body = {
      id: `${cat.id}-${this.nextId++}`, nameId: cat.id, kind: cat.kind, material: cat.kind === "gas" ? "gas" : cat.kind === "ice" ? "ice" : "rock",
      radius: cat.radius, mass: cat.mass, x: w.x, y: w.y, z: w.z, vx: 0, vy: 0, vz: 0,
      tilt: (cat.tilt * Math.PI) / 180, spin: (Math.PI * 2) / (cat.spinHours * 3600), angle: 0,
      alive: true, particles: false, map: cat.map, normal: cat.normal, atmosphere: cat.atmosphere,
      clouds: !!cat.clouds, night: !!cat.night, rings: !!cat.rings, selectable: true, scar: 0, heat: 0,
      color: [0.7, 0.7, 0.7],
    };
    if (dom) {
      body.vx = dom.vx; body.vy = dom.vy; body.vz = dom.vz;
      if (this.bodyOrbit) {
        const r = Math.hypot(body.x - dom.x, body.y - dom.y, body.z - dom.z);
        const vc = circularSpeed(dom.mass, r);
        const tx = -(body.z - dom.z), tz = body.x - dom.x;
        const tl = Math.hypot(tx, tz) || 1;
        body.vx += (tx / tl) * vc;
        body.vz += (tz / tl) * vc;
      }
    }
    this.bodies.push(body);
  }

  detonate(): void {
    const body = this.pickBody() ?? this.nearestBody(this.camTarget.x, this.camTarget.y, this.camTarget.z);
    if (!body) return;
    this.toParticles(body);
    body.opened = true;
    body.heat = Math.min(1, 0.3 + this.bombCharge);
    const w = this.cursorWorld(true) ?? this.cursorWorld();
    if (w) {
      const charge = Math.max(0.45, this.bombCharge);
      this.sph.blast(this.bodyIndex(body), w.x, w.y, w.z, body.radius * (this.bombCore ? 0.7 : 1.35), 18 + charge * 42);
      body.heat = 1;
    }
  }

  doSlice(): void {
    const body = this.bodies.find((x) => x.id === this.sliceTarget && x.alive)
      ?? this.pickBody()
      ?? this.bodies.find((x) => x.id === this.selected && x.alive);
    const b = this.sliceA;
    const c = this.cursorWorld(true) ?? this.cursorWorld();
    this.sliceA = null;
    this.sliceTarget = null;
    if (!body || !b || !c) return;
    this.toParticles(body);
    body.opened = true;
    body.scar = 1;
    body.heat = 0.35;
    const dir = new THREE.Vector3(c.x - b.x, c.y - b.y, c.z - b.z);
    const cam = this.carryCamera();
    const view = new THREE.Vector3(body.x - cam.x, body.y - cam.y, body.z - cam.z);
    const normal = new THREE.Vector3().crossVectors(dir, view);
    if (normal.lengthSq() < 1e-6) normal.set(-dir.z, dir.x * 0.2, dir.x);
    normal.normalize();
    this.sph.sliceBody(this.bodyIndex(body), normal.x, normal.y, normal.z, 16 + this.slicePush * 36, body.x, body.y, body.z, body.radius * 0.42);
  }

  applyMass(): void {
    const body = this.bodies.find((b) => b.id === this.selected);
    if (!body) return;
    body.mass *= this.massMul;
    body.radius *= this.sizeMul;
  }

  applyMaterial(): void {
    const body = this.bodies.find((b) => b.id === this.selected);
    if (!body || body.kind === "star" || body.kind === "blackhole") return;
    const prev = body.mass;
    body.material = this.materialPick;
    const dens = { rock: 4200, iron: 7800, ice: 930, lava: 2800, gas: 700 }[this.materialPick];
    body.mass = dens * 1e9 * (4 / 3) * Math.PI * body.radius ** 3 / 1e9 * 1e9;
    body.mass = dens * (4 / 3) * Math.PI * Math.pow(body.radius * 1000, 3);
    if (body.particles && prev > 0) {
      const mat = { rock: 0, iron: 1, ice: 2, lava: 3, gas: 4 }[this.materialPick];
      this.sph.setMaterial(this.bodyIndex(body), mat, body.mass / prev);
    }
  }

  enterSandbox(): void {
    this.observationSave = cloneBodies(this.bodies);
    this.sandboxSave = cloneBodies(this.bodies);
    this.mode = "sandbox";
    this.gravityScale = 1;
    this.tool = "hand";
    this.userCamera = false;
    const seen = localStorage.getItem("orbitarium-tutorial");
    if (!seen) {
      this.showTutorial = true;
      this.tutorialStep = 0;
    }
    this.buildUI();
  }

  leaveSandbox(): void {
    this.bodies = cloneBodies(this.observationSave);
    this.sph.clear();
    this.mode = "observation";
    this.tool = "hand";
    this.gravityScale = 1;
    this.supernova = null;
    this.xrayOn = false;
    this.buildUI();
  }

  restartSandbox(): void {
    this.bodies = cloneBodies(this.sandboxSave);
    this.sph.clear();
    this.gravityScale = 1;
    this.follow = null;
    this.selected = "earth";
    this.dist = 3.8e9;
    this.camTarget.set(0, 0, 0);
    this.pitch = 0.78;
    this.yaw = 0.85;
    this.supernova = null;
    this.xrayOn = false;
    this.userCamera = false;
    this.clock.paused = false;
    this.tool = "hand";
    this.particleView = false;
    this.buildUI();
  }

  clearAll(): void {
    this.bodies = [];
    this.sph.clear();
    this.selected = null;
    this.follow = null;
    this.supernova = null;
    this.xrayOn = false;
    this.dist = 28000;
    this.camTarget.set(0, 0, 0);
    this.camLook.set(0, 0, 0);
    this.pitch = 0.22;
    this.yaw = 0.7;
    this.userCamera = false;
    this.clock.paused = false;
    this.particleView = false;
  }

  loadScenario(name: string): void {
    this.sph.clear();
    this.gravityScale = 1;
    this.supernova = null;
    this.xrayOn = false;
    this.userCamera = false;
    this.flying = false;
    this.clock.paused = false;
    const earth = catalogById("earth")!;
    const mars = catalogById("mars")!;
    if (name === "slow" || name === "grazing" || name === "fast" || name === "moonbirth") {
      this.bodies = this.impactPair(name);
    } else if (name === "blackhole") {
      const r0 = 780000;
      const rp = 148000;
      const vp = 1000;
      const gm = G * 1.9885e30;
      const vpar = Math.sqrt((2 * gm) / r0);
      const vt = (rp * vp) / r0;
      const vr = -Math.sqrt(Math.max(0, vpar * vpar - vt * vt));
      this.bodies = [
        this.bare("earth", earth, r0, 0, 0, vr, 0, vt),
        {
          id: "bh", nameId: "blackhole", kind: "blackhole", material: "rock", radius: 9000, mass: 1.9885e30,
          x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, tilt: 0, spin: 0, angle: 0, alive: true, particles: false,
          map: "moon.jpg", clouds: false, night: false, rings: false, selectable: true, scar: 0, heat: 1, color: [0, 0, 0],
        },
      ];
    } else if (name === "moonfall") {
      this.bodies = createSolarSystem();
      const moon = this.bodies.find((b) => b.id === "moon")!;
      moon.vx = this.bodies.find((b) => b.id === "earth")!.vx;
      moon.vy = this.bodies.find((b) => b.id === "earth")!.vy;
      moon.vz = this.bodies.find((b) => b.id === "earth")!.vz;
    } else if (name === "intruder") {
      this.bodies = createSolarSystem().filter((b) => ["sun", "saturn", "enceladus", "titan"].includes(b.id));
      const sat = this.bodies.find((b) => b.id === "saturn")!;
      this.bodies.push(this.bare("rogue", catalogById("mars")!, sat.x + 400000, sat.y, sat.z + 20000, sat.vx - 18, sat.vy, sat.vz));
    } else if (name === "doughnut") {
      this.bodies = [];
      const pts = [];
      for (let i = 0; i < 1800; i++) {
        const a = (i / 1800) * Math.PI * 2;
        pts.push({ x: Math.cos(a) * 18000, y: (Math.random() - 0.5) * 800, z: Math.sin(a) * 18000, vx: 0, vy: 0, vz: 0 });
      }
      this.sph.addSwarm({ bodyId: 1, points: pts, massEach: 5.97e24 / 1800, material: "rock" });
      this.sph.upload();
    } else if (name === "jupiter") {
      const j = catalogById("jupiter")!;
      this.bodies = [
        this.bare("jupiter", j, 0, 0, 0, 0, 0, 0),
        this.bare("earth", earth, j.radius * 5, 0, 0, -24, 0, 0),
      ];
    } else if (name === "storm") {
      this.bodies = [this.bare("earth", earth, 0, 0, 0, 0, 0, 0)];
      const pts = [];
      for (let i = 0; i < 400; i++) {
        pts.push({ x: 40000 + Math.random() * 8000, y: (Math.random() - 0.5) * 4000, z: (Math.random() - 0.5) * 4000, vx: -12, vy: 0, vz: 0 });
      }
      this.sph.addSwarm({ bodyId: 2, points: pts, massEach: 1e16, material: "rock" });
      this.sph.upload();
    } else if (name === "twosuns") {
      const sun = catalogById("sun")!;
      this.bodies = [
        this.bare("sun", sun, -8e6, 0, 0, 0, 0, 12),
        this.bare("sun2", sun, 8e6, 0, 0, 0, 0, -12),
        this.bare("earth", earth, 0, 0, 2.2e7, 18, 0, 0),
      ];
      this.bodies[1].id = "sun2";
    } else if (name === "nosun") {
      this.bodies = createSolarSystem().filter((b) => b.kind !== "star");
    }
    this.follow = this.bodies.find((b) => b.id === "earth" || b.id === "jupiter" || b.kind !== "star")?.id ?? this.bodies[0]?.id ?? null;
    this.selected = this.follow;
    const focus = this.bodies.find((b) => b.id === this.follow);
    const other = this.bodies.find((b) => b.id !== focus?.id && b.kind !== "star" && b.alive);
    const sep = focus && other ? Math.hypot(focus.x - other.x, focus.y - other.y, focus.z - other.z) : 0;
    if (name === "blackhole") {
      this.follow = "earth";
      this.selected = "earth";
      this.dist = 180000;
      this.yaw = 1.15;
      this.pitch = 0.22;
    } else {
      this.dist = Math.max((focus?.radius ?? 10000) * 5.2, sep * 1.25);
      this.yaw = 0.9;
      this.pitch = 0.28;
    }
    this.camTarget.set(focus?.x ?? 0, focus?.y ?? 0, focus?.z ?? 0);
    this.camLook.copy(this.camTarget);
    this.scenarioOpen = false;
    this.clock.userPicked = false;
    this.buildUI();
  }

  impactPair(name: string): Body[] {
    const earth = catalogById("earth")!;
    const mars = catalogById("mars")!;
    const sun = catalogById("sun")!;
    const m1 = earth.mass, m2 = mars.mass;
    const rc = earth.radius + mars.radius;
    const mu = G * (m1 + m2);
    const vesc = Math.sqrt((2 * mu) / rc);
    const vc = name === "grazing" ? vesc * 2 : name === "fast" ? vesc * 5 : name === "moonbirth" ? vesc * 2.05 : vesc;
    const angle = name === "grazing" ? (55 * Math.PI) / 180 : name === "moonbirth" ? (52 * Math.PI) / 180 : 0;
    const r0 = earth.radius * 3.4;
    const v0 = Math.sqrt(Math.max(0.2, vc * vc - 2 * mu * (1 / rc - 1 / r0)));
    const bImpact = Math.sin(angle) * rc;
    const sin0 = Math.min(0.92, (bImpact * vc) / Math.max(v0 * r0, 1));
    const y = Math.asin(sin0) * r0;
    const earthBody = this.bare("earth", earth, 0, 0, 0, 0, 0, 0);
    const marsBody = this.bare("mars", mars, r0, y, 0, -v0, 0, 0);
    marsBody.mass = mars.mass;
    marsBody.radius = mars.radius;
    const sunBody = this.bare("sun", sun, -2.4e7, 4e6, 1.6e7, 0, 0, 0);
    return [earthBody, marsBody, sunBody];
  }

  bare(id: string, cat: NonNullable<ReturnType<typeof catalogById>>, x: number, y: number, z: number, vx: number, vy: number, vz: number): Body {
    return {
      id, nameId: cat.id, kind: cat.kind, material: cat.kind === "gas" ? "gas" : "rock",
      radius: cat.radius, mass: cat.mass, x, y, z, vx, vy, vz,
      tilt: (cat.tilt * Math.PI) / 180, spin: 0, angle: 0, alive: true, particles: false,
      map: cat.map, normal: cat.normal, atmosphere: cat.atmosphere, clouds: !!cat.clouds, night: !!cat.night,
      rings: !!cat.rings, selectable: true, scar: 0, heat: 0,
      color: [...(KIND_COLOR[cat.id] ?? [0.62, 0.5, 0.38])] as [number, number, number],
    };
  }

  buildUI(): void {
    const obs = this.mode === "observation";
    uiRoot.innerHTML = `
      <div class="top-left"><button id="overview">${t.overview}</button></div>
      <div class="top-right">
        ${obs ? "" : `<button id="clear">${t.clear}</button><button id="restart">${t.restart}</button><button id="leave">${t.leave}</button>`}
        <div class="seg">
          <button id="scale-exp" class="${this.scale === "exploration" ? "active" : ""}">${t.exploration}</button>
          <button id="scale-prop" class="${this.scale === "proportional" ? "active" : ""}">${t.proportional}</button>
        </div>
      </div>
      <div class="speed-read" id="speed-read"></div>
      <div class="facts" id="facts" hidden></div>
      ${obs ? `
        <div class="bottom-center">
          <div class="obs-bar">
            <span id="rate-label"></span>
            <input id="speed" type="range" min="0" max="100" value="55" />
            <button class="icon-btn" id="play">${this.clock.paused ? "▶" : "❚❚"}</button>
            <button class="primary" id="sandbox">${t.sandbox}</button>
          </div>
        </div>
      ` : `
        <div class="bottom-center">
          <div class="timebar">
            <button id="replay">${t.replay}</button>
            <button class="icon-btn" id="play">${this.clock.paused ? "▶" : "❚❚"}</button>
            <input id="speed" type="range" min="0" max="100" value="55" />
            <button id="scenarios">${t.scenarios}</button>
          </div>
          <div class="hotbar" id="hotbar"></div>
        </div>
        <div class="corner"><button id="tutorial">${t.tutorial}</button></div>
        <div class="tool-panel" id="tool-panel"></div>
        <div class="hint" id="hint"></div>
      `}
      ${this.showTutorial ? `<div class="tutorial"><p>${this.tutorialStep === 0 ? t.tutorial1 : this.tutorialStep === 1 ? t.tutorial2 : t.tutorial3}</p><button id="tut-next">${t.next}</button><button id="tut-skip">${t.skip}</button></div>` : ""}
    `;
    uiRoot.querySelector("#overview")?.addEventListener("click", () => {
      this.follow = null;
      this.selected = null;
      this.flying = false;
      this.dist = 3.6e9;
      this.camTarget.set(0, 0, 0);
      this.camLook.set(0, 0, 0);
      this.yaw = 0.85;
      this.pitch = 0.72;
    });
    uiRoot.querySelector("#scale-exp")?.addEventListener("click", () => { this.scale = "exploration"; this.buildUI(); });
    uiRoot.querySelector("#scale-prop")?.addEventListener("click", () => { this.scale = "proportional"; this.buildUI(); });
    uiRoot.querySelector("#play")?.addEventListener("click", () => { this.clock.paused = !this.clock.paused; this.buildUI(); });
    uiRoot.querySelector("#sandbox")?.addEventListener("click", () => this.enterSandbox());
    uiRoot.querySelector("#leave")?.addEventListener("click", () => this.leaveSandbox());
    uiRoot.querySelector("#restart")?.addEventListener("click", () => this.restartSandbox());
    uiRoot.querySelector("#clear")?.addEventListener("click", () => this.clearAll());
    uiRoot.querySelector("#speed")?.addEventListener("input", (e) => {
      const v = Number((e.target as HTMLInputElement).value);
      const sim = Math.pow(10, v / 18);
      this.clock.setRequested(sim, true);
    });
    uiRoot.querySelector("#replay")?.addEventListener("click", () => this.toggleReplay());
    uiRoot.querySelector("#scenarios")?.addEventListener("click", () => { this.scenarioOpen = !this.scenarioOpen; this.buildUI(); });
    uiRoot.querySelector("#tutorial")?.addEventListener("click", () => { this.showTutorial = true; this.tutorialStep = 0; this.buildUI(); });
    uiRoot.querySelector("#tut-next")?.addEventListener("click", () => {
      this.tutorialStep++;
      if (this.tutorialStep > 2) { this.showTutorial = false; localStorage.setItem("orbitarium-tutorial", "1"); }
      this.buildUI();
    });
    uiRoot.querySelector("#tut-skip")?.addEventListener("click", () => {
      this.showTutorial = false;
      localStorage.setItem("orbitarium-tutorial", "1");
      this.buildUI();
    });

    if (!obs) {
      const hot = uiRoot.querySelector("#hotbar")!;
      TOOLS.forEach((tool, i) => {
        if (i > 0 && tool.group !== TOOLS[i - 1].group) {
          const gap = document.createElement("div");
          gap.className = "group-gap";
          hot.appendChild(gap);
        }
        const btn = document.createElement("button");
        btn.className = `tool ${this.tool === tool.id ? "active" : ""}`;
        btn.title = TOOL_HINT[tool.id];
        btn.innerHTML = `<span>${icon(tool.id)}</span><span>${labelOf(tool.id)}</span>`;
        btn.addEventListener("click", () => { this.tool = tool.id; this.buildUI(); });
        hot.appendChild(btn);
      });
      this.renderToolPanel();
      if (this.scenarioOpen) this.renderScenarios();
    }
  }

  renderToolPanel(): void {
    const panel = uiRoot.querySelector("#tool-panel");
    if (!panel) return;
    panel.innerHTML = `<h3>${labelOf(this.tool)}</h3><p>${TOOL_HINT[this.tool]}</p>${this.toolSettings()}`;
    panel.querySelectorAll("[data-set]").forEach((el) => {
      el.addEventListener("input", () => this.readSettings());
      el.addEventListener("click", () => this.readSettings());
    });
    const hint = uiRoot.querySelector("#hint");
    if (hint) hint.textContent = TOOL_HINT[this.tool];
  }

  toolSettings(): string {
    if (this.tool === "launch") {
      return `<label>${t.projectile}<span>${this.launchProj}</span></label>
        <div class="pills">${["vesta", "moon", "mars", "earth", "jupiter"].map((id) => `<button data-set data-proj="${id}" class="${this.launchProj === id ? "active" : ""}">${bodyCopy[id]?.name ?? id}</button>`).join("")}</div>
        <label>${t.speed}<span>${this.launchSpeed.toFixed(1)} km/s</span></label>
        <input data-set id="set-speed" type="range" min="5" max="70" step="0.5" value="${this.launchSpeed}" />
        <label>${t.impact}<span>${this.launchImpact.toFixed(2)}</span></label>
        <input data-set id="set-impact" type="range" min="0" max="1" step="0.01" value="${this.launchImpact}" />`;
    }
    if (this.tool === "bodies") {
      const ids = CATALOG.map((c) => c.id);
      return `<div class="pills">${ids.map((id) => `<button data-set data-body="${id}" class="${this.bodyPick === id ? "active" : ""}">${bodyCopy[id]?.name ?? id}</button>`).join("")}<button data-set data-body="system">${t.whole}</button></div>
        <label><input data-set id="set-orbit" type="checkbox" ${this.bodyOrbit ? "checked" : ""}/> ${t.orbit}</label>`;
    }
    if (this.tool === "ring") return `<div class="pills"><button data-set data-ring="ice" class="${this.ringMat === "ice" ? "active" : ""}">${t.ice}</button><button data-set data-ring="rock">${t.rock}</button></div>`;
    if (this.tool === "slice") return `<label>${t.push}<span>${this.slicePush.toFixed(2)}</span></label><input data-set id="set-push" type="range" min="0" max="1" step="0.01" value="${this.slicePush}" />`;
    if (this.tool === "bomb") return `<div class="pills"><button data-set data-core="0" class="${!this.bombCore ? "active" : ""}">${t.surface}</button><button data-set data-core="1">${t.core}</button></div>`;
    if (this.tool === "blackhole") return `<label>${t.mass}<span>${(this.bhMass / 1.9885e30).toFixed(2)} M☉</span></label><input data-set id="set-bh" type="range" min="-2" max="1.2" step="0.05" value="${Math.log10(this.bhMass / 1.9885e30)}" />`;
    if (this.tool === "mass") return `<label>${t.mass}<span>${this.massMul.toFixed(2)}</span></label><input data-set id="set-mass" type="range" min="0.2" max="4" step="0.05" value="${this.massMul}" /><label>${t.size}<span>${this.sizeMul.toFixed(2)}</span></label><input data-set id="set-size" type="range" min="0.4" max="2.5" step="0.05" value="${this.sizeMul}" />`;
    if (this.tool === "material") return `<div class="pills">${(["rock", "iron", "ice", "lava", "gas"] as Material[]).map((m) => `<button data-set data-mat="${m}" class="${this.materialPick === m ? "active" : ""}">${t[m]}</button>`).join("")}</div>`;
    if (this.tool === "gravity") return `<label>${t.gravity}<span>${this.gravityScale.toFixed(2)}</span></label><input data-set id="set-grav" type="range" min="0" max="10" step="0.1" value="${this.gravityScale}" /><button data-set id="grav-reset">1</button>`;
    if (this.tool === "antimatter") return `<label>${t.size}<span>${this.amSize}</span></label><input data-set id="set-am" type="range" min="20" max="400" value="${this.amSize}" />`;
    if (this.tool === "sculpt") return `<button data-set id="sculpt-release">${t.release}</button>`;
    return "";
  }

  readSettings(): void {
    const speed = uiRoot.querySelector("#set-speed") as HTMLInputElement | null;
    if (speed) this.launchSpeed = Number(speed.value);
    const impact = uiRoot.querySelector("#set-impact") as HTMLInputElement | null;
    if (impact) this.launchImpact = Number(impact.value);
    uiRoot.querySelectorAll("[data-proj]").forEach((el) => el.addEventListener("click", () => { this.launchProj = (el as HTMLElement).dataset.proj!; this.renderToolPanel(); }));
    uiRoot.querySelectorAll("[data-body]").forEach((el) => el.addEventListener("click", () => { this.bodyPick = (el as HTMLElement).dataset.body!; this.renderToolPanel(); }));
    const orbit = uiRoot.querySelector("#set-orbit") as HTMLInputElement | null;
    if (orbit) this.bodyOrbit = orbit.checked;
    const push = uiRoot.querySelector("#set-push") as HTMLInputElement | null;
    if (push) this.slicePush = Number(push.value);
    const bh = uiRoot.querySelector("#set-bh") as HTMLInputElement | null;
    if (bh) this.bhMass = 1.9885e30 * Math.pow(10, Number(bh.value));
    const mass = uiRoot.querySelector("#set-mass") as HTMLInputElement | null;
    if (mass) this.massMul = Number(mass.value);
    const size = uiRoot.querySelector("#set-size") as HTMLInputElement | null;
    if (size) this.sizeMul = Number(size.value);
    const grav = uiRoot.querySelector("#set-grav") as HTMLInputElement | null;
    if (grav) this.gravityScale = Number(grav.value);
    const am = uiRoot.querySelector("#set-am") as HTMLInputElement | null;
    if (am) this.amSize = Number(am.value);
    uiRoot.querySelector("#grav-reset")?.addEventListener("click", () => { this.gravityScale = 1; this.renderToolPanel(); });
    uiRoot.querySelector("#sculpt-release")?.addEventListener("click", () => { this.clock.paused = false; });
  }

  renderScenarios(): void {
    const panel = uiRoot.querySelector("#tool-panel")!;
    const items: [string, string][] = [
      ["slow", lang === "pt" ? "Encontro lento" : "Slow encounter"],
      ["grazing", lang === "pt" ? "Golpe de raspão" : "Grazing blow"],
      ["fast", lang === "pt" ? "Frontal rápido" : "Fast head-on"],
      ["moonbirth", lang === "pt" ? "Nascimento da Lua" : "Birth of the Moon"],
      ["blackhole", lang === "pt" ? "Planeta e buraco negro" : "Planet and black hole"],
      ["moonfall", lang === "pt" ? "A Lua cai" : "The Moon falls"],
      ["intruder", lang === "pt" ? "O intruso" : "The intruder"],
      ["doughnut", lang === "pt" ? "Mundo rosca" : "Doughnut world"],
      ["jupiter", lang === "pt" ? "Terra encontra Júpiter" : "Earth meets Jupiter"],
      ["storm", lang === "pt" ? "Tempestade de asteroides" : "Asteroid storm"],
      ["twosuns", lang === "pt" ? "Dois sóis" : "Two suns"],
      ["nosun", lang === "pt" ? "O Sol se foi" : "The Sun is gone"],
    ];
    panel.innerHTML = `<h3>${t.scenarios}</h3><div class="pills">${items.map(([id, name]) => `<button data-sc="${id}">${name}</button>`).join("")}</div>`;
    panel.querySelectorAll("[data-sc]").forEach((el) => el.addEventListener("click", () => this.loadScenario((el as HTMLElement).dataset.sc!)));
  }

  refreshUI(): void {
    const rate = uiRoot.querySelector("#speed-read");
    if (rate) {
      const shown = formatRate(this.clock.achieved || this.clock.requested);
      let liveN = 0;
      if (this.particleView) {
        for (let i = 0; i < this.sph.count; i++) if (this.sph.particles[i * PARTICLE_STRIDE + 3] > 0) liveN++;
      }
      rate.textContent = `${shown}${this.particleView ? ` · ${liveN} ${t.particles} · ${this.fps.toFixed(0)} ${t.fps}` : ""}`;
    }
    const facts = uiRoot.querySelector("#facts") as HTMLElement | null;
    const body = this.bodies.find((b) => b.id === this.selected && b.alive);
    if (facts) {
      if (!body || this.mode === "sandbox" && this.tool !== "hand") {
        facts.hidden = true;
      } else if (this.opening) {
        facts.hidden = true;
      } else {
        const copy = bodyCopy[body.nameId] ?? { name: body.nameId, line: "", facts: [] as [string, string][] };
        facts.hidden = false;
        facts.innerHTML = `<h2>${copy.name}</h2><p>${copy.line}</p>${copy.facts.map(([k, v]) => `<div class="row"><span>${k}</span><span>${v}</span></div>`).join("")}`;
      }
    }
    const play = uiRoot.querySelector("#play");
    if (play) play.textContent = this.clock.paused ? "▶" : "❚❚";
  }

  recordReplay(): void {
    if (this.replay || this.mode !== "sandbox" || this.clock.paused) return;
    const bodyN = this.bodies.length;
    const snap = new Float32Array(5 + bodyN * 8 + this.sph.count * 8);
    snap[0] = bodyN;
    snap[1] = this.sph.count;
    snap[2] = this.sph.origin.x;
    snap[3] = this.sph.origin.y;
    snap[4] = this.sph.origin.z;
    this.bodies.forEach((b, i) => {
      const o = 5 + i * 8;
      snap[o] = b.x; snap[o + 1] = b.y; snap[o + 2] = b.z;
      snap[o + 3] = b.vx; snap[o + 4] = b.vy; snap[o + 5] = b.vz;
      snap[o + 6] = b.alive ? 1 : 0;
      snap[o + 7] = b.particles ? 1 : 0;
    });
    const base = 5 + bodyN * 8;
    for (let i = 0; i < this.sph.count; i++) {
      const s = i * PARTICLE_STRIDE;
      const d = base + i * 8;
      snap[d] = this.sph.particles[s];
      snap[d + 1] = this.sph.particles[s + 1];
      snap[d + 2] = this.sph.particles[s + 2];
      snap[d + 3] = this.sph.particles[s + 7];
      snap[d + 4] = this.sph.particles[s + 10];
      snap[d + 5] = this.sph.particles[s + 3];
    }
    this.replayBuf.push(snap);
    if (this.replayBuf.length > 360) this.replayBuf.shift();
  }

  playReplay(dt: number): void {
    if (!this.replay) return;
    this.replay.i += dt * 18;
    const frame = this.replay.frames[Math.min(this.replay.frames.length - 1, Math.floor(this.replay.i))];
    if (!frame) return;
    const bodyN = frame[0] | 0;
    for (let i = 0; i < Math.min(bodyN, this.bodies.length); i++) {
      const o = 5 + i * 8;
      const b = this.bodies[i];
      b.x = frame[o]; b.y = frame[o + 1]; b.z = frame[o + 2];
    }
    const count = frame[1] | 0;
    const base = 5 + bodyN * 8;
    this.sph.count = count;
    this.sph.origin.x = frame[2];
    this.sph.origin.y = frame[3];
    this.sph.origin.z = frame[4];
    for (let i = 0; i < count; i++) {
      const s = i * PARTICLE_STRIDE;
      const d = base + i * 8;
      this.sph.particles[s] = frame[d];
      this.sph.particles[s + 1] = frame[d + 1];
      this.sph.particles[s + 2] = frame[d + 2];
      this.sph.particles[s + 7] = frame[d + 3];
      this.sph.particles[s + 10] = frame[d + 4];
      this.sph.particles[s + 3] = frame[d + 5];
    }
    if (this.replay.i >= this.replay.frames.length) this.replay.i = this.replay.frames.length - 1;
  }

  toggleReplay(): void {
    if (this.replay) {
      this.replay = null;
      return;
    }
    this.replay = { frames: this.replayBuf.slice(), i: 0 };
    this.clock.paused = true;
  }
}

function labelOf(id: ToolId): string {
  const map: Record<ToolId, string> = {
    hand: t.hand, launch: t.launch, pull: t.pull, spin: t.spin, bodies: t.bodies, swarm: t.swarm, ring: t.ring, sculpt: t.sculpt,
    laser: t.laser, slice: t.slice, bomb: t.bomb, blackhole: t.blackhole, mass: t.massTool, heat: t.heat, material: t.material, clone: t.clone,
    gravity: t.gravity, supernova: t.supernova, antimatter: t.antimatter, xray: t.xray,
  };
  return map[id];
}

function icon(id: ToolId): string {
  const paths: Record<ToolId, string> = {
    hand: `<path d="M8 11V7a1.5 1.5 0 0 1 3 0v4M11 11V6a1.5 1.5 0 0 1 3 0v5M14 11V8a1.5 1.5 0 0 1 3 0v6c0 3-2 5-5 5H10c-2 0-4-2-4-4v-3a1.5 1.5 0 0 1 3 0"/>`,
    launch: `<path d="M4 16l8-8 3 3-8 8H4v-3zM14 6l4 4"/>`,
    pull: `<path d="M12 4v10M8 10l4 4 4-4M6 19h12"/>`,
    spin: `<path d="M7 8a6 6 0 1 1-1 6"/><path d="M7 8V4M7 8h4"/>`,
    bodies: `<circle cx="12" cy="12" r="6"/><path d="M12 8v8M8 12h8"/>`,
    swarm: `<circle cx="8" cy="9" r="1.4"/><circle cx="14" cy="8" r="1.2"/><circle cx="11" cy="14" r="1.5"/><circle cx="16" cy="13" r="1.1"/>`,
    ring: `<ellipse cx="12" cy="12" rx="8" ry="3.2"/><circle cx="12" cy="12" r="2.2"/>`,
    sculpt: `<path d="M5 16c3-8 11-8 14 0"/><circle cx="12" cy="9" r="2"/>`,
    laser: `<path d="M4 12h10"/><path d="M14 9l6 3-6 3"/>`,
    slice: `<path d="M5 18L19 6"/><circle cx="12" cy="12" r="6"/>`,
    bomb: `<circle cx="12" cy="13" r="5"/><path d="M12 8V5M15 6l2-2"/>`,
    blackhole: `<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="8" ry="3"/>`,
    mass: `<path d="M6 16h12M8 16V9h8v7"/><path d="M12 9V6"/>`,
    heat: `<path d="M12 19c3 0 5-2 5-5 0-4-5-5-5-9-1 3-5 5-5 9 0 3 2 5 5 5z"/>`,
    material: `<path d="M5 8l7-4 7 4-7 4-7-4z"/><path d="M5 12l7 4 7-4"/>`,
    clone: `<rect x="8" y="8" width="9" height="9" rx="1.5"/><rect x="5" y="5" width="9" height="9" rx="1.5"/>`,
    gravity: `<path d="M12 4v12"/><path d="M8 12l4 4 4-4"/><path d="M6 20h12"/>`,
    supernova: `<circle cx="12" cy="12" r="2.4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>`,
    antimatter: `<circle cx="12" cy="12" r="7"/><path d="M8 12h8"/>`,
    xray: `<circle cx="12" cy="12" r="7"/><path d="M12 5v14"/>`,
  };
  return `<svg viewBox="0 0 24 24">${paths[id]}</svg>`;
}

boot().catch((err) => {
  console.error(err);
  showGpuMissing();
});
