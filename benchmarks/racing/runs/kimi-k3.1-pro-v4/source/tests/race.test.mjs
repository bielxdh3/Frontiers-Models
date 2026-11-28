import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { RaceSession } from '../src/game/RaceSession.js';
import { Track } from '../src/world/Track.js';
import { VehiclePhysics } from '../src/vehicle/VehiclePhysics.js';
import * as THREE from 'three';

class FakeCar {
  constructor(id) {
    this.id = id; this.ai = id !== 'player'; this.autopilot = this.ai;
    this.controls = { throttle: 0, brake: 0, steer: 0, nitro: false };
    this.fullReset(0, 0);
  }
  fullReset(s, lane) {
    this.totalProgress = s; this.lane = lane; this.raceTime = 0; this.completedLaps = 0;
    this.currentLapTime = 0; this.bestLap = Infinity; this.lapTimes = [];
    this.finished = false; this.finishTime = null; this.vLong = 20; this.resetCount = 0;
  }
  update(dt) {
    if (this.finished) return;
    this.raceTime += dt; this.currentLapTime += dt; this.totalProgress += dt * 20;
  }
}

function makeSession(options = {}) {
  const cars = Array.from({ length: 6 }, (_, i) => new FakeCar(i === 0 ? 'player' : `ai-${i}`));
  const events = [];
  const session = new RaceSession({ cars, controllers: [], onEvent: event => events.push(event), ...options });
  return { session, cars, events };
}

function advance(session, seconds) {
  const steps = Math.ceil(seconds * 120);
  for (let i = 0; i < steps; i++) session.step(1 / 120);
}

test('countdown and grid intro lock every car, and pause freezes simulation', () => {
  const { session, cars } = makeSession();
  session.start({ laps: 3 });
  advance(session, 1);
  assert.equal(session.state, 'grid');
  assert.ok(cars.every(car => car.raceTime === 0));
  advance(session, 4.1);
  assert.equal(session.state, 'countdown');
  advance(session, 2.9);
  assert.ok(cars.every(car => car.raceTime === 0));
  advance(session, 0.2);
  assert.equal(session.state, 'racing');
  advance(session, 0.5);
  assert.ok(cars.every(car => car.raceTime > 0));
  session.pause(); const times = cars.map(car => car.raceTime);
  session.step(10);
  assert.deepEqual(cars.map(car => car.raceTime), times);
  session.resume(); advance(session, 0.5);
  assert.ok(cars.every((car, i) => car.raceTime > times[i]));
});

test('restart clears stale race state and starts from the same grid', () => {
  const { session, cars } = makeSession();
  session.start({ laps: 3, skipIntro: true });
  advance(session, 3.1); advance(session, 2);
  const progress = cars.map(car => car.totalProgress);
  assert.ok(progress.some(value => value > 0));
  session.restart();
  assert.equal(session.state, 'countdown');
  assert.ok(cars.every(car => car.raceTime === 0 && car.completedLaps === 0 && !car.finished));
  assert.equal(session.results, null);
  session.pause(); session.menu();
  assert.equal(session.state, 'menu');
  assert.ok(cars.every(car => car.controls.throttle === 0 && car.controls.nitro === false));
});

test('positions use total spline progress and player finish projects unfinished AI times', () => {
  const { session, cars } = makeSession();
  session.start({ laps: 3, skipIntro: true }); advance(session, 3.1);
  cars.forEach((car, i) => { car.totalProgress = 1000 - i * 50; });
  session.step(0);
  assert.deepEqual(session.standings.map(entry => entry.id), cars.map(car => car.id));
  cars[1].totalProgress = 10000;
  cars[0].completedLaps = 3;
  session.step(1 / 120);
  assert.equal(session.state, 'results');
  assert.equal(session.results[0].id, 'player');
  assert.equal(session.results[0].projected, false);
  assert.ok(session.results.slice(1).every(entry => entry.projected && entry.displayTime.startsWith('≈')));
  assert.ok(session.results.slice(1).every(entry => entry.time > session.results[0].time), 'an unfinished projection must be later than the finish that ended the race');
});

test('car contact separates both bodies symmetrically and records collision impulse', () => {
  const { session, cars } = makeSession();
  session.start({ laps: 3, skipIntro: true }); advance(session, 3.1);
  cars.forEach((car, i) => { car.position = new THREE.Vector3(100 + i * 10, 0, 100); car.velocity = new THREE.Vector3(); car.collisionImpulse = 0; });
  cars[0].position.set(0, 0, 0); cars[1].position.set(1.2, 0, 0);
  cars[0].velocity.set(4, 0, 0); cars[1].velocity.set(0, 0, 0);
  session.resolveVehicleCollisions();
  assert.ok(cars[0].position.distanceTo(cars[1].position) >= 1.79);
  assert.ok(Math.abs(cars[0].position.x + cars[1].position.x - 1.2) < 1e-8, 'contact correction must not move the pair center');
  assert.ok(cars[0].collisionImpulse > 0 && cars[1].collisionImpulse > 0);
});

test('full race resets measure distance driven rather than absolute grid spline position', async () => {
  const data = JSON.parse(await readFile(new URL('../track.json', import.meta.url), 'utf8'));
  const track = new Track(data);
  const world = { events: [], spawnOnRoad: (s, lane) => track.pointAt(s, lane), terrain: { sampleHeight: () => 0 } };
  const car = new VehiclePhysics(track, world, { id: 'last-grid' });
  car.fullReset(track.length - 6, 0);
  assert.equal(car.totalProgress, 0);
  car.position.copy(track.pointAt(1).position); car.nearest = track.nearest(car.position.x, car.position.z);
  car.updateProgress();
  assert.ok(car.totalProgress > 0 && car.totalProgress < 15, 'crossing the start line from the last grid slot must add only metres driven');
  assert.equal(car.completedLaps, 0);
});

test('safety reset preserves accumulated race distance', async () => {
  const data = JSON.parse(await readFile(new URL('../track.json', import.meta.url), 'utf8'));
  const track = new Track(data);
  const world = { events: [], spawnOnRoad: (s, lane) => track.pointAt(s, lane), terrain: { sampleHeight: () => 0 } };
  const car = new VehiclePhysics(track, world, { id: 'reset-distance' });
  car.fullReset(80, 0); car.totalProgress = track.length * 2 + 80;
  car.safetyReset('test-reset');
  assert.equal(car.totalProgress, track.length * 2 + 80);
});

test('sequential checkpoints reject a start-line cut and award a complete lap', async () => {
  const data = JSON.parse(await readFile(new URL('../track.json', import.meta.url), 'utf8'));
  const track = new Track(data);
  const world = {
    events: [],
    spawnOnRoad: (s, lane) => track.pointAt(s, lane),
    terrain: { sampleHeight: () => 0 },
  };
  const car = new VehiclePhysics(track, world, { id: 'anti-cut' });
  car.totalProgress = track.length; car.nextCheckpoint = 1;
  car.position.copy(track.pointAt(0).position); car.nearest = track.nearest(car.position.x, car.position.z);
  car.updateProgress();
  assert.equal(car.completedLaps, 0, 'crossing only the start line must not award a lap');
  for (let checkpoint = 1; checkpoint < 12; checkpoint++) {
    car.nextCheckpoint = checkpoint;
    car.position.copy(track.pointAt(checkpoint * track.length / 12).position);
    car.nearest = track.nearest(car.position.x, car.position.z);
    car.updateProgress();
  }
  assert.equal(car.nextCheckpoint, 0);
  car.totalProgress = track.length; car.raceTime = 90;
  car.position.copy(track.pointAt(0).position); car.nearest = track.nearest(car.position.x, car.position.z);
  car.updateProgress();
  assert.equal(car.completedLaps, 1);
  assert.equal(car.lapTimes.length, 1);
  car.resetCount = 3; car.fullReset(25, 0);
  assert.equal(car.resetCount, 0, 'a new race must not inherit stale safety-reset counters');
});
