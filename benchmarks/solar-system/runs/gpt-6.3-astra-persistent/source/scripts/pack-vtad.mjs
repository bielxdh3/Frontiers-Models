/** Bundle only base-color images from credited NASA VTAD assets, no scene code or model geometry. */
import fs from 'node:fs/promises'
import sharp from 'sharp'
const sourceFile = new URL('./vtad.json', import.meta.url)
const refs = JSON.parse(await fs.readFile(sourceFile))
const manifest = JSON.parse(await fs.readFile('public/asset-manifest.json'))
const content = 'NASA Visualization Technology Applications and Development (VTAD)'
const reuse =
  'NASA educational and informational use. Adapted for this independent simulation. No endorsement implied.'
const nasa = 'https://www.nasa.gov/nasa-brand-center/images-and-media/'
manifest.licenseNote =
  'Solar System Scope fields above apply only to its own entries. The author, license and source URL on each NASA entry take precedence.'
manifest.generated =
  'Original seeded star illustration (3584 × 1792), solar noise (256 × 256), illustrative rings on other giants, belt populations and fallback surfaces (512 × 256). Consult each asset record.'
for (const [id, { source, file, width, height, format }] of Object.entries(refs)) {
  const cached = '.workspace/moons/' + id + '.' + format
  let input = await fs.readFile(cached).catch(() => null)
  if (!input) {
    const response = await fetch(file)
    if (!response.ok) throw Error(id + ' ' + response.status)
    const glb = Buffer.from(await response.arrayBuffer())
    const start = glb.readUInt32LE(12) + 20
    const data = JSON.parse(glb.toString('utf8', 20, start))
    const mat = data.materials.find(m => m.pbrMetallicRoughness?.baseColorTexture)
    const im = data.images[data.textures[mat.pbrMetallicRoughness.baseColorTexture.index].source]
    const { byteOffset = 0, byteLength } = data.bufferViews[im.bufferView]
    input = glb.subarray(start + 8 + byteOffset, start + 8 + byteOffset + byteLength)
  }
  const fragmentary = ['ariel', 'umbriel', 'oberon', 'titania', 'miranda'].includes(id)
  const image = sharp(input).resize({ width: Math.min(1536, width) })
  let note =
    'Base color extracted from NASA educational model, resized and converted to WebP. Color interpretation and gaps are not survey data.'
  if (fragmentary) {
    // Voyage coverage has flat unobserved regions. Keep the observed side unchanged.
    // Blend a muted, reflected texture only into those regions (disclosed in the inspector).
    const { data, info } = await image
      .clone()
      .removeAlpha()
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true })
    const out = Buffer.from(data),
      w = info.width,
      h = info.height
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = (x + y * w) * 3
        const l = (w - 1 - x + (h - 1 - y) * w) * 3
        const delta =
          Math.abs(data[k] - data[0]) + Math.abs(data[k + 1] - data[1]) + Math.abs(data[k + 2] - data[2])
        const f = delta < 5 && y < h * 0.71 ? 0.58 * Math.max(0, 1 - delta * 0.2) : 0
        for (let c = 0; c < 3; c++) out[k + c] = Math.round(data[k + c] * (1 - f) + f * data[l + c])
      }
    input = await sharp(out, { raw: { width: w, height: h, channels: 3 } })
      .png()
      .toBuffer()
    note +=
      ' Unobserved gray areas blended with a subdued reflection of the other hemisphere. Illustrative only.'
  }
  const tex = sharp(input).resize({ width: Math.min(1536, width) })
  const m = await tex
    .clone()
    .webp({ quality: 87 })
    .toFile('public/maps/' + id + '.webp')
  await tex
    .clone()
    .resize(384)
    .webp({ quality: 84 })
    .toFile('public/maps/' + id + '-small.webp')
  manifest.maps[id] = {
    author: content,
    body: id,
    source,
    file,
    license: reuse,
    licenseURL: nasa,
    role: 'sRGB base color, educational reconstruction',
    sourceResolution: [width, height],
    width: m.width,
    height: m.height,
    bytes: m.size,
    fallback: 'seeded procedural material',
    modifications: note,
  }
}
manifest.sky = {
  source: 'scripts/sky.mjs',
  role: 'Decorative, seeded, non-astrometric panorama',
  assets: [
    ['sky.webp', 3584, 1792, 'sRGB display'],
    ['noise.png', 256, 256, 'scalar fields'],
  ],
  fallback: 'Seeded stars or static solar noise',
}
await fs.writeFile('public/asset-manifest.json', JSON.stringify(manifest, null, 2))
console.log(
  Object.keys(refs).length,
  'VTAD models.',
  Object.values(manifest.maps).reduce((sum, x) => sum + x.bytes, 0),
  'bytes full-size total',
)
