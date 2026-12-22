// Steering and control integrity (spec 13.1.4) with real key presses on the
// Z1 waterfront straight, plus camera, pause and gamepad.
import path from 'node:path';
import { open } from '../lib/harness.mjs';
import { advance, press, screen } from './drive.mjs';

const KMH = 3.6;

export async function controlsSuite(suite, { out }) {
  const session = await open({ query: '?quality=high&time=golden' });
  const { page } = session;
  try {
    // a race already past its countdown, rivals parked on the far side of the lap
    const straight = await page.evaluate(() => {
      const g = window.__game, track = g.world.track;
      g.state.manual = true;
      g.game.startRace({ intro: false });
      g.advance(200);
      let best = { s0: 0, length: 0 }, run = null;
      const z1 = track.zones[0];
      for (let k = 0; k < track.deltaS(z1.s0, z1.s1); k += 2) {
        const s = track.wrapS(z1.s0 + k);
        if (Math.abs(track.at(s).curv) < 0.002) {
          run ||= { s0: s, length: 0 };
          run.length += 2;
          if (run.length > best.length) best = { ...run };
        } else run = null;
      }
      g.race.entries.filter((e) => !e.player).forEach((e, i) => e.car.place(track.wrapS(best.s0 + track.length / 2 + i * 12), 0, 0));
      return best;
    });
    suite.log(`Z1 straight used: s ${straight.s0.toFixed(0)} + ${straight.length} m`);

    const state = () => page.evaluate(() => {
      const c = window.__game.race.player.car;
      return { x: c.x, z: c.z, d: c.d, heading: c.heading, v: c.speed, nitro: c.nitro };
    });
    const place = (speed) => page.evaluate(({ s, speed }) => {
      const g = window.__game;
      g.teleport(s, 0, speed);
      g.race.player.car.nitro = 1;
      g.advance(2);
    }, { s: straight.s0 + 10, speed });

    for (const [key, sign, name] of [['KeyD', 1, 'right'], ['KeyA', -1, 'left']]) {
      await place(80 / KMH);
      await page.keyboard.down('KeyW');
      await advance(page, 30);
      const before = await state();
      await page.keyboard.down(key);
      await advance(page, 36); // 0.6 s
      const after = await state();
      await page.keyboard.up(key);
      await page.keyboard.up('KeyW');
      const lateral = (after.x - before.x) * Math.cos(before.heading) + (after.z - before.z) * Math.sin(before.heading);
      const yaw = Math.atan2(Math.sin(after.heading - before.heading), Math.cos(after.heading - before.heading)) * 57.2958;
      suite.data[name] = { lateralM: +lateral.toFixed(2), trackDeltaD: +(after.d - before.d).toFixed(2), yawDeg: +yaw.toFixed(1) };
      suite.check(`${key.slice(3)} for 0.6 s steers ${name} of the spline tangent (lateral and yaw)`,
        Math.sign(lateral) === sign && Math.sign(after.d - before.d) === sign && Math.sign(yaw) === sign && Math.abs(lateral) > 0.3,
        `lateral ${lateral.toFixed(2)} m, track offset ${(after.d - before.d).toFixed(2)} m, yaw ${yaw.toFixed(1)}° (clockwise positive)`);
    }

    const sprint = async (shift) => {
      await place(70 / KMH);
      const start = await state();
      await page.keyboard.down('KeyW');
      if (shift) await page.keyboard.down('ShiftLeft');
      await advance(page, 90);
      const end = await state();
      await page.keyboard.up('KeyW');
      if (shift) await page.keyboard.up('ShiftLeft');
      return { gain: (end.v - start.v) * KMH, nitro: end.nitro };
    };
    const plain = await sprint(false), boosted = await sprint(true);
    suite.data.nitro = { plainGainKmh: +plain.gain.toFixed(1), shiftGainKmh: +boosted.gain.toFixed(1), tankAfter: +boosted.nitro.toFixed(2) };
    suite.check('Shift increases acceleration and drains the nitro meter', boosted.gain > plain.gain * 1.08 && boosted.nitro < 0.9 && plain.nitro >= 0.99,
      `+${plain.gain.toFixed(1)} km/h in 1.5 s without, +${boosted.gain.toFixed(1)} km/h with Shift; tank ${boosted.nitro.toFixed(2)}`);

    await place(90 / KMH);
    const fast = await state();
    await page.keyboard.down('KeyS');
    await advance(page, 60);
    await page.keyboard.up('KeyS');
    const slowed = await state();
    suite.check('S brakes', slowed.v < fast.v - 4, `${(fast.v * KMH).toFixed(0)} -> ${(slowed.v * KMH).toFixed(0)} km/h in 1 s`);

    const modes = [];
    for (let i = 0; i < 2; i++) {
      await press(page, 'KeyC');
      modes.push(await page.evaluate(() => window.__game.chase.mode));
    }
    suite.check('C switches between chase and cockpit', modes.join() === 'cockpit,chase', modes.join(' -> '));
    await press(page, 'KeyC');
    await advance(page, 30);
    await page.screenshot({ path: path.join(out, 'evidence', 'controls-cockpit.png') });
    await press(page, 'KeyC');

    await press(page, 'Escape');
    const t0 = await page.evaluate(() => window.__game.race.time);
    await advance(page, 60);
    const t1 = await page.evaluate(() => window.__game.race.time);
    const paused = await screen(page);
    await page.screenshot({ path: path.join(out, 'evidence', 'pause-menu.png') });
    await press(page, 'Escape');
    suite.check('Esc pauses the race and resumes it', paused === 'paused' && t1 === t0 && (await screen(page)) === 'race', `screen ${paused}, clock held at ${t0.toFixed(2)} s`);

    // a standard-mapping gamepad: left stick right and the right trigger
    await place(60 / KMH);
    const pad = await page.evaluate(() => {
      const g = window.__game;
      const button = (value) => ({ pressed: value > 0.5, value });
      const fake = { connected: true, mapping: 'standard', axes: [1, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => button(i === 7 ? 1 : 0)) };
      const real = navigator.getGamepads.bind(navigator);
      navigator.getGamepads = () => [fake];
      const d0 = g.race.player.car.d, v0 = g.race.player.car.speed;
      g.advance(40);
      navigator.getGamepads = real;
      return { dd: g.race.player.car.d - d0, dv: g.race.player.car.speed - v0 };
    });
    suite.check('gamepad stick steers and trigger accelerates', pad.dd > 0.3 && pad.dv > 0, `offset +${pad.dd.toFixed(2)} m, speed +${(pad.dv * KMH).toFixed(1)} km/h`);

    suite.check('no console errors and no external requests', !session.problems.length && !session.external.length, [...session.problems, ...session.external].slice(0, 4).join(' | ') || 'clean');
  } finally {
    await session.close();
  }
}
