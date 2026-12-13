// Race rules: grid, countdown, sequential checkpoints, laps, live positions, finish + projected results. Pure module.
import { wrap, clamp } from './util.js';
import { Vehicle, CAR_SPECS, collideCars, DT } from './vehicle.js';
import { AIDriver, buildRacingLine } from './ai.js';

export const LIVERIES = [
  { name: 'Rosso Corsa', color: 0xb5121b, accent: 0xf2f2f2, num: 7 }, { name: 'Azzurro', color: 0x1463c9, accent: 0xffd23c, num: 22 }, { name: 'Bianco Perla', color: 0xe9e7e0, accent: 0x1a1a1a, num: 4 },
  { name: 'Giallo Sole', color: 0xe8b40a, accent: 0x141414, num: 16 }, { name: 'Verde Pino', color: 0x0f5a3c, accent: 0xe8e0c8, num: 31 }, { name: 'Nero Notte', color: 0x1b1c20, accent: 0xff5a1f, num: 9 },
];
export const AI_NAMES = ['M. Ferrante', 'L. Okafor', 'S. Varga', 'J. Castell', 'R. Nakama'];

export class Race {
  constructor(world, opts = {}) {
    this.world = world; this.T = world.T; this.opts = Object.assign({ laps: 3, difficulty: 'normal', playerCar: 'gt', playerLivery: 0, autopilot: false }, opts);
    this.line = world.line || (world.line = buildRacingLine(this.T)); this.cars = []; this.drivers = []; this.entries = [];
    this.state = 'grid'; this.time = 0; this.countdown = 3.999; this.raceTime = 0; this.log = []; this.overtakes = []; this.finishOrder = [];
    const T = this.T, N = T.N; const others = LIVERIES.map((_, i) => i).filter(i => i !== this.opts.playerLivery);
    for (let k = 0; k < 6; k++) {
      const isPlayer = k === 5; // player starts from the back of the grid
      const model = isPlayer ? this.opts.playerCar : (k % 2 === 0 ? 'hatch' : 'gt'); const car = new Vehicle(CAR_SPECS[model], world, k);
      const fi = wrap(T.startIndex - (8.9 + 8 * k) / T.ds, N); const lat = (k % 2 === 0 ? -2.6 : 2.6);
      car.place(fi, lat, 0); car.frozen = false; car.raceActive = false;
      const livery = isPlayer ? this.opts.playerLivery : others[k];
      const e = { car, isPlayer, model, livery, name: isPlayer ? 'YOU' : AI_NAMES[k], lap: 0, nextCp: 0, cpPassed: 0, lapStart: 0, lapTimes: [], best: null, finished: false, finishTime: null, approx: false, total: -1e9, position: k + 1, missed: false, slot: k, prevFi: car.fi, offTrackT: 0, stuckLog: 0, startedLap: false };
      this.entries.push(e); this.cars.push(car);
      const drv = new AIDriver(car, T, this.line, isPlayer ? 'hard' : this.opts.difficulty, k * 13 + 5); this.drivers.push(drv); e.driver = drv;
    }
    this.player = this.entries[5];
  }
  get raceOn() { return this.state === 'race' || this.state === 'finished'; }
  start() { this.state = 'countdown'; this.countdown = 3.999; }
  // one fixed physics step for everyone
  step(dt, playerInput) {
    const T = this.T, N = T.N; this.time += dt;
    if (this.state === 'countdown') { this.countdown -= dt; if (this.countdown <= 0) { this.state = 'race'; this.raceTime = 0; for (const e of this.entries) { e.lapStart = 0; e.car.raceActive = true; e.car.time = 0; } this.log.push({ t: this.time, type: 'go' }); } }
    if (this.state === 'race' || this.state === 'finished') this.raceTime += dt;
    const on = this.raceOn;
    for (const e of this.entries) {
      const car = e.car; car.hold = !on;
      if (e.isPlayer && !this.opts.autopilot && !e.finished) { const inp = car.input; if (on) { inp.throttle = playerInput.throttle; inp.brake = playerInput.brake; inp.steer = playerInput.steer; inp.nitro = playerInput.nitro; } else { inp.throttle = 0; inp.brake = 1; inp.steer = playerInput.steer; inp.nitro = false; } }
      else { e.driver.update(dt, this.cars, on); if (e.isPlayer) car.input.nitro = !!(on && playerInput && playerInput.nitro && !e.finished); /* the player's nitro is always the player's key, even under the test autopilot */ if (e.finished) { car.input.throttle = Math.min(car.input.throttle, 0.35); car.input.nitro = false; } }
      car.step(dt);
    }
    collideCars(this.cars);
    if (!on) return;
    // checkpoints / laps
    for (const e of this.entries) {
      const car = e.car; const fi = car.fi; const d = wrap(fi - e.prevFi + N / 2, N) - N / 2;
      const onTrack = Math.abs(car.lat) <= T.hw[car.hint < 0 ? 0 : car.hint] + T.shoulder[car.lat < 0 ? 0 : 1][car.hint < 0 ? 0 : car.hint] + 1.0;
      if (Math.abs(d) < 30) {
        { const c0 = T.checkpoints[0]; const a0 = wrap(e.prevFi - c0 + N / 2, N) - N / 2, b0 = wrap(fi - c0 + N / 2, N) - N / 2; if (a0 < 0 && b0 >= 0 && d > 0 && e.nextCp !== 0 && e.startedLap) { e.cutUntil = this.raceTime + 6; this.log.push({ t: this.raceTime, type: 'lap-not-counted', who: e.name, expectedCheckpoint: e.nextCp }); } }
        const cp = T.checkpoints[e.nextCp]; const a = wrap(e.prevFi - cp + N / 2, N) - N / 2, b = wrap(fi - cp + N / 2, N) - N / 2;
        if (a < 0 && b >= 0 && d > 0 && onTrack) {
          if (e.nextCp === 0) { // start/finish line
            if (e.startedLap) { const lt = this.raceTime - e.lapStart; e.lapTimes.push(lt); if (e.best === null || lt < e.best) e.best = lt; e.lap++; this.log.push({ t: this.raceTime, type: 'lap', who: e.name, lap: e.lap, time: lt });
              if (e.lap >= this.opts.laps && !e.finished) { e.finished = true; e.finishTime = this.raceTime; this.finishOrder.push(e); if (e.isPlayer) { this.state = 'finished'; this.finishRace(); } } }
            e.startedLap = true; e.lapStart = this.raceTime;
          }
          e.nextCp = (e.nextCp + 1) % T.checkpoints.length; e.cpPassed++;
        }
        // crossing the line without the checkpoints = not counted; flag when far beyond the expected checkpoint
        const beyond = wrap(fi - T.checkpoints[e.nextCp] + N / 2, N) - N / 2; e.missed = (e.startedLap && beyond > 160 / T.ds && beyond < N / 2 - 10) || this.raceTime < (e.cutUntil || 0);
      }
      e.prevFi = fi;
      e.total = e.startedLap ? (e.lap * T.length + T.progress(fi) + (T.progress(fi) > T.length - 5 && this.raceTime - e.lapStart < 2 ? -T.length : 0)) : (T.progress(fi) - T.length);
      if (e.finished) e.total = 1e7 - e.finishTime;
      // AI competence log
      if (!e.isPlayer && !e.finished) { if (!car.onRoad || car.speed < 1) { e.offTrackT += dt; e.maxOff = Math.max(e.maxOff || 0, e.offTrackT); if (e.offTrackT > 5 && !e.stuckLog) { e.stuckLog = 1; this.log.push({ t: this.raceTime, type: 'ai-stuck', who: e.name, fi: car.fi }); } } else { e.offTrackT = 0; e.stuckLog = 0; } }
    }
    // positions + overtakes
    const order = this.entries.slice().sort((a, b) => b.total - a.total);
    order.forEach((e, i) => { const np = i + 1; if (np < e.position && this.raceTime > 4) { const passed = order[i + 1]; if (passed && !e.isPlayer && e.car.onRoad && passed.car.speed > 8 && !passed.finished) this.overtakes.push({ t: this.raceTime, by: e.name, passed: passed.name, fi: e.car.fi }); } e.position = np; });
  }
  finishRace() {
    const T = this.T; for (const e of this.entries) if (!e.finished) { const done = Math.max(1, e.total + T.length * 0); const run = Math.max(1, (e.startedLap ? e.lap * T.length + T.progress(e.car.fi) : 0)); const remain = this.opts.laps * T.length - run; const avg = Math.max(15, run / Math.max(1, this.raceTime)); e.finishTime = this.raceTime + remain / avg; e.approx = true; }
    this.results = this.entries.slice().sort((a, b) => a.finishTime - b.finishTime).map((e, i) => ({ pos: i + 1, name: e.name, isPlayer: e.isPlayer, time: e.finishTime, approx: e.approx, best: e.best, livery: e.livery, model: e.model }));
  }
}
export function fmtTime(t, approx = false) { if (t === null || t === undefined || !isFinite(t)) return '--:--.---'; const m = Math.floor(t / 60), s = t - m * 60; return (approx ? '≈' : '') + m + ':' + (s < 10 ? '0' : '') + s.toFixed(3); }
