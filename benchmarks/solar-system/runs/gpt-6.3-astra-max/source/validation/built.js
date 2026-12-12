import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { shot } from './start.js'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const p = await ctx.newPage(),
  errors = [],
  report = { errors }
p.setDefaultTimeout(5000)
p.on('pageerror', (e) => errors.push(e.message))
const action = async (a, v) => {
  let s = 'button[data-act="' + a + '"]' + (v == null ? '' : '[data-value="' + v + '"]')
  if (await p.locator('dialog').isVisible()) s = 'dialog ' + s
  await p.locator(s).first().click()
}
const open = (id) => action('open', id)
const esc = () => p.keyboard.press('Escape')
const wait = (ms = 200) => p.waitForTimeout(ms)
const read = async (s) => p.locator(s).first().innerText()
const visit = async (id) => {
  await open('tools')
  await open(id)
}
const set = (k, v) =>
  p.locator('[data-key="' + k + '"]').evaluate((el, v) => {
    if (el.type === 'checkbox') el.checked = v
    else el.value = v
    el.dispatchEvent(new Event('change', { bubbles: true }))
  }, v)
const record = async (k, fn) => {
  try {
    report[k] = (await fn()) ?? true
    console.log(k, report[k])
  } catch (e) {
    report[k] = e.message.slice(0, 600)
    console.log(k, report[k])
    await shot(p, 'built-error-' + k)
    await p.reload({ waitUntil: 'networkidle' })
  }
}
await p.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
await shot(p, 'release')
await action('dismiss')
await record('input', async () => {
  await action('play')
  await p.focus('#hud')
  await p.keyboard.press('/')
  await p.keyboard.type('earth')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('Enter')
  assert.equal(await read('.inspectorHead h2'), 'Terra')
  await action('focus')
  await wait(100)
  await action('select', 'saturn')
  await wait(1150)
  assert.equal(await read('.inspectorHead h2'), 'Saturno')
  await action('follow')
  await wait(1020)
  await action('reverse')
  await open('scale')
  await action('relative', 1)
  await wait(1300)
  await shot(p, 'relative-saturn')
  await open('scale')
  await action('relative', 0)
  await action('note')
  await p.locator('#text').fill('Teste R L O')
  await p.keyboard.press('Space')
  assert.ok((await p.locator('#text').inputValue()).endsWith(' '))
  await action('saveEntry')
  await esc()
  await action('reset')
  await wait(1100)
})
await record('selectors', async () => {
  await visit('motion')
  await set('lab.offset', 32)
  await set('lab.motionTarget', 'jupiter')
  await action('preset', 'opposition')
  await shot(p, 'motion')
  assert.ok((await read('#diagram')).includes('Júpiter'))
  await esc()
  await open('settings')
  await set('lang', 'en')
  await esc()
  await visit('album')
  await action('collection', 'notes')
  await action('edit', 0)
  await p.fill('#entryTitle', 'Field note')
  await action('saveEntry')
  await p.fill('#findSaved', 'Field')
  assert.ok((await read('#saved')).includes('Field note'))
  await esc()
  await p.reload({ waitUntil: 'networkidle' })
  assert.equal(await p.locator('html').getAttribute('lang'), 'en')
  await visit('share')
  const cfg = JSON.parse(await p.locator('#public').inputValue())
  assert.ok(cfg.scene && !JSON.stringify(cfg).includes('Field note'))
  await esc()
  await visit('album')
  await p.setInputFiles('#file', {
    name: 'scene.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(cfg)),
  })
  await action('accept')
  await open('settings')
  await set('lang', 'pt-BR')
  await esc()
})
await record('highRes', async () => {
  await action('photo')
  await action('photoSettings')
  await action('shotSaturn')
  await set('hi', true)
  await set('photoLabels', true)
  await wait(1350)
  await action('capture')
  await p.locator('.captured').waitFor()
  await wait(200)
  const dimensions = await p.locator('dialog img').evaluate((img) => [img.naturalWidth, img.naturalHeight])
  assert.deepEqual(dimensions, [2880, 1800])
  await shot(p, 'high-res')
  await esc()
  await action('leavePhoto')
  return dimensions
})
await record('offline', async () => {
  await open('settings')
  await action('offline')
  await p.getByText(/Cópia local pronta|Local copy ready/).waitFor({ timeout: 20000 })
  await esc()
  await ctx.setOffline(true)
  await p.reload({ waitUntil: 'networkidle' })
  assert.ok(await p.locator('#hud').isVisible())
  await action('select', 'jupiter')
  await action('local')
  await wait(1200)
  await shot(p, 'offline')
  await visit('phase')
  await action('preset', 'solar')
  await esc()
  return await p.evaluate(async () => ({
    cached: (await (await caches.open((await caches.keys())[0])).keys()).length,
    online: navigator.onLine,
  }))
})
await ctx.setOffline(false)
await record('edgeCases', async () => {
  await p.evaluate(() => localStorage.setItem('observatory.v1', 'not json'))
  await p.reload({ waitUntil: 'domcontentloaded' })
  await wait(470)
  assert.ok((await read('#toast')).includes('inválidos'))
  await action('dismiss')
  await p.focus('#hud')
  await p.keyboard.press('/')
  await p.keyboard.type('tita')
  await p.keyboard.press('Enter')
  await p.keyboard.press('Escape')
  await open('settings')
  await set('large', true)
  await set('contrast', true)
  await esc()
  await p.setViewportSize({ width: 360, height: 720 })
  await visit('compare')
  await shot(p, 'mobile-compare')
  await esc()
  await visit('seasons')
  await shot(p, 'mobile-lab')
  await esc()
  const unnamed = await p.evaluate(
    () =>
      [...document.querySelectorAll('button')].filter(
        (e) => e.offsetWidth && !e.getAttribute('aria-label') && !e.title && !e.textContent.trim(),
      ).length,
  )
  return { unnamed }
})
fs.writeFileSync('validation/built.json', JSON.stringify(report, null, 2))
console.log(errors)
await browser.close()
