// Headless race simulation: the same physics, AI and collisions as the game,
// run as fast as Node allows. Usage: node tools/sim.mjs [level] [cars] [laps] [--trace]
import fs from 'node:fs';
import { Driver } from '../src/ai/driver.js';
import { buildRacingLine } from '../src/ai/racingLine.js';
import { CARS } from '../src/cars/specs.js';
import { collideBarriers, collideCars } from '../src/physics/collisions.js';
import { Vehicle } from '../src/physics/vehicle.js';
import { createRng } from '../src/core/rng.js';
import { World } from '../src/world/world.js';

const def = JSON.parse(fs.readFileSync(new URL('../track.json', import.meta.url)));
const [level = 'hard', nArg = '1', lapsArg = '1'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const trace = process.argv.includes('--trace');
let t0 = performance.now();
const world = new World(def);
console.log(`world built in ${(performance.now() - t0).toFixed(0)} ms; length ${world.track.length.toFixed(0)} m`);
t0 = performance.now();
const line = buildRacingLine(world);
console.log(`racing line in ${(performance.now() - t0).toFixed(0)} ms`);

const rng = createRng('sim');
const cars = [], drivers = [];
for (let k = 0; k < +nArg; k++) {
  const car = new Vehicle(k % 2 ? CARS.falco : CARS.aurora, world, k);
  const g = world.gridSlot(k);
  car.place(g.s, g.d);
  cars.push(car);
  drivers.push(new Driver(car, world, line, level, rng, +nArg > 1 ? 0.945 + k * 0.018 : 1));
}

const track = world.track;
const dt = 1 / 120;
const stats = cars.map((c) => ({ prev: c.s, progress: track.deltaS(track.startS, c.s), lapStart: 0, laps: [], max: 0, impacts: 0, resets: [], minV: Infinity, over: 0, airborne: 0, maxSlip: 0 }));
const target = +lapsArg * track.length;
let t = 0, overtakes = 0;
const speedAt = [];
let order = cars.map((_, i) => i);
t0 = performance.now();
while (t < 200 * +lapsArg + 30) {
  t += dt;
  for (let k = 0; k < cars.length; k++) {
    const car = cars[k];
    car.step(dt, drivers[k].control(dt, cars));
    collideBarriers(car, world);
  }
  collideCars(cars);
  for (let k = 0; k < cars.length; k++) {
    const car = cars[k], st = stats[k];
    st.progress += track.deltaS(st.prev, car.s);
    st.prev = car.s;
    st.max = Math.max(st.max, car.speed);
    { const over = Math.abs(car.d) - car.halfW; if (over > st.over) { st.over = over; st.overAt = car.s; } }
    st.maxSlip = Math.max(st.maxSlip, Math.abs(car.bodySlip));
    if (car.airborne) st.airborne += dt;
    for (const e of car.events) {
      if (e.type === 'impact' && e.kind !== 'car') { st.impacts++; if (trace && k === 0) console.log(`  hit ${e.kind} s=${car.s.toFixed(0)} d=${car.d.toFixed(1)} v=${(car.speed*3.6).toFixed(0)} str=${e.strength.toFixed(1)} zone=${track.zoneAt(car.s)}`); }
      if (e.type === 'reset') st.resets.push(`${e.reason}@${e.s.toFixed(0)}`);
    }
    car.events.length = 0;
    if (st.progress >= (st.laps.length + 1) * track.length) {
      st.laps.push(t - st.lapStart);
      st.lapStart = t;
    }
    if (k === 0 && trace) {
      const bin = Math.floor(car.s / 50);
      const e = speedAt[bin] || (speedAt[bin] = { v: Infinity, d: 0, curv: 0 });
      if (car.speed < e.v) { e.v = car.speed; e.d = car.d; }
      e.curv = Math.max(e.curv, Math.abs(track.at(car.s).curv));
    }
  }
  const next = order.slice().sort((a, b) => stats[b].progress - stats[a].progress);
  if (t > 8) for (let i = 0; i < next.length; i++) if (next[i] !== order[i]) { overtakes++; break; }
  order = next;
  if (stats.every((s) => s.progress >= target)) break;
}
const wall = (performance.now() - t0) / 1000;
console.log(`simulated ${t.toFixed(1)} s in ${wall.toFixed(1)} s wall`);
stats.forEach((st, k) => {
  console.log(`car ${k} ${cars[k].spec.id}: laps ${st.laps.map((x) => x.toFixed(2)).join(' / ') || '-'}  vmax ${(st.max * 3.6).toFixed(0)} km/h  beyondEdge ${st.over.toFixed(2)} m @s${(st.overAt||0).toFixed(0)}  wallHits ${st.impacts}  resets [${st.resets.join(', ')}]  airborne ${st.airborne.toFixed(1)}s  maxSlip ${(st.maxSlip * 57.3).toFixed(0)}deg`);
});
console.log(`order changes: ${overtakes}`);
if (trace) speedAt.forEach((e, i) => e && console.log(`s ${String(i * 50).padStart(4)}  ${(e.v * 3.6).toFixed(0).padStart(3)} km/h  d ${e.d.toFixed(1).padStart(5)}  R ${e.curv > 1e-4 ? (1 / e.curv).toFixed(0) : 'inf'}`));
