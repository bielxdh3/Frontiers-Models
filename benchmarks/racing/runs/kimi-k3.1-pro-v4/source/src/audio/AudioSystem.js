import { clamp } from '../core/math.js';

export class EngineBandVoice {
  constructor({ context, destination, buffers, rpms }) {
    if (!buffers || buffers.length < 4) throw new Error('EngineBandVoice requires at least four recorded RPM bands');
    this.context = context; this.destination = destination; this.rpms = rpms;
    this.started = false; this.running = false; this.loadLevel = 0; this.weights = buffers.map(() => 0);
    this.bands = buffers.map((buffer, index) => {
      const source = context.createBufferSource(); source.buffer = buffer; source.loop = true;
      const loadFilter = context.createBiquadFilter(); loadFilter.type = 'lowpass'; loadFilter.frequency.value = 6200; loadFilter.Q.value = 0.45;
      const coastFilter = context.createBiquadFilter(); coastFilter.type = 'lowpass'; coastFilter.frequency.value = 1900; coastFilter.Q.value = 0.55;
      const loadGain = context.createGain(), coastGain = context.createGain();
      loadGain.gain.value = 0; coastGain.gain.value = 0;
      source.connect(loadFilter); loadFilter.connect(loadGain); loadGain.connect(destination);
      source.connect(coastFilter); coastFilter.connect(coastGain); coastGain.connect(destination);
      return { source, loadFilter, coastFilter, loadGain, coastGain };
    });
  }

  start() {
    if (this.started) return;
    this.started = true; this.running = true;
    for (const band of this.bands) band.source.start(this.context.currentTime);
  }

  update({ rpm = 1200, throttle = 0, shifting = false, volume = 1 }) {
    if (!this.running) return;
    this.volume = clamp(volume, 0, 1);
    rpm = clamp(rpm, this.rpms[0] * 0.65, this.rpms[this.rpms.length - 1] * 1.25);
    let upper = this.rpms.findIndex(value => value >= rpm);
    if (upper <= 0) upper = 1;
    if (upper < 0) upper = this.rpms.length - 1;
    const lower = Math.max(0, upper - 1);
    const mix = clamp((rpm - this.rpms[lower]) / Math.max(1, this.rpms[upper] - this.rpms[lower]), 0, 1);
    this.weights = this.rpms.map((_, index) => index === lower ? 1 - mix : index === upper ? mix : 0);
    if (lower === upper) this.weights[lower] = 1;
    this.loadLevel = clamp(throttle, 0, 1);
    const now = this.context.currentTime;
    this.bands.forEach((band, index) => {
      const rate = clamp(rpm / this.rpms[index], 0.55, 1.8);
      band.source.playbackRate.setTargetAtTime(rate, now, shifting ? 0.025 : 0.055);
      band.loadGain.gain.setTargetAtTime(this.weights[index] * this.loadLevel * this.volume * 0.30, now, 0.045);
      band.coastGain.gain.setTargetAtTime(this.weights[index] * (1 - this.loadLevel) * this.volume * 0.20, now, 0.065);
      band.loadFilter.frequency.setTargetAtTime(shifting ? 2800 : 6200, now, shifting ? 0.02 : 0.08);
    });
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    for (const band of this.bands) band.source.stop(this.context.currentTime);
  }

  stats() {
    return {
      bandCount: this.bands.length, running: this.running,
      activeBands: this.weights.filter(weight => weight > 0.001).length,
      load: this.loadLevel, deceleration: 1 - this.loadLevel, volume: this.volume ?? 1,
      sourceIds: this.bands.map((_, index) => index),
    };
  }
}

const RPM_BANDS = [900, 1800, 2800, 4000];
const EFFECT_IDS = ['wind', 'tire', 'ocean', 'bells', 'asphalt', 'gravel', 'sand', 'dirt', 'forest', 'night'];
const ALL_EFFECTS = [...EFFECT_IDS, 'impact', 'nitro'];
const param = (parameter, value, now, smoothing = 0.05) => {
  if (parameter.setTargetAtTime) parameter.setTargetAtTime(value, now, smoothing);
  else parameter.value = value;
};

export class AudioSystem {
  constructor() {
    this.context = null; this.buffers = new Map(); this.vehicles = []; this.carType = 'GT';
    this.engines = []; this.effectLoops = new Map(); this.oneShots = new Set(); this.events = [];
    this.unlocked = false; this.racing = false; this.paused = false; this.wasBoosting = false;
    this.lastGear = 1; this.impactCooldown = 0; this.maxPeak = 0; this.maxVoices = 0; this.maxAiVoices = 0;
    this.volumes = { master: 0.8, sfx: 0.8, music: 0.35 }; this.capture = null; this.workletLoaded = false;
  }

  configure({ player, cars, carType = 'GT' }) {
    this.vehicles = cars; this.player = player;
    if (this.carType !== carType && this.engines.length) this.rebuildEngines(carType);
    this.carType = carType;
  }

  async unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') await this.context.resume();
      return this.stats();
    }
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) throw new Error('Web Audio is unavailable');
    const context = this.context = new Context({ latencyHint: 'interactive', sampleRate: 48000 });
    this.masterGain = context.createGain(); this.masterGain.gain.value = this.volumes.master;
    this.pauseGain = context.createGain(); this.pauseGain.gain.value = 1;
    this.compressor = context.createDynamicsCompressor();
    this.compressor.threshold.value = -8; this.compressor.knee.value = 2; this.compressor.ratio.value = 16;
    this.compressor.attack.value = 0.003; this.compressor.release.value = 0.16;
    this.limiter = context.createWaveShaper(); this.limiter.oversample = '4x';
    const curve = new Float32Array(4096), ceiling = 10 ** (-1 / 20);
    for (let i = 0; i < curve.length; i++) { const x = i / (curve.length - 1) * 2 - 1; curve[i] = Math.tanh(x * 1.25) / Math.tanh(1.25) * ceiling; }
    this.limiter.curve = curve;
    this.analyser = context.createAnalyser(); this.analyser.fftSize = 2048; this.peakSamples = new Float32Array(this.analyser.fftSize);
    this.masterGain.connect(this.compressor); this.compressor.connect(this.limiter); this.limiter.connect(this.analyser); this.analyser.connect(context.destination);
    this.buses = {};
    for (const name of ['player', 'ai', 'sfx', 'ambience', 'ui', 'music']) {
      const gain = context.createGain(); gain.gain.value = name === 'ai' ? 0.48 : name === 'ambience' ? 0.55 : 1;
      if (name === 'ui') gain.connect(this.masterGain);
      else gain.connect(this.pauseGain);
      this.buses[name] = gain;
    }
    this.pauseGain.connect(this.masterGain);
    const files = [];
    for (const car of ['gt', 'roadster']) RPM_BANDS.forEach(rpm => files.push([`${car}-${rpm}`, `${car}-rpm-${String(rpm).padStart(4, '0')}.wav`]));
    ALL_EFFECTS.forEach(id => files.push([id, `effect-${id}.wav`]));
    await Promise.all(files.map(async ([id, filename]) => {
      const response = await fetch(`./assets/audio/${filename}`);
      if (!response.ok) throw new Error(`Audio asset ${filename}: HTTP ${response.status}`);
      const buffer = await context.decodeAudioData(await response.arrayBuffer()); this.buffers.set(id, buffer);
    }));
    this.buildEngines(); this.buildEffects(); this.unlocked = true;
    if (context.state === 'suspended') await context.resume();
    return this.stats();
  }

  buildEngines() {
    if (!this.player || !this.vehicles.length) return;
    this.engines = this.vehicles.map((car, index) => {
      const type = index === 0 ? this.carType.toLowerCase() : (index % 2 ? 'roadster' : 'gt');
      const buffers = RPM_BANDS.map(rpm => this.buffers.get(`${type}-${rpm}`));
      let destination = this.buses.player;
      let panner = null;
      if (index > 0) {
        panner = this.context.createPanner(); panner.panningModel = 'HRTF'; panner.distanceModel = 'inverse';
        panner.refDistance = 7; panner.maxDistance = 220; panner.rolloffFactor = 1.25; panner.connect(this.buses.ai); destination = panner;
      }
      const voice = new EngineBandVoice({ context: this.context, destination, buffers, rpms: RPM_BANDS }); voice.start();
      return { car, voice, panner, type, active: index === 0 };
    });
  }

  rebuildEngines(carType) {
    for (const engine of this.engines) { engine.voice.stop(); engine.panner?.disconnect(); }
    this.engines = []; this.carType = carType; this.buildEngines();
  }

  buildEffects() {
    for (const id of EFFECT_IDS) {
      const source = this.context.createBufferSource(); source.buffer = this.buffers.get(id); source.loop = true;
      const gain = this.context.createGain(); gain.gain.value = 0; source.connect(gain);
      gain.connect(id === 'ocean' || id === 'bells' || id === 'forest' || id === 'night' ? this.buses.ambience : this.buses.sfx);
      source.start(this.context.currentTime); this.effectLoops.set(id, { source, gain });
    }
  }

  setLoop(id, value, smoothing = 0.08) {
    const loop = this.effectLoops.get(id); if (loop) param(loop.gain.gain, clamp(value, 0, 1), this.context.currentTime, smoothing);
  }

  update({ racing = this.racing, night = false } = {}) {
    if (!this.context || !this.player || !this.engines.length) return;
    this.racing = racing; const now = this.context.currentTime, player = this.player;
    const listener = this.context.listener;
    if (listener.positionX) {
      param(listener.positionX, player.position.x, now); param(listener.positionY, player.position.y + 1.2, now); param(listener.positionZ, player.position.z, now);
      param(listener.forwardX, Math.sin(player.yaw), now); param(listener.forwardY, 0, now); param(listener.forwardZ, Math.cos(player.yaw), now);
      param(listener.upX, 0, now); param(listener.upY, 1, now); param(listener.upZ, 0, now);
    }
    let activeAi = 0;
    this.engines.forEach((engine, index) => {
      const car = engine.car, distance = index ? car.position.distanceTo(player.position) : 0;
      engine.active = index === 0 || (distance < 170 && racing);
      if (index && engine.active) activeAi++;
      const doppler = index ? clamp(1 + (car.vLong - player.vLong) * 0.002, 0.96, 1.04) : 1;
      engine.voice.update({
        rpm: car.rpm * doppler, throttle: car.controls.throttle, speed: car.speedKmh,
        shifting: car.shiftCut > 0.08, volume: engine.active && racing ? (index ? 0.58 : 0.82) : 0,
      });
      if (engine.panner) {
        param(engine.panner.positionX, car.position.x, now); param(engine.panner.positionY, car.position.y + 0.7, now); param(engine.panner.positionZ, car.position.z, now);
      }
    });
    const speed = clamp(player.speedKmh / 220, 0, 1), active = racing && !this.paused ? 1 : 0;
    const slip = clamp((player.slip - 0.08) * 0.42, 0, 0.32) * speed * active;
    this.setLoop('tire', slip);
    this.setLoop('wind', speed * speed * 0.20 * active);
    for (const id of ['asphalt', 'gravel', 'sand', 'dirt']) this.setLoop(id, 0);
    const surfaceLoop = player.surface === 'curb' ? 'gravel' : player.surface;
    if (this.effectLoops.has(surfaceLoop)) this.setLoop(surfaceLoop, (0.025 + speed * 0.16) * active);
    const zone = player.nearest?.zone;
    this.setLoop('ocean', zone === 'Z1' ? 0.20 : 0);
    this.setLoop('bells', zone === 'Z3' ? 0.07 : 0, 0.4);
    this.setLoop('forest', zone === 'Z4' && !night ? 0.12 : 0, 0.4);
    this.setLoop('night', zone === 'Z4' && night ? 0.16 : 0, 0.4);
    if (player.boosting && !this.wasBoosting && racing) {
      this.playEffect('nitro', 0.42); this.events.push({ type: 'nitro', raceTime: player.raceTime, contextTime: now });
    }
    this.wasBoosting = player.boosting;
    if (player.gear !== this.lastGear) { this.events.push({ type: 'shift', from: this.lastGear, to: player.gear, raceTime: player.raceTime }); this.lastGear = player.gear; }
    this.impactCooldown = Math.max(0, this.impactCooldown - 1 / 60);
    if (player.collisionImpulse > 2 && this.impactCooldown <= 0 && racing) {
      this.playEffect('impact', clamp(player.collisionImpulse / 35, 0.08, 0.45));
      this.events.push({ type: 'impact', impulse: player.collisionImpulse, raceTime: player.raceTime }); this.impactCooldown = 0.3;
    }
    this.analyser.getFloatTimeDomainData(this.peakSamples);
    for (const sample of this.peakSamples) this.maxPeak = Math.max(this.maxPeak, Math.abs(sample));
    const voices = activeAi + (racing ? 1 : 0) + this.oneShots.size + [...this.effectLoops.values()].filter(loop => loop.gain.gain.value > 0.005).length;
    this.maxVoices = Math.max(this.maxVoices, voices); this.maxAiVoices = Math.max(this.maxAiVoices, activeAi);
  }

  playEffect(id, volume = 0.3, bus = 'sfx') {
    if (!this.context || !this.buffers.has(id)) return null;
    const source = this.context.createBufferSource(); source.buffer = this.buffers.get(id);
    const gain = this.context.createGain(); gain.gain.value = volume; source.connect(gain); gain.connect(this.buses[bus]);
    this.oneShots.add(source); source.onended = () => { this.oneShots.delete(source); source.disconnect(); gain.disconnect(); };
    source.start(this.context.currentTime); return source;
  }

  ui(kind = 'navigate') {
    if (!this.context) return;
    const oscillator = this.context.createOscillator(), gain = this.context.createGain(), now = this.context.currentTime;
    oscillator.type = 'sine'; oscillator.frequency.value = kind === 'confirm' ? 720 : kind === 'countdown' ? 440 : kind === 'finish' ? 880 : 540;
    gain.gain.setValueAtTime(0.06, now); gain.gain.exponentialRampToValueAtTime(0.0001, now + (kind === 'finish' ? 0.5 : 0.12));
    oscillator.connect(gain); gain.connect(this.buses.ui); oscillator.start(now); oscillator.stop(now + (kind === 'finish' ? 0.52 : 0.14));
  }

  setPaused(value) {
    this.paused = !!value;
    if (this.context) param(this.pauseGain.gain, this.paused ? 0.08 : 1, this.context.currentTime, 0.06);
  }
  setVolume(kind, value) {
    if (!(kind in this.volumes)) return;
    this.volumes[kind] = clamp(value, 0, 1);
    if (!this.context) return;
    if (kind === 'master') param(this.masterGain.gain, this.volumes.master, this.context.currentTime);
    if (kind === 'sfx') { param(this.buses.sfx.gain, this.volumes.sfx, this.context.currentTime); param(this.buses.player.gain, this.volumes.sfx, this.context.currentTime); param(this.buses.ai.gain, 0.48 * this.volumes.sfx, this.context.currentTime); }
    if (kind === 'music') param(this.buses.music.gain, this.volumes.music, this.context.currentTime);
  }
  reset() {
    for (const source of this.oneShots) { try { source.stop(); } catch {} }
    this.oneShots.clear(); this.wasBoosting = false; this.lastGear = 1; this.impactCooldown = 0; this.setPaused(false);
  }

  async startPcmCapture() {
    if (!this.context) throw new Error('Unlock audio before PCM capture');
    if (this.capture) throw new Error('PCM capture is already active');
    if (!this.workletLoaded) { await this.context.audioWorklet.addModule('./assets/audio/pcm-capture-worklet.js'); this.workletLoaded = true; }
    const node = new AudioWorkletNode(this.context, 'pcm-capture-processor', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
    const silent = this.context.createGain(); silent.gain.value = 0;
    this.limiter.connect(node); node.connect(silent); silent.connect(this.context.destination);
    const capture = this.capture = { node, silent, chunks: [], frames: 0, channels: 2, sampleRate: this.context.sampleRate };
    node.port.onmessage = event => { if (this.capture !== capture) return; capture.chunks.push(event.data); capture.frames += event.data.frames; };
  }

  stopPcmCapture() {
    if (!this.capture) return null;
    const capture = this.capture; this.capture = null;
    capture.node.port.onmessage = null; capture.node.disconnect(); capture.silent.disconnect();
    return { sampleRate: capture.sampleRate, channels: capture.channels, frames: capture.frames, chunks: capture.chunks };
  }

  stats() {
    return {
      unlocked: this.unlocked, contextState: this.context?.state || 'closed', decodedBuffers: this.buffers.size,
      playerBands: this.engines[0]?.voice.stats().bandCount || 0, engineSourceCount: this.engines.length * RPM_BANDS.length,
      activeAiVoices: this.engines.slice(1).filter(engine => engine.active).length, maxAiVoices: this.maxAiVoices,
      persistentLoopCount: this.engines.length * RPM_BANDS.length + this.effectLoops.size,
      activeOneShots: this.oneShots.size, maxVoices: this.maxVoices,
      masterPeak: this.maxPeak, masterPeakDbfs: this.maxPeak > 0 ? 20 * Math.log10(this.maxPeak) : -Infinity,
      limiterCeilingDbfs: -1, volumes: { ...this.volumes }, events: this.events.slice(),
    };
  }
}
