// One frame loop that advances the clock, moves the scene (by ephemeris in the
// observatory, by gravity and particles in the sandbox), places bodies and camera,
// draws, and keeps names and controls up to date.

import { type V3, add, sub, mul, len, dist, norm, cross, dot, smoothstep, clamp } from './core/math';
import { World, type Body } from './world/world';
import { Clock } from './world/clock';
import { toSimTime } from './world/ephemeris';
import { ScaleSystem } from './view/scale';
import { CameraRig, FOV_Y, OVERVIEW_EXPLORE, anglesOf } from './view/camera';
import { OrbitLines } from './view/orbits';
import { Opening, openingTime } from './view/opening';
import { Labels, pick, type Projection, type Box } from './view/labels';
import { Hud } from './ui/hud';
import { Toolbar } from './ui/toolbar';
import { Overlay } from './ui/overlay';
import { lang } from './ui/i18n';
import type { Renderer } from './gfx/renderer';
import { SpriteBatch } from './gfx/sprites';
import { Sandbox, type Encounter, type Plan } from './sandbox/sandbox';
import type { Matter } from './sandbox/matter';
import { Space } from './sandbox/space';
import { ToolContext } from './sandbox/tools/context';
import { Toolkit } from './sandbox/tools/controller';
import { say } from './sandbox/tools/words';
import type { Scenario, Setup } from './sandbox/scenarios';
import { ScenarioMenu } from './ui/scenariomenu';
import { ReplayBar } from './ui/replaybar';
import { Tutorial } from './ui/tutorial';
import { Recorder, Replay } from './sandbox/replay';
import { ReplayBuffers } from './gfx/replay';

const OVERVIEW_RATE = 86400;
const CLOSE_RATE = 600;

interface Saved {
  time: number;
  userRate: number | null;
  paused: boolean;
  selected: string | null;
}

interface Press {
  x: number;
  y: number;
  button: number;
  lx: number;
  ly: number;
  at: number;
  drag: boolean;
  /** The tool took this press. */
  tool: boolean;
  /** A second button is orbiting while the tool holds. */
  orbit: boolean;
}

export class App {
  readonly observatory = new World();
  /** The sandbox while it is open. */
  sandbox: Sandbox | null = null;
  private readonly box: Sandbox;
  private saved: Saved | null = null;
  readonly scale = new ScaleSystem();
  readonly clock = new Clock(toSimTime(Date.now()));
  readonly rig: CameraRig;
  private orbits = new OrbitLines();
  private labels: Labels;
  private hud: Hud;
  private readonly space: Space;
  private readonly toolkit: Toolkit;
  private readonly toolbar: Toolbar;
  private readonly overlay = new Overlay();
  private readonly sprites = new SpriteBatch();
  selected: Body | null = null;
  private last = performance.now();
  private realTime = 0;
  private frameDt = 1 / 60;
  private fade = 0;
  private opening: Opening | null = null;
  /** Seconds the loading curtain still hides the first frames. */
  private curtain = 0.45;
  private readonly hudEl = document.getElementById('hud')!;
  private readonly skipEl = document.getElementById('skip')!;
  private down: Press | null = null;
  /** The approach the camera is currently framing. */
  private shot: { key: string; at: number; big: Body } | null = null;
  /** After the contact it framed: keep the debris in view for a while. */
  private aftermath: { big: Body; at: number } | null = null;
  /** The scenario on screen, framed until the viewer takes the camera or throws something. */
  private scene: { setup: Setup; at: number; throws: number; taken: boolean } | null = null;
  private readonly menu: ScenarioMenu;
  private revision = 0;
  private targetWas: V3 = [0, 0, 0];
  /** P: only the simulated particles, coloured by the body they came from. */
  private particles = false;
  private dots = 0;
  private dotsAge = 1;
  private frames = 0;
  private framesSince = performance.now();
  private fps = 60;
  /** The last seconds of play, kept for the replay. */
  private readonly recorder: Recorder;
  private replay: Replay | null = null;
  /** Puts the camera back where it was before the replay. */
  private replayBack: (() => void) | null = null;
  /** The body the replay frames, until the viewer takes the camera. */
  private replayFrames: { body: Body; since: number } | null = null;
  private readonly replayBar = new ReplayBar(() => this.closeReplay());
  /** The first lesson, in the sandbox. */
  private readonly tutorial: Tutorial;

  constructor(private canvas: HTMLCanvasElement, private renderer: Renderer, matter: Matter) {
    this.recorder = new Recorder(new ReplayBuffers(matter.sim.device, matter.sim), renderer.matter);
    document.getElementById('replay')!.addEventListener('click', () => this.openReplay());
    this.box = new Sandbox(matter);
    this.box.mapPoint = (p) => this.scale.mapPoint(p);
    this.rig = new CameraRig(this.observatory, this.scale);
    this.labels = new Labels(document.getElementById('labels')!, (b) => this.select(b));
    this.hud = new Hud({
      overview: () => this.overview(),
      setScale: (p) => {
        this.scale.target = p ? 1 : 0;
        // the viewer chose, so a scenario's choice is not undone later
        this.scaleBefore = null;
      },
      togglePlay: () => this.togglePlay(),
      setRate: (r) => {
        this.clock.setRate(r);
        this.clock.paused = false;
      },
      enterSandbox: () => this.enterSandbox(),
      leaveSandbox: () => this.leaveSandbox(),
      restartSandbox: () => this.restartSandbox(),
      clearSandbox: () => this.clearSandbox(),
    });
    this.space = new Space(this.rig, this.scale, () => this.world);
    const app = this;
    this.toolkit = new Toolkit(
      new ToolContext(this.box, this.space, this.clock, this.rig, {
        select: (b, fly) => app.select(b, fly ?? false),
        get selected() {
          return app.selected;
        },
        refresh: () => app.toolbar.render(app.toolkit.current),
        toast: (text) => app.toolbar.toast(text),
        restart: () => app.restartSandbox(),
      }),
    );
    this.toolbar = new Toolbar(
      (id) => this.toolkit.select(id),
      () => {
        this.box.gravity = 1;
        this.toolbar.render(this.toolkit.current);
      },
    );
    this.tutorial = new Tutorial({
      sb: this.box,
      rig: this.rig,
      space: this.space,
      clock: this.clock,
      hand: () => this.toolkit.select('hand'),
      select: (b) => this.select(b, false),
      get selected() {
        return app.selected;
      },
      get holding() {
        return app.toolkit.holding;
      },
      get tool() {
        return app.toolkit.current.id;
      },
    });
    document.getElementById('help')!.addEventListener('click', () => {
      if (this.sandbox) this.tutorial.start();
    });
    this.menu = new ScenarioMenu((s) => this.loadScenario(s));
    this.observatory.updateEphemeris(this.clock.time);
    this.scale.compute(this.observatory, this.rig.pos, null);
    this.rig.place(null, -1.95, 0.5, OVERVIEW_EXPLORE);
    this.scale.compute(this.observatory, this.rig.pos, null);
    this.rig.reanchor();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.bindInput();
  }

  get world(): World {
    return this.replay?.world ?? this.sandbox?.world ?? this.observatory;
  }

  start(): void {
    this.clock.time = openingTime(this.observatory, this.clock.time);
    this.observatory.updateEphemeris(this.clock.time);
    this.opening = new Opening(this.observatory, this.rig);
    this.clock.reset(this.opening.rate);
    this.hudEl.classList.add('away');
    this.last = performance.now();
    requestAnimationFrame(this.frame);
  }

  select(body: Body | null, fly = true): void {
    this.selected = body;
    this.hud.showCard(body);
    if (body && fly) this.rig.flyTo(body);
  }

  overview(): void {
    if (!this.replay) {
      this.selected = null;
      this.hud.showCard(null);
    }
    this.rig.flyTo(null);
  }

  private togglePlay(): void {
    if (this.sandbox && this.toolkit.space()) return;
    this.clock.paused = !this.clock.paused;
  }

  // ------------------------------------------------------------ the sandbox
  enterSandbox(): void {
    if (this.sandbox || this.opening) return;
    this.box.enter(this.observatory);
    this.saved = { time: this.clock.time, userRate: this.clock.userRate, paused: this.clock.paused, selected: this.selected?.id ?? null };
    copyDisplay(this.observatory, this.box.world);
    this.sandbox = this.box;
    this.rig.setWorld(this.box.world);
    this.select(this.selected ? this.box.world.get(this.selected.id) ?? null : null, false);
    this.revision = this.box.revision;
    this.hud.setSandbox(true);
    this.space.prepare();
    this.toolbar.show(true);
    this.toolkit.enter();
    if (!Tutorial.seen) this.tutorial.start();
  }

  leaveSandbox(): void {
    const box = this.sandbox;
    if (!box || !this.saved) return;
    this.closeReplay();
    this.tutorial.drop();
    this.recorder.reset();
    this.recorder.buffers.free();
    const s = this.saved;
    this.toolkit.leave();
    this.toolbar.show(false);
    this.menu.close();
    this.scene = null;
    this.restage();
    this.overlay.begin();
    this.overlay.end();
    this.particles = false;
    box.matter.view.particlesOnly = false;
    document.getElementById('labels')!.style.visibility = '';
    this.sandbox = null;
    this.shot = null;
    this.aftermath = null;
    this.clock.time = s.time;
    this.clock.userRate = s.userRate;
    this.clock.paused = s.paused;
    this.clock.setEvent(null);
    this.clock.ceiling = this.clock.slow = Infinity;
    this.observatory.updateEphemeris(this.clock.time);
    copyDisplay(box.world, this.observatory);
    const lost = this.rig.target && !this.observatory.get(this.rig.target.id);
    this.rig.setWorld(this.observatory);
    if (lost) this.rig.flyTo(null);
    this.select(s.selected ? this.observatory.get(s.selected) ?? null : null, false);
    box.clearAll();
    this.hud.setSandbox(false);
  }

  restartSandbox(): void {
    const box = this.sandbox;
    if (!box || !this.saved) return;
    this.closeReplay();
    this.tutorial.drop();
    this.recorder.reset();
    this.toolkit.release();
    const target = this.rig.target?.id;
    this.shot = null;
    this.aftermath = null;
    this.scene = null;
    this.restage();
    this.clock.time = this.saved.time;
    this.clock.setEvent(null);
    this.clock.slow = Infinity;
    box.restart();
    this.observatory.updateEphemeris(this.saved.time);
    copyDisplay(this.observatory, box.world);
    this.rig.setWorld(box.world);
    if (target && !this.rig.target) this.rig.flyTo(null);
    this.select(null, false);
    this.revision = box.revision;
    this.toolkit.resume();
  }

  /** Replaces the scene with a scenario and frames it; from then on it is the live simulation. */
  loadScenario(s: Scenario): void {
    const sb = this.sandbox;
    if (!sb || !this.saved) return;
    this.closeReplay();
    this.tutorial.drop();
    this.recorder.reset();
    this.toolkit.release();
    this.shot = null;
    this.aftermath = null;
    this.scene = null;
    this.clock.time = this.saved.time;
    this.clock.setEvent(null);
    this.clock.slow = Infinity;
    sb.clearAll();
    this.restage();
    const setup = s.set(sb);
    this.select(null, false);
    this.revision = sb.revision;
    this.clock.userRate = setup.rate;
    this.clock.paused = false;
    this.rig.setWorld(sb.world);
    if (setup.proportional) {
      this.scaleBefore = this.scale.target;
      this.scale.target = this.scale.proportional = 1;
    }
    this.rig.pin = setup.pin ?? null;
    this.scale.compute(sb.world, this.rig.pos, setup.target);
    const [az, el] = anglesOf(setup.dir);
    this.rig.place(setup.target, az, el, setup.dist);
    const first = setup.frame?.();
    if (first) {
      this.rig.lead(first.lead);
      this.rig.settleLead();
    }
    this.rig.reanchor();
    this.scale.compute(sb.world, this.rig.pos, setup.target);
    this.rig.reanchor();
    this.fade = 0;
    this.scene = { setup, at: performance.now(), throws: sb.throws, taken: false };
    this.toolkit.resume();
  }

  /** The scale switch as it was before a scenario changed it. */
  private scaleBefore: number | null = null;

  /** Undoes what a scenario did to the view, and forgets drawn paths. */
  private restage(): void {
    if (this.scaleBefore !== null) this.scale.target = this.scaleBefore;
    this.scaleBefore = null;
    this.rig.pin = null;
    this.orbits.reset();
  }

  /** Keeps the scenario in view until the viewer takes the camera. */
  private frameScene(): void {
    const scene = this.scene!;
    const { frame } = scene.setup;
    let { target } = scene.setup;
    if (scene.taken || !frame || !target) return;
    if (this.rig.movedAt > scene.at || this.rig.mode !== 'orbit' || this.rig.target !== target) {
      scene.taken = true;
      return;
    }
    if (this.clock.paused || this.toolkit.holding) return;
    const f = frame();
    if (f.target && f.target !== target) {
      this.rig.retarget(f.target);
      target = scene.setup.target = f.target;
    }
    this.rig.follow(target, f.dist);
    this.rig.lead(f.lead);
  }

  clearSandbox(): void {
    if (!this.sandbox) return;
    this.closeReplay();
    this.tutorial.drop();
    this.recorder.reset();
    this.toolkit.release();
    this.menu.close();
    this.scene = null;
    this.shot = null;
    this.aftermath = null;
    this.restage();
    this.sandbox.clearAll();
    this.clock.setEvent(null);
    this.rig.retarget(null);
    this.select(null, false);
    this.revision = this.sandbox.revision;
    this.toolkit.resume();
  }

  // ------------------------------------------------------------ replay
  /** Shows the last seconds again; the present waits, untouched. */
  openReplay(): void {
    const sb = this.sandbox;
    if (!sb || this.replay) return;
    this.recorder.trim();
    if (this.recorder.seconds < 1.5) return;
    this.toolkit.release();
    this.menu.close();
    this.replayBack = this.rig.save();
    const replay = new Replay(this.recorder.moments.slice(), this.recorder.buffers, this.renderer.matter);
    const body = replay.anchor(this.rig.target);
    this.replay = replay;
    this.rig.setWorld(replay.world);
    this.rig.retarget(body);
    this.replayFrames = body ? { body, since: performance.now() } : null;
    this.overlay.begin();
    this.overlay.end();
    document.body.classList.add('replaying');
    this.replayBar.open(replay);
  }

  closeReplay(): void {
    const replay = this.replay;
    if (!replay) return;
    replay.close();
    this.replay = null;
    this.rig.setWorld(this.sandbox!.world);
    this.replayBack?.();
    this.replayBack = null;
    this.replayFrames = null;
    document.body.classList.remove('replaying');
    this.replayBar.close();
    this.toolbar.readout(null);
    this.toolkit.resume();
  }

  /** One frame of the replay: the same camera and drawing, on the recorded scene. */
  private replayFrame(replay: Replay, dt: number): void {
    replay.advance(dt);
    const world = replay.world;
    this.scale.update(dt);
    this.rig.update(dt, replay.span);
    this.scale.compute(world, this.rig.pos, this.rig.focus());
    replay.share();
    const held = this.replayFrames;
    if (held && this.rig.movedAt < held.since) {
      const f = replay.framing();
      if (f) {
        this.rig.follow(held.body, f.dist);
        this.rig.lead(f.lead);
      }
    } else this.replayFrames = null;
    this.rig.reanchor();
    this.space.prepare();
    replay.present(this.rig.pos);
    replay.view.particlesOnly = this.particles;
    this.sprites.clear();
    if (this.particles) replay.extras.dots(this.sprites, this.rig.pos, this.space);
    else replay.extras.sprites(this.sprites, this.rig.pos, this.space);
    this.renderer.render({
      view: { pos: this.rig.pos, forward: this.rig.forward, up: this.rig.up, fovY: FOV_Y },
      bodies: world.bodies,
      sun: world.sun ?? null,
      time: replay.time,
      realTime: this.realTime,
      simPerFrame: replay.span,
      lines: [],
      selected: null,
      proportional: this.scale.proportional,
      fade: this.fade,
      ringFade: 5000 / 58232e3,
      wideFade: this.orbits.wide,
      belt: !!world.sun,
      scale: this.scale,
      matter: { view: replay.view, encode: (enc) => replay.encode(enc) },
      sprites: this.sprites,
      lenses: world.bodies.filter((b) => !b.hidden && b.def.kind === 'blackhole').map((b) => ({ rel: sub(b.dpos, this.rig.pos), radius: b.drawn })),
      flash: replay.extras.flash,
    });
    this.replayBar.update();
    this.dotsAge += dt;
    if (!this.particles) this.toolbar.readout(null);
    else if (this.dotsAge > 0.25) {
      this.dotsAge = 0;
      this.toolbar.readout(this.dotsLabel(replay.dots));
    }
    const toSystem = this.rig.mode === 'flight' ? this.rig.flightTarget === null : this.rig.mode === 'orbit' && !this.rig.target;
    this.hud.update({ paused: this.clock.paused, rate: this.clock.rate, achieved: null, atOverview: toSystem, proportional: this.scale.target > 0.5, replayReady: true });
  }

  private dotsLabel(count: number): string {
    return `${count.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US')} ${say('particles')} · ${Math.round(this.fps)} fps`;
  }

  /** While something is about to collide, the camera goes there first. */
  private direct(f: Encounter | null): void {
    const sb = this.sandbox;
    if (!sb || !f || f.time > 6 * 3600) {
      if (!f) {
        // after contact, settle back onto the body itself
        if (this.shot && this.shot.at > 0 && this.rig.movedAt < this.shot.at) {
          this.rig.lead([0, 0, 0]);
          this.aftermath = { big: this.shot.big, at: this.shot.at };
        }
        this.shot = null;
      }
      this.watchDebris();
      return;
    }
    // nothing moves while time is held or a tool is at work
    if (this.clock.paused || this.toolkit.holding) return;
    const key = `${f.big.uid}:${f.small.uid}`;
    const now = performance.now();
    if (!this.shot || this.shot.key !== key) {
      // a camera the viewer has just been using stays theirs
      const taken = this.rig.dragged || now - this.rig.movedAt < 1500;
      this.shot = { key, at: taken ? -1 : now, big: f.big };
      if (!taken && !this.framed(f)) this.rig.flyTo(f.big, { dir: this.viewOf(f), dist: this.shotDistance(f) });
    } else if (this.shot.at > 0 && this.rig.movedAt < this.shot.at) {
      this.rig.follow(f.big, this.shotDistance(f));
      if (this.rig.target === f.big) this.rig.lead(mul(sub(f.small.dpos, f.big.dpos), 0.45));
    }
  }

  /** Pulls back as the pieces of a collision fly apart, unless the viewer takes over. */
  private watchDebris(): void {
    const a = this.aftermath;
    const sb = this.sandbox;
    if (!a || !sb) return;
    if (this.rig.movedAt > a.at || performance.now() - a.at > 60000 || !a.big.alive) {
      this.aftermath = null;
      return;
    }
    const spread = sb.matter.clusterOf(a.big)?.spread ?? 0;
    if (spread > 0 && !this.clock.paused) this.rig.pullBack(a.big, Math.min(6 * spread, 60 * a.big.radius));
  }

  /** Both bodies already well in view, so the camera need not move. */
  private framed(f: Encounter): boolean {
    const w = window.innerWidth, h = window.innerHeight;
    const a = this.space.disc(f.big), b = this.space.disc(f.small);
    const inside = (d: { x: number; y: number; visible: boolean }) => d.visible && d.x > w * 0.1 && d.x < w * 0.9 && d.y > h * 0.1 && d.y < h * 0.85;
    return this.rig.target === f.big && inside(a) && inside(b) && a.r > h * 0.03 && Math.hypot(a.x - b.x, a.y - b.y) > a.r;
  }

  /** Side on to the approach, with the lit side towards the camera. */
  private viewOf(f: Encounter): V3 {
    const r = sub(f.small.pos, f.big.pos), v = sub(f.small.vel, f.big.vel);
    let n = cross(r, v);
    n = len(n) < 1e-3 * len(r) * len(v) ? norm(cross(r, [0, 0, 1])) : norm(n);
    const sun = this.world.sun;
    const s: V3 = sun ? norm(sub(sun.pos, f.big.pos)) : [0.6, -0.5, 0.6];
    if (dot(n, s) < 0) n = mul(n, -1);
    return norm(add(mul(n, 0.75), mul(s, 0.7)));
  }

  private shotDistance(f: Encounter): number {
    const sep = dist(f.big.pos, f.small.pos);
    // a black hole is far smaller than what it tears apart: frame by the larger
    const big = Math.max(f.big.radius, f.small.radius);
    return clamp(1.25 * sep + big * 3.2, big * 5.2, big * 22);
  }

  /** Bodies appear and vanish in the sandbox; selection and camera follow along. */
  private reconcile(): void {
    const sb = this.sandbox;
    if (!sb) return;
    const target = this.rig.target;
    if (target && target.alive) this.targetWas = target.pos;
    if (sb.revision === this.revision) return;
    this.revision = sb.revision;
    if (this.selected && !this.selected.alive) this.select(null, false);
    // the camera only looks for a new home among bodies (not tool anchors)
    if (target && !target.alive && !target.id.startsWith('anchor-')) {
      let best: Body | null = null, score = Infinity;
      for (const b of sb.world.bodies) {
        const d = dist(b.pos, this.targetWas) / b.radius;
        if (d < score) {
          score = d;
          best = b;
        }
      }
      this.rig.retarget(best && score < 60 ? best : null);
    }
    this.toolbar.render(this.toolkit.current);
  }

  private resize(): void {
    const w = window.innerWidth, h = window.innerHeight;
    // full resolution up to about 4K worth of pixels
    const s = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(8.3e6 / Math.max(w * h, 1)));
    this.renderer.resize(Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)));
  }

  private panelEls = ['back', 'scale', 'card', 'bar', 'session', 'hotbar', 'panel'].map((id) => document.getElementById(id)!);

  /** Screen areas the interface occupies, which names avoid. */
  private panels(): Box[] {
    const boxes: Box[] = [];
    for (const el of this.panelEls) {
      if (el.id === 'card' && !el.classList.contains('open')) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0) boxes.push({ x0: r.left - 8, y0: r.top - 8, x1: r.right + 8, y1: r.bottom + 8 });
    }
    return boxes;
  }

  private projection(): Projection {
    return { pos: this.rig.pos, forward: this.rig.forward, up: this.rig.up, fovY: FOV_Y, width: window.innerWidth, height: window.innerHeight };
  }

  private frame = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.realTime += dt;
    this.frameDt += (Math.max(dt, 1 / 240) - this.frameDt) * 0.05;
    this.frames++;
    if (now - this.framesSince > 500) {
      this.fps = (this.frames * 1000) / (now - this.framesSince);
      this.frames = 0;
      this.framesSince = now;
    }
    if (this.replay) {
      this.replayFrame(this.replay, dt);
      requestAnimationFrame(this.frame);
      return;
    }

    const sb = this.sandbox;
    const opening = this.opening;
    if (opening) {
      if (this.curtain > 0) this.curtain -= dt;
      else opening.update(dt);
    }
    let encounter: Encounter | null = null;
    if (sb) {
      sb.tick(dt);
      encounter = sb.forecast();
      // a working tool asks for a watchable pace; otherwise events do
      this.clock.setEvent(this.toolkit.pace() ?? sb.pace(encounter));
      this.clock.ceiling = sb.matter.busy ? sb.matter.spanPerFrame / this.frameDt : Infinity;
    }
    const focus = opening ? null : this.rig.focus();
    const close = !!focus && (this.rig.mode === 'flight' || len(sub(focus.dpos, this.rig.pos)) < focus.drawn * 60);
    const auto = opening ? opening.rate : close ? CLOSE_RATE : OVERVIEW_RATE;
    let sim = this.clock.update(dt, auto) * dt;
    let plan: Plan | null = null;
    if (sb) {
      plan = sb.advance(sim, this.clock.time);
      sim = plan.span;
    }
    this.clock.advance(sim, dt);
    const record = !!sb && !this.clock.paused && this.recorder.step(dt);
    if (!sb) this.observatory.updateEphemeris(this.clock.time);
    this.reconcile();
    if (this.scene && sb && this.scene.throws === sb.throws) this.frameScene();
    else this.direct(encounter);
    this.scale.update(dt);
    if (opening) opening.apply();
    else this.rig.update(dt, sim);
    if (sb) this.toolkit.frame(dt);
    const world = this.world;
    this.scale.compute(world, this.rig.pos, opening ? opening.focus : this.rig.focus());
    sb?.share();
    this.rig.reanchor();
    if (sb) this.space.prepare();
    if (opening) {
      this.skipEl.classList.toggle('on', opening.hintVisible);
      if (opening.done) {
        this.opening = null;
        this.hudEl.classList.remove('away');
      }
    }

    const height = window.innerHeight;
    const pixelAngle = (2 * Math.tan(FOV_Y / 2)) / Math.max(height, 1);
    // guide lines join once the camera has risen above their plane
    this.orbits.dim = this.opening ? smoothstep(0.66, 0.97, this.opening.progress) : 1;
    const lines = sb ? this.orbits.buildLive(world, this.scale, this.rig.pos, this.selected, pixelAngle) : this.orbits.build(world, this.scale, this.clock.time, this.rig.pos, this.selected, pixelAngle);
    if (this.curtain <= 0) this.fade = Math.min(1, this.fade + dt * (opening ? 0.8 : 1.4));
    sb?.present(this.rig.pos, this.clock.time);
    this.sprites.clear();
    if (sb && this.particles) sb.extras.dots(this.sprites, this.rig.pos, this.space);
    else if (sb) sb.extras.sprites(this.sprites, this.rig.pos, this.space);
    this.renderer.render({
      view: { pos: this.rig.pos, forward: this.rig.forward, up: this.rig.up, fovY: FOV_Y },
      bodies: world.bodies,
      sun: world.sun ?? null,
      time: this.clock.time,
      realTime: this.realTime,
      simPerFrame: sim,
      lines,
      selected: this.selected,
      proportional: this.scale.proportional,
      fade: this.fade,
      ringFade: 5000 / 58232e3,
      wideFade: this.orbits.wide,
      belt: !!world.sun,
      scale: this.scale,
      matter: sb && plan ? {
        view: sb.matter.view,
        encode: (enc) => {
          sb.matter.step(enc, sb.world, plan.steps, plan.dt, sb.gravity);
          // what is kept is exactly what this frame draws
          if (record) this.recorder.keep(enc, sb, this.clock.time);
        },
      } : undefined,
      sprites: sb ? this.sprites : undefined,
      lenses: sb ? world.bodies.filter((b) => !b.hidden && b.def.kind === 'blackhole').map((b) => ({ rel: sub(b.dpos, this.rig.pos), radius: b.drawn })) : undefined,
      flash: sb?.extras.flash,
    });
    if (sb) sb.matter.afterSubmit(sb.world, this.clock.time);
    const near = focus && this.orbits.wide < 0.4 ? focus : null;
    this.labels.update(world, this.projection(), lang, this.selected, this.scale.proportional, !!this.opening, near, this.panels());
    this.overlay.begin();
    if (sb) {
      this.tutorial.update();
      this.toolkit.draw(this.overlay);
      this.tutorial.draw(this.overlay);
    }
    this.overlay.end();
    const toSystem = this.rig.mode === 'flight' ? this.rig.flightTarget === null : this.rig.mode === 'orbit' && !this.rig.target;
    // a speed lower than asked for is shown as what it really is
    const wanted = this.clock.event ?? this.clock.userRate ?? auto;
    const limited = !this.clock.paused && !!sb && this.clock.ceiling < wanted * 0.9;
    this.hud.update({
      paused: this.clock.paused,
      rate: this.clock.paused ? this.clock.userRate ?? auto : this.clock.rate,
      achieved: limited ? this.clock.achieved : null,
      atOverview: toSystem && !this.selected,
      proportional: this.scale.target > 0.5,
      replayReady: !!sb && this.recorder.seconds >= 1.5,
    });
    if (sb) {
      this.toolbar.status(this.toolkit.current);
      this.toolbar.setGravity(sb.gravity);
      this.showDots(sb, dt);
    }
    requestAnimationFrame(this.frame);
  };

  /** The particle view's count of dots and the frame rate. */
  private showDots(sb: Sandbox, dt: number): void {
    sb.matter.view.particlesOnly = this.particles;
    document.getElementById('labels')!.style.visibility = this.particles ? 'hidden' : '';
    if (!this.particles) {
      this.toolbar.readout(null);
      return;
    }
    this.dotsAge += dt;
    if (this.dotsAge > 0.5) {
      this.dotsAge = 0;
      this.dots = sb.matter.dotCount + sb.extras.dotCount;
    }
    this.toolbar.readout(this.dotsLabel(this.dots));
  }

  // ------------------------------------------------------------ input
  private bindInput(): void {
    const canvas = this.canvas;
    const labels = document.getElementById('labels')!;
    for (const el of [canvas, labels]) el.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => this.pointerDown(e));
    // names sit over bodies: the right and middle buttons still orbit there
    labels.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) this.pointerDown(e);
    });
    canvas.addEventListener('pointermove', (e) => this.pointerMove(e));
    canvas.addEventListener('pointerup', (e) => this.pointerUp(e));
    canvas.addEventListener('pointercancel', (e) => this.pointerUp(e));
    canvas.addEventListener('pointerleave', (e) => {
      if (this.sandbox && !this.down && !this.replay) this.toolkit.away(e);
    });
    canvas.addEventListener('dblclick', (e) => {
      if (this.sandbox && !this.replay) this.toolkit.dblclick(e);
    });
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      this.rig.wheel(e.deltaY * (e.deltaMode === 1 ? 40 : 1));
    };
    canvas.addEventListener('wheel', wheel, { passive: false });
    labels.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('keydown', (e) => this.keyDown(e));
    window.addEventListener('keyup', (e) => {
      if (e.key === 'Shift' && this.sandbox) this.toolkit.shift(false);
      this.rig.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.rig.keys.clear();
      if (this.sandbox) this.toolkit.shift(false);
    });
  }

  private pointerDown(e: PointerEvent): void {
    if (e.button > 2) return;
    if (this.opening) {
      this.opening.skip();
      return;
    }
    if (this.down) return;
    if (e.button === 1) e.preventDefault();
    this.canvas.setPointerCapture(e.pointerId);
    const tool = !!this.sandbox && !this.replay && e.button === 0 && this.toolkit.down(e);
    this.down = { x: e.clientX, y: e.clientY, button: e.button, lx: e.clientX, ly: e.clientY, at: e.timeStamp, drag: false, tool, orbit: false };
    if (tool) this.canvas.classList.add(this.toolkit.current.id === 'hand' ? 'dragging' : 'acting');
  }

  private pointerMove(e: PointerEvent): void {
    const d = this.down;
    if (!d) {
      if (this.sandbox && !this.replay) this.toolkit.move(e);
      this.canvas.classList.toggle('hover', !!pick(this.world, this.projection(), e.clientX, e.clientY));
      return;
    }
    const dx = e.clientX - d.lx, dy = e.clientY - d.ly, dt = (e.timeStamp - d.at) / 1000;
    d.lx = e.clientX;
    d.ly = e.clientY;
    d.at = e.timeStamp;
    if (d.tool) {
      // the left button let go while another is still down
      if (!(e.buttons & 1)) {
        this.endTool(e);
        if (!(e.buttons & 6)) this.down = null;
        else {
          d.tool = false;
          d.drag = true;
          if (!d.orbit) this.rig.dragStart();
        }
        return;
      }
      if (e.buttons & 6) {
        // right button orbits even while a tool holds something
        if (!d.orbit) {
          d.orbit = true;
          this.rig.dragStart();
        }
        this.rig.drag(dx, dy, dt);
      } else {
        if (d.orbit) {
          d.orbit = false;
          this.rig.stopSpin();
          this.rig.dragEnd();
        }
        this.toolkit.move(e);
      }
      return;
    }
    if (!d.drag && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) {
      d.drag = true;
      this.rig.dragStart();
      this.canvas.classList.add('dragging');
    }
    if (d.drag) this.rig.drag(dx, dy, dt);
  }

  private endTool(e: PointerEvent): void {
    this.canvas.classList.remove('dragging', 'acting');
    this.toolkit.up(e);
  }

  private pointerUp(e: PointerEvent): void {
    const d = this.down;
    if (!d) return;
    this.down = null;
    if (d.tool) {
      if (d.orbit) {
        this.rig.stopSpin();
        this.rig.dragEnd();
      }
      this.endTool(e);
      return;
    }
    this.canvas.classList.remove('dragging');
    if (d.drag) {
      // a pause before letting go stops the spin
      if (e.timeStamp - d.at > 90) this.rig.stopSpin();
      this.rig.dragEnd();
    } else if (e.type === 'pointerup' && d.button === 0) {
      if (this.replay) {
        // a body clicked becomes the one looked at
        const body = pick(this.world, this.projection(), e.clientX, e.clientY);
        if (body) {
          this.replayFrames = null;
          this.rig.retarget(body);
        }
      } else if (this.sandbox) this.toolkit.click(e);
      else {
        const body = pick(this.world, this.projection(), e.clientX, e.clientY);
        if (body) this.select(body);
        else {
          this.selected = null;
          this.hud.showCard(null);
        }
      }
    }
  }

  private keyDown(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (this.opening) {
      e.preventDefault();
      this.opening.skip();
      return;
    }
    if (this.replay && this.replayKey(e)) return;
    if (e.key === 'Shift' && this.sandbox) this.toolkit.shift(true);
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) this.togglePlay();
    } else if (e.code === 'KeyH' || e.code === 'Home') {
      this.overview();
    } else if (e.code === 'KeyP' && this.sandbox) {
      this.particles = !this.particles;
      this.dotsAge = 1;
    } else if (e.code === 'Escape') {
      if (this.menu.open) {
        this.menu.close();
        return;
      }
      if (this.sandbox && this.toolkit.escape()) return;
      if (this.rig.mode === 'flight') this.rig.endFlight();
      else {
        this.selected = null;
        this.hud.showCard(null);
      }
    } else {
      this.rig.keys.add(e.code);
      if (e.code.startsWith('Arrow')) e.preventDefault();
    }
  }

  /** Keys while the replay is on; true when the key was one of its own. */
  private replayKey(e: KeyboardEvent): boolean {
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) this.replayBar.toggle();
    } else if (e.code === 'Escape') this.closeReplay();
    else if (e.code === 'KeyP') {
      this.particles = !this.particles;
      this.dotsAge = 1;
    } else if (e.code === 'KeyH' || e.code === 'Home') this.overview();
    else if (/^(Key[WASDQE]|Arrow)/.test(e.code)) {
      this.rig.keys.add(e.code);
      if (e.code.startsWith('Arrow')) e.preventDefault();
    }
    return true;
  }
}

/** Carries drawn positions over, so switching scenes moves nothing on screen. */
function copyDisplay(from: World, to: World): void {
  for (const b of to.bodies) {
    const a = from.get(b.id);
    if (!a) continue;
    b.dpos = [...a.dpos];
    b.factor = a.factor;
    b.drawn = a.drawn;
    b.wide = a.wide;
    b.capped = a.capped;
  }
}
