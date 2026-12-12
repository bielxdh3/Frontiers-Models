// Dev helper: node tools/shot.mjs out.png "<url query>" "<js expression run in page before the shot>" [waitMs]
import { chromium } from 'playwright'; import { startServer } from './serve.mjs';
const [out, query = '', js = '', wait = '1500', size = '1280x720'] = process.argv.slice(2);
const port = 5199; const server = await startServer(port).catch(() => null);
const [w, h] = size.split('x').map(Number);
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: w, height: h } });
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[' + m.type() + ']', m.text().slice(0, 600)); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`http://localhost:${port}/index.html?${query}`);
try { await page.waitForFunction(() => window.__game && (window.__game.ready || window.__game.errors.length), null, { timeout: 120000 }); } catch (e) { console.log('timeout waiting ready'); }
console.log('errors:', JSON.stringify(await page.evaluate(() => window.__game.errors)));
if (process.env.HIDEUI !== '0') await page.addStyleTag({ content: '#ui{display:none!important}' });
const shots = out.split(','); const exprs = js.split('@@');
for (let i = 0; i < shots.length; i++) { if (exprs[i]) { const r = await page.evaluate(exprs[i]); if (r !== undefined && r !== null) console.log('->', typeof r === 'string' ? r : JSON.stringify(r)); } await page.waitForTimeout(+wait); await page.screenshot({ path: shots[i] }); }
await browser.close(); if (server) server.close();
