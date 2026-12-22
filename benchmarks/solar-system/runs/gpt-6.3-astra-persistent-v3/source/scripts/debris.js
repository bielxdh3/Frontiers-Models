import { session } from './session.js'
import { copyFile } from 'node:fs/promises'
const label = process.argv[2] || 'disc'
await session(
  async ({ p, wait, click, key, away, shot, errors }) => {
    const m = p.mouse
    const pause = async () => {
      await key('Space')
      await wait(200)
    }
    const turn = async (dx, dy) => {
      await m.move(927, 440)
      await m.down({ button: 'right' })
      await m.move(927 + dx, 440 + dy, { steps: 13 })
      await m.up({ button: 'right' })
      await away()
    }
    const zoom = async (by) => {
      await m.wheel(0, by)
      await wait(680)
    }
    const speed = async (index) => {
      await p.locator('#speed').press('Home')
      for (let i = 0; i < index; i++) await p.locator('#speed').press('ArrowRight')
    }
    await key('Enter')
    await wait(575)
    await click('#sandbox')
    await click('#lesson .flat')
    await click('#scenarios')
    await click('[data-scene="3"]')
    await away()
    await wait(3180)
    await pause()
    await shot(label + '-before')
    await key('Space')
    await wait(2030)
    await pause()
    await turn(36, 59)
    await zoom(76)
    await shot(label + '-contact')
    await key('p')
    await wait(360)
    await shot(label + '-points')
    console.log(await p.locator('#meter').innerText())
    await key('p')
    await click('[data-tool=xray]')
    await m.click(920, 505)
    await p.locator('#opt-cut').press('Home')
    for (let j = 0; j < 6; j++) await p.locator('#opt-cut').press('PageUp')
    await m.move(50, 1050)
    await wait(290)
    await shot(label + '-xray')
    await key('Escape')
    await zoom(526)
    await speed(10)
    await key('h')
    await wait(155)
    await key('Space')
    const start = Date.now()
    for (const elapsed of [1350, 2630, 4140, 5950, 7550, 9800, 13000]) {
      await wait(Math.max(10, start + elapsed - Date.now()))
      await shot(label + '-' + elapsed)
    }
    await pause()
    await turn(89, -175)
    await zoom(338)
    await shot(label + '-wide')
    await key('Space')
    await wait(6470)
    await pause()
    await shot(label + '-later')
    await turn(-277, -110)
    await shot(label + '-rim')
    console.log('errors', errors)
  },
  { dir: 'dist', offline: true },
)
for (const [frame, destination] of Object.entries({
  before: '11-before-contact',
  contact: '12-contact',
  wide: '13-debris-disc',
  points: '14-particles',
  xray: '24-xray',
  2630: 'return-stream',
}))
  await copyFile('output/playwright/' + label + '-' + frame + '.png', 'verification/' + destination + '.png')
