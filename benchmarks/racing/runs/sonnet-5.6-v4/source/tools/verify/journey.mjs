// Full races through the real menus with real key presses (spec 13.1.1, 13.1.2
// and 13.1.7): three laps at golden hour, then six laps at night. The autopilot
// drives so a test can finish a race; everything else is what a player does.
// Long stretches are fast-forwarded with drawing off; the game loop, physics,
// AI, audio and cameras all still run.
import path from 'node:path';
import { UNDERSIDE } from '../../src/race/race.js';
import { open } from '../lib/harness.mjs';
import { advance, fastForward, frames, installClipProbe, menuToRace, press, screen, settled, snapshot, waitScreen } from './drive.mjs';

/** What the race log and the field say once a race is over. */
const summary = (page) => page.evaluate(() => {
  const g = window.__game, race = g.race, me = race.player;
  return {
    laps: race.laps, difficulty: race.difficulty, time: +race.time.toFixed(2),
    playerFinished: me.finished, playerLaps: me.lapTimes.map((t) => +t.toFixed(2)), position: me.position,
    resets: race.log.filter((l) => l.reason !== 'overtake'),
    contact: race.contact,
    overtakes: race.log.filter((l) => l.reason === 'overtake').length,
    aiOvertakes: race.log.filter((l) => l.reason === 'overtake' && l.ai).length,
    results: race.results?.map((r) => ({ name: r.name, position: r.position, time: +r.time.toFixed(2), projected: r.projected })),
    rows: document.querySelectorAll('#ui table.results tr').length - 1,
    approx: document.querySelectorAll('#ui .approx').length
  };
});

function checkRace(suite, label, data, clips, probes) {
  suite.check(`${label}: the player completes ${data.laps} laps`, data.playerFinished && data.playerLaps.length === data.laps,
    `laps ${data.playerLaps.join(' / ')} s, finished P${data.position}`);
  suite.check(`${label}: results list all six, unfinished cars marked ≈`, data.rows === 6 && data.results.filter((r) => r.projected).length === data.approx,
    `${data.rows} rows, ${data.approx} estimated`);
  suite.check(`${label}: no safety reset (under-terrain, tunnelling, out of world or stuck AI)`, data.resets.length === 0, JSON.stringify(data.resets.slice(0, 5)));
  const { gap, sink } = data.contact;
  suite.check(`${label}: tyres on the ground and chassis clear of it at every step`, gap <= 1.5 && sink < UNDERSIDE,
    `worst tyre gap ${(gap * 100).toFixed(1)} cm, underside ${((UNDERSIDE - sink) * 100).toFixed(1)} cm clear at the least`);
  suite.check(`${label}: at least one AI overtake logged`, data.aiOvertakes >= 1, `${data.aiOvertakes} AI-on-AI, ${data.overtakes} in all`);
  suite.check(`${label}: chase and cockpit cameras never clip`, clips.length === 0, clips.length ? JSON.stringify(clips) : `${probes} probes clear`);
}

export async function journeySuite(suite, { out }) {
  const shot = (name) => path.join(out, 'evidence', `journey-${name}.png`);
  const session = await open({ query: '?quality=high&time=golden', gesture: true });
  const { page } = session;
  const clips = [];
  let probes = 0;
  const probe = async () => {
    probes++;
    const clip = await page.evaluate(() => window.__clip());
    if (clip) clips.push(clip);
  };
  const forward = async (options) => {
    const r = await fastForward(page, options);
    probes += r.probes;
    clips.push(...r.clips);
    return r;
  };
  try {
    await installClipProbe(page);
    await waitScreen(page, 'menu');
    await settled(page);
    await page.screenshot({ path: shot('menu') });
    await press(page, 'ArrowDown');
    await press(page, 'ArrowUp');
    await page.waitForFunction(() => window.__game.audio.stats().state === 'running', null, { timeout: 15000 });
    suite.check('sound unlocks on the first key press', true, 'AudioContext running');

    // garage: another livery, the other car
    await press(page, 'Enter');
    await waitScreen(page, 'garage');
    const pick = () => page.evaluate(() => ({ car: window.__game.settings.car, livery: window.__game.settings.livery }));
    const first = await pick();
    await press(page, 'ArrowDown');
    await press(page, 'ArrowRight');
    await press(page, 'ArrowUp');
    await press(page, 'ArrowRight');
    const chosen = await pick();
    await frames(page, 90);
    await page.screenshot({ path: shot('garage') });
    suite.check('garage changes car and livery', chosen.car !== first.car && chosen.livery !== first.livery, `${first.car}/${first.livery} -> ${chosen.car}/${chosen.livery}`);
    await press(page, 'ArrowDown', 2);
    await press(page, 'Enter');
    await waitScreen(page, 'setup');
    await frames(page, 30);
    await page.screenshot({ path: shot('setup') });
    const setup = await page.evaluate(() => ({ laps: window.__game.settings.laps, time: window.__game.settings.time, difficulty: window.__game.settings.difficulty }));
    await press(page, 'ArrowDown', 4);
    await press(page, 'Enter');
    await waitScreen(page, 'intro');
    await frames(page, 60);
    await page.screenshot({ path: shot('intro') });
    suite.check('menu -> garage -> setup -> grid intro', true, `${setup.laps} laps, ${setup.difficulty}, ${setup.time}`);

    // countdown in real time, with the throttle held from before the start
    await waitScreen(page, 'race', 20000);
    await page.keyboard.down('KeyW');
    const at = () => page.evaluate(() => ({ phase: window.__game.race.phase, countdown: window.__game.race.countdown, x: window.__game.race.player.car.x, z: window.__game.race.player.car.z, rpm: window.__game.race.player.car.rpm }));
    const g0 = await at();
    await page.waitForFunction(() => window.__game.race.countdown < 0.5 || window.__game.race.phase === 'racing', null, { timeout: 10000 });
    const g1 = await at();
    await page.waitForFunction(() => window.__game.race.phase === 'racing', null, { timeout: 10000 });
    await page.keyboard.up('KeyW');
    const moved = Math.hypot(g1.x - g0.x, g1.z - g0.z);
    suite.check('3-2-1 countdown holds the grid: throttle only revs', g0.phase === 'countdown' && moved < 0.05 && g1.rpm > g0.rpm, `moved ${moved.toFixed(3)} m, ${g0.rpm.toFixed(0)} -> ${g1.rpm.toFixed(0)} rpm`);
    const field = await page.evaluate(() => window.__game.race.entries.filter((e) => !e.player).length);
    suite.check('five AI cars on the grid with the player', field === 5, `${field} AI`);

    // live driving (autopilot, test only), both cameras
    await page.evaluate(() => { window.__game.state.autopilot = true; });
    await page.waitForTimeout(8000);
    await probe();
    await page.screenshot({ path: shot('race-chase') });
    await press(page, 'KeyC');
    await page.waitForTimeout(4000);
    await probe();
    await page.screenshot({ path: shot('race-cockpit') });
    const view = await page.evaluate(() => window.__game.chase.mode);
    await press(page, 'KeyC');
    suite.check('chase/cockpit toggle during the race', view === 'cockpit' && (await page.evaluate(() => window.__game.chase.mode)) === 'chase', `C -> ${view} -> chase`);

    // lap 2, main straight: the player takes over and holds Shift
    await forward({ seconds: 400, until: { lap: 2, past: 30 } });
    // the test autopilot boosts whenever it can, so hand the player a known tank
    await page.evaluate(() => { window.__game.state.autopilot = false; window.__game.race.player.car.nitro = 0.6; });
    const tank = () => page.evaluate(() => ({ nitro: window.__game.race.player.car.nitro, v: window.__game.race.player.car.speed * 3.6, active: window.__game.race.player.car.nitroActive }));
    const before = await tank();
    await page.keyboard.down('KeyW');
    await page.keyboard.down('ShiftLeft');
    await advance(page, 75);
    const during = await tank();
    await snapshot(page, shot('nitro'));
    await page.keyboard.up('ShiftLeft');
    await page.keyboard.up('KeyW');
    await page.evaluate(() => { window.__game.state.autopilot = true; });
    suite.check('nitro fires on Shift during the race', during.active && during.nitro < before.nitro - 0.05,
      `tank ${before.nitro.toFixed(2)} -> ${during.nitro.toFixed(2)} at ${during.v.toFixed(0)} km/h`);

    // lap 2 from the cockpit, the rest from the chase camera
    await press(page, 'KeyC');
    await forward({ seconds: 400, until: { lap: 3 } });
    await press(page, 'KeyC');
    await forward({ seconds: 600, until: { finished: true } });
    await forward({ seconds: 20, until: { screen: 'results' } });
    const data = await summary(page);
    await snapshot(page, shot('results'));
    suite.data.race = data;
    checkRace(suite, '3-lap golden hour', data, clips, probes);
    suite.check('race -> results', (await screen(page)) === 'results');

    // race again from the results screen
    await page.evaluate(() => { window.__game.state.manual = false; });
    await press(page, 'Enter');
    await frames(page, 5);
    const again = await page.evaluate(() => ({ screen: window.__game.game.screen, phase: window.__game.race.phase, time: window.__game.race.time, lap: window.__game.race.player.lap, laps: window.__game.race.player.lapTimes.length, results: !!window.__game.race.results }));
    await page.waitForFunction(() => window.__game.race.phase === 'racing', null, { timeout: 10000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: shot('race-again') });
    suite.check('Race again starts a fresh race', again.screen === 'race' && again.phase === 'countdown' && again.time === 0 && again.lap === 0 && again.laps === 0 && !again.results, JSON.stringify(again));
    suite.check('no console errors and no external requests', !session.problems.length && !session.external.length, [...session.problems, ...session.external].slice(0, 4).join(' | ') || 'clean');
  } finally {
    await session.close();
  }
}

export async function nightSuite(suite, { out }) {
  const shot = (name) => path.join(out, 'evidence', `night-${name}.png`);
  const session = await open({ query: '?quality=high' });
  const { page } = session;
  try {
    await installClipProbe(page);
    await waitScreen(page, 'menu');
    await menuToRace(page, { laps: 6, time: 'night', log: (s) => suite.log(`reached ${s}`) });
    await frames(page, 90);
    await page.screenshot({ path: shot('intro') });
    await press(page, 'Enter'); // skip the intro
    await waitScreen(page, 'race');
    await frames(page, 30);
    const lights = await page.evaluate(() => {
      const g = window.__game, night = g.stage.night;
      return {
        mode: g.stage.mode, phase: g.race.phase, laps: g.race.laps,
        lampStrength: night.lampStrength.value, lampMap: night.lampMap.value.image.width,
        lamps: g.scenery.lamps.length,
        headPools: night.headLights.value.filter((v) => v.w > 0).length,
        tailGlows: night.tailLights.value.filter((v) => v.w > 0).length,
        beams: g.fleet.beams.filter((b) => b.visible && b.intensity > 0).length
      };
    });
    await page.screenshot({ path: shot('grid') });
    suite.data.lights = lights;
    suite.check('night race starts with 6 laps selected', lights.mode === 'night' && lights.laps === 6, `${lights.mode}, ${lights.laps} laps, ${lights.phase}`);
    suite.check('streetlamps are lit', lights.lampStrength > 0 && lights.lampMap > 1, `${lights.lamps} lamps, light map ${lights.lampMap} px, strength ${lights.lampStrength}`);
    suite.check('headlights and tail lights are on, AI included', lights.beams >= 3 && lights.headPools >= 3 && lights.tailGlows >= 3,
      `${lights.beams} beams, ${lights.headPools} road pools, ${lights.tailGlows} tail glows`);

    await page.evaluate(() => { window.__game.state.autopilot = true; });
    await page.waitForFunction(() => window.__game.race.phase === 'racing', null, { timeout: 10000 });
    await page.waitForTimeout(6000);
    await page.screenshot({ path: shot('race') });
    const first = await fastForward(page, { seconds: 200, until: { lap: 2 } });
    await snapshot(page, shot('lap-2'));
    const rest = await fastForward(page, { seconds: 900, until: { finished: true } });
    await fastForward(page, { seconds: 20, until: { screen: 'results' } });
    const data = await summary(page);
    await snapshot(page, shot('results'));
    suite.data.race = data;
    checkRace(suite, '6-lap night', data, [...first.clips, ...rest.clips], first.probes + rest.probes);
    suite.check('no console errors and no external requests', !session.problems.length && !session.external.length, [...session.problems, ...session.external].slice(0, 4).join(' | ') || 'clean');
  } finally {
    await session.close();
  }
}
