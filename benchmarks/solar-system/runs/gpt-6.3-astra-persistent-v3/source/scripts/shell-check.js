// Independent GPU diagnostic, separate from the playable app and recordings.
import { chromium } from 'playwright'
import { serve } from './serve.js'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'

const { server, url } = await serve()
const browser = await chromium.launch({ channel: 'chrome', headless: false })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url + 'src/grains.js')
  const records = await page.evaluate(async () => {
    const { device } = await import('/src/gpu.js')
    const { Gravity, spawnDust } = await import('/src/grains.js')
    const { AU, O } = await import('/src/math.js')
    const { empty } = await import('/src/dynamics.js')
    const gpu = await device()
    const gravity = await new Gravity(gpu).init()
    const world = empty()
    const points = [
      [0.6, 0, 0],
      [0, -1, 0],
      [0, 0, 2],
    ]
    const data = points.flatMap((p) => [...p.map((x) => x * AU), 70, 0, 0, 0, 0, 0.4, 1, 0, 0])
    const dust = spawnDust(world, 'swarm', O, O, data)
    const results = []
    for (const [from, to] of [
      [0, 0.37],
      [0.37, 0.81],
      [0.81, 1.16],
      [1.16, 1.8],
      [1.8, 2.06],
    ]) {
      world.shell = { previous: from * AU, r: to * AU, p: O }
      await gravity.advance(world, 1, {})
      results.push({
        toAU: to,
        grains: points.map((_, i) => Array.from(dust.data.slice(i * 12 + 4, i * 12 + 8))),
      })
    }
    gpu.destroy()
    return results
  })
  assert.deepEqual(errors, [])
  const counts = records.map((row) => row.grains.filter((g) => g[3] > 0).length)
  assert.deepEqual(counts, [0, 1, 2, 2, 3])
  const [a, b, c] = records[4].grains
  assert.ok(a[0] > 0 && b[1] < 0 && c[2] > 0 && a[3] > b[3] && b[3] > c[3])
  assert.ok(Math.abs(b[1] + 7 * 0.94) < 0.001)
  assert.equal(records[1].grains[0][0], a[0])
  await writeFile('verification/shell.json', JSON.stringify(records, null, 2))
  console.log('Grains heated at each front', counts, 'final velocity and heat', a, b, c)
} finally {
  await browser.close()
  server.close()
}
