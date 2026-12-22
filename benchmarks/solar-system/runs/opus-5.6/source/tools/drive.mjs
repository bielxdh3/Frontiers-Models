// node tools/drive.mjs <out-prefix> <script.mjs> [w] [h] [url]
// Drives the running app the way a visitor does: only real mouse and keyboard events on what is visible.
// The script exports default async ({ page, shot, wait, name, clickName, drag, tool, ... }) => {}.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [prefix, file, w = '1920', h = '1080', url = process.env.URL_ ?? 'http://127.0.0.1:5180/'] = process.argv.slice(2);
const dir = process.env.SHOTS ?? 'shots'; fs.mkdirSync(dir, { recursive: true });
export const launch = (W, H, extra = []) => chromium.launch({ channel: 'chrome', headless: false, args: ['--force_high_performance_gpu', '--window-position=0,0', `--window-size=${W + 20},${H + 90}`, '--hide-scrollbars', ...extra] });
const W = +w, H = +h, browser = await launch(W, H);
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: process.env.LOCALE ?? 'en-US' });
const problems = [];
page.on('console', (m) => { const t = m.text(); if (!/powerPreference|\[vite\]/.test(t)) { console.log('[page]', t.slice(0, 1500)); if (m.type() === 'error') problems.push(t); } });
page.on('pageerror', (e) => { console.log('[pageerror]', e.message, e.stack?.split('\n').slice(1, 4).join(' | ')); problems.push(e.message); });
const t0 = Date.now();
await page.goto(url);
await page.waitForFunction(() => { const v = document.querySelector('.veil'); return !v || v.classList.contains('gone'); }, null, { timeout: 120000 });
console.log(`loaded in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
const wait = (s) => page.waitForTimeout(s * 1000);
const shot = async (n) => { await page.screenshot({ path: path.join(dir, `${prefix}-${n}.png`) }); };
/** Centre of a visible name label; the body itself is right above it. */
const name = async (text) => page.evaluate((t) => { for (const e of document.querySelectorAll('.name')) if (e.textContent === t && e.style.visibility === 'visible' && +e.style.opacity > 0.35) { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, top: r.y }; } return null; }, text);
const until = async (f, s = 20) => { const t = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t > s * 1000) return null; await page.waitForTimeout(100); } };
const clickName = async (text) => { const p = await until(() => name(text), 8); if (!p) throw new Error(`no visible name: ${text}`); await page.mouse.move(p.x, p.y, { steps: 6 }); await page.mouse.click(p.x, p.y); };
const drag = async (x0, y0, x1, y1, o = {}) => { const n = o.steps ?? 24, t = (o.time ?? 0.5) * 1000; await page.mouse.move(x0, y0, { steps: 4 }); await page.mouse.down({ button: o.button ?? 'left' }); for (let i = 1; i <= n; i++) { await page.mouse.move(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n); await page.waitForTimeout(t / n); } if (o.hold) await wait(o.hold); if (!o.keep) await page.mouse.up({ button: o.button ?? 'left' }); };
const text = (sel) => page.evaluate((s) => document.querySelector(s)?.textContent ?? null, sel);
/** Presses a visible button by its caption. */
const press = async (caption) => { const b = page.locator('button:visible', { hasText: caption }).first(); await b.click(); };
const tool = async (caption) => { await page.locator('.tile', { hasText: caption }).first().click(); };
let failed = false;
try { const mod = await import(pathToFileURL(path.resolve(file)).href); const r = await mod.default({ page, shot, wait, name, until, clickName, drag, text, press, tool, W, H }); if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r)); } catch (e) { console.log('FAILED', e.stack); await shot('failed'); failed = true; }
console.log(problems.length ? `${problems.length} problem(s) on the page` : 'no errors on the page');
await browser.close(); process.exit(failed ? 1 : 0);
