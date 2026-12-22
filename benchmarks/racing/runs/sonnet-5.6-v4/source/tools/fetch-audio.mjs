// Downloads CC0 source recordings (Freesound previews and one OpenGameArt pack),
// verifying the CC0 mark on each sound page, and records provenance.
//   node tools/fetch-audio.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tools/audio-src');
const UA = { 'User-Agent': 'racing-bench-asset-fetch/1.0' };

export const FREESOUND = [
  // engines
  ['183654', 'flat-four dyno pull and coast-down (car B bands)'],
  ['181460', 'four-cylinder rev holds (car B bands)'],
  ['865228', 'four-cylinder idle and rev hold (car B)'],
  ['874840', 'four-cylinder exhaust idle (car B idle)'],
  ['177184', 'V8 dyno idle and pulls (car A bands)'],
  ['797835', 'anti-lag exhaust crackle'],
  // boost
  ['404333', 'nitro ignition'],
  ['269108', 'pressurised gas hiss (nitro sustain)'],
  // tyres and surfaces
  ['71738', 'tyre squeal'],
  ['71739', 'tyre squeal'],
  ['487827', 'rolling on gravel'],
  ['521272', 'rolling on dirt road'],
  ['62652', 'rumble strip (kerbs)'],
  ['411882', 'wind rush in a moving car'],
  // contact
  ['237375', 'car crash impact'],
  ['332058', 'collision hit'],
  ['332056', 'short collision hit'],
  ['534852', 'metal scrape'],
  // ambience
  ['341854', 'surf on a beach'],
  ['511905', 'seagulls'],
  ['659004', 'wind on an ocean shore'],
  ['861594', 'people talking in a southern Italian square'],
  ['711025', 'church bells in Rome'],
  ['474342', 'forest birds'],
  ['272169', 'cicadas'],
  ['479041', 'night crickets near a beach']
];

export const OGA = Array.from({ length: 6 }, (_, i) => ({
  file: `oga_loop${i}.wav`,
  url: `https://opengameart.org/sites/default/files/loop_${i === 0 ? '0' : `${i}_0`}.wav`,
  page: 'https://opengameart.org/content/racing-car-engine-sound-loops',
  use: 'engine loop band (car A)'
}));

// menu music (CC0 on its OpenGameArt page)
export const MUSIC = {
  file: 'oga_midnight_cruiser.mp3',
  url: 'https://opengameart.org/sites/default/files/midnight_cruiser_0.mp3',
  page: 'https://opengameart.org/content/midnight-cruiser',
  title: 'Midnight Cruiser',
  author: 'Zane Little Music',
  use: 'menu and results music'
};

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

async function get(url, as = 'buffer') {
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      if (as === 'text') return { text: await r.text(), url: r.url };
      return Buffer.from(await r.arrayBuffer());
    } catch (err) {
      if (attempt >= 4) throw err;
      await new Promise((res) => setTimeout(res, 2000 * attempt));
    }
  }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const manifestPath = path.join(OUT, 'sources.json');
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
  for (const [id, use] of FREESOUND) {
    const file = `fs_${id}.mp3`;
    if (fs.existsSync(path.join(OUT, file)) && manifest[file]) continue;
    const { text, url } = await get(`https://freesound.org/s/${id}/`, 'text');
    if (!/creativecommons\.org\/publicdomain\/zero/.test(text)) throw new Error(`${id}: page does not show CC0`);
    const preview = (text.match(/data-mp3="([^"]+)"/) || [])[1];
    if (!preview) throw new Error(`${id}: no preview URL`);
    const title = (text.match(/<meta property="og:audio:title" content="([^"]*)"/) || text.match(/<title>\s*([^<]*?)\s*<\/title>/) || [])[1] || id;
    const author = (url.match(/people\/([^/]+)\//) || [])[1] || 'unknown';
    const buf = await get(preview.replace('-lq.mp3', '-hq.mp3'));
    fs.writeFileSync(path.join(OUT, file), buf);
    manifest[file] = { source: 'Freesound', id, title: title.replace(/^Freesound - /, ''), author: decodeURIComponent(author), license: 'CC0 1.0', page: url, file: 'HQ preview MP3', use, bytes: buf.length, sha256: sha256(buf) };
    console.log('got', id, manifest[file].author, manifest[file].title);
    await new Promise((res) => setTimeout(res, 800));
  }
  for (const item of OGA) {
    if (fs.existsSync(path.join(OUT, item.file)) && manifest[item.file]) continue;
    const buf = await get(item.url);
    fs.writeFileSync(path.join(OUT, item.file), buf);
    manifest[item.file] = { source: 'OpenGameArt', title: 'racing car engine sound loops', license: 'CC0 1.0', page: item.page, use: item.use, bytes: buf.length, sha256: sha256(buf) };
    console.log('got', item.file);
  }
  if (!fs.existsSync(path.join(OUT, MUSIC.file)) || !manifest[MUSIC.file]) {
    const { text } = await get(MUSIC.page, 'text');
    if (!/creativecommons\.org\/publicdomain\/zero/.test(text)) throw new Error('music page does not show CC0');
    const buf = await get(MUSIC.url);
    fs.writeFileSync(path.join(OUT, MUSIC.file), buf);
    manifest[MUSIC.file] = { source: 'OpenGameArt', title: MUSIC.title, author: MUSIC.author, license: 'CC0 1.0', page: MUSIC.page, use: MUSIC.use, bytes: buf.length, sha256: sha256(buf) };
    console.log('got', MUSIC.file);
  }
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(Object.keys(manifest).length, 'audio sources recorded');
}

main().catch((e) => { console.error(e); process.exit(1); });
