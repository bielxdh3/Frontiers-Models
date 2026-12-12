// Headless physics simulation (Node): full race with autopilot. Used for tuning + sanity (the browser tests are the real proof).
import fs from 'node:fs'; import { buildTrack } from '../src/track.js'; import { buildHeightfield, makeGround } from '../src/heightfield.js'; import { Race } from '../src/race.js'; import { DT } from '../src/vehicle.js';
const laps = +(process.argv[2] || 1), diff = process.argv[3] || 'normal';
const T = buildTrack(JSON.parse(fs.readFileSync('track.json', 'utf8'))); const t0 = Date.now(); const H = buildHeightfield(T); console.log('heightfield ms', Date.now() - t0, H.nx, H.nz);
const world = { T, H, groundAt: makeGround(T, H) };
const race = new Race(world, { laps, difficulty: diff, autopilot: true }); race.start();
let maxV = 0, steps = 0; const pl = race.player; let minV = 1e9; const speedAt = [];
while (race.state !== 'finished' && steps < 120 * 60 * 12) { race.step(DT, {}); steps++; if (race.raceOn) { maxV = Math.max(maxV, pl.car.speed); if (steps % 120 === 0) speedAt.push((pl.car.speed * 3.6).toFixed(0)); } }
console.log('state', race.state, 'raceTime', race.raceTime.toFixed(1), 'player laps', pl.lapTimes.map(t => t.toFixed(2)), 'maxV km/h', (maxV * 3.6).toFixed(0));
for (const e of race.entries) console.log(e.name.padEnd(12), 'pos', e.position, 'lap', e.lap, 'best', e.best && e.best.toFixed(2), 'resets', e.car.resets.length, e.car.resets.slice(0, 3).map(r => r.reason + '@' + r.t.toFixed(1)).join(','), 'recov', e.car.events.length, e.car.events.slice(0, 4).map(r => r.reason + '@' + r.t.toFixed(1)).join(','));
console.log('overtakes', race.overtakes.length, 'log', race.log.filter(l => l.type !== 'lap').map(l => l.type + ':' + (l.who || '')).join(' '));
console.log('speed trace (1s):', speedAt.join(' '));
