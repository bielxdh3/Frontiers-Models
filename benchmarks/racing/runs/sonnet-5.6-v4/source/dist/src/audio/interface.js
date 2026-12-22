// Menu sounds (synthesised) and the menu music track.
export class Interface {
  constructor(mixer) {
    this.mixer = mixer;
    const ctx = mixer.ctx;
    this.element = new Audio(mixer.manifest.music.file);
    this.element.loop = true;
    this.element.preload = 'none'; // streamed the first time it plays
    this.music = ctx.createGain();
    this.music.gain.value = 0;
    ctx.createMediaElementSource(this.element).connect(this.music).connect(mixer.bus.music);
    this.level = 0;
  }

  /** Fades the track in for menus and results, out for racing. */
  update(dt, wanted) {
    const level = Math.max(0, Math.min(1, this.level + (wanted ? dt / 1.5 : -dt / 0.8)));
    if (wanted && this.element.paused) this.element.play().catch(() => {});
    if (level !== this.level) {
      this.level = level;
      this.music.gain.setTargetAtTime(level, this.mixer.ctx.currentTime, 0.05);
      if (level === 0) this.element.pause();
    }
  }

  /** Short soft notes, one after another. */
  tone(notes, { length = 0.09, step = length * 0.8, type = 'triangle', gain = 0.5 } = {}) {
    const { ctx, bus } = this.mixer;
    notes.forEach((hz, i) => {
      const at = ctx.currentTime + i * step;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = hz;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(gain, at + 0.008);
      env.gain.exponentialRampToValueAtTime(0.001, at + length);
      osc.connect(env).connect(bus.ui);
      osc.addEventListener('ended', () => env.disconnect());
      osc.start(at);
      osc.stop(at + length + 0.02);
      this.mixer.track(osc);
    });
  }

  navigate() { this.tone([660], { length: 0.06, gain: 0.3 }); }
  confirm() { this.tone([520, 780], { length: 0.12, step: 0.07 }); }
  back() { this.tone([430, 320], { length: 0.11, step: 0.07, gain: 0.4 }); }
  count() { this.tone([440], { length: 0.32, type: 'square', gain: 0.22 }); }
  go() { this.tone([880], { length: 0.7, type: 'square', gain: 0.24 }); }
  finish() { this.tone([523, 659, 784, 1047, 784, 1047], { length: 0.3, step: 0.13 }); }
}
