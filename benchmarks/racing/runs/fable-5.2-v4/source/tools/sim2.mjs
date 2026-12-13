import fs from 'node:fs'; import { buildTrack } from '../src/track.js'; import { buildHeightfield, makeGround } from '../src/heightfield.js'; import { Race } from '../src/race.js'; import { DT } from '../src/vehicle.js';
const T = buildTrack(JSON.parse(fs.readFileSync('track.json', 'utf8'))); const H = buildHeightfield(T);
const world = { T, H, groundAt: makeGround(T, H) };
const race = new Race(world, { laps: 1, difficulty: 'hard', autopilot: true }); race.start(); const c = race.player.car;
for (let s = 0; s < 120 * 9; s++) { race.step(DT, {}); if (s % 30 === 0 && s > 400) console.log((s / 120).toFixed(2), race.state, 'v', (c.speed * 3.6).toFixed(1), 'vy', c.v[1].toFixed(2), 'y', c.p[1].toFixed(2), 'gear', c.gear, 'rpm', c.rpm.toFixed(0), 'thr', c.input.throttle.toFixed(2), 'br', c.input.brake.toFixed(2), 'st', c.input.steer.toFixed(2), 'lat', c.lat.toFixed(2), 'comp', c.wheels.map(w => w.comp.toFixed(2)).join(','), 'up', c.R[4].toFixed(2), 'imp', c.impact.toFixed(1)); }
