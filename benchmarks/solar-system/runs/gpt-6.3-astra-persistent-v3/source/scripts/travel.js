import { session } from './session.js'
await session(async ({ p, wait, click, key, shot }) => {
  await key('Enter')
  await wait(600)
  const places = () => p.locator('#places').innerText()
  console.log(await places())
  await shot('home')
  for (const dest of process.argv.slice(2)) {
    if (dest === 'home') await click('#home')
    else if (dest === 'true') await click('#true')
    else if (dest === 'ice') {
      await p.mouse.click(1328, 695)
    } else await p.getByRole('button', { name: dest, exact: true }).first().click()
    await wait(dest === 'true' ? 1200 : 3150)
    console.log(dest, await places())
    await shot('go-' + dest)
  }
})
