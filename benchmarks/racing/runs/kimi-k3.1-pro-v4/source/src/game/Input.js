export class Input {
  constructor({ onCamera = () => {}, onPause = () => {} }) {
    this.keys = new Set(); this.external = false; this.enabled = false;
    this.onCamera = onCamera; this.onPause = onPause; this.gamepadButtons = [];
    this.keydown = event => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      this.keys.add(event.code);
      if (event.code === 'KeyC' && !event.repeat) this.onCamera();
      if (event.code === 'Escape' && !event.repeat) this.onPause();
    };
    this.keyup = event => this.keys.delete(event.code);
    this.blur = () => this.keys.clear();
    addEventListener('keydown', this.keydown); addEventListener('keyup', this.keyup); addEventListener('blur', this.blur);
  }

  update(player, enabled = true) {
    this.enabled = enabled;
    if (this.external || player.autopilot) return;
    if (!enabled) {
      player.controls.throttle = 0; player.controls.brake = 0; player.controls.steer = 0; player.controls.nitro = false;
      return;
    }
    let throttle = this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0;
    let brake = this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0;
    let steer = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    let nitro = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const gamepad = navigator.getGamepads?.()[0];
    if (gamepad) {
      throttle = Math.max(throttle, gamepad.buttons[7]?.value || 0);
      brake = Math.max(brake, gamepad.buttons[6]?.value || 0);
      if (Math.abs(gamepad.axes[0] || 0) > 0.12) steer = gamepad.axes[0];
      nitro ||= !!(gamepad.buttons[0]?.pressed || gamepad.buttons[2]?.pressed || gamepad.buttons[5]?.pressed);
      const pressed = index => !!gamepad.buttons[index]?.pressed;
      if (pressed(3) && !this.gamepadButtons[3]) this.onCamera();
      if (pressed(9) && !this.gamepadButtons[9]) this.onPause();
      this.gamepadButtons = gamepad.buttons.map(button => button.pressed);
    }
    player.controls.throttle = throttle; player.controls.brake = brake; player.controls.steer = steer; player.controls.nitro = nitro;
  }
}
