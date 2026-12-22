// Tools that change what things are: Mass, Heat, Material, Gravity, Supernova,
// Antimatter and X-ray.

import { G, poleFrame } from '../../world/ephemeris';
import { type V3, add, sub, mul, len, dot, norm, addScaled, rotateAround, clamp } from '../../core/math';
import { FIELD } from '../../physics/sph.wgsl';
import type { SimField } from '../../physics/sim';
import type { Body } from '../../world/world';
import { BODY_BY_ID } from '../../world/catalog';
import { lang } from '../../ui/i18n';
import type { Overlay } from '../../ui/overlay';
import { isCompact } from '../sandbox';
import { remade, WHITE_DWARF, EARTH_MASS, SUN_MASS, type MATERIAL_LOOKS } from '../catalogue';
import { ToolContext } from './context';
import type { Tool, Pointer, Setting } from './types';
import { say } from './words';

const locale = (): string => (lang === 'pt' ? 'pt-BR' : 'en-US');
const num = (v: number, digits = 1): string => (v >= 100 ? Math.round(v) : Math.round(v * 10 ** digits) / 10 ** digits).toLocaleString(locale());

export const massText = (m: number): string => (m > SUN_MASS * 0.05 ? `${num(m / SUN_MASS, 2)} ${say('suns')}` : `${num(m / EARTH_MASS, m < EARTH_MASS * 0.1 ? 3 : 2)} ${say('earths')}`);

export class MassTool implements Tool {
  readonly id = 'mass' as const;
  private body: Body | null = null;
  private base = { mass: 1, radius: 1 };
  private mf = 0;
  private sf = 0;
  private press: Body | null = null;
  private applying = false;
  private pending = false;
  private pointer: Pointer | null = null;

  constructor(private ctx: ToolContext) {}

  private get mass(): number {
    return this.base.mass * 10 ** this.mf;
  }

  private get radius(): number {
    return this.base.radius * 2 ** this.sf;
  }

  settings(): Setting[] {
    if (!this.body?.alive) return [];
    return [
      {
        kind: 'range', id: 'mass', label: say('massOf'), min: -1, max: 2, step: 0.05, value: this.mf,
        text: (v) => massText(this.base.mass * 10 ** v),
        set: (v) => {
          this.mf = v;
          this.apply();
        },
      },
      {
        kind: 'range', id: 'size', label: say('size'), min: -1, max: 1.6, step: 0.05, value: this.sf,
        text: (v) => `${Math.round((this.base.radius * 2 ** v) / 1000).toLocaleString(locale())} km`,
        set: (v) => {
          this.sf = v;
          this.apply();
        },
      },
      {
        kind: 'button', id: 'reset', label: say('reset'), disabled: this.mf === 0 && this.sf === 0,
        run: () => {
          this.mf = this.sf = 0;
          this.apply();
          this.ctx.host.refresh();
        },
      },
    ];
  }

  status(): string | null {
    const b = this.body;
    return b?.alive ? b.def.name[lang] : null;
  }

  private choose(b: Body): void {
    this.body = b;
    this.base = { mass: b.mass, radius: b.radius };
    this.mf = this.sf = 0;
    this.ctx.host.select(b, false);
  }

  private apply(): void {
    const body = this.body;
    if (!body?.alive) return;
    if (this.applying) {
      this.pending = true;
      return;
    }
    this.applying = true;
    const mass = this.mass, radius = this.radius;
    void (async () => {
      try {
        if (!(await this.ctx.matter.scaleBody(this.ctx.world, body, mass, radius)) && body.alive) {
          body.mass = mass;
          body.radius = radius;
        }
        this.ctx.sb.revision++;
      } finally {
        this.applying = false;
        if (this.pending) {
          this.pending = false;
          this.apply();
        }
      }
    })();
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    this.press = this.ctx.bodyAt(p.x, p.y, 18);
    return this.press !== null;
  }

  up(p: Pointer): void {
    const b = this.press;
    this.press = null;
    if (!b?.alive || p.dragged) return;
    if (b !== this.body) {
      // the first click already weighs: five times heavier
      this.choose(b);
      this.mf = Math.log10(5);
      this.apply();
      const out = norm(sub(this.ctx.rig.pos, b.dpos));
      this.ctx.sb.flash(addScaled(b.pos, out, b.radius), b.radius * 0.9, 0.7, 0.8);
      this.ctx.clock.paused = false;
      this.ctx.host.refresh();
    }
  }

  hover(p: Pointer): void {
    this.pointer = p;
  }

  cancel(): void {
    this.press = null;
  }

  deactivate(): void {
    this.body = null;
    this.press = null;
    this.pointer = null;
  }

  draw(o: Overlay): void {
    const p = this.pointer;
    const over = p ? this.ctx.bodyAt(p.x, p.y, 18) : null;
    for (const b of [over, this.body]) {
      if (!b?.alive) continue;
      const d = this.ctx.space.disc(b);
      o.circle(d.x, d.y, d.r + 7, b === this.body ? 'target' : 'mark');
    }
    if (this.body?.alive) {
      const d = this.ctx.space.disc(this.body);
      o.tag(d.x + d.r + 10, d.y - 10, massText(this.body.mass));
    }
  }
}

export class HeatTool implements Tool {
  readonly id = 'heat' as const;
  private mode = 'heat';
  private reach = 'medium';
  private pointer: Pointer | null = null;
  private on = false;

  constructor(private ctx: ToolContext) {}

  settings(): Setting[] {
    return [
      {
        kind: 'choice', id: 'mode', label: say('mode'), value: this.mode,
        options: [{ id: 'heat', label: say('warm') }, { id: 'cool', label: say('cool') }],
        set: (v) => {
          this.mode = v;
          this.ctx.host.refresh();
        },
      },
      {
        kind: 'choice', id: 'reach', label: say('reach'), value: this.reach,
        options: [{ id: 'small', label: say('small') }, { id: 'medium', label: say('medium') }, { id: 'large', label: say('large') }],
        set: (v) => {
          this.reach = v;
          this.ctx.host.refresh();
        },
      },
    ];
  }

  private get share(): number {
    return this.reach === 'small' ? 0.3 : this.reach === 'large' ? 1.25 : 0.6;
  }

  private cooling(): boolean {
    return this.mode === 'cool' || !!this.pointer?.shift;
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    const hit = this.ctx.surfaceAt(p.x, p.y);
    if (hit?.body.def.kind === 'blackhole') {
      this.ctx.host.toast(say('notHole'));
      return false;
    }
    if (!hit && !this.ctx.looseAt(p.x, p.y)) return false;
    this.on = true;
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
    return this.on ? 420 : null;
  }

  frame(dt: number): SimField[] {
    const p = this.pointer;
    if (!this.on || !p) return [];
    const cool = this.cooling();
    const kind = cool ? FIELD.cool : FIELD.heat;
    const strength = cool ? 1.5e4 : 6.5e3;
    const ctx = this.ctx;
    const hit = ctx.surfaceAt(p.x, p.y);
    if (hit) {
      const body = hit.body;
      if (body.def.kind === 'star') {
        for (let i = 0; i < 3; i++) {
          const out = norm(add(hit.dir, [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]));
          ctx.extras.addEmber(addScaled(body.pos, out, body.radius * 1.01), add(body.vel, mul(out, Math.sqrt((G * body.mass) / body.radius) * 0.5)));
        }
        ctx.sb.flash(hit.point, body.radius * 0.12, 1.2, 0.2);
        return [];
      }
      if (body.def.kind === 'blackhole') return [];
      const c = ctx.live(body);
      if (!c) return [];
      // cooling turns seas white and lava to crust
      body.frost = clamp(body.frost + (cool ? dt * 0.3 : -dt * 0.7), 0, 1);
      body.glow = cool ? 0 : body.glow;
      for (const piece of ctx.matter.piecesOf(body)) piece.proxy.frost = body.frost;
      if (!cool) ctx.sb.flash(hit.point, body.radius * 0.07, 0.35, 0.15);
      return [{ kind, frame: c.frame, pos: sub(hit.point, c.pos), radius: body.radius * this.share, strength }];
    }
    const loose = ctx.looseAt(p.x, p.y);
    if (!loose) return [];
    const fields: SimField[] = [];
    for (const c of ctx.matter.clusters) {
      const size = Math.max(...[...c.pieces].map((q) => q.radius), 1e6);
      if (len(sub(loose, c.pos)) > size * 14) continue;
      c.quiet = 0;
      fields.push({ kind, frame: c.frame, pos: sub(loose, c.pos), radius: size * this.share, strength });
    }
    return fields;
  }

  draw(o: Overlay): void {
    const p = this.pointer;
    if (!p) return;
    const cls = this.cooling() ? 'cold' : 'hot';
    const hit = this.ctx.surfaceAt(p.x, p.y);
    if (hit && !isCompact(hit.body)) o.path(this.ctx.space.surfaceCircle(hit.body, hit.dir, hit.body.radius * Math.min(this.share, 1.2)), this.on ? `${cls}-on` : cls);
    else o.circle(p.x, p.y, 16, this.on ? `${cls}-on` : cls);
  }
}

export class MaterialTool implements Tool {
  readonly id = 'material' as const;
  private material = 'lava';
  private press: Body | null = null;
  private pointer: Pointer | null = null;

  constructor(private ctx: ToolContext) {}

  settings(): Setting[] {
    return [
      {
        kind: 'choice', id: 'material', label: say('made'), value: this.material,
        options: [{ id: 'rock', label: say('rock') }, { id: 'iron', label: say('iron') }, { id: 'ice', label: say('ice') }, { id: 'lava', label: say('lava') }, { id: 'gas', label: say('gas') }],
        set: (v) => {
          this.material = v;
          this.ctx.host.refresh();
        },
      },
    ];
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    this.press = this.ctx.bodyAt(p.x, p.y, 16);
    return this.press !== null;
  }

  up(p: Pointer): void {
    const body = this.press;
    this.press = null;
    if (!body?.alive || p.dragged) return;
    if (body.def.kind === 'blackhole') {
      this.ctx.host.toast(say('notHole'));
      return;
    }
    if (body.def.kind === 'star') {
      this.ctx.host.toast(say('notStar'));
      return;
    }
    void this.apply(body);
  }

  private async apply(body: Body): Promise<void> {
    const ctx = this.ctx;
    const { def, density } = remade(body.def, this.material as keyof typeof MATERIAL_LOOKS);
    const mass = (density * 4 * Math.PI * body.radius ** 3) / 3;
    const out = norm(sub(ctx.rig.pos, body.dpos));
    ctx.sb.flash(addScaled(body.pos, out, body.radius), body.radius * 1.2, 0.8, 0.9);
    ctx.clock.paused = false;
    if (ctx.matter.clusterOf(body) || ctx.matter.isFrozen(body)) {
      if (await ctx.matter.rematerial(ctx.world, body, def, mass)) return;
    }
    if (!body.alive) return;
    body.def = def;
    body.mass = mass;
    body.glow = def.appearance.molten ?? 0;
    body.frost = 0;
    ctx.sb.revision++;
  }

  hover(p: Pointer): void {
    this.pointer = p;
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
    const b = this.ctx.bodyAt(p.x, p.y, 16);
    if (b && !isCompact(b)) {
      const d = this.ctx.space.disc(b);
      o.circle(d.x, d.y, d.r + 6, 'target');
      o.tag(d.x + d.r + 10, d.y - 8, `→ ${say(this.material as 'rock')}`);
    }
  }
}

export class GravityTool implements Tool {
  readonly id = 'gravity' as const;
  private press: { y: number; value: number } | null = null;

  constructor(private ctx: ToolContext) {}

  private static gravityOf(v: number): number {
    const g = v <= 0.5 ? v * 2 : 1 + (v - 0.5) * 18;
    return Math.round(g * 20) / 20;
  }

  private static dialOf(g: number): number {
    return g <= 1 ? g / 2 : 0.5 + (g - 1) / 18;
  }

  private set(g: number): void {
    this.ctx.sb.gravity = clamp(g, 0, 10);
    this.ctx.clock.paused = false;
    this.ctx.host.refresh();
  }

  settings(): Setting[] {
    return [
      {
        kind: 'range', id: 'gravity', label: say('gravityNow'), min: 0, max: 1, step: 0.005, value: GravityTool.dialOf(this.ctx.sb.gravity),
        text: (v) => `${num(GravityTool.gravityOf(v), 2)}×`,
        set: (v) => {
          this.ctx.sb.gravity = GravityTool.gravityOf(v);
          this.ctx.clock.paused = false;
        },
      },
      { kind: 'button', id: 'normal', label: say('normal'), disabled: this.ctx.sb.gravity === 1, run: () => this.set(1) },
    ];
  }

  down(p: Pointer): boolean {
    this.press = { y: p.y, value: GravityTool.dialOf(this.ctx.sb.gravity) };
    return true;
  }

  move(p: Pointer): void {
    if (!this.press || !p.dragged) return;
    this.ctx.sb.gravity = GravityTool.gravityOf(clamp(this.press.value + (this.press.y - p.y) / 360, 0, 1));
    this.ctx.clock.paused = false;
  }

  up(p: Pointer): void {
    const press = this.press;
    this.press = null;
    if (!press) return;
    if (!p.dragged) this.set(this.ctx.sb.gravity > 0 ? 0 : 1);
    else this.ctx.host.refresh();
  }

  cancel(): void {
    this.press = null;
  }

  draw(o: Overlay): void {
    o.text(window.innerWidth / 2, 96, `${say('gravityNow')} ${num(this.ctx.sb.gravity, 2)}×`, 'big', 'middle');
  }
}

export class SupernovaTool implements Tool {
  readonly id = 'supernova' as const;
  private imploding: { star: Body; t: number; wait: number; radius: number } | null = null;
  private pointer: Pointer | null = null;

  constructor(private ctx: ToolContext) {}

  settings(): Setting[] {
    return [];
  }

  private starAt(x: number, y: number): Body | null {
    return this.ctx.bodyAt(x, y, 40, (b) => b.def.kind === 'star');
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    if (this.imploding) return true;
    const star = this.starAt(p.x, p.y);
    if (star) {
      this.begin(star, 0);
      return true;
    }
    if (!this.ctx.world.bodies.some((b) => b.def.kind === 'star')) {
      // no star in the scene: bring one
      const def = BODY_BY_ID.sun;
      const pos = this.ctx.clearOf(this.ctx.planePoint(p.x, p.y, this.ctx.planeOrigin()), def.radius);
      const sun = this.ctx.insert(def, pos, this.ctx.restVelocity(pos, def.mass));
      this.ctx.host.toast(say('brought'));
      this.begin(sun, 1.4);
      return true;
    }
    this.ctx.host.toast(say('supernovaHint'));
    return false;
  }

  private begin(star: Body, wait: number): void {
    const ctx = this.ctx;
    this.imploding = { star, t: 0, wait, radius: star.radius };
    ctx.clock.paused = false;
    // the blast should be in view, with the inner planets around it
    const d = ctx.space.disc(star);
    const centred = d.visible && Math.abs(d.x - window.innerWidth / 2) < window.innerWidth * 0.35 && Math.abs(d.y - window.innerHeight / 2) < window.innerHeight * 0.35;
    const distance = len(sub(star.dpos, ctx.rig.pos));
    if (!centred || distance < 2e10) ctx.rig.flyTo(star, { dir: norm(add(norm(sub(ctx.rig.pos, star.dpos)), [0, 0, 0.55])), dist: 9e10 });
  }

  frame(dt: number): void {
    const s = this.imploding;
    if (!s) return;
    if (!s.star.alive) {
      this.imploding = null;
      return;
    }
    if (s.wait > 0) {
      s.wait -= dt;
      return;
    }
    s.t += dt;
    const k = Math.min(1, s.t / 1.3);
    s.star.radius = s.radius * (1 - 0.72 * k * k);
    if (k >= 1) this.explode(s.star, s.radius);
  }

  private explode(star: Body, radius: number): void {
    const ctx = this.ctx;
    this.imploding = null;
    const pos: V3 = [...star.pos], vel: V3 = [...star.vel], mass = star.mass;
    const followed = ctx.rig.focus() === star;
    ctx.sb.remove(star);
    const remnant = ctx.insert(WHITE_DWARF, pos, vel, { mass: mass * 0.34, radius: 6.5e6, orientation: poleFrame(286, 64) });
    if (followed) ctx.rig.retarget(remnant);
    ctx.extras.addShell(pos, vel, radius * 1.4, 1.2e7);
    ctx.extras.flash = 1;
    ctx.sb.flash(pos, radius * 7, 3, 2.8);
    for (let i = 0; i < 500; i++) {
      const out = norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]);
      ctx.extras.addEmber(addScaled(pos, out, radius), add(vel, mul(out, 4e5 * (0.3 + Math.random()))));
    }
  }

  hover(p: Pointer): void {
    this.pointer = p;
  }

  cancel(): void {}

  deactivate(): void {
    // a star already falling inward still explodes
    const s = this.imploding;
    if (s && s.star.alive) this.explode(s.star, s.radius);
    this.pointer = null;
  }

  pace(): number | null {
    return this.imploding ? 300 : null;
  }

  draw(o: Overlay): void {
    const p = this.pointer;
    if (!p || this.imploding) return;
    const star = this.starAt(p.x, p.y);
    if (star) {
      const d = this.ctx.space.disc(star);
      o.circle(d.x, d.y, d.r + 10, 'target');
      o.circle(d.x, d.y, d.r * 2.2 + 18, 'orbit-guide');
    } else o.circle(p.x, p.y, 14, 'brush');
  }
}

/** Antimatter is sized against what it touches: [share of its radius, radius in empty space]. */
const BLOBS: Record<string, [number, number]> = { small: [0.22, 6e5], medium: [0.36, 1.2e6], large: [0.54, 2.4e6] };

/** How much it can destroy: about its own volume of rock and metal. */
const blobMass = (radius: number): number => 4500 * (4 / 3) * Math.PI * radius ** 3;

export class AntimatterTool implements Tool {
  readonly id = 'antimatter' as const;
  private size = 'medium';
  private pointer: Pointer | null = null;

  constructor(private ctx: ToolContext) {}

  settings(): Setting[] {
    return [
      {
        kind: 'choice', id: 'size', label: say('size'), value: this.size,
        options: [{ id: 'small', label: say('small') }, { id: 'medium', label: say('medium') }, { id: 'large', label: say('large') }],
        set: (v) => {
          this.size = v;
          this.ctx.host.refresh();
        },
      },
    ];
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    return true;
  }

  up(p: Pointer): void {
    this.pointer = p;
    if (p.dragged) return;
    const ctx = this.ctx;
    const hit = ctx.surfaceAt(p.x, p.y);
    const [share, loose] = BLOBS[this.size];
    const radius = hit ? share * hit.body.radius : loose;
    const mass = blobMass(radius);
    let pos: V3, vel: V3;
    if (hit) {
      if (hit.body.def.kind === 'blackhole') {
        ctx.host.toast(say('notHole'));
        return;
      }
      const R = hit.body.radius;
      pos = addScaled(hit.body.pos, hit.dir, R + radius * 0.55);
      vel = addScaled(hit.body.vel, hit.dir, -Math.sqrt((2 * G * hit.body.mass) / R) * 0.12);
    } else {
      pos = ctx.planePoint(p.x, p.y, ctx.planeOrigin());
      vel = ctx.restVelocity(pos, mass);
    }
    ctx.extras.addBlob(pos, vel, mass, radius);
    ctx.sb.flash(pos, radius * 2.5, 1.4, 0.7);
    ctx.clock.paused = false;
  }

  hover(p: Pointer): void {
    this.pointer = p;
  }

  deactivate(): void {
    this.pointer = null;
  }

  draw(o: Overlay): void {
    const p = this.pointer;
    if (!p) return;
    const [share, loose] = BLOBS[this.size];
    const hit = this.ctx.surfaceAt(p.x, p.y);
    if (hit && !isCompact(hit.body)) {
      o.path(this.ctx.space.surfaceCircle(hit.body, hit.dir, share * hit.body.radius), 'anti');
      return;
    }
    const pos = this.ctx.planePoint(p.x, p.y, this.ctx.planeOrigin());
    o.circle(p.x, p.y, Math.max(7, this.ctx.space.pixelsFor(pos, loose)), 'anti');
  }
}

export class XrayTool implements Tool {
  readonly id = 'xray' as const;
  private view = 'layers';
  private target: Body | null = null;
  private normal: V3 = [0, 0, 1];
  private drag: { x: number; y: number } | null = null;
  private pointer: Pointer | null = null;

  constructor(private ctx: ToolContext) {}

  settings(): Setting[] {
    return [
      {
        kind: 'choice', id: 'view', label: say('view'), value: this.view,
        options: [{ id: 'layers', label: say('layers') }, { id: 'temperature', label: say('temperature') }],
        set: (v) => {
          this.view = v;
          this.apply();
          this.ctx.host.refresh();
        },
      },
    ];
  }

  status(): string | null {
    return this.target?.alive ? this.target.def.name[lang] : null;
  }

  private apply(): void {
    const b = this.target;
    if (!b) return;
    for (const piece of this.ctx.matter.piecesOf(b)) piece.clip = { normal: this.normal, mode: this.view === 'temperature' ? 2 : 1 };
  }

  private close(): void {
    const b = this.target;
    if (b) for (const piece of this.ctx.matter.piecesOf(b)) piece.clip = null;
    this.target = null;
    this.ctx.host.refresh();
  }

  private open(body: Body): void {
    const ctx = this.ctx;
    this.close();
    if (body.def.kind === 'blackhole') {
      ctx.host.toast(say('notHole'));
      return;
    }
    if (body.def.kind !== 'star' && !ctx.live(body)) return;
    this.target = body;
    const toCamera = norm(sub(ctx.rig.pos, body.dpos));
    const axes = ctx.space.axes();
    this.normal = norm(rotateAround(rotateAround(toCamera, axes.up, 0.55), axes.right, -0.2));
    this.apply();
    const d = ctx.space.disc(body);
    if (d.r < 90) ctx.rig.flyTo(body, { dir: this.normal, dist: body.radius * 4.6 });
    ctx.host.refresh();
  }

  down(p: Pointer): boolean {
    this.pointer = p;
    const body = this.ctx.bodyAt(p.x, p.y, 16) ?? this.ctx.surfaceAt(p.x, p.y)?.body ?? null;
    if (!body) {
      this.close();
      return false;
    }
    if (body !== this.target) this.open(body);
    this.drag = { x: p.x, y: p.y };
    return true;
  }

  move(p: Pointer): void {
    this.pointer = p;
    const d = this.drag;
    if (!d || !this.target) return;
    const axes = this.ctx.space.axes();
    let normal = norm(rotateAround(rotateAround(this.normal, axes.up, (p.x - d.x) * 0.008), axes.right, (p.y - d.y) * 0.008));
    const toCamera = norm(sub(this.ctx.rig.pos, this.target.dpos));
    const away = Math.acos(clamp(dot(normal, toCamera), -1, 1));
    if (away > 1.15) normal = norm(add(mul(normal, Math.sin(1.15)), mul(toCamera, Math.sin(away - 1.15))));
    this.normal = normal;
    d.x = p.x;
    d.y = p.y;
    this.apply();
  }

  up(): void {
    this.drag = null;
  }

  hover(p: Pointer): void {
    this.pointer = p;
  }

  frame(): void {
    const b = this.target;
    if (!b) return;
    if (!b.alive) {
      this.target = null;
      this.ctx.host.refresh();
      return;
    }
    if (b.def.kind === 'star') return;
    let c = this.ctx.matter.clusterOf(b);
    if (!c && !this.ctx.matter.isFrozen(b)) c = this.ctx.live(b) ?? undefined;
    if (c) c.quiet = 0;
    this.apply();
  }

  cancel(): void {
    this.drag = null;
  }

  deactivate(): void {
    this.close();
    this.drag = null;
    this.pointer = null;
  }

  draw(o: Overlay): void {
    const b = this.target;
    if (b?.alive) {
      const d = this.ctx.space.disc(b);
      if (b.def.kind === 'star') {
        for (const [f, cls, name] of [[0.98, 'layer-outer', 'layerConvective'], [0.7, 'layer-mid', 'layerRadiative'], [0.25, 'layer-core', 'layerCore']] as const) {
          o.circle(d.x, d.y, d.r * f, cls);
          o.text(d.x, d.y - d.r * f + 18, say(name), 'note', 'middle');
        }
      }
      return;
    }
    const p = this.pointer;
    const over = p ? this.ctx.bodyAt(p.x, p.y, 16) : null;
    if (over && over.def.kind !== 'blackhole') {
      const d = this.ctx.space.disc(over);
      o.circle(d.x, d.y, d.r + 6, 'mark');
      o.line(d.x - d.r - 6, d.y, d.x + d.r + 6, d.y, 'cut');
    }
  }
}
