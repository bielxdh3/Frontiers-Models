// Run a scripted browser session against the project and collect screenshots and observations.
//   node tools/session.mjs <script.mjs> [--w 1440] [--h 900] [--scale 1] [--touch] [--reduced] [--no-gpu] [--dist]
//                          [--locale pt-BR] [--query "paused=1&intro=0"] [--hash "v=1&..."] [--out <dir>]
// The script's default export receives { page, context, log, shot, ready, sleep, app, url, out } and may return a value,
// which is printed as JSON. One browser, one page, closed at the end even when the script throws.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import { launch, openPage, serve } from './browser.mjs';

const argv = process.argv.slice(2);
const flag = (name, def) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : def; };
const has = (name) => argv.includes(`--${name}`);
if (!argv[0]) { console.error('usage: node tools/session.mjs <script.mjs> [options]'); process.exit(2); }

const mod = await import(pathToFileURL(resolve(argv[0])).href);
const out = resolve(flag('out', '.'));
mkdirSync(out, { recursive: true });
const site = await serve({ dist: has('dist') });
const query = flag('query', 'paused=1&intro=0');
const hash = flag('hash', '');
const url = `${site.url}${has('dist') ? 'observatorio.html' : ''}${query ? `?${query}` : ''}${hash ? `#${hash}` : ''}`;
const { browser } = await launch({ gpu: !has('no-gpu') });
let code = 0;
try {
  const { page, context, log } = await openPage(browser, url, {
    width: Number(flag('w', 1440)), height: Number(flag('h', 900)), scale: Number(flag('scale', 1)), touch: has('touch'),
    reducedMotion: has('reduced') ? 'reduce' : null, locale: flag('locale', 'pt-BR'),
  });
  const sleep = (ms) => page.waitForTimeout(ms);
  const ready = async (timeout = 60000) => {
    await page.waitForFunction('window.__appReady === true || !!window.__bootError', null, { timeout });
    const err = await page.evaluate('window.__bootError || null');
    if (err) throw new Error(`boot error: ${err}`);
  };
  const shot = async (name, opts = {}) => { const p = resolve(out, `${name}.png`); await page.screenshot({ path: p, ...opts }); console.log(`shot ${p}`); return p; };
  const app = (fn, arg) => page.evaluate(fn, arg);
  const result = await mod.default({ page, context, log, shot, ready, sleep, app, url, out, site });
  if (result !== undefined) console.log('result ->', JSON.stringify(result, null, 1));
  const noise = (l) => /GPU stall due to ReadPixels|Automatic fallback to software WebGL/.test(l);
  for (const line of log.console.filter((l) => !noise(l)).slice(0, 80)) console.log(line);
  for (const line of log.errors.slice(0, 30)) console.log('PAGE ERROR:', line);
} catch (err) {
  console.error('SESSION FAILED:', err && err.stack ? err.stack : err);
  code = 1;
} finally {
  await browser.close();
  await site.close();
}
process.exit(code);
