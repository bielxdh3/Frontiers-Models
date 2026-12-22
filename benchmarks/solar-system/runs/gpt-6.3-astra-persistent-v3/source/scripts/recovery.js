// A separate browser capability test. This script does not make the
// gallery stills or record any demonstration footage.
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', headless: false })
const file = pathToFileURL(resolve('dist/index.html')).href
try {
  const p = await browser.newPage({ offline: true, viewport: { width: 1280, height: 720 } })
  await p.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }))
  await p.goto(file)
  await p.locator('#loading.error').waitFor()
  const message = await p.locator('.status').innerText()
  assert.match(message, /WebGPU/)
  console.log('No WebGPU', message)
  await p.close()
  const ctx = await browser.newContext({ offline: true, viewport: { width: 1280, height: 720 } })
  const q = await ctx.newPage()
  q.on('pageerror', (e) => console.log('error', e.message))
  await q.addInitScript(() => {
    const original = GPUAdapter.prototype.requestDevice
    GPUAdapter.prototype.requestDevice = async function (...args) {
      const device = await original.apply(this, args)
      window.__destroyDeviceForTest = () => device.destroy()
      return device
    }
  })
  await q.goto(file)
  await q.locator('#loading.ready').waitFor({ state: 'attached' })
  await q.keyboard.press('Escape')
  await q.waitForTimeout(600)
  await q.locator('#sandbox').click()
  await q.locator('#lesson .flat').click()
  await q.locator('#clear').click()
  await q.locator('[data-tool=bodies][aria-pressed=true]').waitFor()
  await q.mouse.click(640, 327)
  await q.waitForTimeout(290)
  await q.locator('[data-tool=laser]').click()
  await q.locator('#opt-power').waitFor()
  await q.mouse.move(630, 325)
  await q.mouse.down()
  await q.waitForTimeout(350)
  await q.mouse.up()
  await q.keyboard.press('Space')
  await q.keyboard.press('p')
  await q.waitForTimeout(320)
  const before = await q.locator('#meter b').innerText()
  console.log('Pre-loss', before, await q.locator('#panel').innerText())
  assert.equal(Number(before.replace(/\D/g, '')), 7011)
  await q.evaluate(() => window.__destroyDeviceForTest())
  await q.locator('#loading:not(.ready)').waitFor({ state: 'visible', timeout: 4000 })
  await q.locator('#loading.ready').waitFor({ state: 'attached', timeout: 20000 })
  await q.keyboard.press('Space')
  await q.waitForTimeout(870)
  const after = await q.locator('#meter b').innerText()
  console.log('Destroyed and re-acquired the WebGPU device', before, after)
  assert.equal(after, before)
  await q.keyboard.press('p')
  await q.locator('#leave').click()
  assert.ok(await q.locator('#sandbox').isVisible())
} finally {
  await browser.close()
}
