import { launch } from './browser.mjs'
const { p, browser, wait, skip, shot, click, key, m } = await launch()
try {
  await skip()
  await click('enter')
  await click('skip')
  await click('clear')
  await click('bodies')
  await m.click(960, 530)
  await wait(420)
  await click('hand')
  await m.dblclick(960, 530, { delay: 65 })
  await wait(2700)
  await shot('arrival')
  await click('laser')
  await m.move(727, 413)
  await m.down()
  for (let i = 0; i <= 42; i++) {
    await m.move(727 + 10.7 * i, 413 + i * 6)
    await wait(12)
  }
  await wait(130)
  await shot('verification/18-laser')
  await m.up()
  await wait(200)
  await key('p')
  await wait(250)
  console.log(await p.locator('#count').innerText())
  await key('p')
  await click('clear')
  await click('sculpt')
  await wait(450)
  const point = (t) => [
    960 + 244 * Math.sin(t) ** 3,
    413 - 15.25 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
  ]
  await m.move(...point(0))
  await m.down()
  for (let i = 1; i <= 171; i++) await m.move(...point((i * Math.PI * 2) / 171))
  await m.up()
  await wait(200)
  await shot('verification/22-sculpt')
  await click('release')
  await wait(3300)
  await shot('afterSculpt')
} finally {
  await browser.close()
}
