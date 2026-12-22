// Renders the little globes of the creation catalogue from the planet maps.
//   node tools/build-thumbs.mjs
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const TEX = join(root, 'public', 'assets', 'tex');
const OUT = join(root, 'public', 'assets', 'thumbs');
const MAPS = ['mercury', 'venus', 'earth_day', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'moon', 'io', 'europa', 'ganymede', 'callisto', 'titan', 'enceladus', 'triton', 'charon', 'ceres', 'vesta', 'pallas', 'hygiea', 'encke'];
const SIZE = 96;

mkdirSync(OUT, { recursive: true });

for (const name of MAPS) {
  const { data, info } = await sharp(join(TEX, `${name}.jpg`), { limitInputPixels: false }).resize(512, 256).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(SIZE * SIZE * 4);
  // lit from the upper left, seen with a small tilt
  const L = [-0.55, 0.45, 0.7];
  const l = Math.hypot(...L);
  const tilt = 0.32;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      // 3 x 3 samples per pixel for a smooth edge
      for (let sy = 0; sy < 3; sy++) {
        for (let sx = 0; sx < 3; sx++) {
          const px = ((x + (sx + 0.5) / 3) / SIZE) * 2 - 1;
          const py = 1 - ((y + (sy + 0.5) / 3) / SIZE) * 2;
          const rr = px * px + py * py;
          if (rr > 0.96) continue;
          const nx = px / Math.sqrt(0.96), ny = py / Math.sqrt(0.96);
          const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          const ty = ny * Math.cos(tilt) + nz * Math.sin(tilt), tz = -ny * Math.sin(tilt) + nz * Math.cos(tilt);
          const lat = Math.asin(Math.max(-1, Math.min(1, ty)));
          const lon = Math.atan2(nx, tz) + 0.9;
          const u = Math.floor((((lon / (2 * Math.PI) + 0.5) % 1) + 1) % 1 * info.width) % info.width;
          const v = Math.min(info.height - 1, Math.floor((0.5 - lat / Math.PI) * info.height));
          const i = (v * info.width + u) * 3;
          const lambert = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / l);
          const light = 0.1 + 1.05 * Math.pow(lambert, 0.8);
          r += data[i] * light;
          g += data[i + 1] * light;
          b += data[i + 2] * light;
          a += 1;
        }
      }
      const o = (y * SIZE + x) * 4;
      if (a) {
        out[o] = Math.min(255, r / a);
        out[o + 1] = Math.min(255, g / a);
        out[o + 2] = Math.min(255, b / a);
        out[o + 3] = Math.round((a / 9) * 255);
      }
    }
  }
  await sharp(out, { raw: { width: SIZE, height: SIZE, channels: 4 } }).png({ compressionLevel: 9 }).toFile(join(OUT, `${name}.png`));
}
console.log(`wrote ${MAPS.length} thumbnails`);
