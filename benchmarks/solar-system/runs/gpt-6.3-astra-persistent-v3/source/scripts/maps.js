import { mkdir, stat, writeFile } from 'node:fs/promises'
const jobs =
  '8k_earth_daymap 8k_earth_nightmap 8k_earth_clouds 8k_mars 8k_jupiter 8k_moon 2k_mercury 4k_venus_atmosphere 2k_uranus 2k_neptune 2k_saturn 2k_saturn_ring_alpha 2k_sun'.split(
    ' ',
  )
await mkdir('assets', { recursive: true })
async function worker() {
  while (jobs.length) {
    const file = jobs.shift(),
      name = file + (file.endsWith('alpha') ? '.png' : '.jpg'),
      path = 'assets/' + name
    if (await stat(path).catch(() => false)) continue
    try {
      const r = await fetch('https://www.solarsystemscope.com/textures/download/' + name)
      if (!r.ok || !r.headers.get('Content-Type').startsWith('image/')) throw Error('HTTP ' + r.status)
      const bytes = new Uint8Array(await r.arrayBuffer())
      await writeFile(path, bytes)
      console.log(name, bytes.length)
    } catch (e) {
      console.log(name, e.message, e.cause?.message)
    }
  }
}
await Promise.all([worker(), worker(), worker()])
