// Keyboard and gamepad. Continuous controls are polled each frame; discrete
// actions (camera, pause, menu navigation) are queued once per press.
const KEYS = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  nitro: ['ShiftLeft', 'ShiftRight']
};
const DEAD = 0.12;

const shape = (v) => {
  const a = Math.abs(v);
  if (a < DEAD) return 0;
  const n = Math.min(1, (a - DEAD) / (1 - DEAD));
  return Math.sign(v) * (0.45 * n + 0.55 * n * n);
};

export class Input {
  constructor(target = window) {
    this.held = new Set();
    this.queue = [];
    this.padButtons = [];
    this.padRepeat = 0;
    this.lastDevice = 'keyboard';
    target.addEventListener('keydown', (e) => this.#down(e));
    target.addEventListener('keyup', (e) => this.held.delete(e.code));
    target.addEventListener('blur', () => this.held.clear());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.held.clear(); });
  }

  #down(e) {
    this.lastDevice = 'keyboard';
    if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Tab') e.preventDefault();
    this.held.add(e.code);
    const nav = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }[e.code];
    if (nav) this.queue.push(nav);
    if (e.repeat) return;
    if (e.code === 'KeyC') this.queue.push('camera');
    if (e.code === 'Escape') this.queue.push('pause');
    if (e.code === 'Enter' || e.code === 'Space') this.queue.push('confirm');
    if (e.code === 'Backspace') this.queue.push('back');
  }

  #any(codes) { return codes.some((c) => this.held.has(c)); }

  #pad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) if (p && p.connected && p.mapping === 'standard') return p;
    for (const p of pads) if (p && p.connected) return p;
    return null;
  }

  /** Call once per frame: returns driving input and refreshes the action queue. */
  poll(dt) {
    const out = {
      steer: (this.#any(KEYS.right) ? 1 : 0) - (this.#any(KEYS.left) ? 1 : 0),
      throttle: this.#any(KEYS.up) ? 1 : 0,
      brake: this.#any(KEYS.down) ? 1 : 0,
      nitro: this.#any(KEYS.nitro),
      analog: false
    };
    const pad = this.#pad();
    if (!pad) return out;
    const value = (i) => pad.buttons[i]?.value ?? 0;
    const pressed = (i) => !!pad.buttons[i]?.pressed;
    const stick = shape(pad.axes[0] ?? 0);
    const rt = value(7), lt = value(6);
    const nitro = pressed(0) || pressed(2) || pressed(5);
    if (Math.abs(stick) > 0 || rt > 0.05 || lt > 0.05 || nitro) this.lastDevice = 'gamepad';
    if (Math.abs(stick) > 0 && out.steer === 0) { out.steer = stick; out.analog = true; }
    out.throttle = Math.max(out.throttle, rt);
    out.brake = Math.max(out.brake, lt);
    out.nitro = out.nitro || nitro;

    const edges = { 0: 'confirm', 1: 'back', 3: 'camera', 9: 'pause', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
    for (const [i, action] of Object.entries(edges)) {
      const now = pressed(+i);
      if (now && !this.padButtons[i]) { this.queue.push(action); this.lastDevice = 'gamepad'; }
      this.padButtons[i] = now;
    }
    // left stick doubles as menu navigation with a repeat delay
    this.padRepeat = Math.max(0, this.padRepeat - dt);
    const sx = pad.axes[0] ?? 0, sy = pad.axes[1] ?? 0;
    const dir = sy < -0.6 ? 'up' : sy > 0.6 ? 'down' : sx < -0.6 ? 'left' : sx > 0.6 ? 'right' : null;
    if (dir && this.padRepeat === 0) { this.queue.push(dir); this.padRepeat = 0.24; }
    else if (!dir) this.padRepeat = 0;
    return out;
  }

  /** Discrete actions since the last call. */
  drain() {
    const q = this.queue;
    this.queue = [];
    return q;
  }
}
