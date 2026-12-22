// Downloads the CC0 source files listed in assets.manifest.mjs into .asset-cache/ (not shipped).
// Only needed to rebuild the compressed textures; the game itself ships with everything bundled.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { PBR, TERRAIN_LAYERS, FOLIAGE, HDRI } from './assets.manifest.mjs';

const CACHE = path.resolve('.asset-cache');
const H = { headers: { 'User-Agent': 'racing-bench-asset-tool/1.0' } };
fs.mkdirSync(CACHE, { recursive: true });

async function download(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return false;
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await fetch(url, H);
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
      return true;
    } catch (e) { if (attempt >= 3) throw e; await new Promise(r => setTimeout(r, 1500 * (attempt + 1))); }
  }
}
async function phFiles(slug) {
  const f = path.join(CACHE, 'meta', slug + '.json');
  await download('https://api.polyhaven.com/files/' + slug, f);
  return JSON.parse(fs.readFileSync(f));
}
/** Minimal zip reader (stored + deflate) so no extra dependency is needed. */
export function unzip(buf, wanted, outDir) {
  let e = buf.length - 22; while (buf.readUInt32LE(e) !== 0x06054b50) e--;
  let p = buf.readUInt32LE(e + 16); const n = buf.readUInt16LE(e + 10); const out = [];
  for (let i = 0; i < n; i++) {
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28);
    const xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = path.basename(buf.toString('utf8', p + 46, p + 46 + nl));
    if (name && wanted.test(name)) {
      const s = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28);
      const raw = buf.subarray(s, s + csize);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, name), method === 8 ? zlib.inflateRawSync(raw) : raw); out.push(name);
    }
    p += 46 + nl + xl + cl;
  }
  return out;
}
async function pool(items, n, fn) { const q = [...items]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); }

const jobs = [];
for (const [name, d] of Object.entries(PBR)) jobs.push(async () => {
  const j = await phFiles(d.ph), r = d.res >= 2048 ? '2k' : '1k';
  for (const m of ['Diffuse', 'nor_gl', 'arm']) await download(j[m][r].jpg.url, path.join(CACHE, 'pbr', `${name}_${m}.jpg`));
});
for (const d of TERRAIN_LAYERS) jobs.push(async () => {
  const j = await phFiles(d.ph);
  for (const m of ['Diffuse', 'nor_gl', 'arm', 'Displacement']) await download(j[m]['1k'].jpg.url, path.join(CACHE, 'terrain', `${d.name}_${m}.jpg`));
});
for (const [name, d] of Object.entries(FOLIAGE)) jobs.push(async () => {
  const dir = path.join(CACHE, 'foliage', name), zip = path.join(CACHE, 'foliage', name + '.zip');
  await download(`https://ambientcg.com/get?file=${d.acg}_2K-PNG.zip`, zip);
  if (!fs.existsSync(dir)) unzip(fs.readFileSync(zip), /_(Color|Opacity|NormalGL)\.png$/i, dir);
});
for (const [name, d] of Object.entries(HDRI)) jobs.push(async () => {
  const j = await phFiles(d.ph);
  await download(j.hdri['8k'].hdr.url, path.join(CACHE, 'hdri', name + '_8k.hdr'));
});
let done = 0;
await pool(jobs, 8, async (j) => { await j(); process.stdout.write(`\r${++done}/${jobs.length} asset groups`); });
console.log('\nfetch complete');
