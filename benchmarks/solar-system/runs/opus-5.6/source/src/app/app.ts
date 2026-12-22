// The application: owns the world, the clock, the camera and the picture, and advances them together.
import { FrameTimer, type Gpu } from '../gpu/kit.ts';
import type { Effects } from '../render/effects.ts';
import type { Extras } from '../render/extras.ts';
import type { HolePass } from '../render/hole.ts';
import type { MatterRenderer, MatterView } from '../render/matter.ts';
import type { RingRenderer } from '../render/rings.ts';
import type { Domain, Matter } from '../sim/matter.ts';
import type { Recorder } from '../sim/record.ts';
import type { Rings } from '../sim/rings.ts';
import { type Line, Renderer } from '../render/renderer.ts';
import { type V3, add, clamp, dist, dot, len, mul, smooth, sub } from '../math.ts';
import { NBody } from '../sim/nbody.ts';
import type { Ui } from '../ui/ui.ts';
import { CameraRig } from './camera.ts';
import { Clock } from './clock.ts';
import { Input } from './input.ts';
import { Opening } from './opening.ts';
import { Places } from './places.ts';
import { Sandbox } from './sandbox.ts';
import { orbitLines } from './orbits.ts';
import { type Cluster, ScaleMap } from './scale.ts';
import { type Assembled, SceneBuilder } from './scene.ts';
import { type Body, World } from './world.ts';

/** 22 December 2026, 02:00 UT: dawn is about to break east of Europe, and comet Encke is on its way to the Sun. */
export const START_JD = 2461396.583333;

export class App {
  world = World.solarSystem(START_JD);
  scale = new ScaleMap();
  cam = new CameraRig(() => this.world, this.scale);
  scene = new SceneBuilder(() => this.world, this.scale);
  clock = new Clock();
  nbody = new NBody();
  input: Input;
  ui!: Ui;
  opening: Opening | null = null;
  real = 0; dpr = 1; fps = 60;
  exploring = true;
  selected: number | null = null;
  camPos: V3 = [0, 0, 0];
  lines: Line[] = [];
  private last = 0; private running = false; readonly frameTimer: FrameTimer;

  readonly places: Places;

  sandbox: Sandbox | null = null;
  /** P: only the simulated particles */
  dots = false;

  constructor(readonly gpu: Gpu, readonly renderer: Renderer, readonly extras: Extras, readonly matter: Matter, readonly matterView: MatterRenderer, readonly fx: Effects, readonly holes: HolePass, readonly rings: Rings, readonly ringView: RingRenderer, readonly recorder: Recorder, readonly canvas: HTMLCanvasElement) {
    this.places = new Places(extras, this.scale); this.frameTimer = new FrameTimer(gpu.device, gpu.hasTimestamps);
    this.cam.anchor = this.cam.overviewAnchor();
    this.scale.update(this.world.bodies, this.world.origin, this.cam.anchor, this.cam.offset, [], 1);
    this.input = new Input(this, canvas);
    this.input.onKey = (c) => this.key(c);
  }

  // ---------------------------------------------------------------- what the person can do
  togglePause() { this.clock.paused = !this.clock.paused; }
  setScale(exploring: boolean) { if (this.exploring === exploring) return; this.exploring = exploring; this.cam.proportional = !exploring; if (this.cam.isOverview) this.cam.flyOverview(2.2); }
  overview() { this.selected = null; this.cam.flyOverview(); }
  visit(b: Body) { this.opening?.end(false); this.selected = b.uid; this.cam.flyTo(b); }
  click(x: number, y: number) { if (this.opening?.active) { this.opening.end(true); return; } if (this.sandbox) { if (!this.pick(x, y)) this.selected = null; return; } const b = this.pick(x, y); if (b) this.visit(b); else if (this.cam.mode === 'free') this.selected = null; }
  key(code: string): boolean {
    if (this.opening?.active) { this.opening.end(true); return true; } if (this.sandbox && this.ui.sandbox.key(code)) return true;
    switch (code) {
      case 'Space': this.togglePause(); return true;
      case 'Escape': if (this.cam.mode === 'flight') this.cam.interrupt(); return true;
      case 'KeyO': case 'Home': this.overview(); return true;
      case 'KeyH': this.ui.toggleHidden(); return true;
      default: return false;
    }
  }

  /** Where a body is on screen, in CSS pixels, with its apparent radius. */
  project(b: Body): { x: number; y: number; r: number; depth: number; front: boolean } {
    const d = this.scale.drawn.get(b); if (!d) return { x: -1e5, y: -1e5, r: 0, depth: Infinity, front: false };
    return this.projectPoint(sub(d.x, this.camPos), d.R);
  }
  projectPoint(v: V3, R = 0) {
    const z = dot(v, this.cam.fwd), H = innerHeight, f = H / 2 / Math.tan(this.cam.fov / 2), D = len(v);
    if (z <= 1e-9) return { x: -1e5, y: -1e5, r: 0, depth: D, front: false };
    return { x: innerWidth / 2 + (dot(v, this.cam.right) / z) * f, y: H / 2 - (dot(v, this.cam.upv) / z) * f, r: R > 0 ? (R / Math.max(D, 1e-9)) * f : 0, depth: D, front: true };
  }
  /** Direction from the camera through a screen position. */
  ray(x: number, y: number): V3 {
    const f = innerHeight / 2 / Math.tan(this.cam.fov / 2), a = (x - innerWidth / 2) / f, b = -(y - innerHeight / 2) / f, { right: r, upv: u, fwd: w } = this.cam, v: V3 = [w[0] + r[0] * a + u[0] * b, w[1] + r[1] * a + u[1] * b, w[2] + r[2] * a + u[2] * b], l = len(v); return [v[0] / l, v[1] / l, v[2] / l];
  }
  /** The body under a screen position; small ones have a generous area. */
  pick(x: number, y: number, slack = 16): Body | undefined {
    let best: Body | undefined, bs = Infinity;
    for (const b of this.world.bodies) { if (!b.alive || b.leaving || b.presence < 0.3) continue; const p = this.project(b); if (!p.front) continue; const d = Math.hypot(p.x - x, p.y - y), over = d - p.r; if (over > slack) continue; const s = over <= 0 ? p.depth * 1e-12 - 1e3 / (1 + p.depth * 1e-9) : over + 1; const k = over <= 0 ? -1 / p.depth : s; if (k < bs) { bs = k; best = b; } }
    return best;
  }

  // ---------------------------------------------------------------- the loop
  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.round(this.canvas.clientWidth * this.dpr)), h = Math.max(240, Math.round(this.canvas.clientHeight * this.dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    this.renderer.resize(w, h);
  }
  /** The next frame is booked before this one runs, so that one that goes wrong is not the last. */
  start() { this.running = true; this.last = performance.now(); const tick = (now: number) => { if (!this.running) return; requestAnimationFrame(tick); this.frame(now); }; requestAnimationFrame(tick); }
  stop() { this.running = false; }

  frame(now: number) {
    const dt = clamp((now - this.last) / 1000, 0.0005, 0.1); this.last = now; this.real += dt; this.fps += (1 / dt - this.fps) * 0.05;
    this.resize();
    const past = this.sandbox?.replay.active ?? false; if (past) { /* the clock waits */ } else if (!this.opening?.active) this.clock.update(dt, this.scale.s); else this.clock.rate = this.opening.t > 7 ? this.clock.rate * Math.exp(dt * 1.2) : 90;
    const enc = this.gpu.device.createCommandEncoder(), sb = this.sandbox, want = past ? 0 : this.clock.step(dt); let done = 0; this.frameTimer.begin(enc);
    if (sb && past) sb.replay.play(enc, dt); else if (sb) done = sb.advance(enc, want, dt); else if (want > 0) { done = this.nbody.advance(this.world.bodies, want); this.world.time += done; this.world.spin(done); }
    if (want > 0) this.clock.report(dt, done);
    this.scale.mode += ((this.exploring ? 1 : 0) - this.scale.mode) * (1 - Math.exp(-dt * 3.2)); if (Math.abs(this.scale.mode - (this.exploring ? 1 : 0)) < 1e-4) this.scale.mode = this.exploring ? 1 : 0;
    this.opening?.update(dt);
    this.cam.update(dt); let close: Cluster[] = [];
    this.camPos = this.scale.update(this.world.bodies, this.world.origin, this.cam.anchor, this.cam.offset, (close = past ? sb!.replay.clusters : (sb?.clusters(dt) ?? [])), dt).cam; if (sb && !past) sb.replay.note(enc, dt, done, close);
    this.fx.clear(); this.holes.holes = []; this.ui.sandbox.frame(dt); // tools see the bodies exactly where this frame shows them
    const basis = { right: this.cam.right, up: this.cam.upv, fwd: this.cam.fwd }, px = (2 * Math.tan(this.cam.fov / 2)) / this.renderer.height;
    this.scene.glow.clear(); if (sb) for (const D of sb.matter.domains) for (const t of D.bodies) this.scene.glow.set(t.body, Math.min(1, t.glow / 900) * (this.world.bodies.some((b) => b.kind === 'blackhole' && b.alive && dist(b.pos, t.body.pos) < 40 * t.R) ? 1.25 : 0.55)); // what falls into a black hole outshines everything
    this.scene.embers = (sb?.matter.domains ?? []).filter((D) => D.free && D.clumps.length).map((D) => { const p = this.beside(D, D.near), m = D.clumps.reduce((a, c) => a + c.m, 0), c = D.clumps.reduce<V3>((a, x) => [a[0] + (x.x * x.m) / m, a[1] + (x.y * x.m) / m, a[2] + (x.z * x.m) / m], [0, 0, 0]), r = Math.sqrt(D.clumps.reduce((a, x) => a + x.m * ((x.x - c[0]) ** 2 + (x.y - c[1]) ** 2 + (x.z - c[2]) ** 2), 0) / m); return { c: add(p.off, mul(sub(c, D.org), p.k)), R: Math.max(r, D.scale) * p.k, L: D.near?.kind === 'blackhole' ? 30 : 19 }; }); for (const A of sb?.matter.adrift ?? []) if (A.spread) { const p = this.beside(A, A.near); this.scene.embers.push({ c: p.off, R: A.spread * p.k, L: 19 }); }
    this.scene.half = Math.tan(this.cam.fov / 2); const s = this.scene.build(this.camPos, basis, px, done, dt), E = this.scene.exposure;
    { const i = this.cam.anchor ? s.owner.indexOf(this.cam.anchor) : -1, near = i >= 0 && s.bodies[i].R / Math.max(len(s.bodies[i].center), 1e-9) > 0.05; this.clock.eclipse += ((near ? 1 - s.bodies[i].sunlit : 0) - this.clock.eclipse) * Math.min(1, dt * 3); }
    this.places.update(this.world, this.camPos, px, s.bodies, s.owner, basis.fwd, this.scale.mode);
    if (this.places.ringBody) { const i = s.owner.indexOf(this.places.ringBody), r = s.bodies[i]?.ring; if (r) r.open = this.places.open; }
    this.lines = orbitLines(this.world, this.scale, this.camPos, this.nbody.gravity, this.selected === null ? null : (this.world.byUid(this.selected) ?? null));
    if (sb) { this.lines.push(...this.ui.sandbox.lines); sb.things.draw(s.bodies, s.owner, this.places.arcs, px); this.openStar(s); this.ringScene(s, sb); this.matterView.prepare(enc, this.matterScene(s, sb)); }
    this.renderer.render(enc, {
      view: { ...basis, fov: this.cam.fov, time: this.real, exposure: E, warp: this.clock.rate > 40000 ? Math.max(0, 1 - Math.log(this.clock.rate / 40000)) : 1, starGain: 0.9 * Math.pow(Math.min(E, 3), 0.42), flow: (this.world.time / 70) % 1, swirl: (this.world.time / 900) % 1000, bloom: 0.055, ambient: 1 + 13 * this.scale.w },
      bodies: s.bodies, glares: s.glares, arcs: this.places.arcs, lines: this.lines, only: sb && this.dots ? (p) => { this.ringView.drawDots(p); this.matterView.drawDots(p); } : undefined,
    });
    // without a timer on the card, the pace of the frames themselves has to tell
    const timed = this.frameTimer.end(enc, (ms) => { if (!past) sb?.matter.afford(ms); }); this.gpu.device.queue.submit([enc.finish()]); timed(); if (!this.frameTimer.works && !past) sb?.matter.afford(dt > 0.0185 ? 16 : 11); if (!past) sb?.after();
    this.ui.update(dt);
  }

  /** A star has no particles: opened, it shows a drawn section, and its glare steps aside. */
  private openStar(s: Assembled) {
    const x = this.ui.sandbox.star(); this.renderer.clip = x?.plane ?? null; this.fx.star = null; if (!x) return; const i = s.owner.indexOf(x.body), B = s.bodies[i]; if (!B) return; B.flag = 1; this.fx.star = { at: B.center, R: B.R, plane: x.plane, tint: [B.tint[0], B.tint[1], B.tint[2]], power: B.temperature }; const near = s.glares.find((g) => len(sub(g.center, B.center)) < B.R * 0.01); if (near) near.color = mul(near.color, 1 - 0.93 * x.open);
  }
  /** Rings know their table of grains; loose grains are drawn where their planet is drawn. */
  private ringScene(s: Assembled, sb: Sandbox) {
    const { scale, camPos: cam, rings, world } = this, index = (b: Body | null) => (b ? s.owner.indexOf(b) : -1); for (const r of rings.sets) { const i = index(r.host); if (i >= 0) { s.bodies[i].ringSet = r.index + 1; s.bodies[i].ringLost = Math.max(0, 1 - r.calm - r.tidy); /* a ring that has come loose still casts its shadow */ } }
    const B = rings.belt, star = world.stars().sort((a, b) => b.lum - a.lum)[0], e = this.scale.mode;
    this.ringView.prepare((r) => {
      const i = index(r.host), L = i >= 0 ? s.bodies[i].lights[0] : undefined, light: V3 = L?.dir ?? [0, 0, 1], color: V3 = L?.color ?? [0.4, 0.4, 0.4], strength = r.host?.ring?.strength ?? 1; if (r.domain && sb.matter.domains.includes(r.domain)) { const p = this.placeDomain(r.domain); return { at: p.off, k: p.k, light, color, strength }; }
      const d = r.host && scale.drawn.get(r.host); return d ? { at: sub(d.x, cam), k: d.k, light, color, strength } : { at: sub(scale.base(r.frame.pos, world.origin), cam), k: 1, light, color, strength };
    }, B ? { cam, host: sub(B.frame.pos, world.origin), w: scale.w, sun: star ? sub(star.pos, B.frame.pos) : [0, 0, 0], bright: ((0.115 * (0.30 + 0.70 * e) * smooth(0.0, 0.4, Math.max(scale.w, 1 - e)) + 0.03) * Math.min(1, Math.pow(this.renderer.height / 1080, 1.6))) * (star ? 1 : 0.35), px: Math.max(0.8, this.renderer.height / 1080) } : null);
  }
  /** Gas from a star is drawn in the star's own proportions. */
  private beside(o: { org: V3 }, n: Body | null | undefined) { const d = n && this.scale.drawn.get(n); return n && d ? { off: add(sub(d.x, this.camPos), mul(sub(o.org, n.pos), d.k)), k: d.k } : { off: sub(this.scale.base(o.org, this.world.origin), this.camPos), k: 1 }; }
  private placeDomain(o: Domain) { const t = o.bodies[0], d = t && this.scale.drawn.get(t.body); if (!t || !d) return this.beside(o, o.near); return { off: sub(sub(d.x, this.camPos), mul(t.c, d.k)), k: d.k }; }
  /** What the matter needs to be drawn consistently with the whole bodies around it. */
  private matterScene(s: Assembled, sb: Sandbox): MatterView {
    const { scale, camPos: cam } = this, M = sb.matter, index = (b: Body | undefined | null) => (b ? s.owner.indexOf(b) : -1);
    let main = -1, near = Infinity; const all = [...M.domains.map((D) => D.bodies[0]?.body ?? D.near), ...M.resting.map((r) => r.body), ...M.adrift.map((a) => a.near)]; for (const b of all) { const i = index(b); if (i < 0) continue; const d = len(s.bodies[i].center) / s.bodies[i].R; if (d < near) { near = d; main = i; } }
    const B = main >= 0 ? s.bodies[main] : undefined, L = B?.lights[0], round = (i: number) => M.tracked(s.owner[i])?.round ?? 1, shades = s.bodies.map((x, i) => ({ x, k: i < s.owner.length ? round(i) : 0 })).filter(({ x, k }) => x.type === 'planet' && k > 0.02 && s.owner[s.bodies.indexOf(x)]?.kind !== 'blackhole' && (!B || len(sub(x.center, B.center)) < 400 * B.R)).sort((a, b) => b.x.R - a.x.R).slice(0, 12).map(({ x, k }) => ({ c: x.center, r: x.R * 0.94 * Math.cbrt(k) }));
    const hot = M.domains.flatMap((D) => D.bodies.map((t) => ({ D, t }))).sort((a, b) => b.t.glow - a.t.glow)[0], hd = hot && scale.drawn.get(hot.t.body), power = hot && hot.t.glow > 0 ? Math.min(1, hot.t.glow / 260) : 0;
    return {
      cam, bodies: s.bodies, dots: this.dots, plane: this.ui.sandbox.plane(), cut: (o) => this.ui.sandbox.opens(o), light: { dir: L?.dir ?? [0, 0, 1], ang: Math.max(L?.ang ?? 0.01, 0.004), color: L?.color ?? [0, 0, 0] }, ambient: 0, home: { at: B?.center ?? [0, 0, 0], r: B?.R ?? 1 }, shades, sink: B ? B.R * 0.02 : 0,
      glow: hd && hot ? { at: add(sub(hd.x, cam), mul(hot.t.hot, hd.k)), r: hd.R, color: mul([1.0, 0.42, 0.14], 0.55 * power) } : { at: [0, 0, 0], r: 1, color: [0, 0, 0] },
      place: (o) => {
        if ('body' in o) { const d = scale.drawn.get(o.body); return { off: d ? sub(d.x, cam) : [0, 0, 1e9], k: d?.k ?? 1, q: o.body.q, v: [0, 0, 0], warm: M.coolingOf(o), body: index(o.body) }; }
        if ('pieces' in o) { const t = o.bodies[0], d = t && scale.drawn.get(t.body); if (!t || !d) return { ...this.beside(o, o.near), q: [0, 0, 0, 1], v: [0, 0, 0], warm: 1, body: -1 }; return { off: sub(sub(d.x, cam), mul(t.c, d.k)), k: d.k, q: [0, 0, 0, 1], v: t.v, warm: 1, body: index(t.body) }; }
        const n = o.near as Body | null, d = n && scale.drawn.get(n); return n && d ? { off: add(sub(d.x, cam), mul(sub(o.org, n.pos), d.k)), k: d.k, q: [0, 0, 0, 1], v: [0, 0, 0], warm: 1, body: index(n), fade: o.fade } : { off: sub(scale.base(o.org, this.world.origin), cam), k: 1, q: [0, 0, 0, 1], v: [0, 0, 0], warm: 1, body: -1, fade: o.fade };
      },
    };
  }
  /** The same system, copied; the picture does not change by a pixel. */
  enterSandbox() { if (this.sandbox) return; this.opening?.end(true); this.sandbox = new Sandbox(this, this.matter); this.cam.bottomClear = 11.8; if (this.cam.isOverview && this.cam.mode === 'orbit') this.cam.auto = this.cam.overviewDistance(Math.atan2(this.cam.offset[1], this.cam.offset[0])); this.ui.sandbox.open(this.sandbox); }
  leaveSandbox() { const sb = this.sandbox; if (!sb) return; this.ui.sandbox.shut(); this.sandbox = null; this.dots = false; this.input.left = null; this.canvas.style.cursor = ''; this.fx.clear(); this.holes.holes = []; this.cam.bottomClear = 8.2; sb.leave(); }
}
