// DOM labels over the 3D view: body names with overlap management, the selection ring and the
// barycenter markers. Labels are real buttons (pointer targets); keyboard users reach the same
// bodies through the navigator and the search, so labels stay out of the tab order.
import { h } from '../app/dom.js';
import { NAMES } from '../data/texts.js';
import { L, T } from '../i18n.js';

const PRIORITY = { star: 70, planet: 60, dwarf: 42, comet: 38, asteroid: 36, moon: 30 };
const p = { x: 0, y: 0, z: 0 }, q = { x: 0, y: 0, z: 0 };

export class Labels {
  constructor(host, engine, world, { onPick, onHover }) {
    this.host = host; this.engine = engine; this.world = world;
    this.items = [];
    for (const v of engine.viewList) {
      // a plain element, not a button: the label layer is pointer-only and hidden from assistive technology
      const el = h('div', {
        class: `lbl lbl-${v.def.kind}`, 'data-id': v.id,
        onclick: (e) => { e.stopPropagation(); onPick(v.id); },
        onpointerenter: () => onHover(v.id), onpointerleave: () => onHover(null),
      }, h('span', { class: 'lbl-text' }));
      host.append(el);
      this.items.push({ id: v.id, v, el, w: 0, h: 0, shown: false, pr: -1, sx: 0, sy: 0, r: 0 });
    }
    this.ring = h('div', { class: 'sel-ring', 'aria-hidden': 'true' });
    this.bary = Object.values(world.barycenters).map((bc) => {
      const el = h('div', { class: 'bary', 'aria-hidden': 'true' }, h('span', { class: 'bary-mark' }), h('span', { class: 'bary-text' }));
      host.append(el);
      return { bc, el, shown: false };
    });
    host.append(this.ring);
    this.rebuild();
  }
  /** Refresh texts (language change) and re-measure. */
  rebuild() {
    for (const it of this.items) it.el.firstChild.textContent = L(NAMES[it.id]);
    for (const b of this.bary) {
      b.el.lastChild.textContent = b.bc.of === 'earth' ? T('Baricentro Terra–Lua', 'Earth–Moon barycenter') : T('Baricentro Plutão–Caronte', 'Pluto–Charon barycenter');
      b.tw = 0; b.th = 0;
    }
    this._measure = true;
  }
  /**
   * o: { enabled, density: 'few'|'normal'|'many', selected, hovered, focus, isShown(def), barycenters }
   */
  update(o) {
    const eng = this.engine, W = eng.view.width, H = eng.view.height;
    if (this._measure) { for (const it of this.items) { it.w = it.el.offsetWidth; it.h = it.el.offsetHeight; } for (const b of this.bary) { b.tw = 0; b.th = 0; } this._measure = false; }
    const discs = [];
    for (const it of this.items) {
      const v = it.v;
      eng.project(v.state.pos, p);
      it.sx = p.x; it.sy = p.y; it.z = p.z; it.r = v.pixelRadius || 0; it.pr = -1;
      if (p.z > 0 && it.r > 6 && o.isShown(v.def)) discs.push(it);
    }
    const cands = [];
    for (const it of this.items) {
      const v = it.v, kind = v.def.kind;
      if (!o.enabled || it.z <= 0 || !o.isShown(v.def)) continue;
      if (it.sx < -40 || it.sx > W + 40 || it.sy < -30 || it.sy > H + 30) continue;
      if (it.r > Math.max(W, H) * 0.75) continue;                       // the disc fills the view: a floating name would be noise
      let pr = PRIORITY[kind] ?? 30;
      const special = it.id === o.selected || it.id === o.hovered || it.id === o.focus;
      if (it.id === o.selected) pr = 100; else if (it.id === o.hovered) pr = 90; else if (it.id === o.focus) pr = 80;
      else if (kind === 'moon') {
        const par = this.items.find((x) => x.id === v.def.parent);
        const sep = Math.hypot(it.sx - par.sx, it.sy - par.sy);
        const parentActive = par.id === o.selected || par.id === o.focus;
        if (sep < 22 + par.r * 0.25 || o.density === 'few') pr = -1;
        else if (o.density === 'normal' && !parentActive && sep < 90) pr = -1;
      } else if (kind !== 'planet' && kind !== 'star' && o.density === 'few') pr = -1;
      if (pr < 0) continue;
      if (!special) {                                                    // hidden behind a nearer disc
        let hiddenBehind = false;
        for (const d of discs) {
          if (d === it || d.v.distance >= v.distance) continue;
          if (Math.hypot(it.sx - d.sx, it.sy - d.sy) < d.r - 1) { hiddenBehind = true; break; }
        }
        if (hiddenBehind) continue;
      }
      it.pr = pr + (it.shown ? 4 : 0);
      cands.push(it);
    }
    cands.sort((a, b) => b.pr - a.pr);
    const placed = [];
    const fits = (x, y, w, hgt) => {
      if (x < 2 || y < 2 || x + w > W - 2 || y + hgt > H - 2) return false;
      for (const r of placed) if (x < r[0] + r[2] + 3 && x + w + 3 > r[0] && y < r[1] + r[3] + 1 && y + hgt + 1 > r[1]) return false;
      return true;
    };
    const shownNow = new Set();
    for (const it of cands) {
      const k = Math.min(it.r, 400) * 0.7071 + 6;
      const tries = [[it.sx + k, it.sy - k - it.h / 2], [it.sx - k - it.w, it.sy - k - it.h / 2], [it.sx + k, it.sy + k - it.h / 2], [it.sx - k - it.w, it.sy + k - it.h / 2]];
      let spot = null;
      for (const t of tries) if (fits(t[0], t[1], it.w, it.h)) { spot = t; break; }
      if (!spot && it.id === o.selected) spot = [Math.min(Math.max(2, tries[0][0]), W - it.w - 2), Math.min(Math.max(2, tries[0][1]), H - it.h - 2)];
      if (!spot) continue;
      placed.push([spot[0], spot[1], it.w, it.h]);
      it.el.style.transform = `translate(${spot[0].toFixed(1)}px, ${spot[1].toFixed(1)}px)`;
      shownNow.add(it);
    }
    for (const it of this.items) {
      const on = shownNow.has(it);
      if (on !== it.shown) { it.shown = on; it.el.classList.toggle('on', on); }
      const sel = it.id === o.selected, hov = it.id === o.hovered;
      if (it._sel !== sel) { it._sel = sel; it.el.classList.toggle('is-selected', sel); }
      if (it._hov !== hov) { it._hov = hov; it.el.classList.toggle('is-hovered', hov); }
    }

    // selection ring
    const s = o.selected && this.items.find((x) => x.id === o.selected);
    if (s && s.z > 0 && s.r < Math.max(W, H) * 0.6 && s.sx > -50 && s.sx < W + 50 && s.sy > -50 && s.sy < H + 50 && o.isShown(s.v.def)) {
      const size = Math.max(s.r + 7, 13) * 2;
      this.ring.style.width = this.ring.style.height = `${size.toFixed(1)}px`;
      this.ring.style.transform = `translate(${(s.sx - size / 2).toFixed(1)}px, ${(s.sy - size / 2).toFixed(1)}px)`;
      if (!this._ringOn) { this._ringOn = true; this.ring.classList.add('on'); }
    } else if (this._ringOn) { this._ringOn = false; this.ring.classList.remove('on'); }

    // barycenter markers: only once the pair is clearly separated on screen
    for (const b of this.bary) {
      let on = false;
      if (o.barycenters && o.enabled !== false) {
        const a = this.items.find((x) => x.id === b.bc.of), c = this.items.find((x) => x.id === b.bc.partner);
        const sep = Math.hypot(a.sx - c.sx, a.sy - c.sy);
        if (a.z > 0 && sep > 70 && o.isShown(a.v.def) && o.isShown(c.v.def)) {
          eng.project(b.bc.pos, q);
          if (q.z > 0 && q.x > 4 && q.x < W - 4 && q.y > 4 && q.y < H - 4) {
            on = true;
            b.el.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`;
            // the caption goes wherever it does not cover a body name; with no free spot only the marker stays
            const t = b.el.lastChild, tw = b.tw || (b.tw = t.offsetWidth), th = b.th || (b.th = t.offsetHeight || 16);
            // a small disc under the marker is cleared as well; a disc that fills the view simply carries the caption
            const near = a.r > 2 && a.r <= 60 && Math.hypot(q.x - a.sx, q.y - a.sy) < a.r + 12;
            const spots = near
              ? [[a.sx + a.r + 7 - q.x, -th / 2], [-tw / 2, a.sy + a.r + 5 - q.y], [a.sx - a.r - 7 - tw - q.x, -th / 2], [-tw / 2, a.sy - a.r - 5 - th - q.y]]
              : [[11, -th / 2], [-tw / 2, 10], [-11 - tw, -th / 2], [-tw / 2, -12 - th]];
            const spot = spots.find((s2) => fits(q.x + s2[0], q.y + s2[1], tw, th));
            if (spot) { t.style.left = `${spot[0].toFixed(0)}px`; t.style.top = `${spot[1].toFixed(0)}px`; placed.push([q.x + spot[0], q.y + spot[1], tw, th]); }
            const vis = spot ? '' : 'hidden';
            if (t.style.visibility !== vis) t.style.visibility = vis;
          }
        }
      }
      if (on !== b.shown) { b.shown = on; b.el.classList.toggle('on', on); }
    }
  }
  hideAll() {
    for (const it of this.items) if (it.shown) { it.shown = false; it.el.classList.remove('on'); }
    if (this._ringOn) { this._ringOn = false; this.ring.classList.remove('on'); }
    for (const b of this.bary) if (b.shown) { b.shown = false; b.el.classList.remove('on'); }
  }
  /** Names currently visible, in priority order (used by the scene description and by photo captions). */
  visible() { return this.items.filter((it) => it.shown).sort((a, b) => b.pr - a.pr).map((it) => ({ id: it.id, x: it.sx, y: it.sy, r: it.r, el: it.el })); }
}
