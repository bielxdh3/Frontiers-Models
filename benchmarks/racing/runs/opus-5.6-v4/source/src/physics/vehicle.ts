// Six-degree-of-freedom raycast vehicle. All steering comes from lateral tyre force at the front contact patches.
// Body axes: +x right, +y up, +z backwards (forward = -z). Steering input +1 = right.
import { clamp, damp, lerp, sat, smooth } from '../core/math.ts';
import { SURF } from '../world/collider.ts';
import { torqueAt } from './specs.ts';
import type { CarSpec } from './specs.ts';

export interface GroundHit { x: number; y: number; z: number; surf: number } // surface normal + type
export type GroundFn = (x: number, z: number, yTop: number, o: GroundHit) => number;
export interface Controls { throttle: number; brake: number; steer: number; nitro: boolean }

export interface Wheel {
  lx: number; lz: number; ly: number; r: number; front: boolean; left: boolean; // mount, static hub height
  comp: number; load: number; steer: number; spin: number; omega: number; grounded: boolean; surf: number;
  slipA: number; slipX: number; slide: number; cx: number; cy: number; cz: number; nx: number; ny: number; nz: number; airY: number;
}
const GRIP = [1, 0.97, 0.95, 0.58, 0.62, 0.60, 0.8], ROLL = [0.012, 0.016, 0.014, 0.115, 0.06, 0.055, 0.03];
const G = 9.81;

export class Vehicle {
  spec: CarSpec; id: number; wheels: Wheel[] = [];
  px = 0; py = 0; pz = 0; qx = 0; qy = 0; qz = 0; qw = 1; vx = 0; vy = 0; vz = 0; wx = 0; wy = 0; wz = 0;
  /** previous step, for render interpolation */ prev = { px: 0, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1, comp: [0, 0, 0, 0], spin: [0, 0, 0, 0], steer: [0, 0, 0, 0] };
  R = new Float64Array(9); ctl: Controls = { throttle: 0, brake: 0, steer: 0, nitro: false };
  steer = 0; throttle = 0; brake = 0; gear = 1; rpm = 1000; shiftT = 0; shiftFrom = 1; shifts = 0; limiter = 0; nitro = 0.5; nitroOn = false; nitroK = 0; speed = 0; // m/s along the nose
  slipR = 0; slipF = 0; beta = 0; drifting = 0; airT = 0; onRoad = 4; ax = 0; ay = 0; az = 0; frozen = false; powerScale = 1; gripScale = 1; draft = 0; reverse = false; wheelspin = 0; wallContact = 0; lastImpact = 0; /** what the driver has been asking for lately; keeps the gearbox from reacting to a flickering pedal */ demand = 0; private shiftWait = 0;
  private hit: GroundHit = { x: 0, y: 1, z: 0, surf: 0 }; private hit2: GroundHit = { x: 0, y: 1, z: 0, surf: 0 };

  constructor(spec: CarSpec, id: number) {
    this.spec = spec; this.id = id; const L = spec.wheelbase, zf = -L * (1 - spec.frontShare), zr = L * spec.frontShare;
    for (let i = 0; i < 4; i++) { const front = i < 2, left = (i & 1) === 0, r = front ? spec.rF : spec.rR; this.wheels.push({ lx: (left ? -1 : 1) * (front ? spec.trackF : spec.trackR) / 2, lz: front ? zf : zr, ly: r - spec.comH, r, front, left, comp: 0, load: 0, steer: 0, spin: 0, omega: 0, grounded: false, surf: 0, slipA: 0, slipX: 0, slide: 0, cx: 0, cy: 0, cz: 0, nx: 0, ny: 1, nz: 0, airY: 0 }); }
    this.updateR();
  }
  updateR() { const { qx: x, qy: y, qz: z, qw: w, R } = this; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - w * z); R[2] = 2 * (x * z + w * y); R[3] = 2 * (x * y + w * z); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - w * x); R[6] = 2 * (x * z - w * y); R[7] = 2 * (y * z + w * x); R[8] = 1 - 2 * (x * x + y * y); }
  /** Places the car on the ground, nose along `heading` (clockwise from north), wheels resting on the queried surface. */
  place(x: number, z: number, heading: number, ground: GroundFn, yTop: number, speed = 0) {
    const h = this.hit, y = ground(x, z, yTop, h), fx = Math.sin(heading), fz = -Math.cos(heading); let ux = h.x, uy = h.y, uz = h.z; const d = fx * ux + fz * uz; let ax = fx - ux * d, ay = -uy * d, az = fz - uz * d; const l = Math.hypot(ax, ay, az); ax /= l; ay /= l; az /= l; // forward in the surface plane
    const rx = ay * uz - az * uy, ry = az * ux - ax * uz, rz = ax * uy - ay * ux; this.fromBasis(rx, ry, rz, ux, uy, uz, -ax, -ay, -az);
    this.px = x + ux * this.spec.comH; this.py = y + uy * this.spec.comH; this.pz = z + uz * this.spec.comH; this.vx = ax * speed; this.vy = ay * speed; this.vz = az * speed; this.wx = this.wy = this.wz = 0;
    this.steer = 0; this.throttle = 0; this.brake = 0; this.gear = 1; this.shiftT = 0; this.rpm = this.spec.idle; this.nitroOn = false; this.airT = 0; this.reverse = false; this.demand = 0; this.shiftWait = 0; for (const w of this.wheels) { w.comp = 0; w.omega = speed / w.r; w.steer = 0; w.slide = 0; } this.updateR(); if (speed > 5) this.autoGear(speed, true); this.snapshot();
  }
  private fromBasis(a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) { // columns right, up, back
    const m00 = a, m10 = b, m20 = c, m01 = d, m11 = e, m21 = f, m02 = g, m12 = h, m22 = i, t = m00 + m11 + m22; if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); this.qw = 0.25 / s; this.qx = (m21 - m12) * s; this.qy = (m02 - m20) * s; this.qz = (m10 - m01) * s; } else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); this.qw = (m21 - m12) / s; this.qx = 0.25 * s; this.qy = (m01 + m10) / s; this.qz = (m02 + m20) / s; } else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); this.qw = (m02 - m20) / s; this.qx = (m01 + m10) / s; this.qy = 0.25 * s; this.qz = (m12 + m21) / s; } else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); this.qw = (m10 - m01) / s; this.qx = (m02 + m20) / s; this.qy = (m12 + m21) / s; this.qz = 0.25 * s; }
  }
  snapshot() { const p = this.prev; p.px = this.px; p.py = this.py; p.pz = this.pz; p.qx = this.qx; p.qy = this.qy; p.qz = this.qz; p.qw = this.qw; for (let i = 0; i < 4; i++) { p.comp[i] = this.wheels[i].comp; p.spin[i] = this.wheels[i].spin; p.steer[i] = this.wheels[i].steer; } }
  get heading() { return Math.atan2(-this.R[2], this.R[8]); }

  /** Largest road-wheel angle at a given speed: full lock below 60 km/h, progressively calmer above 120 km/h. */
  static maxSteer(v: number) { const k = v * 3.6; return k < 60 ? 0.56 : k < 120 ? lerp(0.56, 0.215, smooth(60, 120, k)) : lerp(0.215, 0.088, sat((k - 120) / 80)); }

  step(dt: number, ground: GroundFn) {
    this.snapshot(); const S = this.spec, R = this.R, c = this.ctl; this.updateR();
    const rx = R[0], ry = R[3], rz = R[6], ux = R[1], uy = R[4], uz = R[7], fx = -R[2], fy = -R[5], fz = -R[8];
    const vF = this.vx * fx + this.vy * fy + this.vz * fz, vR = this.vx * rx + this.vy * ry + this.vz * rz, av = Math.abs(vF); this.speed = vF; const spd = Math.hypot(vF, vR); this.beta = spd > 3 ? Math.atan2(vR, Math.max(av, 0.1)) : 0;
    // --- driver inputs -------------------------------------------------------------------------------
    let thr = this.frozen ? 0 : sat(c.throttle), brk = this.frozen ? 1 : sat(c.brake); if (this.reverse) { if (vF > 0.5 || (thr > 0.05 && brk < 0.05)) { if (vF > -0.6) this.reverse = false; brk = thr; thr = 0; } else { const a = thr; thr = brk; brk = a; } } else if (!this.frozen && brk > 0.1 && thr < 0.05 && vF < 0.8 && vF > -2) { this.reverse = true; }
    this.throttle = damp(this.throttle, thr, thr > this.throttle ? 14 : 22, dt); this.brake = damp(this.brake, brk, 20, dt);
    const lim = Vehicle.maxSteer(av); let want = clamp(c.steer, -1, 1) * lim; // light counter-steer help while the tail is out
    const tail = smooth(0.10, 0.34, Math.abs(this.beta)) * smooth(7, 14, av) * (this.reverse ? 0 : 1); want += clamp(this.beta, -0.6, 0.6) * 0.55 * tail; want = clamp(want, -0.60, 0.60);
    const rate = (Math.abs(want) < Math.abs(this.steer) || want * this.steer < 0 ? 3.6 : 2.5) * lerp(1, 0.62, smooth(22, 50, av)); this.steer += clamp(want - this.steer, -rate * dt * 0.62, rate * dt * 0.62);
    // --- engine and gearbox ----------------------------------------------------------------------------
    let drive = 0; const driven = this.wheels[2], ratio = S.gears[this.gear - 1] * S.final, wheelRpm = Math.abs(vF) / driven.r * 60 / (Math.PI * 2) * ratio;
    const spinUp = 1 + this.wheelspin * 0.35; let target = Math.max(S.idle, wheelRpm * spinUp); if (this.gear === 1 && av < 9) target = Math.max(target, S.idle + this.throttle * 3100 * (1 - av / 9) + this.throttle * 900); if (this.frozen) target = S.idle + sat(c.throttle) * (S.redline * 0.62 - S.idle);
    if (this.shiftT > 0) { this.shiftT -= dt; this.rpm = damp(this.rpm, target, 16, dt); } else { this.rpm = damp(this.rpm, target, this.frozen ? 6 : 28, dt); if (!this.frozen && !this.reverse) this.autoGear(vF, false); } const dm = Math.max(this.throttle, this.brake); this.demand = damp(this.demand, dm, dm > this.demand ? 5 : 1.1, dt); if (this.shiftWait > 0) this.shiftWait -= dt;
    if (this.rpm > S.redline) { this.rpm = S.redline - 60; this.limiter = 0.07; } if (this.limiter > 0) this.limiter -= dt;
    this.nitroOn = !this.frozen && c.nitro && this.nitro > 0.005 && this.throttle > 0.2 && !this.reverse && vF > 3; this.nitroK = damp(this.nitroK, this.nitroOn ? 1 : 0, this.nitroOn ? 9 : 5, dt); if (this.nitroOn) this.nitro = Math.max(0, this.nitro - dt / 4.2);
    const boost = 1 + this.nitroK * lerp(0.21, 0.335, smooth(28, 50, av)); const eng = torqueAt(S, this.rpm) * this.powerScale * boost;
    if (this.reverse) drive = -this.throttle * S.torque[2][1] * S.gears[0] * S.final * 0.45 / driven.r * smooth(-11, -8, vF) ; else if (this.shiftT <= 0 && this.limiter <= 0 && !this.frozen) drive = this.throttle * eng * ratio / driven.r * 0.92; else if (this.shiftT > 0) drive = this.throttle * eng * ratio / driven.r * 0.15;
    const engineBrake = !this.reverse && this.shiftT <= 0 ? (1 - this.throttle) * (260 + 0.055 * this.rpm) * ratio / 10 * smooth(1.5, 6, vF) : 0;
    // --- suspension ------------------------------------------------------------------------------------
    let Fx = 0, Fy = -S.mass * G, Fz = 0, Tx = 0, Ty = 0, Tz = 0; const h = this.hit, h2 = this.hit2, W = this.wheels, NF = S.mass * G * S.frontShare / 2, NR = S.mass * G * (1 - S.frontShare) / 2; let ground4 = 0;
    for (const w of W) {
      const yc = w.ly, cx = this.px + rx * w.lx + ux * yc - fx * w.lz, cy = this.py + ry * w.lx + uy * yc - fy * w.lz, cz = this.pz + rz * w.lx + uz * yc - fz * w.lz, top = cy + 0.45; // hub at static height
      let gy = ground(cx, cz, top, h); const e = w.r * 0.62, sag = w.r - Math.sqrt(w.r * w.r - e * e), ya = ground(cx + fx * e, cz + fz * e, top, h2) - sag, yb = ground(cx - fx * e, cz - fz * e, top, h2) - sag; const step = Math.max(ya, yb); if (step > gy + 0.004) gy = step; // the tyre rolls over edges
      const un = ux * h.x + uy * h.y + uz * h.z, comp = un > 0.3 ? (w.r - (cy - gy) * h.y) / un : -1; w.airY = cy - w.r - gy; w.grounded = comp > -S.droop && un > 0.3; w.nx = h.x; w.ny = h.y; w.nz = h.z; w.surf = h.surf;
      if (!w.grounded) { w.comp = damp(w.comp, -S.droop, 14, dt); w.load = 0; continue; } ground4++;
      const vp = this.velAt(cx - this.px, gy - this.py, cz - this.pz), vn = vp[0] * h.x + vp[1] * h.y + vp[2] * h.z, rateC = -vn / un, k = w.front ? S.kF : S.kR, N0 = w.front ? NF : NR; w.comp = Math.min(comp, S.bump + 0.02);
      let F = N0 + k * comp + (rateC > 0 ? S.dampBump : S.dampRebound) * clamp(rateC, -2.5, 2.5); if (comp > S.bump * 0.75) F += 260000 * (comp - S.bump * 0.75); w.load = clamp(F, 0, N0 * 6.5); w.cx = cx; w.cy = gy; w.cz = cz;
    }
    for (const a of [0, 2]) { const L = W[a], Q = W[a + 1], k = a ? S.arbR : S.arbF, d = (L.comp - Q.comp) * k; if (L.grounded) L.load = Math.max(0, L.load + d); if (Q.grounded) Q.load = Math.max(0, Q.load - d); }
    this.airT = ground4 ? 0 : this.airT + dt; const down = S.down * vF * vF; Fx -= ux * down; Fy -= uy * down; Fz -= uz * down;
    // --- tyres -----------------------------------------------------------------------------------------
    let slideR = 0, slideF = 0, spinK = 0, onR = 0; const cg = this.draft; const brakeF = this.brake * S.brake;
    for (let i = 0; i < 4; i++) {
      const w = W[i], ack = w.front ? this.steer * (1 + 0.10 * (this.steer * w.lx > 0 ? 1 : -1) * Math.abs(this.steer)) : 0; w.steer = ack; if (!w.grounded) { w.slide = 0; w.slipA = 0; w.omega = damp(w.omega, this.speed / w.r + this.throttle * (w.front ? 0 : 12), 3, dt); w.spin += w.omega * dt; continue; }
      const nx = w.nx, ny = w.ny, nz = w.nz, cs = Math.cos(ack), sn = Math.sin(ack); let dx = fx * cs + rx * sn, dy = fy * cs + ry * sn, dz = fz * cs + rz * sn; let k = dx * nx + dy * ny + dz * nz; dx -= nx * k; dy -= ny * k; dz -= nz * k; k = 1 / Math.hypot(dx, dy, dz); dx *= k; dy *= k; dz *= k; const lx = dy * nz - dz * ny, ly = dz * nx - dx * nz, lz = dx * ny - dy * nx; // rolling and lateral axes in the ground plane
      const ax = w.cx - this.px, ay = w.cy - this.py, az = w.cz - this.pz, v = this.velAt(ax, ay, az), vl = v[0] * dx + v[1] * dy + v[2] * dz, vs = v[0] * lx + v[1] * ly + v[2] * lz;
      const N = w.load, N0 = w.front ? NF : NR, mu = S.mu * GRIP[w.surf] * this.gripScale * (1 - 0.055 * clamp(N / N0 - 1, -0.6, 1.8)), cap = mu * N;
      // longitudinal demand, limited by the friction circle
      const share = w.front ? (1 - S.driveRear) / 2 : S.driveRear / 2; let q = drive * share - engineBrake * (share) ; const b = brakeF * (w.front ? S.brakeBias : 1 - S.brakeBias) / 2; if (b > 0) q -= Math.sign(vl) * Math.min(b, cap * 0.985) * sat(Math.abs(vl) * 1.4); q -= Math.sign(vl) * ROLL[w.surf] * N * sat(Math.abs(vl) * 0.7);
      const over = Math.abs(q) / (cap + 1); let X = clamp(q, -cap * 0.97, cap * 0.97); if (over > 1) X *= lerp(1, 0.90, sat((over - 1) * 1.5));
      // lateral force from the slip angle; peak at spec.peak radians, gentle fall-off beyond it
      const sa = Math.atan2(vs, Math.abs(vl) + 1.2), pk = w.front ? S.peakF : S.peakR, u = Math.abs(sa) / pk, curve = u < 1 ? Math.sin(u * Math.PI / 2 * (1 + 0.12 * (1 - u))) : lerp(1, 0.84, smooth(1, 4.2, u)); const side = Math.sqrt(Math.max(cap * cap * 0.10, cap * cap - X * X * (w.front ? 0.80 : 0.86))); let Y = -Math.sign(vs) * side * curve;
      const stop = Math.abs(vs) * (N / G) / dt * 0.55; Y = clamp(Y, -stop, stop); // never more than what cancels the sideways motion
      w.slipA = sa; w.slipX = over; w.slide = sat((Math.abs(sa) / pk - 0.95) * 0.75) * smooth(2.5, 8, Math.hypot(vl, vs)) + sat((over - 1) * 0.8) * (q > 0 ? 0.8 : 0.5); if (!w.front) { slideR = Math.max(slideR, w.slide); if (q > 0) spinK = Math.max(spinK, sat(over - 1)); } else slideF = Math.max(slideF, w.slide); if (w.surf <= SURF.stone) onR++;
      const om = vl / w.r * (1 + (q > 0 ? sat(over - 1) * 0.9 : -sat(over - 0.985) * 0.6)); w.omega = damp(w.omega, om, 40, dt); w.spin += w.omega * dt;
      const fxw = dx * X + lx * Y + nx * N, fyw = dy * X + ly * Y + ny * N, fzw = dz * X + lz * Y + nz * N; Fx += fxw; Fy += fyw; Fz += fzw;
      // tyre forces act slightly above the ground (roll centre), the load acts at the patch
      const hx = ax + ux * 0.11, hy = ay + uy * 0.11, hz = az + uz * 0.11; Tx += hy * fzw - hz * fyw; Ty += hz * fxw - hx * fzw; Tz += hx * fyw - hy * fxw;
    }
    this.slipR = slideR; this.slipF = slideF; this.wheelspin = damp(this.wheelspin, spinK, 10, dt); this.onRoad = onR;
    // --- air and assists -------------------------------------------------------------------------------
    const drag = S.drag * (1 - 0.22 * cg) * spd; Fx -= this.vx * drag; Fy -= this.vy * drag * 0.3; Fz -= this.vz * drag;
    const yaw = this.wx * ux + this.wy * uy + this.wz * uz; let assist = 0; if (ground4 > 1) { const slip = smooth(0.13, 0.5, Math.abs(this.beta)) * smooth(6, 14, av); if (yaw * this.beta > 0) assist = -yaw * slip * 5200; assist -= yaw * 2900 * smooth(26, 46, av); } // damps a slide only while it is still growing
    Tx += ux * assist; Ty += uy * assist; Tz += uz * assist; if (uy < 0.93) { const k = 17000 * smooth(0.93, 0.78, uy); Tx -= uz * k + this.wx * 2600; Tz += ux * k - this.wz * 2600; } // righting moment beyond ~21 degrees of tilt: a shunt never ends on the roof
    if (!ground4) { Tx -= this.wx * 900; Ty -= this.wy * 900; Tz -= this.wz * 900; }
    // --- integrate -------------------------------------------------------------------------------------
    const im = 1 / S.mass; this.ax = (Fx * fx + Fy * fy + Fz * fz) * im + G * fy; this.ay = (Fx * rx + Fy * ry + Fz * rz) * im + G * ry; this.vx += Fx * im * dt; this.vy += Fy * im * dt; this.vz += Fz * im * dt;
    const bx = Tx * rx + Ty * ry + Tz * rz, by = Tx * ux + Ty * uy + Tz * uz, bz = -(Tx * fx + Ty * fy + Tz * fz), ox = this.wx * rx + this.wy * ry + this.wz * rz, oy = yaw, oz = -(this.wx * fx + this.wy * fy + this.wz * fz), [Ix, Iy, Iz] = S.inertia;
    const nx = ox + (bx - (Iz - Iy) * oy * oz) / Ix * dt, ny = oy + (by - (Ix - Iz) * oz * ox) / Iy * dt, nz = oz + (bz - (Iy - Ix) * ox * oy) / Iz * dt; this.wx = rx * nx + ux * ny - fx * nz; this.wy = ry * nx + uy * ny - fy * nz; this.wz = rz * nx + uz * ny - fz * nz;
    const wl = Math.hypot(this.wx, this.wy, this.wz); if (wl > 9) { const k = 9 / wl; this.wx *= k; this.wy *= k; this.wz *= k; }
    if (this.frozen || (spd < 0.25 && this.throttle < 0.02 && ground4 === 4)) { this.vx *= 0.8; this.vz *= 0.8; this.wy *= 0.8; }
    this.px += this.vx * dt; this.py += this.vy * dt; this.pz += this.vz * dt; const hq = dt / 2, { qx, qy, qz, qw, wx, wy, wz } = this; let a = qx + hq * (wx * qw + wy * qz - wz * qy), b = qy + hq * (wy * qw + wz * qx - wx * qz), d = qz + hq * (wz * qw + wx * qy - wy * qx), q = qw - hq * (wx * qx + wy * qy + wz * qz); const n = 1 / Math.hypot(a, b, d, q); this.qx = a * n; this.qy = b * n; this.qz = d * n; this.qw = q * n; this.updateR();
    // --- nitro charge: slow while clean and fast, quicker while drifting cleanly -------------------------
    this.drifting = damp(this.drifting, smooth(0.13, 0.28, Math.abs(this.beta)) * smooth(9, 15, av) * (onR >= 3 ? 1 : 0), 6, dt); if (!this.nitroOn && !this.frozen && onR >= 3 && this.wallContact <= 0) this.nitro = Math.min(1, this.nitro + dt * (0.034 * smooth(16, 36, av) + 0.16 * this.drifting)); if (this.wallContact > 0) this.wallContact -= dt;
    // --- body against ground: keeps the shell above the surface after hard landings or roll-overs ----------
    for (let i = 0; i < 8; i++) { const lx = (i & 1 ? 1 : -1) * S.half[0] * 0.9, ly = i & 2 ? S.half[1] * 0.95 : -S.comH + 0.10, lz = (i & 4 ? 1 : -1) * S.half[2] * 0.92, X = this.R[0] * lx + this.R[1] * ly + this.R[2] * lz, Y = this.R[3] * lx + this.R[4] * ly + this.R[5] * lz, Z = this.R[6] * lx + this.R[7] * ly + this.R[8] * lz, gy = ground(this.px + X, this.pz + Z, this.py + 0.7, h2), pen = gy - (this.py + Y); if (pen > 0) this.contact(X, Y, Z, h2.x, h2.y, h2.z, Math.min(pen, 0.4), 0.05, 0.45); }
  }
  private va = [0, 0, 0];
  velAt(x: number, y: number, z: number) { const o = this.va; o[0] = this.vx + this.wy * z - this.wz * y; o[1] = this.vy + this.wz * x - this.wx * z; o[2] = this.vz + this.wx * y - this.wy * x; return o; }
  /** Multiplies a world vector by the inverse inertia tensor. */
  invI(x: number, y: number, z: number) { const R = this.R, I = this.spec.inertia, a = (x * R[0] + y * R[3] + z * R[6]) / I[0], b = (x * R[1] + y * R[4] + z * R[7]) / I[1], c = (x * R[2] + y * R[5] + z * R[8]) / I[2]; return [R[0] * a + R[1] * b + R[2] * c, R[3] * a + R[4] * b + R[5] * c, R[6] * a + R[7] * b + R[8] * c]; }
  impulse(x: number, y: number, z: number, jx: number, jy: number, jz: number) { const im = 1 / this.spec.mass; this.vx += jx * im; this.vy += jy * im; this.vz += jz * im; const t = this.invI(y * jz - z * jy, z * jx - x * jz, x * jy - y * jx); this.wx += t[0]; this.wy += t[1]; this.wz += t[2]; }
  /** Resolves one contact against static geometry. Returns the closing speed. */
  contact(x: number, y: number, z: number, nx: number, ny: number, nz: number, pen: number, rest: number, fric: number) {
    this.px += nx * pen; this.py += ny * pen; this.pz += nz * pen; const v = this.velAt(x, y, z), vx = v[0], vy = v[1], vz = v[2], vn = vx * nx + vy * ny + vz * nz; if (vn >= 0) return 0;
    const rn = this.invI(y * nz - z * ny, z * nx - x * nz, x * ny - y * nx), kn = 1 / this.spec.mass + (rn[1] * z - rn[2] * y) * nx + (rn[2] * x - rn[0] * z) * ny + (rn[0] * y - rn[1] * x) * nz, j = -(1 + rest) * vn / kn; this.impulse(x, y, z, nx * j, ny * j, nz * j);
    let tx = vx - nx * vn, ty = vy - ny * vn, tz = vz - nz * vn; const tl = Math.hypot(tx, ty, tz); if (tl > 0.05) { tx /= tl; ty /= tl; tz /= tl; const jt = Math.min(fric * j, tl * this.spec.mass * 0.4); this.impulse(x, y, z, -tx * jt, -ty * jt, -tz * jt); } return -vn;
  }
  private autoGear(v: number, instant: boolean) {
    const S = this.spec, r = this.wheels[2].r, at = (g: number) => Math.max(0, v) / r * 60 / (Math.PI * 2) * S.gears[g - 1] * S.final; if (instant) { this.gear = 1; while (this.gear < 6 && at(this.gear) > S.redline * 0.86) this.gear++; this.rpm = at(this.gear); return; }
    const up = lerp(0.60, 0.955, this.demand) * S.redline, r0 = at(this.gear); let g = this.gear; if (this.shiftWait > 0 && r0 < S.redline * 0.97 && !(this.brake > 0.4 && this.shiftWait < 0.42)) return; if (r0 > up && g < 6 && this.wheelspin < 0.35) g++; else if (g > 1) { const lo = at(g - 1); if (lo < S.redline * lerp(0.50, 0.78, this.demand)) g--; }
    if (g !== this.gear) { this.shiftFrom = this.gear; this.gear = g; this.shiftT = S.shift; this.shiftWait = 0.62; this.shifts++; }
  }
}
