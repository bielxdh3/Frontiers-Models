import * as THREE from 'three';
import { clamp } from '../core/math.js';

export class AIController {
  constructor(car, track, { lane = 0, pace = 0.92 } = {}) {
    this.car = car; this.track = track; this.lane = lane; this.targetLane = lane; this.pace = pace;
    this.overtakeTimer = 0;
  }
  update(dt, cars = []) {
    const car = this.car;
    if (!car.autopilot || car.finished) return;
    const near = car.nearest || this.track.nearest(car.position.x, car.position.z);
    const speed = Math.max(0, car.vLong);
    const lookAhead = clamp(8 + speed * 0.48, 11, 34);
    const curvature = this.track.curvatureAhead(near.s, 45 + speed * 1.25);
    const difficultyPace = car.difficulty === 'Easy' ? 0.82 : car.difficulty === 'Hard' ? 1.02 : 0.92;
    const pace = this.pace * difficultyPace;
    let targetSpeed = curvature > 0.0001 ? Math.sqrt((7.0 * pace * pace) / curvature) : 35.5;
    targetSpeed = clamp(targetSpeed * pace, 10, 35.5 * pace);
    this.overtakeTimer -= dt;
    this.targetLane += (this.lane - this.targetLane) * Math.min(1, dt * 0.7);
    for (const other of cars) {
      if (other === car || other.finished) continue;
      const gap = other.totalProgress - car.totalProgress;
      if (this.overtakeTimer <= 0 && gap > 0 && gap < 15 && Math.abs((other.nearest?.lateral ?? 99) - near.lateral) < 2.4) {
        this.targetLane = clamp(near.lateral + (near.lateral > 0 ? -3.2 : 3.2), -near.width * 0.32, near.width * 0.32);
        this.overtakeTimer = 2.5;
      }
    }
    if (this.overtakeTimer <= 0) this.lane = 0;
    else this.lane = this.targetLane;
    const target = this.track.pointAt(near.s + lookAhead, clamp(this.lane, -near.width * 0.32, near.width * 0.32)).position;
    const delta = target.sub(car.position);
    const forward = new THREE.Vector3(Math.sin(car.yaw), 0, Math.cos(car.yaw));
    const right = new THREE.Vector3(forward.z, 0, -forward.x);
    const angle = Math.atan2(delta.dot(right), Math.max(0.1, delta.dot(forward)));
    const steer = clamp(angle * 2.25 - car.vLat * 0.018, -1, 1);
    car.controls.steer = steer;
    const speedError = targetSpeed - speed;
    car.controls.throttle = clamp(speedError * 0.22 + 0.18, 0, 1);
    car.controls.brake = clamp(-speedError * 0.16, 0, 1);
    car.controls.nitro = curvature < 0.004 && speed > 28 && car.nitro > 0.45;
  }
}
