// The game's sound: builds the graph after the first user gesture, then drives
// every voice from the simulation state once per frame.
import { clamp } from '../core/math.js';
import { Ambience } from './ambience.js';
import { DrivingSounds } from './effects.js';
import { Interface } from './interface.js';
import { encodeWav, loadSamples, Mixer } from './mixer.js';
import { EngineVoice } from './motor.js';

const AI_RANGE = 150;
const SOUND_SPEED = 343;

export class GameAudio {
  constructor(world, { church = null } = {}) {
    this.world = world;
    this.church = church;
    this.volumes = { master: 0.8, sfx: 0.9, music: 0.6 };
    this.samples = null;
    this.ctx = null;
    this.mixer = null;
    this.voices = [];
    this.fieldKey = '';
    this.log = [];
    this.raceTime = 0;
  }

  async preload(progress) {
    this.samples = await loadSamples('assets/audio/audio.json', progress);
    this.#build();
  }

  /** Call from a user gesture: browsers only let audio start then. */
  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext({ latencyHint: 'interactive' });
      this.#build();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  #build() {
    if (this.mixer || !this.ctx || !this.samples) return;
    this.mixer = new Mixer(this.ctx, this.samples);
    this.mixer.setVolumes(this.volumes);
    this.drive = new DrivingSounds(this.mixer);
    this.ambience = new Ambience(this.mixer, this.world.track, this.church);
    this.ui = new Interface(this.mixer);
  }

  setVolumes(volumes) {
    Object.assign(this.volumes, volumes);
    this.mixer?.setVolumes(this.volumes);
  }

  /** Menu feedback: 'navigate', 'confirm' or 'back'. */
  cue(name) { this.ui?.[name](); }

  /** One engine per car; rebuilt only when the line-up of cars changes. */
  #field(entries) {
    const key = entries.map((e) => e.car.spec.id + (e.player ? '*' : '')).join();
    if (key === this.fieldKey) return;
    for (const v of this.voices) { v.motor.stop(); v.node.disconnect(); }
    this.fieldKey = key;
    const { ctx, bus, manifest } = this.mixer;
    this.voices = entries.map((e) => {
      let node;
      if (e.player) {
        node = ctx.createBiquadFilter(); // muffles the engine from inside the cabin
        node.type = 'lowpass';
        node.frequency.value = 18000;
        node.connect(bus.player);
      } else {
        node = ctx.createPanner();
        node.panningModel = 'equalpower';
        node.distanceModel = 'inverse';
        node.refDistance = 7;
        node.rolloffFactor = 1.25;
        node.connect(bus.ai);
      }
      return { id: e.id, player: !!e.player, node, motor: new EngineVoice(this.mixer, manifest.engines[e.car.spec.id], node), radial: 0, side: 0, passedAt: 0 };
    });
  }

  #listen(camera) {
    const l = this.ctx.listener, m = camera.matrixWorld.elements;
    l.positionX.value = m[12]; l.positionY.value = m[13]; l.positionZ.value = m[14];
    l.forwardX.value = -m[8]; l.forwardY.value = -m[9]; l.forwardZ.value = -m[10];
    l.upX.value = m[4]; l.upY.value = m[5]; l.upZ.value = m[6];
    return { x: m[12], y: m[13], z: m[14] };
  }

  note(type, data = {}) {
    this.log.push({ at: +this.ctx.currentTime.toFixed(3), race: +this.raceTime.toFixed(2), type, ...data });
    if (this.log.length > 4000) this.log.splice(0, 1000);
  }

  /**
   * frame: { screen: 'menu'|'garage'|'race'|'paused'|'results', race, events, camera,
   *          cockpit, night }
   */
  update(dt, { screen, race, events = [], camera, cockpit = false, night = false }) {
    if (!this.mixer) return;
    const ear = this.#listen(camera);
    this.mixer.setPaused(screen === 'paused');
    this.ui.update(dt, screen === 'menu' || screen === 'garage' || screen === 'results');
    if (screen === 'paused') return;

    const driving = !!race && screen !== 'menu';
    const player = race?.player;
    this.ambience.update(dt, driving ? player.car.s : this.world.track.startS, night, ear);
    if (!driving) {
      for (const v of this.voices) v.motor.silence();
      this.drive.silence();
      return;
    }
    this.raceTime = race.time;
    this.#field(race.entries);
    for (const event of events) this.#event(event, race, ear);

    const car = player.car;
    for (const what of this.drive.update(car)) this.note(what, { kmh: Math.round(car.speed * 3.6) });
    const bridge = this.world.layout.onBridge(car.s);
    if (bridge !== this.onBridge) {
      this.onBridge = bridge;
      this.note('bridge', { enter: bridge });
      this.drive.bridge(bridge);
    }

    const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
    for (const voice of this.voices) {
      const other = race.entries[voice.id].car;
      const state = { rpm: other.rpm, idle: other.spec.idle, redline: other.spec.redline, throttle: other.throttle, shifting: other.shiftTimer > 0 };
      if (voice.player) {
        voice.motor.update(dt, state);
        if (voice.cockpit !== cockpit) {
          voice.cockpit = cockpit;
          voice.node.frequency.setTargetAtTime(cockpit ? 3400 : 18000, this.ctx.currentTime, 0.08);
        }
        continue;
      }
      voice.node.positionX.value = other.x;
      voice.node.positionY.value = other.y + 0.5;
      voice.node.positionZ.value = other.z;
      const range = Math.hypot(other.x - ear.x, other.y - ear.y, other.z - ear.z);
      // Doppler from the closing speed: the listener rides with the player, and
      // physics velocities are steady where frame-to-frame distances are not
      const radial = ((other.vx - car.vx) * (other.x - ear.x) + (other.vz - car.vz) * (other.z - ear.z)) / Math.max(1, range);
      voice.radial += (radial - voice.radial) * Math.min(1, dt * 8);
      state.pitch = clamp(1 - (0.7 * voice.radial) / SOUND_SPEED, 0.9, 1.1);
      state.volume = range < AI_RANGE ? 1 : 0;
      voice.motor.update(dt, state);

      // a pass-by: this rival goes from clearly ahead to clearly behind, or back
      const along = (other.x - car.x) * fx + (other.z - car.z) * fz;
      if (Math.abs(along) > 1.5) {
        const side = Math.sign(along);
        if (voice.side && side !== voice.side && Math.hypot(other.x - car.x, other.z - car.z) < 10 && race.time - voice.passedAt > 2) {
          voice.passedAt = race.time;
          this.note('pass-by', { car: voice.id, kmh: Math.round(Math.abs(other.speed - car.speed) * 3.6) });
        }
        voice.side = side;
      }
    }
  }

  #event(event, race, ear) {
    const me = race.player.id;
    const mine = event.car === me || event.b === me;
    if (event.type === 'countdown') this.ui.count();
    else if (event.type === 'go') this.ui.go();
    else if (event.type === 'finish' && mine) this.ui.finish();
    else if (event.type === 'shift' && mine) {
      if (event.up && event.throttle > 0.7 && Math.random() < 0.6) this.drive.pop(1, 0.55);
      this.note('shift', { up: event.up, gear: race.player.car.gear + 1 });
    } else if (event.type === 'impact') {
      if (mine) {
        this.drive.impact(event.strength);
        this.note('impact', { strength: +event.strength.toFixed(1), kind: event.kind });
      } else {
        const range = Math.hypot(event.x - ear.x, event.z - ear.z);
        if (range < 40) this.drive.impact(event.strength, 0.5 * (1 - range / 40));
      }
    } else if (event.type === 'land' && mine && event.strength > 0.15) this.drive.impact(1 + 3 * event.strength, 0.6);
  }

  stats() {
    return {
      state: this.ctx?.state ?? 'locked',
      voices: this.mixer?.active.size ?? 0,
      loops: this.mixer ? [...this.mixer.active].filter((s) => s.loop).length : 0,
      peakVoices: this.mixer?.peakVoices ?? 0,
      engines: this.voices.length,
      aiEngines: this.voices.filter((v) => !v.player).length
    };
  }

  async startCapture() {
    this.recording = await this.mixer.record();
    this.captureStart = this.ctx.currentTime;
  }

  /** Stops recording; returns a WAV blob, its peak and the events heard in it. */
  async stopCapture() {
    const wav = encodeWav(await this.recording.stop());
    const events = this.log.filter((e) => e.at >= this.captureStart).map((e) => ({ ...e, at: +(e.at - this.captureStart).toFixed(2) }));
    this.recording = null;
    return { ...wav, events };
  }
}
