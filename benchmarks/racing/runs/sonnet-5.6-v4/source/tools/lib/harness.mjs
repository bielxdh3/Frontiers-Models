// Shared test harness: serve the build, drive it with Playwright's Chromium on
// the real GPU, and collect everything the page complains about.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { listen } from '../serve.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

let served = ROOT;
/** Point every later session at another folder, e.g. the built dist/. */
export const serveFrom = (dir) => { served = dir; };

const ANGLE = { win32: 'd3d11', darwin: 'metal' }[process.platform];
export const BROWSER_ARGS = [
  '--ignore-gpu-blocklist', '--enable-gpu', '--enable-precise-memory-info', '--js-flags=--expose-gc',
  ...(ANGLE ? [`--use-angle=${ANGLE}`] : [])
];

/** `npm ci` installs Playwright but not its browser; fetch it on first use. */
export function ensureBrowser() {
  const require = createRequire(import.meta.url);
  const cli = path.join(path.dirname(require.resolve('playwright/package.json')), 'cli.js');
  const result = spawnSync(process.execPath, [cli, 'install', 'chromium'], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error('playwright install chromium failed');
}

/**
 * Start a server and a page on it. `gesture: false` keeps Chrome's autoplay
 * policy off so captures need no click; tests of the real unlock pass true.
 */
export async function open({ query = '', viewport = { width: 1920, height: 1080 }, gesture = false, ready = true, root = served, extraArgs = [], init = null } = {}) {
  const { server, url } = await listen(0, root);
  const args = [...BROWSER_ARGS, ...(gesture ? [] : ['--autoplay-policy=no-user-gesture-required']), ...extraArgs];
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args });
  const page = await browser.newPage({ viewport });
  if (init) await page.addInitScript(init);
  const problems = [];
  const external = []; // anything fetched from outside the local server
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (!/^(data|blob):$/.test(u.protocol) && u.hostname !== '127.0.0.1') external.push(r.url());
  });
  page.on('console', (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    const text = m.text();
    // the D3D shader compiler's notes about loop unrolling are not defects
    if (/X3595|X4008|gradient instruction|GPU stall due to ReadPixels/.test(text)) return;
    problems.push(`[console.${m.type()}] ${text.slice(0, 500)}`);
  });
  page.on('pageerror', (e) => problems.push(`[pageerror] ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`[http ${r.status()}] ${r.url()}`); });
  page.on('requestfailed', (r) => {
    const reason = r.failure()?.errorText || '';
    if (!/ERR_ABORTED/.test(reason)) problems.push(`[requestfailed] ${r.url()} ${reason}`); // aborted: the page moved on
  });
  const close = async () => { await browser.close(); server.close(); };
  try {
    await page.goto(`${url}index.html${query}`);
    if (ready) await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  } catch (error) {
    await close();
    throw new Error(`page did not start: ${error.message.split('\n')[0]}\n${problems.join('\n')}`);
  }
  return { page, browser, url, problems, external, close };
}

export const gpuName = (page) => page.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl2');
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
});
