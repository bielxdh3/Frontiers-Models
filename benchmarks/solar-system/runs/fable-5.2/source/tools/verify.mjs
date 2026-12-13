// Browser verification of the real application: integrated scenarios A–G, layout audits, interaction and
// accessibility checks, recovery paths and performance measurements, in a headless Chromium-family browser.
//
//   node tools/verify.mjs [--only A,B,layout] [--out verification] [--dist] [--no-gpu] [--force] [--list]
//
// One browser, one page at a time (each suite gets a fresh profile and closes it). Scenarios are driven through
// the user interface (clicks, keys, pointer drags, file inputs, downloads); assertions read application state
// through window.__app. Exit code: 0 when every check passed, 1 when any failed, 3 when it refused to start.
// Touch input here is emulated by the browser: nothing in this file is a physical-device test.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import os from 'node:os';
import { launch, openPage, serve } from './browser.mjs';
import scenarios from './checks/scenarios.mjs';
import layout from './checks/layout.mjs';
import interaction from './checks/interaction.mjs';
import recovery from './checks/recovery.mjs';
import perf from './checks/perf.mjs';

const argv = process.argv.slice(2);
const flag = (name, def) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : def; };
const has = (name) => argv.includes(`--${name}`);
const ALL = [...scenarios, ...layout, ...interaction, ...recovery, ...perf];
if (has('list')) { for (const s of ALL) console.log(`${s.id.padEnd(12)} ${s.title}`); process.exit(0); }
const only = (flag('only', '') || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const chosen = only.length ? ALL.filter((s) => only.includes(s.id.toLowerCase()) || only.includes((s.group || '').toLowerCase())) : ALL;
if (!chosen.length) { console.error(`no suite matches --only ${only.join(',')}; use --list`); process.exit(2); }

const freeMb = Math.round(os.freemem() / 2 ** 20);
if (freeMb < 900 && !has('force')) { console.error(`Only ${freeMb} MB of memory free: not starting a browser. Close something or pass --force.`); process.exit(3); }

const outDir = resolve(flag('out', 'verification'));
mkdirSync(join(outDir, 'shots'), { recursive: true });
mkdirSync(join(outDir, 'downloads'), { recursive: true });

// ---- page-side helpers (serialized into the page) ----------------------------------------------------
const STATE = (id) => {
  const a = window.__app, r = a.rig, e = a.engine, w = a.world;
  const s = {
    sel: a.state.selected, mode: a.state.mode, scale: a.state.scale, mix: w.scale.mix, frame: a.state.frame,
    playing: a.clock.playing, rate: a.clock.rate, dir: a.clock.direction, simMs: a.clock.simMs,
    tour: a.state.tour ? { id: a.state.tour.id, step: a.state.tour.step } : null, photo: !!a.state.photo, measure: a.state.measure,
    frames: a.frames, lang: document.documentElement.lang, quality: e ? e.qualityName : null, baking: !!(e && e.baking),
    cam: r && a.state.mode === '3d' ? { focus: r.focusId, free: r.free, dist: r.dist, tDist: r.tDist, az: r.az, tAz: r.tAz, el: r.el, tEl: r.tEl, moving: !!r.trans } : null,
  };
  if (id && e && a.state.mode === '3d' && w.get(id)) {
    const b = w.get(id), o = e.project(b.pos), cv = e.canvas.getBoundingClientRect(), st = document.querySelector('.stage').getBoundingClientRect();
    const x = o.x + cv.left, y = o.y + cv.top;
    s.screen = {
      x, y, z: o.z, off: Math.hypot(x - (st.left + st.width / 2), y - (st.top + st.height / 2)),
      rPx: (b.radius / Math.max(1e-9, Math.abs(o.z))) * e.view.pxPerRad,
      inStage: o.z > 0 && x >= st.left && x <= st.right && y >= st.top && y <= st.bottom,
      stage: [st.left, st.top, st.width, st.height].map(Math.round),
    };
  }
  return s;
};
const SETTLED = () => {
  const a = window.__app, r = a.rig;
  if (!r || a.state.mode !== '3d') return true;
  return !r.trans && !a.scaleAnim && Math.abs(Math.log(r.dist / r.tDist)) < 2e-4 && Math.abs(r.az - r.tAz) < 2e-4 && Math.abs(r.el - r.tEl) < 2e-4;
};
/** Layout facts: nothing wider than the viewport, every visible control inside it, touch targets, unnamed controls. */
const AUDIT = () => {
  const vw = innerWidth, vh = innerHeight, outside = [], small = [], unnamed = [];
  const coarse = matchMedia('(pointer: coarse)').matches;
  const vis = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && el.offsetParent !== null; };
  const sel = 'button, a[href], input, select, textarea, [role="tab"], [role="menuitem"], [role="menuitemcheckbox"], [role="radio"], [role="switch"], [role="option"], [tabindex="0"]';
  for (const el of document.querySelectorAll(sel)) {
    if (!vis(el) || el.closest('.sr-only') || el.classList.contains('skip-link') || el.closest('[inert]')) continue;
    const r = el.getBoundingClientRect();
    const byId = (el.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean).map((i) => document.getElementById(i)).filter(Boolean).map((n) => n.textContent).join(' ');
    const name = (el.getAttribute('aria-label') || byId || (el.labels && [...el.labels].map((l) => l.textContent).join(' ')) || el.textContent || el.getAttribute('title') || el.getAttribute('placeholder') || '').replace(/\s+/g, ' ').trim();
    if (!name) unnamed.push(el.outerHTML.replace(/\s+/g, ' ').slice(0, 110));
    // clipped by a scroll container is fine (it can be scrolled into view); sticking out of the viewport is not
    let clip = el.parentElement, scrolled = false;
    while (clip && clip !== document.body) { const o = getComputedStyle(clip); if (/(auto|scroll|hidden)/.test(o.overflowX + o.overflowY)) { scrolled = true; break; } clip = clip.parentElement; }
    const tag = `${name.slice(0, 32) || el.tagName} [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`;
    if (!scrolled && (r.left < -1 || r.right > vw + 1 || r.top < -1 || r.bottom > vh + 1)) outside.push(tag);
    const exempt = el.classList.contains('switch-input') || ['checkbox', 'radio', 'range', 'file'].includes(el.type) || el.getAttribute('role') === 'option' || el.tagName === 'A';
    if (coarse && !exempt && (r.width < 43.5 || r.height < 43.5)) small.push(`${name.slice(0, 28)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  const st = document.querySelector('.stage').getBoundingClientRect();
  const a = window.__app, e = a.engine, cv = e && a.state.mode === '3d' ? e.canvas : null;
  return {
    vw, vh, coarse, docW: document.documentElement.scrollWidth, docH: document.documentElement.scrollHeight,
    outside: outside.slice(0, 12), small: small.slice(0, 14), unnamed: unnamed.slice(0, 10),
    stage: [Math.round(st.width), Math.round(st.height)],
    canvas: cv ? { css: [cv.clientWidth, cv.clientHeight], backing: [cv.width, cv.height], ratio: e.view.pixelRatio, view: [e.view.width, e.view.height] } : null,
  };
};

// ---- suite plumbing ----------------------------------------------------------------------------------
const NOISE = /GPU stall due to ReadPixels|Automatic fallback to software WebGL|\[\.WebGL-|WebGL: CONTEXT_LOST_WEBGL|THREE\.WebGLRenderer: Context (Lost|Restored)/;
class Suite {
  constructor(def, env) { this.id = def.id; this.title = def.title; this.group = def.group || ''; this.env = env; this.checks = []; this.notes = {}; this.p = null; this.pages = 0; }
  check(label, ok, detail) {
    const c = { label, ok: !!ok }; if (detail !== undefined && (!ok || this.env.verbose)) c.detail = detail;
    this.checks.push(c);
    console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && detail !== undefined ? `  -> ${JSON.stringify(detail).slice(0, 600)}` : ''}`);
    return !!ok;
  }
  near(label, a, b, rel = 1e-9, detail) { const ok = Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b), 1e-300); return this.check(label, ok, detail !== undefined ? detail : { a, b, rel }); }
  note(key, value) { this.notes[key] = value; console.log(`  note ${key}: ${JSON.stringify(value).slice(0, 400)}`); }
  /** Open a fresh profile on the application. Closes the previous page of this suite first. */
  async open(o = {}) {
    await this.close();
    const env = this.env, query = o.query === undefined ? 'paused=1&intro=0' : o.query;
    const url = `${env.base}${query ? `?${query}` : ''}${o.hash ? `#${o.hash}` : ''}`;
    const { page, context, log } = await openPage(env.browser, url, {
      width: o.width || 1440, height: o.height || 900, scale: o.scale || 1, touch: !!o.touch, reducedMotion: o.reducedMotion || null,
      locale: o.locale || 'pt-BR', storageState: o.storageState, forcedColors: o.forcedColors || null, init: o.init || null,
    });
    const suite = this, n = ++this.pages;
    const p = {
      page, context, log, url, label: o.label || `page ${n}`, allow: o.allowErrors || null,
      sleep: (ms) => page.waitForTimeout(ms),
      app: (fn, arg) => page.evaluate(fn, arg),
      run: (id, arg) => page.evaluate(([i, a]) => window.__app.actions.run(i, a), [id, arg]),
      state: (id) => page.evaluate(STATE, id || null),
      audit: () => page.evaluate(AUDIT),
      async ready(timeout = 90000) {
        await page.waitForFunction('window.__appReady === true || !!window.__bootError', null, { timeout });
        const err = await page.evaluate('window.__bootError || null');
        if (err) throw new Error(`boot error: ${err}`);
      },
      async settle(timeout = 7000) { await page.waitForFunction(SETTLED, null, { timeout, polling: 100 }).catch(() => {}); await page.waitForTimeout(140); },
      async baked(timeout = 60000) { await page.waitForFunction(() => { const e = window.__app.engine; return !e || !e.baking; }, null, { timeout, polling: 200 }).catch(() => {}); },
      async shot(name, opts = {}) { const file = join(outDir, 'shots', `${suite.id}-${name}.png`); await page.screenshot({ path: file, ...opts }); return file; },
      async download(trigger, name) {
        const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), trigger()]);
        const file = join(outDir, 'downloads', `${suite.id}-${name || dl.suggestedFilename()}`);
        await dl.saveAs(file);
        return { file, name: dl.suggestedFilename(), bytes: readFileSync(file) };
      },
      /** Open a top-bar menu by its visible name and choose an item (real clicks). */
      async menu(menuName, item) {
        await page.getByRole('button', { name: menuName, exact: true }).click();
        await page.locator('.menu').getByRole(/menuitem/, { name: item }).first().click().catch(async () => { await page.locator('.menu [role^="menuitem"]').filter({ hasText: item }).first().click(); });
      },
    };
    this.p = p;
    if (o.ready !== false) await p.ready();
    if (o.wait !== false) await p.sleep(o.wait || 600);
    return p;
  }
  /** Close the current page, turning anything it logged as an error into a check. */
  async close() {
    const p = this.p; if (!p) return;
    this.p = null;
    const errs = [...p.log.errors, ...p.log.console.filter((l) => l.startsWith('[error]'))].filter((l) => !NOISE.test(l) && !(p.allow && p.allow.test(l)));
    this.check(`${p.label}: no uncaught errors and no console errors`, errs.length === 0, errs.slice(0, 6));
    await p.context.close().catch(() => {});
  }
}

export const png = (bytes) => {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const ok = bytes.length > 24 && sig.every((b, i) => bytes[i] === b);
  return { ok, width: ok ? bytes.readUInt32BE(16) : 0, height: ok ? bytes.readUInt32BE(20) : 0, size: bytes.length };
};

// ---- run ---------------------------------------------------------------------------------------------
const started = Date.now();
const site = await serve({ dist: has('dist') });
const { browser, executablePath } = await launch({ gpu: !has('no-gpu') });
const env = {
  browser, base: `${site.url}${has('dist') ? 'observatorio.html' : ''}`, dist: has('dist'), gpu: !has('no-gpu'), outDir, verbose: has('verbose'), png,
  info: { date: new Date().toISOString(), node: process.version, os: `${os.type()} ${os.release()} ${os.arch()}`, cpu: `${os.cpus()[0] ? os.cpus()[0].model.trim() : '?'} × ${os.cpus().length}`, memoryGb: +(os.totalmem() / 2 ** 30).toFixed(1), freeMbAtStart: freeMb, browser: `${executablePath} ${browser.version()}`, headless: true, target: has('dist') ? 'dist/observatorio.html (bundle)' : 'source modules via server.mjs' },
};
const results = [];
let failed = 0;
try {
  for (const def of chosen) {
    console.log(`\n[${def.id}] ${def.title}`);
    const suite = new Suite(def, env), t0 = Date.now();
    try { await def.run(suite); }
    catch (err) { suite.check(`suite ran to completion`, false, String(err && err.stack ? err.stack : err).split('\n').slice(0, 6).join(' | ')); if (suite.p) await suite.p.shot('crash').catch(() => {}); }
    await suite.close().catch(() => {});
    const bad = suite.checks.filter((c) => !c.ok).length; failed += bad;
    results.push({ id: suite.id, group: suite.group, title: suite.title, seconds: +((Date.now() - t0) / 1000).toFixed(1), passed: suite.checks.length - bad, failed: bad, checks: suite.checks, notes: suite.notes });
  }
} finally {
  await browser.close().catch(() => {});
  await site.close().catch(() => {});
}
const report = { environment: env.info, seconds: +((Date.now() - started) / 1000).toFixed(1), suites: results };
const name = only.length ? `report-${only.join('-')}.json` : 'report.json';
writeFileSync(join(outDir, name), JSON.stringify(report, null, 1));
console.log('\n================ summary ================');
for (const r of results) console.log(`${r.failed ? 'FAIL' : 'ok  '} ${r.id.padEnd(12)} ${String(r.passed).padStart(3)} passed, ${String(r.failed).padStart(2)} failed  (${r.seconds} s)  ${r.title}`);
for (const r of results) for (const c of r.checks) if (!c.ok) console.log(`  x [${r.id}] ${c.label}`);
console.log(`\n${failed ? `${failed} check(s) failed` : 'all checks passed'} · report: ${join(outDir, name)}`);
process.exit(failed ? 1 : 0);
