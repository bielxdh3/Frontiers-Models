// node tools/settle.mjs [gas] [n...]  Settles the raw templates with the real solver and rewrites public/data/ball-<n>.bin (gas: gas-<n>.bin).
// Needs `npm run dev` running. Raw arrangements come from tools/make-templates.mjs.
import { chromium } from 'playwright';
import fs from 'node:fs';
const gas = process.argv[2] === 'gas', list = process.argv.slice(gas ? 3 : 2).map(Number);
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--force_high_performance_gpu', '--window-size=900,700'] });
for (const n of list) {
  const page = await browser.newPage({ viewport: { width: 700, height: 500 } });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text().slice(0, 500)); });
  await page.goto(`http://127.0.0.1:5180/lab/physics.html?scene=lone&auto=0&n1=${n}`);
  await page.waitForFunction(() => window.lab, null, { timeout: 60000 });
  const r = await page.evaluate(([n, gas]) => (gas ? lab.settleGas(n) : lab.settle(n, 3)), [n, gas]);
  console.log(n, r.log.join(' | '));
  fs.writeFileSync(`public/data/${gas ? 'gas' : 'ball'}-${n}.bin`, Buffer.from(r.data, 'base64'));
  await page.close();
}
await browser.close();
