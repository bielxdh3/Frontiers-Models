import { clamp, formatTime } from '../core/math.js';

const DEFAULT_GRID = [24, 18, 12, 6, 0, -6];

export class RaceSession {
  constructor({ cars, controllers = [], track = null, onEvent = () => {}, gridSlots = null }) {
    if (!Array.isArray(cars) || cars.length !== 6) throw new Error('RaceSession requires exactly six cars');
    this.cars = cars; this.controllers = controllers; this.track = track; this.onEvent = onEvent;
    this.player = cars[0]; this.gridSlots = gridSlots || DEFAULT_GRID;
    this.state = 'menu'; this.previousState = null; this.config = null;
    this.countdownRemaining = 0; this.gridRemaining = 0; this.results = null;
    this.previousOrder = []; this.elapsed = 0;
  }

  emit(type, detail = {}) {
    this.onEvent({ type, time: this.elapsed, ...detail });
  }

  start(config = {}) {
    this.config = {
      laps: config.laps === 6 ? 6 : 3,
      difficulty: config.difficulty || 'Normal',
      lighting: config.lighting || 'Golden Hour',
      quality: config.quality || 'High',
      skipIntro: !!config.skipIntro,
    };
    this.elapsed = 0; this.results = null; this.previousOrder = [];
    this.cars.forEach((car, index) => {
      let s = this.gridSlots[index] ?? DEFAULT_GRID[index];
      if (this.track) s = ((s % this.track.length) + this.track.length) % this.track.length;
      car.fullReset(s, index % 2 === 0 ? -1.65 : 1.65);
      car.difficulty = this.config.difficulty;
      car.autopilot = index > 0 || !!config.autopilot;
      car.finished = false; car.finishTime = null;
      this.clearControls(car);
    });
    this.gridRemaining = this.config.skipIntro ? 0 : 5;
    this.countdownRemaining = 3;
    this.state = this.config.skipIntro ? 'countdown' : 'grid';
    this.emit('session-start', { config: { ...this.config } });
    if (this.state === 'countdown') this.emit('countdown', { value: 3 });
  }

  clearControls(car) {
    if (!car.controls) car.controls = {};
    car.controls.throttle = 0; car.controls.brake = 0; car.controls.steer = 0; car.controls.nitro = false;
  }

  step(dt) {
    dt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.1);
    if (this.state === 'menu' || this.state === 'results' || this.state === 'paused') return;
    if (this.state === 'grid') {
      this.cars.forEach(car => this.clearControls(car));
      this.gridRemaining -= dt;
      if (this.gridRemaining <= 0) {
        this.state = 'countdown'; this.emit('countdown', { value: 3 });
      }
      return;
    }
    if (this.state === 'countdown') {
      const before = Math.ceil(this.countdownRemaining);
      this.cars.forEach(car => this.clearControls(car));
      this.countdownRemaining -= dt;
      const after = Math.ceil(Math.max(0, this.countdownRemaining));
      if (after !== before && after > 0) this.emit('countdown', { value: after });
      if (this.countdownRemaining <= 0) {
        this.state = 'racing'; this.emit('race-start');
      } else return;
    }
    if (this.state !== 'racing') return;
    if (dt > 0) {
      this.elapsed += dt;
      for (const car of this.cars) {
        if (car.finished) continue;
        const controller = this.controllers.find(item => item.car === car);
        if (controller) controller.update(dt, this.cars);
        car.update(dt);
        if (car.completedLaps >= this.config.laps && !car.finished) {
          car.finished = true; car.finishTime = car.raceTime;
          this.clearControls(car); this.emit('finish', { car: car.id, finishTime: car.finishTime });
        }
      }
    }
    this.resolveVehicleCollisions();
    this.updateOvertakes();
    if (this.player.finished) this.finishRace();
  }

  resolveVehicleCollisions() {
    const minimum = 1.85;
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) {
      const a = this.cars[i], b = this.cars[j];
      if (!a.position || !b.position || !a.velocity || !b.velocity || Math.abs(a.position.y - b.position.y) > 1.5) continue;
      let dx = b.position.x - a.position.x, dz = b.position.z - a.position.z;
      let distance = Math.hypot(dx, dz);
      if (distance >= minimum) continue;
      if (distance < 0.0001) { dx = 1; dz = 0; distance = 1; }
      const nx = dx / distance, nz = dz / distance, correction = (minimum - distance) * 0.5;
      a.position.x -= nx * correction; a.position.z -= nz * correction;
      b.position.x += nx * correction; b.position.z += nz * correction;
      const relative = (a.velocity.x - b.velocity.x) * nx + (a.velocity.z - b.velocity.z) * nz;
      if (relative > 0) {
        const impulse = relative * 0.32;
        a.velocity.x -= nx * impulse; a.velocity.z -= nz * impulse;
        b.velocity.x += nx * impulse; b.velocity.z += nz * impulse;
        a.collisionImpulse = Math.max(a.collisionImpulse || 0, relative);
        b.collisionImpulse = Math.max(b.collisionImpulse || 0, relative);
      }
    }
  }

  get standings() {
    return this.cars.map((car, index) => ({ car, index }))
      .sort((a, b) => {
        if (a.car.finished && b.car.finished) return a.car.finishTime - b.car.finishTime;
        if (a.car.finished) return -1;
        if (b.car.finished) return 1;
        return b.car.totalProgress - a.car.totalProgress || a.index - b.index;
      })
      .map(({ car }, index) => ({ id: car.id, car, position: index + 1, progress: car.totalProgress, laps: car.completedLaps }));
  }

  updateOvertakes() {
    const order = this.standings.map(entry => entry.id);
    if (this.previousOrder.length && this.elapsed > 0) {
      for (let i = 0; i < order.length; i++) {
        const oldPosition = this.previousOrder.indexOf(order[i]);
        if (oldPosition > i) this.emit('overtake', { car: order[i], other: this.previousOrder[i], position: i + 1 });
      }
    }
    this.previousOrder = order;
  }

  finishRace() {
    const length = this.track?.length || 3000;
    const standings = this.standings;
    this.results = standings.map((entry, index) => {
      const car = entry.car;
      const projected = !car.finished;
      const averageSpeed = Math.max(5, car.totalProgress / Math.max(0.001, car.raceTime));
      const remaining = Math.max(projected ? 1 : 0, this.config.laps * length - car.totalProgress);
      const time = projected ? car.raceTime + remaining / averageSpeed : car.finishTime;
      return {
        id: car.id, position: index + 1, projected, time,
        displayTime: projected ? `≈${formatTime(time)}` : formatTime(time),
        bestLap: car.bestLap,
      };
    });
    this.state = 'results'; this.cars.forEach(car => this.clearControls(car));
    this.emit('results', { results: this.results });
  }

  pause() {
    if (!['grid', 'countdown', 'racing'].includes(this.state)) return;
    this.previousState = this.state; this.state = 'paused';
    this.cars.forEach(car => this.clearControls(car)); this.emit('pause');
  }
  resume() {
    if (this.state !== 'paused') return;
    this.state = this.previousState || 'racing'; this.previousState = null; this.emit('resume');
  }
  restart() {
    if (!this.config) return;
    this.start({ ...this.config, autopilot: this.player.autopilot });
  }
  menu() {
    this.state = 'menu'; this.previousState = null; this.results = null;
    this.cars.forEach(car => this.clearControls(car)); this.emit('menu');
  }

  snapshot() {
    return {
      state: this.state, config: this.config ? { ...this.config } : null,
      countdown: Math.max(0, Math.ceil(this.countdownRemaining)), gridRemaining: Math.max(0, this.gridRemaining),
      elapsed: this.elapsed, standings: this.standings.map(({ car, ...entry }) => entry), results: this.results,
    };
  }
}
