// node tools/lab.mjs <scene> <hours,hours,...> [query] [mode]  -> numbers + screenshots of the bare solver
import { chromium } from 'playwright';
import fs from 'node:fs';
const [scene = 'lone', hours = '1,4', query = '', dist = '45', mode = '1'] = process.argv.slice(2);
const outDir = process.env.SHOTS ?? 'shots';
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--force_high_performance_gpu', '--window-size=1000,760', '--window-position=40,40'] });
const page = await browser.newPage({ viewport: { width: 900, height: 620 } });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text().slice(0, 900)); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:5180/lab/physics.html?scene=${scene}&auto=0&${query}`);
await page.waitForFunction(() => window.lab, null, { timeout: 60000 });
await page.evaluate(([d, m]) => { lab.view.dist = +d; lab.view.mode = +m; }, [dist, mode]);
let last = 0;
for (const h of hours.split(',').map(Number)) {
  const r = await page.evaluate((dh) => lab.run(dh), h - last); last = h;
  const a = await page.evaluate(() => lab.analyse());
  const t = await page.evaluate(() => lab.timings());
  console.log(`h=${h}`, JSON.stringify(r), JSON.stringify(a));
  console.log('   ms/step', Object.entries(t).map(([k, v]) => `${k}:${v.toFixed(2)}`).join('  '));
  await page.screenshot({ path: `${outDir}/lab-${scene}-${h}.png` });
}
await browser.close();
