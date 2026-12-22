// Look-ahead brick-wall limiter (last stage of the master bus) and a tap that hands out the finished PCM for verification recordings.
class Limiter extends AudioWorkletProcessor {
  constructor(o) {
    super(); const p = o.processorOptions || {}; this.ceil = p.ceiling || 0.841; this.N = Math.max(16, Math.round(sampleRate * (p.lookahead || 0.004))); this.rel = 1 - Math.exp(-1 / (sampleRate * (p.release || 0.14)));
    this.L = new Float32Array(this.N); this.R = new Float32Array(this.N); this.w = 0; this.dq = new Float64Array(this.N * 2 + 4); this.di = new Float64Array(this.N * 2 + 4); this.head = 0; this.tail = 0; this.n = 0; this.box = new Float32Array(this.N).fill(1); this.sum = this.N; this.bi = 0; this.g = 1; this.peakIn = 0; this.peakOut = 0; this.minG = 1; this.t = 0; this.bad = 0; // samples that were not finite and have been dropped
  }
  process(inputs, outputs) {
    const I = inputs[0], O = outputs[0], n = O[0].length, l = I[0], r = I[1] || I[0], N = this.N, M = this.dq.length; if (!l) { for (const c of O) c.fill(0); }
    for (let i = 0; i < n; i++) {
      let a = l ? l[i] : 0, b = r ? r[i] : 0; if (!(Math.abs(a) < 256)) { a = 0; this.bad++; } if (!(Math.abs(b) < 256)) { b = 0; this.bad++; } const pk = Math.max(Math.abs(a), Math.abs(b)), need = pk > this.ceil ? this.ceil / pk : 1; if (pk > this.peakIn) this.peakIn = pk;
      // sliding minimum of the needed gain over the look-ahead window
      while (this.tail !== this.head && this.dq[(this.tail + M - 1) % M] >= need) this.tail = (this.tail + M - 1) % M; this.dq[this.tail] = need; this.di[this.tail] = this.n; this.tail = (this.tail + 1) % M; while (this.di[this.head] <= this.n - N) this.head = (this.head + 1) % M; const m = this.dq[this.head];
      this.g = m < this.g ? m : this.g + (m - this.g) * this.rel; this.sum += this.g - this.box[this.bi]; this.box[this.bi] = this.g; this.bi = (this.bi + 1) % N; const k = Math.min(1, this.sum / N);
      const x = this.L[this.w] * k, y = this.R[this.w] * k; this.L[this.w] = a; this.R[this.w] = b; this.w = (this.w + 1) % N; O[0][i] = x; if (O[1]) O[1][i] = y; const q = Math.max(Math.abs(x), Math.abs(y)); if (q > this.peakOut) this.peakOut = q; if (k < this.minG) this.minG = k; this.n++;
    }
    this.sum = 0; for (let i = 0; i < N; i++) this.sum += this.box[i]; if ((this.t += n) > sampleRate / 4) { this.t = 0; this.port.postMessage({ in: this.peakIn, out: this.peakOut, gain: this.minG, bad: this.bad }); this.peakIn *= 0.5; this.minG = 1; } return true;
  }
}
class Tap extends AudioWorkletProcessor {
  constructor() { super(); this.on = false; this.S = 8192; this.b = new Float32Array(this.S * 2); this.k = 0; this.port.onmessage = e => { if (e.data === 'start') { this.on = true; this.k = 0; this.port.postMessage({ start: currentTime }); } else { this.on = false; this.flush(); this.port.postMessage({ stop: currentTime }); } }; }
  flush() { if (this.k) { const o = this.b.slice(0, this.k * 2); this.port.postMessage({ pcm: o }, [o.buffer]); this.k = 0; } }
  process(inputs) { const I = inputs[0]; if (this.on) { const l = I[0], r = I[1] || I[0], n = l ? l.length : 128; for (let i = 0; i < n; i++) { this.b[this.k * 2] = l ? l[i] : 0; this.b[this.k * 2 + 1] = r ? r[i] : 0; if (++this.k === this.S) this.flush(); } } return true; }
}
registerProcessor('limiter', Limiter); registerProcessor('tap', Tap);
