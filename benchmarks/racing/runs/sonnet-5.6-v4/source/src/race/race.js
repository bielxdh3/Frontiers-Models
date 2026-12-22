// Race rules: grid, countdown, sequential checkpoints, laps, positions, results.
// Owns the simulation step so the game and the headless tests share one code path.
import { Driver } from '../ai/driver.js';
import { CARS } from '../cars/specs.js';
import { createRng } from '../core/rng.js';
import { collideBarriers, collideCars } from '../physics/collisions.js';
import { Vehicle } from '../physics/vehicle.js';

export const CHECKPOINTS = 14;
export const PHYSICS_DT = 1 / 120;
const COUNTDOWN = 3.0;
/** Lowest body panel above the plane of the tyre contact points, metres. */
export const UNDERSIDE = 0.125;

export class Race {
  /**
   * entries: [{ car: 'aurora'|'falco', livery: 0..5, name, player?: boolean }] in grid order.
   */
  constructor(world, line, { laps = 3, difficulty = 'normal', entries, seed = 1 }) {
    this.world = world;
    this.line = line;
    this.laps = laps;
    this.difficulty = difficulty;
    this.seed = seed;
    const track = world.track;
    this.checkpoints = [];
    for (let i = 0; i < CHECKPOINTS; i++) this.checkpoints.push(track.wrapS(track.startS + (i * track.length) / CHECKPOINTS));
    const rng = createRng(`race/${seed}`);
    let aiRank = 0;
    this.entries = entries.map((e, k) => {
      const car = new Vehicle(CARS[e.car], world, k);
      const slot = world.gridSlot(k);
      car.place(slot.s, slot.d);
      // slowest on pole: the quicker ones behind have someone to pass
      const pace = e.player ? 1 : 0.95 + 0.02 * aiRank++;
      return {
        ...e, id: k, car,
        driver: e.player ? null : new Driver(car, world, line, difficulty, rng, pace),
        autopilot: e.player ? new Driver(car, world, line, 'hard', rng, 1) : null,
        lap: 0, next: 0, prevS: car.s, dist: track.deltaS(track.startS, car.s),
        lapStart: 0, lapTimes: [], best: null, finished: false, finishTime: null, projected: false,
        position: k + 1, stuck: 0
      };
    });
    this.phase = 'grid';
    this.countdown = COUNTDOWN;
    this.time = 0;
    this.accumulator = 0;
    this.events = [];
    this.log = [];
    this.contact = { gap: 0, sink: 0, failed: false }; // worst values of the whole race
    this.overtakeTimer = 0;
    this.useAutopilot = false;
    this.#updatePositions();
  }

  get player() { return this.entries.find((e) => e.player); }
  get cars() { return this.entries.map((e) => e.car); }

  start() {
    if (this.phase === 'grid') {
      this.phase = 'countdown';
      this.countdown = COUNTDOWN;
      this.events.push({ type: 'countdown', n: 3 });
    }
  }

  /** Advance by frame time using fixed physics substeps. */
  update(frameDt, playerInput) {
    this.accumulator = Math.min(this.accumulator + frameDt, 0.25);
    let steps = 0;
    while (this.accumulator >= PHYSICS_DT) {
      this.accumulator -= PHYSICS_DT;
      this.step(PHYSICS_DT, playerInput);
      steps++;
    }
    return steps;
  }

  step(dt, playerInput) {
    if (this.phase === 'countdown' || this.phase === 'grid') {
      for (const e of this.entries) {
        const throttle = e.player ? playerInput?.throttle || 0 : this.countdown < 1.2 ? 0.55 : 0.15;
        // held on the grid: the engine revs but the car cannot move
        const car = e.car;
        car.throttle = throttle;
        car.rpm += (car.spec.idle + throttle * (car.spec.redline - car.spec.idle) - car.rpm) * Math.min(1, dt * 6);
      }
      if (this.phase === 'countdown') {
        const before = Math.ceil(this.countdown);
        this.countdown -= dt;
        const after = Math.ceil(this.countdown);
        if (after < before && after > 0) this.events.push({ type: 'countdown', n: after });
        if (this.countdown <= 0) {
          this.phase = 'racing';
          this.events.push({ type: 'go' });
          for (const e of this.entries) { e.lapStart = 0; e.driver?.restart(); e.autopilot?.restart(); }
        }
      }
      return;
    }

    this.time += dt;
    const cars = this.cars;
    for (const e of this.entries) {
      const car = e.car;
      let input;
      if (e.driver) input = e.driver.control(dt, cars);
      else if (this.useAutopilot || e.finished) input = e.autopilot.control(dt, cars);
      else input = playerInput;
      car.step(dt, input);
      collideBarriers(car, this.world);
    }
    collideCars(cars); // contacts reach this.events through each car's own list
    this.#checkContact(cars);
    for (const e of this.entries) this.#progress(e, dt);
    this.#updatePositions();
    this.#watchOvertakes(dt);
  }

  // Spec 3.3, every step and every car: tyres within 1.5 m of the ground unless
  // airborne, and the ground never reaching the chassis.
  #checkContact(cars) {
    const c = this.contact;
    for (const car of cars) {
      if (car.tyreGap > c.gap) c.gap = car.tyreGap;
      if (car.sink > c.sink) c.sink = car.sink;
    }
    if (!c.failed && (c.gap > 1.5 || c.sink > UNDERSIDE)) {
      c.failed = true;
      console.warn(`ground contact: a tyre ${c.gap.toFixed(2)} m from the ground, the ground ${(c.sink - UNDERSIDE).toFixed(2)} m into a chassis`);
    }
  }

  #progress(e, dt) {
    const track = this.world.track;
    const car = e.car;
    // Contacts are applied after the step, so re-project before reading progress.
    const proj = track.project(car.x, car.z, car.trackIndex, this._p || (this._p = {}));
    const ds = track.deltaS(e.prevS, proj.s);
    e.prevS = proj.s;
    if (Math.abs(ds) > 40) return; // safety resets or teleports never add progress
    e.dist += ds;

    const onCourse = Math.abs(proj.d) <= proj.halfW + 4;
    const gate = this.checkpoints[e.next];
    const behind = track.deltaS(gate, proj.s);
    if (ds > 0 && behind >= 0 && behind < ds + 0.5 && onCourse) this.#passGate(e);

    for (const ev of car.events) {
      if (ev.type === 'reset') this.log.push({ t: +this.time.toFixed(2), car: e.id, ai: !e.player, reason: ev.reason, s: +ev.s.toFixed(0) });
      ev.car = e.id;
      this.events.push(ev);
    }
    car.events.length = 0;

    if (!e.player && !e.finished) {
      const bad = car.speed < 2 || Math.abs(car.d) > car.halfW + 1.5;
      e.stuck = bad ? e.stuck + dt : 0;
      if (e.stuck > 4.5) {
        this.log.push({ t: +this.time.toFixed(2), car: e.id, ai: true, reason: 'ai-stall', s: +car.s.toFixed(0) });
        car.safetyReset('ai-stall');
        e.stuck = 0;
      }
    }
  }

  #passGate(e) {
    const n = this.checkpoints.length;
    if (e.next === 0) {
      e.lap++;
      if (e.lap > 1 && !e.finished) {
        const lapTime = this.time - e.lapStart;
        e.lapTimes.push(lapTime);
        if (e.best === null || lapTime < e.best) e.best = lapTime;
        this.events.push({ type: 'lap', car: e.id, lap: e.lap - 1, time: lapTime });
      }
      e.lapStart = this.time;
      if (e.lap > this.laps && !e.finished) {
        e.finished = true;
        e.finishTime = this.time;
        this.events.push({ type: 'finish', car: e.id, time: this.time });
        if (e.player && this.phase === 'racing') {
          this.phase = 'finished';
          this.results = this.#results();
        }
      }
    }
    e.next = (e.next + 1) % n;
  }

  #updatePositions() {
    const order = [...this.entries].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.dist - a.dist;
    });
    order.forEach((e, i) => (e.position = i + 1));
    this.order = order;
  }

  #watchOvertakes(dt) {
    this.overtakeTimer -= dt;
    if (this.overtakeTimer > 0 || this.time < 4) return;
    this.overtakeTimer = 0.4;
    const prev = this.prevOrder;
    const now = this.order.map((e) => e.id);
    if (prev) {
      for (let i = 0; i < now.length; i++) {
        const a = this.entries[now[i]];
        const was = prev.indexOf(a.id);
        if (was <= i) continue;
        const passed = this.entries[prev[i]];
        if (passed && passed !== a && Math.abs(a.dist - passed.dist) < 12) {
          this.events.push({ type: 'overtake', by: a.id, of: passed.id });
          this.log.push({ t: +this.time.toFixed(2), reason: 'overtake', by: a.id, of: passed.id, ai: !a.player && !passed.player, s: +a.car.s.toFixed(0) });
        }
      }
    }
    this.prevOrder = now;
  }

  #results() {
    const total = this.laps * this.world.track.length;
    const rows = this.entries.map((e) => {
      if (e.finished) return { id: e.id, name: e.name, player: !!e.player, time: e.finishTime, best: e.best, projected: false };
      // unfinished: extrapolate from this car's average pace, flagged as an estimate
      const done = Math.max(1, e.dist);
      const pace = done / Math.max(1, this.time);
      return { id: e.id, name: e.name, player: !!e.player, time: this.time + Math.max(0, total - e.dist) / Math.max(10, pace), best: e.best, projected: true };
    });
    rows.sort((a, b) => a.time - b.time);
    rows.forEach((r, i) => (r.position = i + 1));
    return rows;
  }

  drain() {
    const out = this.events;
    this.events = [];
    return out;
  }
}
