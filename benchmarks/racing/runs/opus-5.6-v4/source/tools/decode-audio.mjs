// Decodes cached recordings to 44.1 kHz float PCM with Chrome's own decoder (no external codecs needed).
// Output: .asset-cache/pcm/<id>.f32 (interleaved) + index.json { id: {channels, frames} }
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
const SRC = '.asset-cache/audio', OUT = '.asset-cache/pcm'; fs.mkdirSync(OUT, { recursive: true });
const idxFile = path.join(OUT, 'index.json'), idx = fs.existsSync(idxFile) ? JSON.parse(fs.readFileSync(idxFile, 'utf8')) : {};
const files = fs.readdirSync(SRC).filter(f => f.endsWith('.ogg') && !idx[f.slice(0, -4)]);
const srv = http.createServer((q, r) => {
  if (q.method === 'POST') { const parts = []; q.on('data', d => parts.push(d)); q.on('end', () => { const u = new URL(q.url, 'http://x'); const id = u.searchParams.get('id'); fs.writeFileSync(path.join(OUT, id + '.f32'), Buffer.concat(parts)); idx[id] = { channels: +u.searchParams.get('ch'), frames: +u.searchParams.get('n') }; r.end('ok'); }); return; }
  if (q.url === '/') { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><title>decode</title>'); return; }
  const f = path.join(SRC, path.basename(q.url)); if (!fs.existsSync(f)) { r.statusCode = 404; r.end(); return; }
  r.end(fs.readFileSync(f));
}).listen(0);
const base = `http://127.0.0.1:${srv.address().port}`;
const b = await chromium.launch({ channel: 'chrome', headless: true }); const p = await b.newPage(); await p.goto(base + '/');
for (const f of files) {
  const r = await p.evaluate(async (f) => { try { const a = await (await fetch('/' + f)).arrayBuffer(); const c = new OfflineAudioContext(1, 1, 44100); const d = await c.decodeAudioData(a); const ch = Math.min(2, d.numberOfChannels), n = d.length, o = new Float32Array(n * ch); for (let k = 0; k < ch; k++) { const s = d.getChannelData(k); for (let i = 0; i < n; i++) o[i * ch + k] = s[i]; } await fetch(`/?id=${f.slice(0, -4)}&ch=${ch}&n=${n}`, { method: 'POST', body: o.buffer }); return 'ok'; } catch (e) { return String(e); } }, f);
  if (r !== 'ok') { console.error(f, r); process.exitCode = 1; }
}
await b.close(); srv.close(); fs.writeFileSync(idxFile, JSON.stringify(idx)); console.log(`decoded ${files.length}, total ${Object.keys(idx).length}`);
