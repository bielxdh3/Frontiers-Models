import { chromium } from 'playwright'
export const launch = async (width = 1920, height = 1080, opts = {}) => {
  const browser = await chromium.launch({
    headless: false,
    channel: 'chrome',
    args: [
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--start-maximized',
    ],
  })
  const p = await browser.newPage({ viewport: { width, height }, locale: 'en-US', ...opts })
  let count = 0
  p.on('console', (m) => {
    if (count++ < 16) console.log(m.type(), m.text().slice(0, 900))
  })
  p.on('pageerror', (e) => console.log(e))
  p.setDefaultTimeout(7000)
  const wait = (t) => p.waitForTimeout(t)
  const key = (k) => p.keyboard.press(k),
    click = (id) => p.locator('#' + id).click(),
    label = (s) => p.locator('.label').getByText(s, { exact: true })
  const shot = async (name) => {
    await p.screenshot({
      path: (name.includes('/') ? name : 'output/playwright/' + name) + '.png',
      timeout: 9000,
    })
    console.log(name)
  }
  const start = async () => {
    await p.goto('http://127.0.0.1:5173/')
    await p.waitForSelector('#loader', { state: 'hidden', timeout: 9000 })
  }
  const skip = async () => {
    await start()
    await key(' ')
    await p.waitForSelector('#enter')
  }
  const fly = async (s) => {
    const b = await p.getByRole('button', { name: s, exact: true }).first().boundingBox()
    await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
    await wait(2600)
  }
  return { p, browser, wait, key, click, shot, start, skip, fly, m: p.mouse }
}
