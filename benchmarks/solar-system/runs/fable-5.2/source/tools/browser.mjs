// Shared helper for the verification tools: launches an installed Chromium-family browser
// (Microsoft Edge or Google Chrome) headless through playwright-core, with a fresh temporary profile,
// and hosts the project in-process on a random local port for the duration of the run.
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { listen, PROJECT_ROOT } from '../server.mjs';
import { resolve } from 'node:path';

const CANDIDATES = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/microsoft-edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

export function findBrowser() {
  const path = CANDIDATES.find((p) => existsSync(p));
  if (!path) throw new Error('No Chromium-family browser found. Set BROWSER_PATH to an Edge/Chrome executable.');
  return path;
}

export async function launch({ gpu = true } = {}) {
  const executablePath = findBrowser();
  const args = ['--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--force-color-profile=srgb'];
  if (gpu) args.push('--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11');
  else args.push('--disable-gpu', '--disable-software-rasterizer', '--disable-3d-apis');
  const browser = await chromium.launch({ executablePath, headless: true, args });
  return { browser, executablePath };
}

/** Temporary static server for this run only. `dist: true` serves the built bundle folder. */
export async function serve({ dist = false } = {}) {
  return listen(dist ? resolve(PROJECT_ROOT, 'dist') : PROJECT_ROOT, 0);
}

/** Open a page and collect console output and uncaught errors. */
export async function openPage(browser, url, { width = 1440, height = 900, scale = 1, touch = false, reducedMotion = null, locale = 'pt-BR', storageState = undefined, forcedColors = null, init = null } = {}) {
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: scale, hasTouch: touch, isMobile: touch, locale,
    reducedMotion: reducedMotion || 'no-preference', forcedColors: forcedColors || 'none', storageState, acceptDownloads: true,
  });
  for (const script of [].concat(init || [])) await context.addInitScript(script);   // runs before the application's own code
  const page = await context.newPage();
  const log = { console: [], errors: [] };
  page.on('console', (m) => { log.console.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => { log.errors.push(String(e && e.stack ? e.stack : e)); });
  page.on('requestfailed', (r) => { log.errors.push(`request failed: ${r.url()} ${r.failure() ? r.failure().errorText : ''}`); });
  await page.goto(url, { waitUntil: 'load' });
  return { context, page, log };
}
