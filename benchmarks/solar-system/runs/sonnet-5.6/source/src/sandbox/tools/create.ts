// Tools that make things: the body catalogue, swarms of rocks, rings and sculpting.

import { type V3, add, sub, mul, len, dot, norm, cross, dist, addScaled, qRotate, clamp } from '../../core/math';
import { MATERIALS } from '../../physics/compositions';
import { makeBody, type Body } from '../../world/world';
import type { BodyDef } from '../../world/catalog';
import { lang } from '../../ui/i18n';
import type { Overlay, Point } from '../../ui/overlay';
import { CATALOGUE, SCULPTURE } from '../catalogue';
import { ToolContext, kmsText } from './context';
import { solveThrow, drawThrow, type Throw } from './aim';
import type { Tool, Pointer, Setting } from './types';
import { say } from './words';

/** Screen speed of the last few samples, pixels per second, and its direction. */
function flick(samples: { x: number; y: number; t: number }[]): { px: number; dx: number; dy: number } {
  if (samples.length < 2) return { px: 0, dx: 0, dy: 0 };
  const a = samples[0], b = samples[samples.length - 1];
  const dx = b.x - a.x, dy = b.y - a.y;
  return { px: (Math.hypot(dx, dy) / Math.max(b.t - a.t, 16)) * 1000, dx, dy };
}

const random = (): number => Math.random() * 2 - 1;

export class BodiesTool implements Tool {
  readonly id = 'bodies' as const;
  private choice = 'mars';
  private inOrbit = false;
  private press: { x: number; y: number; preview: Body | null } | null = null;
  private aim: Throw | null = null;
  private pointer: Pointer | null = null;
  private solved = 0;

  constructor(private ctx: ToolContext) {}

  private get def(): BodyDef | null {
    return CATALOGUE.find((c) => c.def.id === this.choice)?.def ?? null;
  }

  settings(): Setting[] {
    return [
      {
        kind: 'choice', id: 'catalogue', label: say('body'), grid: true, value: this.choice,
        options: [{ id: 'solar', label: say('solarSystem'), swatch: 'solar' }, ...CATALOGUE.map((c) => ({ id: c.def.id, label: c.def.name[lang], swatch: c.swatch }))],
        set: (v) => {
          this.choice = v;
          this.ctx.host.refresh();
        },
      },
      { kind: 'toggle', id: 'orbit', label: say('inOrbit'), value: this.inOrbit, set: (v) => (this.inOrbit = v) },
    ];
  }

  status(): string | null {
    return this.def?.name[lang] ?? say('solarSystem');
  }

  /** Where a click would put the new body. */
  private spot(x: number, y: number, radius: number): V3 {
    const hit = this.ctx.surfaceAt(x, y);
    if (hit) return this.ctx.beside(hit.body, radius, x, y);
    return this.ctx.clearOf(this.ctx.planePoint(x, y, this.ctx.planeOrigin()), radius);
  }

  private ghostAt(x: number, y: number): Body | null {
    const def = this.def;
    if (!def) return null;
    const b = makeBody(def, 'ghost');
    b.pos = this.spot(x, y, def.radius);
    b.dpos = this.ctx.space.toDisplay(b.pos);
    return b;
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    this.aim = null;
    this.press = { x: p.x, y: p.y, preview: this.ghostAt(p.x, p.y) };
    return true;
  }

  move(p: Pointer): void {
    this.pointer = p;
  }

  hover(p: Pointer): void {
    this.pointer = p;
  }

  private pulled(p: Pointer): number {
    return this.press ? Math.hypot(p.x - this.press.x, p.y - this.press.y) : 0;
  }

  private solve(): void {
    const press = this.press, p = this.pointer;
    const body = press?.preview;
    if (!press || !p || !body) return;
    const pull = this.pulled(p);
    if (pull < 14) {
      this.aim = null;
      return;
    }
    const speed = 60000 * Math.pow(Math.min(1, pull / 380), 1.4);
    const base = this.inOrbit ? this.ctx.orbitVelocity(body.pos, body.mass) : this.ctx.restVelocity(body.pos, body.mass);
    this.aim = solveThrow(this.ctx, body, press.x - p.x, press.y - p.y, speed, base);
  }

  frame(): void {
    if (!this.press || !this.pointer) return;
    const now = performance.now();
    if (now - this.solved < 70) return;
    this.solved = now;
    this.solve();
  }

  up(p: Pointer): void {
    this.pointer = p;
    const press = this.press;
    if (press && this.pulled(p) >= 14) this.solve();
    this.press = null;
    const aim = this.aim;
    this.aim = null;
    if (!press) return;
    if (!press.preview) {
      if (this.pulled(p) < 14) {
        this.ctx.host.restart();
        this.ctx.host.toast(say('replaced'));
      }
      return;
    }
    const def = this.def!;
    const pos = press.preview.pos;
    const thrown = aim !== null && Math.hypot(p.x - press.x, p.y - press.y) >= 14;
    const vel = thrown ? aim.vel : this.inOrbit ? this.ctx.orbitVelocity(pos, def.mass) : this.ctx.restVelocity(pos, def.mass);
    const body = this.ctx.insert(def, pos, vel);
    if (thrown) this.ctx.sb.markThrown(body);
  }

  cancel(): void {
    this.press = null;
    this.aim = null;
  }

  deactivate(): void {
    this.cancel();
    this.pointer = null;
  }

  draw(o: Overlay): void {
    const p = this.pointer;
    const def = this.def;
    if (!p || !def) return;
    const body = this.press?.preview;
    const pos = body ? body.pos : this.spot(p.x, p.y, def.radius);
    const s = this.ctx.space.screen(pos);
    if (!s.ok) return;
    const r = Math.max(5, this.ctx.space.pixelsFor(pos, def.radius, def.kind === 'star'));
    o.circle(s.x, s.y, r, 'ghost');
    if (!this.press) {
      if (this.inOrbit) o.text(s.x, s.y + r + 16, say('inOrbit'), 'note', 'middle');
      return;
    }
    const aim = this.aim;
    if (aim) {
      o.line(s.x, s.y, p.x, p.y, 'band');
      o.circle(p.x, p.y, 6, 'knob');
      drawThrow(this.ctx, o, aim, p.x, p.y);
    }
  }
}

export class SwarmTool implements Tool {
  readonly id = 'swarm' as const;
  private amount = 'many';
  private made = 'rock';
  private brush = 'medium';
  private stroke: { lx: number; ly: number; owed: number; samples: { x: number; y: number; t: number }[] } | null = null;
  private pointer: Pointer | null = null;

  constructor(private ctx: ToolContext) {}

  settings(): Setting[] {
    return [
      {
        kind: 'choice', id: 'brush', label: say('brush'), value: this.brush,
        options: [{ id: 'small', label: say('small') }, { id: 'medium', label: say('medium') }, { id: 'large', label: say('large') }],
        set: (v) => {
          this.brush = v;
          this.ctx.host.refresh();
        },
      },
      {
        kind: 'choice', id: 'amount', label: say('amount'), value: this.amount,
        options: [{ id: 'few', label: say('few') }, { id: 'many', label: say('many') }],
        set: (v) => {
          this.amount = v;
          this.ctx.host.refresh();
        },
      },
      {
        kind: 'choice', id: 'made', label: say('made'), value: this.made,
        options: [{ id: 'rock', label: say('rock') }, { id: 'ice', label: say('ice') }],
        set: (v) => {
          this.made = v;
          this.ctx.host.refresh();
        },
      },
    ];
  }

  private get brushPx(): number {
    return this.brush === 'small' ? 26 : this.brush === 'large' ? 90 : 52;
  }

  /** The brush radius in metres around a point. */
  private reach(centre: V3, x: number, y: number): number {
    return Math.max(2e5, dist(centre, this.ctx.planePoint(x + this.brushPx, y, centre)));
  }

  private size(): number {
    return 1.6e4 + Math.random() ** 3 * 7e4;
  }

  /** A puff of rocks around a point, moving with the given velocity. */
  private puff(centre: V3, radius: number, vel: V3, count: number): void {
    const jitter = 25 + len(vel) * 0.025;
    for (let i = 0; i < count; i++) {
      let o: V3;
      do o = [random(), random(), random()];
      while (len(o) > 1);
      const p = add(centre, [o[0] * radius, o[1] * radius, o[2] * radius * 0.3]);
      this.ctx.extras.addRock(p, add(vel, [random() * jitter, random() * jitter, random() * jitter * 0.3]), this.size(), this.made === 'ice');
    }
  }

  /** A meteor storm falling onto a world from the side facing the viewer. */
  private storm(body: Body, dir: V3, count: number): void {
    const g = Math.max(this.ctx.sb.gravity, 0.3);
    const escape = Math.sqrt((2 * 6.6743e-11 * g * body.mass) / body.radius);
    const toCamera = norm(sub(this.ctx.rig.pos, body.dpos));
    const centre = norm(add(dir, mul(toCamera, 0.6)));
    for (let i = 0; i < count; i++) {
      let o: V3;
      do o = [random(), random(), random()];
      while (len(o) > 1);
      const from = norm(add(centre, mul(o, 0.55)));
      const height = body.radius * (2.2 + 2.2 * Math.random());
      const p = addScaled(body.pos, from, height);
      const aim = addScaled(body.pos, norm(add(from, mul(o, 0.3))), body.radius * 0.9);
      const speed = escape * (0.7 + 0.5 * Math.random());
      this.ctx.extras.addRock(p, addScaled(body.vel, norm(sub(aim, p)), speed), this.size(), this.made === 'ice');
    }
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    this.stroke = { lx: p.x, ly: p.y, owed: 0, samples: [{ x: p.x, y: p.y, t: p.time }] };
    return true;
  }

  private velocityAt(centre: V3): { vel: V3; speed: number } {
    const s = this.stroke!;
    const f = flick(s.samples);
    const base = this.ctx.orbitVelocity(centre, 1e15);
    if (f.px < 60) return { vel: base, speed: 0 };
    const speed = 25000 * Math.pow(Math.min(f.px, 2200) / 2200, 1.2);
    return { vel: addScaled(base, this.ctx.worldDirection(centre, f.dx, f.dy), speed), speed };
  }

  move(p: Pointer): void {
    this.pointer = p;
    const s = this.stroke;
    if (!s || !p.dragged) return;
    s.samples.push({ x: p.x, y: p.y, t: p.time });
    while (s.samples.length > 2 && p.time - s.samples[0].t > 140) s.samples.shift();
    const moved = Math.hypot(p.x - s.lx, p.y - s.ly);
    s.lx = p.x;
    s.ly = p.y;
    s.owed += (moved / 6) * (this.amount === 'many' ? 4 : 1.2);
    const count = Math.min(40, Math.floor(s.owed));
    if (count < 1) return;
    s.owed -= count;
    const hit = this.ctx.surfaceAt(p.x, p.y);
    const centre = hit ? addScaled(hit.body.pos, hit.dir, hit.body.radius * 1.5) : this.ctx.planePoint(p.x, p.y, this.ctx.planeOrigin());
    const { vel } = this.velocityAt(centre);
    this.puff(centre, this.reach(centre, p.x, p.y), vel, count);
  }

  up(p: Pointer): void {
    this.pointer = p;
    const s = this.stroke;
    this.stroke = null;
    if (!s || p.dragged) return;
    const many = this.amount === 'many';
    const hit = this.ctx.surfaceAt(p.x, p.y);
    if (hit) {
      this.storm(hit.body, hit.dir, many ? 260 : 80);
      return;
    }
    const centre = this.ctx.planePoint(p.x, p.y, this.ctx.planeOrigin());
    this.puff(centre, this.reach(centre, p.x, p.y) * 1.6, this.ctx.orbitVelocity(centre, 1e15), many ? 320 : 90);
  }

  hover(p: Pointer): void {
    this.pointer = p;
  }

  cancel(): void {
    this.stroke = null;
  }

  deactivate(): void {
    this.stroke = null;
    this.pointer = null;
  }

  draw(o: Overlay): void {
    const p = this.pointer;
    if (!p) return;
    const hit = this.ctx.surfaceAt(p.x, p.y);
    o.circle(p.x, p.y, this.brushPx, this.stroke ? 'brush-on' : 'brush');
    if (this.stroke && p.dragged) {
      const f = flick(this.stroke.samples);
      if (f.px > 60) {
        const speed = 25000 * Math.pow(Math.min(f.px, 2200) / 2200, 1.2);
        const k = Math.min(90, f.px * 0.06) / Math.max(Math.hypot(f.dx, f.dy), 1);
        o.line(p.x, p.y, p.x + f.dx * k, p.y + f.dy * k, 'band');
        o.tag(p.x + 16, p.y + 14, kmsText(speed));
      }
    } else if (hit) {
      o.path(this.ctx.space.surfaceCircle(hit.body, hit.dir, hit.body.radius * 0.45), 'brush');
    }
  }
}

export class RingTool implements Tool {
  readonly id = 'ring' as const;
  private made = 'ice';
  private drag: { host: Body; normal: V3; r0: number; r1: number } | null = null;
  private pointer: Pointer | null = null;

  constructor(private ctx: ToolContext) {}

  settings(): Setting[] {
    return [
      {
        kind: 'choice', id: 'made', label: say('made'), value: this.made,
        options: [{ id: 'ice', label: say('ice') }, { id: 'rock', label: say('rock') }],
        set: (v) => {
          this.made = v;
          this.ctx.host.refresh();
        },
      },
    ];
  }

  private hostAt(p: Pointer): Body | null {
    const direct = this.ctx.bodyAt(p.x, p.y, 30);
    if (direct) return direct;
    let best: Body | null = null;
    let near = 260;
    for (const b of this.ctx.world.bodies) {
      if (b.hidden) continue;
      const d = this.ctx.space.disc(b);
      const off = Math.hypot(p.x - d.x, p.y - d.y) - d.r;
      if (d.visible && off < near) {
        near = off;
        best = b;
      }
    }
    return best;
  }

  private normalOf(host: Body): V3 {
    return norm(qRotate(host.orientation, [0, 0, 1]));
  }

  /** How far from the host, in true metres, the pointer lies in the ring's plane. */
  private radiusAt(host: Body, normal: V3, x: number, y: number): number {
    const { origin, dir } = this.ctx.space.ray(x, y);
    const facing = dot(dir, normal);
    if (Math.abs(facing) > 0.08) {
      const t = dot(sub(host.dpos, origin), normal) / facing;
      if (t > 0) return len(sub(addScaled(origin, dir, t), host.dpos)) / host.factor;
    }
    const d = this.ctx.space.disc(host);
    return (Math.hypot(x - d.x, y - d.y) / Math.max(d.r, 1)) * host.radius;
  }

  private radii(host: Body, a: number, b: number, dragged: boolean): [number, number] {
    const R = host.radius;
    if (!dragged) return [1.4 * R, 2.3 * R];
    const inner = clamp(Math.min(a, b), 1.2 * R, 30 * R);
    return [inner, clamp(Math.max(a, b), inner * 1.1, 40 * R)];
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    const host = this.hostAt(p);
    if (!host) {
      this.ctx.host.toast(say('pressWorld'));
      return false;
    }
    const normal = this.normalOf(host);
    const r = this.radiusAt(host, normal, p.x, p.y);
    this.drag = { host, normal, r0: r, r1: r };
    return true;
  }

  move(p: Pointer): void {
    this.pointer = p;
    const d = this.drag;
    if (d && d.host.alive) d.r1 = this.radiusAt(d.host, d.normal, p.x, p.y);
  }

  hover(p: Pointer): void {
    this.pointer = p;
  }

  up(p: Pointer): void {
    this.pointer = p;
    const d = this.drag;
    this.drag = null;
    if (!d || !d.host.alive) return;
    const [inner, outer] = this.radii(d.host, d.r0, d.r1, p.dragged && Math.abs(d.r1 - d.r0) > d.host.radius * 0.15);
    this.ctx.extras.addRing(d.host, d.normal, inner, outer, this.made === 'ice', 9000);
  }

  cancel(): void {
    this.drag = null;
  }

  deactivate(): void {
    this.drag = null;
    this.pointer = null;
  }

  private circle(host: Body, normal: V3, radius: number): Point[] {
    const a = norm(cross(normal, Math.abs(normal[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const b = cross(normal, a);
    const out: Point[] = [];
    const r = radius * host.factor;
    for (let i = 0; i <= 72; i++) {
      const w = (i / 72) * 2 * Math.PI;
      const q = add(host.dpos, add(mul(a, Math.cos(w) * r), mul(b, Math.sin(w) * r)));
      const s = this.ctx.space.screenOfDisplay(q);
      out.push(s.ok ? [s.x, s.y] : [NaN, NaN]);
    }
    return out;
  }

  draw(o: Overlay): void {
    const d = this.drag;
    const p = this.pointer;
    const host = d?.host ?? (p ? this.hostAt(p) : null);
    if (!host || !host.alive) return;
    const normal = d?.normal ?? this.normalOf(host);
    const [inner, outer] = d && p ? this.radii(host, d.r0, d.r1, p.dragged) : this.radii(host, 0, 0, false);
    const cls = d ? 'aim-path' : 'brush';
    o.path(this.circle(host, normal, inner), cls, true);
    o.path(this.circle(host, normal, outer), cls, true);
  }
}

const SPACING = 2.4e5;
const LIMIT = 16000;

export class SculptTool implements Tool {
  readonly id = 'sculpt' as const;
  private brush = 'medium';
  private canvas: Body | null = null;
  private before: Body | null = null;
  private resume: boolean | null = null;
  private stroke: { at: V3; right: V3; up: V3; normal: V3 } | null = null;
  private pointer: Pointer | null = null;

  constructor(private ctx: ToolContext) {}

  private get reach(): number {
    return this.brush === 'small' ? 6e5 : this.brush === 'large' ? 2.0e6 : 1.1e6;
  }

  settings(): Setting[] {
    const painted = (this.ctx.extras.paint?.points.length ?? 0) > 0;
    return [
      {
        kind: 'choice', id: 'brush', label: say('brush'), value: this.brush,
        options: [{ id: 'small', label: say('small') }, { id: 'medium', label: say('medium') }, { id: 'large', label: say('large') }],
        set: (v) => {
          this.brush = v;
          this.ctx.host.refresh();
        },
      },
      { kind: 'button', id: 'letgo', label: say('letGo'), disabled: !painted, run: () => this.release() },
      { kind: 'button', id: 'erase', label: say('erase'), disabled: !painted, run: () => this.erase() },
    ];
  }

  private hold(): void {
    if (this.resume === null) this.resume = this.ctx.clock.paused;
    this.ctx.clock.paused = true;
  }

  private unhold(): void {
    if (this.resume !== null) this.ctx.clock.paused = this.resume;
    this.resume = null;
  }

  /** An empty spot to paint in, with the camera taken there. */
  private prepare(at: V3 | null): void {
    const ctx = this.ctx;
    const focus = ctx.rig.focus();
    let pos: V3;
    if (at) pos = at;
    else if (focus && focus.alive && focus.def.kind !== 'star') {
      const axes = ctx.space.axes();
      const side = norm([axes.right[0], axes.right[1], 0]);
      pos = addScaled(focus.pos, side, Math.max(45 * focus.radius, 6e7));
    } else {
      pos = ctx.planePoint(window.innerWidth / 2, window.innerHeight / 2, ctx.planeOrigin());
      const sun = ctx.world.sun;
      if (sun && dist(pos, sun.pos) < 6e10) {
        const out = sub(pos, sun.pos);
        pos = addScaled(sun.pos, len(out) > 1e6 ? norm(out) : [0.6, -0.8, 0], 1.3e11);
      }
    }
    pos = ctx.clearOf(pos, 1.2e7);
    const anchor = makeBody(SCULPTURE, 'canvas');
    anchor.radius = anchor.drawn = 3e6;
    anchor.pos = pos;
    anchor.dpos = ctx.space.toDisplay(pos);
    this.before = ctx.rig.focus();
    this.canvas = anchor;
    const dir = norm(sub(ctx.rig.pos, anchor.dpos));
    ctx.rig.flyTo(anchor, { dir: norm([dir[0], dir[1], clamp(dir[2], 0.25, 0.8)]), dist: 4.2e7 });
  }

  activate(): void {
    this.hold();
    const paint = this.ctx.extras.paint;
    if (!paint) this.prepare(null);
  }

  private atCanvas(): boolean {
    return !!this.canvas && this.ctx.rig.focus() === this.canvas;
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    this.hold();
    if (!this.atCanvas()) {
      // the viewer wandered off: paint where they now point
      const paint = this.ctx.extras.paint;
      if (paint && paint.points.length) this.prepare(paint.anchor);
      else this.prepare(this.ctx.planePoint(p.x, p.y, this.ctx.planeOrigin()));
      return true;
    }
    if (this.ctx.rig.mode === 'flight') return true;
    const axes = this.ctx.space.axes();
    const at = this.pointAt(p.x, p.y, axes.forward);
    if (!at) return false;
    this.stroke = { at, right: axes.right, up: axes.up, normal: axes.forward };
    this.dab(at);
    this.ctx.host.refresh();
    return true;
  }

  /** Where the pointer meets the plane through the canvas that faces the viewer. */
  private pointAt(x: number, y: number, normal: V3): V3 | null {
    const anchor = this.canvas!;
    const { origin, dir } = this.ctx.space.ray(x, y);
    const facing = dot(dir, normal);
    if (Math.abs(facing) < 0.05) return null;
    const t = dot(sub(anchor.dpos, origin), normal) / facing;
    if (t <= 0) return null;
    return add(anchor.pos, sub(addScaled(origin, dir, t), anchor.dpos));
  }

  private dab(centre: V3): void {
    let paint = this.ctx.extras.paint;
    if (!paint) {
      paint = { anchor: this.canvas!.pos, spacing: SPACING, points: [], keys: new Set() };
      this.ctx.extras.paint = paint;
    }
    const R = this.reach;
    const n = Math.ceil(R / SPACING);
    const local = sub(centre, paint.anchor);
    const c = local.map((v) => Math.round(v / SPACING));
    for (let i = -n; i <= n; i++) {
      for (let j = -n; j <= n; j++) {
        for (let k = -n; k <= n; k++) {
          const x = (c[0] + i) * SPACING, y = (c[1] + j) * SPACING, z = (c[2] + k) * SPACING;
          if ((x - local[0]) ** 2 + (y - local[1]) ** 2 + (z - local[2]) ** 2 > R * R) continue;
          const key = `${c[0] + i},${c[1] + j},${c[2] + k}`;
          if (paint.keys.has(key)) continue;
          if (paint.points.length >= LIMIT) {
            this.ctx.host.toast(say('full'));
            return;
          }
          paint.keys.add(key);
          const jitter = () => (Math.random() - 0.5) * SPACING * 0.3;
          paint.points.push(add(paint.anchor, [x + jitter(), y + jitter(), z + jitter()]));
        }
      }
    }
  }

  move(p: Pointer): void {
    this.pointer = p;
    const s = this.stroke;
    if (!s) return;
    const at = this.pointAt(p.x, p.y, s.normal);
    if (!at) return;
    const gap = dist(at, s.at);
    const step = this.reach * 0.45;
    if (gap < step * 0.5) return;
    for (let d = step; d < gap; d += step) this.dab(addScaled(s.at, norm(sub(at, s.at)), d));
    this.dab(at);
    s.at = at;
  }

  hover(p: Pointer): void {
    this.pointer = p;
  }

  up(): void {
    this.stroke = null;
    this.ctx.host.refresh();
  }

  cancel(): void {
    this.stroke = null;
  }

  erase(): void {
    this.ctx.extras.paint = null;
    this.ctx.host.refresh();
  }

  space(): boolean {
    if (!this.ctx.extras.paint?.points.length) return false;
    this.release();
    return true;
  }

  /** Gravity takes the painted matter. */
  private release(): void {
    const ctx = this.ctx;
    const paint = ctx.extras.paint;
    this.stroke = null;
    if (!paint || !paint.points.length) return;
    ctx.extras.paint = null;
    const n = paint.points.length;
    let centre: V3 = [0, 0, 0];
    for (const p of paint.points) centre = add(centre, p);
    centre = mul(centre, 1 / n);
    const volume = n * paint.spacing ** 3;
    const mass = 3000 * volume;
    const radius = Math.cbrt((3 * volume) / (4 * Math.PI));
    const offsets = new Float32Array(n * 3);
    paint.points.forEach((p, i) => offsets.set(sub(p, centre), i * 3));
    const body = ctx.insert(SCULPTURE, centre, ctx.orbitVelocity(centre, mass), { mass, radius, omega: [0, 0, 0], orientation: [0, 0, 0, 1] });
    body.dpos = ctx.space.toDisplay(centre);
    body.drawn = radius;
    body.glow = 0;
    if (!ctx.matter.addShape(ctx.world, body, offsets, paint.spacing, MATERIALS.rock.uMelt * 0.8, ctx.sb.gravity)) {
      ctx.sb.remove(body);
      ctx.host.toast(say('full'));
      return;
    }
    this.resume = null;
    ctx.clock.paused = false;
    ctx.sb.linger(`shape:${body.uid}`, 3000, 500);
    if (this.atCanvas()) ctx.rig.retarget(body);
    this.canvas = null;
    ctx.host.refresh();
  }

  frame(): void {
    // pressing play lets the painted shape go
    if (!this.ctx.clock.paused && this.ctx.extras.paint?.points.length) this.release();
  }

  pace(): number | null {
    return 600;
  }

  deactivate(): void {
    this.stroke = null;
    this.pointer = null;
    if (this.ctx.extras.paint?.points.length) this.release();
    else {
      this.ctx.extras.paint = null;
      this.unhold();
      if (this.atCanvas()) this.ctx.rig.retarget(this.before && this.before.alive ? this.before : null);
    }
    this.resume = null;
    this.canvas = null;
  }

  draw(o: Overlay): void {
    const p = this.pointer;
    if (!p || !this.atCanvas() || this.ctx.rig.mode === 'flight') return;
    const d = Math.max(len(sub(this.canvas!.dpos, this.ctx.rig.pos)), 1);
    const r = this.reach / d / this.ctx.space.pixelAngle;
    o.circle(p.x, p.y, r, this.stroke ? 'brush-on' : 'brush');
    if (!this.ctx.extras.paint?.points.length) o.text(window.innerWidth / 2, window.innerHeight * 0.2, say('sculptHint'), 'note', 'middle');
  }
}
