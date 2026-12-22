import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('output/playwright', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: false })
const external = [],
  errors = []
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'pt-BR', offline: true })
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 480))
      errors.push(m.text())
    }
  })
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) external.push(r.url())
  })
  await p.goto(pathToFileURL(resolve('dist/index.html')).href)
  await p.locator('#loading.ready').waitFor({ state: 'attached', timeout: 25000 })
  await p.keyboard.press('Enter')
  await p.waitForTimeout(650)
  const shot = (slug) => p.screenshot({ path: 'output/playwright/offline-' + slug + '.png' })
  await shot('pt')
  await p.locator('#true').click()
  await p.waitForTimeout(1250)
  await shot('true')
  await p.locator('#explore').click()
  await p.waitForTimeout(1100)
  await p.locator('#sandbox').click()
  await p.locator('#lesson .flat').click()
  await p.waitForTimeout(380)
  await p.locator('[data-tool=launch]').click()
  await p.waitForTimeout(510)
  await p.mouse.move(63, 378)
  await shot('layout')
  const labels = await p.locator('#tools button').allTextContents()
  console.log(labels.join(' · '))
  assert.equal(labels.length, 20)
  assert.equal(labels[0], 'Mão')
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
    [2560, 1440],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(340)
    const overlaps = await p.evaluate(() => {
      const rows = Array.from(
        document.querySelectorAll(
          '#tools button,header button,.clock button:not([hidden]),#clockLabel,#panel',
        ),
      ).filter((el) => el.getBoundingClientRect().width)
      const errs = []
      for (const [j, el] of rows.entries()) {
        const a = el.getBoundingClientRect()
        if (
          a.x < 0 ||
          a.right > innerWidth ||
          a.bottom > innerHeight ||
          a.y < 0 ||
          el.scrollWidth > el.clientWidth + 1
        )
          errs.push([el.textContent.slice(0, 15), a.x, a.right, a.width, el.scrollWidth])
        for (const b of rows.slice(j + 1)) {
          const r = b.getBoundingClientRect()
          if (
            Math.min(a.right, r.right) - Math.max(a.left, r.left) > 1 &&
            Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top) > 1
          )
            errs.push('overlap ' + el.textContent.slice(0, 15) + ' and ' + b.textContent.slice(0, 15))
        }
      }
      return errs
    })
    console.log(width, height, JSON.stringify(overlaps))
    errors.push(...overlaps)
  }
  await p.locator('#clear').click()
  await p.mouse.click(1280, 652)
  await p.locator('[data-tool=slice]').click()
  await p.mouse.move(920, 560)
  await p.mouse.down()
  await p.mouse.move(1630, 756, { steps: 14 })
  await p.mouse.up()
  await p.waitForTimeout(620)
  await shot('cut')
  await p.keyboard.press('p')
  await p.waitForTimeout(500)
  const meter = await p.locator('#meter').innerText()
  console.log('Offline renderer', meter)
  assert.match(meter, /7\.011 partículas/, 'the immediate click after clearing placed a complete body')
  console.log('HTTP requests', external.length, 'errors', errors.length)
  assert.deepEqual(external, [])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
