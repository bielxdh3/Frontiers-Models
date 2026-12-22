// Live mouse and keyboard choreography. No access to simulation state.
export async function tour({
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
}) {
  const stage = async (name, cb, ms = 5640, setup = earth) => {
    if (setup) await setup()
    await select(name)
    const start = Date.now()
    await cb()
    await m.move(1286, 761)
    await wait(Math.max(450, start + ms - Date.now()))
  }
  await stage(
    'hand',
    async () => {
      await wait(425)
      await m.click(960, 490)
      await wait(795)
      await m.move(960, 490)
      await m.down()
      for (let j = 0; j <= 52; j++) {
        await m.move(960 - 255 * Math.sin(j * 0.062), 490 - 128 * Math.sin(j * 0.12))
        await wait(12)
      }
      await wait(430)
      await m.up()
    },
    4800,
  )
  await stage(
    'launch',
    async () => {
      await m.move(961, 491)
      await wait(760)
      await m.click(961, 491)
      await away()
    },
    7100,
  )
  await stage(
    'pull',
    async () => {
      await m.move(1115, 390)
      await m.down()
      for (let j = 0; j < 29; j++) {
        await m.move(1115 + 7 * j, 390 - 4 * j)
        await wait(18)
      }
      await wait(470)
      await m.up()
      await wait(340)
      await key('h')
      await wait(1580)
      await key('h')
    },
    5280,
  )
  await stage('spin', async () => {
    await m.move(1100, 490)
    await m.down()
    for (let j = 1; j <= 40; j++) {
      await m.move(960 + 140 * Math.cos(j * 0.082), 490 + 140 * Math.sin(j * 0.082))
      await wait(17)
    }
    await m.up()
    await wait(1240)
    await m.wheel(0, 251)
  })
  await stage(
    'bodies',
    async () => {
      await place()
      await wait(580)
      await orbit()
      await m.move(1500, 727)
      await wait(1700)
    },
    4710,
    clear,
  )
  await stage(
    'swarm',
    async () => {
      await drag(217, 323, 603, 411, 38, 1230)
      await wait(455)
      await drag(242, 669, 592, 565, 27, 775)
    },
    5660,
  )
  await stage(
    'ring',
    async () => {
      await drag(966, 494, 1386, 478, 37, 985)
      await wait(865)
      await dots(1330)
      await turn(72, 56)
    },
    6200,
  )
  await stage(
    'sculpt',
    async () => {
      for (let j = 0; j <= 95; j++) {
        const theta = (j / 95) * Math.PI * 2
        const x = 16 * Math.sin(theta) ** 3,
          y = 13 * Math.cos(theta) - 5 * Math.cos(2 * theta) - 2 * Math.cos(3 * theta) - Math.cos(4 * theta)
        await m.move(915 + x * 17, 392 - y * 17)
        if (!j) await m.down()
        await wait(10)
      }
      await m.up()
      await wait(450)
      await key('Space')
      await wait(370)
      await dots(1160)
      await wait(1550)
    },
    7140,
    clear,
  )
  await stage(
    'laser',
    async () => {
      await m.move(769, 411)
      await m.down()
      for (let j = 0; j <= 54; j++) {
        await m.move(769 + 7.09 * j, 411 + j * 3.04)
        if (j === 15) await key('p')
        if (j === 32) {
          note('P', await p.locator('#meter').innerText())
          await key('p')
        }
        await wait(29)
      }
      await m.up()
      await wait(810)
    },
    5370,
  )
  await stage('slice', async () => {
    await drag(595, 284, 1255, 665, 38, 1010)
    await wait(635)
    await dots(1070)
    await m.wheel(0, 244)
  })
  await stage(
    'bomb',
    async () => {
      await m.move(961, 492)
      await m.down()
      await wait(1260)
      await m.up()
      await wait(436)
      await dots(1050)
      await m.wheel(0, 412)
    },
    5570,
  )
  await stage(
    'hole',
    async () => {
      await dial('hole', 0.356)
      await m.move(1445, 465)
      await wait(342)
      await m.click(1445, 465)
      await wait(810)
    },
    6720,
  )
  await stage(
    'mass',
    async () => {
      await m.click(960, 490)
      await wait(430)
      await dial('mass', 0.52)
      await dial('radius', 0.413)
      await wait(925)
      await dial('radius', 0.165)
      await wait(1016)
      await dial('mass', 0.083)
    },
    4880,
  )
  await stage(
    'heat',
    async () => {
      await m.move(935, 431)
      await m.down()
      await wait(1480)
      await m.up()
      await wait(370)
      await p.keyboard.down('Shift')
      await m.down()
      await wait(1540)
      await m.up()
      await p.keyboard.up('Shift')
    },
    4890,
  )
  await stage(
    'material',
    async () => {
      for (const idx of [1, 2, 3, 4]) {
        await click('#panel [data-value="' + idx + '"]')
        await m.click(960, 490)
        await wait(945)
      }
    },
    5330,
  )
  await stage(
    'clone',
    async () => {
      await drag(960, 490, 406, 460, 38, 1190)
      await m.wheel(0, 285)
      await wait(835)
      await turn(-64, -62)
    },
    5010,
  )
  await stage(
    'gravity',
    async () => {
      await dial('gravity', 0)
      await wait(1780)
      await dial('gravity', 0.99)
      await wait(1270)
      await click('#panel .action')
      await wait(480)
    },
    5700,
    async () => {
      await earth()
      await orbit()
    },
  )
  await stage(
    'supernova',
    async () => {
      await m.click(815, 490)
      await away()
      await wait(3080)
      await dots(1130)
    },
    6940,
    async () => {
      await click('#restart')
      await wait(770)
    },
  )
  await stage(
    'anti',
    async () => {
      await m.click(1060, 455)
      await wait(860)
      await dots(1140)
      await wait(365)
      await m.click(822, 532)
    },
    5630,
  )
  await stage(
    'xray',
    async () => {
      await m.click(960, 490)
      await wait(654)
      await dial('cut', 0.23)
      await wait(900)
      await dial('cut', 0.68)
      await wait(970)
      await turn(214, 68)
    },
    5890,
  )
  await wait(325)
}
