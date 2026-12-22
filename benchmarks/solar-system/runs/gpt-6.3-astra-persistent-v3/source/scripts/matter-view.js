import { chromium } from 'playwright'
import { serve } from './serve.js'
const { url, server } = await serve()
const b = await chromium.launch({ channel: 'chrome', headless: false })
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 810 } })
  p.on('console', (m) => console.log(m.type(), m.text().slice(0, 500)))
  p.on('pageerror', (e) => console.error(e.message))
  await p.goto(url + 'scripts/matter-view.html')
  await p.waitForFunction(() => !!window.still, null, { timeout: 12000 })
  for (const name of process.argv.slice(2)) {
    const elapsed = await p.evaluate(([t, opt]) => window.still(+t, opt), name.split('-'))
    console.log(name, elapsed)
    await p.screenshot({ path: 'output/playwright/look-col' + name + '.png' })
  }
} finally {
  await b.close()
  server.close()
}
