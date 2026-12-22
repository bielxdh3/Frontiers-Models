import fs from 'node:fs'
import { launch } from './browser.mjs'
const kind = process.argv[2] || 'free-throw'
const { browser, p, m, wait, skip, click, key } = await launch(1920, 1080, {
  recordVideo: { dir: 'output/playwright/video', size: { width: 1920, height: 1080 } },
})
const video = p.video()
const origin = Date.now()
const stamp = () => ((Date.now() - origin) / 1000).toFixed(1)
const until = async (t) => wait(Math.max(0, t * 1000 - (Date.now() - origin)))
const toggle = () => key('Space')
const raw = async (ms = 930) => {
  await key('p')
  await wait(ms)
  await key('p')
}
const drag = async (x, y, a, b, duration, steps = 36, button = 'left', peek = false) => {
  await m.move(x, y)
  await wait(200)
  await m.down({ button })
  let t = Date.now()
  for (let i = 1; i <= steps; i++) {
    await m.move(x + ((a - x) * i) / steps, y + ((b - y) * i) / steps)
    if (peek && i === Math.floor(steps * 0.29)) await key('p')
    if (peek && i === Math.floor(steps * 0.61)) await key('p')
    await wait(Math.max(0, t + (duration * i) / steps - Date.now()))
  }
  await m.up({ button })
}
const tool = async (id) => {
  console.log(stamp(), id)
  await click(id)
  await wait(480)
}
const earth = async (id = 3) => {
  await click('clear')
  await click('bodies')
  if (id !== 3) await p.locator('select').selectOption(String(id))
  await m.click(948, 444)
  await wait(270)
}
const hold = async (x, y, ms) => {
  await m.move(x, y)
  await m.down()
  await wait(ms)
  await m.up()
}
const slide = async (k, f) => {
  let a = await p.locator('#f-' + k).boundingBox()
  await m.click(a.x + a.width * f, a.y + a.height / 2)
}
try {
  await skip()
  await wait(700)
  await click('enter')
  await wait(490)
  await click('skip')
  if (kind === 'free-throw') {
    await wait(700)
    await click('clear')
    await tool('bodies')
    await m.click(745, 463)
    await wait(920)
    await p.locator('select').selectOption('4')
    await wait(400)
    await m.click(1445, 463)
    await wait(860)
    await tool('hand')
    await m.move(1445, 463)
    await wait(350)
    await drag(1445, 463, 1145, 463, 1040, 38)
    console.log(stamp(), 'released')
    await wait(3440)
    await raw(1220)
    await wait(1270)
    await drag(550, 610, 780, 527, 1300, 42, 'right')
    await wait(1630)
    await click('replay')
    await wait(2800)
    await drag(665, 531, 351, 396, 2100, 51, 'right')
    await until(27)
    await click('replay')
    await until(30)
  } else {
    const { toolbox } = await import('./toolbox.mjs')
    await toolbox({ p, m, wait, key, click, until, stamp, raw, drag, tool, earth, hold, slide, toggle })
  }
  console.log(stamp(), 'end')
} finally {
  await p.context().close()
  fs.copyFileSync(await video.path(), 'verification/' + kind + '.webm')
  await browser.close()
  console.log(fs.statSync('verification/' + kind + '.webm').size)
}
