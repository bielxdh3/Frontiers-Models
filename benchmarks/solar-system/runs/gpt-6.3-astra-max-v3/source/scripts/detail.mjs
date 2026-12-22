import { launch } from './browser.mjs'
const { p, browser, m, wait, skip, click, key, shot, fly } = await launch()
const save = async (name) => {
  await wait(160)
  await shot('verification/' + name)
}
const drag = async (x, y, a, b) => {
  await m.move(x, y)
  await m.down({ button: 'right' })
  await m.move(a, b, { steps: 18 })
  await m.up({ button: 'right' })
  await wait(380)
}
try {
  await skip()
  await fly('Jupiter')
  await save('05-jupiter')
  await click('home')
  await wait(2750)
  await fly('Saturn')
  await save('06-saturn')
  await key('h')
  await m.wheel(0, -870)
  await wait(1000)
  await drag(910, 400, 910, 460)
  await save('07-inside-rings')
  await key('h')
  await click('home')
  await wait(2800)
  await click('scale')
  await wait(1500)
  await save('09-proportional')
  await click('explore')
  await wait(1500)
  await click('enter')
  await click('skip')
  await m.move(1030, 880)
  await wait(450)
  await save('10-sandbox')
  await click('launch')
  for (const [width, height, id] of [
    [1280, 720, '20-ui-1280'],
    [2560, 1440, '21-ui-2560'],
  ]) {
    await p.setViewportSize({ width, height })
    await wait(710)
    await save(id)
  }
  await p.setViewportSize({ width: 1920, height: 1080 })
  await wait(400)
  await click('clear')
  await click('bodies')
  await m.click(965, 446)
  await click('hand')
  await m.click(450, 780)
  await save('19-empty-space')
  await m.dblclick(965, 446, { delay: 90 })
  await wait(2800)
  await click('laser')
  await m.move(718, 420)
  await m.down()
  for (let i = 0; i <= 40; i++) {
    await m.move(718 + 11.3 * i, 420 + i * 6.2)
    await wait(12)
  }
  await save('18-laser')
  await m.up()
  await click('clear')
  await click('sculpt')
  for (let i = 0; i <= 162; i++) {
    const t = (i * Math.PI * 2) / 162
    const x = 960 + 16 * (16 * Math.sin(t) ** 3),
      y = 411 - 16 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
    await m.move(x, y)
    if (!i) await m.down()
  }
  await m.up()
  await m.move(1790, 456)
  await save('22-sculpt')
} finally {
  await browser.close()
}
