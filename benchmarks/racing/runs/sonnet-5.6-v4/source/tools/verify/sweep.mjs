// The whole lap every 25 m from the chase camera, High and Low: thumbnails for
// review plus a contact sheet. At each stop the line from the car to the camera
// is ray-cast against the static world, so a clipped camera fails the check.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { open, ROOT } from '../lib/harness.mjs';

const THUMB = [480, 270], CELL = [240, 135], COLS = 14;

export async function sweepSuite(suite, { out, step = 25 }) {
  const dir = path.join(out, 'sweep');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const sections = [];
  for (const quality of ['high', 'low']) {
    const session = await open({ query: `?quality=${quality}&time=golden`, viewport: { width: 960, height: 540 } });
    try {
      await session.page.addScriptTag({ path: path.join(ROOT, 'tools', 'lib', 'pose-page.js') });
      const length = await session.page.evaluate(() => {
        window.__pose.race({ player: { s: 0, d: 0, speed: 20 } });
        return window.__game.world.track.length;
      });
      const cells = [], clipped = [];
      for (let s = 0; s < length; s += step) {
        const clip = await session.page.evaluate(async (s) => {
          const g = window.__game, track = g.world.track;
          const me = g.race.player;
          g.teleport(s, 0, 20);
          // rivals wait well behind, out of the picture
          g.race.entries.filter((e) => !e.player).forEach((e, i) => e.car.place(track.wrapS(s - 260 - i * 14), 0, 20));
          me.autopilot.restart();
          g.advance(10);
          const THREE = await import('three');
          const car = me.car, cam = g.stage.camera.position;
          const from = new THREE.Vector3(car.x, car.y + 1.25, car.z);
          const ray = new THREE.Raycaster(from, cam.clone().sub(from).normalize(), 0.3, from.distanceTo(cam));
          const solids = [g.stage.terrain, g.stage.barriers, ...g.stage.environment.group.children.filter((o) => o.name !== 'vegetation')];
          const hit = ray.intersectObjects(solids, true).find((h) => h.object.visible && !h.object.material?.transparent);
          const below = cam.y - g.world.terrain.height(cam.x, cam.z);
          return hit ? { s, what: hit.object.name || hit.object.parent?.name || hit.object.type, at: +hit.distance.toFixed(2) } : below < 0.25 && Math.abs(car.d) > car.halfW ? { s, what: 'ground', at: +below.toFixed(2) } : null;
        }, s);
        if (clip) clipped.push(clip);
        const png = await session.page.screenshot();
        const name = `${quality}-s${String(Math.round(s)).padStart(4, '0')}.jpg`;
        await sharp(png).resize(...THUMB).jpeg({ quality: 82 }).toFile(path.join(dir, name));
        const label = Buffer.from(`<svg width="${CELL[0]}" height="${CELL[1]}"><rect x="0" y="0" width="58" height="17" fill="#000" opacity="0.7"/><text x="5" y="13" font-size="12" font-family="sans-serif" fill="#fff">s ${Math.round(s)}</text></svg>`);
        cells.push(await sharp(png).resize(...CELL).composite([{ input: label, left: 0, top: 0 }]).png().toBuffer());
      }
      sections.push({ quality, cells });
      suite.check(`${quality}: chase camera never clips on ${cells.length} stops`, clipped.length === 0, clipped.length ? JSON.stringify(clipped.slice(0, 8)) : 'clear');
      for (const p of session.problems.slice(0, 8)) suite.log(`  ${p}`);
    } finally {
      await session.close();
    }
  }
  const header = 40;
  const height = sections.reduce((h, s) => h + header + Math.ceil(s.cells.length / COLS) * CELL[1], 0);
  const layers = [];
  let top = 0;
  for (const { quality, cells } of sections) {
    layers.push({ input: Buffer.from(`<svg width="${COLS * CELL[0]}" height="${header}"><rect width="100%" height="100%" fill="#111"/><text x="12" y="28" font-size="24" font-family="sans-serif" fill="#fff">Quality: ${quality} — every ${step} m, chase camera, golden hour</text></svg>`), left: 0, top });
    top += header;
    cells.forEach((input, i) => layers.push({ input, left: (i % COLS) * CELL[0], top: top + Math.floor(i / COLS) * CELL[1] }));
    top += Math.ceil(cells.length / COLS) * CELL[1];
  }
  await sharp({ create: { width: COLS * CELL[0], height, channels: 3, background: '#000' } }).composite(layers).png().toFile(path.join(out, 'sweep-sheet.png'));
  suite.data.sweep = { stops: sections.map((s) => [s.quality, s.cells.length]) };
}
