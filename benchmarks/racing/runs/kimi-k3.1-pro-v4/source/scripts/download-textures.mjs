import { mkdir, writeFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const specs = {
  asphalt: ['asphalt_02', '2k'], sand: ['aerial_beach_01', '1k'], driftSand: ['aerial_sand', '1k'],
  rock: ['rock_face_03', '1k'], stone: ['stone_wall_02', '1k'], plaster: ['plastered_wall_04', '1k'],
  plasterWarm: ['beige_wall_001', '1k'], roof: ['roof_tiles_14', '1k'], gravel: ['aerial_ground_rock', '1k'],
  forestFloor: ['forest_floor', '1k'], bark: ['bark_brown_02', '1k'], wood: ['wood_planks', '1k'],
};
const manifest = {};
for (const [name, [id, resolution]] of Object.entries(specs)) {
  const response = await fetch(`https://api.polyhaven.com/files/${id}`);
  if (!response.ok) throw new Error(`${id}: metadata ${response.status}`);
  const files = await response.json();
  const directory = new URL(`assets/textures/${id}/`, root);
  await mkdir(directory, { recursive: true });
  const entry = { id, source: 'Poly Haven', license: 'CC0', generated: false, anisotropy: name === 'asphalt' ? 16 : 8 };
  for (const [key, apiKey] of [['diffuse', 'Diffuse'], ['normal', 'nor_gl'], ['roughness', 'Rough'], ['ao', 'AO']]) {
    const url = files[apiKey]?.[resolution]?.jpg?.url;
    if (!url) { console.warn(`Skipping unavailable ${id} ${apiKey}`); continue; }
    const filename = `${id}_${key}_${resolution}.jpg`;
    const target = new URL(filename, directory);
    try { await access(target); } catch {
      const image = await fetch(url);
      if (!image.ok) throw new Error(`${url}: ${image.status}`);
      await writeFile(target, Buffer.from(await image.arrayBuffer()));
    }
    entry[key] = `./assets/textures/${id}/${filename}`;
  }
  manifest[name] = entry;
  console.log(`Bundled ${id}`);
}
await writeFile(new URL('assets/textures/manifest.json', root), JSON.stringify(manifest, null, 2));
