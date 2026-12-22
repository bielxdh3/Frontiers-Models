// Prepare local GPU texture layers from open equirectangular and disk maps.
import sharp from 'sharp'
import fs from 'node:fs'
const maps = fs.readdirSync('output/maps')
for (const [i, name] of [
  'sun',
  'mercury',
  'venus_atmosphere',
  'earth_daymap',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'moon',
  'ceres_fictional',
  'earth_clouds',
  'earth_nightmap',
  'stars_milky_way',
].entries()) {
  const size = [0, 3, 4, 5, 9, 11, 12, 13].includes(i) ? 4096 : 2048
  await sharp('output/maps/' + maps.find((f) => f.includes('_' + name + '.')))
    .resize(size, size / 2, { fit: 'fill' })
    .jpeg({ quality: 93, chromaSubsampling: '4:4:4' })
    .toFile('assets/' + i + '.jpg')
}
await sharp('output/maps/8k_saturn_ring_alpha.png')
  .resize(4096, 4, { fit: 'fill' })
  .png()
  .toFile('assets/ring.png')
// Approximate the unphotographed hemisphere by continuing the observed terrain.
for (const [layer, file, cx, cy, r, aspect, exposure] of [
  [14, '14', 200, 200, 194, 1, 1.08],
  [15, '16', 200, 118, 168, 0.48, 1.3],
  [16, '17', 186, 199, 164, 1, 1.18],
  [17, '18', 196, 199, 163, 1, 1.05],
  [18, '26', 190, 167, 147, 1, 1.02],
  [19, '27', 200, 111, 84, 1, 1],
  [20, '28', 93, 95, 40, 1, 1.16],
]) {
  const { data, info } = await sharp(
    'refs/open/' + fs.readdirSync('refs/open').find((s) => s.startsWith(file + '-')),
  )
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true })
  const raw = Buffer.alloc(2048 * 1024 * 3)
  for (let y = 0; y < 1024; y++)
    for (let x = 0; x < 2048; x++) {
      const lon = (x / 1024 - 1) * Math.PI,
        lat = (y / 1024 - 0.5) * Math.PI
      const u = Math.sin(lon) * Math.cos(lat),
        v = Math.sin(lat)
      const X = Math.round(((cx + r * u) * info.width) / 400),
        Y = Math.round(((cy + r * v * aspect) * info.width) / 400)
      const factor = exposure * (1 + 0.21 * Math.pow(u * u + v * v, 3))
      for (let c = 0; c < 3; c++)
        raw[(y * 2048 + x) * 3 + c] = Math.min(255, data[(X + Y * info.width) * 3 + c] * factor)
    }
  await sharp(raw, { raw: { width: 2048, height: 1024, channels: 3 } })
    .jpeg({ quality: 92 })
    .toFile('assets/' + layer + '.jpg')
}
