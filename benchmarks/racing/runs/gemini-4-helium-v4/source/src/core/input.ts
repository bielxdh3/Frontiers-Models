export interface ControlInput {
  throttle: number;  // 0..1
  brake: number;     // 0..1
  steer: number;     // -1 (left / A) .. +1 (right / D)
  nitro: boolean;
  handbrake: boolean;
}

export class InputManager {
  private keys = new Set<string>();
  private cameraCallbacks: (() => void)[] = [];
  private pauseCallbacks: (() => void)[] = [];
  private prevGamepadC = false;
  private prevGamepadStart = false;
  public overrideInput: Partial<ControlInput> | null = null;
  public anyGestureFired = false;
  private gestureListeners: (() => void)[] = [];

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', () => this.keys.clear());
    window.addEventListener('pointerdown', this.fireGesture, { passive: true });
  }

  private fireGesture = () => {
    if (!this.anyGestureFired) {
      this.anyGestureFired = true;
      for (const fn of this.gestureListeners) fn();
      this.gestureListeners = [];
    }
  };

  onFirstGesture(fn: () => void): void {
    if (this.anyGestureFired) fn();
    else this.gestureListeners.push(fn);
  }

  onCameraToggle(fn: () => void): void {
    this.cameraCallbacks.push(fn);
  }

  onPauseToggle(fn: () => void): void {
    this.pauseCallbacks.push(fn);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.fireGesture();
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    const wasDown = this.keys.has(code);
    this.keys.add(code);
    if (!wasDown) {
      if (code === 'KeyC') {
        for (const cb of this.cameraCallbacks) cb();
      } else if (code === 'Escape') {
        for (const cb of this.pauseCallbacks) cb();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  poll(): ControlInput {
    let throttle = (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ? 1 : 0;
    let brake = (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ? 1 : 0;
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    // Explicitly enforce Section 8.1: A/Left => -1 (left), D/Right => +1 (right)
    let steer = (right ? 1 : 0) - (left ? 1 : 0);
    let nitro = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    let handbrake = this.keys.has('Space');

    // Gamepad support
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads.find(p => p && p.connected);
    if (pad) {
      const rt = pad.buttons[7]?.value ?? 0;
      const lt = pad.buttons[6]?.value ?? 0;
      if (rt > 0.05) throttle = Math.max(throttle, rt);
      if (lt > 0.05) brake = Math.max(brake, lt);
      const lx = pad.axes[0] ?? 0;
      if (Math.abs(lx) > 0.12) {
        steer = Math.sign(lx) * Math.min(1, (Math.abs(lx) - 0.12) / 0.88);
      }
      if (pad.buttons[0]?.pressed || pad.buttons[2]?.pressed || pad.buttons[5]?.pressed) {
        nitro = true;
      }
      const cBtn = !!pad.buttons[3]?.pressed;
      if (cBtn && !this.prevGamepadC) {
        for (const cb of this.cameraCallbacks) cb();
      }
      this.prevGamepadC = cBtn;
      const stBtn = !!pad.buttons[9]?.pressed;
      if (stBtn && !this.prevGamepadStart) {
        for (const cb of this.pauseCallbacks) cb();
      }
      this.prevGamepadStart = stBtn;
    }

    if (this.overrideInput) {
      return {
        throttle: this.overrideInput.throttle ?? throttle,
        brake: this.overrideInput.brake ?? brake,
        steer: this.overrideInput.steer ?? steer,
        nitro: this.overrideInput.nitro ?? nitro,
        handbrake: this.overrideInput.handbrake ?? handbrake,
      };
    }

    return { throttle, brake, steer, nitro, handbrake };
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointerdown', this.fireGesture);
  }
}
