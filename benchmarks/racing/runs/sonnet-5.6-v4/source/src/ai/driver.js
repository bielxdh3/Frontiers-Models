// AI driver: curvature feed-forward plus Stanley feedback on the racing line, braking to the speed profile,
// lane offsets to overtake or avoid, nitro on straights. Uses the same physics
// input as the player; no teleports and no speed cheating.
import { clamp, lerp, saturate, wrapAngle } from '../core/math.js';
import { steerLimit } from '../physics/vehicle.js';
import { lineAt, lineHeading, speedProfile } from './racingLine.js';

export const DIFFICULTY = {
  easy: { grip: 0.586, brake: 0.544, throttle: 0.84, aggression: 0.45, nitro: 0.25, reaction: 0.35 },
  normal: { grip: 0.67, brake: 0.628, throttle: 0.94, aggression: 0.75, nitro: 0.65, reaction: 0.25 },
  hard: { grip: 0.708, brake: 0.69, throttle: 1.0, aggression: 1.0, nitro: 1.0, reaction: 0.16 }
};

export class Driver {
  constructor(car, world, line, level = 'normal', rng = Math.random, pace = 1) {
    this.car = car;
    this.world = world;
    this.line = line;
    this.level = DIFFICULTY[level] || DIFFICULTY.normal;
    this.skill = { ...this.level, grip: this.level.grip * pace, brake: this.level.brake * pace };
    this.profile = speedProfile(line, car.spec, this.skill);
    this.offset = 0;
    this.targetOffset = 0;
    this.holdOffset = 0;
    this.time = 0;
    this.stuck = 0;
    this.reverse = 0;
    this.delay = this.level.reaction * (0.6 + rng() * 0.8);
    this.laneBias = (rng() - 0.5) * 0.9;
    this.input = { steer: 0, throttle: 0, brake: 0, nitro: false, analog: true };
    car.isAI = true;
  }

  restart() {
    this.offset = this.targetOffset = 0;
    this.holdOffset = this.time = this.stuck = this.reverse = 0;
  }

  control(dt, cars) {
    const { car, line } = this;
    const input = this.input;
    const track = this.world.track;
    this.time += dt;
    const v = car.speed;
    const s = car.s;

    this.#traffic(cars, dt);
    const rate = 3.2 * dt;
    this.offset += clamp(this.targetOffset - this.offset, -rate, rate);

    // --- steering: feed-forward curvature + Stanley feedback ------------------
    const wheelbase = car.spec.a + car.spec.b;
    const lead = s + 2 + v * 0.16;
    const lim = car.halfW - 1.15;
    const offset = this.offset + this.laneBias * 0.4;
    const td = clamp(lineAt(line, line.d, s + 2 + v * 0.08) + offset, -lim, lim);
    const kappa = lineAt(line, line.curv, lead);
    const travel = v > 6 ? Math.atan2(car.vx, -car.vz) : car.heading;
    const headingError = wrapAngle(lineHeading(line, s + 1 + v * 0.04) - travel);
    const lateralError = td - car.d;
    let wheel = Math.atan(wheelbase * kappa) * (1 + 0.00024 * v * v);
    wheel += headingError * 0.85 + Math.atan((0.9 * lateralError) / (v + 7));
    wheel -= (car.yawRate - v * kappa) * 0.07;
    input.steer = clamp(wheel / steerLimit(v), -1, 1);
    const alpha = headingError;

    // --- speed ---------------------------------------------------------------
    let target = Math.min(lineAt(line, this.profile, s + v * 0.12), lineAt(line, this.profile, s + 3));
    // scrub speed when the car is off its path instead of understeering into the barrier
    target *= 1 - clamp(Math.abs(lateralError) - 1.2, 0, 4) * 0.035;
    // wide of the line costs a little, but a car committing to a pass holds its speed
    if (Math.abs(this.offset) > 1.5 && !this.passing) target *= 0.975;
    if (this.followSpeed != null) target = Math.min(target, this.followSpeed);
    else if (car.nitroActive) target += 5; // keep what the boost is giving
    const err = target - v;
    let throttle = err > 0.8 ? this.skill.throttle : this.skill.throttle * saturate(0.45 + err * 0.6);
    const brake = err < -0.6 ? saturate((-err - 0.6) * 0.22) : 0;
    if (brake > 0) throttle = 0;
    if (Math.abs(alpha) > 0.45 && v > 12) throttle *= 0.4;
    // feet move quickly, but not instantly
    const ease = Math.min(1, dt * 14);
    input.throttle += (throttle - input.throttle) * ease;
    input.brake += (brake - input.brake) * ease;

    // --- nitro on straights ----------------------------------------------------
    let straight = true;
    for (let a = 10; a <= (this.passing ? 60 : 90); a += 16) if (Math.abs(lineAt(line, line.curv, s + a)) > 1 / 170) { straight = false; break; }
    // when sizing up a pass, boost even at full speed (sooner the bolder the level): that is the only way by
    const room = lineAt(line, this.profile, s + 60) - v;
    const tank = this.passing ? lerp(0.5, 0.08, this.level.aggression) : lerp(0.85, 0.2, this.level.nitro);
    input.nitro = straight && v > 24 && car.nitro > tank && room > (this.passing ? -1.5 : 3);
    if (car.nitroActive && straight && car.nitro > 0.08 && lineAt(line, this.profile, s + 40) > v) input.nitro = true;

    // --- recovery --------------------------------------------------------------
    this.stuck = v < 1.5 && this.time > 3 ? this.stuck + dt : 0;
    if (this.stuck > 1.2 && this.reverse <= 0) { this.reverse = 1.3; this.stuck = 0; }
    if (this.reverse > 0) {
      this.reverse -= dt;
      input.throttle = 0; input.brake = 0.8; input.nitro = false;
      input.steer = -input.steer;
    }
    if (this.time < this.delay) { input.throttle = 0; input.brake = 0; }
    return input;
  }

  #traffic(cars, dt) {
    const car = this.car, track = this.world.track;
    this.followSpeed = null;
    this.passing = false;
    this.holdOffset = Math.max(0, this.holdOffset - dt);
    let ahead = null, aheadDs = 40;
    let beside = null, besideDd = 4;
    for (const o of cars) {
      if (o === car) continue;
      const ds = track.deltaS(car.s, o.s);
      const dd = o.d - car.d;
      if (ds > 1.5 && ds < aheadDs && Math.abs(dd) < 3.1) { ahead = o; aheadDs = ds; }
      if (Math.abs(ds) < 5.2 && Math.abs(dd) < besideDd) { beside = o; besideDd = Math.abs(dd); }
    }
    const lineD = lineAt(this.line, this.line.d, car.s + 8);
    const half = car.halfW;
    if (ahead) {
      const closing = car.speed - ahead.speed;
      this.passing = aheadDs < 22 && Math.abs(ahead.d - car.d) > 1.4;
      if (closing > -1.5 && aheadDs < 14 + Math.max(0, closing) * 1.6) {
        // choose the side with more room around the car ahead
        const roomRight = half - ahead.d, roomLeft = half + ahead.d;
        const goRight = roomRight > roomLeft;
        const pass = ahead.d + (goRight ? 2.7 : -2.7);
        if (Math.max(roomRight, roomLeft) > 3.4) {
          this.targetOffset = pass - lineD;
          this.holdOffset = 1.6;
        }
        // continuous in the closing speed: an on/off test here made drivers pump the pedals
        if (aheadDs < 7.5 && Math.abs(ahead.d - car.d) < 2.0) {
          this.followSpeed = ahead.speed + Math.max(0, closing) * (1 - this.level.aggression) * 0.3 + (aheadDs - 5.2) * 0.8;
        }
      }
    }
    if (beside) {
      const push = car.d >= beside.d ? 1 : -1;
      const want = clamp(beside.d + push * 2.6, -(half - 1.1), half - 1.1);
      this.targetOffset = want - lineD;
      this.holdOffset = Math.max(this.holdOffset, 0.5);
    }
    if (!ahead && !beside && this.holdOffset <= 0) this.targetOffset = 0;
  }
}
