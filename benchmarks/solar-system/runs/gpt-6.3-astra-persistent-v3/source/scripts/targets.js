// Each case starts in a fresh sandbox, on the same offline static build.
import { session } from './session.js'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const targets = process.argv.slice(2),
  rows = []
for (const target of targets.length ? targets : ['moon', 'jupiter', 'earth']) {
  await session(
    async ({ p, wait, shot, key, click, away, errors }) => {
      const m = p.mouse
      const tool = (name) => click('[data-tool="' + name + '"]')
      const drag = async (x, y, x2, y2) => {
        await m.move(x, y)
        await m.down()
        await m.move(x2, y2, { steps: 11 })
        await m.up()
      }
      await key('Enter')
      await wait(610)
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
        await click('[data-body="' + target + '"]')
        await m.click(640, 327)
        await wait(150)
        await tool(name)
        await m.move(640, 327)
        const size = { moon: 38, earth: 140, jupiter: 195 }[target]
        if (name === 'hand') {
          await m.down()
          await m.move(748, 355, { steps: 8 })
          await wait(190)
          await m.up()
        }
        if (name === 'launch') {
          await m.click(640, 327)
          if (target === 'moon') await wait(3000)
        }
        if (['pull', 'laser', 'spin', 'heat', 'bomb'].includes(name)) {
          await m.move(640 - size * 0.54, 327 - size * 0.28)
          await m.down()
          await m.move(640 + size * 0.55, 327 - size * 0.36, { steps: 11 })
          await wait(215)
          await m.up()
        }
        if (name === 'bodies') {
          await click('[data-body="moon"]')
          await m.click(941, 409)
        }
        if (name === 'swarm') await drag(170, 372, 463, 327)
        if (name === 'ring') await drag(640, 328, 640 + size * 1.8, 329)
        if (name === 'sculpt') {
          await drag(265, 204, 306, 464)
          await key('Space')
        }
        if (name === 'slice')
          await drag(640 - size * 1.25, 327 - size * 0.4, 640 + size * 1.25, 327 + size * 0.4)
        if (name === 'hole') {
          await m.click(931, 321)
          await wait(240)
        }
        if (name === 'mass') {
          await m.click(640, 327)
          await p.locator('#opt-mass').press('ArrowRight')
        }
        if (name === 'material') {
          await click('[data-value="3"]')
          await m.click(640, 327)
        }
        if (name === 'clone') await drag(640, 327, 291, 383)
        if (name === 'gravity') {
          await p.locator('#opt-gravity').press('Home')
          await wait(80)
          await click('#panel .action')
        }
        if (name === 'supernova') {
          await m.click(328, 327)
          await wait(180)
          await m.click(640, 327)
        }
        if (name === 'anti' || name === 'xray') await m.click(640, 327)
        await wait(410)
        assert.equal(await p.locator('#loading.error').count(), 0)
        assert.equal(await p.locator('#tools .active').getAttribute('data-tool'), name)
        assert.equal(errors.length, 0)
        if (
          [
            'launch',
            'slice',
            'ring',
            'anti',
            'xray',
            'hole',
            'spin',
            'laser',
            'sculpt',
            'supernova',
            'material',
          ].includes(name)
        )
          await shot('tools-' + target + '-' + name)
        await key('p')
        await wait(155)
        const state = (await p.locator('#meter').innerText()).replaceAll('\n', '  ')
        await key('p')
        rows.push({ target, name, state })
        console.log(target, name, state)
      }
    },
    { width: 1280, height: 720, dir: 'dist', offline: true },
  )
  await writeFile(
    'output/playwright/targets-' + target + '.json',
    JSON.stringify(
      rows.filter((r) => r.target === target),
      null,
      2,
    ),
  )
}
