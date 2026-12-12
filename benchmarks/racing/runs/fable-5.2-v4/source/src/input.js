// Keyboard (WASD + arrows, Shift nitro, C camera, Esc pause) and gamepad input. Digital keys are ramped into analog axes.
import { clamp } from './util.js';
export class Input {
  constructor() {
    this.keys = new Set(); this.state = { throttle: 0, brake: 0, steer: 0, nitro: false }; this.onCamera = null; this.onPause = null; this.onAny = null; this.pad = null; this.padPrev = {}; this.override = null; this.kSteer = 0; this.kThr = 0; this.kBrk = 0;
    window.addEventListener('keydown', e => { if (e.repeat) return; this.keys.add(e.code); if (e.code === 'KeyC' && this.onCamera) this.onCamera(); if (e.code === 'Escape' && this.onPause) { this.onPause(); e.preventDefault(); } if (this.onAny) this.onAny(e);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault(); });
    window.addEventListener('keyup', e => this.keys.delete(e.code)); window.addEventListener('blur', () => this.keys.clear());
    window.addEventListener('gamepadconnected', e => { this.pad = e.gamepad.index; }); window.addEventListener('gamepaddisconnected', () => { this.pad = null; });
  }
  down(...codes) { for (const c of codes) if (this.keys.has(c)) return true; return false; }
  update(dt, speedKmh = 0) {
    const s = this.state; if (this.override) { Object.assign(s, this.override); return s; }
    const L = this.down('KeyA', 'ArrowLeft'), R = this.down('KeyD', 'ArrowRight'); const target = (R ? 1 : 0) - (L ? 1 : 0); // +1 = right
    const rate = target === 0 ? 5.5 : (Math.sign(target) !== Math.sign(this.kSteer) && this.kSteer !== 0 ? 7.5 : 3.4 - Math.min(1.4, speedKmh / 160));
    this.kSteer += clamp(target - this.kSteer, -rate * dt, rate * dt);
    this.kThr += clamp((this.down('KeyW', 'ArrowUp') ? 1 : 0) - this.kThr, -8 * dt, 6 * dt); this.kBrk += clamp((this.down('KeyS', 'ArrowDown') ? 1 : 0) - this.kBrk, -10 * dt, 7 * dt);
    let steer = this.kSteer, thr = this.kThr, brk = this.kBrk, nitro = this.down('ShiftLeft', 'ShiftRight');
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; const gp = this.pad !== null ? pads[this.pad] : null;
    if (gp && gp.connected) { const dz = (v) => Math.abs(v) < 0.12 ? 0 : (v - Math.sign(v) * 0.12) / 0.88; const ax = dz(gp.axes[0] || 0); const b = (i) => gp.buttons[i] ? gp.buttons[i].value : 0;
      if (Math.abs(ax) > Math.abs(steer)) steer = Math.sign(ax) * Math.pow(Math.abs(ax), 1.6); thr = Math.max(thr, b(7)); brk = Math.max(brk, b(6)); nitro = nitro || b(0) > 0.5 || b(2) > 0.5;
      const edge = (i, fn) => { const p = b(i) > 0.5; if (p && !this.padPrev[i] && fn) fn(); this.padPrev[i] = p; }; edge(3, this.onCamera); edge(9, this.onPause); }
    s.steer = clamp(steer, -1, 1); s.throttle = clamp(thr, 0, 1); s.brake = clamp(brk, 0, 1); s.nitro = !!nitro; return s;
  }
}
