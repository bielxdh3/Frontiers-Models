// Keyboard and gamepad. The mapping is the one fixed by the specification; D and right always mean right.
import type { Controls } from '../physics/vehicle.ts';
export type MenuKey = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back';
const MENU: Record<string, MenuKey> = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back' };
export class Input {
  private keys = new Set<string>(); private pad: boolean[] = []; private repeat = 0; onMenu: (k: MenuKey, e?: KeyboardEvent) => boolean = () => false; onCamera = () => {}; onPause = () => {}; onGesture = () => {}; /** true while driving: keys go to the car */ driving = () => false; usingPad = false;
  constructor() {
    addEventListener('keydown', e => { this.onGesture(); if (e.metaKey || e.ctrlKey || e.altKey) return; if (/^(Arrow|Space|Backspace|Tab)/.test(e.code)) e.preventDefault(); if (this.driving()) { if (!e.repeat) { if (e.code === 'KeyC') this.onCamera(); if (e.code === 'Escape') this.onPause(); } this.keys.add(e.code); this.usingPad = false; return; } const k = MENU[e.code]; if (k && !(e.repeat && (k === 'ok' || k === 'back'))) this.onMenu(k, e); });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear()); addEventListener('pointerdown', () => this.onGesture());
  }
  clear() { this.keys.clear(); }
  private has(...k: string[]) { return k.some(c => this.keys.has(c)); }
  private gamepad() { for (const g of navigator.getGamepads?.() ?? []) if (g && g.connected && g.buttons.length >= 10) return g; return null; }
  /** Called once per frame: edge-triggered buttons and menu navigation. */
  poll(dt: number) { const g = this.gamepad(); if (!g) { this.pad = []; return; } const b = g.buttons.map(q => q.pressed), hit = (i: number) => b[i] && !this.pad[i], drive = this.driving(); if (b.some(Boolean)) this.onGesture(); if (drive) { if (hit(3)) this.onCamera(); if (hit(9)) this.onPause(); } else { if (hit(0)) this.onMenu('ok'); if (hit(1) || hit(9)) this.onMenu('back'); const y = (b[12] || g.axes[1] < -0.6 ? -1 : 0) + (b[13] || g.axes[1] > 0.6 ? 1 : 0), x = (b[14] || g.axes[0] < -0.6 ? -1 : 0) + (b[15] || g.axes[0] > 0.6 ? 1 : 0); this.repeat -= dt; if (!x && !y) this.repeat = 0; else if (this.repeat <= 0) { this.repeat = 0.19; this.onMenu(y < 0 ? 'up' : y > 0 ? 'down' : x < 0 ? 'left' : 'right'); } } this.pad = b; }
  /** Writes the current driver input into the car controls. */
  read(c: Controls) {
    let thr = this.has('KeyW', 'ArrowUp') ? 1 : 0, brk = this.has('KeyS', 'ArrowDown') ? 1 : 0, st = (this.has('KeyD', 'ArrowRight') ? 1 : 0) - (this.has('KeyA', 'ArrowLeft') ? 1 : 0), nit = this.has('ShiftLeft', 'ShiftRight'); const g = this.gamepad(); if (g) { const rt = g.buttons[7]?.value ?? 0, lt = g.buttons[6]?.value ?? 0, ax = g.axes[0] ?? 0, d = 0.12, x = Math.abs(ax) < d ? 0 : Math.sign(ax) * ((Math.abs(ax) - d) / (1 - d)) ** 1.35; if (rt > 0.03 || lt > 0.03 || x) this.usingPad = true; thr = Math.max(thr, rt); brk = Math.max(brk, lt); if (!st) st = x; nit ||= !!(g.buttons[0]?.pressed || g.buttons[2]?.pressed || g.buttons[5]?.pressed); } c.throttle = thr; c.brake = brk; c.steer = st; c.nitro = nit;
  }
}
