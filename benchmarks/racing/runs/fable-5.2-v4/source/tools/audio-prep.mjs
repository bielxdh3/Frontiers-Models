// Build step for audio: cuts/loops the raw CC0 recordings in dev-src/audio into game-ready WAV files in assets/audio.
// No synthesis happens here: every output is a trimmed, level-normalised and (for loops) cross-faded excerpt of a real recording.
// Decoding is done by a headless browser (the machine has no ffmpeg). Usage: node tools/audio-prep.mjs
import { chromium } from 'playwright'; import { startServer } from './serve.mjs'; import fs from 'node:fs';
// name: [source, start s, end s (0 = to end), kind ('eng' = periodic loop, 'loop' = noise-like loop, 'shot' = one-shot), channels, target RMS dB, extra]
const SPEC = {
  // engine A — "Racing car engine loops" (OpenGameArt, CC0): six constant-RPM recordings
  engA_0: ['oga_loop_0.wav', 0, 0, 'eng', 1, -17, { f0: 43 }], engA_1: ['oga_loop_1_0.wav', 0, 0, 'eng', 1, -17, { f0: 59 }], engA_2: ['oga_loop_2_0.wav', 0, 0, 'eng', 1, -17, { f0: 65 }],
  engA_3: ['oga_loop_3_0.wav', 0, 0, 'eng', 1, -17, { f0: 70 }], engA_4: ['oga_loop_4_0.wav', 0, 0, 'eng', 1, -17, { f0: 72 }], engA_5: ['oga_loop_5_0.wav', 0, 0, 'eng', 1, -17, { f0: 76 }],
  // engine B — V8 recordings (Freesound, CC0): idle, fast idle, held revs, constant fast
  engB_0: ['engB_muscle_idle.mp3', 0, 0, 'eng', 1, -17, { f0: 108 }], engB_1: ['engB_muscle_idle2.mp3', 0, 0, 'eng', 1, -17, { f0: 143 }], engB_2: ['engB_revving.mp3', 0, 0, 'eng', 1, -17, { f0: 181 }], engB_3: ['engB_constant_fast.mp3', 6.0, 10.0, 'eng', 1, -17, { f0: 211 }],
  squeal: ['tire_squeal.mp3', 6.05, 7.25, 'loop', 1, -18], roll_asphalt: ['road_interior.mp3', 10, 18, 'loop', 1, -20], roll_gravel: ['gravel_road.mp3', 14, 22, 'loop', 1, -20], roll_dirt: ['dirt_road.mp3', 2, 10, 'loop', 1, -20],
  wind: ['wind_car.mp3', 12, 22, 'loop', 1, -20], scrape: ['scrape_grind.mp3', 3.4, 6.8, 'loop', 1, -18], nitro: ['flamethrower.mp3', 2.0, 8.0, 'loop', 1, -18],
  nitro_start: ['flamethrower.mp3', 0.75, 2.0, 'shot', 1, -16], pop: ['antilag_pops.mp3', 1.38, 1.9, 'shot', 1, -16], impact_a: ['impact_collision.mp3', 0, 0, 'shot', 1, -14], impact_b: ['impact_metal.mp3', 0, 1.6, 'shot', 1, -14], click: ['ui_click.mp3', 0, 0, 'shot', 1, -20],
  amb_ocean: ['ocean_waves.mp3', 0.5, 21.5, 'loop', 1, -24], amb_gulls: ['gulls.mp3', 0.6, 7.0, 'shot', 2, -24], amb_wind: ['clifftop_wind.mp3', 20, 44, 'loop', 2, -26], amb_village: ['village_square.mp3', 1, 25, 'loop', 2, -26],
  amb_bell: ['church_bell.mp3', 10.9, 16.3, 'shot', 2, -22], amb_birds: ['forest_birds.mp3', 0.5, 24.5, 'loop', 2, -26], amb_cicadas: ['cicadas.mp3', 1, 19, 'loop', 2, -27], amb_crickets: ['crickets.mp3', 0.3, 11.8, 'loop', 2, -27],
};
const server = await startServer(5198); const browser = await chromium.launch(); const page = await browser.newPage(); await page.goto('http://localhost:5198/tools/blank.html');
fs.mkdirSync('assets/audio', { recursive: true }); const manifest = {};
for (const [name, spec] of Object.entries(SPEC)) {
  const r = await page.evaluate(async ([name, [src, t0, t1, kind, chOut, rmsDb, extra]]) => {
    const ac = new OfflineAudioContext(1, 1, 44100); const buf = await ac.decodeAudioData(await (await fetch('/dev-src/audio/' + src)).arrayBuffer()); const sr = buf.sampleRate; const nch = Math.min(chOut, buf.numberOfChannels);
    let s0 = Math.floor(t0 * sr), s1 = t1 > 0 ? Math.min(buf.length, Math.floor(t1 * sr)) : buf.length; const ref = buf.getChannelData(0);
    if (t1 === 0) { while (s0 < s1 && Math.abs(ref[s0]) < 0.004) s0++; while (s1 > s0 && Math.abs(ref[s1 - 1]) < 0.004) s1--; } // strip codec padding / silence
    let chans = []; for (let c = 0; c < chOut; c++) { const d = buf.getChannelData(Math.min(c, buf.numberOfChannels - 1)); const o = new Float32Array(s1 - s0); if (chOut === 1 && buf.numberOfChannels > 1) { const d2 = buf.getChannelData(1); for (let i = 0; i < o.length; i++) o[i] = 0.5 * (d[s0 + i] + d2[s0 + i]); } else o.set(d.subarray(s0, s1)); chans.push(o); }
    let n = chans[0].length; let note = '';
    if (kind === 'eng') { // periodic: choose the loop length whose end best matches the start, then a short linear crossfade
      const x = chans[0]; const w = Math.floor(0.03 * sr); let best = -2, L = n - w; const lo = Math.max(Math.floor(n * 0.6), n - Math.floor(0.25 * sr) - w);
      for (let l = n - w; l > lo; l -= 2) { let c = 0, e1 = 0, e2 = 0; for (let i = 0; i < w; i += 2) { c += x[i] * x[l + i]; e1 += x[i] * x[i]; e2 += x[l + i] * x[l + i]; } c /= Math.sqrt(e1 * e2 + 1e-12); if (c > best) { best = c; L = l; } }
      const o = new Float32Array(L); o.set(x.subarray(0, L)); for (let i = 0; i < w; i++) { const k = i / w; o[i] = x[i] * k + x[L + i] * (1 - k); } chans = [o]; n = L; note = 'loop match ' + best.toFixed(2);
    } else if (kind === 'loop') { const xf = Math.floor(Math.min(1.2, n / sr * 0.2) * sr); chans = chans.map(x => { const o = new Float32Array(n - xf); o.set(x.subarray(0, n - xf)); for (let i = 0; i < xf; i++) { const k = i / xf; o[i] = x[i] * Math.sin(k * Math.PI / 2) + x[n - xf + i] * Math.cos(k * Math.PI / 2); } return o; }); n -= xf; }
    else { const fi = Math.floor(0.004 * sr), fo = Math.floor(Math.min(0.25, n / sr * 0.3) * sr); for (const x of chans) { for (let i = 0; i < fi; i++) x[i] *= i / fi; for (let i = 0; i < fo; i++) x[n - 1 - i] *= i / fo; } }
    // remove DC, normalise to the target RMS with a -1.5 dBFS peak ceiling
    let rms = 0, peak = 0; for (const x of chans) { let m = 0; for (let i = 0; i < n; i++) m += x[i]; m /= n; for (let i = 0; i < n; i++) { x[i] -= m; rms += x[i] * x[i]; peak = Math.max(peak, Math.abs(x[i])); } } rms = Math.sqrt(rms / (n * chans.length));
    let g = Math.pow(10, rmsDb / 20) / (rms + 1e-9); if (peak * g > 0.84) g = 0.84 / peak;
    const bytes = new Uint8Array(44 + n * chans.length * 2); const dv = new DataView(bytes.buffer); const W = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    W(0, 'RIFF'); dv.setUint32(4, 36 + n * chans.length * 2, true); W(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, chans.length, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * chans.length * 2, true); dv.setUint16(32, chans.length * 2, true); dv.setUint16(34, 16, true); W(36, 'data'); dv.setUint32(40, n * chans.length * 2, true);
    let o = 44; for (let i = 0; i < n; i++) for (const x of chans) { dv.setInt16(o, Math.max(-32767, Math.min(32767, Math.round(x[i] * g * 32767))), true); o += 2; }
    let bin = ''; for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
    return { b64: btoa(bin), dur: +(n / sr).toFixed(3), ch: chans.length, gainDb: +(20 * Math.log10(g)).toFixed(1), note, extra };
  }, [name, spec]);
  fs.writeFileSync(`assets/audio/${name}.wav`, Buffer.from(r.b64, 'base64'));
  manifest[name] = { file: `assets/audio/${name}.wav`, source: spec[0], from: spec[1], to: spec[2] || r.dur, kind: spec[3], duration: r.dur, channels: r.ch, ...(spec[6] || {}) };
  console.log(name.padEnd(14), spec[0].padEnd(28), r.dur + 's', r.gainDb + 'dB', r.note);
}
fs.writeFileSync('assets/audio/manifest.json', JSON.stringify(manifest, null, 1));
await browser.close(); server.close();
