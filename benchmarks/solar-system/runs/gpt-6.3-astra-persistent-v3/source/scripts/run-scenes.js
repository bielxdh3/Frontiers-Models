import { session } from './session.js'
const shots = {
  0: [3300, 5700, 13000],
  1: [2200, 4700, 7550],
  2: [2750, 4280, 6100],
  3: [3920, 4500, 4730, 5090, 10500, 17500, 27000],
  4: [6250, 9360, 12600, 15800, 19500, 26000],
  5: [1800, 9800],
  6: [2350, 4670, 7300],
  7: [520, 6000],
  8: [2600, 4790, 6530],
  9: [1610, 3650],
  10: [2160],
  11: [1390],
  x: [680],
  nova: [1200, 3500, 6800, 10000],
}
await session(async ({ p, key, click, wait, shot, errors }) => {
  await key('Enter')
  await wait(525)
  await click('#sandbox')
  await click('#lesson .flat')
  for (const i of process.argv.slice(2)) {
    if (i === 'x') {
      await click('#clear')
      await p.mouse.click(960, 490)
      await click('[data-tool="xray"]')
      await p.mouse.click(965, 488)
    } else if (i === 'nova') {
      await click('#restart')
      await wait(500)
      await click('[data-tool="supernova"]')
      await p.mouse.click(960, 489)
    } else {
      await click('#scenarios')
      await click('[data-scene="' + i + '"]')
    }
    await p.mouse.move(60, 782)
    const start = Date.now()
    for (const t of shots[i]) {
      await wait(Math.max(1, t + start - Date.now()))
      console.log(i, t, await p.locator('#rate').innerText())
      await shot('scene' + i + '-' + t)
      if (errors.length) throw Error(errors[0])
    }
    await key('p')
    await wait(450)
    console.log(await p.locator('#meter').innerText())
    await key('p')
  }
})
