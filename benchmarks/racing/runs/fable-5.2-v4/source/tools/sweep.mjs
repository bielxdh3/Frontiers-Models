import fs from 'node:fs'; import { buildTrack } from '../src/track.js'; import { buildHeightfield, makeGround } from '../src/heightfield.js'; import { Race } from '../src/race.js'; import { DT } from '../src/vehicle.js'; import { speedProfile } from '../src/ai.js';
const T = buildTrack(JSON.parse(fs.readFileSync('track.json', 'utf8'))); const H = buildHeightfield(T); const world = { T, H, groundAt: makeGround(T, H) };
for (const [gm, pm, ai] of JSON.parse(process.argv[2])) {
  const race = new Race(world, { laps: 2, difficulty: 'hard', autopilot: true });
  for (const e of race.entries) { e.car.gripMul = gm; e.car.powerMul = pm; e.driver.vProfile = speedProfile(T, race.line, ai * e.driver.pace, 70); }
  race.start(); let steps = 0, maxV = 0; while (race.state !== 'finished' && steps < 120 * 400) { race.step(DT, {}); steps++; maxV = Math.max(maxV, race.player.car.speed); }
  const bests = race.entries.map(e => e.lapTimes[1] || e.lapTimes[0] || 0).filter(x => x).sort((a, b) => a - b);
  console.log(`grip ${gm} power ${pm} ai ${ai}: flying laps ${bests.map(b => b.toFixed(1)).join(' ')} maxV ${(maxV * 3.6).toFixed(0)} recov ${race.entries.reduce((s, e) => s + e.car.events.length + e.car.resets.length, 0)}`);
}
