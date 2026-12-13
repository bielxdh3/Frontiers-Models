// Development-time asset fetcher (NOT needed at runtime: every file it downloads is committed under assets/).
// Sources: Poly Haven (CC0) textures + HDRIs, ambientCG (CC0) alpha-cutout foliage atlases.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const TEX = { // polyhaven id -> resolution
  asphalt_04: '2k', asphalt_02: '2k', coast_sand_01: '2k', coast_sand_rocks_02: '2k', rock_face_03: '2k', seaside_rock: '2k',
  rocky_terrain_02: '2k', sparse_grass: '2k', forest_ground_04: '2k', gravel_floor_02: '2k',
  white_rough_plaster: '1k', yellow_plaster: '1k', painted_plaster_wall: '1k', worn_plaster_wall: '1k', plastered_stone_wall: '1k',
  red_plaster_weathered: '1k', blue_plaster_weathered: '1k', stone_wall_04: '2k', stone_brick_wall_001: '2k',
  clay_roof_tiles_02: '2k', stone_tiles_02: '2k', cobblestone_floor_04: '2k', concrete_wall_008: '1k',
  weathered_planks: '1k', rough_pine_door: '1k', wood_shutter: '1k', pine_bark: '1k', palm_tree_bark: '1k', bark_brown_02: '1k',
  metal_plate: '1k', rusty_metal_02: '1k', fabric_pattern_07: '1k', leather_white: '1k', rubberized_track: '1k', clay_plaster: '1k',
};
const HDRI = { qwantani_sunset_puresky: '4k', qwantani_moonrise_puresky: '4k' };
const ACG = ['PineNeedles001', 'LeafSet019', 'LeafSet005', 'LeafSet024', 'LeafSet026', 'Foliage001', 'Foliage003', 'Foliage006', 'AsphaltDamageSet001'];
async function dl(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) return false;
  const r = await fetch(url, { headers: { 'User-Agent': 'asset-fetcher' } });
  if (!r.ok) throw new Error(url + ' -> ' + r.status);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
  return true;
}
const manifest = [];
for (const [id, res] of Object.entries(TEX)) {
  const j = await (await fetch('https://api.polyhaven.com/files/' + id)).json();
  for (const [key, suffix] of [['Diffuse', 'diff'], ['nor_gl', 'nor'], ['arm', 'arm']]) {
    const f = j[key]?.[res]?.jpg; if (!f) { console.log('missing', id, key); continue; }
    const dest = path.join(root, 'assets/tex', `${id}_${suffix}.jpg`);
    await dl(f.url, dest); manifest.push({ id, kind: 'texture', map: suffix, res, url: f.url, file: path.relative(root, dest).replace(/\\/g, '/') });
  }
  console.log('tex', id);
}
for (const [id, res] of Object.entries(HDRI)) {
  const j = await (await fetch('https://api.polyhaven.com/files/' + id)).json();
  const f = j.hdri[res].hdr; const dest = path.join(root, 'assets/hdri', `${id}.hdr`);
  await dl(f.url, dest); manifest.push({ id, kind: 'hdri', res, url: f.url, file: path.relative(root, dest).replace(/\\/g, '/') });
  console.log('hdri', id);
}
for (const id of ACG) {
  const url = `https://ambientcg.com/get?file=${id}_2K-JPG.zip`;
  const dir = path.join(root, 'assets/foliage', id);
  if (!fs.existsSync(dir)) {
    const zip = path.join(root, 'assets/foliage', id + '.zip');
    await dl(url, zip); fs.mkdirSync(dir, { recursive: true });
    execSync(`unzip -o -q "${zip}" -d "${dir}"`); fs.unlinkSync(zip);
  }
  manifest.push({ id, kind: 'atlas', res: '2k', url, file: 'assets/foliage/' + id });
  console.log('acg', id, fs.readdirSync(dir).join(' '));
}
fs.writeFileSync(path.join(root, 'assets/fetch-manifest.json'), JSON.stringify(manifest, null, 1));
