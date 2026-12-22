import { session } from './session.js'
import { mkdir, writeFile } from 'node:fs/promises'
await session(
  async ({ p, context, browser, key, click, away, wait }) => {
    const cdp = await context.newCDPSession(p)
    const data = []
    cdp.on('Tracing.dataCollected', (packet) => {
      for (const row of packet.value)
        if (row.name === 'FireAnimationFrame' && row.ph === 'X') data.push(row.ts / 1000)
    })
    const trace = async (ms) => {
      data.length = 0
      const end = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve))
      await cdp.send('Tracing.start', { categories: 'devtools.timeline', transferMode: 'ReportEvents' })
      await wait(ms)
      await cdp.send('Tracing.end')
      await end
      data.sort((a, b) => a - b)
      const time = data.filter((v, i) => !i || v - data[i - 1] > 2)
      const samples = time.slice(1).map((v, i) => v - time[i])
      const ordered = [...samples].sort((a, b) => a - b)
      const result = {
        callbacks: time.length,
        durationMs: time.at(-1) - time[0],
        fps: (1000 * samples.length) / (time.at(-1) - time[0]),
        p50Ms: ordered[Math.floor(ordered.length * 0.5)],
        p95Ms: ordered[Math.floor(ordered.length * 0.95)],
        above33ms: samples.filter((v) => v > 33.9).length,
        longestMs: ordered.at(-1),
      }
      console.log(result)
      return { ...result, intervalsMs: samples }
    }
    await key('Enter')
    await away()
    await wait(1400)
    const overview = await trace(6000)
    await click('#sandbox')
    await click('#lesson .flat')
    await click('#scenarios')
    await click('[data-scene="2"]')
    await away()
    await wait(3090)
    const fast = await trace(7600)
    await key('p')
    await wait(610)
    fast.counter = await p.locator('#meter').innerText()
    console.log('Solver counter', fast.counter)
    await cdp.detach()
    await mkdir('verification', { recursive: true })
    await writeFile(
      'verification/frame-times.json',
      JSON.stringify(
        {
          browser: browser.version(),
          viewport: '1920x1080',
          event: 'DevTools FireAnimationFrame on the normal view, callbacks within 2 ms coalesced',
          overview,
          fast,
        },
        (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v),
        2,
      ),
    )
  },
  { dir: 'dist', offline: true },
)
