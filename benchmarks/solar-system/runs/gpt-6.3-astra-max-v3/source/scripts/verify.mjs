import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import { launch } from './browser.mjs'
const dir = 'verification'
const shots = fs
  .readdirSync(dir)
  .filter((f) => /^\d\d-.*png$/.test(f))
  .sort()
assert.equal(shots.length, 26)
for (const [i, file] of shots.entries()) {
  const { width, height } = await sharp(dir + '/' + file).metadata()
  assert.equal(parseInt(file), i + 1)
  assert.equal(width, i === 19 ? 1280 : i === 20 ? 2560 : 1920)
  assert.equal(height, (width * 9) / 16)
}
for (const name of ['free-throw', 'toolbox']) assert(fs.statSync(dir + '/' + name + '.webm').size > 1e6)
console.log('26 named captures, correct image dimensions and two recordings')
const { browser, p, m, key, wait } = await launch(1280, 720, { locale: 'pt-BR' })
const faults = [],
  requests = []
p.on('pageerror', (e) => faults.push(String(e)))
p.on('console', (m) => {
  if (m.type() === 'error') faults.push(m.text())
})
p.on('request', (r) => requests.push(r.url()))
p.on('response', (r) => {
  if (r.status() >= 400) faults.push(r.url())
})
await p.route('**/*', (r) =>
  r.request().url().startsWith('http://127.0.0.1:5173/dist/') ? r.continue() : r.abort(),
)
try {
  await p.goto('http://127.0.0.1:5173/dist/')
  await p.waitForSelector('#loader', { state: 'hidden', timeout: 16000 })
  await key('Space')
  await p.waitForSelector('#enter')
  assert.equal(await p.locator('#enter').innerText(), 'Entrar no sandbox')
  await p.context().setOffline(true)
  await p.locator('#enter').click()
  const guide = p.locator('#lesson')
  const first = await guide.boundingBox()
  await m.move(first.x + first.width / 2, first.y + first.height / 2)
  await m.down()
  await wait(150)
  assert.match(await p.locator('#tutor p').innerText(), /Arraste/)
  const dest = await guide.boundingBox()
  await m.move(dest.x + dest.width / 2, dest.y + dest.height / 2, { steps: 18 })
  await m.up()
  await wait(300)
  assert.ok(await p.locator('#tutor').isHidden())
  await p.locator('#help').click()
  await p.locator('#skip').click()
  await p.locator('#gravity').click()
  const slider = await p.locator('#f-gravity').boundingBox()
  await m.click(slider.x + slider.width * 0.5, slider.y)
  await p.locator('#clear').click()
  await p.locator('#gravity').click()
  assert.equal(await p.locator('#f-gravity').inputValue(), '1')
  await p.locator('#scenes').click()
  await p.locator('[data-scene="2"]').click()
  await wait(2800)
  await key('p')
  await wait(400)
  const count = await p.locator('#count').innerText()
  assert.match(count, /10.790 partículas/)
  await p.screenshot({ path: 'output/playwright/pt.png' })
  await key('p')
  await p.locator('#restart').click()
  await p.locator('#leave').click()
  await p.waitForSelector('#enter')
  assert.ok(requests.every((q) => q.startsWith('http://127.0.0.1:5173/dist/')))
  assert.deepEqual(faults, [])
  console.log(
    'Portuguese controls, reset, offline impact, P, restart and leave passed',
    count,
    requests.length,
    'local requests',
  )
} finally {
  await browser.close()
}
