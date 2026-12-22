import { session } from './session.js'
await session(
  async ({ p, wait, click, key, shot, errors }) => {
    const m = p.mouse
    const fly = async (place) => {
      const b = p.getByRole('button', { name: place, exact: true }).first()
      const rect = await b.boundingBox()
      await m.click(rect.x + rect.width * 0.5, rect.y + rect.height * 0.5)
      await m.move(75, 655)
      await wait(3080)
      console.log(
        place,
        await p.locator('#info h2').textContent(),
        (await p.locator('#places').innerText()).replaceAll('\n', ' '),
      )
    }
    const home = async () => {
      await click('#home')
      await m.move(75, 655)
      await wait(3030)
    }
    const start = Date.now()
    for (const t of [1790, 1900, 2100, 4610, 7300, 10700]) {
      await wait(Math.max(1, t + start - Date.now()))
      await shot('v' + t)
    }
    await key('Space')
    await fly('Mars')
    await shot('vMars')
    await key('Space')
    await click('#clockLabel input')
    await p.locator('#speed').press('End')
    await p.locator('#speed').press('ArrowLeft')
    await p.locator('#speed').press('ArrowLeft')
    await p.locator('#speed').press('ArrowLeft')
    await m.move(50, 600)
    for (const delay of [0, 1, 2, 3]) {
      await wait(645)
      await shot('vmars' + delay)
    }
    await key('Space')
    await home()
    await fly('Saturn')
    await shot('vSaturn')
    await m.click(580, 410)
    await wait(2100)
    await shot('vRing')
    await home()
    await fly('Jupiter')
    await shot('vJupiter')
    await fly('Io')
    await shot('vIo')
    await home()
    await fly('Saturn')
    await fly('Enceladus')
    await shot('vEnce')
    await home()
    await fly('Earth')
    await shot('vEarth')
    await key('KeyH')
    await m.move(850, 510)
    await m.down({ button: 'right' })
    await m.move(1010, 520, { steps: 18 })
    await m.up({ button: 'right' })
    await m.wheel(0, -395)
    await wait(550)
    await shot('vEarthAdjust')
    console.log('errors', errors)
  },
  { dir: 'dist', offline: true },
)
