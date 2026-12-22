// Isolate each tool on a small, paused cloud with no parent body.
// Use only the public controls and check counts from particle view.
import { session } from './session.js'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
const results = []
await session(
  async ({ p, key, click, wait, shot, away, errors }) => {
    const m = p.mouse
    const tool = (name) => click('[data-tool="' + name + '"]')
    const drag = async (x, y, u, v, hold = 0) => {
      await m.move(x, y)
      await m.down()
      await m.move(u, v, { steps: 11 })
      if (hold) await wait(hold)
      await m.up()
    }
    const meter = async () => {
      await key('p')
      await p.locator('#meter').waitFor({ state: 'visible' })
      await wait(95)
      const n = Number((await p.locator('#meter b').innerText()).replaceAll(',', ''))
      await key('p')
      return n
    }
    await key('Enter')
    await wait(550)
    await click('#sandbox')
    await click('#lesson .flat')
    for (const name of [
      'hand',
      'launch',
      'pull',
      'spin',
      'bodies',
      'swarm',
      'ring',
      'sculpt',
      'laser',
      'slice',
      'bomb',
      'hole',
      'mass',
      'heat',
      'material',
      'clone',
      'gravity',
      'supernova',
      'anti',
      'xray',
    ]) {
      await click('#clear')
      await key('Space')
      await tool('swarm')
      await p.locator('#opt-density').press('End')
      await m.click(640, 327)
      await wait(130)
      const before = await meter()
      assert.equal(before, 267)
      await tool(name)
      if (name === 'hand' || name === 'clone') await drag(640, 327, 804, 370, 190)
      if (name === 'launch') {
        await click('[data-body=vesta]')
        await m.click(640, 327)
        await wait(2910)
      }
      if (['pull', 'spin', 'laser', 'heat', 'bomb'].includes(name)) await drag(640, 327, 668, 302, 290)
      if (name === 'bodies') await m.click(827, 330)
      if (name === 'swarm') await drag(497, 317, 689, 343)
      if (name === 'ring') await drag(640, 327, 752, 364)
      if (name === 'slice') await drag(518, 300, 770, 356)
      if (name === 'sculpt') {
        await drag(579, 294, 706, 372)
        await key('Space')
      }
      if (name === 'hole') await m.click(764, 328)
      if (name === 'mass') {
        await m.click(640, 327)
        assert.equal(await p.locator('#opt-mass').isEnabled(), true)
        await p.locator('#opt-mass').press('ArrowRight')
      }
      if (name === 'material') {
        await click('[data-value="3"]')
        await m.click(640, 327)
      }
      if (name === 'gravity') {
        await p.locator('#opt-gravity').press('Home')
        await wait(95)
        await click('#panel .action')
      }
      if (name === 'supernova') {
        await m.click(485, 299)
        await wait(290)
        await m.click(640, 327)
      }
      if (name === 'anti' || name === 'xray') await m.click(640, 327)
      await away()
      await wait(240)
      assert.equal(await p.locator('#tools .active').getAttribute('data-tool'), name)
      const after = await meter()
      if (['clone', 'swarm', 'ring', 'sculpt'].includes(name)) assert.ok(after > before, name)
      const panel = (await p.locator('#panel').innerText()).split('\n').slice(-2)
      if (!['launch', 'sculpt', 'supernova'].includes(name)) await key('Space')
      await wait(350)
      assert.equal(await p.locator('#loading.error').count(), 0)
      assert.deepEqual(errors, [])
      if (['hand', 'clone', 'xray', 'laser', 'slice', 'mass', 'ring'].includes(name))
        await shot('fragment-' + name)
      results.push({ name, before, after, panel })
      console.log(name, before, after)
    }
    await writeFile('verification/targets-fragments.json', JSON.stringify(results, null, 2))
  },
  { width: 1280, height: 720, dir: 'dist', offline: true },
)
