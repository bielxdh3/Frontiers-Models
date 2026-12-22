// node tools/shot.mjs <out-prefix> <script.js> [w] [h]: opens the app in visible Chrome; the script drives window.orb and calls shot(name)
import { chromium } from 'playwright';
import fs from 'node:fs';
const [prefix, file, w = '1920', h = '1080'] = process.argv.slice(2);
const dir = process.env.SHOTS ?? 'shots'; fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--force_high_performance_gpu', '--window-position=0,0', `--window-size=${+w + 20},${+h + 90}`, '--hide-scrollbars'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, locale: process.env.LOCALE ?? 'en-US' });
page.on('console', (m) => { const t = m.text(); if (!/powerPreference|\[vite\]/.test(t)) console.log('[page]', t.slice(0, 1500)); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.exposeFunction('shot', async (name) => { await page.screenshot({ path: `${dir}/${prefix}-${name}.png` }); });
await page.goto('http://127.0.0.1:5180/');
await page.waitForFunction(() => window.orb || document.querySelector('.note'), null, { timeout: 90000 }); if (!(await page.evaluate(() => !!window.orb))) { console.log('the app did not start'); await browser.close(); process.exit(1); }
const r = await page.evaluate(`(async () => { const wait = (s) => new Promise(r => setTimeout(r, s * 1000)); ${fs.readFileSync(file, 'utf8')} })()`);
if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r));
await browser.close();
