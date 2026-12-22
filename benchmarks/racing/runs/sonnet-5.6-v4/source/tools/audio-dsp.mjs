// Small DSP kit for the audio build: pitch tracking by harmonic summation,
// pitch flattening (turns a rev sweep into a constant-RPM tone), seamless
// looping and WAV output. All signals are mono Float32 at RATE.
import fs from 'node:fs';
import { RATE } from './audio-decode.mjs';

export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i]; re[i] = re[j]; re[j] = t;
      t = im[i]; im[i] = im[j]; im[j] = t;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const u = i + k, v = u + len / 2;
        const tr = re[v] * cr - im[v] * ci, ti = re[v] * ci + im[v] * cr;
        re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti;
        const next = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = next;
      }
    }
  }
}

/** Piecewise-linear [[seconds, hz], ...] evaluated at t. */
function curve(points, t) {
  if (t <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [t1, f1] = points[i], [t0, f0] = points[i - 1];
    if (t <= t1) return f0 + ((f1 - f0) * (t - t0)) / (t1 - t0);
  }
  return points[points.length - 1][1];
}

/** Fundamental per hop between `from` and `to` seconds, searched near `guess`. */
export function trackPitch(pcm, from, to, guess, { size = 8192, hop = 512, spread = 0.09 } = {}) {
  const frames = [];
  const window = Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
  const re = new Float64Array(size), im = new Float64Array(size), mag = new Float64Array(size / 2);
  for (let centre = Math.round(from * RATE); centre <= Math.round(to * RATE); centre += hop) {
    for (let i = 0; i < size; i++) { re[i] = (pcm[centre - size / 2 + i] || 0) * window[i]; im[i] = 0; }
    fft(re, im);
    for (let k = 0; k < size / 2; k++) mag[k] = Math.hypot(re[k], im[k]);
    const at = (hz) => {
      const b = (hz * size) / RATE, i = Math.floor(b);
      return mag[i] + (mag[i + 1] - mag[i]) * (b - i);
    };
    const near = curve(guess, centre / RATE);
    let best = near, score = -1;
    for (let f = near * (1 - spread); f <= near * (1 + spread); f += near * 0.0025) {
      let s = 0;
      for (let h = 1; h <= 6; h++) s += at(f * h) / Math.sqrt(h);
      if (s > score) { score = s; best = f; }
    }
    frames.push({ t: centre / RATE, f: best });
  }
  // median of five removes octave slips and single-frame noise
  return frames.map((frame, i) => {
    const near = frames.slice(Math.max(0, i - 2), i + 3).map((x) => x.f).sort((a, b) => a - b);
    return { t: frame.t, f: near[near.length >> 1] };
  });
}

export const median = (values) => {
  const s = [...values].sort((a, b) => a - b);
  return s[s.length >> 1];
};

function cubic(pcm, p) {
  const i = Math.floor(p), x = p - i;
  const a = pcm[i - 1] || 0, b = pcm[i] || 0, c = pcm[i + 1] || 0, d = pcm[i + 2] || 0;
  return b + 0.5 * x * (c - a + x * (2 * a - 5 * b + 4 * c - d + x * (3 * (b - c) + d - a)));
}

/** Re-reads [from, to] so that its pitch stays at `target` Hz throughout. */
export function flatten(pcm, from, to, track, target = median(track.map((f) => f.f))) {
  const points = track.map((frame) => [frame.t, frame.f]);
  const out = [];
  for (let p = from * RATE; p < to * RATE;) {
    out.push(cubic(pcm, p));
    p += Math.min(2.5, Math.max(0.4, target / curve(points, p / RATE)));
  }
  return { data: Float32Array.from(out), f: target };
}

export const slice = (pcm, from, to) => pcm.slice(Math.round(from * RATE), Math.round(to * RATE));

/**
 * Seamless loop of about `seconds`. With `period` (samples per engine cycle)
 * the length is a whole number of cycles; either way the end is aligned to
 * the start by correlation and cross-faded into it.
 */
export function loopify(data, seconds, { period = 0, fade = 0.09 } = {}) {
  const xf = Math.round(fade * RATE);
  let length = Math.min(Math.round(seconds * RATE), data.length - xf - Math.ceil(period) - 8);
  if (period) length = Math.round(Math.max(1, Math.floor(length / period)) * period);
  const search = period ? Math.ceil(period / 2) : Math.round(0.02 * RATE);
  let best = 0, score = -Infinity;
  for (let shift = -search; shift <= search; shift++) {
    if (length + shift + xf >= data.length || length + shift < xf) continue;
    let dot = 0, ea = 1e-9, eb = 1e-9;
    for (let i = 0; i < xf; i += 2) {
      const a = data[i], b = data[length + shift + i];
      dot += a * b; ea += a * a; eb += b * b;
    }
    const s = dot / Math.sqrt(ea * eb);
    if (s > score) { score = s; best = shift; }
  }
  length += best;
  const out = data.slice(0, length);
  // correlated material sums in amplitude, unrelated noise in power
  const tonal = score > 0.6;
  for (let i = 0; i < xf; i++) {
    const u = (i + 0.5) / xf;
    const up = tonal ? u : Math.sin((u * Math.PI) / 2);
    const down = tonal ? 1 - u : Math.cos((u * Math.PI) / 2);
    out[i] = data[i] * up + data[length + i] * down;
  }
  return { data: out, correlation: score };
}

export function rms(data) {
  let sum = 0;
  for (const v of data) sum += v * v;
  return Math.sqrt(sum / Math.max(1, data.length));
}

/** Removes DC and sets the loudness, never letting the peak pass `peak`. */
export function normalize(data, { level = -18, peak = -1.5 } = {}) {
  let mean = 0;
  for (const v of data) mean += v;
  mean /= data.length;
  const out = Float32Array.from(data, (v) => v - mean);
  let top = 1e-9;
  for (const v of out) top = Math.max(top, Math.abs(v));
  const gain = Math.min(10 ** (level / 20) / (rms(out) + 1e-9), 10 ** (peak / 20) / top);
  for (let i = 0; i < out.length; i++) out[i] *= gain;
  return out;
}

/** RBJ biquad; type 'highpass' or 'lowpass'. */
export function filter(data, type, hz, q = 0.707) {
  const w = (2 * Math.PI * hz) / RATE, alpha = Math.sin(w) / (2 * q), c = Math.cos(w);
  const lp = type === 'lowpass';
  const b0 = lp ? (1 - c) / 2 : (1 + c) / 2, b1 = lp ? 1 - c : -(1 + c), b2 = b0;
  const a0 = 1 + alpha, a1 = -2 * c, a2 = 1 - alpha;
  const out = new Float32Array(data.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < data.length; i++) {
    const x = data[i];
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    out[i] = y;
  }
  return out;
}

/** Irons out a slow fade in level, so a loop cut from a coast-down cannot pump. */
export function levelOut(data, window = 0.12) {
  const half = Math.round((window * RATE) / 2);
  const power = new Float64Array(data.length + 1);
  for (let i = 0; i < data.length; i++) power[i + 1] = power[i] + data[i] * data[i];
  const target = rms(data);
  return Float32Array.from(data, (v, i) => {
    const a = Math.max(0, i - half), b = Math.min(data.length, i + half);
    return v * Math.min(3, (target / (Math.sqrt((power[b] - power[a]) / (b - a)) + 1e-6)) ** 0.85);
  });
}

/** Fades the first and last milliseconds of a one-shot. */
export function soften(data, attack = 0.004, release = 0.08) {
  const out = data.slice();
  const a = Math.round(attack * RATE), r = Math.round(release * RATE);
  for (let i = 0; i < a; i++) out[i] *= i / a;
  for (let i = 0; i < r; i++) out[out.length - 1 - i] *= i / r;
  return out;
}

export function writeWav(file, data) {
  const buf = Buffer.alloc(44 + data.length * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + data.length * 2, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(RATE, 24); buf.writeUInt32LE(RATE * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(data.length * 2, 40);
  for (let i = 0; i < data.length; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, data[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(file, buf);
  return buf.length;
}
