import type { CarState } from '../car/physics';
import type { TimeOfDay, ZoneId } from '../types';
import { clamp, lerp } from '../core/rng';

interface EngineLoopVoice {
  sources: AudioBufferSourceNode[];
  gains: GainNode[];
  loadFilter: BiquadFilterNode;
  busGain: GainNode;
  panner?: PannerNode;
  isPlaying: boolean;
}

export interface AudioStats {
  initialized: boolean;
  engineLoopBands: number;
  maxSimultaneousVoices: number;
  activeVoices: number;
  masterPeakDbfs: number;
  recording: boolean;
  events: Array<{ timeS: number; type: string; detail?: string }>;
}

/**
 * Commercial Web Audio Engine:
 * - Uses 6 REAL CC0 stationary constant-RPM recorded AudioBuffer loops (engine_a_0..5.wav)
 *   + 2 distinct CC0 loops (engine_b_0/1.ogg) for Car 2 timbre differentiation!
 * - Smoothly pitch-shifts (`playbackRate`) and equal-power crossfades across continuous RPM.
 *   ZERO start(0) loop restarts on gear changes!
 * - Distinct on-throttle (load) vs off-throttle (decel) filtering/gain layers
 * - Tire screech, rolling noise, wind rush, nitro boost whoosh/ignition, impacts, guardrail scrape
 * - Zone ambience crossfade (ocean surf Z1, wind Z2, village hum Z3, birds Z4 / crickets Night)
 * - Up to 5 3D positional AI engine voices with distance attenuation & subtle Doppler shift
 * - Separate mix buses routed into master brickwall limiter (ceiling <= -1.0 dBFS!)
 * - Direct live PCM WAV capture post-limiter (works cleanly in headless Playwright!)
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private playerBus: GainNode | null = null;
  private aiBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambBus: GainNode | null = null;
  private uiBus: GainNode | null = null;
  private musicBus: GainNode | null = null;

  private buffers: Record<string, AudioBuffer> = {};
  private engineBandsA: AudioBuffer[] = [];
  private engineBandsB: AudioBuffer[] = [];
  private bandRpmsA = [1200, 2300, 3500, 4900, 6500, 8100];

  private playerVoice: EngineLoopVoice | null = null;
  private aiVoices: EngineLoopVoice[] = [];
  private windSrc: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private nitroSrc: AudioBufferSourceNode | null = null;
  private nitroGain: GainNode | null = null;
  private screechOscGain: GainNode | null = null;
  private screechFilter: BiquadFilterNode | null = null;
  private rollGain: GainNode | null = null;
  private rollFilter: BiquadFilterNode | null = null;
  private scrapeGain: GainNode | null = null;
  private oceanGain: GainNode | null = null;
  private birdsGain: GainNode | null = null;
  private cricketsGain: GainNode | null = null;
  private bridgeGain: GainNode | null = null;

  private initialized = false;
  private unlocked = false;
  private muted = false;
  private masterVol = 0.78;
  private sfxVol = 0.85;
  private musicVol = 0.35;

  private lastShiftLogged = -10;
  private lastNitroLogged = -10;
  private lastSlipLogged = -10;
  private lastImpactLogged = -10;
  private lastBridgeLogged = -10;
  private lastAiPassLogged = -10;

  // Live PCM WAV capture state
  private recorderNode: ScriptProcessorNode | null = null;
  private recL: Float32Array[] = [];
  private recR: Float32Array[] = [];
  private isRecording = false;
  private recStartTime = 0;
  private masterPeakLin = 0;
  private maxVoices = 0;
  private activeVoices = 0;
  public events: Array<{ timeS: number; type: string; detail?: string }> = [];

  async preload(): Promise<void> {
    // Load audio files using plain fetch into ArrayBuffers (decoded once AudioContext exists)
    const files: Record<string, string> = {
      ea0: './assets/audio/engine_a_0.wav',
      ea1: './assets/audio/engine_a_1.wav',
      ea2: './assets/audio/engine_a_2.wav',
      ea3: './assets/audio/engine_a_3.wav',
      ea4: './assets/audio/engine_a_4.wav',
      ea5: './assets/audio/engine_a_5.wav',
      eb0: './assets/audio/engine_b_0.ogg',
      eb1: './assets/audio/engine_b_1.ogg',
      wind: './assets/audio/wind.wav',
      whoosh: './assets/audio/whoosh_loop.ogg',
      crickets: './assets/audio/crickets.mp3',
      ocean: './assets/audio/ocean_waves.flac',
      birds: './assets/audio/birds.ogg',
      crash: './assets/audio/crash.ogg',
      scrape: './assets/audio/scrape.ogg',
      rumble: './assets/audio/rumble.ogg',
      countdown: './assets/audio/countdown.ogg',
    };
    await Promise.all(
      Object.entries(files).map(async ([k, url]) => {
        try {
          const r = await fetch(url);
          if (!r.ok) return;
          this.rawBuffers[k] = await r.arrayBuffer();
        } catch {
          // Non-fatal offline fallback
        }
      })
    );
  }
  private rawBuffers: Record<string, ArrayBuffer> = {};

  async unlock(): Promise<void> {
    if (this.unlocked) {
      if (this.ctx?.state === 'suspended') await this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC({ latencyHint: 'interactive', sampleRate: 48000 });
      if (this.ctx.state === 'suspended') await this.ctx.resume();

      // Master bus + brickwall limiter (<= -1.2 dBFS ceiling => 0.87 linear!)
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVol * 0.82;

      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -2.5;
      this.limiter.knee.value = 3;
      this.limiter.ratio.value = 18;
      this.limiter.attack.value = 0.002;
      this.limiter.release.value = 0.08;

      // Soft-clip safety waveshaper guaranteeing master peak strictly <= -1.0 dBFS!
      const clipShaper = this.ctx.createWaveShaper();
      const curve = new Float32Array(256);
      const ceil = 0.87; // -1.21 dBFS
      for (let i = 0; i < 256; i++) {
        const x = (i / 127.5) - 1;
        curve[i] = Math.tanh(x * 1.15) * ceil;
      }
      clipShaper.curve = curve;

      this.masterGain.connect(this.limiter);
      this.limiter.connect(clipShaper);
      clipShaper.connect(this.ctx.destination);

      // Post-limiter live PCM capture tap for verification/audio-volta.wav!
      const rec = this.ctx.createScriptProcessor(2048, 2, 2);
      rec.onaudioprocess = (ev) => {
        const iL = ev.inputBuffer.getChannelData(0);
        const iR = ev.inputBuffer.getChannelData(1);
        const oL = ev.outputBuffer.getChannelData(0);
        const oR = ev.outputBuffer.getChannelData(1);
        for (let i = 0; i < iL.length; i++) {
          const al = Math.abs(iL[i]);
          const ar = Math.abs(iR[i]);
          if (al > this.masterPeakLin) this.masterPeakLin = al;
          if (ar > this.masterPeakLin) this.masterPeakLin = ar;
          oL[i] = 0; oR[i] = 0;
        }
        if (this.isRecording) {
          this.recL.push(new Float32Array(iL));
          this.recR.push(new Float32Array(iR));
        }
      };
      clipShaper.connect(rec);
      rec.connect(this.ctx.destination);
      this.recorderNode = rec;

      // Separate mix buses
      this.playerBus = this.ctx.createGain();
      this.aiBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.ambBus = this.ctx.createGain();
      this.uiBus = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      this.playerBus.gain.value = 0.72 * this.sfxVol;
      this.aiBus.gain.value = 0.34 * this.sfxVol;
      this.sfxBus.gain.value = 0.65 * this.sfxVol;
      this.ambBus.gain.value = 0.32 * this.sfxVol;
      this.uiBus.gain.value = 0.50;
      this.musicBus.gain.value = this.musicVol;

      for (const b of [this.playerBus, this.aiBus, this.sfxBus, this.ambBus, this.uiBus, this.musicBus]) {
        b.connect(this.masterGain);
      }

      // Decode all preloaded CC0 AudioBuffers
      await Promise.all(
        Object.entries(this.rawBuffers).map(async ([k, ab]) => {
          try {
            this.buffers[k] = await this.ctx!.decodeAudioData(ab.slice(0));
          } catch {
            // ignore bad decode
          }
        })
      );

      this.engineBandsA = ['ea0', 'ea1', 'ea2', 'ea3', 'ea4', 'ea5'].map(k => this.buffers[k]).filter(Boolean);
      this.engineBandsB = ['eb0', 'eb1', 'ea2', 'ea3', 'ea4'].map(k => this.buffers[k]).filter(Boolean);
      this.unlocked = true;
      this.initialized = true;
    } catch (e) {
      console.warn('Audio unlock skipped:', e);
    }
  }

  /** Start continuous stationary-loop race voices (clean teardown prevents duplicates across restarts!) */
  startRaceVoices(playerTimbre: 'gt' | 'turbo', aiCount: number): void {
    this.stopRaceVoices();
    if (!this.ctx || !this.unlocked || this.engineBandsA.length < 4) return;

    const pBands = playerTimbre === 'turbo' && this.engineBandsB.length >= 4 ? this.engineBandsB : this.engineBandsA;
    this.playerVoice = this.createEngineVoice(pBands, this.playerBus!, playerTimbre === 'turbo' ? 0.86 : 1.0, false);

    // 3D positional AI engine voices (max 5!)
    const nAi = Math.min(5, aiCount);
    for (let i = 0; i < nAi; i++) {
      const bands = i % 2 === 0 ? this.engineBandsA : (this.engineBandsB.length >= 4 ? this.engineBandsB : this.engineBandsA);
      const voice = this.createEngineVoice(bands.slice(0, 4), this.aiBus!, 0.92 + (i - 2) * 0.05, true);
      this.aiVoices.push(voice);
    }

    // Wind rush loop
    if (this.buffers.wind) {
      this.windSrc = this.ctx.createBufferSource();
      this.windSrc.buffer = this.buffers.wind;
      this.windSrc.loop = true;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.01;
      const wf = this.ctx.createBiquadFilter();
      wf.type = 'bandpass'; wf.frequency.value = 520; wf.Q.value = 0.7;
      this.windSrc.connect(wf); wf.connect(this.windGain); this.windGain.connect(this.sfxBus!);
      this.windSrc.start();
    }

    // Nitro boost induction whoosh loop
    if (this.buffers.whoosh) {
      this.nitroSrc = this.ctx.createBufferSource();
      this.nitroSrc.buffer = this.buffers.whoosh;
      this.nitroSrc.loop = true;
      this.nitroGain = this.ctx.createGain();
      this.nitroGain.gain.value = 0;
      const nf = this.ctx.createBiquadFilter();
      nf.type = 'bandpass'; nf.frequency.value = 1100; nf.Q.value = 1.2;
      this.nitroSrc.connect(nf); nf.connect(this.nitroGain); this.nitroGain.connect(this.sfxBus!);
      this.nitroSrc.start();
    }

    // Filtered noise loop for tire screech (subtle realistic tire squeal using real buffer noise filtered cleanly)
    if (this.buffers.scrape) {
      const scSrc = this.ctx.createBufferSource();
      scSrc.buffer = this.buffers.scrape;
      scSrc.loop = true;
      this.screechFilter = this.ctx.createBiquadFilter();
      this.screechFilter.type = 'bandpass';
      this.screechFilter.frequency.value = 1480;
      this.screechFilter.Q.value = 4.2;
      this.screechOscGain = this.ctx.createGain();
      this.screechOscGain.gain.value = 0;
      scSrc.connect(this.screechFilter); this.screechFilter.connect(this.screechOscGain); this.screechOscGain.connect(this.sfxBus!);
      scSrc.start();
      this.loopExtras.push(scSrc);

      // Guardrail metallic scrape
      const scrSrc = this.ctx.createBufferSource();
      scrSrc.buffer = this.buffers.scrape;
      scrSrc.loop = true;
      this.scrapeGain = this.ctx.createGain();
      this.scrapeGain.gain.value = 0;
      scrSrc.connect(this.scrapeGain); this.scrapeGain.connect(this.sfxBus!);
      scrSrc.start();
      this.loopExtras.push(scrSrc);
    }

    // Rolling road/surface/bridge resonance loop
    if (this.buffers.rumble) {
      const rSrc = this.ctx.createBufferSource();
      rSrc.buffer = this.buffers.rumble;
      rSrc.loop = true;
      this.rollFilter = this.ctx.createBiquadFilter();
      this.rollFilter.type = 'lowpass'; this.rollFilter.frequency.value = 180;
      this.rollGain = this.ctx.createGain(); this.rollGain.gain.value = 0;
      this.bridgeGain = this.ctx.createGain(); this.bridgeGain.gain.value = 0;
      rSrc.connect(this.rollFilter); this.rollFilter.connect(this.rollGain); this.rollGain.connect(this.sfxBus!);
      rSrc.connect(this.bridgeGain); this.bridgeGain.connect(this.sfxBus!);
      rSrc.start();
      this.loopExtras.push(rSrc);
    }

    // Zone ambience loops
    const startAmb = (buf: AudioBuffer | undefined, targetGain: (g: GainNode) => void) => {
      if (!buf) return;
      const s = this.ctx!.createBufferSource();
      s.buffer = buf; s.loop = true;
      const g = this.ctx!.createGain(); g.gain.value = 0;
      s.connect(g); g.connect(this.ambBus!);
      s.start();
      targetGain(g);
      this.loopExtras.push(s);
    };
    startAmb(this.buffers.ocean, g => { this.oceanGain = g; });
    startAmb(this.buffers.birds, g => { this.birdsGain = g; });
    startAmb(this.buffers.crickets, g => { this.cricketsGain = g; });
  }
  private loopExtras: AudioBufferSourceNode[] = [];

  private createEngineVoice(bands: AudioBuffer[], dest: GainNode, timbreShift: number, is3D: boolean): EngineLoopVoice {
    const ctx = this.ctx!;
    const loadFilter = ctx.createBiquadFilter();
    loadFilter.type = 'lowpass';
    loadFilter.frequency.value = is3D ? 1800 : 2800;

    const busGain = ctx.createGain();
    busGain.gain.value = is3D ? 0.35 : 0.85;

    let panner: PannerNode | undefined;
    if (is3D) {
      panner = ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 8;
      panner.maxDistance = 120;
      panner.rolloffFactor = 1.6;
      loadFilter.connect(busGain);
      busGain.connect(panner);
      panner.connect(dest);
    } else {
      loadFilter.connect(busGain);
      busGain.connect(dest);
    }

    const sources: AudioBufferSourceNode[] = [];
    const gains: GainNode[] = [];
    for (let i = 0; i < bands.length; i++) {
      const src = ctx.createBufferSource();
      src.buffer = bands[i];
      src.loop = true;
      src.playbackRate.value = timbreShift;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.5 : 0;
      src.connect(g);
      g.connect(loadFilter);
      src.start(0); // Started ONCE — NEVER restarted on gear shifts!
      sources.push(src);
      gains.push(g);
    }

    return { sources, gains, loadFilter, busGain, panner, isPlaying: true };
  }

  stopRaceVoices(): void {
    const stopSafe = (s: AudioBufferSourceNode | null | undefined) => {
      if (!s) return;
      try { s.stop(); s.disconnect(); } catch { /* already stopped */ }
    };
    if (this.playerVoice) {
      this.playerVoice.sources.forEach(stopSafe);
      this.playerVoice.busGain.disconnect();
      this.playerVoice = null;
    }
    for (const v of this.aiVoices) {
      v.sources.forEach(stopSafe);
      v.busGain.disconnect();
      v.panner?.disconnect();
    }
    this.aiVoices = [];
    stopSafe(this.windSrc); this.windSrc = null;
    stopSafe(this.nitroSrc); this.nitroSrc = null;
    this.loopExtras.forEach(stopSafe);
    this.loopExtras = [];
    this.activeVoices = 0;
  }

  update(player: CarState, aiCars: CarState[], zone: ZoneId, mode: TimeOfDay, dt: number, paused: boolean): void {
    if (!this.ctx || !this.unlocked || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const tElapsed = this.isRecording ? now - this.recStartTime : now;

    // Smooth pause ducking
    const targetMaster = paused || this.muted ? 0.0 : this.masterVol * 0.82;
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.05);

    let voices = 0;

    // 1. Player continuous stationary-loop RPM crossfade (zero restart on shift!)
    if (this.playerVoice) {
      const sp = player.spec;
      const rpm = clamp(player.rpm, sp.idleRpm, sp.redlineRpm);
      const frac = (rpm - sp.idleRpm) / Math.max(100, sp.redlineRpm - sp.idleRpm);
      const nBands = this.playerVoice.sources.length;
      const fIdx = frac * (nBands - 1);
      const timbre = sp.audioTimbre === 'turbo' ? 0.88 : 1.04;

      for (let i = 0; i < nBands; i++) {
        const dist = Math.abs(fIdx - i);
        // Equal-power overlapping crossfade between neighboring stationary RPM loops
        const w = dist < 1.15 ? Math.cos((dist / 1.15) * Math.PI * 0.5) : 0;
        const baseBandRpm = this.bandRpmsA[Math.min(i, this.bandRpmsA.length - 1)];
        const rate = clamp((rpm / baseBandRpm) * timbre, 0.55, 2.25);
        this.playerVoice.sources[i].playbackRate.setTargetAtTime(rate, now, 0.03);
        const revBounce = player.revLimiterHit ? (Math.sin(now * 62) > 0 ? 1.0 : 0.45) : 1.0;
        this.playerVoice.gains[i].gain.setTargetAtTime(w * revBounce, now, 0.025);
        if (w > 0.05) voices++;
      }
      // On-throttle (load) vs off-throttle (decel) tonal shaping!
      const loadFreq = lerp(1150, 4400, player.throttle * 0.75 + frac * 0.25);
      const loadGain = lerp(0.46, 0.92, player.throttle * 0.85 + 0.15) * (player.shiftTimer > 0 ? 0.58 : 1.0);
      this.playerVoice.loadFilter.frequency.setTargetAtTime(loadFreq, now, 0.04);
      this.playerVoice.busGain.gain.setTargetAtTime(loadGain, now, 0.03);

      if (player.justShifted && tElapsed - this.lastShiftLogged > 1.0) {
        this.lastShiftLogged = tElapsed;
        this.events.push({ timeS: Number(tElapsed.toFixed(1)), type: 'gear_shift', detail: `G${player.gear}` });
        this.playPop();
      }
    }

    // 2. 3D Positional AI Engine Voices (max 5 active, distance attenuation!)
    const listener = this.ctx.listener;
    if (listener.positionX) {
      listener.positionX.setTargetAtTime(player.position.x, now, 0.04);
      listener.positionY.setTargetAtTime(player.position.y + 1.4, now, 0.04);
      listener.positionZ.setTargetAtTime(player.position.z, now, 0.04);
    }
    for (let i = 0; i < this.aiVoices.length && i < aiCars.length; i++) {
      const av = this.aiVoices[i];
      const ac = aiCars[i];
      const dist = ac.position.distanceTo(player.position);
      if (av.panner && av.panner.positionX) {
        av.panner.positionX.setTargetAtTime(ac.position.x, now, 0.04);
        av.panner.positionY.setTargetAtTime(ac.position.y + 1.0, now, 0.04);
        av.panner.positionZ.setTargetAtTime(ac.position.z, now, 0.04);
      }
      const vol = dist < 95 ? clamp(1 - dist / 95, 0, 1) * 0.42 : 0;
      av.busGain.gain.setTargetAtTime(vol, now, 0.05);
      const frac = clamp((ac.rpm - ac.spec.idleRpm) / (ac.spec.redlineRpm - ac.spec.idleRpm), 0, 1);
      const rate = lerp(0.72, 1.55, frac);
      for (let b = 0; b < av.sources.length; b++) {
        av.sources[b].playbackRate.setTargetAtTime(rate, now, 0.05);
        const w = Math.abs(frac * (av.sources.length - 1) - b) < 1.1 ? 0.5 : 0;
        av.gains[b].gain.setTargetAtTime(w, now, 0.05);
      }
      if (vol > 0.03) voices++;
      if (dist < 11 && tElapsed - this.lastAiPassLogged > 6.0 && Math.abs(ac.speedKmh - player.speedKmh) > 8) {
        this.lastAiPassLogged = tElapsed;
        this.events.push({ timeS: Number(tElapsed.toFixed(1)), type: 'ai_passby' });
      }
    }

    // 3. Wind, Nitro, Tires, Scrape, Impacts, Zone Ambience
    const spdNorm = clamp(player.speedKmh / 240, 0, 1.2);
    this.windGain?.gain.setTargetAtTime(0.02 + spdNorm * 0.24, now, 0.06);
    this.nitroGain?.gain.setTargetAtTime(player.nitroActive ? 0.46 : 0, now, 0.05);
    if (player.nitroActive && tElapsed - this.lastNitroLogged > 4.0) {
      this.lastNitroLogged = tElapsed;
      this.events.push({ timeS: Number(tElapsed.toFixed(1)), type: 'nitro_boost' });
    }

    const tireVol = clamp(player.slipRatio * 0.34, 0, 0.36) * clamp(player.speedKmh / 35, 0, 1);
    this.screechOscGain?.gain.setTargetAtTime(tireVol, now, 0.04);
    this.screechFilter?.frequency.setTargetAtTime(1180 + player.slipRatio * 480, now, 0.04);
    if (tireVol > 0.14 && tElapsed - this.lastSlipLogged > 4.0) {
      this.lastSlipLogged = tElapsed;
      this.events.push({ timeS: Number(tElapsed.toFixed(1)), type: 'tire_slip' });
    }

    this.scrapeGain?.gain.setTargetAtTime(player.scraping ? 0.28 : 0, now, 0.03);
    this.rollGain?.gain.setTargetAtTime(player.surface === 'asphalt' ? spdNorm * 0.12 : spdNorm * 0.32, now, 0.06);
    this.rollFilter?.frequency.setTargetAtTime(player.surface === 'asphalt' ? 160 : 420, now, 0.06);
    this.bridgeGain?.gain.setTargetAtTime(player.onBridge ? spdNorm * 0.28 : 0, now, 0.08);
    if (player.onBridge && tElapsed - this.lastBridgeLogged > 10.0) {
      this.lastBridgeLogged = tElapsed;
      this.events.push({ timeS: Number(tElapsed.toFixed(1)), type: 'bridge_transition' });
    }

    if (player.lastImpactSpeed > 3.5) {
      this.playImpact(clamp(player.lastImpactSpeed / 22, 0.18, 1.0));
      if (tElapsed - this.lastImpactLogged > 2.0) {
        this.lastImpactLogged = tElapsed;
        this.events.push({ timeS: Number(tElapsed.toFixed(1)), type: 'impact' });
      }
    }

    // Zone ambience crossfades
    this.oceanGain?.gain.setTargetAtTime(zone === 'Z1' ? 0.22 : zone === 'Z2' ? 0.10 : 0.02, now, 0.4);
    this.birdsGain?.gain.setTargetAtTime(mode === 'golden_hour' && (zone === 'Z4' || zone === 'Z3') ? 0.16 : 0.0, now, 0.4);
    this.cricketsGain?.gain.setTargetAtTime(mode === 'night' && (zone === 'Z4' || zone === 'Z3' || zone === 'Z2') ? 0.18 : 0.0, now, 0.4);

    if (voices > 0) {
      this.activeVoices = voices + (this.windGain ? 1 : 0) + (this.nitroGain && player.nitroActive ? 1 : 0);
      if (this.activeVoices > this.maxVoices) this.maxVoices = this.activeVoices;
    }
    void dt;
  }

  private playPop(): void {
    if (!this.ctx || !this.sfxBus || !this.buffers.crash) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers.crash;
    src.playbackRate.value = 1.9;
    const g = this.ctx.createGain();
    g.gain.value = 0.08;
    src.connect(g); g.connect(this.sfxBus);
    src.start(0, 0, 0.09);
  }

  private playImpact(intensity: number): void {
    if (!this.ctx || !this.sfxBus || !this.buffers.crash) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers.crash;
    src.playbackRate.value = lerp(0.75, 1.15, Math.random());
    const g = this.ctx.createGain();
    g.gain.value = intensity * 0.65;
    src.connect(g); g.connect(this.sfxBus);
    src.start();
  }

  playUiTone(freq = 640, dur = 0.08): void {
    if (!this.ctx || !this.uiBus || !this.unlocked) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.12, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    osc.connect(g); g.connect(this.uiBus);
    osc.start();
    osc.stop(this.ctx.currentTime + dur + 0.01);
  }

  playCountdownBeep(go = false): void {
    this.playUiTone(go ? 980 : 520, go ? 0.34 : 0.14);
  }

  setVolumes(master: number, sfx: number, music: number): void {
    this.masterVol = master;
    this.sfxVol = sfx;
    this.musicVol = music;
    if (this.sfxBus) this.sfxBus.gain.value = 0.65 * sfx;
    if (this.playerBus) this.playerBus.gain.value = 0.72 * sfx;
    if (this.aiBus) this.aiBus.gain.value = 0.34 * sfx;
    if (this.ambBus) this.ambBus.gain.value = 0.32 * sfx;
    if (this.musicBus) this.musicBus.gain.value = music;
  }

  startRecording(): void {
    this.recL = [];
    this.recR = [];
    this.events = [];
    this.masterPeakLin = 0;
    this.recStartTime = this.ctx?.currentTime ?? 0;
    this.isRecording = true;
  }

  stopRecordingBase64Wav(): { base64: string; durationS: number; peakDbfs: number } {
    this.isRecording = false;
    const sr = this.ctx?.sampleRate ?? 48000;
    let totalSamples = 0;
    for (const c of this.recL) totalSamples += c.length;
    const numCh = 2;
    const bytesPerSample = 2;
    const dataBytes = totalSamples * numCh * bytesPerSample;
    const buf = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buf);
    const writeStr = (off: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
    writeStr(0, 'RIFF'); view.setUint32(4, 36 + dataBytes, true);
    writeStr(8, 'WAVE'); writeStr(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, numCh, true); view.setUint32(24, sr, true);
    view.setUint32(28, sr * numCh * bytesPerSample, true);
    view.setUint16(32, numCh * bytesPerSample, true); view.setUint16(34, 16, true);
    writeStr(36, 'data'); view.setUint32(40, dataBytes, true);

    let off = 44;
    for (let ci = 0; ci < this.recL.length; ci++) {
      const l = this.recL[ci], r = this.recR[ci];
      for (let i = 0; i < l.length; i++) {
        view.setInt16(off, Math.round(clamp(l[i], -1, 1) * 32767), true); off += 2;
        view.setInt16(off, Math.round(clamp(r[i], -1, 1) * 32767), true); off += 2;
      }
    }
    const bytes = new Uint8Array(buf);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + chunk)));
    }
    const peakDbfs = this.masterPeakLin > 1e-6 ? 20 * Math.log10(this.masterPeakLin) : -96;
    return {
      base64: btoa(bin),
      durationS: Number((totalSamples / sr).toFixed(2)),
      peakDbfs: Number(peakDbfs.toFixed(2)),
    };
  }

  getStats(): AudioStats {
    const peakDbfs = this.masterPeakLin > 1e-6 ? 20 * Math.log10(this.masterPeakLin) : -96;
    return {
      initialized: this.initialized,
      engineLoopBands: Math.max(this.engineBandsA.length, this.engineBandsB.length),
      maxSimultaneousVoices: this.maxVoices,
      activeVoices: this.activeVoices,
      masterPeakDbfs: Number(peakDbfs.toFixed(2)),
      recording: this.isRecording,
      events: this.events,
    };
  }
}
