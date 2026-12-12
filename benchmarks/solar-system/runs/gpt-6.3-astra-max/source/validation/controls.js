import { launch, shot } from './start.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { page: p, browser } = await launch()
const out = [],
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.setDefaultTimeout(4500)
await p.emulateMedia({ reducedMotion: 'reduce' })
const wait = (ms = 200) => p.waitForTimeout(ms)
async function check(n, fn) {
  if (process.argv[2] && !process.argv[2].split(',').includes(n)) return
  try {
    await fn()
    console.log(n, 'ok')
    out.push([n, true])
  } catch (e) {
    console.error(n, e.message.slice(0, 460))
    out.push([n, false, e.message.slice(0, 460)])
    await shot(p, 'issue-' + n)
    await p.reload({ waitUntil: 'networkidle' })
  }
}
const click = (a, v) =>
  p.evaluate(
    ([a, v]) => {
      const root = document.querySelector('dialog[open]') || document
      const b = root.querySelector('[data-act="' + a + '"]' + (v == null ? '' : '[data-value="' + v + '"]'))
      if (!b || b.disabled) throw Error('unavailable ' + a + ' ' + v)
      b.click()
    },
    [a, v],
  )
const open = (id) => click('open', id)
const set = (k, v) =>
  p.evaluate(
    ([k, v]) => {
      const el = document.querySelector('[data-key="' + k + '"]')
      if (!el) throw Error('Missing ' + k)
      if (el.type === 'checkbox') el.checked = v
      else el.value = v
      for (const event of ['input', 'change']) el.dispatchEvent(new Event(event, { bubbles: true }))
    },
    [k, v],
  )
const close = async () => {
  if (await p.locator('dialog').isVisible()) await p.keyboard.press('Escape')
}
const state = async () =>
  await p.evaluate(async () => {
    const { S } = await import(
      performance.getEntriesByType('resource').find((e) => e.name.includes('/src/store.js')).name
    )
    return {
      c: S.clock,
      v: S.view,
      p: S.p,
      tab: S.tab,
      sel: S.selected,
      done: S.db.done,
      modal: S.modal,
      tour: S.tour,
      index: S.db.sequence,
    }
  })
const pause = async () => {
  if ((await state()).c.playing) await click('play')
}
const select = async (id) => {
  await open('catalog')
  await click('select', id)
}
const visit = async (id) => {
  await open(['missions', 'activities', 'glossary', 'tours'].includes(id) ? 'learn' : 'tools')
  await open(id)
}
const eq = assert.equal
await click('dismiss')
await check('time', async () => {
  await pause()
  await open('speed')
  const t = (await state()).c.t
  for (const v of [1, 10, 100, 1000, 3600, 86400, 604800, 2592000]) {
    await click('rate', v)
    eq((await state()).c.rate, v)
  }
  eq((await state()).c.t, t)
  await click('reverse')
  eq((await state()).c.playing, false)
  for (let [k, v] of [
    ['-1,5', 1.5],
    ['0', 1.5],
    ['NaN', 1.5],
    ['', 1.5],
    ['Infinity', 1.5],
  ]) {
    await p.fill('#custom', k)
    await click('custom')
    eq((await state()).c.rate, v)
  }
  await set('log', 2)
  eq((await state()).c.rate, 100)
  await set('step', 60)
  await click('next')
  eq((await state()).c.t, t + 60000)
  await click('previous')
  eq((await state()).c.t, t)
  await click('simReset')
  await pause()
  await open('calendar')
  await p.fill('#when', '1700-01-01T00:00')
  await click('when')
  assert.ok((await p.locator('dialog .error').innerText()).length)
  await click('now')
  assert.ok(Math.abs((await state()).c.t - Date.now()) < 5000)
  await set('span', 30)
  await set('scrub', 500)
  assert.ok(Math.abs((await state()).c.t - Date.now() - 15 * 86400000) < 6000)
  await p.fill('#when', '2050-12-31T23:59:59')
  await click('when')
  await close()
  await click('play')
  await wait()
  eq((await state()).c.playing, false)
  await open('speed')
  await click('simReset')
  await pause()
})
await check('navigation', async () => {
  await pause()
  for (const id of ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) {
    await click('select', id)
    eq((await state()).sel, id)
    await click('tab', 'data')
    await click('tab', 'sources')
    await click('close')
  }
  await select('moon')
  await click('follow')
  eq((await state()).v.mode, 'follow')
  await click('local')
  await click('reset')
  await open('camera')
  await click('top')
  await open('camera')
  await click('back')
  await open('camera')
  await click('forward')
  for (let k of ['free', 'low', 'polar', 'equator', 'pan']) {
    await open('camera')
    await click(k)
  }
  await open('camera')
  await click('pan')
  await click('reset')
  await open('catalog')
  await p.fill('#query', 'zz123nonexistent')
  eq(await p.locator('#results .result').count(), 0)
  await click('clearQuery')
  await set('filter', 'moon')
  eq(await p.locator('#results .result').count(), 16)
  await close()
  await p.focus('#hud')
  for (let key of ['ArrowLeft', 'ArrowUp', '-', '+', 'l', 'o', 'h', 'h', 'r', 'Space', 'Space'])
    await p.keyboard.press(key)
  eq((await state()).v.mode, 'overview')
  await p.focus('#hud')
  await p.keyboard.press('l')
  await p.keyboard.press('o')
})
await check('catalog', async () => {
  await pause()
  await open('catalog')
  const ids = await p.locator('#results .result').evaluateAll((nodes) => nodes.map((n) => n.dataset.value))
  await close()
  for (let id of ids) {
    await select(id)
    eq((await state()).sel, id)
    await click('tab', 'sources')
    assert.ok(await p.locator('.panel a').count())
    await click('close')
  }
  await click('reset')
})
await check('lab', async () => {
  await pause()
  await visit('lab')
  await click('lineup', 'sun')
  await set('lab.reference', 'mars')
  await set('lab.amount', 12)
  await set('lab.unit', 'ft')
  await click('scaleTab', 'distance')
  await set('lab.log', true)
  await shot(p, 'log')
  await click('scaleTab', 'both')
  await shot(p, 'true')
  await click('resetLab')
  await close()
  await visit('phase')
  for (const k of ['new', 'quarter', 'last', 'full', 'solar', 'lunar', 'explain']) await click('preset', k)
  await shot(p, 'phases')
  await set('lab.inclined', true)
  await set('lab.lunar', 123)
  await close()
  await visit('seasons')
  await set('lab.lat', 70)
  await click('preset', 'south')
  assert.match(await p.locator('#diagram').innerText(), /polar/)
  await shot(p, 'seasons')
  await click('preset', 'equal')
  await close()
  await visit('orbit')
  for (let k of ['round', 'ellipse', 'one', 'two']) await click('preset', k)
  await set('lab.area', false)
  await set('lab.baseline', true)
  await set('lab.planet', 'moon')
  await click('predict')
  await click('preset', 'kepler')
  await click('pop')
  await close()
  await visit('beyond')
  await set('lab.origin', 'earth')
  for (let i = 0; i < 5; i++) await click('far', i)
  await shot(p, 'beyond')
  await click('planets')
})
await check('learn', async () => {
  await pause()
  await visit('glossary')
  await p.fill('#terms', 'excentricidade')
  await p.locator('#articles summary').first().click()
  await open('orbit')
  await click('pop')
  eq(await p.locator('#terms').inputValue(), 'excentricidade')
  await close()
  await visit('missions')
  await set('mission', 'saturn')
  await click('missionJump', 2)
  eq((await state()).sel, 'saturn')
  await click('close')
  for (let i = 0; i < 6; i++) {
    await visit('tours')
    await click('startTour', i)
    await click('pauseTour')
    await click('resumeTour')
    await click('tourNext')
    await click('tourPrev')
    await click('restartStop')
    if (i === 1) {
      for (let k = 0; k < 3; k++) await click('tourNext')
      eq((await state()).modal, 'finish')
      await close()
    } else await click('exitTour')
  }
  await visit('activities')
  await click('task', 0)
  await open('exercise')
  assert.ok(!(await state()).done.includes(0))
  await close()
  await click('select', 'earth')
  await click('checkTask')
  assert.ok((await state()).done.includes(0))
  await click('task', 1)
  await open('compare')
  await set('ref', 'earth')
  await close()
  await open('exercise')
  assert.ok((await state()).done.includes(1))
  await click('stopTask')
})
await check('layers', async () => {
  await pause()
  await select('mars')
  await click('close')
  await click('reset')
  await open('layers')
  for (let k of [
    'velocity',
    'apsides',
    'grid',
    'axis',
    'plane',
    'ecliptic',
    'minor',
    'satellites',
    'trails',
    'lock',
    'rings',
    'kuiper',
  ])
    await set(k, true)
  await set('labels', 'all')
  await set('orbits', 'selected')
  await close()
  await click('next')
  await shot(p, 'layers')
  await open('layers')
  await click('resetLayers')
  await close()
  await open('settings')
  for (let i = 0; i < 4; i++) await click('profile', i)
  await set('contrast', true)
  await set('large', true)
  await set('reduced', true)
  await shot(p, 'contrast')
  await click('visualReset')
  await close()
})
await check('share', async () => {
  await open('tools')
  await open('share')
  const s = JSON.parse(await p.locator('#public').inputValue())
  assert.ok(s.scene && !s.notes)
  await click('copy')
  await close()
  await open('settings')
  await set('ambience', true)
  await click('sound')
  await wait()
  await click('sound')
  await set('ambience', false)
  await close()
  await click('photo')
  await click('photoSettings')
  await click('shotEarth')
  await set('photoLabels', true)
  await set('photoOrbits', true)
  await set('guides', true)
  await set('background', 60)
  await set('exposure', 110)
  await set('fov', 38)
  await set('aspect', 1)
  await shot(p, 'photo')
  if (await p.locator('[data-act=video]').count()) {
    await click('video')
    await wait(1800)
    await click('video')
    await p.waitForSelector('video')
    await close()
  }
  await click('leavePhoto')
})
console.log('pageErrors', errors)
fs.writeFileSync(
  'validation/controls' + (process.argv[2] === 'navigation' ? '3' : process.argv[2] ? '2' : '') + '.json',
  JSON.stringify({ out, errors }, null, 2),
)
await browser.close()
