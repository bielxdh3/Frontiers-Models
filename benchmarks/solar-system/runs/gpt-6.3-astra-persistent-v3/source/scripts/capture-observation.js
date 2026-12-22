import { session } from './session.js'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
const names = process.argv.slice(2)
const all = !names.length
await session(
  async ({ p, wait, click, key, shot, verify, away, errors, browser }) => {
    const selected = (k) => all || names.includes(k)
    const m = p.mouse
    const fly = async (place, ms = 3060) => {
      const b = p
        .locator('#places .name')
        .filter({ hasText: new RegExp('^' + place + '$') })
        .first()
      const { x, y, width, height } = await b.boundingBox()
      await m.click(x + width / 2, y + height / 2)
      await away()
      await wait(ms)
      const title = await p.locator('#info h2').textContent()
      assert.equal(title, place)
      console.log(place, 'ready', await p.locator('#places').innerText())
    }
    const home = async () => {
      await click('#home')
      await away()
      await wait(3110)
    }
    const hide = async (fn) => {
      await key('h')
      await wait(180)
      await fn()
      await key('h')
      await wait(480)
    }
    if (selected('opening')) {
      await wait(1750)
      await verify('01-opening')
      await p.locator('#hud').waitFor({ state: 'visible', timeout: 15000 })
      await away()
      await wait(715)
      await verify('02-overview')
      const timings = await p.evaluate(async () => {
        const t = []
        await new Promise((resolve) => {
          function mark(d) {
            t.push(d)
            if (t.length >= 181) resolve()
            else requestAnimationFrame(mark)
          }
          requestAnimationFrame(mark)
        })
        return t
      })
      const hz = 180000 / (timings.at(-1) - timings[0])
      const intervals = timings
        .slice(1)
        .map((t, i) => t - timings[i])
        .sort((a, b) => a - b)
      console.log('overview', hz, intervals[170])
      await writeFile(
        'output/playwright/overview-performance.json',
        JSON.stringify({ browser: browser.version(), hz, p95FrameMs: intervals[170], intervals }),
      )
    } else {
      await key('Enter')
      await p.locator('#hud').waitFor({ state: 'visible' })
    }
    await key('Space')
    await wait(500)
    if (selected('mars')) {
      await fly('Mars')
      await hide(async () => {
        await verify('25-mars')
      })
      await home()
    }
    if (selected('sun')) {
      await fly('Sun')
      await hide(async () => {
        await verify('03-sun-close')
      })
      await home()
    }
    if (selected('earth')) {
      await fly('Earth')
      await verify('04-earth-terminator')
      await home()
    }
    if (selected('jupiter')) {
      await fly('Jupiter')
      await verify('05-jupiter')
      await fly('Io')
      await hide(async () => {
        await verify('08-io')
      })
      await home()
    }
    if (selected('saturn')) {
      await fly('Saturn')
      await verify('06-saturn')
      await m.click(580, 410)
      await away()
      await wait(2140)
      await hide(async () => {
        await verify('07-inside-rings')
      })
      await home()
      await fly('Saturn')
      await fly('Enceladus')
      await m.wheel(0, -205)
      await wait(670)
      await hide(async () => {
        await verify('26-enceladus')
      })
      await home()
    }
    if (selected('scale')) {
      await click('#true')
      await away()
      await wait(1750)
      await verify('09-proportional')
    }
    console.log('errors', errors)
  },
  { dir: 'dist', offline: true },
)
