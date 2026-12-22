// Relaxes the particle interiors used by the sandbox and writes them to
// public/assets/templates.{bin,json}. Needs a WebGPU-capable Chrome.
//   node tools/settle-templates.mjs
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import http from 'node:http';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const entry = `
import { createDevice } from './src/gfx/device';
import { ParticleSim } from './src/physics/sim';
import { makeTemplate } from './src/physics/templates';
import { settle } from './src/physics/settle';
import { TEMPLATE_SPECS, POS_SCALE } from './src/physics/library';

const b64 = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

window.run = async () => {
  const { device } = await createDevice((r) => console.error('lost', r));
  const lab = new ParticleSim(device, 40000);
  await lab.init();
  const out = [];
  for (const spec of TEMPLATE_SPECS) {
    const t0 = performance.now();
    const t = makeTemplate(spec.composition, spec.count);
    const stats = await settle(lab, t);
    const q = new Int16Array(t.count * 3);
    let max = 0;
    for (let i = 0; i < q.length; i++) {
      max = Math.max(max, Math.abs(t.pos[i]));
      q[i] = Math.round(Math.max(-32767, Math.min(32767, t.pos[i] * POS_SCALE)));
    }
    console.log(spec.key, t.count, 'rms', stats.rmsSpeed.toFixed(1), 'max', max.toFixed(3), ((performance.now() - t0) / 1000).toFixed(1) + 's');
    out.push({ meta: { key: spec.key, composition: spec.composition, count: t.count, v0: t.v0, b0: t.b0, rho0: t.rho0, spacing: t.spacing }, pos: b64(new Uint8Array(q.buffer)), layer: b64(t.layer) });
  }
  return out;
};
`;

const bundle = await build({ stdin: { contents: entry, resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', write: false, logLevel: 'warning' });
const js = bundle.outputFiles[0].text;
const server = http.createServer((req, res) => {
  const isJs = req.url.startsWith('/entry.js');
  res.writeHead(200, { 'Content-Type': isJs ? 'text/javascript' : 'text/html' });
  res.end(isJs ? js : '<!doctype html><title>settle</title><script type="module" src="entry.js"></script>');
});
await new Promise((ok) => server.listen(5199, '127.0.0.1', ok));
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
try {
  const page = await browser.newPage();
  page.on('console', (m) => console.log('[page]', m.text()));
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto('http://127.0.0.1:5199/');
  await page.waitForFunction(() => window.run, null, { timeout: 30000 });
  const out = await page.evaluate(() => window.run());
  const parts = [];
  let offset = 0;
  const meta = out.map(({ meta, pos, layer }) => {
    const p = Buffer.from(pos, 'base64');
    const l = Buffer.from(layer, 'base64');
    const pad = Buffer.alloc((4 - ((p.length + l.length) % 4)) % 4);
    const entry = { ...meta, offset };
    parts.push(p, l, pad);
    offset += p.length + l.length + pad.length;
    return entry;
  });
  writeFileSync(join(root, 'public', 'assets', 'templates.bin'), Buffer.concat(parts));
  writeFileSync(join(root, 'public', 'assets', 'templates.json'), JSON.stringify(meta));
  console.log('wrote', meta.length, 'templates,', (offset / 1024).toFixed(0), 'KiB');
} finally {
  await browser.close();
  server.close();
}
