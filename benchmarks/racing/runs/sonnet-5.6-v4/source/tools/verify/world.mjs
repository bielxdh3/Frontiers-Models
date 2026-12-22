// Headless checks of the world, the car and the race rules: the same modules the
// game runs, driven from Node.
import crypto from 'node:crypto';
import fs from 'node:fs';
import { DIFFICULTY, Driver } from '../../src/ai/driver.js';
import { buildRacingLine } from '../../src/ai/racingLine.js';
import { CARS } from '../../src/cars/specs.js';
import { Vehicle } from '../../src/physics/vehicle.js';
import { lineUp } from '../../src/race/field.js';
import { PHYSICS_DT, Race, UNDERSIDE } from '../../src/race/race.js';
import { SURFACES } from '../../src/world/layout.js';
import { buildScenery } from '../../src/world/scenery.js';
import { validateWorld } from '../../src/world/validate.js';
import { World } from '../../src/world/world.js';

const KMH = 3.6;
const definition = () => JSON.parse(fs.readFileSync(new URL('../../track.json', import.meta.url)));

function build() {
  const world = new World(definition());
  const scenery = buildScenery(world);
  return { world, scenery };
}

const fingerprint = (scenery) => crypto.createHash('sha256')
  .update(JSON.stringify([scenery.buildings, scenery.trees, scenery.props, scenery.rocks ?? []])).digest('hex');

/** An endless flat straight along -z: what the car alone can do. */
function proving() {
  const frame = (s) => ({ s, x: 0, y: 0, z: -s, fx: 0, fz: -1, rx: 1, rz: 0, heading: 0, halfW: 1e5, tanBank: 0, curv: 0, grade: 0 });
  return {
    track: {
      at: frame, index: () => 0,
      project: (x, z, hint, out = {}) => Object.assign(out, { s: -z, d: x, halfW: 1e5, index: 0 })
    },
    layout: { surfaceAt: () => SURFACES.asphalt },
    groundY: () => 0
  };
}

function cruise(spec, kmh, seconds = 0) {
  const car = new Vehicle(spec, proving());
  car.place(0, 0, kmh / KMH);
  for (let t = 0; t < seconds; t += PHYSICS_DT) car.step(PHYSICS_DT, { throttle: car.speed * KMH < kmh ? 1 : 0 });
  return car;
}

const drive = (car, seconds, input) => {
  for (let t = 0; t < seconds - 1e-9; t += PHYSICS_DT) car.step(PHYSICS_DT, typeof input === 'function' ? input(car, t) : input);
  return car;
};

export async function worldSuite(suite) {
  const { world, scenery } = build();
  const track = world.track;

  // ------------------------------------------------------------ world integrity
  const report = validateWorld(world);
  suite.data.validate = { ...report.stats, errors: report.errorCount };
  suite.check('validateWorld has no errors', report.ok, JSON.stringify(report.ok ? report.stats : report.counts));
  suite.check('lap length is 2.5-3.5 km', track.length >= 2500 && track.length <= 3500, `${track.length.toFixed(1)} m`);
  const again = build();
  suite.check('the same seed builds the same world', fingerprint(scenery) === fingerprint(again.scenery), fingerprint(scenery).slice(0, 16));

  // ------------------------------------------------------------ steering
  for (const [key, sign] of [['right (D)', 1], ['left (A)', -1]]) {
    const car = cruise(CARS.aurora, 50);
    const before = { x: car.x, z: car.z, heading: car.heading };
    drive(car, 0.6, { throttle: 0.3, steer: sign });
    // lateral offset in the car's starting frame: heading 0 looks along -z, right is +x
    const lateral = car.x - before.x;
    const yaw = (car.heading - before.heading) * 57.2958;
    suite.check(`steering ${key} moves and yaws ${sign > 0 ? 'right, clockwise' : 'left, anticlockwise'}`,
      Math.sign(lateral) === sign && Math.sign(yaw) === sign, `lateral ${lateral.toFixed(2)} m, yaw ${yaw.toFixed(1)}°`);
  }

  // ------------------------------------------------------------ cornering and nitro
  suite.data.turning = [];
  for (const spec of Object.values(CARS)) {
    for (const kmh of [75, 95]) {
      const car = cruise(spec, kmh, 1);
      let radius = 0, samples = 0;
      drive(car, 5, (c, t) => {
        if (t > 3) { radius += c.speed / Math.max(1e-3, Math.abs(c.yawRate)); samples++; }
        return { steer: 1, throttle: c.speed * KMH < kmh ? 1 : 0.2 };
      });
      suite.data.turning.push({ car: spec.id, kmh, radius: +(radius / samples).toFixed(1) });
    }
    const tight = suite.data.turning.find((t) => t.car === spec.id && t.kmh === 75);
    suite.check(`${spec.id} holds a 40 m circle at 75 km/h`, tight.radius <= 40, `${tight.radius} m`);
  }
  suite.data.nitro = [];
  for (const spec of Object.values(CARS)) {
    // acceleration over a whole speed range: a short window mostly measures gear changes
    const to140 = (nitro) => {
      const car = cruise(spec, 60);
      let t = 0;
      for (; car.speed * KMH < 140 && t < 40; t += PHYSICS_DT) { car.nitro = 1; car.step(PHYSICS_DT, { throttle: 1, nitro }); }
      return t;
    };
    const top = (nitro) => {
      const car = cruise(spec, 180);
      drive(car, 45, (c) => { c.nitro = 1; return { throttle: 1, nitro }; });
      return car.speed * KMH;
    };
    const plain = to140(false), boosted = to140(true);
    const accel = plain / boosted - 1;
    const tank = cruise(spec, 70);
    tank.nitro = 1;
    drive(tank, 2, { throttle: 1, nitro: true });
    const vmax = top(false), vboost = top(true);
    suite.data.nitro.push({ car: spec.id, from60to140: +plain.toFixed(2), withNitro: +boosted.toFixed(2), accel: +(accel * 100).toFixed(1), vmax: +vmax.toFixed(1), vmaxNitro: +vboost.toFixed(1) });
    suite.check(`${spec.id} nitro adds 15-25 % acceleration and drains`, accel >= 0.15 && accel <= 0.25 && tank.nitro < 1,
      `60-140 km/h in ${plain.toFixed(2)} s, ${boosted.toFixed(2)} s with nitro (+${(accel * 100).toFixed(1)} %), tank ${tank.nitro.toFixed(2)} after 2 s`);
    suite.check(`${spec.id} nitro adds 15-20 km/h of top speed`, vboost - vmax >= 15 && vboost - vmax <= 20, `${vmax.toFixed(0)} -> ${vboost.toFixed(0)} km/h`);
  }

  // ------------------------------------------------------------ AI field
  const line = buildRacingLine(world);
  const corners = [];
  for (let s = 0; s < track.length; s += 2) {
    const radius = 1 / Math.max(1e-6, Math.abs(track.at(s).curv));
    const last = corners[corners.length - 1];
    if (radius > 45) continue;
    if (last && s - last.end < 12) Object.assign(last, { end: s, radius: Math.min(last.radius, radius) });
    else corners.push({ start: s, end: s, radius });
  }
  suite.data.ai = {};
  // the two grids the game builds: the player's car decides which rival starts where
  for (const [difficulty, car] of ['easy', 'normal', 'hard'].flatMap((d) => Object.keys(CARS).map((c) => [d, c]))) {
    const label = `${difficulty}, ${car} player`;
    const race = new Race(world, line, { laps: 3, difficulty, entries: lineUp(car, 0), seed: 1 });
    race.useAutopilot = true;
    race.start();
    const trouble = race.entries.map(() => ({ now: 0, worst: 0 }));
    let time = 0;
    while (time < 600 && race.entries.some((e) => !e.finished)) {
      race.step(PHYSICS_DT);
      time += PHYSICS_DT;
      if (race.phase === 'countdown') continue;
      for (const e of race.entries) {
        const car = e.car, t = trouble[e.id];
        const lost = race.time > 6 && !e.finished && (car.speed < 2 || Math.abs(car.d) > car.halfW + 1.5);
        t.now = lost ? t.now + PHYSICS_DT : 0;
        t.worst = Math.max(t.worst, t.now);
      }
    }
    const ai = race.entries.filter((e) => !e.player);
    const resets = race.log.filter((l) => l.reason !== 'overtake');
    const overtakes = race.log.filter((l) => l.reason === 'overtake');
    const passes = overtakes.filter((l) => l.ai); // one AI car past another, the player not involved
    const laps = ai.flatMap((e) => e.lapTimes.slice(1));
    const stats = {
      laps: laps.length ? [Math.min(...laps), Math.max(...laps)].map((x) => +x.toFixed(2)) : [],
      overtakes: overtakes.length,
      aiOvertakes: passes.length,
      resets: resets.length,
      worstStuckOrOff: +Math.max(...ai.map((e) => trouble[e.id].worst)).toFixed(2)
    };
    (suite.data.ai[difficulty] ||= {})[car] = stats;
    for (const o of passes.slice(0, 3)) suite.log(`  ${label}: t=${o.t}s car ${o.by} passes car ${o.of} at s=${o.s} m`);
    suite.check(`${label}: every AI finishes 3 laps`, ai.every((e) => e.finished), `flying laps ${stats.laps.join('-')} s`);
    suite.check(`${label}: no AI stuck or off course for more than 5 s`, stats.worstStuckOrOff <= 5, `worst ${stats.worstStuckOrOff} s`);
    suite.check(`${label}: no safety resets`, stats.resets === 0, JSON.stringify(resets.slice(0, 4)));
    const { gap, sink } = race.contact;
    stats.worstTyreGap = +gap.toFixed(3);
    stats.minUnderside = +(UNDERSIDE - sink).toFixed(3);
    suite.check(`${label}: tyres on the ground and chassis clear of it at every step`, gap <= 1.5 && sink < UNDERSIDE,
      `worst tyre gap ${(gap * 100).toFixed(1)} cm, underside ${((UNDERSIDE - sink) * 100).toFixed(1)} cm clear at the least`);
    suite.check(`${label}: at least one AI-on-AI overtake`, passes.length >= 1, `${passes.length} AI-on-AI, ${overtakes.length} in all`);
  }

  // ------------------------------------------------------------ tight corners
  // what the car can do on a good line: one car, no traffic, driven close to its limit
  suite.data.corners = {};
  for (const id of Object.keys(CARS)) {
    const race = new Race(world, line, { laps: 2, difficulty: 'hard', entries: [{ car: id, livery: 0, name: 'solo', player: true }], seed: 1 });
    race.useAutopilot = true;
    const me = race.entries[0];
    // corners at 96 % of the tyres' grip, whatever the difficulty levels are tuned to
    me.autopilot = new Driver(me.car, world, line, 'hard', () => 0.5, 0.96 / DIFFICULTY.hard.grip);
    race.start();
    const apex = corners.map(() => Infinity);
    let beyond = 0;
    while (!me.finished && race.time < 400) {
      race.step(PHYSICS_DT);
      if (me.lap !== 2) continue;
      const car = me.car;
      beyond = Math.max(beyond, Math.abs(car.d) - car.halfW);
      corners.forEach((c, i) => { if (car.s >= c.start - 3 && car.s <= c.end + 3) apex[i] = Math.min(apex[i], car.speed * KMH); });
    }
    const tight = corners.map((c, i) => ({ s: c.start, radius: +c.radius.toFixed(0), kmh: +apex[i].toFixed(1) })).filter((c) => c.radius >= 30 && Number.isFinite(c.kmh));
    suite.data.corners[id] = { lap: +me.lapTimes[1].toFixed(2), beyond: +beyond.toFixed(2), tight };
    const slowest = Math.min(...tight.map((c) => c.kmh));
    suite.check(`${id}: 30-45 m corners are taken at 75 km/h or more, on the road`, slowest >= 75 && beyond <= 1.5,
      `slowest ${slowest.toFixed(1)} km/h over ${tight.length} corners, ${beyond.toFixed(2)} m past the edge at most, lap ${me.lapTimes[1].toFixed(2)} s`);
  }

  // ------------------------------------------------------------ anti-cut
  const race = new Race(world, line, { laps: 3, difficulty: 'normal', entries: [{ car: 'aurora', livery: 0, name: 'you', player: true }], seed: 1 });
  race.phase = 'racing';
  race.contact.failed = true; // this test drives through the cliffs on purpose: no contact warning
  const me = race.player;
  const hold = { throttle: 0, brake: 0, steer: 0 };
  /** Carry the car along points without engine power, one physics step per point. */
  const carry = (points) => {
    for (const p of points) {
      Object.assign(me.car, { x: p.x, y: p.y, z: p.z, heading: p.heading, vx: 0, vz: 0, vy: 0, trackIndex: -1 });
      race.step(PHYSICS_DT, hold);
    }
  };
  const along = (from, to, step = 4) => {
    const points = [];
    for (let k = 0, n = Math.ceil(track.deltaS(from, to) / step); k <= n; k++) points.push(track.at(track.wrapS(from + (k * track.deltaS(from, to)) / n)));
    return points;
  };
  const circuit = (from, to) => { // forwards all the way round, however far
    const span = ((to - from) % track.length + track.length) % track.length;
    const points = [];
    for (let k = 0, n = Math.ceil(span / 4); k <= n; k++) points.push(track.at(track.wrapS(from + (k * span) / n)));
    return points;
  };
  const chord = (a, b, step = 4) => {
    const p = track.at(a), q = track.at(b), n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / step);
    return Array.from({ length: n + 1 }, (_, k) => ({ x: p.x + ((q.x - p.x) * k) / n, z: p.z + ((q.z - p.z) * k) / n, y: p.y + ((q.y - p.y) * k) / n, heading: q.heading }));
  };
  const start = track.startS;
  carry(circuit(me.car.s, track.wrapS(start + 40)));
  const lap1 = me.lap;
  // cut: from a quarter of the way round straight across to the last tenth
  const from = track.wrapS(start + track.length * 0.25), to = track.wrapS(start + track.length * 0.9);
  carry(circuit(track.wrapS(start + 40), from));
  const gate = me.next;
  carry(chord(from, to));
  carry(circuit(to, track.wrapS(start + 40)));
  suite.check('a short cut does not complete a lap', me.lap === lap1, `lap ${lap1} before, ${me.lap} after; still waiting for checkpoint ${me.next} (was ${gate})`);
  carry(circuit(track.wrapS(start + 40), track.wrapS(start - 40)));
  carry(along(track.wrapS(start - 40), track.wrapS(start + 40)));
  suite.check('a full lap through every checkpoint does', me.lap === lap1 + 1, `lap ${me.lap}`);
}
