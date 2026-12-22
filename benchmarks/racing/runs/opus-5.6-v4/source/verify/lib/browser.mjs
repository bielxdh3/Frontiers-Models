// Finds or installs a GPU-capable Chromium and opens pages that watch themselves for errors and foreign requests.
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';

const GPU = process.platform === 'win32' ? ['--use-angle=d3d11'] : process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-angle=gl-egl'];
const BASE = [...GPU, '--enable-gpu', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
let chosen = null;
/** Launch order: installed Chrome, installed Edge, Playwright's Chromium (downloaded on demand). VERIFY_BROWSER overrides, VERIFY_HEADED=1 shows the window. */
export async function launch(extra = []) {
  const headless = process.env.VERIFY_HEADED !== '1', opt = { headless, args: [...BASE, ...extra] }, want = process.env.VERIFY_BROWSER; const order = chosen ? [chosen] : want ? [want] : ['chrome', 'msedge', 'chromium']; let last;
  for (const channel of order) { try { const b = await chromium.launch({ ...opt, channel }); chosen = channel; return b; } catch (e) { last = e; if (channel !== 'chromium') continue; console.log('  installing Chromium for Playwright ...'); const r = spawnSync(process.execPath, ['node_modules/playwright/cli.js', 'install', 'chromium'], { stdio: 'inherit' }); if (r.status === 0) { const b = await chromium.launch({ ...opt, channel }); chosen = channel; return b; } } }
  throw new Error('no usable browser: ' + last?.message);
}
export const browserName = () => chosen;
/** All pages of this run and whatever they asked for outside the local server. */
export const traffic = { pages: 0, foreign: [] };
/** Opens the game. Anything that leaves the local server is refused and reported. */
export async function open(b, url, { query = '', init, timeout = 240000, viewport = { width: 1920, height: 1080 } } = {}) {
  const ctx = await b.newContext({ viewport, deviceScaleFactor: 1 }), page = await ctx.newPage(), log = { console: [], errors: [], foreign: [], failed: [] }, origin = new URL(url).origin; const line = (k, s) => log.console.push(`${new Date().toISOString().slice(11, 23)} [${k}] ${s}`.slice(0, 1200));
  page.on('console', m => { line(m.type(), m.text()); if (m.type() === 'error') log.errors.push(m.text().slice(0, 600)); }); page.on('pageerror', e => { line('pageerror', String(e.stack ?? e)); log.errors.push('uncaught: ' + String(e.message ?? e).slice(0, 600)); }); page.on('requestfailed', r => { if (!r.url().startsWith('blob:')) log.failed.push(r.url() + ' ' + (r.failure()?.errorText ?? '')); }); page.on('response', r => { if (r.status() >= 400) log.failed.push(r.url() + ' ' + r.status()); });
  await ctx.route('**/*', (route, r) => { const u = r.url(); if (u.startsWith(origin) || u.startsWith('blob:') || u.startsWith('data:')) return route.continue(); log.foreign.push(u); traffic.foreign.push(u); return route.abort(); }); if (init) await page.addInitScript(init); traffic.pages++; const t0 = Date.now(); await page.goto(url + query); await page.waitForFunction('window.ready || window.failed', null, { timeout, polling: 250 }); const failed = await page.evaluate('window.failed || null'); if (failed) throw new Error('game failed to start: ' + failed); return { page, ctx, log, bootMs: Date.now() - t0, close: () => ctx.close() };
}
/** Fetches a binary that the page prepared in app.outbox. */
export async function fetchOut(page, name) { const n = await page.evaluate(async k => app.outbox.slice(k, 0, 0) === '' ? app.outbox.data[k].length : 0, name), B = [], S = 3 << 20; for (let i = 0; i < n; i += S) B.push(Buffer.from(await page.evaluate(([k, a, m]) => app.outbox.slice(k, a, m), [name, i, S]), 'base64')); await page.evaluate(k => app.outbox.drop(k), name); return Buffer.concat(B); }
