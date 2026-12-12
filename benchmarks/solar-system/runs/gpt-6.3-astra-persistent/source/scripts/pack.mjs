// Run after placing the original Scope files in .workspace/scope. Never runs in the browser.
import fs from 'node:fs/promises'
import sharp from 'sharp'
const sources = {
  sun: 'sun',
  mercury: 'mercury',
  venus: 'venus_atmosphere',
  earth: 'earth_daymap',
  clouds: 'earth_clouds',
  night: 'earth_nightmap',
  moon: 'moon',
  mars: 'mars',
  jupiter: 'jupiter',
  saturn: 'saturn',
  uranus: 'uranus',
  neptune: 'neptune',
  rings: 'saturn_ring_alpha',
}
const maps = {}
for (const [id, original] of Object.entries(sources)) {
  const file = '2k_' + original + (id === 'rings' ? '.png' : '.jpg')
  const img = sharp('.workspace/scope/' + file)
  const role =
    id === 'rings'
      ? 'sRGB plus opacity'
      : id === 'clouds'
        ? 'cloud mask, scalar'
        : id === 'night'
          ? 'sRGB emission'
          : 'sRGB albedo, adjusted colors'
  const result = await img
    .clone()
    .webp({ quality: id === 'rings' ? 98 : 90, effort: 5 })
    .toFile('public/maps/' + id + '.webp')
  if (id !== 'rings')
    await img
      .clone()
      .resize(384)
      .webp({ quality: 85 })
      .toFile('public/maps/' + id + '-small.webp')
  maps[id] = {
    source: 'https://www.solarsystemscope.com/textures/download/' + file,
    body: ['clouds', 'night'].includes(id) ? 'earth' : id === 'rings' ? 'saturn' : id,
    role,
    width: result.width,
    height: result.height,
    bytes: result.size,
    fallback: ['clouds', 'night'].includes(id)
      ? 'omit overlay'
      : id === 'rings'
        ? 'analytic rings'
        : 'structured procedural material',
  }
}
await fs.writeFile(
  'public/asset-manifest.json',
  JSON.stringify(
    {
      maps,
      author: 'Solar System Scope',
      source: 'https://www.solarsystemscope.com/textures/',
      license: 'CC BY 4.0',
      licenseURL: 'https://creativecommons.org/licenses/by/4.0/',
      modifications:
        'Converted to WebP. Additional 384 x 192 variants except for the ring profile. Color, contrast and lighting adjustments in shaders. Geography from the Earth day map, night emission only on the dark hemisphere. Illustrative colors, no live imagery.',
      generated:
        'Other bodies, minor satellites, belts, stars, analytic shadows, corona and diagrams are original procedural illustrations, including 512 x 256 seeded fallback maps. No sky astrometry.',
      thirdParty:
        'Inter and Space Grotesk (OFL 1.1), Lucide (ISC and MIT), Three.js and React (MIT). See third-party.txt.',
    },
    null,
    2,
  ),
)
console.table(Object.entries(maps).map(([id, m]) => [id, m.bytes]))
let licenses = ''
for (const mod of [
  'three',
  'react',
  'react-dom',
  'lucide-react',
  '@fontsource-variable/inter',
  '@fontsource-variable/space-grotesk',
]) {
  const root = 'node_modules/' + mod + '/'
  const license = (await fs.readdir(root)).find(p => /^(license|ofl)/i.test(p))
  if (!license) throw Error(mod)
  licenses += mod + '\n' + (await fs.readFile(root + license, 'utf8')) + '\n\n'
}
await fs.writeFile('public/third-party.txt', licenses)
