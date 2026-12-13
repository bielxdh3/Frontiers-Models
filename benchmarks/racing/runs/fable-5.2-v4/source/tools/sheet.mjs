// Contact-sheet helper: node tools/sheet.mjs out.png cols cellW cellH img1 img2 ...  (labels = file names)
import { chromium } from 'playwright';
import fs from 'node:fs'; import path from 'node:path';
export async function makeSheet(out, files, { cols = 4, w = 320, h = 180, labels = null, bg = '#111' } = {}) {
  const browser = await chromium.launch();
  const rows = Math.ceil(files.length / cols);
  const page = await browser.newPage({ viewport: { width: cols * w, height: rows * (h + 16) } });
  const cells = files.map((f, i) => {
    const b = fs.readFileSync(f).toString('base64'); const ext = path.extname(f).slice(1).replace('jpg', 'jpeg');
    return `<div style="width:${w}px;height:${h + 16}px;float:left;position:relative"><img src="data:image/${ext};base64,${b}" style="width:${w}px;height:${h}px;object-fit:contain;background:#444"><div style="font:11px monospace;color:#fff;height:16px;overflow:hidden">${(labels ? labels[i] : path.basename(f))}</div></div>`;
  }).join('');
  await page.setContent(`<body style="margin:0;background:${bg}">${cells}</body>`);
  await page.screenshot({ path: out }); await browser.close();
}
if (process.argv[1] && process.argv[1].endsWith('sheet.mjs')) {
  const [out, cols, w, h, ...files] = process.argv.slice(2);
  await makeSheet(out, files, { cols: +cols, w: +w, h: +h });
}
