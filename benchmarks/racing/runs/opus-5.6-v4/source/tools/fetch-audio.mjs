// Downloads the CC0 recordings listed in audio.manifest.mjs into .asset-cache/audio.
// The licence is read from each sound's own page and the download is refused unless it is Creative Commons 0.
import fs from 'node:fs';
import path from 'node:path';
import { FREESOUND } from './audio.manifest.mjs';

const DIR = '.asset-cache/audio', META = path.join(DIR, 'meta.json');
const UA = { headers: { 'User-Agent': 'racing-bench-asset-tool/1.0' } };
fs.mkdirSync(DIR, { recursive: true });
const meta = fs.existsSync(META) ? JSON.parse(fs.readFileSync(META, 'utf8')) : {};
const get = async (u, n = 4) => { for (let i = 0; ; i++) { try { const r = await fetch(u, UA); if (r.ok) return r; if (r.status === 404 || i >= n) throw new Error(`HTTP ${r.status} ${u}`); } catch (e) { if (i >= n || /HTTP 404/.test(e.message)) throw e; } await new Promise(s => setTimeout(s, 800 * (i + 1))); } };

const ids = [...new Set(Object.values(FREESOUND).flatMap(s => [].concat(s.id)))]; const queue = [...ids]; let ok = 0; const bad = [];
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let id; (id = queue.shift());) {
    const file = path.join(DIR, `${id}.ogg`); if (fs.existsSync(file) && meta[id]?.license === 'CC0') { ok++; continue; }
    try {
      const html = await (await get(`https://freesound.org/s/${id}/`)).text();
      const cc0 = /publicdomain\/zero\/1\.0/.test(html) && /Creative Commons 0/i.test(html);
      const g = k => (new RegExp(`data-${k}="([^"]*)"`).exec(html) || [])[1] || '';
      const user = (/property="og:audio:artist" content="([^"]+)"/.exec(html) || /href="\/people\/([^/"]+)\/sounds\//.exec(html) || [])[1] || '';
      const own = html.slice(html.indexOf(`data-sound-id="${id}"`)); const ogg = (/data-ogg="([^"]*)"/.exec(own) || [])[1];
      if (!cc0) { bad.push(`${id}: licence is not CC0`); continue; }
      const b = Buffer.from(await (await get(ogg.replace('-lq.ogg', '-hq.ogg'))).arrayBuffer()); fs.writeFileSync(file, b);
      meta[id] = { title: ((/data-title="([^"]*)"/.exec(own) || [])[1] || g('title')).trim(), author: decodeURIComponent(user), url: `https://freesound.org/s/${id}/`, license: 'CC0', bytes: b.length }; ok++;
    } catch (e) { bad.push(`${id}: ${e.message}`); }
  }
}));
fs.writeFileSync(META, JSON.stringify(meta, null, 1));
console.log(`${ok}/${ids.length} recordings ready`); if (bad.length) { console.error(bad.join('\n')); process.exitCode = 1; }
