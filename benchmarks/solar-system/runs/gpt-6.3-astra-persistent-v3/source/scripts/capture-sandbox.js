import { session } from './session.js'
import assert from 'node:assert/strict'
const options = process.argv.slice(2)
const choose = (k) => !options.length || options.includes(k)
await session(
  async ({ p, wait, click, key, shot, verify, away, errors }) => {
    const m = p.mouse
    const tool = (nm) => click('[data-tool="' + nm + '"]')
    const scenario = async (i) => {
      await click('#scenarios')
      await click('[data-scene="' + i + '"]')
      await away()
      console.log('Playing scene', i)
      return Date.now()
    }
    const hide = async (fn) => {
      await key('h')
      await wait(150)
      await fn()
      await key('h')
      await wait(485)
    }
    const pause = async () => {
      await key('Space')
      await wait(151)
    }
    const pan = async (dx, dy) => {
      await m.move(953, 464)
      await m.down({ button: 'right' })
      await m.move(953 + dx, 464 + dy, { steps: 10 })
      await m.up({ button: 'right' })
      await away()
      await wait(180)
    }
    const wheel = async (dy) => {
      await m.wheel(0, dy)
      await wait(600)
    }
    const clear = async () => {
      await click('#clear')
      await wait(185)
    }
    await key('Enter')
    await wait(665)
    await click('#sandbox')
    await m.move(75, 650)
    await wait(840)
    if (choose('ui')) await verify('10-sandbox')
    await click('#lesson .flat')
    if (choose('ui')) {
      await tool('launch')
      for (const [width, height, id] of [
        [1280, 720, '20-ui-1280'],
        [2560, 1440, '21-ui-2560'],
      ]) {
        await p.setViewportSize({ width, height })
        await m.move(9, Math.round(0.74 * height))
        await wait(910)
        await verify(id)
      }
      await p.setViewportSize({ width: 1920, height: 1080 })
      await wait(380)
    }
    if (choose('birth')) {
      await scenario(3)
      await wait(3610)
      await pause()
      await verify('11-before-contact')
      await key('Space')
      await wait(1145)
      await pause()
      await shot('before-pan')
      await pan(-73, 119)
      await wheel(125)
      await verify('12-contact')
      await key('p')
      await wait(300)
      console.log('At contact', await p.locator('#meter').innerText())
      await verify('14-particles')
      await key('p')
      await tool('xray')
      await m.click(960, 495)
      await p.locator('#opt-cut').press('ArrowRight')
      await p.locator('#opt-cut').press('ArrowRight')
      await p.locator('#opt-cut').press('ArrowRight')
      await away()
      await wait(300)
      await verify('24-xray')
      await key('Escape')
      await wait(240)
      await wheel(395)
      await key('Space')
      await wait(5100)
      await shot('orbit-5')
      await wait(5200)
      await shot('orbit-10')
      await wait(5450)
      await shot('orbit-16')
      await wait(5020)
      await pause()
      await hide(() => verify('13-debris-disc'))
    }
    if (choose('grazing')) {
      await scenario(1)
      await wait(9570)
      await pause()
      await hide(() => verify('15-grazing'))
    }
    if (choose('fast')) {
      await scenario(2)
      await wait(8120)
      await pause()
      await wheel(270)
      await hide(() => verify('16-shattered'))
    }
    if (choose('hole')) {
      const start = await scenario(4)
      for (const t of [5250, 7530, 8910, 10250, 13500, 16800]) {
        await wait(Math.max(1, t + start - Date.now()))
        await shot('tide-' + t)
      }
      await pause()
      await hide(() => verify('parabolic-stream'))
    }
    if (choose('tools')) {
      await clear()
      await m.click(960, 490)
      await m.move(77, 660)
      await wait(710)
      await verify('19-empty-space')
      await tool('laser')
      await m.move(754, 395)
      await m.down()
      for (let j = 1; j <= 42; j++) {
        await m.move(754 + 9.9 * j, 395 + 4.05 * j)
        await wait(6)
      }
      await verify('18-laser')
      await m.up()
      await clear()
      await tool('sculpt')
      for (let j = 0; j <= 130; j++) {
        const theta = (j / 130) * Math.PI * 2
        const x = 16 * Math.sin(theta) ** 3,
          y = 13 * Math.cos(theta) - 5 * Math.cos(2 * theta) - 2 * Math.cos(3 * theta) - Math.cos(4 * theta)
        await m.move(921 + x * 18, 414 - y * 18)
        if (!j) await m.down()
      }
      await m.up()
      await m.move(43, 620)
      await wait(355)
      await verify('22-sculpt')
      await click('#restart')
      await wait(655)
      await tool('supernova')
      await m.click(815, 490)
      await away()
      await wait(3180)
      await verify('23-supernova')
    }
    assert.equal(errors.length, 0)
    console.log('Done')
  },
  { dir: 'dist', offline: true },
)
