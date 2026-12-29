import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const ASSETS = path.join(ROOT, 'public', 'assets');
const HDRI_DIR = path.join(ASSETS, 'hdri');
const TEX_DIR = path.join(ASSETS, 'textures');
const FOL_DIR = path.join(ASSETS, 'foliage');
const AUDIO_DIR = path.join(ASSETS, 'audio');
const TMP_DIR = path.join(ROOT, '.tmp-assets');

for (const d of [HDRI_DIR, TEX_DIR, FOL_DIR, AUDIO_DIR, TMP_DIR]) {
  fs.mkdirSync(d, { recursive: true });
}

const licenses = [];

async function downloadFile(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) {
    return;
  }
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 CostaAureliaAssetFetcher/1.0' } });
      if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
      const buf = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(dest, buf);
      console.log(`  downloaded ${path.relative(ROOT, dest)} (${(buf.length / 1024).toFixed(0)} KB)`);
      return;
    } catch (e) {
      if (i === 3) throw e;
      await new Promise(res => setTimeout(res, 800 * (i + 1)));
    }
  }
}

async function fetchJson(url) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 CostaAureliaAssetFetcher/1.0' } });
      if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
      return await r.json();
    } catch (e) {
      if (i === 3) throw e;
      await new Promise(res => setTimeout(res, 800 * (i + 1)));
    }
  }
}

function unzipFile(zipPath, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  execFileSync('powershell', [
    '-NoProfile', '-Command',
    `Expand-Archive -Path '${zipPath.replace(/'/g, "''")}' -DestinationPath '${outDir.replace(/'/g, "''")}' -Force`
  ], { stdio: 'pipe' });
}

// 1. Poly Haven HDRIs (2K HDR)
const HDRIS = [
  { id: 'qwantani_sunset_puresky', out: 'golden_hour.hdr', note: 'Golden Hour clear low sunset sky & IBL' },
  { id: 'rogland_moonlit_night', out: 'night.hdr', note: 'Night moonlit starry sky & IBL' },
];

for (const h of HDRIS) {
  console.log(`HDRI: ${h.id}`);
  const files = await fetchJson(`https://api.polyhaven.com/files/${h.id}`);
  const entry = files.hdri['2k'].hdr;
  await downloadFile(entry.url, path.join(HDRI_DIR, h.out));
  licenses.push({
    file: `assets/hdri/${h.out}`,
    source: `Poly Haven (${h.id})`,
    url: `https://polyhaven.com/a/${h.id}`,
    license: 'CC0 1.0 Universal',
    usage: h.note,
  });
}

// 2. Poly Haven Scanned PBR Textures
const PH_TEX = [
  { id: 'asphalt_02', out: 'asphalt', res: '2k', note: 'Primary road asphalt (2048x2048)' },
  { id: 'coast_sand_01', out: 'sand', res: '1k', note: 'Beach sand, dunes, and road-edge sand drifts' },
  { id: 'cliff_side', out: 'cliff', res: '1k', note: 'Z2 coastal cliff limestone (triplanar mapped)' },
  { id: 'rock_boulder_dry', out: 'rock', res: '1k', note: 'Coastal rocks and boulders' },
  { id: 'painted_plaster_wall', out: 'plaster_cream', res: '1k', note: 'Village weathered painted plaster' },
  { id: 'damaged_plaster', out: 'plaster_weathered', res: '1k', note: 'Village aged plaster variation' },
  { id: 'stone_wall_04', out: 'stone_wall', res: '1k', note: 'Village stone facades, seaside walls, bridge masonry' },
  { id: 'clay_roof_tiles_02', out: 'roof_tile', res: '1k', note: 'Mediterranean terracotta roof tiles' },
  { id: 'cobblestone_02', out: 'cobblestone', res: '1k', note: 'Village sidewalks, curbs, plaza, and side alleys' },
  { id: 'aerial_grass_rock', out: 'terrain_grass', res: '1k', note: 'Mediterranean hillside grass & rock ground' },
  { id: 'forest_leaves_02', out: 'forest_floor', res: '1k', note: 'Z4 woods floor & pine-needle/dirt shoulder' },
  { id: 'bark_brown_01', out: 'bark', res: '1k', note: 'Olive, pine, and cypress bark' },
  { id: 'pine_bark', out: 'pine_bark', res: '1k', note: 'Stone pine & coastal palm trunk bark' },
  { id: 'brown_planks_04', out: 'wood', res: '1k', note: 'Doors, shutters, beach fences, benches' },
];

for (const t of PH_TEX) {
  console.log(`PH Texture: ${t.id} (${t.res})`);
  const outDir = path.join(TEX_DIR, t.out);
  fs.mkdirSync(outDir, { recursive: true });
  const files = await fetchJson(`https://api.polyhaven.com/files/${t.id}`);
  const maps = [
    ['Diffuse', 'albedo.jpg'],
    ['nor_gl', 'normal.jpg'],
    ['Rough', 'rough.jpg'],
    ['AO', 'ao.jpg'],
  ];
  const downloaded = [];
  for (const [key, fname] of maps) {
    const f = files[key]?.[t.res]?.jpg;
    if (!f) continue;
    await downloadFile(f.url, path.join(outDir, fname));
    downloaded.push(fname);
  }
  licenses.push({
    file: `assets/textures/${t.out}/{${downloaded.join(',')}}`,
    source: `Poly Haven (${t.id})`,
    url: `https://polyhaven.com/a/${t.id}`,
    license: 'CC0 1.0 Universal',
    usage: t.note,
  });
}

// 3. ambientCG scanned Rubber tire tread + alpha-cutout botanical Foliage Atlases
const ACG_ASSETS = [
  { id: 'Rubber004', attr: '1K-JPG', target: path.join(TEX_DIR, 'rubber'), note: 'Car tire rubber PBR texture' },
  { id: 'PineNeedles001', attr: '1K-PNG', target: path.join(FOL_DIR, 'pine'), note: 'Stone pine & cypress needle alpha-cutout atlas' },
  { id: 'LeafSet005', attr: '1K-PNG', target: path.join(FOL_DIR, 'branch_leaf'), note: 'Mediterranean tree branch & leaf alpha-cutout atlas' },
  { id: 'LeafSet024', attr: '1K-PNG', target: path.join(FOL_DIR, 'olive_leaf'), note: 'Bright green olive/maquis leaf alpha-cutout atlas' },
  { id: 'LeafSet022', attr: '1K-PNG', target: path.join(FOL_DIR, 'shrub_leaf'), note: 'Dense shrub foliage alpha-cutout atlas' },
  { id: 'Foliage001', attr: '1K-PNG', target: path.join(FOL_DIR, 'grass_tuft'), note: 'Coastal grass clump alpha-cutout atlas' },
  { id: 'Foliage006', attr: '1K-PNG', target: path.join(FOL_DIR, 'palm_frond'), note: 'Long narrow frond/blade alpha-cutout atlas (coastal palm & beach grass)' },
  { id: 'Foliage003', attr: '1K-PNG', target: path.join(FOL_DIR, 'maquis'), note: 'Coastal weed/maquis groundcover alpha-cutout atlas' },
];

for (const a of ACG_ASSETS) {
  console.log(`ambientCG: ${a.id} (${a.attr})`);
  const zipPath = path.join(TMP_DIR, `${a.id}_${a.attr}.zip`);
  const extractDir = path.join(TMP_DIR, `${a.id}_${a.attr}`);
  const dlUrl = `https://ambientcg.com/get?file=${a.id}_${a.attr}.zip`;
  await downloadFile(dlUrl, zipPath);
  if (!fs.existsSync(extractDir)) {
    unzipFile(zipPath, extractDir);
  }
  fs.mkdirSync(a.target, { recursive: true });
  const files = fs.readdirSync(extractDir);
  const copyMap = [
    [/Color\.(png|jpg)$/i, 'albedo'],
    [/NormalGL\.(png|jpg)$/i, 'normal'],
    [/Roughness\.(png|jpg)$/i, 'rough'],
    [/Opacity\.(png|jpg)$/i, 'opacity'],
    [/AmbientOcclusion\.(png|jpg)$/i, 'ao'],
  ];
  const saved = [];
  for (const [rx, outBase] of copyMap) {
    const match = files.find(f => rx.test(f));
    if (!match) continue;
    const ext = path.extname(match).toLowerCase();
    const outName = `${outBase}${ext}`;
    fs.copyFileSync(path.join(extractDir, match), path.join(a.target, outName));
    saved.push(outName);
  }
  licenses.push({
    file: `${path.relative(path.join(ROOT, 'public'), a.target).replace(/\\/g, '/')}/{${saved.join(',')}}`,
    source: `ambientCG (${a.id})`,
    url: `https://ambientcg.com/view?id=${a.id}`,
    license: 'CC0 1.0 Universal',
    usage: a.note,
  });
}

fs.writeFileSync(path.join(ROOT, 'scripts', 'texture-licenses.json'), JSON.stringify(licenses, null, 2));
console.log('DONE fetching HDRIs, PBR textures, and Foliage Atlases!');
