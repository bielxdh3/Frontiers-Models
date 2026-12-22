// Downloads the public-domain / openly licensed source maps used by Orbitarium
// into assets-src/. Processing into public/assets/ is done by build-assets.mjs.
// Licences and credits are listed in ASSET-LICENSES.md.
import { createWriteStream, existsSync, mkdirSync, statSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const SSS = 'https://www.solarsystemscope.com/textures/download/';
const NASA3D = 'https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/Images%20and%20Textures/';
const n3 = (folder, ext = 'jpg') => `${NASA3D}${encodeURIComponent(folder)}/${encodeURIComponent(folder)}.${ext}`;

export const SOURCES = [
  ['earth_day.jpg', SSS + '8k_earth_daymap.jpg'],
  ['earth_night.jpg', SSS + '8k_earth_nightmap.jpg'],
  ['earth_clouds.jpg', SSS + '8k_earth_clouds.jpg'],
  ['earth_normal.tif', SSS + '8k_earth_normal_map.tif'],
  ['earth_specular.tif', SSS + '8k_earth_specular_map.tif'],
  ['mercury.jpg', SSS + '8k_mercury.jpg'],
  ['venus_atmosphere.jpg', SSS + '4k_venus_atmosphere.jpg'],
  ['mars.jpg', SSS + '8k_mars.jpg'],
  ['jupiter.jpg', SSS + '8k_jupiter.jpg'],
  ['saturn.jpg', SSS + '8k_saturn.jpg'],
  ['saturn_ring.png', SSS + '8k_saturn_ring_alpha.png'],
  ['uranus.jpg', SSS + '2k_uranus.jpg'],
  ['neptune.jpg', SSS + '2k_neptune.jpg'],
  ['milkyway.jpg', SSS + '8k_stars_milky_way.jpg'],
  ['moon_color.tif', 'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_poles_8k.tif'],
  ['moon_ldem.tif', 'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/ldem_16_uint.tif'],
  ['mars_mola.img', 'https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg016/megt90n000eb.img'],
  ['io.jpg', n3('Jupiter - Io (B)')],
  ['europa.jpg', n3('Jupiter - Europa')],
  ['ganymede.jpg', n3('Jupiter - Ganymede')],
  ['callisto.jpg', n3('Jupiter - Callisto')],
  ['triton.jpg', n3('Neptune - Triton')],
  ['pluto.jpg', n3('Pluto')],
  ['charon.jpg', n3('Pluto - Charon')],
  ['enceladus.jpg', n3('Saturn - Enceladus')],
  ['titan.jpg', n3('Saturn - Titan')],
  ['stars_hyg.csv', 'https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv'],
  ['enceladus_hd.jpg', 'https://upload.wikimedia.org/wikipedia/commons/a/aa/Enceladus_Color_Map.jpg'],
  ['charon_hd.jpg', 'https://upload.wikimedia.org/wikipedia/commons/f/f8/Cpmap_cyl_PS717_HR_180.jpg'],
  ['pluto_hd.jpg', 'https://upload.wikimedia.org/wikipedia/commons/a/ad/Pluto_color_mapmosaic.jpg'],
];

async function download(name, url, dir) {
  const out = join(dir, name);
  if (existsSync(out) && statSync(out).size > 1000) {
    console.log(`have ${name}`);
    return true;
  }
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'OrbitariumBuild/1.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const type = res.headers.get('content-type') || '';
      if (type.startsWith('text/html')) throw new Error(`got HTML instead of data`);
      const tmp = out + '.part';
      await pipeline(Readable.fromWeb(res.body), createWriteStream(tmp));
      renameSync(tmp, out);
      console.log(`ok   ${name} ${(statSync(out).size / 1e6).toFixed(1)} MB`);
      return true;
    } catch (err) {
      console.log(`fail ${name} (attempt ${attempt}): ${err.message}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  return false;
}

const dir = join(process.cwd(), 'assets-src');
mkdirSync(dir, { recursive: true });
let failed = 0;
const queue = [...SOURCES];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const [name, url] = queue.shift();
      if (!(await download(name, url, dir))) failed++;
    }
  }),
);
console.log(failed ? `${failed} download(s) failed` : 'all downloads complete');
