import { chromium } from 'playwright'; import { startServer } from './serve.mjs'; import fs from 'node:fs';
const server = await startServer(5198); const browser = await chromium.launch(); const page = await browser.newPage(); await page.goto('http://localhost:5198/tools/blank.html');
for (const f of fs.readdirSync('dev-src/audio').filter(f => /eng|oga/.test(f))) {
  const r = await page.evaluate(async (f) => { const ac = new OfflineAudioContext(1, 1, 44100); const buf = await ac.decodeAudioData(await (await fetch('/dev-src/audio/' + f)).arrayBuffer()); const d = buf.getChannelData(0); const sr = buf.sampleRate; const res = [];
    for (const t0 of [0.1, 0.4, 0.7].map(k => k * Math.max(0, buf.duration - 0.6))) { const dec = 6, sr2 = sr / dec; const m = Math.min(Math.floor(0.5 * sr2), Math.floor((buf.duration - t0) * sr2) - 1); const x = new Float32Array(m); const s0 = Math.floor(t0 * sr); for (let i = 0; i < m; i++) { let a = 0; for (let k = 0; k < dec; k++) a += d[s0 + i * dec + k]; x[i] = a / dec; }
      const cs = []; for (let lag = Math.floor(sr2 / 500); lag < Math.floor(sr2 / 12); lag++) { let c = 0, e1 = 0, e2 = 0; for (let i = 0; i + lag < m; i++) { c += x[i] * x[i + lag]; e1 += x[i] * x[i]; e2 += x[i + lag] * x[i + lag]; } cs.push([lag, c / Math.sqrt(e1 * e2 + 1e-12)]); }
      const mx = Math.max(...cs.map(c => c[1])); const pk = []; for (let k = 1; k < cs.length - 1; k++) if (cs[k][1] > cs[k - 1][1] && cs[k][1] >= cs[k + 1][1] && cs[k][1] > 0.55 * mx) pk.push((sr2 / cs[k][0]).toFixed(0) + 'Hz(' + cs[k][1].toFixed(2) + ')'); res.push(pk.slice(0, 6).join(' ')); }
    // spectral centroid
    return res; }, f);
  console.log(f + '\n  ' + r.join('\n  '));
}
await browser.close(); server.close();
