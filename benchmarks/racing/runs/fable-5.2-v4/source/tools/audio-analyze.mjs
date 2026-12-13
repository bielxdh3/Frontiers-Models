// Dev helper: decode the raw CC0 recordings in a headless browser and print duration / loudness / pitch-over-time.
import { chromium } from 'playwright'; import { startServer } from './serve.mjs'; import fs from 'node:fs';
const server = await startServer(5198); const browser = await chromium.launch(); const page = await browser.newPage(); await page.goto('http://localhost:5198/tools/blank.html').catch(() => { });
const files = fs.readdirSync('dev-src/audio').filter(f => !process.argv[2] || f.includes(process.argv[2]));
for (const f of files) {
  const r = await page.evaluate(async (f) => { const ac = new OfflineAudioContext(1, 1, 44100); const buf = await ac.decodeAudioData(await (await fetch('/dev-src/audio/' + f)).arrayBuffer()); const d = buf.getChannelData(0); const sr = buf.sampleRate; const out = [];
    const step = Math.max(0.5, buf.duration / 16);
    for (let t = 0; t + 0.2 < buf.duration; t += step) { const s0 = Math.floor(t * sr), n = Math.floor(0.2 * sr); let rms = 0; for (let i = 0; i < n; i++) rms += d[s0 + i] ** 2; rms = Math.sqrt(rms / n);
      // autocorrelation pitch 20..400 Hz on a decimated signal
      const dec = 4, m = Math.floor(n / dec); const x = new Float32Array(m); for (let i = 0; i < m; i++) { let a = 0; for (let k = 0; k < dec; k++) a += d[s0 + i * dec + k]; x[i] = a / dec; } const sr2 = sr / dec; let best = 0, bl = 0; for (let lag = Math.floor(sr2 / 400); lag < Math.floor(sr2 / 20); lag++) { let c = 0, e = 0; for (let i = 0; i + lag < m; i++) { c += x[i] * x[i + lag]; e += x[i] * x[i]; } c /= (e || 1); if (c > best) { best = c; bl = lag; } }
      out.push(t.toFixed(1) + 's:' + (20 * Math.log10(rms + 1e-9)).toFixed(0) + 'dB/' + (sr2 / bl).toFixed(0) + 'Hz'); }
    return { dur: +buf.duration.toFixed(2), ch: buf.numberOfChannels, sr, out: out.join(' ') }; }, f).catch(e => ({ err: e.message }));
  console.log(f, JSON.stringify(r));
}
await browser.close(); server.close();
