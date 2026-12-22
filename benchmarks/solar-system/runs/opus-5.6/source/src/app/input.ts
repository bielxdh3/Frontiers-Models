// Mouse and keyboard. The right button always orbits and the wheel always zooms; the left button belongs to whoever claims it.
import type { App } from './app.ts';

export interface Pointer { x: number; y: number; dx: number; dy: number; startX: number; startY: number; moved: boolean; shift: boolean; alt: boolean; ctrl: boolean }
export interface LeftHandler { down?(p: Pointer): boolean; move?(p: Pointer): void; up?(p: Pointer): void; hover?(p: Pointer): void; cancel?(): void; double?(p: Pointer): void }

const SLOP = 4;
export class Input {
  left: LeftHandler | null = null;
  p: Pointer = { x: innerWidth / 2, y: innerHeight / 2, dx: 0, dy: 0, startX: 0, startY: 0, moved: false, shift: false, alt: false, ctrl: false };
  private button = -1; private claimed = false; private lastClick = { t: 0, x: 0, y: 0 };
  onKey: ((code: string, e: KeyboardEvent) => boolean) | null = null;
  /** true while the pointer is over the scene, not over the interface */
  overScene = true;

  constructor(private app: App, el: HTMLElement) {
    const set = (e: PointerEvent | WheelEvent) => { this.p.dx = e.clientX - this.p.x; this.p.dy = e.clientY - this.p.y; this.p.x = e.clientX; this.p.y = e.clientY; this.p.shift = e.shiftKey; this.p.alt = e.altKey; this.p.ctrl = e.ctrlKey; };
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => {
      set(e); if (this.button >= 0) return; el.setPointerCapture(e.pointerId); this.button = e.button; this.p.startX = e.clientX; this.p.startY = e.clientY; this.p.moved = false; this.claimed = false; (document.activeElement as HTMLElement | null)?.blur?.();
      if (e.button === 0) this.claimed = this.left?.down?.(this.p) ?? false;
      e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => {
      set(e);
      if (this.button < 0) { this.left?.hover?.(this.p); return; }
      if (!this.p.moved && Math.hypot(this.p.x - this.p.startX, this.p.y - this.p.startY) > SLOP) this.p.moved = true;
      if (this.button === 0 && this.claimed) { this.left?.move?.(this.p); return; }
      if (this.p.moved && (this.button === 0 || this.button === 2 || this.button === 1)) this.app.cam.orbitBy(this.p.dx, this.p.dy);
    });
    const up = (e: PointerEvent) => {
      if (this.button !== e.button) return; set(e); const b = this.button; this.button = -1;
      if (b === 0 && this.claimed) { this.left?.up?.(this.p); }
      else if (b === 0 && !this.p.moved) this.app.click(this.p.x, this.p.y);
      if (b === 0 && !this.p.moved) {
        const now = performance.now(), l = this.lastClick; if (now - l.t < 340 && Math.hypot(l.x - this.p.x, l.y - this.p.y) < 8) { this.left?.double?.(this.p); this.lastClick.t = 0; } else this.lastClick = { t: now, x: this.p.x, y: this.p.y };
      }
      this.claimed = false;
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', () => { if (this.claimed) this.left?.cancel?.(); this.button = -1; this.claimed = false; });
    el.addEventListener('pointerenter', () => { this.overScene = true; }); el.addEventListener('pointerleave', () => { this.overScene = false; });
    const wheel = (e: WheelEvent) => { set(e); e.preventDefault(); const k = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1; this.app.cam.zoomBy(e.deltaY * k); };
    el.addEventListener('wheel', wheel, { passive: false });
    addEventListener('keydown', (e) => {
      this.p.shift = e.shiftKey; this.p.alt = e.altKey; this.p.ctrl = e.ctrlKey;
      if (e.ctrlKey || e.metaKey || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (this.onKey?.(e.code, e)) { e.preventDefault(); return; }
      if (e.altKey) e.preventDefault();
      app.cam.keys.add(e.code);
    });
    addEventListener('keyup', (e) => { this.p.shift = e.shiftKey; this.p.alt = e.altKey; this.p.ctrl = e.ctrlKey; app.cam.keys.delete(e.code); });
    addEventListener('blur', () => app.cam.keys.clear());
    addEventListener('click', (e) => { if (e.detail > 0) (document.activeElement as HTMLElement | null)?.blur?.(); }); // a button pressed with the mouse gives the keyboard back to the scene
  }
  get dragging() { return this.button >= 0; }
  get holding() { return this.button === 0 && this.claimed; }
}
