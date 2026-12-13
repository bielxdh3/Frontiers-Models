import { launch } from './start.js'
import fs from 'node:fs'
const { page: p, browser } = await launch(),
  cdp = await p.context().newCDPSession(p)
const report = { version: browser.version(), samples: [], errors: [] }
p.on('pageerror', (e) => report.errors.push(e.message))
await p.setViewportSize({ width: 1280, height: 800 })
await p.emulateMedia({ reducedMotion: 'reduce' })
await p.waitForTimeout(500)
report.context = await p.evaluate(() => {
  const gl = document.querySelector('#space').getContext('webgl2')
  return {
    renderer: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
    bytes: performance.getEntriesByType('resource').reduce((sum, r) => sum + r.transferSize, 0),
    assets: performance
      .getEntriesByType('resource')
      .filter((r) => r.name.includes('webp'))
      .reduce((sum, r) => sum + r.transferSize, 0),
    cores: navigator.hardwareConcurrency,
  }
})
async function sample(name) {
  await p.waitForTimeout(460)
  const result = await p.evaluate(async () => {
    const start = performance.now(),
      dt = []
    let prev = start
    const c = document.querySelector('#space')
    await new Promise((done) =>
      requestAnimationFrame(function test(now) {
        if (now > prev) dt.push(now - prev)
        prev = now
        if (now - start < 2450) requestAnimationFrame(test)
        else done()
      }),
    )
    dt.sort((a, b) => a - b)
    const ms = (x) => Math.round(dt[Math.floor(dt.length * x)])
    return {
      fps: +((1000 * dt.length) / (prev - start)).toFixed(1),
      medianMs: ms(0.5),
      p95Ms: ms(0.95),
      resolution: [c.width, c.height],
    }
  })
  Object.assign(result, await cdp.send('Memory.getDOMCounters'))
  report.samples.push({ name, ...result })
  console.log(name, result)
}
const click = async (a, v) =>
  p.evaluate(
    ([a, v]) => {
      const root = document.querySelector('dialog[open]') || document,
        b = root.querySelector('[data-act="' + a + '"]' + (v ? '[data-value="' + v + '"]' : ''))
      if (!b) throw Error('missing ' + a)
      const start = performance.now()
      b.click()
      return performance.now() - start
    },
    [a, v],
  )
const open = (id) => click('open', id)
await click('dismiss')
await sample('overview')
report.clickHandlerMs = await click('select', 'earth')
await click('focus')
await sample('earth')
await click('select', 'saturn')
await click('focus')
await sample('saturn')
await click('select', 'jupiter')
await click('local')
await sample('jovian moons')
await open('tools')
await open('compare')
await sample('comparison')
await click('close')
await open('tools')
await open('orbit')
await click('run')
await sample('experiment')
await click('close')
await click('reset')
await open('speed')
await click('rate', '2592000')
await click('close')
await sample('high rate')
await cdp.send('HeapProfiler.collectGarbage')
report.before = await cdp.send('Memory.getDOMCounters')
report.before.heap = (await cdp.send('Runtime.getHeapUsage')).usedSize
for (let round = 0; round < 2; round++) {
  for (let i = 0; i < 4; i++) {
    await open('tools')
    await open('phase')
    await click('close')
    await click('select', i % 2 ? 'saturn' : 'earth')
    await click('focus')
    await click('photo')
    await click('capture')
    await p.waitForSelector('.captured')
    await click('close')
    await click('leavePhoto')
    await click('close')
    await click('reset')
  }
  await p.waitForTimeout(700)
  await cdp.send('HeapProfiler.collectGarbage')
  report.after = await cdp.send('Memory.getDOMCounters')
  report.after.heap = (await cdp.send('Runtime.getHeapUsage')).usedSize
  if (round === 0) report.warm = report.after
}
report.visibility = await p.evaluate(async () => {
  const { S } = await import(
    performance.getEntriesByType('resource').find((e) => e.name.includes('/src/store.js')).name
  )
  const before = S.clock.t
  Object.defineProperty(document, 'hidden', { value: true, configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
  await new Promise((r) => setTimeout(r, 700))
  const during = S.clock.t
  delete document.hidden
  document.dispatchEvent(new Event('visibilitychange'))
  await new Promise((r) => requestAnimationFrame(r))
  return [before === during, S.clock.t === during, S.clock.playing]
})
console.log(report.before, report.warm, report.after, report.context, report.visibility)
fs.writeFileSync('validation/perf' + (process.argv[2] || '') + '.json', JSON.stringify(report, null, 2))
await browser.close()
