// The Web Audio graph and sample loading. Everything ends in one limiter and a
// hard ceiling, so the output cannot pass -1 dBFS whatever the game does:
//   player, ai, sfx, ambience -> game (muted while paused) -> master
//   ui, music -> master -> limiter -> trim -> ceiling -> speakers
const LEVELS = { player: 1.15, ai: 0.52, sfx: 0.85, ambience: 0.55, ui: 0.55, music: 0.55 };
const CEILING = 0.89;

function ceilingCurve(points = 4097) {
  const curve = new Float32Array(points), knee = 0.68, span = CEILING - knee;
  for (let i = 0; i < points; i++) {
    const x = (i / (points - 1)) * 2 - 1, a = Math.abs(x);
    curve[i] = a <= knee ? x : Math.sign(x) * (knee + span * Math.tanh((a - knee) / span));
  }
  return curve;
}

/** Fetches and decodes every sample in the manifest (no user gesture needed). */
export async function loadSamples(url = 'assets/audio/audio.json', progress = () => {}) {
  const manifest = await (await fetch(url)).json();
  const files = new Set();
  for (const engine of Object.values(manifest.engines)) for (const band of [...engine.on, ...engine.off]) files.add(band.file);
  for (const group of [manifest.loops, manifest.shots]) for (const entry of Object.values(group)) files.add(entry.file);
  for (const pop of manifest.pops) files.add(pop.file);
  const decoder = new OfflineAudioContext(1, 1, manifest.rate);
  const buffers = {};
  let done = 0;
  await Promise.all([...files].map(async (file) => {
    const response = await fetch(file);
    if (!response.ok) throw new Error(`missing sound ${file}`);
    buffers[file] = await decoder.decodeAudioData(await response.arrayBuffer());
    progress(++done / files.size);
  }));
  return { manifest, buffers };
}

/** A looping voice that starts once; only its level and pitch ever change. */
class Loop {
  constructor(mixer, source, gain) {
    this.mixer = mixer;
    this.source = source;
    this.gain = gain;
    this.level = 0;
    this.rate = 1;
  }

  set(level, rate = this.rate, tau = 0.06) {
    const t = this.mixer.ctx.currentTime;
    if (Math.abs(level - this.level) > 0.002 || (level === 0 && this.level !== 0)) {
      this.gain.gain.setTargetAtTime(level, t, tau);
      this.level = level;
    }
    if (Math.abs(rate - this.rate) > 0.0008) {
      this.source.playbackRate.setTargetAtTime(rate, t, tau);
      this.rate = rate;
    }
  }

  stop() {
    this.source.stop();
    this.source.disconnect();
    this.gain.disconnect();
    this.mixer.active.delete(this.source);
  }
}

export class Mixer {
  constructor(ctx, { manifest, buffers }) {
    this.ctx = ctx;
    this.manifest = manifest;
    this.buffers = buffers;
    this.active = new Set();
    this.peakVoices = 0;
    this.volumes = { master: 0.8, sfx: 0.9, music: 0.6 };

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.knee.value = 3;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.16;
    const trim = ctx.createGain(); // takes back the compressor's own make-up gain
    trim.gain.value = 0.8;
    const ceiling = ctx.createWaveShaper();
    ceiling.curve = ceilingCurve();

    this.master = ctx.createGain();
    this.master.connect(limiter).connect(trim).connect(ceiling).connect(ctx.destination);
    this.output = ceiling;
    this.game = ctx.createGain();
    this.game.connect(this.master);
    this.bus = {};
    for (const name of Object.keys(LEVELS)) {
      this.bus[name] = ctx.createGain();
      this.bus[name].connect(name === 'ui' || name === 'music' ? this.master : this.game);
    }
    this.setVolumes();
  }

  setVolumes(volumes = {}) {
    Object.assign(this.volumes, volumes);
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.volumes.master, t, 0.03);
    for (const [name, bus] of Object.entries(this.bus)) {
      bus.gain.setTargetAtTime(LEVELS[name] * (name === 'music' ? this.volumes.music : this.volumes.sfx), t, 0.03);
    }
  }

  setPaused(paused) {
    if (paused === this.paused) return;
    this.paused = paused;
    this.game.gain.setTargetAtTime(paused ? 0 : 1, this.ctx.currentTime, 0.03);
  }

  /** Buffer of a named loop or one-shot from the manifest. */
  sample(name) {
    return this.buffers[(this.manifest.loops[name] || this.manifest.shots[name]).file];
  }

  track(source) {
    this.active.add(source);
    this.peakVoices = Math.max(this.peakVoices, this.active.size);
    source.addEventListener('ended', () => this.active.delete(source));
  }

  loop(buffer, output) {
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    source.connect(gain).connect(output);
    source.start(0, Math.random() * buffer.duration); // random phase: equal cars never flange
    this.track(source);
    return new Loop(this, source, gain);
  }

  shot(buffer, output, { gain = 1, rate = 1, delay = 0 } = {}) {
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const volume = this.ctx.createGain();
    volume.gain.value = gain;
    source.connect(volume).connect(output);
    source.addEventListener('ended', () => volume.disconnect());
    source.start(this.ctx.currentTime + delay);
    this.track(source);
  }

  /** Records the post-limiter signal; stop() resolves to stereo PCM. */
  async record() {
    await this.ctx.audioWorklet.addModule(new URL('./capture-worklet.js', import.meta.url));
    const node = new AudioWorkletNode(this.ctx, 'capture', { outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit' });
    const sink = this.ctx.createGain();
    sink.gain.value = 0;
    this.output.connect(node).connect(sink).connect(this.ctx.destination);
    const left = [], right = [];
    let finish;
    const done = new Promise((resolve) => (finish = resolve));
    node.port.onmessage = ({ data }) => {
      if (data.done) return finish();
      left.push(data.left);
      right.push(data.right);
    };
    const join = (chunks) => {
      const out = new Float32Array(chunks.reduce((n, c) => n + c.length, 0));
      let at = 0;
      for (const c of chunks) { out.set(c, at); at += c.length; }
      return out;
    };
    return {
      stop: async () => {
        node.port.postMessage('stop');
        await done;
        this.output.disconnect(node);
        node.disconnect();
        sink.disconnect();
        return { rate: this.ctx.sampleRate, left: join(left), right: join(right) };
      }
    };
  }

  /** Live MediaStream of the output, for video capture with sound. */
  stream() {
    if (!this.streamNode) {
      this.streamNode = this.ctx.createMediaStreamDestination();
      this.output.connect(this.streamNode);
    }
    return this.streamNode.stream;
  }
}

/** 16-bit stereo WAV of a recording, with its true sample peak. */
export function encodeWav({ left, right, rate }) {
  const n = left.length, buffer = new ArrayBuffer(44 + n * 4), view = new DataView(buffer);
  const text = (at, s) => { for (let i = 0; i < s.length; i++) view.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); view.setUint32(4, 36 + n * 4, true); text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 2, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 4, true); view.setUint16(32, 4, true); view.setUint16(34, 16, true);
  text(36, 'data'); view.setUint32(40, n * 4, true);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
    view.setInt16(44 + i * 4, Math.round(Math.max(-1, Math.min(1, left[i])) * 32767), true);
    view.setInt16(46 + i * 4, Math.round(Math.max(-1, Math.min(1, right[i])) * 32767), true);
  }
  return { blob: new Blob([buffer], { type: 'audio/wav' }), peakDb: 20 * Math.log10(peak + 1e-12), seconds: n / rate };
}
