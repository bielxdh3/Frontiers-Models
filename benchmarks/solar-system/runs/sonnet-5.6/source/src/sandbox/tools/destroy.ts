// Tools that break things: Laser, Slice, Bomb and Black hole.

import { G } from '../../world/ephemeris';
import { type V3, add, sub, mul, len, dot, norm, cross, addScaled, qRotate, qConj, clamp } from '../../core/math';
import { FIELD } from '../../physics/sph.wgsl';
import type { SimField } from '../../physics/sim';
import type { Body } from '../../world/world';
import { lang } from '../../ui/i18n';
import type { Overlay } from '../../ui/overlay';
import { isCompact } from '../sandbox';
import { blackHole, captureRadius, EARTH_MASS, SUN_MASS } from '../catalogue';
import type { Cluster } from '../matter';
import { ToolContext } from './context';
import type { Tool, Pointer, Setting } from './types';
import { say } from './words';

const escapeFrom = (b: Body): number => Math.sqrt((2 * G * b.mass) / b.radius);

/** Clusters whose matter lies near a point, with the size of the bodies in them. */
function nearClusters(ctx: ToolContext, p: V3): { c: Cluster; size: number }[] {
  const out: { c: Cluster; size: number }[] = [];
  for (const c of ctx.matter.clusters) {
    const size = Math.max(...[...c.pieces].map((q) => q.radius), 1e6);
    if (len(sub(p, c.pos)) < size * 14) out.push({ c, size });
  }
  return out;
}

/** What is under the pointer: a world, or a point of loose matter, or nothing. */
function target(ctx: ToolContext, x: number, y: number): { body: Body | null; point: V3; dir: V3 } | null {
  const hit = ctx.surfaceAt(x, y);
  if (hit) return hit;
  const loose = ctx.looseAt(x, y);
  if (!loose) return null;
  return { body: null, point: loose, dir: norm(sub(ctx.rig.pos, ctx.space.toDisplay(loose))) };
}

/** A star answers with a flare: glowing gas thrown up from where it was touched. */
function flare(ctx: ToolContext, star: Body, dir: V3, count: number, lift: number): void {
  const v = Math.sqrt((G * star.mass) / star.radius);
  for (let i = 0; i < count; i++) {
    const out = norm(add(dir, [(Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.45]));
    const speed = v * lift * (0.75 + 0.5 * Math.random());
    ctx.extras.addEmber(addScaled(star.pos, out, star.radius * 1.01), add(star.vel, mul(out, speed)));
  }
}

export class LaserTool implements Tool {
  readonly id = 'laser' as const;
  private power = 'strong';
  private width = 'narrow';
  private pointer: Pointer | null = null;
  private on = false;
  private held = 0;

  constructor(private ctx: ToolContext) {}

  settings(): Setting[] {
    return [
      {
        kind: 'choice', id: 'power', label: say('power'), value: this.power,
        options: [{ id: 'gentle', label: say('gentle') }, { id: 'strong', label: say('strong') }, { id: 'max', label: say('max') }],
        set: (v) => {
          this.power = v;
          this.ctx.host.refresh();
        },
      },
      {
        kind: 'choice', id: 'width', label: say('width'), value: this.width,
        options: [{ id: 'narrow', label: say('narrow') }, { id: 'wide', label: say('wide') }],
        set: (v) => {
          this.width = v;
          this.ctx.host.refresh();
        },
      },
    ];
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    const t = target(this.ctx, p.x, p.y);
    if (!t) return false;
    if (t.body?.def.kind === 'blackhole') {
      this.ctx.host.toast(say('notHole'));
      return false;
    }
    this.on = true;
    this.held = 0;
    this.ctx.clock.paused = false;
    return true;
  }

  move(p: Pointer): void {
    this.pointer = p;
  }

  hover(p: Pointer): void {
    this.pointer = p;
  }

  up(): void {
    this.on = false;
  }

  cancel(): void {
    this.on = false;
  }

  deactivate(): void {
    this.on = false;
    this.pointer = null;
  }

  pace(): number | null {
    return this.on ? 450 : null;
  }

  frame(dt: number): SimField[] {
    const p = this.pointer;
    if (!this.on || !p) return [];
    this.held += dt;
    const t = target(this.ctx, p.x, p.y);
    if (!t) return [];
    const beam = this.ctx.space.ray(p.x, p.y).dir;
    const power = this.power === 'gentle' ? 1.2e4 : this.power === 'max' ? 9e4 : 3.5e4;
    const fields: SimField[] = [];
    const body = t.body;
    if (body?.def.kind === 'star') {
      flare(this.ctx, body, t.dir, this.power === 'max' ? 8 : 4, 0.55);
      this.ctx.sb.flash(t.point, body.radius * 0.07, 1.1, 0.2);
      return [];
    }
    if (body && !isCompact(body)) {
      const c = this.ctx.live(body);
      if (!c) return [];
      const R = body.radius;
      const g = (G * body.mass) / (R * R);
      const radius = R * (this.width === 'wide' ? 0.13 : 0.065);
      // held in one place it bores deeper, and at length right through
      const depth = R * (0.3 + 0.25 + Math.min(2.2, this.held * (this.power === 'max' ? 0.7 : 0.35)));
      fields.push({ kind: FIELD.laser, frame: c.frame, pos: sub(addScaled(t.point, beam, -R * 0.3), c.pos), radius, dir: beam, strength: power, extra: depth, extra2: g * 1.7 });
      this.ctx.sb.flash(t.point, R * 0.035, 0.85, 0.12);
      return fields;
    }
    for (const { c, size } of nearClusters(this.ctx, t.point)) {
      c.quiet = 0;
      const radius = size * (this.width === 'wide' ? 0.13 : 0.065);
      fields.push({ kind: FIELD.laser, frame: c.frame, pos: sub(addScaled(t.point, beam, -size), c.pos), radius, dir: beam, strength: power, extra: size * 3, extra2: 3 });
    }
    this.ctx.sb.flash(t.point, 2e5, 0.7, 0.12);
    return fields;
  }

  draw(o: Overlay): void {
    const p = this.pointer;
    if (!p) return;
    if (this.on) {
      const x = p.x + window.innerWidth * 0.16, y = -30;
      o.line(x, y, p.x, p.y, 'beam');
      o.line(x, y, p.x, p.y, 'beam-core');
      o.circle(p.x, p.y, 4, 'beam-spot');
      return;
    }
    const hit = this.ctx.surfaceAt(p.x, p.y);
    if (hit && !isCompact(hit.body)) o.path(this.ctx.space.surfaceCircle(hit.body, hit.dir, hit.body.radius * (this.width === 'wide' ? 0.13 : 0.065)), 'cut');
    else o.circle(p.x, p.y, 5, 'cut');
  }
}

export class SliceTool implements Tool {
  readonly id = 'slice' as const;
  private push = 0.45;
  private line: { x0: number; y0: number; x1: number; y1: number } | null = null;
  private flashes: { x0: number; y0: number; x1: number; y1: number; age: number }[] = [];
  private pointer: Pointer | null = null;

  constructor(private ctx: ToolContext) {}

  settings(): Setting[] {
    return [
      {
        kind: 'range', id: 'push', label: say('push'), min: 0, max: 1.3, step: 0.05, value: this.push,
        text: (v) => (v < 0.03 ? say('none') : `${Math.round(v * 100)}%`),
        set: (v) => (this.push = v),
      },
    ];
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    this.line = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
    return true;
  }

  move(p: Pointer): void {
    this.pointer = p;
    if (this.line) {
      this.line.x1 = p.x;
      this.line.y1 = p.y;
    }
  }

  hover(p: Pointer): void {
    this.pointer = p;
  }

  /** Bodies the line passes across, on screen. */
  private crossed(l: { x0: number; y0: number; x1: number; y1: number }): Body[] {
    const dx = l.x1 - l.x0, dy = l.y1 - l.y0;
    const L2 = Math.max(dx * dx + dy * dy, 1);
    return this.ctx.world.bodies.filter((b) => {
      if (b.hidden) return false;
      const d = this.ctx.space.disc(b);
      if (!d.visible || d.r < 3) return false;
      const t = clamp(((d.x - l.x0) * dx + (d.y - l.y0) * dy) / L2, 0, 1);
      return Math.hypot(l.x0 + dx * t - d.x, l.y0 + dy * t - d.y) < d.r * 0.96;
    });
  }

  up(p: Pointer): void {
    this.pointer = p;
    const l = this.line;
    this.line = null;
    if (!l || Math.hypot(l.x1 - l.x0, l.y1 - l.y0) < 18) return;
    this.cut(l);
  }

  private cut(l: { x0: number; y0: number; x1: number; y1: number }): void {
    const ctx = this.ctx;
    const a = ctx.space.ray(l.x0, l.y0), b = ctx.space.ray(l.x1, l.y1);
    const n = norm(cross(a.dir, b.dir));
    const mid = ctx.space.ray((l.x0 + l.x1) / 2, (l.y0 + l.y1) / 2);
    let done = false;
    for (const body of this.crossed(l)) {
      if (body.def.kind === 'blackhole') {
        ctx.host.toast(say('notHole'));
        continue;
      }
      if (body.def.kind === 'star') {
        ctx.host.toast(say('notStar'));
        flare(ctx, body, norm(sub(ctx.rig.pos, body.dpos)), 60, 0.6);
        continue;
      }
      const c = ctx.live(body);
      if (!c) continue;
      done = true;
      const R = body.radius;
      const offset = dot(sub(mid.origin, body.dpos), n) / body.factor;
      const point = addScaled(body.pos, n, offset);
      ctx.matter.blast(c, [{ kind: FIELD.cut, pos: point, dir: n, radius: R * 0.055, extra: R * 1.7, strength: this.push * escapeFrom(body) * 0.55, extra2: 3.2e6 }], Math.max(8000, escapeFrom(body)));
      // a flash where the blade entered
      for (let k = -2; k <= 2; k++) {
        const along = norm(cross(n, mid.dir));
        const surface = addScaled(point, along, (k / 2) * R * 0.85);
        ctx.sb.flash(addScaled(surface, mid.dir, -Math.sqrt(Math.max(0, R * R - ((k / 2) * R * 0.85) ** 2))), R * 0.09, 1.3, 0.5);
      }
    }
    // loose matter and debris under the line are cut too
    if (!done && ctx.matter.busy) {
      const loose = ctx.looseAt((l.x0 + l.x1) / 2, (l.y0 + l.y1) / 2);
      if (loose) {
        for (const { c, size } of nearClusters(ctx, loose)) {
          done = true;
          ctx.matter.blast(c, [{ kind: FIELD.cut, pos: loose, dir: n, radius: size * 0.055, extra: size * 3, strength: this.push * 1500, extra2: 3.2e6 }]);
        }
      }
    }
    if (done) this.flashes.push({ ...l, age: 0 });
  }

  cancel(): void {
    this.line = null;
  }

  deactivate(): void {
    this.line = null;
    this.pointer = null;
    this.flashes = [];
  }

  pace(): number | null {
    return this.flashes.length ? 400 : null;
  }

  frame(dt: number): void {
    for (const f of this.flashes) f.age += dt;
    this.flashes = this.flashes.filter((f) => f.age < 0.45);
  }

  draw(o: Overlay): void {
    for (const f of this.flashes) o.line(f.x0, f.y0, f.x1, f.y1, f.age < 0.2 ? 'slash' : 'slash-fade');
    const l = this.line;
    if (l) {
      o.line(l.x0, l.y0, l.x1, l.y1, 'cut');
      o.circle(l.x0, l.y0, 3, 'knob-dot');
      o.circle(l.x1, l.y1, 3, 'knob-dot');
      for (const b of this.crossed(l)) {
        const d = this.ctx.space.disc(b);
        o.circle(d.x, d.y, d.r + 6, 'target');
      }
      return;
    }
    const p = this.pointer;
    if (p) {
      o.line(p.x - 12, p.y + 7, p.x + 12, p.y - 7, 'cut');
    }
  }
}

export class BombTool implements Tool {
  readonly id = 'bomb' as const;
  private depth = 'surface';
  private charge: { body: Body | null; dir: V3; point: V3; t: number } | null = null;
  private pointer: Pointer | null = null;

  constructor(private ctx: ToolContext) {}

  settings(): Setting[] {
    return [
      {
        kind: 'choice', id: 'depth', label: say('depth'), value: this.depth,
        options: [{ id: 'surface', label: say('surface') }, { id: 'core', label: say('core') }],
        set: (v) => {
          this.depth = v;
          this.ctx.host.refresh();
        },
      },
    ];
  }

  private level(): number {
    return this.charge ? clamp(this.charge.t / 2.4, 0.04, 1) : 0;
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    const t = target(this.ctx, p.x, p.y);
    if (!t) return false;
    if (t.body?.def.kind === 'blackhole') {
      this.ctx.host.toast(say('notHole'));
      return false;
    }
    this.charge = { body: t.body, dir: t.body ? qRotate(qConj(t.body.orientation), t.dir) : t.dir, point: t.point, t: 0 };
    return true;
  }

  move(p: Pointer): void {
    this.pointer = p;
  }

  hover(p: Pointer): void {
    this.pointer = p;
  }

  frame(dt: number): void {
    if (this.charge) this.charge.t += dt;
  }

  up(): void {
    const ch = this.charge;
    if (!ch) return;
    const level = this.level();
    this.charge = null;
    this.ctx.clock.paused = false;
    this.detonate(ch.body, ch.body ? qRotate(ch.body.orientation, ch.dir) : ch.dir, ch.point, level);
  }

  private detonate(body: Body | null, dir: V3, point: V3, level: number): void {
    const ctx = this.ctx;
    if (body && !body.alive) return;
    if (body?.def.kind === 'star') {
      flare(ctx, body, dir, Math.round(40 + 260 * level), 0.5 + 0.55 * level);
      ctx.sb.flash(addScaled(body.pos, dir, body.radius), body.radius * (0.2 + 0.5 * level), 2.5, 1.4);
      ctx.extras.addRipple(body, dir);
      return;
    }
    if (body) {
      const c = ctx.live(body);
      if (!c) return;
      const R = body.radius;
      const v = escapeFrom(body);
      const deep = this.depth === 'core';
      const centre = deep ? body.pos : addScaled(body.pos, dir, R * 0.9);
      // a small charge leaves a crater; only the full one reaches round the world
      const radius = deep ? R * 1.15 : R * (0.16 + 0.66 * level * level);
      ctx.matter.blast(c, [{ kind: FIELD.impulse, pos: centre, radius, strength: v * (deep ? 0.25 + 1.35 * level : 0.3 + 1.1 * level), extra: 6.5e6 * (0.3 + 0.7 * level) }], Math.max(12000, v * 2));
      ctx.sb.flash(addScaled(body.pos, dir, R * 1.02), R * (0.3 + 0.9 * level), 2.2 + level, 1.1);
      if (level > 0.6) ctx.extras.flash = Math.max(ctx.extras.flash, deep ? 0.5 : 0.3);
      return;
    }
    for (const { c, size } of nearClusters(ctx, point)) {
      ctx.matter.blast(c, [{ kind: FIELD.impulse, pos: point, radius: size * (0.3 + level), strength: 600 + 5000 * level, extra: 5e6 * level }]);
    }
    ctx.sb.flash(point, 4e5 + 3e6 * level, 2, 0.9);
  }

  cancel(): void {
    this.charge = null;
  }

  deactivate(): void {
    this.charge = null;
    this.pointer = null;
  }

  pace(): number | null {
    return this.charge ? 300 : null;
  }

  draw(o: Overlay): void {
    const p = this.pointer;
    if (!p) return;
    const ch = this.charge;
    const level = this.level();
    const body = ch ? ch.body : (this.ctx.surfaceAt(p.x, p.y)?.body ?? null);
    const dir = ch?.body ? qRotate(ch.body.orientation, ch.dir) : ch ? ch.dir : this.ctx.surfaceAt(p.x, p.y)?.dir;
    if (body && dir && !isCompact(body)) {
      const d = this.ctx.space.disc(body);
      if (this.depth === 'core') {
        o.circle(d.x, d.y, d.r * 1.08, ch ? 'brush-on' : 'brush');
        o.circle(d.x, d.y, Math.max(3, d.r * 0.2 * (0.3 + level)), 'charge');
      } else o.path(this.ctx.space.surfaceCircle(body, dir, body.radius * (0.16 + 0.66 * (ch ? level * level : 0.1))), ch ? 'brush-on' : 'brush');
    } else o.circle(p.x, p.y, 8 + 22 * level, ch ? 'brush-on' : 'brush');
    if (ch) o.tag(p.x + 16, p.y + 14, `${Math.round(level * 100)}%`);
  }
}

export class BlackHoleTool implements Tool {
  readonly id = 'blackhole' as const;
  /** Position on a logarithmic mass scale from a planet to a large star. */
  /** About two and a half Jupiters: enough to tear a planet apart while you watch. */
  private dial = 0.48;
  private pointer: Pointer | null = null;
  private press: Body | null = null;

  constructor(private ctx: ToolContext) {}

  private get mass(): number {
    return Math.exp(Math.log(EARTH_MASS * 0.2) + (Math.log(SUN_MASS * 20) - Math.log(EARTH_MASS * 0.2)) * this.dial);
  }

  private massText(m: number): string {
    const loc = lang === 'pt' ? 'pt-BR' : 'en-US';
    if (m > SUN_MASS * 0.05) return `${(Math.round((m / SUN_MASS) * 10) / 10).toLocaleString(loc)} ${say('suns')}`;
    const e = m / EARTH_MASS;
    return `${(e < 10 ? Math.round(e * 10) / 10 : Math.round(e)).toLocaleString(loc)} ${say('earths')}`;
  }

  settings(): Setting[] {
    return [
      {
        kind: 'range', id: 'mass', label: say('massOf'), min: 0, max: 1, step: 0.01, value: this.dial,
        text: (v) => this.massText(Math.exp(Math.log(EARTH_MASS * 0.2) + (Math.log(SUN_MASS * 20) - Math.log(EARTH_MASS * 0.2)) * v)),
        set: (v) => (this.dial = v),
      },
    ];
  }

  private hole(x: number, y: number): Body | null {
    return this.ctx.bodyAt(x, y, 18, (b) => b.def.kind === 'blackhole');
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    this.press = this.hole(p.x, p.y);
    return true;
  }

  hover(p: Pointer): void {
    this.pointer = p;
  }

  up(p: Pointer): void {
    this.pointer = p;
    if (p.dragged) return;
    const existing = this.press;
    this.press = null;
    if (existing && existing.alive) {
      this.ctx.sb.remove(existing);
      return;
    }
    const mass = this.mass;
    const radius = captureRadius(mass);
    const on = this.ctx.surfaceAt(p.x, p.y);
    const pos = on ? this.ctx.beside(on.body, radius, p.x, p.y) : this.ctx.planePoint(p.x, p.y, this.ctx.planeOrigin());
    const body = this.ctx.insert(blackHole(mass), pos, this.ctx.orbitVelocity(pos, mass), { mass, radius });
    this.ctx.sb.flash(pos, radius * 6, 1.6, 0.9);
    body.drawn = radius;
    this.ctx.clock.paused = false;
  }

  cancel(): void {
    this.press = null;
  }

  deactivate(): void {
    this.press = null;
    this.pointer = null;
  }

  draw(o: Overlay): void {
    const p = this.pointer;
    if (!p) return;
    const h = this.hole(p.x, p.y);
    if (h) {
      const d = this.ctx.space.disc(h);
      const r = Math.max(14, d.r * 3);
      o.circle(d.x, d.y, r, 'target');
      o.line(d.x - 5, d.y - 5, d.x + 5, d.y + 5, 'cross');
      o.line(d.x + 5, d.y - 5, d.x - 5, d.y + 5, 'cross');
      return;
    }
    const pos = this.ctx.planePoint(p.x, p.y, this.ctx.planeOrigin());
    const r = Math.max(9, this.ctx.space.pixelsFor(pos, captureRadius(this.mass)));
    o.circle(p.x, p.y, r, 'ghost');
    o.circle(p.x, p.y, r * 2.6, 'orbit-guide');
    o.tag(p.x + r + 8, p.y + r + 4, this.massText(this.mass));
  }
}
