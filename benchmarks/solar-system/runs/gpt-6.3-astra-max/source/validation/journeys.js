import { launch, shot } from './start.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const { browser, page: p } = await launch()
const errors = []
p.setDefaultTimeout(4500)
p.on('pageerror', (e) => errors.push(e.message))
await p.emulateMedia({ reducedMotion: 'reduce' })
const loc = (s) => p.locator(s).first()
const btn = (a, v) =>
  loc(
    (dialog ? 'dialog ' : '#shell ') +
      'button[data-act="' +
      a +
      '"]' +
      (v != null ? '[data-value="' + v + '"]' : ''),
  )
let dialog = false
const sync = async () => {
  dialog = await p.locator('dialog').isVisible()
}
const click = async (a, v) => {
  await sync()
  await btn(a, v).click()
  await sync()
}
const field = async (k, v) => {
  await loc('[data-key="' + k + '"]').selectOption(String(v))
  await sync()
}
const range = async (k, v) => {
  await loc('[data-key="' + k + '"]').evaluate((el, v) => {
    el.value = v
    for (const t of ['input', 'change']) el.dispatchEvent(new Event(t, { bubbles: true }))
  }, v)
}
const esc = async () => {
  await p.keyboard.press('Escape')
  await sync()
}
const open = async (key) => click('open', key)
const text = async (s) => loc(s).innerText()
const search = async (q) => {
  await p.keyboard.press('/')
  await loc('#query').fill(q)
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('Enter')
  await sync()
}
const download = async (click) => {
  const ev = p.waitForEvent('download')
  await click()
  return await ev
}
const wait = async () => p.waitForTimeout(270)
const results = {}
async function section(title, run) {
  if (process.argv[2] && !process.argv[2].includes(title)) return
  try {
    await p.reload({ waitUntil: 'networkidle' })
    await sync()
    if (await loc('.welcome').isVisible()) await click('dismiss')
    await run()
    results[title] = 'ok'
  } catch (e) {
    console.error(title, e.message.slice(0, 850), await text('body').then((s) => s.slice(-240)))
    results[title] = e.message.slice(0, 900)
    await shot(p, 'fail-' + title)
  }
  console.log(title, results[title] === 'ok' ? 'ok' : 'failed')
}
await section('A', async () => {
  await click('play')
  await click('select', 'earth')
  await click('focus')
  await shot(p, 'earth')
  await click('tab', 'moons')
  await click('local')
  await shot(p, 'earth-moon')
  await search('luna')
  await click('follow')
  await open('speed')
  await click('rate', 86400)
  await esc()
  await click('play')
  await wait()
  await click('play')
  await click('tab', 'data')
  await wait()
  const x = await text('#radius')
  await open('scale')
  await click('relative', 1)
  await wait()
  assert.equal(await text('#radius'), x)
  await shot(p, 'follow')
  await click('tab', 'moons')
  await click('local')
  await click('reset')
  await open('scale')
  await click('relative', 0)
})
await section('B', async () => {
  await click('play')
  await open('learn')
  await open('tours')
  await click('startTour', 0)
  await field('stop', 8)
  await click('pauseTour')
  await click('detail')
  await shot(p, 'saturn')
  await p.mouse.move(600, 300)
  await p.mouse.down()
  await p.mouse.move(645, 310, { steps: 3 })
  await p.mouse.up()
  await click('photo')
  await click('photoSettings')
  await field('aspect', 1.77778)
  await click('capture')
  await loc('dialog img').waitFor()
  const dl = await download(() => loc('dialog a[download]').click())
  await dl.saveAs('validation/saturn.png')
  await esc()
  await click('leavePhoto')
  await click('resumeTour')
  assert.match(await text('.tourbar'), /9 \/ 12/)
  await click('tourNext')
  await click('exitTour')
})
await section('C', async () => {
  await open('tools')
  await open('compare')
  await loc('#cmpSearch').fill('jup')
  await click('addCmp')
  await click('removeCmp', 1)
  await field('lang', 'en')
  await field('units', 'mi')
  await shot(p, 'comparison')
  const dl = await download(() => click('csvCompare'))
  const csv = fs.readFileSync(await dl.path(), 'utf8')
  assert.ok(csv.includes('Jupiter') && csv.includes('mi') && csv.includes('Earth'))
  await field('lang', 'pt-BR')
  await field('units', 'km')
  await esc()
})
await section('D', async () => {
  await click('select', 'earth')
  await click('tab', 'data')
  const t = await text('.panel .scroll')
  await open('tools')
  await open('orbit')
  await range('lab.mass', 3)
  await click('preset', 'ellipse')
  await click('run')
  await wait()
  await shot(p, 'orbit')
  await click('run')
  await click('storeOrbit')
  await esc()
  assert.equal((await text('.panel .scroll')).split('Agora')[0], t.split('Agora')[0])
  await open('tools')
  await open('orbit')
  await click('resetLab')
  await click('restoreOrbit')
  assert.equal(await loc('[data-key="lab.mass"]').inputValue(), '3')
})
await section('E', async () => {
  await open('calendar')
  await loc('#when').fill('1985-08-24T12:40')
  await click('when')
  await click('bookmark')
  await loc('#entryTitle').fill('Mark')
  await click('saveEntry')
  await open('tools')
  await open('measure')
  await wait()
  const t = await text('#readout')
  await click('reverse')
  await click('play')
  await wait()
  await click('play')
  await open('calendar')
  await click('nextMark')
  await wait()
  assert.equal(await text('#readout'), t)
  await click('pulse')
  await click('holdMeasure')
  await click('freeze')
  await shot(p, 'measure')
})
await section('F', async () => {
  await search('saturn')
  await click('fav')
  await click('view')
  await click('saveEntry')
  await p.reload({ waitUntil: 'networkidle' })
  await open('tools')
  await open('album')
  await click('collection', 'views')
  assert.ok((await text('#saved')).includes('Saturno'))
  await p.setInputFiles('#file', {
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":1,"p":{},"views":[{"id":"xx"}]}'),
  })
  await wait()
  assert.ok((await text('#importError')).length > 3)
  const dl = await download(() => click('export'))
  await p.setInputFiles('#file', await dl.path())
  await wait()
  await click('accept')
  await open('tools')
  await open('album')
  await click('collection', 'views')
  await click('duplicate', 0)
  await click('delete', 0)
  await click('acceptDelete')
})
await section('G', async () => {
  await p.setViewportSize({ width: 390, height: 844 })
  await search('earth')
  await click('focus')
  await shot(p, 'mobile-inspect')
  await click('note')
  await loc('#text').fill('Lua e marés')
  await p.setViewportSize({ width: 844, height: 390 })
  await shot(p, 'landscape-note')
  assert.equal(await loc('#text').inputValue(), 'Lua e marés')
  await esc()
  await click('note')
  assert.equal(await loc('#text').inputValue(), 'Lua e marés')
  await click('saveEntry')
  await p.setViewportSize({ width: 1440, height: 900 })
})
console.log('issues', errors)
fs.writeFileSync(
  'validation/journeys' + (process.argv[2] || '') + '.json',
  JSON.stringify({ results, errors }, null, 2),
)
await browser.close()
