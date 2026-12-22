import { session } from './session.js'
const options = process.argv.slice(2)
await session(
  async ({ p, click, key, wait, shot, errors }) => {
    const m = p.mouse
    const record = async (name) => {
      await wait(315)
      console.log(
        name,
        await p.locator('#rate').textContent(),
        (await p.locator('#panel').innerText()).slice(0, 24),
      )
      await shot('qa-' + name)
      if (errors.length) throw Error(errors[0])
    }
    const tool = (nm) => click('[data-tool="' + nm + '"]')
    const drag = async (x, y, dx, dy, n = 10, span = 255) => {
      await m.move(x, y)
      await m.down()
      for (let i = 1; i <= n; i++) {
        await m.move(x + (i * dx) / n, y + (i * dy) / n)
        await wait(span / n)
      }
      await m.up()
    }
    const earth = async () => {
      await click('#clear')
      await m.click(960, 490)
      await wait(270)
    }
    await key('Enter')
    await wait(550)
    await click('#sandbox')
    await click('#lesson .accent')
    await wait(400)
    await tool('hand')
    await record('lesson')
    await drag(1328, 490, -221, 0, 16, 385)
    await record('throw')
    await wait(2800)
    await record('hand')
    for (const name of options) {
      await earth()
      await tool(name)
      await wait(130)
      if (name === 'launch') {
        await m.click(960, 490)
        await wait(3800)
      }
      if (name === 'pull') {
        await m.move(1080, 395)
        await m.down()
        await m.move(1260, 230, { steps: 9 })
        await wait(800)
        await m.up()
      }
      if (name === 'spin') {
        await drag(1071, 430, -221, 71, 20, 280)
        await wait(750)
      }
      if (name === 'swarm') {
        await drag(516, 425, 253, 56, 12, 530)
        await wait(830)
      }
      if (name === 'ring') {
        await drag(960, 490, 516, 0)
        await wait(630)
      }
      if (name === 'sculpt') {
        await click('#clear')
        await tool('sculpt')
        await m.move(745, 350)
        await m.down()
        for (const [x, y] of [
          [961, 608],
          [1179, 350],
          [1250, 460],
          [960, 758],
          [675, 460],
          [745, 350],
        ])
          await m.move(x, y, { steps: 9 })
        await m.up()
        await record('paint')
        await key('Space')
        await wait(700)
      }
      if (name === 'slice') {
        await drag(650, 350, 620, 288)
        await wait(1100)
      }
      if (name === 'bomb') {
        await m.move(957, 466)
        await m.down()
        await wait(1580)
        await m.up()
        await wait(1200)
      }
      if (name === 'hole') {
        await m.click(1370, 500)
        await wait(1280)
      }
      if (name === 'mass') {
        await m.click(960, 490)
        await p.locator('#opt-radius').focus()
        await key('End')
      }
      if (name === 'heat' || name === 'laser') {
        await m.move(836, 447)
        await m.down()
        await wait(630)
        await m.move(1110, 533, { steps: 30 })
        await m.up()
      }
      if (name === 'material') {
        await click('[data-value="2"]')
        await m.click(960, 490)
      }
      if (name === 'clone') {
        await drag(960, 490, -549, -60, 20, 400)
      }
      if (name === 'gravity') {
        await p.locator('#opt-gravity').focus()
        await key('Home')
      }
      if (name === 'anti') {
        await m.click(1023, 407)
        await wait(1180)
      }
      if (name === 'xray') {
        await m.click(960, 470)
        await wait(550)
      }
      await record(name)
    }
  },
  { timeout: 6500 },
)
