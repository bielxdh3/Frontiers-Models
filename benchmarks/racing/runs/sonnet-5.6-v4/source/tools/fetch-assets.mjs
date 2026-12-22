// Downloads every external CC0 asset the game uses and records provenance.
// Sources are limited to the ones the spec allows: polyhaven.com and ambientcg.com.
//   node tools/fetch-assets.mjs --list   (dry run: print files, sources and sizes)
//   node tools/fetch-assets.mjs          (download what is missing)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { unzip } from './lib/zip.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UA = { 'User-Agent': 'racing-bench-asset-fetch/1.0' };
const LIST_ONLY = process.argv.includes('--list');

// [polyhaven id, resolution, used for]
export const PH_TEXTURES = [
  ['asphalt_04', '2k', 'road surface'],
  ['asphalt_02', '1k', 'road repairs / cracks'],
  ['sand_01', '2k', 'dry beach sand'],
  ['coast_sand_01', '1k', 'wet / pebbly shoreline'],
  ['gravelly_sand', '1k', 'cliffside gravel verge'],
  ['cliff_side', '2k', 'sea cliffs (triplanar)'],
  ['rock_face_03', '1k', 'rock walls and boulders'],
  ['seaside_rock', '1k', 'sea rocks'],
  ['white_plaster_02', '1k', 'house plaster'],
  ['painted_plaster_wall', '1k', 'house plaster'],
  ['red_plaster_weathered', '1k', 'house plaster'],
  ['plastered_wall_04', '1k', 'house plaster'],
  ['clay_roof_tiles_02', '1k', 'terracotta roofs'],
  ['ceramic_roof_01', '1k', 'weathered roofs'],
  ['stone_wall', '2k', 'village stone walls and plinths'],
  ['rustic_stone_wall_02', '1k', 'retaining walls and parapets'],
  ['pavement_02', '2k', 'village sidewalks'],
  ['cobblestone_floor_04', '1k', 'plaza and side streets'],
  ['weathered_brown_planks', '1k', 'doors and shutters'],
  ['old_planks_02', '1k', 'fences and decks'],
  ['pine_bark', '1k', 'stone pine trunks'],
  ['bark_brown_02', '1k', 'olive trunks'],
  ['palm_tree_bark', '1k', 'palm trunks'],
  ['forrest_ground_01', '2k', 'woodland ground'],
  ['sparse_grass', '1k', 'hillside grass'],
  ['aerial_grass_rock', '1k', 'distant terrain'],
  ['concrete_wall_003', '1k', 'bridge and barriers'],
  ['concrete_floor_worn_001', '1k', 'curbs and footings']
];

// [ambientCG id, attribute, used for]
export const ACG_ASSETS = [
  ['LeafSet019', '1K-PNG', 'cypress and juniper sprigs'],
  ['LeafSet013', '1K-PNG', 'olive leaves'],
  ['LeafSet022', '1K-PNG', 'olive leaves'],
  ['LeafSet002', '1K-PNG', 'maquis shrubs'],
  ['LeafSet024', '1K-PNG', 'broadleaf trees and shrubs'],
  ['LeafSet017', '1K-PNG', 'ivy on walls'],
  ['PineNeedles001', '1K-PNG', 'stone pine needles'],
  ['Foliage001', '1K-PNG', 'grass tufts and palm leaflets'],
  ['Foliage006', '1K-PNG', 'grass tufts'],
  ['Foliage008', '1K-PNG', 'palm fronds'],
  ['Foliage002', '1K-PNG', 'dry coastal grass'],
  ['Foliage003', '1K-PNG', 'dry coastal grass'],
  ['ScatteredLeaves004', '1K-PNG', 'ground litter decals'],
  ['Metal041A', '1K-JPG', 'guardrails'],
  ['Rubber004', '1K-JPG', 'tires'],
  ['PaintedMetal004', '1K-JPG', 'signs, barrels, poles'],
  ['Fabric082A', '1K-JPG', 'flags and laundry']
];

export const PH_HDRIS = [
  ['qwantani_sunset_puresky', '4k', 'golden hour sky and IBL'],
  ['kloppenheim_02_puresky', '2k', 'moonlit night sky and IBL']
];

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

async function getJson(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

async function getBuffer(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (err) {
      if (attempt >= 4) throw err;
      await new Promise((res) => setTimeout(res, 1500 * attempt));
    }
  }
}

async function plan() {
  const items = [];
  for (const [id, res, use] of PH_TEXTURES) {
    const files = await getJson(`https://api.polyhaven.com/files/${id}`);
    for (const [key, out] of [['Diffuse', 'diff'], ['nor_gl', 'nor'], ['arm', 'arm']]) {
      const entry = files[key]?.[res]?.jpg;
      if (!entry) throw new Error(`${id} has no ${key} ${res}`);
      items.push({ source: 'Poly Haven', id, use, url: entry.url, bytes: entry.size, out: `assets/textures/${id}_${out}.jpg`, page: `https://polyhaven.com/a/${id}` });
    }
  }
  for (const [id, res, use] of PH_HDRIS) {
    const files = await getJson(`https://api.polyhaven.com/files/${id}`);
    const entry = files.hdri?.[res]?.hdr;
    if (!entry) throw new Error(`${id} has no hdr ${res}`);
    items.push({ source: 'Poly Haven', id, use, url: entry.url, bytes: entry.size, out: `assets/hdri/${id}.hdr`, page: `https://polyhaven.com/a/${id}` });
  }
  const ids = ACG_ASSETS.map((a) => a[0]).join(',');
  const info = await getJson(`https://ambientcg.com/api/v2/full_json?id=${ids}&include=downloadData&limit=100`);
  for (const [id, attr, use] of ACG_ASSETS) {
    const asset = info.foundAssets.find((a) => a.assetId === id);
    const downloads = asset?.downloadFolders?.default?.downloadFiletypeCategories?.zip?.downloads ?? [];
    const d = downloads.find((x) => x.attribute === attr);
    if (!d) throw new Error(`${id} has no ${attr} zip (has ${downloads.map((x) => x.attribute).join(' ')})`);
    items.push({ source: 'ambientCG', id, use, url: d.fullDownloadPath, bytes: d.size, out: `assets/_acg/${id}.zip`, unpack: `assets/_acg/${id}`, page: `https://ambientcg.com/view?id=${id}` });
  }
  return items;
}

async function main() {
  const items = await plan();
  const total = items.reduce((s, i) => s + i.bytes, 0);
  console.log(`${items.length} files, ${(total / 1048576).toFixed(1)} MB total`);
  if (LIST_ONLY) {
    for (const i of items) console.log(`${i.source.padEnd(10)} ${path.basename(i.out).padEnd(36)} ${(i.bytes / 1048576).toFixed(1).padStart(6)} MB  ${i.url}`);
    return;
  }
  const manifestPath = path.join(ROOT, 'assets/manifest.json');
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
  let done = 0;
  const queue = [...items];
  const worker = async () => {
    while (queue.length) {
      const item = queue.shift();
      const target = path.join(ROOT, item.out);
      const have = item.unpack ? fs.existsSync(path.join(ROOT, item.unpack)) : fs.existsSync(target);
      if (!have) {
        const buf = await getBuffer(item.url);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        if (item.unpack) {
          const dir = path.join(ROOT, item.unpack);
          fs.mkdirSync(dir, { recursive: true });
          for (const [name, data] of unzip(buf)) {
            if (/\.(png|jpg)$/i.test(name)) fs.writeFileSync(path.join(dir, path.basename(name)), data);
          }
        } else {
          fs.writeFileSync(target, buf);
        }
        manifest[item.out] = { source: item.source, id: item.id, use: item.use, license: 'CC0 1.0', url: item.url, page: item.page, bytes: buf.length, sha256: sha256(buf) };
      }
      done++;
      if (done % 15 === 0) console.log(`  ${done}/${items.length}`);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log('manifest written:', Object.keys(manifest).length, 'entries');
}

main().catch((e) => { console.error(e); process.exit(1); });
