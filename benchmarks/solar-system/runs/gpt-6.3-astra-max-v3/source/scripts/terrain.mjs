import { readFile } from 'node:fs/promises'
import sharp from 'sharp'
const w = 5760,
  h = 2880,
  raw = Buffer.alloc(w * h),
  source = await readFile('output/maps/mola.img')
if (source.length !== w * h * 2) throw Error('Expected NASA MOLA MEGDR MEGT90N000EB')
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    const metres = source.readInt16BE((y * w + ((x + w / 2) % w)) * 2)
    raw[y * w + x] = Math.max(0, Math.min(255, Math.round((metres + 9000) / 120)))
  }
await sharp(raw, { raw: { width: w, height: h, channels: 1 } })
  .resize(4096, 2048)
  .toColourspace('b-w')
  .png()
  .toFile('assets/mola.png')
await sharp('output/maps/PIA11145.jpg')
  .extract({ left: 102, top: 100, width: 3590, height: 1795 })
  .resize(2048)
  .jpeg({ quality: 94 })
  .toFile('assets/21.jpg')
