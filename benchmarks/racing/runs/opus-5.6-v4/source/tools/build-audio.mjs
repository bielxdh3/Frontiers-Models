// Turns the cached CC0 recordings into game-ready audio under public/assets/audio.
//   engines : stationary loops. Slow pulls are time-warped to one constant RPM, trimmed to whole engine cycles, folded.
//   beds    : steadiest stretch of each recording folded into a seamless loop.
//   shots   : trimmed, faded, level-matched one-shots.
// Every loop is measured (pitch drift, seam) and the numbers are written to verification/audio-loops.json.
import fs from 'node:fs';
import path from 'node:path';
import * as D from './audio-dsp.mjs';
import { FREESOUND as F } from './audio.manifest.mjs';
const { SR } = D, OUT = 'public/assets/audio'; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync('verification', { recursive: true });
const cents = r => 1200 * Math.log2(r), meta = { engines: {}, loops: {}, shots: {}, music: {} }, report = []; let bytes = 0;
const save = (name, ch) => { bytes += D.writeWav(path.join(OUT, name + '.wav'), ch); };

// ---- engines ------------------------------------------------------------------------------------------
let rpmSeed = 1; const ORD = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6];
/** One constant-RPM loop. f0 = firing frequency at the centre of the window, cyl = cylinders of the *source* engine. */
function engineLoop(name, { src, t, w, f0, a = 0, cyl, game, len = 1.1, eq = [], keep = 0.4, half = 4, group = 5, minLen = 1.0 }) {
  const [x] = D.load(F[src].id, t - w / 2, t + w / 2), fit = D.fitSweep(x, f0, a, ORD, { span: 0.05, slopeSpan: Math.max(0.03, Math.abs(a) * 0.6) });
  const drift0 = cents((1 + Math.abs(fit.a)) / (1 - Math.abs(fit.a)));
  const cyc = cyl / fit.fc; let X = Math.min(0.28 * w, 0.3), m = Math.floor(Math.min(len, (w - X) * 0.985 - 0.01) / cyc); if (m < 2) throw new Error(name + ': window too short');
  const L = Math.round(m * cyc * SR), f = m * cyl * SR / L; // whole engine cycles in a whole number of samples
  let y = D.warpConstant(x, fit, f); y = D.flatten(D.filt(y, [['hp', 32]]), 0.09); y = D.cycleDenoise(y, L / m, half, keep);
  X = Math.min(Math.floor(X * SR), y.length - L - 2); if (X < SR * 0.02) throw new Error(`${name}: no room for the crossfade`);
  let loop, N = L, cycles = m; const P = L / m;
  if (L / SR >= minLen) loop = D.foldLoop(y, L, X); else { cycles = Math.round(2.1 * SR / P); loop = D.cycleShuffle(y, P, cycles, group, 11 + name.length * 131 + rpmSeed++); N = loop.length; }
  loop = D.filtLoop(loop, [...eq]);
  const g = 0.16 / D.loud(loop); loop = loop.map(v => v * g); const pk = D.peak(loop); if (pk > 0.97) loop = loop.map(v => Math.tanh(v * 1.02 / 0.97) * 0.97);
  // verification: pitch in eight sub-windows around the seam as well as inside
  const W = Math.floor(Math.max(P * 2, SR * 0.06)), ps = []; for (let k = 0; k < 12; k++) { const [p, c] = D.pitchAt(loop, Math.floor(k * N / 12), W, SR / P); if (p > 0 && c > 0.25) ps.push(p); } // one engine cycle per period
  const drift = ps.length > 5 ? cents(Math.max(...ps) / Math.min(...ps)) : null; let avg = 0; for (let i = 1; i < N; i++) avg += Math.abs(loop[i] - loop[i - 1]); avg /= N; const step = Math.abs(loop[0] - loop[N - 1]) / avg;
  const rpm = Math.round(f * game); save(name, [loop]); report.push({ name, source: F[src].id, rpm, firingHz: +f.toFixed(2), seconds: +(N / SR).toFixed(3), engineCycles: cycles, takeCycles: m, sourceSweepCents: +drift0.toFixed(0), loopDriftCents: drift === null ? null : +drift.toFixed(1), coherence: +fit.score.toFixed(2), seamStepVsAverage: +step.toFixed(2), peakDb: +D.db(D.peak(loop)).toFixed(1) });
  return { file: name, rpm };
}
const G5 = 24, G4 = 30; // rpm per firing hertz of the two in-game engines (five and four cylinders)
const bright = [['hp', 45], ['pk', 2600, 0.8, 3]], dark = [['hp', 40], ['hs', 900, 0.6, -9], ['lp', 3800]], warm = [['hp', 40], ['pk', 140, 0.9, 3], ['hs', 1300, 0.6, -7], ['lp', 4500]];
meta.engines.coupe = { idle: 1000, redline: 7800, on: [
  engineLoop('coupe_idle', { src: 'engineFive', t: 0.37, w: 0.72, f0: 49.95, cyl: 5, game: G5, len: 0.6, keep: 0.7 }),
  engineLoop('coupe_on1', { src: 'engineTruck', t: 82, w: 2.2, f0: 68.5, cyl: 6, game: G5, len: 1.4, eq: [['pk', 420, 0.8, 4], ['pk', 1900, 0.7, 5]] }),
  engineLoop('coupe_on2', { src: 'engineFive', t: 1.26, w: 0.46, f0: 114.5, a: 0.13, cyl: 5, game: G5, eq: bright, half: 2 }),
  engineLoop('coupe_on3', { src: 'engineFive', t: 1.74, w: 0.5, f0: 149, a: 0.095, cyl: 5, game: G5, eq: bright, half: 3 }),
  engineLoop('coupe_on4', { src: 'engineFive', t: 2.42, w: 0.6, f0: 206, a: 0.07, cyl: 5, game: G5, eq: bright, half: 3 }),
  engineLoop('coupe_on5', { src: 'engineFive', t: 4.2, w: 0.72, f0: 248.5, a: 0.095, cyl: 5, game: G5, eq: bright }),
  engineLoop('coupe_on6', { src: 'engineFive', t: 4.88, w: 0.72, f0: 286, a: 0.065, cyl: 5, game: G5, eq: bright }),
  engineLoop('coupe_on7', { src: 'engineFive', t: 5.47, w: 0.42, f0: 317, a: 0.035, cyl: 5, game: G5, eq: bright }),
], off: [
  engineLoop('coupe_off1', { src: 'engineTruck', t: 95, w: 2.2, f0: 68, cyl: 6, game: G5, len: 1.4, eq: dark }),
  engineLoop('coupe_off2', { src: 'engineTruck', t: 160, w: 2.2, f0: 97.7, cyl: 6, game: G5, len: 1.4, eq: dark }),
  engineLoop('coupe_off3', { src: 'engineContact', t: 9.0, w: 1.3, f0: 134.5, a: -0.01, cyl: 4, game: G5, eq: warm }),
  engineLoop('coupe_off4', { src: 'engineContact', t: 13.0, w: 1.2, f0: 172.4, a: -0.006, cyl: 4, game: G5, eq: warm }),
  engineLoop('coupe_off5', { src: 'engineFive', t: 10.7, w: 1.5, f0: 273, a: -0.02, cyl: 5, game: G5, len: 1.1, eq: [['hp', 60], ['hs', 1500, 0.6, -6]], keep: 0.25 }),
] };
meta.engines.hatch = { idle: 900, redline: 7400, on: [
  engineLoop('hatch_idle', { src: 'idleOut', t: 1.5, w: 2.8, f0: 27.95, cyl: 4, game: G4, len: 2.0, keep: 0.8 }),
  engineLoop('hatch_on1', { src: 'lowOut', t: 1.03, w: 1.95, f0: 49.35, cyl: 4, game: G4, len: 1.4, eq: [['pk', 500, 0.7, 4], ['pk', 2200, 0.8, 4]] }),
  engineLoop('hatch_on2', { src: 'midOut', t: 1.4, w: 2.6, f0: 67.1, cyl: 4, game: G4, len: 1.8, eq: [['pk', 500, 0.7, 4], ['pk', 2200, 0.8, 4]] }),
  engineLoop('hatch_on3', { src: 'engineFlat4', t: 7.0, w: 1.5, f0: 91.8, a: 0.08, cyl: 4, game: G4, eq: [['hp', 45]] }),
  engineLoop('hatch_on4', { src: 'engineFlat4', t: 10.0, w: 1.5, f0: 120.8, a: 0.055, cyl: 4, game: G4, eq: [['hp', 50]] }),
  engineLoop('hatch_on5', { src: 'engineFlat4', t: 13.0, w: 1.5, f0: 148.4, a: 0.05, cyl: 4, game: G4, eq: [['hp', 50]] }),
  engineLoop('hatch_on6', { src: 'engineFlat4', t: 16.0, w: 1.5, f0: 179.1, a: 0.042, cyl: 4, game: G4, eq: [['hp', 50]] }),
  engineLoop('hatch_on7', { src: 'engineFlat4', t: 19.0, w: 1.5, f0: 210.8, a: 0.036, cyl: 4, game: G4, eq: [['hp', 50]] }),
  engineLoop('hatch_on8', { src: 'engineFlat4', t: 21.9, w: 1.5, f0: 238.6, a: 0.026, cyl: 4, game: G4, eq: [['hp', 50]] }),
], off: [
  engineLoop('hatch_off1', { src: 'lowIn', t: 1.03, w: 1.95, f0: 49.35, cyl: 4, game: G4, len: 1.4, eq: [['hp', 35], ['hs', 1200, 0.6, -5]] }),
  engineLoop('hatch_off2', { src: 'midIn', t: 1.4, w: 2.6, f0: 67.1, cyl: 4, game: G4, len: 1.8, eq: [['hp', 35], ['hs', 1200, 0.6, -5]] }),
  engineLoop('hatch_off3', { src: 'engineContact', t: 29.6, w: 2.2, f0: 117.1, a: -0.006, cyl: 4, game: G4, len: 1.5, eq: [['hp', 50], ['hs', 2200, 0.6, -5]] }),
  engineLoop('hatch_off4', { src: 'engineContact', t: 13.15, w: 1.2, f0: 172.8, a: 0.0, cyl: 4, game: G4, eq: [['hp', 50], ['hs', 2200, 0.6, -5]] }),
] };

// ---- beds and surface loops ---------------------------------------------------------------------------
function bed(name, { src, t0 = 0, t1 = Infinity, len, xf = 1, eq = [], level = 0.1, stereo = false, search = true, comp = 0 }) {
  let ch = D.load(F[src].id, t0, t1, !stereo).map(c => D.filt(c, [['hp', 25], ...eq])); const need = len + xf; let s = 0;
  if (ch[0].length / SR < need) throw new Error(`${name}: ${(ch[0].length / SR).toFixed(1)} s available, ${need} s needed`);
  if (search) s = D.steadiest(ch[0], need); s = Math.min(Math.floor(s * SR), ch[0].length - Math.ceil(need * SR)); ch = ch.map(c => c.slice(s, s + Math.ceil(need * SR)));
  if (comp) { const g = ch.map(c => D.flatten(c, comp, 14)); ch = g; }
  const L = Math.floor(len * SR), X = Math.floor(xf * SR) - 1; ch = ch.map(c => D.foldLoop(c, L, X)); const g = level / Math.max(...ch.map(D.rms)); ch = ch.map(c => c.map(v => Math.tanh(v * g)));
  save(name, ch); meta.loops[name] = { rms: level }; report.push({ name, source: F[src].id, from: +(t0 + s / SR).toFixed(2), seconds: len, peakDb: +D.db(Math.max(...ch.map(D.peak))).toFixed(1) });
}
bed('squeal_a', { src: 'squealA', t0: 2, t1: 14.5, len: 2.2, xf: 0.5, eq: [['hp', 450], ['hp', 450]], comp: 0.08 });
bed('squeal_b', { src: 'squealB', t0: 3.2, t1: 5.65, len: 1.7, xf: 0.4, eq: [['hp', 500], ['hp', 500]], comp: 0.08 });
bed('squeal_c', { src: 'squealC', t0: 7.65, t1: 9.5, len: 1.25, xf: 0.35, eq: [['hp', 400], ['hp', 400]], comp: 0.08 });
bed('roll_asphalt', { src: 'roadRoll', len: 5, xf: 0.8, eq: [['hp', 70], ['pk', 700, 0.5, 6], ['hs', 1500, 0.5, 6]] });
bed('roll_sand', { src: 'gravelRoll', t0: 2, t1: 18.5, len: 4, xf: 0.6, eq: [['hp', 120], ['lp', 5200]] });
bed('roll_dirt', { src: 'dirtRoll', t0: 30, t1: 160, len: 5, xf: 0.8, eq: [['hp', 60], ['hs', 2500, 0.6, 5]] });
bed('wind', { src: 'windRush', t0: 54, t1: 81, len: 6, xf: 1.2, eq: [['hp', 180], ['pk', 900, 0.6, 3]], comp: 0.5 });
bed('scrape', { src: 'railScrape', t0: 0.15, t1: 3.95, len: 2.9, xf: 0.6, eq: [['hp', 160]], comp: 0.12 });
bed('nitro_loop', { src: 'airRelease', t0: 0.1, t1: 2.6, len: 1.6, xf: 0.6, eq: [['hp', 220]], comp: 0.15 });
bed('surf', { src: 'surf', t0: 0.5, len: 24, xf: 4, stereo: true, search: false });
bed('surf_rocks', { src: 'rocksSurf', t0: 2, t1: 88, len: 22, xf: 3, stereo: true, eq: [['hp', 50]] });
bed('coast_wind', { src: 'coastWind', t0: 0, t1: 41, len: 18, xf: 3, stereo: true, eq: [['lp', 3500]] });
bed('gulls', { src: 'gulls', t0: 1, t1: 58, len: 26, xf: 2, eq: [['hp', 700]], search: false, level: 0.06 });
bed('village', { src: 'village', t0: 1, t1: 60, len: 24, xf: 3, stereo: true, eq: [['hp', 90]] });
bed('birds', { src: 'birds', t0: 3, t1: 97, len: 24, xf: 3, stereo: true, eq: [['hp', 500]] });
bed('cicadas', { src: 'cicadas', t0: 0.3, len: 11, xf: 2, stereo: true, eq: [['hp', 1200]] });
bed('crickets', { src: 'crickets', t0: 2, t1: 68, len: 16, xf: 2, stereo: true, eq: [['hp', 1500]] });
bed('flags', { src: 'flag', t0: 0.3, len: 9, xf: 1.5, eq: [['hp', 80]] });
bed('walla', { src: 'walla', t0: 1, t1: 38, len: 16, xf: 2.5, eq: [['hp', 150]] });

// ---- one-shots ----------------------------------------------------------------------------------------
function shot(name, { src, t0 = 0, t1 = Infinity, fi = 0.002, fo = 0.05, eq = [], pk = 0.8, onset = true, stereo = false }) {
  let ch = D.load(F[src].id, t0, t1, !stereo).map(c => D.filt(c, [['hp', 30], ...eq])); if (onset) { const p = D.peak(ch[0]); let i = 0; while (i < ch[0].length && Math.abs(ch[0][i]) < p * 0.03) i++; i = Math.max(0, i - 60); ch = ch.map(c => c.slice(i)); }
  const n = ch[0].length, a = fi * SR, z = fo * SR, g = pk / Math.max(...ch.map(D.peak)); ch = ch.map(c => c.map((v, i) => v * g * Math.min(1, i / a) * Math.min(1, (n - 1 - i) / z))); save(name, ch); meta.shots[name] = { seconds: +(n / SR).toFixed(2) };
}
shot('nitro_start', { src: 'nitro', t1: 2.4, fo: 0.9, eq: [['pk', 3200, 0.7, 3]] });
shot('blowoff', { src: 'turboBov', t0: 0.9, t1: 2.1, fo: 0.5, eq: [['hp', 500], ['pk', 3500, 0.7, 5]] });
shot('pop_a', { src: 'backfireA', fo: 0.12 }); shot('pop_b', { src: 'backfireB', t1: 0.7, fo: 0.4 });
shot('gear_a', { src: 'gearChange', fo: 0.1 }); shot('gear_b', { src: 'gearSelect', t1: 0.9, fo: 0.3 });
shot('hit_metal', { src: 'metalHit', fo: 0.5 }); shot('hit_wall', { src: 'rockHit', fo: 0.2 }); shot('hit_light', { src: 'plasticHit', fo: 0.3 }); shot('hit_heavy', { src: 'crash', t0: 0.2, t1: 3.2, fo: 1.2 });
shot('thump', { src: 'landing', t1: 0.6, fo: 0.3 }); shot('dirt_spray', { src: 'wheelspinDirt', t0: 0.9, t1: 2.6, fo: 0.8, eq: [['hp', 200]] });
shot('gull_a', { src: 'gullsNear', t0: 2.4, t1: 7, fo: 0.4, eq: [['hp', 600]] }); shot('gull_b', { src: 'gullsNear', t0: 19.4, t1: 22.4, fo: 0.4, eq: [['hp', 600]] });
shot('bell', { src: 'bells', t0: 1.9, t1: 19, fo: 5 }); shot('airhorn', { src: 'airhorn', fo: 0.4, pk: 0.7 }); shot('crowd', { src: 'crowd', t1: 14, fi: 0.3, fo: 5, onset: false });

// curb serrations: the recorded suspension thump repeated once per 0.5 m serration at 20 m/s
{ const [t] = D.load(F.landing.id, 0, 0.3), k = Math.floor(SR / 40), n = 24, o = new Float64Array(k * n); for (let i = 0; i < n; i++) { const g = 0.75 + 0.25 * Math.sin(i * 2.4), r = 0.94 + 0.12 * ((i * 7919) % 13) / 13; for (let j = 0; j < SR * 0.12; j++) o[(i * k + j) % o.length] += g * D.sinc(t, 400 + j * r) * Math.exp(-j / (SR * 0.016)); } const y = D.filtLoop(o, [['hp', 60], ['pk', 260, 0.7, 5], ['lp', 3000]]), g = 0.14 / D.rms(y); save('roll_curb', [y.map(v => Math.tanh(v * g))]); meta.loops.roll_curb = { rms: 0.14, refSpeed: 20 }; }

for (const [k, src] of [['menu', 'musicMenu'], ['results', 'musicResults']]) { fs.copyFileSync(`.asset-cache/audio/${F[src].id}.ogg`, path.join(OUT, `music_${k}.ogg`)); bytes += fs.statSync(path.join(OUT, `music_${k}.ogg`)).size; meta.music[k] = `music_${k}.ogg`; }
fs.writeFileSync(path.join(OUT, 'audio.json'), JSON.stringify(meta, null, 1)); fs.writeFileSync('verification/audio-loops.json', JSON.stringify(report, null, 1));
console.table(report.filter(r => r.rpm).map(({ name, source, rpm, seconds, engineCycles, sourceSweepCents, loopDriftCents, coherence, seamStepVsAverage, peakDb }) => ({ name, source, rpm, seconds, cycles: engineCycles, sweep: sourceSweepCents, drift: loopDriftCents, coh: coherence, seam: seamStepVsAverage, peakDb })));
console.log(`${fs.readdirSync(OUT).length} files, ${(bytes / 1e6).toFixed(1)} MB`);
