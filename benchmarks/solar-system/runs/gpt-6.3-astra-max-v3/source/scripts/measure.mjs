import { launch } from './browser.mjs'
import fs from 'node:fs'
fs.mkdirSync('output', { recursive: true })
const { p, browser } = await launch(1200, 800)
try {
  const [label = 'production', ...args] = process.argv.slice(2)
  const inputs = [
    [5, 0, [0, 1752, 4500, 9000, 15500, 32000]],
    [1, 45, [4600, 7400, 13800, 22000, 33000]],
    [1, 0, [12400]],
    [2, 55, [6000]],
    [0, 0, [16000]],
  ]
  const cases = args.length ? inputs.filter((_, i) => args.includes(String(i))) : inputs
  await p.goto('http://127.0.0.1:5173/scripts/diagnostic.html')
  const report = await p.evaluate(
    async (cases) => (await import('/scripts/gravity-diagnostic.js')).bench(cases),
    cases,
  )
  fs.writeFileSync('output/' + label + '.json', JSON.stringify(report, null, 2))
} finally {
  await browser.close()
}
