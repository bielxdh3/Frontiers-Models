// What the player's car does to the world: tyre screech, surface rolling,
// wind, nitro, exhaust pops, guardrail scrape, impacts and bridge resonance.
import { clamp, saturate, smoothstep } from '../core/math.js';

const ROLL_LEVEL = { asphalt: 0.5, kerb: 0.9, sand: 0.8, grass: 0.75 };

export class DrivingSounds {
  constructor(mixer) {
    this.mixer = mixer;
    const loop = (name, bus = mixer.bus.sfx) => mixer.loop(mixer.sample(name), bus);
    this.squealRear = loop('squeal-a');
    this.squealFront = loop('squeal-b');
    this.roll = { asphalt: loop('roll-asphalt'), kerb: loop('roll-kerb'), sand: loop('roll-sand'), grass: loop('roll-grass') };
    this.wind = loop('wind');
    this.scraping = loop('scrape');
    this.nitro = loop('nitro', mixer.bus.player);
    this.pops = mixer.manifest.pops.map((p) => mixer.buffers[p.file]);
    this.wasNitro = false;
    this.lastThrottle = 0;
    this.nitroOffAt = -Infinity; // the autopilot taps the button; ignite only after a real pause
    this.crackleAt = -Infinity;
    this.#resonance();
  }

  /** Short damped echoes of engine and tyres, opened up on the stone bridge. */
  #resonance() {
    const { ctx, bus, game } = this.mixer;
    this.send = ctx.createGain();
    this.send.gain.value = 0;
    bus.player.connect(this.send);
    bus.sfx.connect(this.send);
    for (const [time, feedback] of [[0.017, 0.4], [0.029, 0.34], [0.047, 0.28]]) {
      const delay = ctx.createDelay(0.1);
      delay.delayTime.value = time;
      const damping = ctx.createBiquadFilter();
      damping.type = 'lowpass';
      damping.frequency.value = 2100;
      const back = ctx.createGain();
      back.gain.value = feedback;
      this.send.connect(delay).connect(damping).connect(back).connect(delay);
      damping.connect(game);
    }
  }

  bridge(on) {
    if (on === this.onBridge) return;
    this.onBridge = on;
    this.send.gain.setTargetAtTime(on ? 0.55 : 0, this.mixer.ctx.currentTime, 0.12);
  }

  pop(count = 1, gain = 0.5) {
    let delay = 0;
    for (let i = 0; i < count; i++) {
      const buffer = this.pops[(Math.random() * this.pops.length) | 0];
      this.mixer.shot(buffer, this.mixer.bus.player, { gain: gain * (0.6 + 0.4 * Math.random()), rate: 0.85 + Math.random() * 0.3, delay });
      delay += 0.07 + Math.random() * 0.09;
    }
  }

  impact(strength, gain = 1) {
    const name = strength > 7 ? 'impact-heavy' : strength > 3 ? 'impact-medium' : 'impact-light';
    this.mixer.shot(this.mixer.sample(name), this.mixer.bus.sfx, { gain: saturate(0.3 + strength / 12) * gain, rate: 0.9 + Math.random() * 0.2 });
  }

  /** Returns the notable things that began this frame, for the event log. */
  update(car) {
    const began = [];
    const v = car.speed;
    const paved = car.surfaceRoll === 'asphalt' || car.surfaceRoll === 'kerb';
    const slip = car.airborne ? 0 : car.slip * (paved ? 1 : 0.2);
    const rear = car.slipR / (car.slipF + car.slipR + 1e-4);
    const screech = smoothstep(0.12, 0.85, slip) * 0.8;
    this.squealRear.set(screech * (0.3 + 0.7 * rear), 0.92 + 0.18 * slip);
    this.squealFront.set(screech * (1 - 0.7 * rear), 0.86 + 0.14 * slip);
    if (screech > 0.3 && !this.screeching) {
      this.screeching = true;
      began.push('slip');
    } else if (screech < 0.15) this.screeching = false;

    const surface = car.surfaceRoll === 'gravel' ? 'sand' : car.surfaceRoll;
    const moving = car.airborne ? 0 : smoothstep(1, 32, v);
    for (const [name, loop] of Object.entries(this.roll)) {
      // kerb teeth arrive faster with speed; gravel is brighter than sand
      const rate = name === 'kerb' ? clamp(v / 30, 0.5, 1.7) : (car.surfaceRoll === 'gravel' ? 1.15 : 0.8) + v / 120;
      loop.set(name === surface ? moving * ROLL_LEVEL[name] : 0, rate, 0.04);
    }
    this.wind.set(saturate(v / 52) ** 2 * 0.6, 0.85 + v / 170);
    this.scraping.set(car.scraping * 0.75, 0.85 + v / 140, 0.025);

    const now = this.mixer.ctx.currentTime;
    if (!car.nitroActive && this.wasNitro) this.nitroOffAt = now;
    if (car.nitroActive && !this.wasNitro && now - this.nitroOffAt > 0.9) {
      this.mixer.shot(this.mixer.sample('nitro-start'), this.mixer.bus.player, { gain: 0.75 });
      this.pop(2, 0.55);
      began.push('nitro');
    }
    this.wasNitro = car.nitroActive;
    this.nitro.set(car.nitroActive ? 0.6 : 0, 1 + v / 450, car.nitroActive ? 0.07 : 0.14);

    // lifting off near the top of the range crackles
    if (this.lastThrottle > 0.8 && car.throttle < 0.1 && car.rpm > car.spec.redline * 0.7 && now - this.crackleAt > 1.8) {
      this.crackleAt = now;
      this.pop(2 + ((Math.random() * 3) | 0), 0.45);
      began.push('crackle');
    }
    this.lastThrottle = car.throttle;
    return began;
  }

  silence() {
    for (const loop of [this.squealRear, this.squealFront, this.wind, this.scraping, this.nitro, ...Object.values(this.roll)]) loop.set(0, loop.rate, 0.08);
    this.wasNitro = false;
    this.lastThrottle = 0;
    this.bridge(false);
  }
}
