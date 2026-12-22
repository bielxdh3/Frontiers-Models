import { launch } from './browser.mjs'
const { p, browser, wait, skip, click, key, shot, m } = await launch()
try {
  await skip()
  await click('enter')
  await click('skip')
  await click('scenes')
  await p.locator('[data-scene="3"]').click()
  await wait(6050)
  const slider = await p.locator('#speed').boundingBox()
  await m.click(slider.x + slider.width * 0.59, slider.y + 1)
  await m.move(520, 785)
  const start = Date.now()
  for (let seconds of [7, 12, 18, 23, 26, 30, 35, 41, 46, 52, 60, 68]) {
    await wait(Math.max(0, start + seconds * 1000 - Date.now()))
    await shot('late' + seconds)
    console.log(await p.locator('#speedtxt').innerText())
  }
  await click('scenes')
  await p.locator('[data-scene="0"]').click()
  await wait(6900)
  await click('launch')
  await p.locator('select').selectOption('10')
  for (let i = 1; i <= 2; i++) {
    await m.move(960, 470)
    await wait(380)
    await m.click(960, 470)
    await m.move(360, 630)
    await wait(3520)
    await shot('repeat' + i)
    await key('p')
    await wait(250)
    console.log('Impact', i + 1, await p.locator('#count').innerText())
    await key('p')
    await wait(2950)
  }
} finally {
  await browser.close()
}
