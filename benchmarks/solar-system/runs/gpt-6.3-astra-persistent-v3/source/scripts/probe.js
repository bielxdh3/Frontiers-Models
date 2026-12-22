import { chromium } from 'playwright'
import { serve } from './serve.js'
import { mkdir, writeFile } from 'node:fs/promises'
const { url, server } = await serve()
const browser = await chromium.launch({ channel: 'chrome', headless: false })
const page = await browser.newPage({ viewport: { width: 1024, height: 635 } })
page.on('console', (m) => console.log(m.type(), m.text().slice(0, 650)))
page.on('pageerror', (e) => console.error(e))
const records = []
try {
  await mkdir('output/playwright', { recursive: true })
  await page.goto(url + 'scripts/probe.html')
  await page.waitForFunction(() => !!window.probe, null, { timeout: 6000 })
  const res = process.argv.slice(2, 4).map(Number)
  const pre = await page.evaluate((r) => window.probe.prepare(r[0] || 15, r[1] || 8), res)
  console.log(pre)
  const trials = [
    [0, 0, 8, [0, 800, 4000]],
    [1, 0, 6, [0, 2050, 2600, 3800, 6500]],
    [2, 55, 5, [0, 850, 1300, 2100, 4000]],
    [5, 0, 2.5, [0, 300, 500, 950, 2000]],
    [1, 45, 6, [0, 2400, 3000, 5100, 9000]],
  ]
  for (const [v, a, dt, ts] of trials) {
    if (process.argv[4] && !process.argv[4].split(',').includes(v + '-' + a)) continue
    let prev = 0
    for (const t of ts) {
      const result =
        t === 0
          ? await page.evaluate(([v, a]) => window.probe.start(v, a), [v, a])
          : await page.evaluate(([s, h]) => window.probe.step(s, h), [t - prev, dt])
      const id = v + '-' + a + '-' + t
      records.push({ id, ...result })
      console.log(id, JSON.stringify(result))
      if (t > 0) await page.screenshot({ path: 'output/playwright/probe-' + id + '.png' })
      prev = t
    }
  }
  await writeFile('output/playwright/probe.json', JSON.stringify({ pre, records }, null, 2))
} finally {
  await browser.close()
  server.close()
}
