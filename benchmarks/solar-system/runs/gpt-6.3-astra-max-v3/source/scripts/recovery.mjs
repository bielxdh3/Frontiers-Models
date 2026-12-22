// Operational check only. No evidence screenshots or recordings use this context.
import assert from 'node:assert/strict'
import { launch } from './browser.mjs'
const { p, browser, skip, click, key, wait } = await launch(1280, 720)
try {
  await p.addInitScript(() => {
    const original = GPUAdapter.prototype.requestDevice
    globalThis.probes = []
    GPUAdapter.prototype.requestDevice = async function (...args) {
      const device = await original.apply(this, args)
      probes.push(device)
      return device
    }
  })
  await skip()
  await click('enter')
  await click('skip')
  await click('scenes')
  await p.locator('[data-scene="3"]').click()
  await wait(1060)
  await key('Space')
  await key('p')
  await wait(360)
  const label = await p.locator('#count').innerText()
  assert.match(label, /10,790/)
  await p.evaluate(() => probes[0].destroy())
  await p.waitForSelector('#loader', { state: 'visible' })
  await p.waitForSelector('#loader', { state: 'hidden', timeout: 18000 })
  assert.equal(await p.evaluate(() => probes.length), 2)
  await key('Space')
  await wait(650)
  const resumed = await p.locator('#count').innerText()
  assert.match(resumed, /10,790/)
  assert.ok(await p.locator('#notice').isHidden())
  console.log(
    'Destroyed the first WebGPU device, restored the particle state on the second device and resumed',
    resumed,
  )
} finally {
  await browser.close()
}
