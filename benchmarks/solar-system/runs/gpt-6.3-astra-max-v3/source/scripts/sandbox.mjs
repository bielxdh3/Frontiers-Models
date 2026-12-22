import { launch } from './browser.mjs'
import fs from 'node:fs'
const { p, browser, m, wait, skip, click, key, shot } = await launch()
const save = async (name) => {
  await wait(110)
  await shot('verification/' + name)
}
const scene = async (i) => {
  await click('scenes')
  await p.locator('[data-scene="' + i + '"]').click()
  await m.move(220, 600)
}
const timing = (ms) =>
  p.evaluate(
    (ms) =>
      new Promise((resolve) => {
        let start = performance.now(),
          n = 0,
          prev = start,
          times = []
        function refresh(stamp) {
          times.push(stamp - prev)
          prev = stamp
          n++
          if (stamp - start > ms)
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
    ms,
  )
try {
  await skip()
  await click('enter')
  await click('skip')
  await m.move(560, 860)
  await wait(700)
  await save('10-sandbox')
  await click('launch')
  for (const [width, height, id] of [
    [1280, 720, '20-ui-1280'],
    [2560, 1440, '21-ui-2560'],
  ]) {
    await p.setViewportSize({ width, height })
    await wait(560)
    await save(id)
  }
  await p.setViewportSize({ width: 1920, height: 1080 })
  await wait(380)
  await scene(3)
  await wait(2710)
  await save('11-before-contact')
  await wait(745)
  await key('Space')
  await save('12-contact')
  await key('p')
  await wait(230)
  await save('14-particles')
  await key('p')
  await click('xray')
  await m.click(915, 495)
  await m.move(1540, 810)
  await wait(240)
  await save('24-xray')
  await click('hand')
  await key('Space')
  await wait(3920)
  await shot('ejecta')
  let speed = await p.locator('#speed').boundingBox()
  await m.click(speed.x + speed.width * 0.56, speed.y + 2)
  await m.move(150, 500)
  await wait(2350)
  await shot('orbital1')
  await wait(4200)
  await save('13-debris-disc')
  await wait(4650)
  await shot('orbital2')
  await wait(6100)
  await shot('orbital3')
  await scene(1)
  await wait(4270)
  await save('15-grazing')
  await scene(2)
  await wait(2300)
  const stats = await timing(1740)
  console.log('fast', stats)
  fs.writeFileSync('output/fast.json', JSON.stringify(stats))
  await save('16-shattered')
  await key('p')
  await wait(220)
  await shot('fastCount')
  console.log(await p.locator('#count').textContent())
  await key('p')
  await scene(4)
  await wait(11400)
  await save('parabolic')
  await click('clear')
  await click('hole')
  const mass = await p.locator('#f-holeMass').boundingBox()
  await m.click(mass.x + mass.width * 0.315, mass.y + mass.height / 2)
  await m.click(878, 514)
  await click('bodies')
  await p.locator('[data-field="orbit"][data-value="1"]').click()
  await m.click(1305, 514)
  await click('hand')
  await m.click(1520, 751)
  await m.move(520, 330)
  await m.down({ button: 'right' })
  await m.move(520, 502, { steps: 15 })
  await m.up({ button: 'right' })
  await m.wheel(0, 188)
  await wait(7430)
  await shot('winding')
  await wait(1140)
  await save('17-black-hole')
  await wait(1130)
  await shot('winding2')
  await click('clear')
  await click('bodies')
  await m.click(954, 436)
  await click('hand')
  await m.click(530, 620)
  await wait(760)
  await save('19-empty-space')
  await click('hand')
  await m.dblclick(954, 436, { delay: 100 })
  await wait(2600)
  await click('laser')
  await m.move(713, 389)
  await m.down()
  for (let i = 0; i <= 42; i++) {
    await m.move(713 + 11.4 * i, 389 + i * 6.6)
    await wait(22)
  }
  await save('18-laser')
  await m.up()
  await click('clear')
  await click('sculpt')
  for (let i = 0; i <= 154; i++) {
    const t = (i * Math.PI * 2) / 154
    const x = 960 + 17 * (16 * Math.sin(t) ** 3),
      y = 428 - 17 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
    await m.move(x, y)
    if (!i) await m.down()
  }
  await m.up()
  await m.move(1710, 445)
  await save('22-sculpt')
  await click('restart')
  await click('nova')
  await m.click(960, 540)
  await m.move(340, 500)
  await wait(3900)
  await save('23-supernova')
} finally {
  await browser.close()
}
