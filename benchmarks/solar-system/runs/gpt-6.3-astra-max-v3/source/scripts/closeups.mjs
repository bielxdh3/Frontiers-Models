import { launch } from './browser.mjs'
const { p, browser, wait, skip, shot, click, key, m, fly } = await launch(1920, 1080)
const drag = async (x, y) => {
  await m.move(870, 410)
  await m.down({ button: 'right' })
  await m.move(870 + x, 410 + y, { steps: 16 })
  await m.up({ button: 'right' })
  await wait(220)
}
try {
  await skip()
  await key('Space')
  await fly('Earth')
  await m.wheel(0, -90)
  await wait(500)
  await drag(-105, 8)
  await shot('verification/04-earth-terminator')
  await drag(-80, -16)
  await shot('darkland')
  await click('home')
  await wait(2600)
  await fly('Mars')
  await shot('valles1')
  await drag(-71, -64)
  await m.wheel(0, -149)
  await wait(650)
  await shot('verification/25-mars')
  await drag(104, 20)
  await shot('valles3')
} finally {
  await browser.close()
}
