// Dump the baked equirectangular maps of some bodies into one sheet, to review a recipe's whole
// surface at once (a screenshot of the globe only ever shows one hemisphere).
//   node tools/maps.mjs out.png --ids earth,moon,mars [--w 900] [--cols 2] [--aux]
import { launch, openPage } from './browser.mjs';

const args = process.argv.slice(2);
const out = args[0];
const flag = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const ids = String(flag('ids', 'earth,moon,mars,jupiter')).split(',');
const w = +flag('w', 900), cols = +flag('cols', 2), aux = args.includes('--aux');
const url = flag('url', 'http://127.0.0.1:5173/?paused=1');

const { browser } = await launch();
try {
  const { page, log } = await openPage(browser, url, { width: 1000, height: 700 });
  await page.waitForFunction('window.__app && window.__app.ready', null, { timeout: 60000 });
  await page.waitForFunction('window.__app.baked === true', null, { timeout: 120000 }).catch(() => console.log('! textures not finished'));
  const data = await page.evaluate(({ ids, w, cols, aux }) => {
    const { engine } = window.__app, h = w / 2, rows = Math.ceil(ids.length / cols);
    const sheet = document.createElement('canvas'); sheet.width = w * cols; sheet.height = h * rows;
    const ctx = sheet.getContext('2d'); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, sheet.width, sheet.height);
    ids.forEach((id, k) => {
      const view = engine.views[id]; if (!view || !view.tex) return;
      const baked = aux ? view.tex.auxBase : view.tex.base; if (!baked) return;
      const bw = baked.width, bh = baked.height, buf = new Uint8Array(bw * bh * 4);
      engine.renderer.readRenderTargetPixels(baked.target, 0, 0, bw, bh, buf);
      const c = document.createElement('canvas'); c.width = bw; c.height = bh;
      const img = new ImageData(bw, bh);
      for (let y = 0; y < bh; y++) {
        const src = (bh - 1 - y) * bw * 4, dst = y * bw * 4;
        for (let x = 0; x < bw * 4; x += 4) { img.data[dst + x] = buf[src + x]; img.data[dst + x + 1] = buf[src + x + 1]; img.data[dst + x + 2] = buf[src + x + 2]; img.data[dst + x + 3] = 255; }
      }
      c.getContext('2d').putImageData(img, 0, 0);
      const x0 = (k % cols) * w, y0 = Math.floor(k / cols) * h;
      ctx.drawImage(c, x0, y0, w, h);
      ctx.fillStyle = '#fff'; ctx.font = '13px sans-serif'; ctx.fillText(id + ' ' + bw + 'x' + bh, x0 + 6, y0 + 16);
    });
    return sheet.toDataURL('image/png');
  }, { ids, w, cols, aux });
  const fs = await import('node:fs');
  fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
  for (const e of log.errors) console.log('[pageerror]', e);
  for (const c of log.console.filter((l) => /^\[error\]/.test(l)).slice(0, 6)) console.log(c.slice(0, 300));
  console.log('saved', out);
} finally { await browser.close(); }
