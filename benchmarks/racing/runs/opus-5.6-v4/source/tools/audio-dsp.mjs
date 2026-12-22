// Offline DSP used by build-audio.mjs: PCM access, filters, stationary-loop extraction, WAV output.
import fs from 'node:fs';
import path from 'node:path';

export const SR = 44100;
const PCM = '.asset-cache/pcm';
const index = JSON.parse(fs.readFileSync(path.join(PCM, 'index.json'), 'utf8'));

/** Loads [t0,t1) seconds of a recording as an array of channel buffers. */
export function load(id, t0 = 0, t1 = Infinity, mono = true) {
  const { channels: ch, frames } = index[id], b = fs.readFileSync(path.join(PCM, `${id}.f32`)), f = new Float32Array(b.buffer, b.byteOffset, frames * ch);
  const a = Math.max(0, Math.floor(t0 * SR)), z = Math.min(frames, Math.floor(t1 * SR)), n = z - a;
  if (ch === 1 || mono) { const o = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let c = 0; c < ch; c++) s += f[(a + i) * ch + c]; o[i] = s / ch; } return [o]; }
  return Array.from({ length: ch }, (_, c) => { const o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = f[(a + i) * ch + c]; return o; });
}

// ---- filters (RBJ biquads) ----------------------------------------------------------------------------
export function biquad(x, type, f, q = 0.707, gain = 0) {
  const w = 2 * Math.PI * f / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = 10 ** (gain / 40); let b0, b1, b2, a0, a1, a2;
  if (type === 'lp') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'hp') { b0 = b2 = (1 + c) / 2; b1 = -(1 + c); a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'pk') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
  else { const sq = 2 * Math.sqrt(A) * al, k = type === 'hs' ? 1 : -1; b0 = A * ((A + 1) + k * (A - 1) * c + sq); b1 = -k * 2 * A * ((A - 1) + k * (A + 1) * c); b2 = A * ((A + 1) + k * (A - 1) * c - sq); a0 = (A + 1) - k * (A - 1) * c + sq; a1 = k * 2 * ((A - 1) - k * (A + 1) * c); a2 = (A + 1) - k * (A - 1) * c - sq; }
  const y = new Float64Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
export const filt = (x, list) => (list || []).reduce((a, [t, f, q, g]) => biquad(a, t, f, q, g), x);

/** Applies filters to a loop as if it had been playing forever, so the seam stays continuous. */
export function filtLoop(x, list) {
  if (!list?.length) return x; const n = x.length, d = new Float64Array(n * 3); for (let k = 0; k < 3; k++) d.set(x, k * n);
  return filt(d, list).slice(n * 2 - 0, n * 3);
}

export const rms = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
export const peak = x => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); return p; };
export const db = v => 20 * Math.log10(v + 1e-12);
/** RMS after a rough loudness weighting (rumble discounted, presence emphasised). */
export const loud = x => rms(filt(x, [['hp', 90, 0.6], ['hs', 1800, 0.7, 4]]));

// ---- interpolation ------------------------------------------------------------------------------------
const TAPS = 16;
export function sinc(x, t) {
  const i0 = Math.floor(t), fr = t - i0; let s = 0, w = 0;
  for (let k = -TAPS + 1; k <= TAPS; k++) { const d = k - fr, j = i0 + k; const win = 0.5 + 0.5 * Math.cos(Math.PI * d / TAPS); const c = (Math.abs(d) < 1e-9 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d)) * win; s += (j >= 0 && j < x.length ? x[j] : 0) * c; w += c; }
  return s / w;
}

// ---- engine-order tracking ----------------------------------------------------------------------------
/** Decimates to ~SR/8 after low-passing: enough bandwidth for tracking the first few kHz. */
function decimate(x, k) { const y = filt(x, [['lp', SR / k * 0.38, 0.54], ['lp', SR / k * 0.38, 1.31]]); const o = new Float64Array(Math.floor(y.length / k)); for (let i = 0; i < o.length; i++) o[i] = y[i * k]; return o; }

/**
 * Fits f(u) = fc (1 + a u + b u^2), u in [-1,1], to the window by maximising the coherent energy of the
 * engine harmonics after phase-warping. `orders` are multiples of the firing frequency carrying energy.
 */
export function fitSweep(x, fGuess, slopeGuess, orders, { span = 0.05, slopeSpan = 0.06 } = {}) {
  const K = 8, d = decimate(x, K), sr = SR / K, n = d.length, use = orders.filter(o => o * fGuess < sr * 0.36);
  const win = new Float64Array(n); let e = 0; for (let i = 0; i < n; i++) { win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / n); d[i] *= win[i]; e += d[i] * d[i]; }
  const score = (fc, a, b) => { // integral of f over samples
    let tot = 0; for (const o of use) { let re = 0, im = 0; const w = 2 * Math.PI * o * fc / sr; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, ph = w * (i + n / 2 * (a * (u * u - 1) / 2 + b * (u * u * u + 1) / 3)); re += d[i] * Math.cos(ph); im += d[i] * Math.sin(ph); } tot += Math.sqrt(re * re + im * im); }
    return tot / Math.sqrt(e * n);
  };
  let best = [fGuess, slopeGuess, 0], bs = -1;
  const T = n / sr, df = 0.45 / T / Math.max(...use) ; // grid step that keeps the highest harmonic coherent
  for (let f = fGuess * (1 - span); f <= fGuess * (1 + span); f += Math.max(df * 1.6, fGuess * 0.0008)) for (let a = slopeGuess - slopeSpan; a <= slopeGuess + slopeSpan + 1e-9; a += slopeSpan / 7) { const s = score(f, a, 0); if (s > bs) { bs = s; best = [f, a, 0]; } }
  let st = [fGuess * span / 8, slopeSpan / 8, 0.01];
  for (let it = 0; it < 26; it++) { let moved = false; for (let k = 0; k < 3; k++) for (const sg of [-1, 1]) { const c = best.slice(); c[k] += sg * st[k]; if (Math.abs(c[2]) > 0.05) continue; const s = score(...c); if (s > bs) { bs = s; best = c; moved = true; } } if (!moved) st = st.map(v => v * 0.5); }
  return { fc: best[0], a: best[1], b: best[2], score: bs };
}

/** Resamples the window so the fitted sweep becomes exactly `f` Hz everywhere. */
export function warpConstant(x, fit, f) {
  const n = x.length, phase = i => { const u = (i + 0.5) / n * 2 - 1; return fit.fc / SR * (i + n / 2 * (fit.a * (u * u - 1) / 2 + fit.b * (u * u * u + 1) / 3)); };
  const total = phase(n - 1) - phase(0), m = Math.floor(total / f * SR) - 2, o = new Float64Array(m); let t = 0; const p0 = phase(0);
  for (let k = 0; k < m; k++) { const target = p0 + k * f / SR; for (let it = 0; it < 6; it++) { const u = (t + 0.5) / n * 2 - 1; const g = fit.fc / SR * (1 + fit.a * u + fit.b * u * u); const dt = (target - phase(t)) / g; t += dt; if (Math.abs(dt) < 1e-5) break; } o[k] = sinc(x, t); }
  return o;
}

/** Evens out slow level changes (coast-down fades, pulls getting louder). */
export function flatten(x, tau = 0.12, maxDb = 9) {
  const w = Math.floor(tau * SR), e = new Float64Array(x.length); let s = 0; const g = rms(x);
  for (let i = -w; i < x.length; i++) { if (i + w < x.length) s += x[i + w] ** 2; if (i - w - 1 >= 0) s -= x[i - w - 1] ** 2; if (i >= 0) e[i] = Math.sqrt(Math.max(s, 0) / (Math.min(i + w, x.length - 1) - Math.max(i - w, 0) + 1)); }
  const lim = 10 ** (maxDb / 20); return x.map((v, i) => v * Math.max(1 / lim, Math.min(lim, g / (e[i] + 1e-9))));
}

/** Cycle-synchronous denoise: neighbouring engine cycles are averaged, the rest is kept at `keep`. */
export function cycleDenoise(x, period, half = 4, keep = 0.35) {
  const o = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) { let s = 0, w = 0; for (let k = -half; k <= half; k++) { const j = i + k * period; if (j < 1 || j > x.length - 3) continue; const g = 0.5 + 0.5 * Math.cos(Math.PI * k / (half + 1)); const a = Math.floor(j), f = j - a; s += g * (x[a] * (1 - f) + x[a + 1] * f); w += g; } const m = s / w; o[i] = m + keep * (x[i] - m); }
  return o;
}

/** Folds a segment of length L+X into a seamless loop of length L. Gains are compensated for the correlation of both ends. */
export function foldLoop(x, L, X) {
  let ab = 0, aa = 0, bb = 0; for (let i = 0; i < X; i++) { ab += x[i] * x[L + i]; aa += x[i] ** 2; bb += x[L + i] ** 2; }
  const r = Math.max(0, Math.min(1, ab / Math.sqrt(aa * bb + 1e-18))), o = new Float64Array(L);
  for (let i = 0; i < L; i++) { if (i >= X) { o[i] = x[i]; continue; } const a = 0.5 - 0.5 * Math.cos(Math.PI * (i + 0.5) / X), b = 1 - a, n = Math.sqrt(a * a + b * b + 2 * a * b * r); o[i] = (a * x[i] + b * x[L + i]) / n; }
  return o;
}

/** Finds the steadiest stretch (least variation of band energies) of length `len` seconds. */
export function steadiest(x, len, hop = 0.05) {
  const bands = [filt(x, [['lp', 300]]), filt(x, [['hp', 300], ['lp', 1500]]), filt(x, [['hp', 1500], ['lp', 5000]]), filt(x, [['hp', 5000]])], h = Math.floor(hop * SR), n = Math.floor(x.length / h), E = bands.map(b => Array.from({ length: n }, (_, i) => Math.log(rms(b, i * h, (i + 1) * h) + 1e-6)));
  const m = Math.floor(len / hop); let best = 0, bv = Infinity;
  for (let s = 0; s + m <= n; s++) { let v = 0; for (const e of E) { let a = 0, q = 0; for (let i = s; i < s + m; i++) { a += e[i]; q += e[i] ** 2; } a /= m; v += q / m - a * a; } if (v < bv) { bv = v; best = s; } }
  return best * hop;
}

/** Periodic pitch estimate used by the verification of the finished loops. */
export function pitchAt(x, start, W, f0) {
  const lo = Math.floor(SR / f0 / 1.12), hi = Math.ceil(SR / f0 * 1.12); let best = -2, bl = 0; const r = {};
  for (let L = lo; L <= hi; L++) { let s = 0, a = 0, b = 0; for (let i = 0; i < W; i++) { const u = x[(start + i) % x.length], v = x[(start + i + L) % x.length]; s += u * v; a += u * u; b += v * v; } r[L] = s / Math.sqrt(a * b + 1e-15); if (r[L] > best) { best = r[L]; bl = L; } }
  if (bl === lo || bl === hi) return [0, best]; const a = r[bl - 1], b = r[bl], c = r[bl + 1]; return [SR / (bl + 0.5 * (a - c) / (a - 2 * b + c)), best];
}

/** 16-bit WAV with triangular dither. */
export function writeWav(file, chans, rate = SR) {
  const n = chans[0].length, c = chans.length, b = Buffer.alloc(44 + n * c * 2); let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(chans[k][i] * 32767 + rnd() - rnd()))), 44 + (i * c + k) * 2);
  fs.writeFileSync(file, b); return b.length;
}

/**
 * Builds a long loop out of a short constant-pitch take: groups of whole engine cycles are drawn in a shuffled
 * order and crossfaded in phase, so the result neither drifts nor flutters at the length of the take.
 */
export function cycleShuffle(x, period, cycles, group = 5, seed = 7) {
  const avail = Math.floor((x.length - 4) / period) - 1, L = Math.round(cycles * period), o = new Float64Array(L), F = Math.floor(period * 1.0); let s = seed; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const at = t => { const a = Math.floor(t), f = t - a; return a < 0 || a + 1 >= x.length ? 0 : x[a] * (1 - f) + x[a + 1] * f; };
  const grains = []; let c = 0, last = -99; while (c < cycles) { const g = Math.min(cycles - c, group + Math.floor(rnd() * 3) - 1), len = Math.max(1, g); let k = 0, tries = 0; do { k = Math.floor(rnd() * Math.max(1, avail - len)); } while (Math.abs(k - last) < 2 && tries++ < 12); grains.push({ at: c, len, from: k }); last = k + len; c += len; }
  let n = 0;
  for (let gi = 0; gi < grains.length; gi++) { const g = grains[gi], h = grains[(gi + 1) % grains.length], s0 = g.at * period, s1 = (g.at + g.len) * period; // body, then a one-cycle fade into the next grain
    let ab = 0, aa = 1e-12, bb = 1e-12; for (let i = 0; i < F; i++) { const u = at((g.from + g.len) * period + i), v = at(h.from * period + i); ab += u * v; aa += u * u; bb += v * v; } const r = Math.max(0, ab / Math.sqrt(aa * bb));
    for (; n < Math.min(L, Math.round(s1)); n++) o[n] += at(g.from * period + (n - s0)) * 1;
    g.fade = { u: (g.from + g.len) * period, v: h.from * period, r, at: s1 }; }
  // second pass: replace the first cycle of every grain by the crossfade from its predecessor
  for (const g of grains) for (let i = 0; i < F; i++) { const a = 0.5 - 0.5 * Math.cos(Math.PI * (i + 0.5) / F), b = 1 - a, k = Math.round(g.fade.at) + i, f = Math.round(g.fade.at) - g.fade.at; o[((k % L) + L) % L] = (a * at(g.fade.v + i + f) + b * at(g.fade.u + i + f)) / Math.sqrt(a * a + b * b + 2 * a * b * g.fade.r); }
  return o;
}
