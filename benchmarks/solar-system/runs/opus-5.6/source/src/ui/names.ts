// Names in space: small, never on top of each other, and out of the way when they are not useful.
import type { App } from '../app/app.ts';
import type { Body } from '../app/world.ts';
import { dist, smooth } from '../math.ts';
import { h, setText, toggle } from './dom.ts';
import { nameOf } from './i18n.ts';

interface Tag { el: HTMLElement; w: number; h: number; a: number; x: number; y: number; name: string }
export interface Projected { x: number; y: number; r: number; depth: number; front: boolean }

const MAJOR = new Set(['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']);
export class Names {
  readonly root = h('div', { class: 'names' });
  private tags = new Map<number, Tag>();
  hover: number | null = null; target: number | null = null;
  constructor(private app: App, private onPick: (b: Body) => void) {}

  private tag(b: Body): Tag {
    let g = this.tags.get(b.uid);
    if (!g) {
      const el = h('div', { class: 'name', onclick: () => { const now = this.app.world.byUid(b.uid); if (now) this.onPick(now); }, /* the world may have been copied since */ onpointerenter: () => { this.hover = b.uid; }, onpointerleave: () => { if (this.hover === b.uid) this.hover = null; } });
      g = { el, w: 0, h: 0, a: 0, x: 0, y: 0, name: '' }; this.tags.set(b.uid, g); this.root.append(el);
    }
    const n = nameOf(b.id); if (n !== g.name) { g.name = n; setText(g.el, n); toggle(g.el, 'minor', !MAJOR.has(b.id)); g.w = g.el.offsetWidth; g.h = g.el.offsetHeight; }
    return g;
  }

  /** Panels on screen; a caption never shows half underneath one. */
  private covered: [number, number, number, number][] = []; private look = 0;
  private panels(dt: number) { if ((this.look -= dt) > 0) return this.covered; this.look = 0.3; this.covered = []; for (const e of document.querySelectorAll('.bar, .tool, .card, .sheet, .lesson')) if (!e.classList.contains('gone') && !e.closest('.gone')) { const r = e.getBoundingClientRect(); if (r.width) this.covered.push([r.x - 2, r.y - 2, r.width + 4, r.height + 4]); } return this.covered; }

  update(dt: number, hide: boolean) {
    const { world, scale } = this.app, W = innerWidth, H = innerHeight, placed: [number, number, number, number][] = [...this.panels(dt)], seen = new Set<number>();
    const list = world.bodies.filter((b) => b.alive && !b.leaving && b.presence > 0.4).map((b) => ({ b, p: this.app.project(b) }));
    const rank = (b: Body) => (b.uid === this.target ? 1e9 : 0) + (b.uid === this.hover ? 1e8 : 0) + (b.kind === 'star' ? 1e6 : 0) + (MAJOR.has(b.id) ? 1e5 : 0) + b.radius;
    list.sort((a, c) => rank(c.b) - rank(a.b));
    for (const { b, p } of list) {
      const g = this.tag(b); seen.add(b.uid);
      let want = 0;
      if (!hide && p.front && p.x > -40 && p.x < W + 40 && p.y > -30 && p.y < H + 30) {
        want = 1;
        // a body that fills the view needs no caption; the one we travel with is already named in its card
        want *= 1 - smooth(H * 0.10, H * 0.17, p.r);
        const host = MAJOR.has(b.id) ? undefined : world.hostOf(b);
        if (host && host.kind !== 'star') { const q = this.app.project(host), sep = Math.hypot(p.x - q.x, p.y - q.y) - q.r; want *= smooth(12, 30, sep) * (1 - smooth(0.35, 0.7, scale.w)); }
        if (b.kind === 'asteroid') want *= Math.max(1 - Math.max(smooth(0.25, 0.9, scale.w), smooth(12.4, 13.8, Math.log(scale.s))), b.uid === this.hover ? 1 : 0);
        for (const o of list) if (o.b !== b && o.p.front && o.p.depth < p.depth && Math.hypot(o.p.x - p.x, o.p.y - p.y) < o.p.r * 0.97) want = 0; // hidden behind something
        for (const o of list) if (o.b !== b && o.b.kind === 'star' && o.p.front && Math.abs(o.p.x - p.x) < o.p.r + g.w * 0.4 && Math.abs(o.p.y - p.y - p.r - 18) < o.p.r + 4) want = 0; // nothing to read in front of a star
        if (b.uid === this.app.selected && this.app.cam.anchor === b && p.r > 24 && b.uid !== this.hover && b.uid !== this.target) want = 0; // its card already says it
        if (b.uid === this.hover || b.uid === this.target) want = Math.max(want, 1);
      }
      const x = Math.round(p.x - g.w / 2), y = Math.round(p.y + Math.max(p.r, 3) + 9);
      if (x < 3 || y < 3 || x + g.w > W - 3 || y + g.h > H - 3) want = 0;
      if (want > 0.02) { for (const [a, c, d, e] of placed) if (x < a + d + 4 && x + g.w + 4 > a && y < c + e && y + g.h > c) { want = 0; break; } }
      if (want > 0.02) placed.push([x, y, g.w, g.h]);
      g.a += (want - g.a) * Math.min(1, dt * (want > g.a ? 7 : 12));
      if (g.a < 0.01) { if (g.el.style.visibility !== 'hidden') g.el.style.visibility = 'hidden'; g.el.style.opacity = '0'; continue; }
      if (g.el.style.visibility !== 'visible') g.el.style.visibility = 'visible';
      g.el.style.opacity = g.a.toFixed(3); g.el.style.transform = `translate(${x}px,${y}px)`; g.el.style.pointerEvents = g.a > 0.4 ? 'auto' : 'none';
      toggle(g.el, 'mark', p.r < 1.6); toggle(g.el, 'target', b.uid === this.target);
    }
    for (const [uid, g] of this.tags) if (!seen.has(uid)) { g.el.remove(); this.tags.delete(uid); if (this.hover === uid) this.hover = null; }
  }
}
void dist;
