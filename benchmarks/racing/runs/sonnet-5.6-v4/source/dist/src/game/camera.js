// Chase and cockpit cameras. The chase camera follows with spring damping and
// is kept inside the barrier lines and above the ground, so it can never pass
// through terrain, walls or buildings.
import * as THREE from 'three';
import { clamp, damp, lerp, saturate, smoothstep, wrapAngle } from '../core/math.js';

export class RaceCamera {
  constructor(camera, world) {
    this.camera = camera;
    this.world = world;
    this.mode = 'chase';
    this.snap = true;
    this.yaw = 0;
    this.height = 0;
    this.fov = 62;
    this.hint = -1;
    this.lateral = 0;
    this.lift = 0;
    this._p = {};
    this._q = new THREE.Quaternion();
    this._e = new THREE.Euler(0, 0, 0, 'YXZ');
    this._v = new THREE.Vector3();
  }

  toggle() {
    this.mode = this.mode === 'chase' ? 'cockpit' : 'chase';
    this.snap = true;
    return this.mode;
  }

  update(dt, car, rig, { nitro = false, time = 0, others = [] } = {}) {
    const speed = car.speed;
    if (this.mode === 'cockpit') this.#cockpit(dt, car, rig, time);
    else this.#chase(dt, car, nitro, time, others);
    const base = this.mode === 'cockpit' ? 66 : 61;
    const target = Math.min(75, base + 9 * smoothstep(10, 50, speed) + (nitro ? 6 : 0));
    this.fov = this.snap ? target : damp(this.fov, target, nitro ? 5 : 3, dt);
    this.snap = false;
    const changed = Math.abs(this.camera.fov - this.fov) > 0.05;
    this.camera.fov = this.fov;
    this.camera.near = this.mode === 'cockpit' ? 0.06 : 0.35;
    this.camera.updateProjectionMatrix();
    return changed;
  }

  /** Height needed to look over any rival standing where the camera wants to be. */
  #clearance(x, z, y, car, others) {
    let need = 0;
    for (const other of others) {
      if (other === car) continue;
      const dx = x - other.x, dz = z - other.z;
      const fx = Math.sin(other.heading), fz = -Math.cos(other.heading);
      const along = Math.abs(dx * fx + dz * fz), across = Math.abs(dx * -fz + dz * fx);
      // ramps in over a metre so the camera glides up instead of jumping
      const inside = saturate((other.spec.length / 2 + 1.6 - along)) * saturate((other.spec.width / 2 + 1.2 - across));
      if (inside > 0) need = Math.max(need, (other.y + other.spec.height + 0.75 - y) * inside);
    }
    return need;
  }

  #chase(dt, car, nitro, time, others) {
    const speed = car.speed;
    let heading = car.heading;
    if (speed > 7 && car.forwardSpeed > 0) {
      const travel = Math.atan2(car.vx, -car.vz);
      heading += wrapAngle(travel - heading) * 0.45;
    }
    this.yaw = this.snap ? heading : wrapAngle(this.yaw + wrapAngle(heading - this.yaw) * (1 - Math.exp(-5.5 * dt)));
    const dist = 5.7 + 0.5 * smoothstep(10, 50, speed) + (nitro ? 0.45 : 0);
    const fx = Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    let x = car.x - fx * dist, z = car.z - fz * dist;
    const wantY = car.y + 1.92 - Math.sin(car.pitch) * dist * 0.7;
    this.height = this.snap ? wantY : damp(this.height, wantY, 10, dt);
    let y = this.height;

    // stay between the barrier lines
    const { track, layout, terrain } = this.world;
    const p = track.project(x, z, this.snap ? -1 : this.hint >= 0 ? this.hint : car.trackIndex, this._p);
    this.hint = p.index;
    const side = p.d >= 0 ? 1 : -1;
    const limit = layout.barrier(p.s, side) - 0.45;
    if (Math.abs(p.d) > limit) {
      const f = track.at(p.s);
      x += f.rx * (side * limit - p.d);
      z += f.rz * (side * limit - p.d);
      p.d = side * limit;
    }
    // and above whatever is under it (or between it and the car)
    let floor = this.world.groundY(x, z, p.s, p.d, p.halfW) + 0.75;
    for (const k of [0.33, 0.66]) {
      const mx = lerp(x, car.x, k), mz = lerp(z, car.z, k);
      floor = Math.max(floor, lerp(terrain.height(mx, mz) + 0.45, car.y, k));
    }
    y = Math.max(y, floor);

    const need = this.#clearance(x, z, y, car, others);
    this.lift = this.snap ? need : damp(this.lift, need, need > this.lift ? 14 : 2.5, dt);
    y += this.lift;

    const rough = car.surfaceRoll === 'asphalt' ? 0.004 : 0.02;
    const shake = rough * saturate((speed - 18) / 30) + (nitro ? 0.008 : 0);
    const cam = this.camera;
    cam.position.set(x + Math.sin(time * 37) * shake, y + Math.sin(time * 53) * shake, z + Math.cos(time * 41) * shake);
    const pitch = -0.178 + car.pitch * 0.75;
    this._e.set(pitch, -this.yaw, car.roll * 0.25);
    cam.quaternion.setFromEuler(this._e);
  }

  #cockpit(dt, car, rig, time) {
    const cam = this.camera;
    rig.group.updateMatrixWorld(true);
    const eye = this._v.copy(rig.cockpitEye);
    // small head movements from cornering and braking forces
    this.lateral = this.snap ? 0 : damp(this.lateral, clamp(car.ay * 0.0028, -0.05, 0.05), 6, dt);
    eye.x -= this.lateral;
    eye.z += clamp(car.ax * 0.0014, -0.03, 0.03);
    eye.y += Math.sin(time * 31) * 0.0016 * saturate(car.speed / 40);
    rig.body.localToWorld(eye);
    cam.position.copy(eye);
    rig.body.getWorldQuaternion(cam.quaternion);
    this._e.set(-0.075, -car.steer * 0.07, -this.lateral * 0.25);
    cam.quaternion.multiply(this._q.setFromEuler(this._e));
    this.yaw = car.heading;
  }
}
