import { launch } from './browser.mjs'
import assert from 'node:assert/strict'
const { p, browser } = await launch(1440, 900)
try {
  await p.goto('http://127.0.0.1:5173/verification/')
  const images = await p.locator('section img').evaluateAll(async (elements) => {
    await Promise.all(
      elements.map((el) => {
        el.loading = 'eager'
        return el.decode()
      }),
    )
    return elements.length
  })
  assert.equal(images, 33)
  await p.waitForFunction(() =>
    Array.from(document.querySelectorAll('video')).every((v) => v.readyState >= 1),
  )
  const films = await p
    .locator('video')
    .evaluateAll((els) => els.map((v) => [v.videoWidth, v.videoHeight, v.duration]))
  console.log('Gallery images', images, 'recordings', films)
  assert(films.every((f) => f[0] === 1920 && f[1] === 1080))
  assert(films[0][2] > 25 && films[0][2] < 36 && films[1][2] > 120 && films[1][2] < 180)
  await p.goto('http://127.0.0.1:5173/verification/compare.html')
  const total = await p.locator('section').count()
  assert.equal(total, 18)
  await p.evaluate(() => Promise.all([...document.images].map((el) => el.decode())))
  console.log(total, 'reference pairs loaded')
} finally {
  await browser.close()
}
