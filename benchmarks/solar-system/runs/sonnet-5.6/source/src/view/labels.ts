// Names beside bodies: small, never overlapping, hidden when they stop helping.
// Also picks bodies under the cursor, with generous hit areas.

import { type V3, sub, len, dot, cross, norm } from '../core/math';
import type { Body, World } from '../world/world';
import { t } from '../ui/i18n';

export interface Projection {
  pos: V3;
  forward: V3;
  up: V3;
  fovY: number;
  width: number;
  height: number;
}

export interface Screen {
  x: number;
  y: number;
  r: number;
  dist: number;
  visible: boolean;
}

export function project(p: Projection, body: Body): Screen {
  const f = norm(p.forward);
  const right = norm(cross(f, p.up));
  const up = cross(right, f);
  const rel = sub(body.dpos, p.pos);
  const z = dot(rel, f);
  const dist = len(rel);
  const k = p.height / 2 / Math.tan(p.fovY / 2);
  if (z <= 0) return { x: -1e5, y: -1e5, r: 0, dist, visible: false };
  const r = (body.drawn / Math.sqrt(Math.max(dist * dist - body.drawn * body.drawn, body.drawn * body.drawn * 1e-4))) * k;
  const x = p.width / 2 + (dot(rel, right) / z) * k;
  const y = p.height / 2 - (dot(rel, up) / z) * k;
  return { x, y, r, dist, visible: x > -r && x < p.width + r && y > -r && y < p.height + r };
}

/** The body under the cursor, preferring the nearest one the ray really hits. */
export function pick(world: World, p: Projection, x: number, y: number): Body | null {
  let best: Body | null = null;
  let bestScore = Infinity;
  for (const b of world.bodies) {
    if (b.hidden) continue;
    const s = project(p, b);
    if (!s.visible) continue;
    const d = Math.hypot(x - s.x, y - s.y);
    const reach = Math.max(s.r, 14);
    if (d > reach) continue;
    // on the disc: nearest first; in the padded ring around a small body: by distance in pixels
    const score = d <= s.r ? s.dist * 1e-30 : 1 + d / reach;
    if (score < bestScore) {
      bestScore = score;
      best = b;
    }
  }
  return best;
}

interface Item {
  el: HTMLButtonElement;
  text: HTMLSpanElement;
  marker: HTMLElement;
  width: number;
  shown: boolean;
  marked: boolean;
  side: number;
}

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

export class Labels {
  private items = new Map<Body, Item>();

  constructor(private layer: HTMLElement, private onPick: (b: Body) => void) {}

  private item(body: Body, lang: 'en' | 'pt'): Item {
    let it = this.items.get(body);
    if (!it) {
      const el = document.createElement('button');
      el.className = 'label';
      el.tabIndex = -1;
      const marker = document.createElement('i');
      const text = document.createElement('span');
      text.textContent = body.def.name[lang];
      text.dataset.tooltip = t('flyTip');
      el.append(marker, text);
      el.addEventListener('pointerdown', (e) => e.stopPropagation());
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onPick(body);
      });
      this.layer.append(el);
      it = { el, text, marker, width: 0, shown: false, marked: false, side: 0 };
      this.items.set(body, it);
    }
    if (!it.width) it.width = it.text.offsetWidth || 8 * body.def.name[lang].length;
    return it;
  }

  /** `near` is the body being looked at closely (null in wide views); `panels` are areas names stay out of. */
  update(world: World, p: Projection, lang: 'en' | 'pt', selected: Body | null, proportional: number, hidden: boolean, near: Body | null, panels: Box[]): void {
    const screens = new Map<Body, Screen>();
    for (const b of world.bodies) if (!b.hidden) screens.set(b, project(p, b));
    const hub = world.sun;
    const hubDist = hub ? len(sub(hub.dpos, p.pos)) : 0;

    const priority = (b: Body): number => {
      const base = b.def.kind === 'star' ? 100 : b.def.kind === 'planet' ? 80 : b.def.kind === 'comet' ? 36 : b.def.kind === 'dwarf' ? 34 : b.def.kind === 'moon' ? 28 : 20;
      return base + Math.log10(b.mass) * 0.1 + (selected === b ? 1000 : 0);
    };
    const order = world.bodies.filter((b) => !b.hidden).sort((a, b) => priority(b) - priority(a));

    const placed: Box[] = [...panels];
    // names never cover a body's disc
    for (const [, s] of screens) if (s.visible && s.r > 5 && s.r < p.height) placed.push({ x0: s.x - s.r * 0.8, y0: s.y - s.r * 0.8, x1: s.x + s.r * 0.8, y1: s.y + s.r * 0.8 });

    const seen = new Set<Body>();
    for (const b of order) {
      seen.add(b);
      const s = screens.get(b)!;
      const it = this.item(b, lang);
      let want = !hidden && s.visible && s.r < p.height * 0.1;
      // small pieces of debris stay unnamed until picked
      if (b.fragment && b.radius < 4e5 && selected !== b) want = false;
      // close to a world, only its family keeps names
      if (want && near && !(b.parentBody === near || near.parentBody === b || b.def.kind === 'star' || (near.parentBody && b.parentBody === near.parentBody && s.r > 2))) want = false;
      if (want && b.def.kind === 'moon' && b.parentBody) {
        const ps = screens.get(b.parentBody);
        if (ps && Math.hypot(ps.x - s.x, ps.y - s.y) < Math.max(ps.r + 30, 48)) want = false;
      }
      if (want && b.def.kind === 'asteroid' && selected !== b && hubDist > 7.5e10 && proportional < 0.5 && s.r < 3) want = false;
      if (want) {
        for (const [c, cs] of screens) {
          if (c === b || !cs.visible || cs.dist >= s.dist) continue;
          if (Math.hypot(cs.x - s.x, cs.y - s.y) < cs.r) {
            want = false;
            break;
          }
        }
      }
      let marked = false;
      if (want) {
        const gap = Math.max(s.r, 3) + 7;
        const w = it.width;
        const spots: [number, number][] = [
          [s.x + gap, s.y - 8],
          [s.x - gap - w, s.y - 8],
          [s.x - w / 2, s.y + gap],
          [s.x - w / 2, s.y - gap - 16],
        ];
        // keep the side used last frame when it is still free, to avoid hopping
        const tries = [it.side, 0, 1, 2, 3];
        let chosen = -1;
        for (const i of tries) {
          const [x, y] = spots[i];
          const box = { x0: x - 3, y0: y - 1, x1: x + w + 3, y1: y + 17 };
          if (box.x0 < 4 || box.x1 > p.width - 4 || box.y0 < 4 || box.y1 > p.height - 4) continue;
          if (placed.some((q) => overlaps(q, box))) continue;
          chosen = i;
          placed.push(box);
          break;
        }
        if (chosen < 0) want = false;
        else {
          it.side = chosen;
          marked = s.r < 2.6 || (proportional > 0.5 && s.r < 5);
          const [x, y] = spots[chosen];
          it.el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0)`;
          it.text.style.transform = `translate3d(${(x - s.x).toFixed(1)}px, ${(y - s.y).toFixed(1)}px, 0)`;
        }
      }
      if (want !== it.shown) {
        it.shown = want;
        it.el.classList.toggle('on', want);
      }
      if (marked !== it.marked) {
        it.marked = marked;
        it.el.classList.toggle('mark', marked);
      }
    }
    for (const [b, it] of this.items) {
      if (!seen.has(b)) {
        it.el.remove();
        this.items.delete(b);
      }
    }
  }
}
