import { launch, shot } from './start.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const { page: p, browser } = await launch()
let report = {},
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
const wait = (ms = 220) => p.waitForTimeout(ms)
p.setDefaultTimeout(5000)
const frames = async () => {
  let sizes = []
  for (const [width, height] of [
    [360, 740],
    [390, 844],
    [768, 1024],
    [1024, 720],
    [1440, 900],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height })
    await shot(p, 'screen-' + width)
    sizes.push(
      await p.evaluate(() => {
        let cut = [...document.querySelectorAll('#shell button')]
          .filter((el) => el.offsetWidth && el.closest('.navlist') == null)
          .filter((el) => {
            const r = el.getBoundingClientRect()
            return r.x < 0 || r.y < 0 || r.right > innerWidth || r.bottom > innerHeight
          })
          .map((e) => e.title)
        return [innerWidth, innerHeight, document.documentElement.scrollWidth, cut]
      }),
    )
  }
  return sizes
}
report.sizes = await frames()
await p.setViewportSize({ width: 1440, height: 900 })
await p.reload({ waitUntil: 'networkidle' })
await p.emulateMedia({ reducedMotion: 'reduce' })
const click = async (a, v) =>
  p
    .locator('button[data-act="' + a + '"]' + (v ? '[data-value="' + v + '"]' : ''))
    .first()
    .click()
await click('dismiss')
const read = () => p.locator('.inspectorHead h2').innerText()
let selected = []
for (let [name, x, y] of [
  ['Sol', 819, 440],
  ['Mercúrio', 982, 474],
  ['Vênus', 628, 518],
  ['Terra', 920, 324],
  ['Marte', 1119, 426],
  ['Júpiter', 381, 567],
  ['Saturno', 1222, 615],
  ['Urano', 820, 204],
  ['Netuno', 1152, 197],
]) {
  await p.mouse.click(x, y)
  await wait()
  const value = (await p.locator('.inspectorHead h2').count()) ? await read() : '-'
  selected.push([name, value])
  if (value !== '-') await p.keyboard.press('Escape')
  await wait()
}
report.scene = selected
console.log(selected)
await p.mouse.move(600, 380)
await p.mouse.down()
await p.mouse.move(819, 440, { steps: 10 })
await p.mouse.up()
report.drag = (await p.locator('.panel').count()) === 0
await p.keyboard.press('r')
await wait()
const tab = await p.context().newCDPSession(p)
await tab.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
const touch = async (type, pts) =>
  tab.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) })
await touch('touchStart', [
  [810, 434],
  [834, 451],
])
await touch('touchMove', [
  [780, 405],
  [860, 471],
])
await touch('touchEnd', [])
await wait()
await touch('touchStart', [[819, 440]])
await touch('touchEnd', [])
await wait()
report.touch = (await p.locator('.inspectorHead h2').count()) ? await read() : '-'
await p.keyboard.press('Escape')
const recovery = await browser.newContext({ viewport: { width: 1024, height: 720 } })
await recovery.addInitScript(() => {
  Object.defineProperty(window, 'localStorage', {
    get() {
      throw new DOMException('storage', 'SecurityError')
    },
  })
  const old = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, ...args) {
    return type.startsWith('webgl') ? null : old.apply(this, [type, ...args])
  }
  Object.defineProperty(window, 'MediaRecorder', { value: undefined })
})
const q = await recovery.newPage()
q.on('pageerror', (e) => errors.push(e.message))
await q.goto(p.url(), { waitUntil: 'networkidle' })
await q.locator('.welcome .soft[data-act=dismiss]').click()
await q.locator('[data-act=select][data-value=earth]').first().click()
await shot(q, 'fallback')
report.fallback = await q.locator('.warning').innerText()
await q.locator('.panel [data-act=compare]').click()
report.fallbackCompare = await q.locator('dialog th').count()
await q.keyboard.press('Escape')
await q.locator('.panel [data-act=photo]').click()
report.videoFallback = await q.locator('.photoBar').innerText()
await recovery.close()
await p.route('**/maps/mars*.webp', (r) => r.abort())
await p.reload({ waitUntil: 'networkidle' })
report.asset = await p.locator('#toast').innerText()
await click('select', 'mars')
await click('focus')
await shot(p, 'missing')
await p.unroute('**/maps/mars*.webp')
await click('open', 'settings')
await click('retry')
await wait(600)
const lose = await p.evaluate(() => {
  const ext = document.querySelector('#space').getContext('webgl2').getExtension('WEBGL_lose_context')
  if (!ext) return false
  ext.loseContext()
  setTimeout(() => ext.restoreContext(), 1100)
  return true
})
if (lose) {
  await wait(450)
  report.loss = await p.locator('.warning').count()
  await wait(1800)
  report.restored = (await p.locator('.warning').count()) === 0 && (await read()) === 'Marte'
}
report.errors = errors
console.log(report)
fs.writeFileSync('validation/visual.json', JSON.stringify(report, null, 2))
await browser.close()
