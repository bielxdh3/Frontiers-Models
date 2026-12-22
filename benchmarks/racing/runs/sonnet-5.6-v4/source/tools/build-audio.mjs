// Turns the CC0 source recordings into the game's loops and one-shots:
//   node tools/build-audio.mjs
// Engine bands are cut from steady holds, or from dyno pulls whose pitch is
// flattened along the measured track, so every loop is constant-RPM.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDecoder, RATE } from './audio-decode.mjs';
import { filter, flatten, levelOut, loopify, median, normalize, rms, slice, soften, trackPitch, writeWav } from './audio-dsp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets/audio');

// firing frequency = rpm * cylinders / 120
const ENGINES = {
  aurora: {
    cylinders: 8,
    on: [
      { name: 'idle', src: '177184', from: 10, to: 16, guess: [[10, 70], [16, 74]], seconds: 2.6 },
      { name: 'low', src: '177184', from: 31, to: 38, guess: [[31, 168], [38, 176]], seconds: 2.4 },
      { name: 'mid', src: '177184', from: 66.6, to: 68.4, guess: [[66.6, 305], [68.4, 402]], seconds: 1.4, pitch: 320 },
      { name: 'high', src: '177184', from: 68.2, to: 70.3, guess: [[68.2, 402], [70.3, 440]], seconds: 1.5, pitch: 420 },
      { name: 'top', src: '177184', from: 70.2, to: 72.6, guess: [[70.2, 437], [72.6, 508]], seconds: 1.7, pitch: 490 }
    ],
    off: [
      { name: 'coast-low', src: '177184', from: 107, to: 109.6, guess: [[107, 205], [109.6, 112]], seconds: 1.3, pitch: 150, even: true },
      { name: 'coast-high', src: '177184', from: 104.6, to: 106.6, guess: [[104.6, 388], [106.6, 232]], seconds: 1.3, pitch: 310, even: true }
    ]
  },
  falco: {
    cylinders: 4,
    on: [
      { name: 'idle', src: '874840', from: 4, to: 12, guess: [[4, 29.6], [12, 29.6]], seconds: 2.6, spread: 0.04 },
      { name: 'low', src: '865228', from: 1, to: 8, guess: [[1, 66], [8, 70]], seconds: 2.4, lowpass: 5200 },
      { name: 'mid', src: '181460', from: 11.3, to: 12.9, guess: [[11.3, 93], [12.9, 97]], seconds: 1.3 },
      { name: 'upper', src: '181460', from: 17.1, to: 18.2, guess: [[17.1, 138], [18.2, 141]], seconds: 0.85 },
      { name: 'high', src: '181460', from: 23, to: 27, guess: [[23, 170], [27, 176]], seconds: 2.2 },
      { name: 'top', src: '183654', from: 19, to: 22.7, guess: [[19, 210], [22.7, 246]], seconds: 2.0, pitch: 228 }
    ],
    off: [
      { name: 'coast', src: '181460', from: 28.3, to: 30.2, guess: [[28.3, 144], [30.2, 90]], seconds: 1.2, pitch: 120, lowpass: 5200, even: true }
    ]
  }
};

// [name, source, from, to, options]; loops are cross-faded into themselves
const LOOPS = [
  ['nitro', '404333', 0.55, 2.35, { fade: 0.25 }],
  ['squeal-a', '71739', 5, 10, { fade: 0.25, highpass: 250 }],
  ['squeal-b', '71738', 5.5, 9.5, { fade: 0.25, highpass: 250 }],
  ['roll-asphalt', '411882', 11, 17.5, { fade: 0.6, lowpass: 750, highpass: 45 }],
  ['roll-kerb', '62652', 4.6, 9.6, { fade: 0.2 }],
  ['roll-sand', '487827', 2, 8, { fade: 0.5, lowpass: 4500 }],
  ['roll-grass', '521272', 22, 29, { fade: 0.6, lowpass: 1500, highpass: 60 }],
  ['wind', '411882', 16.5, 23.5, { fade: 0.8, highpass: 320 }],
  ['scrape', '534852', 2.8, 7.4, { fade: 0.3 }],
  ['amb-surf', '341854', 29, 55, { fade: 2, level: -22 }],
  ['amb-gulls', '511905', 148, 176, { fade: 2, level: -24, highpass: 350 }],
  ['amb-wind', '659004', 8, 30, { fade: 2, level: -22, highpass: 70 }],
  ['amb-village', '861594', 4, 32, { fade: 2, level: -24, highpass: 120 }],
  ['amb-birds', '474342', 8, 36, { fade: 2, level: -26, highpass: 250 }],
  ['amb-cicadas', '272169', 18, 38, { fade: 1.5, level: -24, highpass: 800 }],
  ['amb-crickets', '479041', 100, 124, { fade: 2, level: -24, highpass: 250 }]
];

const SHOTS = [
  ['nitro-start', '404333', 0, 0.95, { level: -14, release: 0.3 }],
  ['impact-heavy', '237375', 0, 2.2, { level: -15, trim: true, release: 0.5 }],
  ['impact-medium', '332058', 0, 0.9, { level: -15, trim: true }],
  ['impact-light', '332056', 0, 0.31, { level: -16, trim: true }],
  ['bells', '711025', 0.2, 13.5, { level: -22, attack: 0.3, release: 3 }]
];

/** Drops the silence before the first transient. */
function trimHead(data) {
  let top = 0;
  for (const v of data) top = Math.max(top, Math.abs(v));
  let i = 0;
  while (i < data.length && Math.abs(data[i]) < top * 0.06) i++;
  return data.slice(Math.max(0, i - 220));
}

/** The loudest separate exhaust pops in the anti-lag recording. */
function findPops(pcm, count) {
  const hop = Math.round(0.004 * RATE), env = [];
  for (let i = 0; i + hop <= pcm.length; i += hop) env.push(rms(pcm.subarray(i, i + hop)));
  const peaks = [];
  for (let i = 3; i < env.length - 40; i++) {
    const before = (env[i - 3] + env[i - 2]) / 2;
    if (env[i] > before * 2.1 && env[i] >= env[i + 1]) peaks.push({ i, level: env[i] - before });
  }
  peaks.sort((a, b) => b.level - a.level);
  const chosen = [];
  for (const p of peaks) {
    if (chosen.every((q) => Math.abs(q.i - p.i) * 0.004 > 0.3)) chosen.push(p);
    if (chosen.length === count) break;
  }
  return chosen.map((p) => soften(pcm.slice(Math.max(0, p.i * hop - 300), p.i * hop + Math.round(0.17 * RATE)), 0.002, 0.09));
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const decoder = await createDecoder(ROOT);
  const cache = new Map();
  const source = async (id) => {
    if (!cache.has(id)) cache.set(id, await decoder.decode(`tools/audio-src/fs_${id}.mp3`));
    return cache.get(id);
  };
  const manifest = { rate: RATE, engines: {}, loops: {}, shots: {}, pops: [] };
  let bytes = 0;
  const save = (name, data) => {
    bytes += writeWav(path.join(OUT, `${name}.wav`), data);
    return `assets/audio/${name}.wav`;
  };

  for (const [car, engine] of Object.entries(ENGINES)) {
    const out = (manifest.engines[car] = { cylinders: engine.cylinders, on: [], off: [] });
    for (const layer of ['on', 'off']) {
      for (const band of engine[layer]) {
        // filter before cutting: filtering a finished loop would click at its seam
        let pcm = filter(await source(band.src), 'highpass', 24);
        if (band.lowpass) pcm = filter(pcm, 'lowpass', band.lowpass);
        const track = trackPitch(pcm, band.from, band.to, band.guess, { spread: band.spread ?? 0.09 });
        const before = median(track.map((t) => t.f));
        const flat = flatten(pcm, band.from, band.to, track, band.pitch ?? before);
        if (band.even) flat.data = levelOut(flat.data);
        const period = (engine.cylinders / flat.f) * RATE;
        const loop = loopify(flat.data, band.seconds, { period, fade: Math.min(0.12, band.seconds * 0.12) });
        const rpm = Math.round((flat.f * 120) / engine.cylinders);
        const file = save(`engine-${car}-${band.name}`, normalize(loop.data, { level: -17 }));
        out[layer].push({ file, rpm, firingHz: +flat.f.toFixed(1), seconds: +(loop.data.length / RATE).toFixed(3), source: `fs_${band.src} ${band.from}-${band.to}s`, seam: +loop.correlation.toFixed(2) });
        console.log(`${car} ${layer} ${band.name.padEnd(10)} ${flat.f.toFixed(1)} Hz = ${rpm} rpm, ${(loop.data.length / RATE).toFixed(2)} s, seam ${loop.correlation.toFixed(2)}`);
      }
      out[layer].sort((a, b) => a.rpm - b.rpm);
    }
  }

  for (const [name, id, from, to, opt] of LOOPS) {
    let data = slice(await source(id), from, to);
    if (opt.lowpass) data = filter(filter(data, 'lowpass', opt.lowpass), 'lowpass', opt.lowpass);
    if (opt.highpass) data = filter(filter(data, 'highpass', opt.highpass), 'highpass', opt.highpass);
    const loop = loopify(data, data.length / RATE, { fade: opt.fade });
    manifest.loops[name] = { file: save(name, normalize(loop.data, { level: opt.level ?? -19 })), seconds: +(loop.data.length / RATE).toFixed(2), source: `fs_${id} ${from}-${to}s` };
    console.log('loop', name, (loop.data.length / RATE).toFixed(1), 's');
  }

  for (const [name, id, from, to, opt] of SHOTS) {
    let data = slice(await source(id), from, to);
    if (opt.trim) data = trimHead(data);
    data = soften(normalize(data, { level: opt.level }), opt.attack ?? 0.003, Math.min(opt.release ?? 0.08, data.length / RATE / 2));
    manifest.shots[name] = { file: save(name, data), seconds: +(data.length / RATE).toFixed(2), source: `fs_${id} ${from}-${to}s` };
    console.log('shot', name, (data.length / RATE).toFixed(2), 's');
  }

  findPops(await source('797835'), 5).forEach((pop, i) => {
    manifest.pops.push({ file: save(`pop-${i + 1}`, normalize(pop, { level: -16 })), source: 'fs_797835' });
  });
  console.log('pops', manifest.pops.length);

  // the music ships as downloaded: re-encoding would only lose quality
  fs.copyFileSync(path.join(ROOT, 'tools/audio-src/oga_midnight_cruiser.mp3'), path.join(OUT, 'music.mp3'));
  manifest.music = { file: 'assets/audio/music.mp3', source: 'oga_midnight_cruiser.mp3' };

  await decoder.close();
  fs.writeFileSync(path.join(OUT, 'audio.json'), JSON.stringify(manifest, null, 2));
  console.log(`${(bytes / 1048576).toFixed(1)} MB of audio written to ${OUT}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
