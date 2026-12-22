// node tools/lab-eval.mjs <scene> <js-file> [query]  -> runs a function body inside the lab page
import { chromium } from 'playwright';
import fs from 'node:fs';
const [scene, file, query = ''] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--force_high_performance_gpu', '--window-size=1000,760', '--window-position=40,40'] });
const page = await browser.newPage({ viewport: { width: 900, height: 620 } });
page.on('console', (m) => { const t = m.text(); if (!t.includes('powerPreference')) console.log('[page]', t.slice(0, 1200)); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:5180/lab/physics.html?scene=${scene}&auto=0&${query}`);
await page.waitForFunction(() => window.lab, null, { timeout: 60000 });
const r = await page.evaluate(`(async () => { ${fs.readFileSync(file, 'utf8')} })()`);
console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1));
await browser.close();
