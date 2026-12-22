// Cameras outside the race: the live menu backdrop (cuts between trackside,
// chase and helicopter shots), the garage orbit and the grid intro fly-by.
import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/math.js';
import { createRng } from '../core/rng.js';

export const INTRO_SECONDS = 5.2;
const SHOTS = ['trackside', 'low', 'heli', 'front', 'trackside', 'low'];
// behind the results table: wider views that keep the winner clear of the panel
const AFTER = ['heli', 'trackside', 'front', 'heli'];

export class Director {
  constructor(camera, world) {
    this.camera = camera;
    this.world = world;
    this.rng = createRng('director');
    this._p = {};
    this.look = new THREE.Vector3();
    this.pos = new THREE.Vector3();
    this.shot = null;
    this.count = 0;
    this.orbitAngle = 0;
    this.cut = false; // set for one frame when the view jumps
  }

  reset() {
    this.shot = null;
    this.count = 0;
  }

  /** World point at (s, d), `height` above the road or ground there. */
  #point(s, d, height, out = new THREE.Vector3()) {
    const { track } = this.world;
    const f = track.at(track.wrapS(s));
    const x = f.x + f.rx * d, z = f.z + f.rz * d;
    return out.set(x, this.world.groundY(x, z, f.s, d, f.halfW) + height, z);
  }

  /** Keep a point between the barrier lines and above the ground. */
  #contain(v, minHeight, hint) {
    const { track, layout } = this.world;
    const p = track.project(v.x, v.z, hint, this._p);
    const side = p.d >= 0 ? 1 : -1;
    const limit = layout.barrier(p.s, side) - 0.5;
    if (Math.abs(p.d) > limit) {
      const f = track.at(p.s);
      v.x += f.rx * (side * limit - p.d);
      v.z += f.rz * (side * limit - p.d);
    }
    v.y = Math.max(v.y, this.world.groundY(v.x, v.z, p.s, clamp(p.d, -limit, limit), p.halfW) + minHeight);
    return v;
  }

  /** True when nothing off the course stands between two points. */
  #clear(a, b) {
    const { track, layout } = this.world;
    let hint = -1;
    for (let k = 1; k < 6; k++) {
      const x = lerp(a.x, b.x, k / 6), z = lerp(a.z, b.z, k / 6), y = lerp(a.y, b.y, k / 6);
      const p = track.project(x, z, hint, this._p);
      hint = p.index;
      if (Math.abs(p.d) > layout.barrier(p.s, p.d >= 0 ? 1 : -1) + 0.3) return false;
      if (y < this.world.groundY(x, z, p.s, p.d, p.halfW) + 0.35) return false;
    }
    return true;
  }

  #apply(position, target, fov) {
    const cam = this.camera;
    cam.position.copy(position);
    cam.lookAt(target);
    const changed = Math.abs(cam.fov - fov) > 0.05;
    cam.fov = fov;
    cam.near = 0.35;
    cam.updateProjectionMatrix();
    return changed;
  }

  // ------------------------------------------------------------ live backdrop
  #nextShot(cars, forced) {
    const index = this.count++;
    const list = forced ? AFTER : SHOTS;
    let kind = list[index % list.length];
    const car = forced || cars[Math.floor(this.rng() * cars.length)];
    const side = this.rng() < 0.5 ? -1 : 1;
    const shot = { kind, car, side, age: 0, life: 7.5 };
    if (kind === 'trackside') {
      const s = car.s + 34 + this.rng() * 16;
      const at = (sd) => {
        const f = this.world.track.at(this.world.track.wrapS(s));
        const reach = Math.min(f.halfW + 1.4, this.world.layout.barrier(f.s, sd) - 0.6);
        return this.#point(s, sd * reach, 1.25 + this.rng() * 1.3);
      };
      const eye = new THREE.Vector3(car.x, car.y + 0.6, car.z);
      let spot = at(side);
      if (!this.#clear(spot, eye)) spot = at(-side);
      if (this.#clear(spot, eye)) shot.spot = spot;
      else shot.kind = 'low';
    }
    this.shot = shot;
    this.cut = true;
    return shot;
  }

  /** Returns true when the field of view changed. `subject` fixes the car. */
  broadcast(dt, cars, subject = null) {
    this.cut = false;
    let shot = this.shot;
    if (!shot || shot.age > shot.life || (subject && shot.car !== subject)) shot = this.#nextShot(cars, subject);
    const car = shot.car;
    shot.age += dt;
    const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
    const rx = -fz, rz = fx;
    const aim = new THREE.Vector3(car.x, car.y + 0.6, car.z);
    let position, fov;
    if (shot.kind === 'trackside') {
      position = shot.spot;
      const range = position.distanceTo(aim);
      fov = clamp((2 * Math.atan(5.2 / Math.max(6, range)) * 180) / Math.PI, 20, 54);
      // once the car has gone by and left, move on
      if ((car.x - position.x) * fx + (car.z - position.z) * fz > 26) shot.age = shot.life + 1;
    } else if (shot.kind === 'low') {
      position = this.#contain(new THREE.Vector3(car.x + rx * shot.side * 4.6 + fx * (3.4 - shot.age * 0.6), car.y + 0.8, car.z + rz * shot.side * 4.6 + fz * (3.4 - shot.age * 0.6)), 0.5, car.trackIndex);
      fov = 46;
    } else if (shot.kind === 'front') {
      position = this.#contain(new THREE.Vector3(car.x + fx * 9 + rx * shot.side * 1.4, car.y + 1.15, car.z + fz * 9 + rz * shot.side * 1.4), 0.8, car.trackIndex);
      fov = 36;
    } else {
      position = this.#contain(new THREE.Vector3(car.x - fx * 17 + rx * shot.side * 7, car.y + 9.5, car.z - fz * 17 + rz * shot.side * 7), 7, car.trackIndex);
      aim.x += fx * 7;
      aim.z += fz * 7;
      fov = 50;
    }
    if (this.cut || shot.kind !== 'trackside') this.pos.copy(position);
    if (this.cut) this.look.copy(aim);
    else this.look.lerp(aim, 1 - Math.exp(-14 * dt));
    return this.#apply(shot.kind === 'trackside' ? position : this.pos, this.look, fov);
  }

  // ------------------------------------------------------------ garage
  /** Slow turn around a parked car. `start` aims the first view (radians). */
  orbit(dt, car, start = null) {
    this.cut = false;
    if (start !== null) {
      this.orbitAngle = start;
      this.cut = true;
    }
    this.orbitAngle += dt * 0.16;
    const a = this.orbitAngle;
    const position = new THREE.Vector3(car.x + Math.sin(a) * 8.1, car.y + 1.66, car.z - Math.cos(a) * 8.1);
    // frame the car to the right of the menu column
    const aim = new THREE.Vector3(car.x + Math.cos(a) * 1.55, car.y + 0.24, car.z + Math.sin(a) * 1.55);
    return this.#apply(position, aim, 38);
  }

  // ------------------------------------------------------------ grid intro
  /** `t` in seconds from the start of the intro; ends on the chase view. */
  intro(t, player) {
    this.cut = t <= 0;
    const s0 = this.world.track.startS;
    const P = (s, d, h) => this.#point(s0 + s, d, h);
    const fx = Math.sin(player.heading), fz = -Math.cos(player.heading);
    const chase = new THREE.Vector3(player.x - fx * 5.7, player.y + 1.92, player.z - fz * 5.7);
    const ahead = new THREE.Vector3(chase.x + fx * 10, chase.y - 10 * Math.tan(0.178), chase.z + fz * 10);
    const keys = [
      { t: 0, p: P(16, -5.5, 4.2), a: P(-12, 0, 0.5), fov: 46 },
      { t: 1.7, p: P(0, -5.2, 1.35), a: P(-12, 0.5, 0.6), fov: 44 },
      { t: 3.3, p: P(-20, 6.6, 1.5), a: P(-24, 1.6, 0.6), fov: 48 },
      { t: INTRO_SECONDS, p: chase, a: ahead, fov: 61 }
    ];
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    const A = keys[i], B = keys[i + 1];
    const u = clamp((t - A.t) / (B.t - A.t), 0, 1);
    const k = smoothstep(0, 1, u) * 0.65 + u * 0.35;
    const position = A.p.clone().lerp(B.p, k);
    // the last two legs cross the grid: rise over the roofs on the way
    if (i > 0) position.y += Math.sin(Math.PI * k) * 1.3;
    return this.#apply(position, A.a.clone().lerp(B.a, k), lerp(A.fov, B.fov, k));
  }
}
