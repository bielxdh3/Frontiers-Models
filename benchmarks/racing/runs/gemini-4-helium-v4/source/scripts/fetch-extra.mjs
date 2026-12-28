import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const TMP = path.join(ROOT, '.tmp-assets');
const AUDIO = path.join(ROOT, 'public', 'assets', 'audio');
const FOL = path.join(ROOT, 'public', 'assets', 'foliage');

// Copy extra CC0 audio from already-downloaded zips
const audioCopies = [
  ['car_pack/Car_Engine_Loop.ogg', 'engine_b_0.ogg'],
  ['car_pack/Car_Engine_Loop_2.ogg', 'engine_b_1.ogg'],
  ['scrapes/scrape-1.ogg', 'scrape.ogg'],
];
for (const [src, dst] of audioCopies) {
  const s = path.join(TMP, src);
  if (fs.existsSync(s)) {
    fs.copyFileSync(s, path.join(AUDIO, dst));
    console.log('copied', dst);
  }
}

// Fetch LeafSet019 (needles) and LeafSet029 (green ivy) and Foliage005 (plant)
async function fetchACG(id, outName) {
  const zp = path.join(TMP, `${id}_1K-PNG.zip`);
  const ed = path.join(TMP, `${id}_1K-PNG`);
  if (!fs.existsSync(zp)) {
    const r = await fetch(`https://ambientcg.com/get?file=${id}_1K-PNG.zip`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) { console.log('fail', id, r.status); return; }
    fs.writeFileSync(zp, Buffer.from(await r.arrayBuffer()));
  }
  if (!fs.existsSync(ed)) {
    fs.mkdirSync(ed, { recursive: true });
    execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -Path '${zp}' -DestinationPath '${ed}' -Force`]);
  }
  const dest = path.join(FOL, outName);
  fs.mkdirSync(dest, { recursive: true });
  for (const f of fs.readdirSync(ed)) {
    if (/Color\.png$/i.test(f)) fs.copyFileSync(path.join(ed, f), path.join(dest, 'albedo.png'));
    if (/Opacity\.png$/i.test(f)) fs.copyFileSync(path.join(ed, f), path.join(dest, 'opacity.png'));
    if (/NormalGL\.png$/i.test(f)) fs.copyFileSync(path.join(ed, f), path.join(dest, 'normal.png'));
    if (/Roughness\.png$/i.test(f)) fs.copyFileSync(path.join(ed, f), path.join(dest, 'rough.png'));
  }
  console.log('extracted', id, '->', outName);
}

await fetchACG('LeafSet019', 'needles_green');
await fetchACG('LeafSet029', 'ivy_leaf');
await fetchACG('Foliage005', 'plant_green');

// Report public/assets total size
function dirSize(dir) {
  let total = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    total += e.isDirectory() ? dirSize(p) : fs.statSync(p).size;
  }
  return total;
}
console.log(`Total public/assets size: ${(dirSize(path.join(ROOT, 'public', 'assets')) / 1024 / 1024).toFixed(1)} MB`);
