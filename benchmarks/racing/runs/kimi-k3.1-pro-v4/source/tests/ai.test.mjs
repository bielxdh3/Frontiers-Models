import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { AIController } from '../src/vehicle/AIController.js';

function fixture() {
  const car = {
    id: 'player', autopilot: true, finished: false, difficulty: 'Normal', nitro: 1,
    vLong: 28, vLat: 0, yaw: 0, totalProgress: 100, position: new THREE.Vector3(),
    nearest: { s: 100, lateral: -2, width: 11 }, controls: {},
  };
  const other = {
    id: 'ai-1', finished: false, totalProgress: 106,
    nearest: { lateral: -1.8 }, position: new THREE.Vector3(0, 0, 5),
  };
  const track = {
    curvatureAhead: () => 0.001,
    pointAt: s => ({ position: new THREE.Vector3(0, 0, s) }),
  };
  return { car, other, controller: new AIController(car, track, { pace: 0.92 }) };
}

test('an active overtake keeps one target instead of chasing changing lateral offset', () => {
  const { car, other, controller } = fixture();
  controller.update(1 / 120, [car, other]);
  const selectedTarget = controller.targetLane;
  assert.ok(controller.overtakeTimer > 0);
  car.nearest.lateral = -1.8;
  controller.update(1 / 120, [car, other]);
  assert.equal(controller.targetLane, selectedTarget, 'the passing side must not be recomputed from the car’s own steering response');
});

test('a single overtake target stays inside the usable road and returns to center', () => {
  const { car, other, controller } = fixture();
  controller.update(1 / 120, [car, other]);
  assert.ok(Math.abs(controller.targetLane) <= car.nearest.width * 0.32);
  other.totalProgress = 80;
  for (let i = 0; i < 120 * 4; i++) controller.update(1 / 120, [car, other]);
  assert.equal(controller.lane, 0);
});
