import * as THREE from 'three';
import { clamp, damp, lerp } from '../core/math.js';

const FIXED_DT = 1 / 120;
export class VehiclePhysics {
  constructor(track, world, { id = 'car', ai = false, difficulty = 'Normal' } = {}) {
    this.track = track; this.world = world; this.id = id; this.ai = ai; this.difficulty = difficulty;
    this.position = new THREE.Vector3(); this.velocity = new THREE.Vector3();
    this.yaw = 0; this.yawRate = 0; this.steer = 0; this.vLong = 0; this.vLat = 0;
    this.controls = { throttle: 0, brake: 0, steer: 0, nitro: false };
    this.nitro = 1; this.boosting = false; this.rpm = 1200; this.gear = 1; this.shiftCut = 0;
    this.groundY = 0; this.surface = 'asphalt'; this.nearest = null; this.lastS = 0;
    this.completedLaps = 0; this.nextCheckpoint = 1; this.totalProgress = 0;
    this.raceTime = 0; this.lapStart = 0; this.currentLapTime = 0; this.bestLap = Infinity; this.lapTimes = [];
    this.offTrackTime = 0; this.finished = false; this.finishTime = null; this.resetCount = 0;
    this.lastAcceleration = 0; this.slip = 0; this.collisionImpulse = 0; this.autopilot = ai;
    this.resetAt(25, 0);
  }

  resetAt(s, lane = 0, preserveProgress = false) {
    const spawn = this.world.spawnOnRoad(s, lane);
    this.position.copy(spawn.position);
    this.yaw = Math.atan2(spawn.frame.tangent.x, spawn.frame.tangent.z);
    this.velocity.set(0, 0, 0); this.vLong = 0; this.vLat = 0; this.yawRate = 0; this.steer = 0;
    this.groundY = spawn.position.y; this.nearest = this.track.nearest(this.position.x, this.position.z);
    this.lastS = this.nearest.s; if (!preserveProgress) this.totalProgress = s; this.nextCheckpoint = 1;
    this.offTrackTime = 0;
  }

  fullReset(s = 25, lane = 0) {
    this.resetAt(s, lane); this.totalProgress = 0; this.completedLaps = 0; this.raceTime = 0; this.lapStart = 0;
    this.currentLapTime = 0; this.bestLap = Infinity; this.lapTimes = []; this.finished = false; this.finishTime = null;
    this.nitro = 1; this.gear = 1; this.rpm = 1200; this.resetCount = 0; this.collisionImpulse = 0;
  }

  update(dt = FIXED_DT) {
    if (this.finished) { this.controls.throttle = 0; this.controls.brake = 0.25; }
    this.raceTime += dt; this.currentLapTime = this.raceTime - this.lapStart;
    const forward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const right = new THREE.Vector3(forward.z, 0, -forward.x);
    this.vLong = this.velocity.dot(forward); this.vLat = this.velocity.dot(right);
    const speed = Math.abs(this.vLong);
    const maxSteer = lerp(0.56, 0.15, clamp((speed - 12) / 38, 0, 1));
    this.steer = damp(this.steer, this.controls.steer * maxSteer, 8.5, dt);
    this.boosting = !!this.controls.nitro && this.controls.throttle > 0.1 && this.nitro > 0.015 && this.vLong > 3;
    if (this.boosting) this.nitro = Math.max(0, this.nitro - dt / 5.5);
    else {
      const cleanCharge = speed > 18 && Math.abs(this.vLat) < 4 ? 0.013 : 0.004;
      const driftCharge = this.slip > 0.15 && Math.abs(this.vLat) < 10 ? 0.024 : 0;
      this.nitro = Math.min(1, this.nitro + dt * (cleanCharge + driftCharge));
    }
    this.shiftCut = Math.max(0, this.shiftCut - dt);
    const topSpeed = this.boosting ? 77 : 66;
    const torqueFactor = this.shiftCut > 0 ? 0.18 : 1;
    let engine = this.controls.throttle * 11200 * Math.max(0.12, 1 - Math.max(0, this.vLong) / topSpeed) * torqueFactor;
    if (this.boosting) engine *= 1.22;
    const drag = 0.40 * this.vLong * Math.abs(this.vLong) + 155 * Math.sign(this.vLong);
    let brakeForce = 0;
    if (this.controls.brake > 0) {
      if (this.vLong > 0.8) brakeForce = -this.controls.brake * 19000;
      else engine = -this.controls.brake * 4800 * Math.max(0, 1 - Math.abs(this.vLong) / 12);
    }
    if (!this.controls.throttle && !this.controls.brake && speed < 0.35) { this.vLong = 0; this.velocity.multiplyScalar(0); }
    const a = 1.32, b = 1.42, mass = 1280, iz = 1850;
    const denom = Math.max(3.5, Math.abs(this.vLong));
    const frontSlip = Math.atan2(this.vLat + a * this.yawRate, denom) - this.steer * Math.sign(this.vLong || 1);
    const rearSlip = Math.atan2(this.vLat - b * this.yawRate, denom);
    const grip = this.surface === 'asphalt' || this.surface === 'curb' ? 1 : this.surface === 'sand' ? 0.58 : 0.65;
    const downforce = 1 + Math.min(0.35, speed * 0.005);
    const maxFront = 14600 * grip * downforce, maxRear = 15800 * grip * downforce;
    const fyf = clamp(-72000 * frontSlip, -maxFront, maxFront);
    const fyr = clamp(-79000 * rearSlip, -maxRear, maxRear);
    this.slip = Math.max(Math.abs(frontSlip), Math.abs(rearSlip));
    const surfaceDrag = this.surface === 'asphalt' || this.surface === 'curb' ? 0 : this.surface === 'sand' ? 1350 : 900;
    const oldLong = this.vLong;
    const longAcc = (engine + brakeForce + drag - Math.sign(this.vLong) * surfaceDrag - fyf * Math.sin(this.steer)) / mass;
    const latAcc = (fyf * Math.cos(this.steer) + fyr) / mass - this.vLong * this.yawRate;
    const yawAcc = (a * fyf * Math.cos(this.steer) - b * fyr) / iz;
    this.vLong += longAcc * dt;
    if (oldLong !== 0 && Math.sign(oldLong) !== Math.sign(this.vLong) && this.controls.throttle === 0) this.vLong = 0;
    this.vLat += latAcc * dt;
    this.yawRate += yawAcc * dt;
    this.yawRate = damp(this.yawRate, 0, speed < 1 ? 8 : 0.32, dt);
    this.yaw += this.yawRate * dt;
    const newForward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const newRight = new THREE.Vector3(newForward.z, 0, -newForward.x);
    this.velocity.copy(newForward).multiplyScalar(this.vLong).addScaledVector(newRight, this.vLat);
    this.position.addScaledVector(this.velocity, dt);
    this.lastAcceleration = (this.vLong - oldLong) / dt;
    this.resolveTrackContact(dt);
    this.updateGround();
    this.updateProgress();
    this.updateGear(speed);
    if (this.position.y < this.groundY - 0.5 || !Number.isFinite(this.position.x) || this.nearest.distance > 180) this.safetyReset('out-of-world');
  }

  updateGround() {
    this.nearest = this.track.nearest(this.position.x, this.position.z, this.nearest?.index ?? -1);
    const roadLimit = this.nearest.width * 0.5 + 1.55;
    if (Math.abs(this.nearest.lateral) <= roadLimit) {
      this.groundY = this.track.roadHeight(this.nearest, this.nearest.lateral);
      this.surface = Math.abs(this.nearest.lateral) > this.nearest.width * 0.5 ? 'curb' : 'asphalt';
    } else {
      this.groundY = this.world.terrain.sampleHeight(this.position.x, this.position.z);
      this.surface = this.nearest.zone === 'Z1' ? 'sand' : 'dirt';
    }
    this.position.y = this.groundY;
    if (Math.abs(this.nearest.lateral) > this.nearest.width * 0.5 + 2) this.offTrackTime += FIXED_DT;
    else this.offTrackTime = 0;
    if (this.offTrackTime > 3 && Math.abs(this.vLong) < 2) this.safetyReset('stuck-off-track');
  }

  resolveTrackContact() {
    const near = this.track.nearest(this.position.x, this.position.z, this.nearest?.index ?? -1);
    const barrier = ['Z2', 'Z3'].includes(near.zone) || (near.zone === 'Z1' && near.lateral < 0);
    if (!barrier) return;
    const limit = near.width * 0.5 + 1.0;
    if (Math.abs(near.lateral) > limit) {
      const sign = Math.sign(near.lateral);
      const correction = Math.abs(near.lateral) - limit;
      this.position.addScaledVector(near.right, -sign * correction);
      const lateralVelocity = this.velocity.dot(near.right);
      if (lateralVelocity * sign > 0) {
        this.velocity.addScaledVector(near.right, -lateralVelocity * 1.35);
        this.vLong *= 0.93; this.collisionImpulse = Math.abs(lateralVelocity);
      }
    }
  }

  updateProgress() {
    const s = this.nearest.s;
    const delta = this.track.progressDelta(this.lastS, s);
    if (Math.abs(delta) < 30) this.totalProgress += delta;
    const checkpointS = this.nextCheckpoint * this.track.length / 12;
    const cp = this.track.pointAt(checkpointS).position;
    if (Math.hypot(this.position.x - cp.x, this.position.z - cp.z) < 13 && Math.abs(this.nearest.lateral) < this.nearest.width * 0.5 + 2) {
      if (this.nextCheckpoint === 0) {
        if (this.totalProgress > this.track.length * 0.85) {
          this.completedLaps++;
          const lapTime = this.raceTime - this.lapStart;
          this.lapTimes.push(lapTime); this.bestLap = Math.min(this.bestLap, lapTime); this.lapStart = this.raceTime;
          this.world.events?.push({ type: 'lap', car: this.id, lap: this.completedLaps, time: lapTime });
        }
        this.nextCheckpoint = 1;
      } else this.nextCheckpoint = (this.nextCheckpoint + 1) % 12;
    }
    if (delta < -this.track.length * 0.45 && this.nextCheckpoint === 1 && this.totalProgress < this.track.length * 0.25) {
      // Start-line checkpoint is handled above; this branch intentionally leaves anti-cut enforcement to sequential checkpoints.
    }
    this.lastS = s;
  }

  updateGear(speed) {
    const thresholds = [0, 12, 23, 35, 48, 62, 82];
    let gear = 1;
    for (let i = 1; i < thresholds.length - 1; i++) if (speed >= thresholds[i]) gear = i + 1;
    gear = Math.min(6, gear);
    if (gear !== this.gear) { this.shiftCut = 0.14; this.world.events?.push({ type: 'shift', car: this.id, from: this.gear, to: gear, time: this.raceTime }); }
    this.gear = gear;
    const low = thresholds[gear - 1], high = thresholds[gear];
    const band = clamp((speed - low) / Math.max(1, high - low), 0, 1);
    const targetRpm = this.vLong < -0.5 ? 2200 : 1250 + band * 6500;
    this.rpm = damp(this.rpm, targetRpm, this.shiftCut > 0 ? 14 : 8, FIXED_DT);
  }

  safetyReset(reason) {
    this.resetCount++;
    this.world.events?.push({ type: 'safety-reset', car: this.id, reason, time: this.raceTime });
    const s = this.nearest?.s ?? this.lastS;
    this.resetAt(s, clamp(this.nearest?.lateral ?? 0, -2, 2), true);
  }

  get speedKmh() { return Math.abs(this.vLong) * 3.6; }
}
