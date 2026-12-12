// Pointer, wheel, touch and keyboard input for the 3D view. Translates gestures into CameraRig
// calls and reports picks; it never touches simulation state.
import { pickAt } from './picking.js';

const DRAG_SLOP = 5;

export class Controls {
  /**
   * handlers: { onPick(result, info), onHover(id|null, x, y), onActivate(id), onInteract(kind) }
   */
  constructor(canvas, engine, rig, handlers = {}) {
    this.canvas = canvas; this.engine = engine; this.rig = rig; this.h = handlers;
    this.pointers = new Map(); this.enabled = true;
    this.vel = [0, 0]; this.lastTap = { t: 0, x: 0, y: 0 }; this.hoverId = null;
    this.mode = 'orbit';                       // 'orbit' | 'pan' (toggle for one-finger / primary-button drags)
    const on = (t, fn, opts) => canvas.addEventListener(t, fn, opts);
    on('pointerdown', (e) => this._down(e)); on('pointermove', (e) => this._move(e));
    on('pointerup', (e) => this._up(e)); on('pointercancel', (e) => this._up(e, true));
    on('pointerleave', () => { if (!this.pointers.size) this._hover(null, 0, 0); });
    on('wheel', (e) => this._wheel(e), { passive: false });
    on('contextmenu', (e) => e.preventDefault());
    on('keydown', (e) => this._key(e));
    on('dblclick', (e) => e.preventDefault());
  }
  _xy(e) { const r = this.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  _down(e) {
    if (!this.enabled) return;
    const [x, y] = this._xy(e);
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    this.pointers.set(e.pointerId, { x, y, sx: x, sy: y, moved: false, button: e.button, type: e.pointerType, shift: e.shiftKey });
    this.vel = [0, 0];
    if (this.pointers.size === 2) { const [a, b] = [...this.pointers.values()]; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; a.moved = b.moved = true; }
    if (this.h.onInteract) this.h.onInteract('down');
  }
  _move(e) {
    const [x, y] = this._xy(e);
    const p = this.pointers.get(e.pointerId);
    if (!p) { if (this.enabled && e.pointerType === 'mouse') this._hoverAt(x, y); return; }
    const dx = x - p.x, dy = y - p.y;
    p.x = x; p.y = y;
    if (!p.moved && Math.hypot(x - p.sx, y - p.sy) > DRAG_SLOP) { p.moved = true; this._hover(null, 0, 0); }
    if (!p.moved || !this.enabled) return;
    const v = this.engine.view;
    if (this.pointers.size >= 2 && this.pinch) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      if (this.pinch.d > 0 && d > 0) this.rig.zoom(this.pinch.d / d);
      this.rig.panBy((cx - this.pinch.cx) / v.pxPerRad, (cy - this.pinch.cy) / v.pxPerRad);
      this.pinch = { d, cx, cy };
      return;
    }
    const pan = p.button === 2 || p.button === 1 || p.shift || this.mode === 'pan';
    if (pan) this.rig.panBy(dx / v.pxPerRad, dy / v.pxPerRad);
    else {
      const k = 2.6 / Math.min(v.width, v.height);
      this.rig.rotate(-dx * k * 1.4, dy * k * 1.4);
      this.vel = [-dx * k * 1.4, dy * k * 1.4];
    }
    if (this.h.onInteract) this.h.onInteract('drag');
  }
  _up(e, cancelled = false) {
    const p = this.pointers.get(e.pointerId);
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.pinch = null;
    if (!p || cancelled || !this.enabled) return;
    if (p.moved) { if (this.pointers.size === 0 && this.h.onInteract) this.h.onInteract('release'); return; }
    if (p.button !== 0 && p.type === 'mouse') return;
    const tol = p.type === 'touch' ? 24 : (p.type === 'pen' ? 16 : 11);
    const result = pickAt(this.engine, p.x, p.y, tol);
    const now = performance.now();
    const double = now - this.lastTap.t < 340 && Math.hypot(p.x - this.lastTap.x, p.y - this.lastTap.y) < 26;
    this.lastTap = { t: double ? 0 : now, x: p.x, y: p.y };
    if (double && result.best && this.h.onActivate) { this.h.onActivate(result.best); return; }
    if (this.h.onPick) this.h.onPick(result, { x: p.x, y: p.y, type: p.type });
  }
  _hoverAt(x, y) {
    const r = pickAt(this.engine, x, y, 9);
    this._hover(r.best, x, y);
  }
  _hover(id, x, y) {
    if (id === this.hoverId && !id) return;
    this.hoverId = id;
    this.canvas.style.cursor = id ? 'pointer' : '';
    if (this.h.onHover) this.h.onHover(id, x, y);
  }
  _wheel(e) {
    if (!this.enabled) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 32 : (e.deltaMode === 2 ? 400 : 1);
    const dy = Math.max(-240, Math.min(240, e.deltaY * unit));
    this.rig.zoom(Math.exp(dy * (e.ctrlKey ? 0.009 : 0.0016)));
    if (this.h.onInteract) this.h.onInteract('zoom');
  }
  _key(e) {
    if (!this.enabled || e.altKey || e.ctrlKey || e.metaKey) return;
    const step = e.shiftKey ? 0.05 : 0.12;
    let used = true;
    switch (e.key) {
      case 'ArrowLeft': e.shiftKey ? this.rig.panBy(0.06, 0) : this.rig.rotate(-step, 0); break;
      case 'ArrowRight': e.shiftKey ? this.rig.panBy(-0.06, 0) : this.rig.rotate(step, 0); break;
      case 'ArrowUp': e.shiftKey ? this.rig.panBy(0, 0.06) : this.rig.rotate(0, step); break;
      case 'ArrowDown': e.shiftKey ? this.rig.panBy(0, -0.06) : this.rig.rotate(0, -step); break;
      case '+': case '=': this.rig.zoom(0.8); break;
      case '-': case '_': this.rig.zoom(1.25); break;
      default: used = false;
    }
    if (used) { e.preventDefault(); e.stopPropagation(); if (this.h.onInteract) this.h.onInteract('key'); }
  }
  /** Rotation inertia after a drag (skipped under reduced motion). */
  update(dt) {
    if (this.pointers.size || this.rig.reducedMotion) return;
    if (Math.abs(this.vel[0]) + Math.abs(this.vel[1]) < 1e-4) return;
    this.rig.rotate(this.vel[0] * 0.5, this.vel[1] * 0.5);
    const k = Math.exp(-dt * 6.5);
    this.vel[0] *= k; this.vel[1] *= k;
  }
}
