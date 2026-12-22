import { chromium } from 'playwright'
const c = await chromium.launch({
  headless: false,
  channel: 'chrome',
  args: ['--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'],
})
try {
  const p = await c.newPage({ viewport: { width: 1240, height: 850 } })
  p.on('console', (m) => console.log(m.text().slice(0, 1200)))
  p.on('pageerror', (e) => console.log(e))
  await p.goto('http://127.0.0.1:5173/scripts/collision.html')
  await p.waitForFunction(() => document.title === 'Finished', {}, { timeout: 80000 })
  await p.screenshot({ path: 'verification/solver-check.png' })
} finally {
  await c.close()
}
