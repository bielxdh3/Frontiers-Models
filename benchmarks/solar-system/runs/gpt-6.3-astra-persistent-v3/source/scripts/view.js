import { chromium } from 'playwright'
import { serve } from './serve.js'
import { mkdir } from 'node:fs/promises'
const { url, server } = await serve()
const browser = await chromium.launch({ channel: 'chrome', headless: false })
const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
page.on('console', (m) => {
  if (m.type() !== 'warning' || !m.text().includes('powerPreference'))
    console.log(m.type(), m.text().slice(0, 750))
})
page.on('pageerror', (e) => console.log(e.message))
const names = process.argv.slice(2)
try {
  await mkdir('output/playwright', { recursive: true })
  await page.goto(url + 'scripts/view.html')
  await page.waitForFunction(() => !!window.look, null, { timeout: 15000 })
  for (const id of names) {
    const [name, ...p] = id.split(':')
    const result = await page.evaluate(
      async ([name, ...p]) => await window.look(name, ...p),
      [name, ...p.map(Number)],
    )
    if (name === 'all' || Number.isFinite(+name)) console.log(name, JSON.stringify(result))
    await page.screenshot({ path: 'output/playwright/look-' + id.replaceAll(':', '_') + '.png' })
  }
} finally {
  await browser.close()
  server.close()
}
