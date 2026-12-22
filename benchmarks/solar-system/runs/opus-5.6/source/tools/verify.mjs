// node tools/verify.mjs <part> [url]   Takes the pictures of verification/ from the running build, the way a visitor would:
// only real mouse and keyboard events on what is visible. Parts: see PARTS.
import { chromium } from 'playwright';
import fs from 'node:fs';
const part = process.argv[2] ?? 'sky', url = process.argv[3] ?? 'http://127.0.0.1:5190/', dir = process.env.OUT ?? 'verification'; fs.mkdirSync(dir, { recursive: true });
export async function open(W = 1920, H = 1080, extra = {}) {
  const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--force_high_performance_gpu', '--window-position=0,0', `--window-size=${W + 20},${H + 90}`, '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: 'en-US', ...extra }), page = await context.newPage(); const bad = [];
  page.on('console', (m) => { if (m.type() === 'error') { bad.push(m.text()); console.log('[page]', m.text().slice(0, 300)); } }); page.on('pageerror', (e) => { bad.push(e.message); console.log('[pageerror]', e.message); });
  await page.goto(url); await page.waitForFunction(() => { const v = document.querySelector('.veil'); return !v || v.classList.contains('gone'); }, null, { timeout: 120000 });
  const wait = (s) => page.waitForTimeout(s * 1000), shot = async (n) => { await page.screenshot({ path: `${dir}/${n}.png` }); console.log(n); };
  const label = (t) => page.evaluate((t) => { for (const e of document.querySelectorAll('.name')) if (e.textContent === t && e.style.visibility === 'visible' && +e.style.opacity > 0.35) { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, top: r.y }; } return null; }, t);
  const go = async (t, s = 6) => { let p = null; for (let i = 0; i < 80 && !(p = await label(t)); i++) await wait(0.1); if (!p) throw new Error('no name ' + t); await page.mouse.move(p.x, p.y, { steps: 6 }); await page.mouse.click(p.x, p.y); await wait(s); };
  const drag = async (x0, y0, x1, y1, o = {}) => { const n = o.steps ?? 30, t = (o.time ?? 0.6) * 1000, b = o.button ?? 'left'; await page.mouse.move(x0, y0, { steps: 4 }); await page.mouse.down({ button: b }); for (let i = 1; i <= n; i++) { await page.mouse.move(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n); await page.waitForTimeout(t / n); } if (o.hold) await wait(o.hold); if (!o.keep) await page.mouse.up({ button: b }); };
  const press = async (t) => { await page.locator('button:visible', { hasText: t }).first().click(); }, tool = async (t) => { await page.locator('.tile', { hasText: t }).first().click(); }, zoom = async (n) => { for (let i = 0; i < Math.abs(n); i++) { await page.mouse.wheel(0, n > 0 ? -120 : 120); await wait(0.05); } }, key = async (k, s) => { await page.keyboard.down(k); await wait(s); await page.keyboard.up(k); };
  const skipOpening = async () => { await wait(0.6); await page.mouse.click(W / 2, H * 0.4); await wait(3.6); }, enter = async () => { await press('Enter the sandbox'); await wait(0.5); const l = page.locator('.lesson:not(.gone) .btn'); if (await l.count()) { await l.first().click(); await wait(2.4); } }, scene = async (t) => { await press('Scenarios'); await wait(0.45); await page.locator('.scene', { hasText: t }).first().click(); await page.mouse.move(W * 0.12, H * 0.62); };
  return { browser, context, page, W, H, wait, shot, go, drag, press, tool, zoom, key, skipOpening, enter, scene, label, bad };
}
const PARTS = {
  async sky(x) {
    const { wait, shot, go, page, drag, zoom, key, press, W, H } = x; await wait(4.6); await shot('01-opening'); await wait(10.5); await shot('02-overview');
    await go('Sun', 5); await page.mouse.move(W / 2, H / 2); await zoom(7); await wait(1.6); await drag(W * 0.45, H * 0.5, W * 0.62, H * 0.36, { button: 'right' }); await wait(1.4); await shot('03-sun-close'); await press('Overview'); await wait(5);
    await go('Earth', 6); await drag(W * 0.5, H * 0.5, W * 0.40, H * 0.5, { button: 'right' }); await page.mouse.move(W / 2, H / 2); await zoom(4); await wait(1.8); await shot('04-earth-terminator'); await press('Overview'); await wait(5.5);
    await go('Jupiter', 6.5); await shot('05-jupiter'); await press('Overview'); await wait(5.5); await go('Saturn', 7); await shot('06-saturn');
  },
  async rings(x) {
    const { wait, shot, go, page, drag, zoom, key, skipOpening, W, H } = x; await skipOpening(); await go('Saturn', 7);
    await drag(W * 0.5, H * 0.45, W * 0.5, H * 0.45 + 46, { button: 'right' }); await wait(1.2); await page.mouse.move(W / 2, H / 2); await zoom(9); await wait(1.8); await shot('t-ring0'); for (let i = 1; i < 9; i++) { await key('KeyE', 1.15); await wait(0.7); await shot('t-ring' + i); }
  },
  async mars(x) {
    const { wait, shot, go, page, zoom, drag, skipOpening, W, H } = x; await skipOpening(); await go('Mars', 6.5); const b = await page.locator('.main-bar .pace input').boundingBox(); await page.mouse.click(b.x + b.width * 0.49, b.y + b.height / 2); await page.mouse.move(W / 2, H / 2); await drag(W * 0.5, H * 0.45, W * 0.5, H * 0.45 - 30, { button: 'right' }); await page.mouse.move(W / 2, H / 2); await zoom(8); await wait(1); for (let i = 0; i < 32; i++) { await wait(0.45); await shot('t-mars' + String(i).padStart(2, '0')); }
  },
  async places(x) {
    const { wait, shot, go, page, zoom, press, skipOpening, label, W, H } = x, find = async (n) => { await page.mouse.move(W / 2, H * 0.3); for (let i = 0; i < 16 && !(await label(n)); i++) { await zoom(-1); await wait(0.45); } await go(n, 7); }; await skipOpening();
    await go('Jupiter', 6.5); await find('Io'); await shot('t-io0'); await page.mouse.move(W / 2, H / 2); for (let i = 1; i < 5; i++) { await zoom(2); await wait(1.4); await shot('t-io' + i); } await press('Overview'); await wait(6);
    await go('Saturn', 7); await find('Enceladus'); await shot('26-enceladus'); await press('Overview'); await wait(6); await press('Proportional'); await page.mouse.move(W * 0.3, H * 0.3); await wait(5); await shot('09-proportional');
  },
  async birth(x) {
    const { wait, shot, skipOpening, enter, scene, page, zoom, drag, W, H } = x; await skipOpening(); await enter(); await shot('10-sandbox'); await scene('Birth'); await wait(4.1); await shot('11-before-contact'); await wait(+(process.env.AFTER ?? 2.1)); await page.keyboard.press('Space'); await wait(0.5); await shot('12-contact'); await page.keyboard.press('KeyP'); await wait(0.5); await shot('14-particles'); await page.keyboard.press('KeyP'); await page.keyboard.press('Space'); if (process.env.SHORT) return;
    await wait(30); await page.mouse.move(W / 2, H * 0.4); await zoom(-7); await wait(1); await drag(W * 0.5, H * 0.3, W * 0.5, H * 0.3 + 95, { button: 'right' }); await wait(1); for (let i = 0; i < 8; i++) { await shot('t-disc' + i); await wait(8); }
  },
  async disc(x) { // the same scenario, a few minutes on
    const { wait, shot, skipOpening, enter, scene, page, zoom, drag, W, H } = x; await skipOpening(); await enter(); await scene('Birth'); await wait(34); await page.mouse.move(W / 2, H * 0.4); await zoom(-5); await wait(1); await drag(W * 0.5, H * 0.3, W * 0.5, H * 0.3 + 105, { button: 'right' }); await page.mouse.move(W * 0.12, H * 0.62); await wait(1); for (let i = 0; i < +(process.env.N ?? 12); i++) { await shot('t-disc' + String(i).padStart(2, '0')); await wait(+(process.env.DT ?? 14)); }
  },
  async tools(x) {
    const { wait, shot, skipOpening, enter, page, tool, press, go, drag, W, H } = x; await skipOpening(); await enter(); const slide = async (i, k) => { const b = await page.locator('.tool input[type=range]').nth(i).boundingBox(); await page.mouse.click(b.x + b.width * k, b.y + b.height / 2); };
    await page.keyboard.press('Space'); await wait(0.4); await go('Earth', 0.2); await page.keyboard.press('Space'); await wait(5.5); await tool('Laser'); await slide(1, 0.22); const cx = W / 2, cy = H / 2, a = [cx - 215, cy - 150], b = [cx + 150, cy + 135]; await page.mouse.move(...a, { steps: 8 }); await page.mouse.down(); const t0 = Date.now(); let n = 0; for (;;) { const k = Math.min(1, (Date.now() - t0) / 3400); await page.mouse.move(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); if (k > 0.55 + 0.14 * n && n < 4) await shot('t-laser' + n++); if (k >= 1) break; await wait(0.016); } await page.mouse.up();
    await press('Clear all'); await wait(0.8); await tool('Bodies'); await page.locator('.tool .slot[aria-label="Earth"]').click(); await page.mouse.move(cx, H * 0.45, { steps: 8 }); await page.mouse.click(cx, H * 0.45); await wait(1); await page.keyboard.press('Escape'); await page.mouse.move(W * 0.1, H * 0.5); await wait(6); await shot('19-empty-space');
    await press('Clear all'); await wait(0.8); await tool('Sculpt'); await wait(0.4); await slide(0, 0.26); const P = (k) => { const t = Math.PI + k * 2 * Math.PI; return [cx - 40 + 17 * 16 * Math.sin(t) ** 3, H * 0.43 - 17 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }; await page.mouse.move(...P(0), { steps: 6 }); await page.mouse.down(); for (let i = 1; i <= 110; i++) { await page.mouse.move(...P(i / 110)); await wait(0.024); } await page.mouse.up(); await page.mouse.move(W * 0.72, H * 0.7, { steps: 5 }); await wait(0.8); await shot('22-sculpt');
  },
  async hole(x) { // the tool, beside Earth: K tries as "x,y,mass" in shares of the frame and of the slider
    const { wait, shot, skipOpening, enter, page, tool, press, go, W, H } = x; await skipOpening(); await enter(); await page.keyboard.press('Space'); await wait(0.4); await go('Earth', 0.2); await page.keyboard.press('Space'); await wait(5.5); let k = 0;
    for (const t of (process.env.TRY ?? '0.66,0.36,0.4').split('|')) { const [a, b, m] = t.split(',').map(Number); await tool('Black hole'); const s = await page.locator('.tool input[type=range]').first().boundingBox(); await page.mouse.click(s.x + s.width * m, s.y + s.height / 2); await page.mouse.move(W * a, H * b, { steps: 6 }); await page.mouse.click(W * a, H * b); await page.mouse.move(W * 0.12, H * 0.70, { steps: 4 }); for (let i = 0; i < 12; i++) { await wait(0.55); await shot(`t-hole${k}-${String(i).padStart(2, '0')}`); } k++; await press('Restart'); await wait(1.2); }
  },
  async nova(x) {
    const { wait, shot, skipOpening, enter, tool, go, page, label, W, H } = x; await skipOpening(); await enter(); await tool('Supernova'); const p = await label('Sun'); await page.mouse.move(p.x, p.y - 30, { steps: 8 }); await page.mouse.click(p.x, p.y - 30); await page.mouse.move(W * 0.1, H * 0.6); for (let i = 0; i < 20; i++) { await wait(0.7); await shot('t-nova' + String(i).padStart(2, '0')); }
  },
  async xray(x) {
    const { wait, shot, skipOpening, enter, tool, scene, page, W, H } = x; await skipOpening(); await enter(); await scene('Slow'); await wait(7.5); await tool('X-ray'); await page.mouse.move(W * 0.5, H * 0.45, { steps: 6 }); await page.mouse.click(W * 0.5, H * 0.45); await page.mouse.move(W * 0.08, H * 0.6, { steps: 4 }); for (let i = 0; i < 10; i++) { await wait(0.8); await shot('t-xray' + i); }
  },
  async sizes() {
    for (const [W, H, name] of [[1280, 720, '20-ui-1280'], [2560, 1440, '21-ui-2560']]) { const x = await open(W, H), { wait, shot, go, page, tool, skipOpening, enter } = x; await skipOpening(); await enter(); await page.keyboard.press('Space'); await wait(0.4); await go(W < 2000 ? 'Earth' : 'Saturn', 0.2); await page.keyboard.press('Space'); await wait(6.5);
      if (W < 2000) { await tool('Bodies'); await wait(0.3); await page.locator('.tool .slot[aria-label="Moon"]').click(); await page.mouse.move(W * 0.24, H * 0.42, { steps: 8 }); } else { await tool('Launch'); await wait(0.3); await page.mouse.move(W * 0.47, H * 0.44, { steps: 8 }); } await wait(1.0); await shot(name); console.log(x.bad.length ? x.bad.length + ' problems' : 'no errors'); await x.browser.close(); }
  },
  async probe(x) { // pictures at even intervals, to find the right moments
    const { wait, shot, skipOpening, enter, scene, page } = x, [name, n, dt] = (process.env.SCENE ?? 'Birth:30:0.7').split(':'); await skipOpening(); await enter(); await scene(name); const t0 = Date.now(); for (let i = 0; i < +n; i++) { const due = (i + 1) * +dt * 1000 - (Date.now() - t0); if (due > 0) await page.waitForTimeout(due); await shot('p' + String(i).padStart(2, '0')); }
  },
};
export { PARTS };
if (process.argv[1]?.endsWith('verify.mjs')) if (part === 'sizes') await PARTS.sizes(); else { const x = await open(); try { await PARTS[part](x); } catch (e) { console.log('FAILED', e.stack); await x.shot('failed'); } console.log(x.bad.length ? x.bad.length + ' problems' : 'no errors'); await x.browser.close(); }
