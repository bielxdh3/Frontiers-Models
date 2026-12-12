// 2D canvas map of the model, drawn from the same physical positions (km) as the 3D view.
// It serves two roles: the corner minimap, and the complete fallback explorer when WebGL is unavailable.
// Radial distances are compressed with a square root (like the 3D Exploration Scale) and the map says so.
import { AU_KM, v3 } from '../core/units.js';
import { sampleOrbit, orbitNormal, cometActivity } from '../core/ephemeris.js';
import { BODY, SIMULATED, childrenOf } from '../data/catalog.js';
import { NAMES } from '../data/texts.js';
import { L } from '../i18n.js';

const HELIO = SIMULATED.filter((b) => b.parent === 'sun').map((b) => b.id);
const DOT = { star: 7, planet: 4.6, dwarf: 3.2, asteroid: 2.6, comet: 3, moon: 2.8 };
const PRI = { star: 9, planet: 8, dwarf: 5, comet: 4, asteroid: 3, moon: 6 };
const BELTS = [['asteroidBelt', 0.16], ['kuiperBelt', 0.13]];

export class Map2D {
  constructor(canvas, world) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.world = world;
    this.mode = 'helio';          // 'helio' (Sun-centred, ecliptic plane) | 'system' (a planet and its moons)
    this.systemId = null;
    this.spanAu = 34;             // heliocentric radius that reaches the edge of the shorter half-dimension
    this.cx = 0; this.cy = 0;     // pan, in map units
    this.w = 1; this.h = 1; this.dpr = 1;
    this.paths = {}; this.pathJd = NaN; this.sysPaths = {}; this.sysKey = '';
    this.dots = [];
    this.basis = { e1: [1, 0, 0], e2: [0, 1, 0] };
  }
  resize() {
    const c = this.canvas, w = Math.max(1, c.clientWidth), h = Math.max(1, c.clientHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    this.w = w; this.h = h; this.dpr = dpr;
  }
  get k() { return Math.max(1, Math.min(this.w, this.h) / 2 - 8) / (this.mode === 'helio' ? Math.sqrt(this.spanAu) : this.sysReach); }
  /** False while the canvas has no usable box (hidden panel, photo mode): nothing can be drawn then. */
  get drawable() { return this.w >= 24 && this.h >= 24; }
  setHelio(spanAu) { this.mode = 'helio'; this.systemId = null; if (spanAu) this.spanAu = spanAu; }
  setSystem(id) {
    if (!childrenOf(id).length) return false;
    this.mode = 'system'; this.systemId = id; this.cx = this.cy = 0;
    return true;
  }
  zoom(f) { if (this.mode === 'helio') this.spanAu = Math.min(160, Math.max(0.5, this.spanAu * f)); }
  panBy(dxPx, dyPx) { const k = this.k; this.cx -= dxPx / k; this.cy += dyPx / k; const m = Math.sqrt(160); this.cx = Math.max(-m, Math.min(m, this.cx)); this.cy = Math.max(-m, Math.min(m, this.cy)); }
  recenter() { this.cx = this.cy = 0; }

  /** Heliocentric ecliptic km -> CSS pixels (helio mode). */
  helioToScreen(x, y, out) {
    const r = Math.hypot(x, y), m = r > 0 ? Math.sqrt(r / AU_KM) / r : 0, k = this.k;
    out[0] = this.w / 2 + (x * m - this.cx) * k; out[1] = this.h / 2 - (y * m - this.cy) * k;
    return out;
  }
  /** Parent-relative km -> CSS pixels (system mode): planet radius = 1 unit, moons at 1.3 + 0.7 sqrt(r/R). */
  sysToScreen(rel, R, out) {
    const u = v3.dot(rel, this.basis.e1), v = v3.dot(rel, this.basis.e2), r = Math.hypot(u, v);
    const m = r > 0 ? (1.3 + 0.7 * Math.sqrt(v3.len(rel) / R)) / r : 0, k = this.k;
    out[0] = this.w / 2 + u * m * k; out[1] = this.h / 2 - v * m * k;
    return out;
  }

  _helioPaths() {
    const jd = this.world.jd;
    if (Math.abs(jd - this.pathJd) < 3650 && this.paths.mercury) return;
    this.pathJd = jd;
    for (const id of HELIO) { const s = sampleOrbit(id, jd, 120); if (s) this.paths[id] = s.points; }
  }
  _systemPaths() {
    const id = this.systemId, jd = this.world.jd, key = `${id}|${Math.round(jd / 20)}`;
    if (key === this.sysKey) return;
    this.sysKey = key; this.sysPaths = {};
    const kids = childrenOf(id), R = this.world.get(id).radiusKm;
    const n = orbitNormal(kids[0], jd);
    let e1 = v3.cross([0, 0, 1], n); if (v3.len(e1) < 1e-3) e1 = [1, 0, 0];
    v3.norm(e1, e1); this.basis = { e1, e2: v3.norm(v3.cross(n, e1)) };
    let reach = 1;
    for (const kid of kids) {
      const s = sampleOrbit(kid, jd, 96); this.sysPaths[kid] = s;
      for (let i = 0; i < s.points.length; i += 3) reach = Math.max(reach, 1.3 + 0.7 * Math.sqrt(Math.hypot(s.points[i], s.points[i + 1], s.points[i + 2]) / R));
    }
    this.sysReach = reach * 1.12;
  }

  /**
   * o: { selected, hovered, focus, show(def), labels, rings, camera: { x, y, dx, dy } | null, compact }
   */
  draw(o = {}) {
    const ctx = this.ctx, w = this.w, h = this.h, world = this.world, p = [0, 0];
    if (!this.drawable) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const show = o.show || (() => true);
    this.dots.length = 0;
    ctx.lineJoin = 'round';
    if (this.mode === 'system') this._drawSystem(o, show, p);
    else this._drawHelio(o, show, p);
    if (o.measure) {                                        // measured pair; a moon that has no dot in this view uses its planet
      const at = (id) => this.dots.find((d) => d.id === id) || this.dots.find((d) => BODY[id] && d.id === BODY[id].parent);
      const a = at(o.measure[0]), b = at(o.measure[1]);
      if (a && b && a !== b) {
        ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    // dots (sorted so that important ones are drawn last, on top)
    const dots = this.dots.slice().sort((a, b) => a.pri - b.pri);
    for (const d of dots) {
      const def = BODY[d.id], sel = d.id === o.selected, hov = d.id === o.hovered;
      if (def.kind === 'star') {
        const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 2.4);
        g.addColorStop(0, '#fff6d8'); g.addColorStop(0.4, '#ffd27a'); g.addColorStop(1, 'rgba(255,170,60,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 2.4, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = def.color; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(5,8,14,0.9)'; ctx.lineWidth = 1; ctx.stroke();
      }
      if (sel || hov || d.id === o.focus) {
        ctx.strokeStyle = sel ? '#ffd27a' : (hov ? '#ffffff' : 'rgba(127,180,255,0.9)'); ctx.lineWidth = sel ? 2 : 1.4;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r + (sel ? 5 : 4), 0, 7); ctx.stroke();
      }
    }
    if (o.labels) this._labels(o, dots);
    if (o.camera && this.mode === 'helio') {
      const c = o.camera; this.helioToScreen(c.x, c.y, p);
      const x = Math.max(6, Math.min(w - 6, p[0])), y = Math.max(6, Math.min(h - 6, p[1]));
      const a = Math.atan2(-c.dy, c.dx);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.fillStyle = 'rgba(127,180,255,0.22)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, -11); ctx.lineTo(26, 11); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7fb4ff'; ctx.strokeStyle = '#05070d'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -4.5); ctx.lineTo(-2.5, 0); ctx.lineTo(-5, 4.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  _drawHelio(o, show, p) {
    const ctx = this.ctx, w = this.w, h = this.h, world = this.world, k = this.k;
    this._helioPaths();
    const ox = w / 2 - this.cx * k, oy = h / 2 + this.cy * k;
    if (o.rings !== false) {
      for (const [id, alpha] of BELTS) {
        const [a, b] = BODY[id].extentAu;
        ctx.fillStyle = hexA(BODY[id].color, alpha);
        // two closed circles filled even-odd (an anticlockwise arc from 0 to 7 rad would stop 41 degrees short)
        const TAU = Math.PI * 2, ro = Math.sqrt(b) * k, ri = Math.sqrt(a) * k;
        ctx.beginPath(); ctx.arc(ox, oy, ro, 0, TAU); ctx.closePath(); ctx.moveTo(ox + ri, oy); ctx.arc(ox, oy, ri, 0, TAU); ctx.closePath(); ctx.fill('evenodd');
      }
    }
    if (o.pulseKm > 0) {                                    // light pulse: a wavefront leaving the Sun
      const r = Math.sqrt(o.pulseKm / AU_KM) * k;
      ctx.strokeStyle = 'rgba(255,210,122,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.stroke();
    }
    if (o.grid) {
      ctx.font = '11px system-ui, sans-serif'; ctx.textBaseline = 'bottom';
      for (const au of [1, 5, 10, 30, 50, 100]) {
        if (au > this.spanAu * 2.2) continue;
        ctx.strokeStyle = 'rgba(140,165,205,0.22)'; ctx.setLineDash([3, 5]); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(ox, oy, Math.sqrt(au) * k, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(169,184,207,0.75)'; ctx.fillText(`${au} ${o.auLabel || 'AU'}`, ox + Math.sqrt(au) * k * 0.7071 + 3, oy - Math.sqrt(au) * k * 0.7071 - 2);
      }
    }
    for (const id of HELIO) {
      const def = BODY[id]; if (!show(def)) continue;
      const pts = this.paths[id]; if (!pts) continue;
      const sel = id === o.selected;
      ctx.strokeStyle = sel ? hexA(def.color, 0.95) : hexA(def.color, def.kind === 'planet' ? 0.5 : 0.3);
      ctx.lineWidth = sel ? 1.8 : 1;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 3) { this.helioToScreen(pts[i], pts[i + 1], p); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
      ctx.closePath(); ctx.stroke();
    }
    this.dots.push({ id: 'sun', x: ox, y: oy, r: o.compact ? 4 : DOT.star, pri: PRI.star });
    for (const id of HELIO) {
      const def = BODY[id]; if (!show(def)) continue;
      const b = world.get(id); this.helioToScreen(b.km[0], b.km[1], p);
      if (def.kind === 'comet') {
        const act = cometActivity(b.distSunKm / AU_KM);
        if (act > 0.01) {
          const r = Math.hypot(b.km[0], b.km[1]) || 1, len = 8 + 26 * Math.sqrt(act);
          ctx.strokeStyle = 'rgba(190,227,255,0.7)'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + (b.km[0] / r) * len, p[1] - (b.km[1] / r) * len); ctx.stroke();
        }
      }
      const base = DOT[def.kind] || 3;
      const r = def.kind === 'planet' ? base * (0.8 + 0.12 * Math.log10(def.R.mean / 2000 + 1) * 3) : base;
      this.dots.push({ id, x: p[0], y: p[1], r: o.compact ? Math.max(2, r * 0.72) : r, pri: PRI[def.kind] || 3 });
    }
    // moons are placed around their parent only when a system is selected (they would otherwise coincide with it)
    const parentId = o.selected && BODY[o.selected] && (BODY[o.selected].kind === 'moon' ? BODY[o.selected].parent : null);
    if (parentId && !o.compact) {
      const par = this.dots.find((d) => d.id === parentId);
      if (par) {
        const kids = childrenOf(parentId), q = [0, 0];
        kids.forEach((kid, i) => {
          if (!show(BODY[kid])) return;
          const rel = world.get(kid).rel, a = Math.atan2(rel[1], rel[0]), rr = par.r + 9 + i * 6;
          q[0] = par.x + Math.cos(a) * rr; q[1] = par.y - Math.sin(a) * rr;
          this.dots.push({ id: kid, x: q[0], y: q[1], r: DOT.moon, pri: PRI.moon });
        });
      }
    }
  }

  _drawSystem(o, show, p) {
    const ctx = this.ctx, world = this.world, id = this.systemId, par = world.get(id), R = par.radiusKm;
    this._systemPaths();
    const k = this.k, cx = this.w / 2, cy = this.h / 2;
    const def = BODY[id];
    const g = ctx.createRadialGradient(cx - k * 0.3, cy - k * 0.3, k * 0.1, cx, cy, k);
    g.addColorStop(0, def.color); g.addColorStop(1, def.color2 || def.color);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, Math.max(3, k), 0, 7); ctx.fill();
    this.dots.push({ id, x: cx, y: cy, r: Math.max(3, k), pri: 1, disc: true });
    for (const kid of childrenOf(id)) {
      if (!show(BODY[kid])) continue;
      const s = this.sysPaths[kid]; if (!s) continue;
      const sel = kid === o.selected, pts = s.points, rel = [0, 0, 0];
      ctx.strokeStyle = hexA(BODY[kid].color, sel ? 0.95 : 0.45); ctx.lineWidth = sel ? 1.8 : 1;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 3) { rel[0] = pts[i]; rel[1] = pts[i + 1]; rel[2] = pts[i + 2]; this.sysToScreen(rel, R, p); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
      if (s.closed) ctx.closePath();
      ctx.stroke();
      this.sysToScreen(world.get(kid).rel, R, p);
      this.dots.push({ id: kid, x: p[0], y: p[1], r: DOT.moon + 1.2, pri: PRI.moon });
    }
  }

  _labels(o, dots) {
    const ctx = this.ctx, placed = [];
    ctx.font = '600 12px system-ui, -apple-system, "Segoe UI", sans-serif'; ctx.textBaseline = 'middle';
    const order = dots.slice().sort((a, b) => (b.id === o.selected) - (a.id === o.selected) || b.pri - a.pri);
    for (const d of order) {
      if (d.x < -20 || d.x > this.w + 20 || d.y < -20 || d.y > this.h + 20) continue;
      const text = L(NAMES[d.id]), tw = ctx.measureText(text).width, r = d.disc ? Math.min(d.r, 40) * 0.72 : d.r;
      const tries = [[d.x + r + 6, d.y - 9], [d.x - r - 6 - tw, d.y - 9], [d.x + r + 6, d.y + 9], [d.x - r - 6 - tw, d.y + 9]];
      let spot = null;
      for (const t of tries) {
        if (t[0] < 2 || t[0] + tw > this.w - 2 || t[1] < 8 || t[1] > this.h - 8) continue;
        if (placed.some((q) => t[0] < q[0] + q[2] + 4 && t[0] + tw + 4 > q[0] && Math.abs(t[1] - q[1]) < 15)) continue;
        spot = t; break;
      }
      if (!spot) continue;
      placed.push([spot[0], spot[1], tw]);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(5,8,14,0.85)'; ctx.strokeText(text, spot[0], spot[1]);
      ctx.fillStyle = d.id === o.selected ? '#ffd27a' : '#e8eef8'; ctx.fillText(text, spot[0], spot[1]);
    }
  }

  /** Body under a CSS-pixel position, with a pointer tolerance. Small targets win over large discs. */
  hit(x, y, tolerance = 12) {
    let best = null, bd = Infinity;
    for (const d of this.dots) {
      const dist = Math.hypot(d.x - x, d.y - y);
      if (d.disc) { if (dist <= d.r && !best) best = d.id; continue; }
      if (dist <= d.r + tolerance && dist < bd) { bd = dist; best = d.id; }
    }
    return best;
  }
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
