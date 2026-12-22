import fs from 'node:fs'
import { launch } from './browser.mjs'
const { p, browser, m, key, skip, wait, click } = await launch(1280, 720)
const errors = [],
  trials = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
async function stroke(x, y, f, h) {
  await m.move(x, y)
  await m.down()
  await m.move(f, h, { steps: 7 })
  await wait(120)
  await m.up()
}
try {
  await skip()
  await click('enter')
  await click('skip')
  for (const [target, id] of [
    ['Moon', 10],
    ['Jupiter', 5],
    ['cut Earth', 3],
  ])
    for (const tool of [
      'hand',
      'launch',
      'pull',
      'spin',
      'swarm',
      'ring',
      'laser',
      'slice',
      'bomb',
      'hole',
      'mass',
      'heat',
      'material',
      'clone',
      'gravity',
      'anti',
      'xray',
    ]) {
      await click('clear')
      await click('bodies')
      await p.locator('select').selectOption(String(id))
      await m.click(640, 360)
      await wait(100)
      if (id === 3) {
        await click('slice')
        await stroke(563, 360, 717, 360)
        await wait(175)
      }
      await click(tool)
      if (tool === 'hole') await m.click(288, 365)
      else if (tool === 'mass' || tool === 'gravity') {
        if (tool === 'mass') await m.click(638, 346)
        const s = await p.locator('#f-' + tool).boundingBox()
        await m.click(s.x + s.width * 0.2, s.y)
      } else if (tool === 'ring' || tool === 'clone' || tool === 'hand') await stroke(643, 348, 916, 350)
      else if (['xray', 'anti', 'material', 'launch'].includes(tool)) await m.click(640, 348)
      else if (tool === 'spin') await stroke(626, 355, 653, 351)
      else await stroke(631, 349, 660, 362)
      await wait(155)
      trials.push({ target, tool })
      if (errors.length) throw Error(errors[0])
    }
  console.log(trials.length, 'tool interactions,', errors.length, 'browser errors')
} finally {
  await browser.close()
  fs.writeFileSync('verification/interactions.json', JSON.stringify({ trials, errors }, null, 2))
}
