// Contact sheet of body close-ups for visual inspection of the procedural textures.
// node tools/gallery.mjs <out.png> [--ids a,b,c] [--cell 420] [--cols 4] [--phase 0.6] [--el 0.2] [--dist k] [--url ...] [--detail]
import { writeFileSync } from 'node:fs';
import { launch, openPage } from './browser.mjs';

const argv = process.argv.slice(2);
const flag = (name, def) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : def; };
const out = argv[0];
const url = flag('url', 'http://127.0.0.1:5173/?paused=1');
const ids = flag('ids', 'sun,mercury,venus,earth,moon,mars,jupiter,saturn,uranus,neptune,pluto,ceres').split(',');
const cell = Number(flag('cell', 420)), cols = Number(flag('cols', 4));
const phase = Number(flag('phase', 0.6)), el = Number(flag('el', 0.2)), distK = Number(flag('dist', 0)), detail = argv.includes('--detail');

const { browser } = await launch();
try {
  const { page, log } = await openPage(browser, url, { width: 1280, height: 800 });
  await page.waitForFunction('window.__app && window.__app.ready', null, { timeout: 60000 });
  await page.waitForFunction('window.__app.baked === true', null, { timeout: 120000 }).catch(() => console.log('! textures not finished'));
  const t = flag('t', null);
  const data = await page.evaluate(async ({ ids, cell, cols, phase, el, distK, detail, t }) => {
    const app = window.__app, { engine, rig, world } = app;
    const rows = Math.ceil(ids.length / cols);
    const sheet = document.createElement('canvas'); sheet.width = cols * cell; sheet.height = rows * cell;
    const g = sheet.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, sheet.width, sheet.height);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    if (t) { app.clock.setTime(Date.parse(t)); world.update(app.clock.simMs, true); }
    for (let k = 0; k < ids.length; k++) {
      const [id, from] = ids[k].split(':'), b = world.get(id);
      let az = Math.atan2(b.sunDir[0], b.sunDir[2]) + phase, elev = el;
      if (from) {              // "moon:earth" = look at the Moon from Earth's direction
        const o = world.get(from).pos, d = [o[0] - b.pos[0], o[1] - b.pos[1], o[2] - b.pos[2]], len = Math.hypot(d[0], d[1], d[2]);
        az = Math.atan2(d[0], d[2]); elev = Math.asin(d[1] / len);
      }
      const opts = { instant: true, az, el: elev, record: false };
      if (distK) opts.dist = rig.bodyRadius(id) * distK;
      rig.focus(id, opts); rig.settle(); rig.update(0);
      if (detail) { engine.render(0, 0); for (let n = 0; n < 60 && (engine.baking || engine.views[id].textureLevel < 2); n++) await wait(100); }
      const shot = engine.capture(cell, cell);
      g.drawImage(shot, (k % cols) * cell, Math.floor(k / cols) * cell);
      g.fillStyle = '#fff'; g.font = '14px sans-serif'; g.fillText(`${id} L${engine.views[id].textureLevel ?? '-'}`, (k % cols) * cell + 8, Math.floor(k / cols) * cell + 18);
    }
    return sheet.toDataURL('image/png');
  }, { ids, cell, cols, phase, el, distK, detail, t });
  writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
  const warn = log.console.filter((l) => !/X4008/.test(l)).slice(0, 12);
  for (const line of warn) console.log(line.slice(0, 400));
  for (const line of log.errors.slice(0, 10)) console.log('PAGE ERROR:', line.slice(0, 600));
  console.log(`saved ${out}`);
} finally {
  await browser.close();
}
