import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
const FOL = path.join(ROOT, 'public', 'assets', 'foliage');

// Remove brown fallen pine needles (we use real green conifer needles_green from LeafSet019 instead)
const oldPine = path.join(FOL, 'pine');
if (fs.existsSync(oldPine)) {
  fs.rmSync(oldPine, { recursive: true, force: true });
  console.log('Removed dried brown pine needles atlas (using green LeafSet019 instead)');
}

for (const dirName of fs.readdirSync(FOL)) {
  const dir = path.join(FOL, dirName);
  if (!fs.statSync(dir).isDirectory()) continue;
  const albedoPath = path.join(dir, 'albedo.png');
  const opacityPath = path.join(dir, 'opacity.png');
  if (!fs.existsSync(albedoPath) || !fs.existsSync(opacityPath)) continue;

  const albedo = PNG.sync.read(fs.readFileSync(albedoPath));
  const opacity = PNG.sync.read(fs.readFileSync(opacityPath));
  if (albedo.width !== opacity.width || albedo.height !== opacity.height) {
    console.warn(`Size mismatch in ${dirName}: albedo ${albedo.width}x${albedo.height} vs opacity ${opacity.width}x${opacity.height}`);
    continue;
  }
  for (let i = 0; i < albedo.width * albedo.height; i++) {
    const idx = i * 4;
    // ambientCG opacity maps are grayscale in R channel
    albedo.data[idx + 3] = opacity.data[idx];
  }
  fs.writeFileSync(albedoPath, PNG.sync.write(albedo));
  fs.unlinkSync(opacityPath);
  console.log(`Packed alpha into ${dirName}/albedo.png (${albedo.width}x${albedo.height})`);
}

// Generate ASSET-LICENSES.md from texture-licenses.json + audio-licenses.json + extra assets
const texLic = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'texture-licenses.json'), 'utf8'))
  .filter(x => !x.file.includes('foliage/pine/'));
const audLic = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'audio-licenses.json'), 'utf8'));

const extras = [
  { file: 'assets/foliage/needles_green/{albedo.png,normal.png,rough.png}', source: 'ambientCG (LeafSet019)', url: 'https://ambientcg.com/view?id=LeafSet019', license: 'CC0 1.0 Universal', usage: 'Stone pine & Mediterranean cypress evergreen needle alpha-cutout atlas (alpha packed into albedo)' },
  { file: 'assets/foliage/ivy_leaf/{albedo.png,normal.png,rough.png}', source: 'ambientCG (LeafSet029)', url: 'https://ambientcg.com/view?id=LeafSet029', license: 'CC0 1.0 Universal', usage: 'Village ivy & climbing vine alpha-cutout atlas' },
  { file: 'assets/foliage/plant_green/{albedo.png,normal.png,rough.png}', source: 'ambientCG (Foliage005)', url: 'https://ambientcg.com/view?id=Foliage005', license: 'CC0 1.0 Universal', usage: 'Coastal palm frond & agave blade alpha-cutout atlas' },
  { file: 'assets/audio/engine_b_0.ogg', source: 'OpenGameArt (Car Sound Effects Pack)', url: 'https://opengameart.org/content/car-sound-effects-pack-low-quality', license: 'CC0 1.0 Universal', usage: 'Secondary car engine loop layer A (distinct timbre)' },
  { file: 'assets/audio/engine_b_1.ogg', source: 'OpenGameArt (Car Sound Effects Pack)', url: 'https://opengameart.org/content/car-sound-effects-pack-low-quality', license: 'CC0 1.0 Universal', usage: 'Secondary car engine loop layer B (distinct timbre)' },
  { file: 'assets/audio/scrape.ogg', source: 'OpenGameArt (Scrapes)', url: 'https://opengameart.org/content/scrapes', license: 'CC0 1.0 Universal', usage: 'Metallic guardrail scrape loop' },
];

const rows = [...texLic, ...extras, ...audLic];
const md = [
  '# ASSET-LICENSES.md',
  '',
  'All 3D models (cars, cockpits, buildings, bridges, lighthouse, church, trees, rocks, props) are **100% procedurally generated in code** for this project. Zero external 3D models were downloaded.',
  '',
  'All external textures, HDRIs, foliage atlases, and audio samples below are **CC0 1.0 Universal** (Public Domain) and bundled locally under `public/assets/` for 100% offline playback.',
  '',
  '| Local File(s) | Source | Page URL | License | Usage |',
  '| --- | --- | --- | --- | --- |',
  ...rows.map(r => `| \`${r.file}\` | ${r.source} | ${r.url} | ${r.license} | ${r.usage} |`),
  '',
].join('\n');

fs.writeFileSync(path.join(ROOT, 'ASSET-LICENSES.md'), md);
console.log(`Wrote ASSET-LICENSES.md with ${rows.length} entries.`);
