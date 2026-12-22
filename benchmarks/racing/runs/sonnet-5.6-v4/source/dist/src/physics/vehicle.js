// Simcade vehicle dynamics: two-axle (bicycle) tyre model with per-axle slip,
// load transfer, friction circle, gearbox and nitro. Runs at a fixed 120 Hz.
// Convention: heading 0 = north (-z), positive = clockwise (turning right).
import { clamp, damp, lerp, saturate, smoothstep, wrapAngle } from '../core/math.js';

const G = 9.81;
const DEG = Math.PI / 180;
const TIRE_B = 14;
const TIRE_C = 1.38;
export const BASE_MU = 1.28;
/** Extra bite at low speed so hairpins can be taken briskly; gone by 110 km/h. */
export const lowSpeedGrip = (speed) => 1 + 0.16 * (1 - smoothstep(20, 31, speed));
const NITRO_DRIVE = 1.18; // about +17..25 % acceleration (spec 8.2); the +18 km/h top speed comes from the limiter

/**
 * Maximum front-wheel angle. Full authority below 60 km/h. Above that, full
 * lock asks for no more than the front tyres can use: the angle of the tightest
 * arc the grip allows plus the tyres' peak slip angle. More lock would only
 * scrub the front and widen the turn. Damped further above 120 km/h.
 */
export function steerLimit(speed) {
  const kmh = speed * 3.6;
  if (kmh <= 60) return 32 * DEG;
  const slip = lerp(8.5, 4.5, saturate((kmh - 120) / 90));
  const useful = Math.atan((2.65 * 13 * lowSpeedGrip(speed)) / (speed * speed)) + slip * DEG;
  return lerp(32 * DEG, useful, smoothstep(60, 78, kmh));
}

const torqueShape = (r) => {
  // r = rpm / redline; broad mid-range torque with a mild top-end falloff
  if (r < 0.2) return 0.66;
  if (r < 0.62) return lerp(0.66, 1.0, (r - 0.2) / 0.42);
  if (r < 0.86) return lerp(1.0, 0.95, (r - 0.62) / 0.24);
  return lerp(0.95, 0.82, saturate((r - 0.86) / 0.14));
};

export class Vehicle {
  constructor(spec, world, id = 0) {
    this.spec = spec;
    this.world = world;
    this.id = id;
    this.x = 0; this.y = 0; this.z = 0; this.heading = 0;
    this.vx = 0; this.vz = 0; this.vy = 0; this.yawRate = 0;
    this.steer = 0; this.delta = 0;
    this.gear = 0; this.rpm = spec.idle; this.shiftTimer = 0;
    this.throttle = 0; this.brake = 0;
    this.nitro = 0.6; this.nitroActive = false;
    this.s = 0; this.d = 0; this.halfW = 5.5; this.trackIndex = -1;
    this.pitch = 0; this.roll = 0; this.bodyPitch = 0; this.bodyRoll = 0; this.bodyHeave = 0;
    this.bodyPitchVel = 0; this.bodyRollVel = 0; this.bodyHeaveVel = 0;
    this.ax = 0; this.ay = 0;
    this.airborne = false;
    this.slip = 0; this.slipF = 0; this.slipR = 0; this.bodySlip = 0;
    this.surface = 'asphalt'; this.surfaceRoll = 'asphalt';
    this.wheelSpin = 0; this.wheelAngle = [0, 0, 0, 0];
    this.wheelDrop = [0, 0, 0, 0];
    this.tyreGap = 0; // furthest a tyre is from the ground, 0 in genuine airtime
    this.sink = 0; // how far the chassis reference is under the ground (<= 0 is clear)
    this.offTimer = 0; this.stuckTimer = 0; this.lastGood = { s: 0, d: 0 };
    this.events = [];
    this.resetCount = 0;
    this.collisionCooldown = 0;
    this.scraping = 0;
    this.isAI = false;
  }

  get speed() { return Math.hypot(this.vx, this.vz); }
  get forwardSpeed() { return this.vx * Math.sin(this.heading) - this.vz * Math.cos(this.heading); }

  place(s, d, speed = 0) {
    const f = this.world.track.at(s);
    this.x = f.x + f.rx * d;
    this.z = f.z + f.rz * d;
    this.heading = f.heading;
    this.trackIndex = this.world.track.index(s);
    this.s = f.s; this.d = d; this.halfW = f.halfW;
    this.y = this.world.groundY(this.x, this.z, f.s, d, f.halfW);
    this.vx = f.fx * speed; this.vz = f.fz * speed; this.vy = 0;
    this.yawRate = 0; this.steer = 0; this.delta = 0;
    this.gear = this.#gearFor(speed);
    this.rpm = Math.max(this.spec.idle, (speed / this.spec.gears[this.gear]) * this.spec.redline);
    this.airborne = false;
    this.offTimer = 0; this.stuckTimer = 0;
    this.bodyPitch = this.bodyRoll = this.bodyHeave = 0;
    this.bodyPitchVel = this.bodyRollVel = this.bodyHeaveVel = 0;
    this.lastGood = { s: f.s, d };
    this.#updateGroundPose(1);
  }

  #gearFor(speed) {
    let g = 0;
    while (g < this.spec.gears.length - 1 && speed > this.spec.gears[g] * 0.86) g++;
    return g;
  }

  step(dt, input) {
    const spec = this.spec;
    const world = this.world;
    const L = spec.a + spec.b;

    const proj = world.track.project(this.x, this.z, this.trackIndex, this._proj || (this._proj = {}));
    this.trackIndex = proj.index;
    this.s = proj.s; this.d = proj.d; this.halfW = proj.halfW;

    const fx = Math.sin(this.heading), fz = -Math.cos(this.heading);
    const rx = -fz, rz = fx;
    const vLong = this.vx * fx + this.vz * fz;
    const vLat = this.vx * rx + this.vz * rz;
    const speed = Math.hypot(this.vx, this.vz);

    this.throttle = saturate(input.throttle || 0);
    this.brake = saturate(input.brake || 0);

    // --- surface under each axle (left/right wheels) --------------------------
    const lateralFromTrack = rx * proj.halfW; // unused scale helper
    void lateralFromTrack;
    const f0 = world.track.at(proj.s);
    const across = rx * f0.rx + rz * f0.rz; // how much car-right points track-right
    const half = spec.track / 2;
    let mu = 0, drag = 0, rumble = 'asphalt', roughest = 0;
    for (const side of [-1, 1]) {
      const d = proj.d + side * half * across;
      const surf = world.layout.surfaceAt(proj.s, d, proj.halfW);
      mu += surf.mu / 2;
      drag += surf.drag / 2;
      const rank = surf.roll === 'asphalt' ? 0 : surf.roll === 'kerb' ? 1 : 2;
      if (rank > roughest) { roughest = rank; rumble = surf.roll; }
    }
    this.surfaceRoll = rumble;
    this.surface = rumble;

    // --- steering -------------------------------------------------------------
    const target = clamp(input.steer || 0, -1, 1);
    const releasing = Math.abs(target) < Math.abs(this.steer) || Math.sign(target) !== Math.sign(this.steer || target);
    const rate = releasing ? 6.5 : lerp(4.2, 2.6, saturate((speed - 15) / 35));
    if (input.analog) this.steer = damp(this.steer, target, 12, dt);
    else this.steer += clamp(target - this.steer, -rate * dt, rate * dt);
    let delta = this.steer * steerLimit(speed);

    // counter-steer assist keeps slides recoverable
    const beta = Math.atan2(vLat, Math.max(Math.abs(vLong), 4));
    this.bodySlip = vLong > 3 ? beta : 0;
    // only once the rear is sliding more than the front, so normal cornering is untouched
    if (vLong > 8 && Math.abs(beta) > 0.1 && this.slipR > this.slipF * 0.9) {
      delta += clamp((beta - Math.sign(beta) * 0.1) * 0.8, -0.22, 0.22);
    }
    this.delta = delta;

    // --- gearbox / engine -----------------------------------------------------
    const gears = spec.gears;
    const nitroWanted = !!input.nitro && this.nitro > 0.015 && this.throttle > 0.1 && vLong > 2;
    this.nitroActive = nitroWanted;
    const topExtra = this.nitroActive ? 5.0 : 0;
    const gearTop = (g) => gears[g] + (g === gears.length - 1 ? topExtra : 0);
    let reverse = false;
    if (this.brake > 0.1 && this.throttle < 0.05 && vLong < 0.8) reverse = true;

    this.shiftTimer = Math.max(0, this.shiftTimer - dt);
    const wheelSpeed = Math.abs(vLong);
    let rpmTarget = (wheelSpeed / gearTop(this.gear)) * spec.redline;
    if (!reverse && this.shiftTimer <= 0) {
      if (rpmTarget > spec.redline * 0.955 && this.gear < gears.length - 1) {
        this.gear++;
        this.shiftTimer = 0.12;
        this.events.push({ type: 'shift', up: true, throttle: this.throttle });
      } else if (this.gear > 0 && wheelSpeed < gears[this.gear - 1] * 0.72) {
        this.gear--;
        this.shiftTimer = 0.09;
        this.events.push({ type: 'shift', up: false, throttle: this.throttle });
      }
      rpmTarget = (wheelSpeed / gearTop(this.gear)) * spec.redline;
    }
    if (this.gear === 0 && wheelSpeed < 9) {
      // clutch slip on launch: revs follow the throttle
      rpmTarget = Math.max(rpmTarget, spec.idle + this.throttle * spec.redline * 0.55 * (1 - wheelSpeed / 14));
    }
    rpmTarget = clamp(rpmTarget, spec.idle, spec.redline);
    this.rpm = damp(this.rpm, rpmTarget, this.shiftTimer > 0 ? 14 : 22, dt);

    let drive = 0;
    if (reverse) {
      drive = vLong > -8 ? -6000 * this.brake : 0;
    } else if (this.throttle > 0) {
      const r = this.rpm / spec.redline;
      const cap = torqueShape(r);
      drive = Math.min(spec.maxForce * cap, (spec.power * cap) / Math.max(wheelSpeed, 8)) * this.throttle;
      if (this.nitroActive) drive *= NITRO_DRIVE;
      if (this.shiftTimer > 0) drive *= 0.2;
      // gear-limited top speed (rev limiter)
      const limit = gearTop(gears.length - 1);
      if (vLong > limit) drive = 0;
      else if (vLong > limit - 1.2) drive *= (limit - vLong) / 1.2;
    }

    // --- loads ----------------------------------------------------------------
    const m = spec.mass;
    const transfer = (m * this.ax * spec.cgHeight) / L;
    const down = spec.downforce * speed * speed;
    const fzF = Math.max(800, (m * G * spec.b) / L - transfer + down * 0.45);
    const fzR = Math.max(800, (m * G * spec.a) / L + transfer + down * 0.55);

    // --- longitudinal per axle ------------------------------------------------
    let fxF = 0, fxR = 0;
    if (spec.drive === 'awd') { fxF = drive * 0.4; fxR = drive * 0.6; } else fxR = drive;
    if (!reverse && this.brake > 0 && Math.abs(vLong) > 0.2) {
      const bf = spec.brakeForce * this.brake * Math.sign(vLong);
      fxF -= bf * 0.62;
      fxR -= bf * 0.38;
    }
    const grip = spec.grip * mu * BASE_MU * lowSpeedGrip(speed);
    const capF = grip * spec.frontGripBias * fzF;
    let capR = grip * 1.1 * fzR;
    fxF = clamp(fxF, -capF * 0.97, capF * 0.97);
    fxR = clamp(fxR, -capR * 0.97, capR * 0.97);
    // trail-braking into a corner loosens the rear
    capR *= 1 - 0.14 * this.brake * Math.abs(this.steer);
    const latCapF = capF * Math.sqrt(Math.max(0.3, 1 - 0.62 * (fxF / capF) ** 2));
    const latCapR = capR * Math.sqrt(Math.max(0.3, 1 - 0.66 * (fxR / capR) ** 2));

    // --- lateral tyre forces ----------------------------------------------------
    const vLatF = vLat + spec.a * this.yawRate;
    const vLatR = vLat - spec.b * this.yawRate;
    const denom = Math.max(Math.abs(vLong), 6);
    const dirSign = vLong < -0.5 ? -1 : 1;
    const alphaF = Math.atan2(vLatF, denom) - delta * dirSign;
    const alphaR = Math.atan2(vLatR, denom);
    let fyF = -latCapF * Math.sin(TIRE_C * Math.atan(TIRE_B * alphaF));
    let fyR = -latCapR * Math.sin(TIRE_C * Math.atan(TIRE_B * alphaR));
    this.slipF = Math.abs(alphaF);
    this.slipR = Math.abs(alphaR);

    if (this.airborne) { fxF = fxR = fyF = fyR = 0; }

    // --- total forces in car frame ---------------------------------------------
    const cd = Math.cos(delta), sd = Math.sin(delta);
    let fLong = fxF * cd - fyF * sd + fxR;
    let fLat = fyF * cd + fxF * sd + fyR;
    let moment = spec.a * (fyF * cd + fxF * sd) - spec.b * fyR;

    // mild stability control: pull yaw rate toward what the steering asks for
    if (vLong > 5 && !this.airborne) {
      const rMax = (latCapF + latCapR) / (m * Math.max(vLong, 6));
      const rRef = clamp((vLong * Math.tan(delta)) / L, -rMax, rMax);
      const k = 4.5 * (1 - 0.6 * this.brake * Math.abs(this.steer));
      moment += (rRef - this.yawRate) * spec.inertia * k;
    }

    // drag, rolling resistance, engine braking
    fLong -= spec.drag * vLong * Math.abs(vLong);
    fLat -= spec.drag * 2.5 * vLat * Math.abs(vLat);
    const resist = (0.012 + drag) * m * G;
    if (speed > 0.3) {
      fLong -= resist * (vLong / speed);
      fLat -= resist * (vLat / speed);
    }
    if (this.throttle < 0.05 && vLong > 3 && !reverse) fLong -= 900 + 1500 * (this.rpm / spec.redline);

    // gravity along the slope/bank
    const gLong = this.airborne ? 0 : -G * Math.sin(this.pitch);
    const gLat = this.airborne ? 0 : -G * Math.sin(this.roll);

    const axCar = fLong / m + gLong;
    const ayCar = fLat / m + gLat;
    this.ax = damp(this.ax, clamp(fLong / m, -20, 14), 12, dt);
    this.ay = damp(this.ay, clamp(fLat / m, -22, 22), 12, dt);

    this.vx += (axCar * fx + ayCar * rx) * dt;
    this.vz += (axCar * fz + ayCar * rz) * dt;
    this.yawRate += (moment / spec.inertia) * dt;

    // --- low speed: kinematic blend avoids jitter and lets the car park --------
    const low = 1 - smoothstep(1.0, 5.0, speed);
    if (low > 0) {
      const vl = this.vx * fx + this.vz * fz;
      let vt = this.vx * rx + this.vz * rz;
      vt *= Math.exp(-14 * low * dt);
      this.vx = fx * vl + rx * vt;
      this.vz = fz * vl + rz * vt;
      this.yawRate = lerp(this.yawRate, (vl * Math.tan(delta)) / L, low * 0.6);
      if (this.throttle < 0.05 && !reverse && Math.abs(vl) < 0.6) {
        this.vx *= Math.exp(-6 * dt);
        this.vz *= Math.exp(-6 * dt);
        this.yawRate *= Math.exp(-6 * dt);
      }
    }
    this.yawRate = clamp(this.yawRate, -2.6, 2.6);

    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.heading = wrapAngle(this.heading + this.yawRate * dt);

    // --- wheels ----------------------------------------------------------------
    const roll = (this.forwardSpeed / spec.wheelRadius) * dt;
    this.wheelSpin += roll;

    this.#updateGroundPose(dt);
    this.#updateBody(dt);

    // --- nitro meter -------------------------------------------------------------
    const drifting = Math.abs(this.bodySlip) > 0.12 && speed > 14 && rumble === 'asphalt';
    if (this.nitroActive) this.nitro = Math.max(0, this.nitro - 0.27 * dt);
    else {
      let gain = 0.012;
      if (speed > 33 && rumble === 'asphalt' && this.collisionCooldown <= 0) gain += 0.038;
      if (drifting && this.collisionCooldown <= 0) gain += 0.11;
      this.nitro = Math.min(1, this.nitro + gain * dt);
    }
    this.collisionCooldown = Math.max(0, this.collisionCooldown - dt);

    const latSlip = Math.max(this.slipF, this.slipR);
    const skid = smoothstep(0.11, 0.3, latSlip) * smoothstep(5, 14, speed);
    const lock = this.brake > 0.8 && speed > 12 ? 0.35 : 0;
    const spinW = this.throttle > 0.9 && speed < 9 && this.gear === 0 ? 0.4 : 0;
    this.slip = this.airborne ? 0 : Math.max(skid, lock, spinW);

    this.#recovery(dt);
  }

  #updateGroundPose(dt) {
    const spec = this.spec, world = this.world;
    const fx = Math.sin(this.heading), fz = -Math.cos(this.heading);
    const rx = -fz, rz = fx;
    const hint = this.trackIndex;
    const probe = this._probe || (this._probe = {});
    const heights = this._heights || (this._heights = [0, 0, 0, 0]);
    // wheel order: FL, FR, RL, RR
    const offs = [[spec.a, -1], [spec.a, 1], [-spec.b, -1], [-spec.b, 1]];
    for (let i = 0; i < 4; i++) {
      const [along, side] = offs[i];
      const wx = this.x + fx * along + rx * side * spec.track / 2;
      const wz = this.z + fz * along + rz * side * spec.track / 2;
      world.track.project(wx, wz, hint, probe);
      heights[i] = world.groundY(wx, wz, probe.s, probe.d, probe.halfW);
    }
    const front = (heights[0] + heights[1]) / 2, rear = (heights[2] + heights[3]) / 2;
    const L = spec.a + spec.b;
    const ground = rear + (front - rear) * (spec.b / L);
    const pitch = Math.atan2(front - rear, L);
    const roll = Math.atan2((heights[1] + heights[3] - heights[0] - heights[2]) / 2, spec.track);

    if (dt >= 1) {
      this.y = ground; this.vy = 0; this.pitch = pitch; this.roll = roll; this._groundPrev = ground;
      this.wheelDrop.fill(0);
      return;
    }
    const prev = this._groundPrev ?? ground;
    const groundVel = (ground - prev) / dt;
    this._groundPrev = ground;
    const freeY = this.y + this.vy * dt - 0.5 * G * dt * dt;
    if (freeY > ground + 0.07) {
      this.airborne = true;
      this.y = freeY;
      this.vy -= G * dt;
    } else {
      if (this.airborne) {
        this.airborne = false;
        this.events.push({ type: 'land', strength: saturate((groundVel - this.vy) / 6) });
        this.bodyHeaveVel -= Math.min(0.5, Math.abs(this.vy - groundVel) * 0.12);
      }
      this.y = ground;
      this.vy = clamp(groundVel, -12, 12);
    }
    this.pitch = damp(this.pitch, pitch, this.airborne ? 2 : 18, dt);
    this.roll = damp(this.roll, roll, this.airborne ? 2 : 18, dt);
    // suspension travel relative to the chassis plane (keeps tyres on the ground)
    let gap = 0;
    for (let i = 0; i < 4; i++) {
      const [along, side] = offs[i];
      const planeY = this.y + Math.tan(this.pitch) * along + Math.tan(this.roll) * side * spec.track / 2;
      this.wheelDrop[i] = clamp(heights[i] - planeY, -0.05, 0.035);
      gap = Math.max(gap, Math.abs(planeY + this.wheelDrop[i] - heights[i]));
    }
    this.tyreGap = this.airborne ? 0 : gap;
  }

  #updateBody(dt) {
    // sprung-mass roll/pitch/heave from accelerations (visual + cockpit feel)
    const tRoll = clamp(this.ay * 0.0021, -0.036, 0.036);
    const tPitch = clamp(this.ax * 0.0011, -0.016, 0.012);
    const spring = (value, vel, target, k, c) => {
      const nv = vel + (k * (target - value) - c * vel) * dt;
      return [value + nv * dt, nv];
    };
    [this.bodyRoll, this.bodyRollVel] = spring(this.bodyRoll, this.bodyRollVel, tRoll, 90, 13);
    [this.bodyPitch, this.bodyPitchVel] = spring(this.bodyPitch, this.bodyPitchVel, tPitch, 90, 13);
    const rough = this.surfaceRoll === 'asphalt' ? 0.0015 : this.surfaceRoll === 'kerb' ? 0.012 : 0.008;
    const t = (this.wheelSpin * 2.7) % (Math.PI * 2);
    const bump = Math.sin(t * 3.1) * rough * saturate(this.speed / 20);
    [this.bodyHeave, this.bodyHeaveVel] = spring(this.bodyHeave, this.bodyHeaveVel, bump, 260, 20);
    this.bodyHeave = clamp(this.bodyHeave, -0.03, 0.03);
  }

  #recovery(dt) {
    const off = Math.abs(this.d) > this.halfW + 3.6; // beyond every barrier line
    if (!off && !this.airborne && this.speed > 3) this.lastGood = { s: this.s, d: clamp(this.d, -3, 3) };
    this.offTimer = off ? this.offTimer + dt : 0;
    const trying = this.throttle > 0.4 || this.brake > 0.4;
    this.stuckTimer = trying && this.speed < 1.0 ? this.stuckTimer + dt : 0;
    const ground = this.world.groundY(this.x, this.z, this.s, this.d, this.halfW);
    this.sink = ground - this.y;
    const sunk = this.sink > 0.6 || !Number.isFinite(this.x + this.y + this.z);
    if (sunk) this.safetyReset('below-terrain');
    else if (this.offTimer > 3) this.safetyReset('off-track');
    else if (this.stuckTimer > 3) this.safetyReset('stuck');
  }

  safetyReset(reason) {
    const s = this.lastGood.s;
    this.events.push({ type: 'reset', reason, s: this.s, d: this.d });
    this.resetCount++;
    this.place(s, clamp(this.lastGood.d, -2, 2), 0);
  }
}
