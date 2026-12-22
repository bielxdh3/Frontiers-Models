import { chromium } from 'playwright'
import { serve } from './serve.js'
import { mkdir } from 'node:fs/promises'
export async function session(
  task,
  {
    width = 1920,
    height = 1080,
    locale = 'en-US',
    record = false,
    dir = '.',
    offline = false,
    timeout = 9000,
  } = {},
) {
  await mkdir('output/playwright', { recursive: true })
  await mkdir('verification', { recursive: true })
  const { url, server } = await serve(0, dir)
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: false,
    args: [
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
  })
  const context = await browser.newContext({
    viewport: { width, height },
    locale,
    ...(record ? { recordVideo: { dir: 'output/playwright', size: { width, height } } } : {}),
  })
  const p = await context.newPage()
  const errors = []
  p.on('console', (m) => {
    if (m.text().includes('powerPreference')) return
    if (m.type() === 'error') errors.push(m.text())
    if (errors.length < 6) console.log(m.type(), m.text().slice(0, 900))
  })
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log('Error', e.message)
  })
  p.on('request', (r) => {
    if (!r.url().startsWith(url) && !r.url().startsWith('data:')) errors.push('External ' + r.url())
  })
  p.setDefaultTimeout(timeout)
  let videoPath
  try {
    const start = Date.now()
    await p.goto(url)
    await p.locator('#loading.ready').waitFor({ state: 'attached', timeout: 18000 })
    console.log('Ready in', Date.now() - start, 'ms')
    if (offline) await context.setOffline(true)
    const wait = (ms) => p.waitForTimeout(ms)
    const click = (selector) => p.locator(selector).first().click()
    const key = (s) => p.keyboard.press(s)
    const shot = (id, folder = 'output/playwright') =>
      p.screenshot({ path: folder + '/' + id + '.png', timeout: 12000 })
    const video = p.video()
    const verify = (id) => shot(id, 'verification')
    const away = () => p.mouse.move(64, Math.round(p.viewportSize().height * 0.67))
    await task({ p, wait, click, key, shot, verify, away, video, errors, context, browser, url })
    if (record) {
      videoPath = await video.path()
      console.log('Recording', videoPath)
    }
    if (errors.length) throw Error(errors.length + ' errors: ' + errors[0])
  } finally {
    await context.close()
    await browser.close()
    server.close()
  }
  return videoPath
}
