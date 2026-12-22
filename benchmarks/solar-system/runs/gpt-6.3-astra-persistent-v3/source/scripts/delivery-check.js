// Check both convenient launch paths and the standalone capture gallery.
import { chromium } from 'playwright'
import { serve } from './serve.js'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const file = (name) => pathToFileURL(resolve(name)).href
const { server, url } = await serve()
const browser = await chromium.launch({ channel: 'chrome', headless: false })
try {
  await mkdir('output/playwright', { recursive: true })
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 955 },
    offline: true,
    locale: 'en-US',
  })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 280))
  })
  page.on('request', (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith(url)) errors.push(r.url())
  })
  await page.goto(file('verification/index.html'))
  await page.locator('#hero').waitFor()
  assert.equal(await page.locator('#stills a').count(), 26)
  for (const layer of ['14', '24', '12']) {
    await page.locator('[data-id="' + layer + '"]').click()
    assert.ok((await page.locator('#image').getAttribute('href')).startsWith(layer))
    await page.locator('#hero').evaluate((el) => el.decode())
  }
  await page.waitForFunction(() => [...document.querySelectorAll('video')].every((v) => v.readyState >= 1))
  await page.screenshot({ path: 'output/playwright/gallery-desktop.png' })
  await page.evaluate(async () =>
    Promise.all(
      [...document.images].map((img) => {
        img.loading = 'eager'
        return img.decode()
      }),
    ),
  )
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.screenshot({ path: 'output/playwright/gallery-compact.png' })
  await page.locator('.go').click()
  await page.locator('#loading.ready').waitFor({ state: 'attached' })
  console.log('Gallery stills, video metadata, comparison and direct link ready')
  await page.goto(file('index.html'), { waitUntil: 'commit' })
  await page.waitForURL(file('dist/index.html'))
  await page.locator('#loading.ready').waitFor({ state: 'attached' })
  console.log('Root file opens the offline bundle')
  await ctx.setOffline(false)
  await page.goto(url)
  await page.locator('#loading.ready').waitFor({ state: 'attached' })
  await page.keyboard.press('Enter')
  await page.locator('#sandbox').waitFor()
  console.log('Development entry served on the loopback interface')
  assert.deepEqual(errors, [])
  await ctx.close()
} finally {
  await browser.close()
  server.close()
}
