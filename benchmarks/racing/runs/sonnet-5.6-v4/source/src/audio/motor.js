// One car's engine: constant-RPM loops pitch-shifted to the current revs and
// cross-faded between neighbouring bands, with separate on- and off-throttle
// layers. Gear changes only move rpm and levels; no loop is ever restarted.
import { clamp, lerp, smoothstep } from '../core/math.js';

/** Equal-power cross-fade between the two bands either side of `rpm`. */
function blend(bands, rpm, pitch, level) {
  let hi = bands.findIndex((b) => b.rpm >= rpm);
  if (hi < 0) hi = bands.length - 1;
  const lo = Math.max(0, hi - 1);
  const t = lo === hi ? 1 : clamp(Math.log(rpm / bands[lo].rpm) / Math.log(bands[hi].rpm / bands[lo].rpm), 0, 1);
  const x = (smoothstep(0.18, 0.82, t) * Math.PI) / 2; // hand over in the middle of the gap
  for (let i = 0; i < bands.length; i++) {
    let weight = 0;
    if (i === hi) weight = lo === hi ? 1 : Math.sin(x);
    else if (i === lo) weight = Math.cos(x);
    bands[i].loop.set(weight * level, clamp((rpm / bands[i].rpm) * pitch, 0.4, 2.6), 0.028);
  }
}

export class EngineVoice {
  constructor(mixer, engine, output) {
    const ctx = mixer.ctx;
    this.mixer = mixer;
    this.level = ctx.createGain();
    this.level.gain.value = 0;
    this.chop = ctx.createGain(); // rev limiter: ignition cuts
    this.chop.connect(this.level).connect(output);
    const bands = (list) => list.map((b) => ({ rpm: b.rpm, loop: mixer.loop(mixer.buffers[b.file], this.chop) }));
    this.on = bands(engine.on);
    this.off = bands(engine.off);
    // a slow square wave gates the level while bouncing off the limiter
    this.lfo = ctx.createOscillator();
    this.lfo.type = 'square';
    this.lfo.frequency.value = 13;
    this.depth = ctx.createGain();
    this.depth.gain.value = 0;
    this.lfo.connect(this.depth).connect(this.chop.gain);
    this.lfo.start();
    this.load = 0;
    this.bounce = 0;
    this.volume = 0;
  }

  update(dt, { rpm, idle, redline, throttle, shifting = false, pitch = 1, volume = 1 }) {
    const t = this.mixer.ctx.currentTime;
    const wanted = throttle > 0.05 ? 0.35 + 0.65 * throttle : 0;
    // eases between the throttle layers so quick pedal work does not warble
    this.load += (wanted - this.load) * Math.min(1, dt * (wanted > this.load ? 11 : 6));
    const idling = 1 - smoothstep(idle * 1.15, idle * 2.3, rpm);
    let on = lerp(0.2, 1, Math.max(this.load, idling));
    let off = (1 - this.load) * (1 - idling) * 0.85;
    if (shifting) { on *= 0.3; off += 0.22; } // torque cut of the gear change
    blend(this.on, rpm, pitch, on);
    blend(this.off, rpm, pitch, off);

    const bounce = rpm > redline * 0.97 && throttle > 0.6 ? 0.3 : 0;
    if (bounce !== this.bounce) {
      this.bounce = bounce;
      this.depth.gain.setTargetAtTime(bounce, t, 0.02);
      this.chop.gain.setTargetAtTime(1 - bounce, t, 0.02);
    }
    const target = volume * (0.62 + 0.38 * (rpm / redline));
    if (Math.abs(target - this.volume) > 0.003 || (target === 0 && this.volume !== 0)) {
      this.volume = target;
      this.level.gain.setTargetAtTime(target, t, shifting ? 0.015 : 0.06);
    }
  }

  silence() {
    if (this.volume === 0) return;
    this.volume = 0;
    this.level.gain.setTargetAtTime(0, this.mixer.ctx.currentTime, 0.08);
  }

  stop() {
    for (const band of [...this.on, ...this.off]) band.loop.stop();
    this.lfo.stop();
    this.depth.disconnect();
    this.chop.disconnect();
    this.level.disconnect();
  }
}
