// Tools that move things: the Hand, Launch, Pull, Spin and Clone.

import { G } from '../../world/ephemeris';
import { type V3, add, sub, mul, len, norm, addScaled, clamp } from '../../core/math';
import { FIELD } from '../../physics/sph.wgsl';
import type { SimField } from '../../physics/sim';
import type { Body } from '../../world/world';
import type { BodyDef } from '../../world/catalog';
import { lang } from '../../ui/i18n';
import type { Overlay } from '../../ui/overlay';
import { isCompact } from '../sandbox';
import { PROJECTILES } from '../catalogue';
import { ToolContext, Carrier, kmsText } from './context';
import { solveThrow, drawThrow, escapeSpeed, type Throw } from './aim';
import type { Tool, Pointer, Setting } from './types';
import { say } from './words';

interface Aim {
  body: Body;
  pointer: Pointer;
  shot: Throw | null;
  at: number;
}

/** Where the launch handle sits, beside a body's disc. */
export const handleAt = (d: { x: number; y: number; r: number }): { x: number; y: number } => ({ x: d.x + d.r * 0.72 + 16, y: d.y - d.r * 0.72 - 16 });

export class HandTool implements Tool {
  readonly id = 'hand' as const;
  private carry: Carrier;
  private press: { body: Body | null; x: number; y: number; grabbing?: boolean } | null = null;
  private aim: Aim | null = null;
  private last: Pointer = { x: 0, y: 0, shift: false, time: 0, dragged: false };

  constructor(private ctx: ToolContext) {
    this.carry = new Carrier(ctx);
  }

  settings(): Setting[] {
    return [];
  }

  get carrying(): boolean {
    return this.carry.active;
  }

  /** The launch handle beside the selected body. */
  private handle(): { x: number; y: number; body: Body } | null {
    const body = this.ctx.host.selected;
    if (!body || !body.alive || body.hidden || this.carry.active) return null;
    // a ring over a world that is breaking apart would only be in the way
    if (body.hurt > 0.05 && this.ctx.matter.clusterOf(body)) return null;
    const d = this.ctx.space.disc(body);
    if (!d.visible || d.r > 260) return null;
    return { ...handleAt(d), body };
  }

  down(p: Pointer): boolean {
    this.last = p;
    const h = this.handle();
    if (h && Math.hypot(p.x - h.x, p.y - h.y) < 16) {
      this.aim = { body: h.body, pointer: p, shot: null, at: 0 };
      return true;
    }
    const body = this.ctx.bodyAt(p.x, p.y, 16);
    if (body) {
      this.press = { body, x: p.x, y: p.y };
      return true;
    }
    if (this.ctx.matter.busy && this.ctx.looseAt(p.x, p.y)) {
      this.press = { body: null, x: p.x, y: p.y };
      return true;
    }
    return false;
  }

  move(p: Pointer): void {
    this.last = p;
    if (this.aim) {
      this.aim.pointer = p;
      return;
    }
    if (this.carry.active) {
      this.carry.move(p);
      return;
    }
    const press = this.press;
    if (!press || !p.dragged || press.grabbing) return;
    if (press.body) {
      void this.carry.start(press.body, p);
    } else {
      // a clump of loose matter: gather it into a body and carry that
      press.grabbing = true;
      const ray = this.ctx.space.ray(press.x, press.y);
      const was = this.ctx.clock.paused;
      this.ctx.clock.paused = true;
      void this.ctx.matter.grabAt(this.ctx.world, ray.origin, ray.dir, this.ctx.space.pixelAngle * 8, this.ctx.sb.displayOf).then((body) => {
        if (body && this.press === press) {
          body.dpos = this.ctx.space.toDisplay(body.pos);
          body.drawn = body.radius;
          void this.carry.start(body, this.last, was);
        } else this.ctx.clock.paused = was;
      });
    }
  }

  up(p: Pointer): void {
    this.last = p;
    if (this.aim) {
      this.fire(p);
      return;
    }
    if (this.carry.active) {
      this.carry.release(p);
      this.ctx.host.select(this.press?.body ?? null, false);
    } else if (this.press?.body && !p.dragged) {
      this.ctx.host.select(this.press.body, false);
    }
    this.press = null;
  }

  click(): void {
    this.ctx.host.select(null, false);
  }

  dblclick(p: Pointer): void {
    const body = this.ctx.bodyAt(p.x, p.y, 16);
    if (body) this.ctx.host.select(body, true);
  }

  cancel(): void {
    this.carry.cancel();
    this.aim = null;
    this.press = null;
  }

  hover(p: Pointer): void {
    this.last = p;
  }

  private fire(p: Pointer): void {
    const aim = this.aim!;
    this.aim = null;
    const d = this.ctx.space.disc(aim.body);
    if (Math.hypot(p.x - d.x, p.y - d.y) < 14 || !aim.shot) return;
    const body = aim.body;
    const vel: V3 = [...aim.shot.vel];
    // thrown: the handle has done its job
    this.ctx.host.select(null, false);
    const launch = () => {
      if (!body.alive) return;
      body.vel = vel;
      this.ctx.sb.markThrown(body);
    };
    if (this.ctx.matter.clusterOf(body)) void this.ctx.matter.detach(this.ctx.world, body).then((ok) => ok && launch());
    else launch();
  }

  frame(): void {
    this.carry.frame();
    const aim = this.aim;
    if (!aim) return;
    const now = performance.now();
    if (now - aim.at < 70) return;
    aim.at = now;
    const d = this.ctx.space.disc(aim.body);
    const px = aim.pointer.x - d.x, py = aim.pointer.y - d.y;
    const pull = Math.hypot(px, py);
    if (pull < 14) {
      aim.shot = null;
      return;
    }
    const speed = 60000 * Math.pow(Math.min(1, pull / 380), 1.4);
    aim.shot = solveThrow(this.ctx, aim.body, -px, -py, speed);
  }

  pace(): number | null {
    return null;
  }

  draw(o: Overlay): void {
    if (this.carry.active) {
      this.carry.draw(o, this.last);
      return;
    }
    const aim = this.aim;
    if (aim) {
      const d = this.ctx.space.disc(aim.body);
      o.line(d.x, d.y, aim.pointer.x, aim.pointer.y, 'band');
      o.circle(aim.pointer.x, aim.pointer.y, 6, 'knob');
      if (aim.shot) drawThrow(this.ctx, o, aim.shot, aim.pointer.x, aim.pointer.y);
      return;
    }
    const h = this.handle();
    if (h) {
      const d = this.ctx.space.disc(h.body);
      o.circle(d.x, d.y, d.r + 5, 'mark');
      const hot = Math.hypot(this.last.x - h.x, this.last.y - h.y) < 16;
      o.circle(h.x, h.y, hot ? 10 : 8, 'knob');
      o.circle(h.x, h.y, 2.5, 'knob-dot');
    }
  }
}

export class LaunchTool implements Tool {
  readonly id = 'launch' as const;
  private projectile = 'moon';
  private factor = 1;
  private where = 0;
  private press: Body | null = null;
  private target: Body | null = null;
  private pending: { target: Body; def: BodyDef; sx: number; sy: number; wait: number } | null = null;

  constructor(private ctx: ToolContext) {}

  private speedFor(target: Body | null): number {
    const def = PROJECTILES[this.projectile];
    const t = target ?? this.ctx.world.get('earth') ?? null;
    const M = t?.mass ?? 5.97e24, R = t?.radius ?? 6.371e6;
    return this.factor * escapeSpeed(def.mass, M, def.radius, R, this.ctx.sb.gravity);
  }

  settings(): Setting[] {
    return [
      {
        kind: 'choice', id: 'projectile', label: say('projectile'), value: this.projectile,
        options: Object.entries(PROJECTILES).map(([id, def]) => ({ id, label: def.name[lang] })),
        set: (v) => {
          this.projectile = v;
          this.ctx.host.refresh();
        },
      },
      {
        kind: 'range', id: 'speed', label: say('speed'), min: 1, max: 6, step: 0.1, value: this.factor,
        text: (v) => kmsText((v / this.factor) * this.speedFor(this.target)),
        set: (v) => (this.factor = v),
      },
      {
        kind: 'range', id: 'where', label: say('where'), min: 0, max: 1, step: 0.05, value: this.where,
        text: (v) => (v < 0.03 ? say('centre') : v > 0.97 ? say('edge') : say('offCentre')),
        set: (v) => (this.where = v),
      },
    ];
  }

  down(p: Pointer): boolean {
    this.press = this.ctx.bodyAt(p.x, p.y, 20);
    return this.press !== null;
  }

  up(p: Pointer): void {
    const target = this.press;
    this.press = null;
    if (!target?.alive || p.dragged) return;
    this.fire(target, p);
  }

  hover(p: Pointer): void {
    const t = this.ctx.bodyAt(p.x, p.y, 20);
    if (t && t !== this.target) {
      this.target = t;
      this.ctx.host.refresh();
    }
  }

  private fire(target: Body, p: Pointer): void {
    const def = PROJECTILES[this.projectile];
    const d = this.ctx.space.disc(target);
    this.target = target;
    const shot = { target, def, sx: p.x - d.x, sy: p.y - d.y, wait: 1.5 };
    // the camera goes there first, so the hit is seen from the side
    if (d.r < 80 || this.ctx.rig.focus() !== target) {
      const size = Math.max(target.radius, def.radius);
      this.ctx.rig.flyTo(target, { dir: this.ctx.rig.arrival(target).dir, dist: size * 10 });
      this.pending = shot;
    } else this.spawn(shot);
  }

  private spawn(shot: { target: Body; def: BodyDef; sx: number; sy: number }): void {
    const { target, def } = shot;
    if (!target.alive) return;
    const axes = this.ctx.space.axes();
    const right = norm([axes.right[0], axes.right[1], 0]);
    const u = mul(right, shot.sx < 0 ? -1 : 1);
    const up: V3 = [0, 0, shot.sy <= 0 ? 1 : -1];
    const Rc = def.radius + target.radius;
    const big = Math.max(def.radius, target.radius);
    const D = Rc + 3.6 * big;
    const g = this.ctx.sb.gravity;
    const s = this.speedFor(target);
    const b = this.where * 0.96;
    const mu = G * g * (def.mass + target.mass);
    const vc = Math.sqrt(Math.max(s * s + 2 * mu * (1 / Rc - 1 / D), 1));
    const sinPhi = clamp((b * Rc * vc) / (D * s), 0, 0.85);
    const dir = norm(addScaled(mul(u, -Math.sqrt(1 - sinPhi * sinPhi)), up, sinPhi));
    const body = this.ctx.insert(def, addScaled(target.pos, u, D), add(target.vel, mul(dir, s)), { id: def.id });
    this.ctx.sb.markThrown(body);
    this.ctx.clock.paused = false;
  }

  frame(dt: number): void {
    const p = this.pending;
    if (!p) return;
    p.wait -= dt;
    if (this.ctx.rig.mode !== 'flight' || p.wait <= 0) {
      this.pending = null;
      this.spawn(p);
    }
  }

  status(): string | null {
    return null;
  }

  draw(o: Overlay): void {
    const t = this.target;
    if (!t || !t.alive || t.hidden) return;
    const d = this.ctx.space.disc(t);
    if (!d.visible) return;
    o.circle(d.x, d.y, Math.max(d.r + 6, 12), 'target');
    o.circle(d.x, d.y, Math.max(d.r * this.where, 2), 'brush');
  }

  cancel(): void {
    this.press = null;
    this.pending = null;
  }

  deactivate(): void {
    this.cancel();
    this.target = null;
  }
}

export class PullTool implements Tool {
  readonly id = 'pull' as const;
  private strength = 'gentle';
  private active: Pointer | null = null;
  private pointer: Pointer | null = null;

  constructor(private ctx: ToolContext) {}

  settings(): Setting[] {
    return [
      {
        kind: 'choice', id: 'strength', label: say('strength'), value: this.strength,
        options: [{ id: 'gentle', label: say('gentle') }, { id: 'strong', label: say('strong') }],
        set: (v) => {
          this.strength = v;
          this.ctx.host.refresh();
        },
      },
    ];
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    const near = this.ctx.surfaceAt(p.x, p.y) || this.beside(p) || this.ctx.looseAt(p.x, p.y) || this.tugged(p).length;
    if (!near) return false;
    this.active = p;
    return true;
  }

  move(p: Pointer): void {
    this.pointer = p;
    if (this.active) this.active = p;
  }

  hover(p: Pointer): void {
    this.pointer = p;
  }

  up(): void {
    this.active = null;
  }

  cancel(): void {
    this.active = null;
  }

  deactivate(): void {
    this.active = null;
    this.pointer = null;
  }

  /** A large world just beside the pointer, whose matter a hold draws outward. */
  private beside(p: Pointer): { body: Body; dir: V3; point: V3; reach: number } | null {
    let best: { body: Body; dir: V3; point: V3; reach: number } | null = null;
    let nearest = Infinity;
    for (const b of this.ctx.world.bodies) {
      if (b.hidden || isCompact(b)) continue;
      const d = this.ctx.space.disc(b);
      if (!d.visible || d.r < 40) continue;
      const dx = p.x - d.x, dy = p.y - d.y;
      const gap = Math.hypot(dx, dy) - d.r;
      if (gap <= 0 || gap > Math.max(260, d.r * 1.2) || gap >= nearest) continue;
      const axes = this.ctx.space.axes();
      const dir = norm(add(mul(axes.right, dx), mul(axes.up, -dy)));
      const reach = (gap + d.r) / d.r;
      best = { body: b, dir, point: addScaled(b.pos, dir, b.radius * reach), reach };
      nearest = gap;
    }
    return best;
  }

  /** Whole worlds near the pointer on screen, which a hold can tug along. */
  private tugged(p: Pointer): Body[] {
    return this.ctx.world.bodies.filter((b) => {
      if (b.hidden || isCompact(b) || this.ctx.matter.clusterOf(b)) return false;
      const d = this.ctx.space.disc(b);
      return d.visible && d.r < 40 && Math.hypot(p.x - d.x, p.y - d.y) < 220;
    });
  }

  pace(): number | null {
    const p = this.active;
    return p ? (this.ctx.surfaceAt(p.x, p.y) || this.beside(p) ? 500 : 1800) : null;
  }

  frame(dt: number): SimField[] {
    const p = this.active;
    if (!p) return [];
    const strong = this.strength === 'strong';
    const fields: SimField[] = [];
    const hit = this.ctx.surfaceAt(p.x, p.y);
    const side = hit ? null : this.beside(p);
    const on = hit ?? side;
    if (on && !isCompact(on.body)) {
      const c = this.ctx.live(on.body);
      if (!c) return [];
      const R = on.body.radius;
      const surface = (G * on.body.mass) / (R * R);
      // on the surface: lift it; beside: draw it out to where the pointer is
      const target = side ? side.point : add(on.point, mul(on.dir, R * 0.3));
      const spread = side ? Math.max(1.3, (side.reach - 1) * 1.9) : 1;
      fields.push({ kind: p.shift ? FIELD.repel : FIELD.attract, frame: c.frame, pos: sub(target, c.pos), radius: R * spread * (strong ? 1.35 : 1.1), strength: surface * (strong ? 3.2 : 1.7) });
      fields.push({ kind: FIELD.heat, frame: c.frame, pos: sub(side ? addScaled(on.body.pos, on.dir, R) : on.point, c.pos), radius: R * 0.35, strength: strong ? 1800 : 700 });
      return fields;
    }
    if (hit) {
      // a star gives up glowing gas
      for (let i = 0; i < (strong ? 5 : 2); i++) {
        const out = norm(add(hit.dir, [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]));
        const v = Math.sqrt((G * hit.body.mass) / hit.body.radius) * (0.55 + 0.3 * Math.random());
        this.ctx.extras.addEmber(addScaled(hit.body.pos, out, hit.body.radius * 1.01), add(hit.body.vel, mul(out, v)));
      }
      return [];
    }
    const loose = this.ctx.looseAt(p.x, p.y);
    if (loose) {
      for (const c of this.ctx.matter.clusters) {
        const reach = Math.max(...[...c.pieces].map((q) => q.radius), 1e6);
        if (len(sub(loose, c.pos)) > reach * 12) continue;
        c.quiet = 0;
        fields.push({ kind: p.shift ? FIELD.repel : FIELD.attract, frame: c.frame, pos: sub(loose, c.pos), radius: reach * 0.8, strength: strong ? 14 : 6 });
      }
      return fields;
    }
    // nothing under the pointer: a tug on the whole worlds around it
    const a = (strong ? 4 : 0.8) * (p.shift ? -1 : 1);
    const span = dt * (this.ctx.clock.paused ? 0 : this.ctx.clock.rate);
    for (const b of this.tugged(p)) {
      const goal = this.ctx.planePoint(p.x, p.y, b.pos);
      const to = sub(goal, b.pos);
      if (len(to) > b.radius) b.vel = addScaled(b.vel, norm(to), a * span);
    }
    return [];
  }

  draw(o: Overlay): void {
    const p = this.pointer;
    if (!p) return;
    const hit = this.ctx.surfaceAt(p.x, p.y);
    const on = hit ?? this.beside(p);
    if (on) {
      o.path(this.ctx.space.surfaceCircle(on.body, on.dir, on.body.radius * (this.strength === 'strong' ? 0.55 : 0.4)), this.active ? 'brush-on' : 'brush');
      if (!hit) {
        const s = this.ctx.space.screen(addScaled(on.body.pos, on.dir, on.body.radius));
        o.line(s.x, s.y, p.x, p.y, 'tether');
        o.circle(p.x, p.y, this.active ? 10 : 14, this.active ? 'brush-on' : 'brush');
      }
      return;
    }
    o.circle(p.x, p.y, this.active ? 14 : 20, this.active ? 'brush-on' : 'brush');
    if (this.active) {
      for (const b of this.tugged(this.active)) {
        const d = this.ctx.space.disc(b);
        o.line(d.x, d.y, p.x, p.y, 'tether');
      }
    }
  }
}

export class SpinTool implements Tool {
  readonly id = 'spin' as const;
  private drag: { body: Body; angle: number } | null = null;
  private pending: V3 = [0, 0, 0];
  private wait = 0;
  private last: Body | null = null;

  constructor(private ctx: ToolContext) {}

  settings(): Setting[] {
    return [{ kind: 'button', id: 'stop', label: say('stopSpin'), disabled: !this.last?.alive, run: () => this.stop() }];
  }

  private angleOf(body: Body, p: Pointer): number {
    const d = this.ctx.space.disc(body);
    return Math.atan2(p.y - d.y, p.x - d.x);
  }

  down(p: Pointer): boolean {
    let body = this.ctx.bodyAt(p.x, p.y, 30);
    if (!body) {
      let best = 220;
      for (const b of this.ctx.world.bodies) {
        if (b.hidden) continue;
        const d = this.ctx.space.disc(b);
        const off = Math.hypot(p.x - d.x, p.y - d.y) - d.r;
        if (d.visible && off < best) {
          best = off;
          body = b;
        }
      }
    }
    if (!body) return false;
    if (body.def.kind === 'blackhole') {
      this.ctx.host.toast(say('notHole'));
      return false;
    }
    this.drag = { body, angle: this.angleOf(body, p) };
    this.last = body;
    this.ctx.host.refresh();
    return true;
  }

  move(p: Pointer): void {
    const drag = this.drag;
    if (!drag || !drag.body.alive) return;
    const angle = this.angleOf(drag.body, p);
    let d = angle - drag.angle;
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    drag.angle = angle;
    const body = drag.body;
    // a full circle adds about a third of the break-up rate
    const rate = 0.36 * Math.sqrt((G * body.mass) / body.radius ** 3) * (d / (2 * Math.PI));
    let change = mul(this.ctx.space.axes().forward, rate);
    // past break-up it sheds; spinning far beyond that would only blow it apart
    const limit = 1.15 * Math.sqrt((G * body.mass) / body.radius ** 3);
    const next = add(body.omega, change);
    if (len(next) > limit) change = sub(mul(norm(next), limit), body.omega);
    this.pending = add(this.pending, change);
    body.omega = add(body.omega, change);
    body.spinRate = len(body.omega);
    if (body.def.kind === 'star') this.flatten(body);
  }

  private flatten(star: Body): void {
    const f = clamp((1.25 * len(star.omega) ** 2 * star.radius ** 3) / (G * star.mass), 0, 0.45);
    star.def = { ...star.def, appearance: { ...star.def.appearance, flattening: f } };
    if (len(star.omega) > 0) star.frame = star.orientation;
  }

  up(): void {
    this.drag = null;
    this.ctx.host.refresh();
  }

  cancel(): void {
    this.drag = null;
  }

  private stop(): void {
    const body = this.last;
    if (!body?.alive) return;
    const omega: V3 = [...body.omega];
    body.omega = [0, 0, 0];
    body.spinRate = 0;
    if (body.def.kind === 'star') this.flatten(body);
    const c = this.ctx.matter.clusterOf(body);
    if (c) this.ctx.matter.blast(c, [{ kind: FIELD.twirl, pos: body.pos, radius: body.radius * 1.8, dir: mul(omega, -1) }], 12000);
    this.ctx.host.refresh();
  }

  frame(dt: number): void {
    this.wait -= dt;
    if (this.wait > 0 || len(this.pending) === 0) return;
    this.wait = 0.12;
    const change = this.pending;
    this.pending = [0, 0, 0];
    const body = this.last;
    if (!body?.alive || isCompact(body)) return;
    // newly made or woken particles already carry the body's new rotation
    const was = this.ctx.matter.clusterOf(body);
    const c = this.ctx.live(body);
    if (c && was) this.ctx.matter.blast(c, [{ kind: FIELD.twirl, pos: body.pos, radius: body.radius * 1.8, dir: change }], 12000);
  }

  pace(): number | null {
    return this.drag ? 900 : null;
  }

  status(): string | null {
    const b = this.last;
    if (!b?.alive) return null;
    const w = len(b.omega);
    if (w < 1e-7) return null;
    const hours = (2 * Math.PI) / w / 3600;
    const text = hours >= 1 ? `${(Math.round(hours * 10) / 10).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US')} ${say('hours')}` : `${Math.round(hours * 60)} ${say('minutes')}`;
    return `${say('day')} ${text}`;
  }

  draw(o: Overlay): void {
    const body = this.drag?.body;
    if (!body) return;
    const d = this.ctx.space.disc(body);
    o.circle(d.x, d.y, d.r + 26, 'orbit-guide');
    const status = this.status();
    if (status) o.tag(d.x - 80, d.y + d.r + 36, status);
  }
}

export class CloneTool implements Tool {
  readonly id = 'clone' as const;
  private carry: Carrier;
  private press: Body | null = null;
  private making = false;
  private last: Pointer = { x: 0, y: 0, shift: false, time: 0, dragged: false };

  constructor(private ctx: ToolContext) {
    this.carry = new Carrier(ctx);
  }

  settings(): Setting[] {
    return [];
  }

  down(p: Pointer): boolean {
    this.last = p;
    this.press = this.ctx.bodyAt(p.x, p.y, 16);
    if (!this.press && this.ctx.matter.busy && this.ctx.looseAt(p.x, p.y)) {
      this.ctx.host.toast(say('pressWorld'));
    }
    return this.press !== null;
  }

  move(p: Pointer): void {
    this.last = p;
    if (this.carry.active) {
      this.carry.move(p);
      return;
    }
    if (!this.press || !p.dragged || this.making) return;
    this.making = true;
    const source = this.press;
    const resume = this.ctx.clock.paused;
    this.ctx.clock.paused = true;
    void this.copy(source).then((copy) => {
      this.making = false;
      if (copy && this.press === source) void this.carry.start(copy, this.last, resume);
      else {
        this.ctx.clock.paused = resume;
        if (copy) this.ctx.sb.remove(copy);
      }
    });
  }

  private async copy(src: Body): Promise<Body | null> {
    const ctx = this.ctx;
    const copy = ctx.insert(src.def, [...src.pos], [...src.vel], { mass: src.mass, radius: src.radius, omega: [...src.omega], orientation: [...src.orientation], id: src.def.id });
    copy.fragment = src.fragment;
    copy.hurt = src.hurt;
    copy.frost = src.frost;
    copy.glow = src.glow;
    copy.dpos = [...src.dpos];
    copy.factor = src.factor;
    copy.drawn = src.drawn;
    if (ctx.matter.clusterOf(src) || ctx.matter.isFrozen(src)) {
      if (!(await ctx.matter.copyBody(ctx.world, src, copy))) {
        ctx.sb.remove(copy);
        ctx.host.toast(say('full'));
        return null;
      }
    }
    return copy;
  }

  up(p: Pointer): void {
    this.last = p;
    if (this.carry.active) {
      this.carry.release(p);
    } else if (this.press && !p.dragged) this.ctx.host.toast(say('dragCopy'));
    this.press = null;
  }

  cancel(): void {
    this.carry.cancel();
    this.press = null;
  }

  hover(p: Pointer): void {
    this.last = p;
  }

  frame(): void {
    this.carry.frame();
  }

  draw(o: Overlay): void {
    if (this.carry.active) {
      this.carry.draw(o, this.last);
      return;
    }
    const b = this.ctx.bodyAt(this.last.x, this.last.y, 16);
    if (b) {
      const d = this.ctx.space.disc(b);
      o.circle(d.x, d.y, d.r + 6, 'mark');
      o.circle(d.x + d.r * 0.3 + 6, d.y - d.r * 0.3 - 6, d.r + 6, 'mark-faint');
    }
  }
}
