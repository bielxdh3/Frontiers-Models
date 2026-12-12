import { chromium } from 'playwright'; import { startServer } from './serve.mjs'; import fs from 'node:fs';
const server = await startServer(5198); const browser = await chromium.launch(); const page = await browser.newPage(); await page.goto('http://localhost:5198/tools/blank.html');
for (const f of fs.readdirSync('dev-src/audio').filter(f => /eng|oga/.test(f))) {
  const r = await page.evaluate(async (f) => { const ac = new OfflineAudioContext(1, 1, 44100); const buf = await ac.decodeAudioData(await (await fetch('/dev-src/audio/' + f)).arrayBuffer()); const d = buf.getChannelData(0); const sr = buf.sampleRate; const t0 = f.includes('classic') ? 29.2 : f.includes('constant') ? 8 : 0.05; const n = Math.min(Math.floor(1.4 * sr), d.length - Math.floor(t0 * sr) - 1); const s0 = Math.floor(t0 * sr); const sp = [];
    for (let fq = 20; fq <= 600; fq += 1) { let re = 0, im = 0; const w = 2 * Math.PI * fq / sr; for (let i = 0; i < n; i += 3) { const win = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n); re += d[s0 + i] * win * Math.cos(w * i); im += d[s0 + i] * win * Math.sin(w * i); } sp.push([fq, Math.hypot(re, im)]); }
    const mx = Math.max(...sp.map(s => s[1])); const pk = []; for (let k = 2; k < sp.length - 2; k++) if (sp[k][1] > sp[k - 1][1] && sp[k][1] >= sp[k + 1][1] && sp[k][1] > sp[k - 2][1] && sp[k][1] > sp[k + 2][1] && sp[k][1] > 0.25 * mx) pk.push(sp[k][0] + ':' + (sp[k][1] / mx).toFixed(2)); let c = 0, e = 0; for (const s of sp) { c += s[0] * s[1] * s[1]; e += s[1] * s[1]; } return pk.join(' ') + '  centroid ' + (c / e).toFixed(0); }, f);
  console.log(f.padEnd(28), r);
}
await browser.close(); server.close();
