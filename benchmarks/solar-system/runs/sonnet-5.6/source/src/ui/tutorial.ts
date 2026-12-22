// The first lesson: throw a planet at another. It runs on first entry to the
// sandbox and again from the corner: one instruction at a time, then it goes.

import { G } from '../world/ephemeris';
import { type V3, add, sub, mul, len, dot, norm, cross } from '../core/math';
import { BODY_BY_ID, type BodyDef } from '../world/catalog';
import type { Body } from '../world/world';
import type { Clock } from '../world/clock';
import type { Sandbox } from '../sandbox/sandbox';
import type { Space } from '../sandbox/space';
import type { CameraRig } from '../view/camera';
import { handleAt } from '../sandbox/tools/move';
import type { ToolId } from '../sandbox/tools/types';
import type { Overlay, Point } from './overlay';
import { t, stepLabel, type Key } from './i18n';

const SEEN = 'orbitarium.lesson';
/** The lesson's clock: the planet arrives within a few seconds. */
const RATE = 600;

const PLANET: BodyDef = { ...BODY_BY_ID.mars, id: 'practice', name: { en: 'Practice planet', pt: 'Planeta de treino' } };

type Step = 'pick' | 'pull' | 'miss' | 'watch' | 'tools';
const NUMBER: Record<Step, number> = { pick: 1, pull: 2, miss: 2, watch: 3, tools: 4 };
const TEXT: Record<Step, Key> = { pick: 'coachPick', pull: 'coachPull', miss: 'coachMiss', watch: 'coachWatch', tools: 'coachTools' };

export interface Stage {
  sb: Sandbox;
  rig: CameraRig;
  space: Space;
  clock: Clock;
  /** Takes up the Hand. */
  hand(): void;
  select(body: Body | null): void;
  readonly selected: Body | null;
  readonly holding: boolean;
  readonly tool: ToolId;
}

export class Tutorial {
  private step: Step | null = null;
  private planet: Body | null = null;
  private earth: Body | null = null;
  /** Where the planet waits, relative to the Earth it is to hit. */
  private apart: V3 = [0, 0, 0];
  private throws = 0;
  private entered = 0;
  private framed = 0;
  private struck = 0;
  private count = 0;
  private back: (() => void) | null = null;
  private clockWas: { paused: boolean; rate: number | null } = { paused: false, rate: null };
  private readonly card = document.getElementById('coach')!;
  private readonly next = document.getElementById('coach-next') as HTMLButtonElement;

  constructor(private readonly stage: Stage) {
    document.getElementById('coach-skip')!.addEventListener('click', () => this.end());
    this.next.addEventListener('click', () => (this.step === 'watch' ? this.go('tools') : this.end()));
  }

  static get seen(): boolean {
    try {
      return localStorage.getItem(SEEN) !== null;
    } catch {
      return true;
    }
  }

  start(): void {
    this.end();
    try {
      localStorage.setItem(SEEN, '1');
    } catch {
      // storage is off: the lesson simply shows again next time
    }
    const { sb, rig, clock } = this.stage;
    this.stage.hand();
    this.stage.select(null);
    this.clockWas = { paused: clock.paused, rate: clock.userRate };
    this.back = rig.save();
    this.count++;

    const sun = sb.world.sun;
    let earth = sb.world.get('earth');
    if (!earth || earth.hidden || sb.matter.clusterOf(earth)) {
      // the Earth is gone or broken: a fresh one, well clear of everything
      const at: V3 = sun ? add(sun.pos, [4.5e11, 0, 4e10]) : [4.5e11, 0, 4e10];
      earth = sb.insert(BODY_BY_ID.earth, at, sun ? [...sun.vel] : [0, 0, 0], { id: `practice-earth-${this.count}` });
    }
    this.earth = earth;
    // beside the Earth as the Sun sees them, so both show a lit face
    const light: V3 = sun ? norm(sub(sun.pos, earth.pos)) : [1, 0, 0];
    this.apart = add(mul(norm(cross([0, 0, 1], light)), 9 * earth.radius), [0, 0, 1.2 * earth.radius]);
    this.planet = sb.insert(PLANET, add(earth.pos, this.apart), [...earth.vel], { id: `practice-${this.count}` });
    sb.thrown.delete(earth);
    this.throws = sb.throws;
    clock.paused = true;
    rig.flyTo(earth, { dir: norm(add(light, [0, 0, 0.55])), dist: 15 * earth.radius });
    this.framed = performance.now();
    this.go('pick');
  }

  private get unthrown(): boolean {
    return this.step === 'pick' || this.step === 'pull' || this.step === 'miss';
  }

  /** Finished or skipped: what was never thrown is taken away again. */
  end(): void {
    if (!this.step) return;
    const { sb } = this.stage;
    const unthrown = this.unthrown, back = this.back;
    this.drop();
    if (!unthrown) return;
    if (this.planet) sb.remove(this.planet);
    if (this.earth?.id.startsWith('practice-')) sb.remove(this.earth);
    this.stage.select(null);
    back?.();
  }

  /** Steps aside and leaves the scene as it is: the person has moved on. */
  drop(): void {
    if (!this.step) return;
    const { clock } = this.stage;
    if (this.unthrown) clock.paused = this.clockWas.paused;
    clock.userRate = this.clockWas.rate;
    this.step = null;
    this.back = null;
    this.card.hidden = true;
    document.body.classList.remove('coach-tools');
  }

  private go(step: Step): void {
    this.step = step;
    this.entered = performance.now();
    this.card.hidden = false;
    this.card.classList.toggle('low', step === 'tools');
    document.body.classList.toggle('coach-tools', step === 'tools');
    this.card.querySelector('.count')!.textContent = stepLabel(NUMBER[step]);
    this.card.querySelector('.text')!.textContent = t(TEXT[step]);
    const done = step === 'tools';
    this.next.hidden = !done && step !== 'watch';
    this.next.textContent = t(done ? 'coachDone' : 'coachNext');
    this.next.dataset.tooltip = t(done ? 'coachDoneTip' : 'coachNextTip');
  }

  /** Moves the lesson on as the person does what it asked. */
  update(): void {
    const step = this.step;
    if (!step || step === 'tools') return;
    const { sb, rig, clock } = this.stage;
    const p = this.planet!, e = this.earth!;
    const now = performance.now();
    if (step === 'watch') {
      // the two turning into particles is the impact beginning
      if (!this.struck && (sb.matter.clusterOf(p) || sb.matter.clusterOf(e))) this.struck = now;
      if ((this.struck && now - this.struck > 8000) || now - this.entered > 30000) this.go('tools');
      return;
    }
    // another tool is in hand, or took one of them: nothing left to teach here
    if (this.stage.tool !== 'hand' || !sb.world.bodies.includes(p) || !sb.world.bodies.includes(e)) {
      this.drop();
      return;
    }
    // both stay in frame until the viewer moves the camera
    if (rig.movedAt < this.framed && rig.target === e) rig.lead(mul(sub(p.dpos, e.dpos), 0.5));
    if (sb.throws !== this.throws) {
      this.throws = sb.throws;
      // throwing the Earth at the planet counts just as well
      if (sb.thrown.has(p) || sb.thrown.has(e)) {
        if (this.hits(p, e)) {
          clock.userRate = RATE;
          clock.paused = false;
          this.struck = 0;
          this.go('watch');
        } else this.go('miss');
        return;
      }
    }
    if (step === 'miss') {
      if (now - this.entered > 2600) {
        p.pos = add(e.pos, this.apart);
        p.vel = [...e.vel];
        sb.thrown.delete(p);
        sb.thrown.delete(e);
        clock.paused = true;
        this.go('pick');
      }
    } else if (step === 'pick' && this.stage.selected === p) this.go('pull');
    else if (step === 'pull' && this.stage.selected !== p && !this.stage.holding) this.go('pick');
  }

  /** Whether the two will meet, from their closest approach under mutual gravity. */
  private hits(p: Body, e: Body): boolean {
    const r = sub(p.pos, e.pos), v = sub(p.vel, e.vel);
    if (dot(r, v) >= 0) return false;
    const mu = G * Math.max(this.stage.sb.gravity, 0.01) * (p.mass + e.mass);
    const energy = dot(v, v) / 2 - mu / len(r);
    const h = len(cross(r, v));
    const eccentricity = Math.sqrt(Math.max(1 + (2 * energy * h * h) / (mu * mu), 0));
    return (h * h) / (mu * (1 + eccentricity)) < p.radius + e.radius;
  }

  /** Rings the planet, and shows which way to drag. */
  draw(o: Overlay): void {
    if (this.step !== 'pick' && this.step !== 'pull') return;
    const { space } = this.stage;
    const d = space.disc(this.planet!);
    if (!d.visible) return;
    if (this.step === 'pick') {
      o.circle(d.x, d.y, d.r + 8 + 4 * (0.5 + 0.5 * Math.sin(performance.now() / 260)), 'coach-ring');
      return;
    }
    // away from the Earth: the throw goes the other way
    const e = space.disc(this.earth!);
    if (this.stage.holding || !e.r) return;
    const l = Math.hypot(d.x - e.x, d.y - e.y) || 1;
    const ux = (d.x - e.x) / l, uy = (d.y - e.y) / l;
    const h = handleAt(d);
    const from: Point = [h.x + ux * 20, h.y + uy * 20];
    const to: Point = [h.x + ux * 140, h.y + uy * 140];
    o.path([from, to], 'coach-arrow');
    o.path([[to[0] - 11 * ux + 7 * uy, to[1] - 11 * uy - 7 * ux], to, [to[0] - 11 * ux - 7 * uy, to[1] - 11 * uy + 7 * ux]], 'coach-head');
  }
}
