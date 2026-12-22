// State and memory hygiene (spec 13.1.3): three cycles of pause/resume, mid-race
// restart and return to the main menu, all with real key presses, measuring
// audio voices, JS heap (after forced GC) and GPU resources.
import path from 'node:path';
import { open } from '../lib/harness.mjs';
import { frames, menuToRace, press, screen, vitals, waitScreen } from './drive.mjs';

const racing = (page) => page.waitForFunction(() => window.__game.race.phase === 'racing', null, { timeout: 10000 });
const fresh = (page) => page.evaluate(() => {
  const g = window.__game, r = g.race;
  return r.phase === 'countdown' && r.time === 0 && r.log.length === 0 && r.entries.every((e) => e.lap === 0 && !e.lapTimes.length && e.best === null)
    && g.hud.callout === null && g.hud.wrong === 0;
});

export async function hygieneSuite(suite, { out }) {
  const session = await open({ query: '?quality=high' });
  const { page } = session;
  const cycles = [];
  let stale = 0, resumed = 0;
  try {
    await waitScreen(page, 'menu');
    await press(page, 'ArrowDown');
    await press(page, 'ArrowUp');
    const intoRace = async () => {
      await menuToRace(page);
      await press(page, 'Enter');
      await waitScreen(page, 'race');
      await page.evaluate(() => { window.__game.state.autopilot = true; });
      await racing(page);
      await page.waitForTimeout(4000);
    };
    await intoRace();
    const before = await vitals(page);
    for (let cycle = 1; cycle <= 3; cycle++) {
      await press(page, 'Escape');
      const held = await page.evaluate(() => window.__game.race.time);
      await page.waitForTimeout(1200);
      const paused = await vitals(page);
      await press(page, 'Enter'); // Resume
      await page.waitForTimeout(800);
      if (paused.screen === 'paused' && (await screen(page)) === 'race' && (await page.evaluate(() => window.__game.race.time)) > held) resumed++;

      await press(page, 'Escape');
      await press(page, 'ArrowDown'); // Restart race
      await press(page, 'Enter');
      if (!(await fresh(page))) stale++;
      await racing(page);
      await page.waitForTimeout(3000);

      await press(page, 'Escape');
      await press(page, 'ArrowDown', 4); // Main menu
      await press(page, 'Enter');
      await waitScreen(page, 'menu');
      await page.waitForTimeout(2500);
      const menu = await vitals(page);
      await intoRace();
      cycles.push({ cycle, paused, menu, race: await vitals(page) });
      suite.log(`cycle ${cycle}: ${JSON.stringify(cycles[cycle - 1].race)}`);
    }
    await frames(page, 2);
    await page.screenshot({ path: path.join(out, 'evidence', 'hygiene-after.png') });

    const all = [before, ...cycles.map((c) => c.race)];
    const spread = (key) => [Math.min(...all.map((v) => v[key])), Math.max(...all.map((v) => v[key]))];
    suite.data = { before, cycles, voicesBeforeRestarts: before.loops, voicesAfterRestarts: cycles[2].race.loops };
    suite.check('pause holds the race and resume continues it (3x)', resumed === 3, `${resumed}/3`);
    suite.check('every restart starts a clean race (3x)', stale === 0, stale ? `${stale} restarts carried state over` : 'clock, laps, log and HUD reset');
    // looping voices are the engines and ambience; anything above them is a one-shot (a pop, an impact) still ringing
    suite.check('no duplicated audio voices', spread('loops')[0] === spread('loops')[1] && spread('voices')[1] - spread('loops')[0] <= 4 && all.every((v) => v.engines === 6 && v.aiEngines === 5),
      `looping voices ${all.map((v) => v.loops).join(', ')} (menu ${cycles.map((c) => c.menu.loops).join(', ')}), all sources ${all.map((v) => v.voices).join(', ')}, ${all[0].engines} engines`);
    const heap = all.map((v) => v.heapMB);
    suite.check('JS heap is stable across cycles', heap[3] - heap[1] < 12, `${heap.join(' -> ')} MB after forced GC`);
    suite.check('GPU geometries and textures do not grow', cycles[2].race.geometries <= cycles[0].race.geometries && cycles[2].race.textures <= cycles[0].race.textures,
      `geometries ${all.map((v) => v.geometries).join(', ')}; textures ${all.map((v) => v.textures).join(', ')}`);
    suite.check('scene graph and menus do not accumulate', spread('sceneObjects')[0] === spread('sceneObjects')[1] && all.every((v) => v.uiNodes === 0 && v.rigs === 6),
      `scene objects ${all.map((v) => v.sceneObjects).join(', ')}, menu nodes in race ${all.map((v) => v.uiNodes).join(', ')}`);
    suite.check('no console errors and no external requests', !session.problems.length && !session.external.length, [...session.problems, ...session.external].slice(0, 4).join(' | ') || 'clean');
  } finally {
    await session.close();
  }
}
