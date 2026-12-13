import { chromium } from 'playwright'
export async function launch() {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--no-sandbox'] })
  let page = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })
  page.on('pageerror', (e) => console.error('error', e.message, e.stack?.slice(0, 440)))
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 800))
  })
  await page.goto(process.env.OBS_URL || 'http://127.0.0.1:5173', { waitUntil: 'networkidle' })
  return { browser, page }
}
export const shot = async (page, n) => {
  await page.waitForTimeout(600)
  await page.screenshot({ path: 'validation/' + n + '.jpg', quality: 91 })
}
