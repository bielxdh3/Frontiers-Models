import { launch } from './browser.mjs'
import fs from 'node:fs'
const { p, browser, m, wait, start, click, key, shot, fly } = await launch()
const save = async (name) => shot('verification/' + name)
const overview = async () => {
  await click('home')
  await wait(2600)
}
const drag = async (x, y, a, b) => {
  await m.move(x, y)
  await m.down({ button: 'right' })
  await m.move(a, b, { steps: 20 })
  await m.up({ button: 'right' })
  await wait(350)
}
try {
  await start()
  await wait(1990)
  await save('01-opening')
  await p.waitForSelector('#enter', { timeout: 14000 })
  await wait(540)
  await save('02-overview')
  const rate = await p.evaluate(
    () =>
      new Promise((resolve) => {
        let start = performance.now(),
          n = 0,
          prev = start,
          times = []
        function refresh(stamp) {
          times.push(stamp - prev)
          prev = stamp
          n++
          if (stamp - start > 2500)
            resolve({
              fps: (n * 1000) / (stamp - start),
              frames: n,
              ms: stamp - start,
              p95: times.sort((a, b) => a - b)[Math.floor(n * 0.95)],
            })
          else requestAnimationFrame(refresh)
        }
        requestAnimationFrame(refresh)
      }),
  )
  console.log('fps', rate)
  fs.writeFileSync('output/overview.json', JSON.stringify(rate))
  await fly('Sun')
  await save('03-sun-close')
  await overview()
  await fly('Earth')
  await drag(1050, 500, 960, 495)
  await save('04-earth-terminator')
  await overview()
  await fly('Jupiter')
  await save('05-jupiter')
  await fly('Io')
  await save('08-io')
  await overview()
  await fly('Saturn')
  await save('06-saturn')
  await fly('Enceladus')
  await save('26-enceladus')
  await overview()
  await fly('Mars')
  await save('25-mars')
  await overview()
  await click('scale')
  await wait(1460)
  await save('09-proportional')
  await click('explore')
  await wait(1420)
  await fly('Saturn')
  await key('h')
  await m.wheel(0, -870)
  await wait(1050)
  await drag(910, 400, 910, 461)
  await save('07-inside-rings')
  await drag(910, 400, 910, 465)
  await shot('ring2')
  await drag(910, 400, 910, 392)
  await shot('ring3')
} finally {
  await browser.close()
}
