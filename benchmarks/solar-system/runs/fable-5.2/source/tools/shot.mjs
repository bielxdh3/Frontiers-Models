// Screenshot helper: node tools/shot.mjs <path-and-query | url> <out.png> [--w 1440] [--h 900] [--scale 1] [--wait 1500]
//   [--touch] [--no-gpu] [--dist] [--reduced] [--eval "js run in the page before the screenshot"] [--ready "js expression to wait for"]
// A path such as "/?paused=1#v=1" is served from a temporary in-process server; a full http(s) URL is used as is.
import { launch, openPage, serve } from './browser.mjs';

const argv = process.argv.slice(2);
const flag = (name, def) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : def; };
const has = (name) => argv.includes(`--${name}`);
const [target, out] = argv;
if (!target || !out) { console.error('usage: node tools/shot.mjs <path|url> <out.png> [options]'); process.exit(2); }

const site = /^https?:/.test(target) ? null : await serve({ dist: has('dist') });
const url = site ? site.url + target.replace(/^\//, '') : target;
const { browser } = await launch({ gpu: !has('no-gpu') });
try {
  const { page, log } = await openPage(browser, url, {
    width: Number(flag('w', 1440)), height: Number(flag('h', 900)), scale: Number(flag('scale', 1)), touch: has('touch'),
    reducedMotion: has('reduced') ? 'reduce' : null, locale: flag('locale', 'pt-BR'),
  });
  const ready = flag('ready', 'window.__app && window.__app.ready');
  try { await page.waitForFunction(ready, null, { timeout: Number(flag('timeout', 60000)) }); }
  catch { console.log('! ready condition not reached'); }
  const ev = flag('eval', null);
  if (ev) { try { const r = await page.evaluate(ev); if (r !== undefined) console.log('eval ->', JSON.stringify(r)); } catch (e) { console.log('! eval failed:', e.message); } }
  await page.waitForTimeout(Number(flag('wait', 1500)));
  const post = flag('post', null);
  if (post) { try { const r = await page.evaluate(post); if (r !== undefined) console.log('post ->', JSON.stringify(r)); } catch (e) { console.log('! post failed:', e.message); } }
  await page.screenshot({ path: out });
  for (const line of log.console.slice(0, 60)) console.log(line);
  for (const line of log.errors.slice(0, 20)) console.log('PAGE ERROR:', line);
  console.log(`saved ${out}`);
} finally {
  await browser.close();
  if (site) await site.close();
}
