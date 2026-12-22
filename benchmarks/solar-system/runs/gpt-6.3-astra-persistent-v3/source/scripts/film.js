import { session } from './session.js'
import { copyFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const which = process.argv[2] || 'free-throw'
const log = []
const videoFile = await session(
  async ({ p, wait, click, key, away, errors, video }) => {
    const m = p.mouse
    const start = Date.now()
    const time = () => ((Date.now() - start) / 1000).toFixed(2)
    const note = (action, extra = '') => {
      const row = { seconds: +time(), action, extra }
      log.push(row)
      console.log(JSON.stringify(row))
    }
    const select = async (nm) => {
      await click('[data-tool="' + nm + '"]')
      await wait(170)
      await m.move(1444, 727)
      assert.equal(await p.locator('#tools button.active').getAttribute('data-tool'), nm)
      note(nm)
    }
    const clear = async () => {
      await click('#clear')
      await wait(238)
    }
    const place = async (x = 960, y = 490) => {
      await m.move(x, y)
      await wait(200)
      await m.click(x, y)
      await wait(290)
    }
    const earth = async () => {
      await clear()
      await place()
    }
    const drag = async (x, y, tx, ty, count = 26, ms = 900) => {
      await m.move(x, y)
      await wait(180)
      await m.down()
      const t = Date.now()
      for (let i = 1; i <= count; i++) {
        await m.move(x + ((tx - x) * i) / count, y + ((ty - y) * i) / count)
        if (i < count) await wait(Math.max(0, t + (ms * i) / count - Date.now()))
      }
      await m.up()
    }
    const dots = async (window = 1150) => {
      await key('p')
      await wait(240)
      const text = await p.locator('#meter').innerText()
      note('P', text)
      assert.ok(!/^0 particles/.test(text))
      await wait(window - 240)
      await key('p')
    }
    const dial = async (id, fraction) => {
      const loc = p.locator('#opt-' + id)
      const box = await loc.boundingBox()
      await m.click(box.x + 7 + fraction * (box.width - 14), box.y + box.height * 0.5)
      await wait(280)
    }
    const orbit = async () => {
      await p.locator('#panel [data-body="moon"]').click()
      await p.locator('#panel [data-value="true"]').click()
      await place(1420, 466)
    }
    const turn = async (dx, dy) => {
      await m.move(970, 495)
      await m.down({ button: 'right' })
      for (let i = 0; i < 52; i++) {
        await m.move(970 + (dx * i) / 51, 495 + (dy * i) / 51)
        await wait(19)
      }
      await m.up({ button: 'right' })
    }
    await wait(500)
    await key('Enter')
    await wait(850)
    await click('#sandbox')
    await wait(465)
    await click('#lesson .flat')
    await wait(360)
    if (which === 'free-throw') {
      await clear()
      await key('Space')
      note('pause and place Earth')
      await place(576, 539)
      await wait(485)
      await click('[data-body="mars"]')
      await wait(220)
      await place(1410, 440)
      note('place Mars')
      await select('hand')
      await wait(315)
      await m.click(1410, 440)
      await wait(495)
      await m.move(1410, 440)
      await m.down()
      const t = Date.now()
      for (let j = 1; j <= 32; j++) {
        await m.move(1410 - 7.5 * j, 440 + 1.98 * j)
        if (j < 32) await wait(Math.max(1, t + (945 * j) / 32 - Date.now()))
      }
      await m.up()
      note('release Mars')
      await wait(235)
      await key('Space')
      await m.move(85, 740)
      await wait(1490)
      await key('h')
      await wait(6040)
      await key('h')
      await wait(480)
      await dots(1450)
      await wait(725)
      await key('h')
      await wait(420)
      await turn(-165, 78)
      await wait(380)
      await m.wheel(0, 295)
      await wait(2270)
      await key('h')
      await away()
      await wait(1800)
    } else if (which === 'toolbox') {
      const ctx = {
        p,
        wait,
        key,
        m,
        click,
        away,
        note,
        select,
        clear,
        place,
        earth,
        drag,
        dots,
        dial,
        orbit,
        turn,
      }
      const { tour } = await import('./film-tools.js')
      await tour(ctx)
    } else throw Error('unknown movie')
    note('finished')
    assert.equal(errors.length, 0)
  },
  { dir: 'dist', offline: true, record: true, timeout: 7000 },
)
await copyFile(videoFile, 'verification/' + which + '.webm')
await writeFile('output/playwright/' + which + '.json', JSON.stringify(log, null, 2))
await writeFile('verification/' + which + '-events.json', JSON.stringify(log, null, 2))
