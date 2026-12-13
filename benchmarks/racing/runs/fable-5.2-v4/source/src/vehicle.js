// Vehicle dynamics: rigid body + 4 suspension raycasts + slip-based tire forces (front-axle steering, RWD).
// Player and AI use this exact class. Pure module (no three.js) so Node tests can run it headless.
import { clamp, lerp, smoothstep, wrap } from './util.js';
import { WALL, WALL_HEIGHT } from './track.js';

export const PHYS_HZ = 120, DT = 1 / PHYS_HZ, G = 9.81;
export const SURF = {
  asphalt: { mu: 1.40, drag: 0.0, id: 0 }, kerb: { mu: 1.28, drag: 0.02, id: 1 }, sand: { mu: 0.78, drag: 1.1, id: 2 }, dirt: { mu: 1.0, drag: 0.35, id: 3 }, grass: { mu: 0.82, drag: 0.7, id: 4 }, water: { mu: 0.5, drag: 6.0, id: 5 },
};
export const CAR_SPECS = {
  gt: { // low mid-engined GT coupe: sharper, higher revving
    name: 'Vento GT', mass: 1280, zf: 1.32, zr: -1.36, halfTrackF: 0.82, halfTrackR: 0.83, radius: 0.335, mountY: -0.06, restLen: 0.24, k: 34000, c: 3900, cgRaise: 0.30,
    half: [0.95, 0.52, 2.2], inertia: [1700, 2000, 520], gears: [3.25, 2.18, 1.6, 1.25, 1.02, 0.8], final: 3.72, idle: 1100, maxRpm: 8200, peakTorque: 264, drag: 0.46, downforce: 0.95, brakeForce: 17500, steerMax: 0.56, driveSplitRear: 1.0,
    torque: (r) => { const x = r / 8200; return 0.62 + 0.62 * x - 0.48 * x * x * x * x - 0.1 * Math.max(0, x - 0.86) * 6; },
  },
  hatch: { // widebody sports hatch: torquier, a little softer and more playful
    name: 'Brava RS', mass: 1340, zf: 1.24, zr: -1.3, halfTrackF: 0.84, halfTrackR: 0.84, radius: 0.33, mountY: -0.04, restLen: 0.25, k: 33000, c: 3700, cgRaise: 0.27,
    half: [0.96, 0.6, 2.08], inertia: [1750, 2050, 560], gears: [3.4, 2.1, 1.5, 1.16, 0.95, 0.8], final: 3.9, idle: 950, maxRpm: 7200, peakTorque: 280, drag: 0.50, downforce: 0.8, brakeForce: 17500, steerMax: 0.58, driveSplitRear: 1.0,
    torque: (r) => { const x = r / 7200; return 0.72 + 0.5 * x - 0.5 * x * x * x - 0.1 * Math.max(0, x - 0.86) * 6; },
  },
};
const pacejka = (a) => { const B = 8.2, C = 1.45; const s = Math.sin(C * Math.atan(B * a)); return s; }; // peak ~ 7.5 deg, gentle fall-off -> recoverable slides

export class Vehicle {
  constructor(spec, world, id = 0) {
    this.spec = spec; this.world = world; this.id = id; this.T = world.T;
    this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.w = [0, 0, 0];
    this.pp = [0, 0, 0]; this.pq = [0, 0, 0, 1]; // previous state for render interpolation
    this.R = new Float64Array(9); // columns: left(X), up(Y), fwd(Z)
    this.wheels = []; const s = spec;
    for (const [x, z, front] of [[s.halfTrackF, s.zf, 1], [-s.halfTrackF, s.zf, 1], [s.halfTrackR, s.zr, 0], [-s.halfTrackR, s.zr, 0]])
      this.wheels.push({ x, z, front, comp: 0, pcomp: 0, contact: false, spin: 0, slipLat: 0, slipLong: 0, surface: 'asphalt', fz: 0, hint: -1, steer: 0, vLong: 0, gy: 0 });
    this.input = { throttle: 0, brake: 0, steer: 0, nitro: false };
    this.steer = 0; this.gear = 1; this.rpm = spec.idle; this.shiftT = 0; this.reverse = false; this.throttleOut = 0; this.limiter = false;
    this.nitro = 0.6; this.nitroActive = false; this.speed = 0; this.hint = -1; this.fi = 0; this.lat = 0; this.onRoad = true;
    this.offTime = 0; this.flipTime = 0; this.stuckTime = 0; this.lastValidFi = 0; this.events = []; this.resets = []; this.impact = 0; this.scrape = 0; this.airtime = 0; this.shiftEvent = 0; this.driftAmt = 0;
    this.gripMul = 1; this.powerMul = 1; this.frozen = false; this.time = 0; this.contactCount = 0;
  }
  updateR() { const [x, y, z, w] = this.q, R = this.R; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y + z * w); R[2] = 2 * (x * z - y * w); R[3] = 2 * (x * y - z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z + x * w); R[6] = 2 * (x * z + y * w); R[7] = 2 * (y * z - x * w); R[8] = 1 - 2 * (x * x + y * y); }
  get yaw() { return Math.atan2(this.R[6], this.R[8]); }
  // place on the road surface by raycast (never a hard-coded height)
  place(fi, lat = 0, speed = 0) {
    const T = this.T, s = this.spec; const pos = T.pos(fi, lat); const yaw = T.heading(fi);
    const g = this.world.groundAt(pos.x, pos.z, Math.round(fi));
    const sag = s.mass * G / (4 * s.k); const cgH = s.radius + s.restLen - sag - s.mountY;
    this.p[0] = pos.x; this.p[1] = g.y + cgH; this.p[2] = pos.z;
    // orientation: yaw + align to road normal (grade/bank)
    const h = yaw / 2; let q = [0, Math.sin(h), 0, Math.cos(h)];
    const n = [g.nx, g.ny, g.nz]; const ax = [n[2], 0, -n[0]]; const al = Math.hypot(ax[0], ax[2]); // axis = up x n
    if (al > 1e-5) { const ang = Math.asin(clamp(al, -1, 1)); const sh = Math.sin(ang / 2) / al; const t = [ax[0] * sh, 0, ax[2] * sh, Math.cos(ang / 2)]; q = qmul(t, q); }
    this.q = q; this.updateR(); const R = this.R;
    this.v[0] = R[6] * speed; this.v[1] = R[7] * speed; this.v[2] = R[8] * speed; this.w[0] = this.w[1] = this.w[2] = 0;
    this.hint = Math.round(fi) % T.N; this.fi = fi; this.lat = lat; this.steer = 0; this.offTime = 0; this.flipTime = 0; this.stuckTime = 0; this.gear = 1; this.rpm = s.idle; this.reverse = false;
    for (const w of this.wheels) { w.comp = sag; w.pcomp = sag; w.hint = this.hint; w.slipLat = w.slipLong = 0; }
    this.pp = this.p.slice(); this.pq = this.q.slice(); this.lastValidFi = fi;
  }
  safetyReset(reason) {
    const T = this.T; this.resets.push({ t: this.time, reason, x: this.p[0], y: this.p[1], z: this.p[2] });
    this.place(this.lastValidFi, clamp(this.lastValidLat || 0, -2, 2), 8);
  }
  step(dt) {
    const s = this.spec, T = this.T, W = this.world, R = this.R, p = this.p, v = this.v, w = this.w, inp = this.input; this.time += dt;
    this.pp[0] = p[0]; this.pp[1] = p[1]; this.pp[2] = p[2]; this.pq[0] = this.q[0]; this.pq[1] = this.q[1]; this.pq[2] = this.q[2]; this.pq[3] = this.q[3];
    if (this.frozen) { return; }
    this.updateR();
    const lx = R[0], ly = R[1], lz = R[2], ux = R[3], uy = R[4], uz = R[5], fx = R[6], fy = R[7], fz = R[8];
    const vLongBody = v[0] * fx + v[1] * fy + v[2] * fz; const speed = Math.hypot(v[0], v[1], v[2]); this.speed = speed; const kmh = speed * 3.6;
    // ---- steering: speed-sensitive lock + rate (front axle only)
    const lock = s.steerMax * lerp(1, 0.2, smoothstep(55, 185, kmh)); const target = -clamp(inp.steer, -1, 1) * lock; // input: +1 = steer right; internal angle: + = left
    const rate = lerp(2.6, 1.15, smoothstep(40, 180, kmh)) * (Math.abs(target) < Math.abs(this.steer) ? 1.6 : 1);
    this.steer += clamp(target - this.steer, -rate * dt, rate * dt);
    // ---- drivetrain
    let throttle = clamp(inp.throttle, 0, 1), brake = clamp(inp.brake, 0, 1);
    if (this.hold) { throttle = 0; brake = 1; this.reverse = false; this.revHold = 0; }
    else if (!this.reverse && brake > 0.1 && vLongBody < 0.4 && throttle < 0.1) { this.revHold = (this.revHold || 0) + dt; if (this.revHold > 0.25) this.reverse = true; } else this.revHold = 0;
    if (this.reverse) { if (throttle > 0.1 && brake < 0.1 && vLongBody > -1.5) this.reverse = false; else { const t = throttle; throttle = brake; brake = t; } }
    const ratio = this.reverse ? -3.1 : s.gears[this.gear - 1]; const wheelRps = vLongBody / s.radius; let rpm = Math.abs(wheelRps * ratio * s.final) * 60 / (2 * Math.PI);
    // clutch slip at launch
    const launch = lerp(s.idle + 2600 * throttle, s.idle, smoothstep(2, 9, Math.abs(vLongBody))); rpm = Math.max(rpm, launch);
    this.shiftEvent = 0;
    if (!this.reverse) {
      if (this.shiftT <= 0) {
        if (rpm > s.maxRpm * 0.955 && this.gear < s.gears.length && throttle > 0.3) { this.gear++; this.shiftT = 0.16; this.shiftEvent = 1; }
        else if (this.gear > 1) { const lowRpm = Math.abs(wheelRps * s.gears[this.gear - 2] * s.final) * 60 / (2 * Math.PI); if (lowRpm < s.maxRpm * (throttle > 0.7 ? 0.80 : 0.62)) { this.gear--; this.shiftT = 0.12; this.shiftEvent = -1; } }
      }
    }
    this.limiter = rpm >= s.maxRpm; rpm = Math.min(rpm, s.maxRpm + 60);
    this.rpm += (rpm - this.rpm) * Math.min(1, dt * (this.shiftT > 0 ? 14 : 22));
    this.shiftT -= dt;
    // nitro: drains while held, recharges with clean fast driving and faster while drifting
    const wantN = inp.nitro && this.nitro > 0.02 && throttle > 0.2 && !this.reverse;
    this.nitroActive = wantN && (this.nitroActive || this.nitro > 0.12);
    if (this.nitroActive) this.nitro = Math.max(0, this.nitro - dt / 3.2);
    else { const clean = this.onRoad && kmh > 90 ? 1 : 0; this.nitro = Math.min(1, this.nitro + dt * (0.022 * clean + 0.11 * this.driftAmt * (this.onRoad ? 1 : 0))); }
    const boost = this.nitroActive ? lerp(1.17, 1.245, smoothstep(110, 170, kmh)) : 1.0;
    let driveF = 0;
    if (this.shiftT <= 0 && !this.limiter) driveF = s.peakTorque * s.torque(this.rpm) * throttle * ratio * s.final * 0.9 / s.radius * boost * this.powerMul;
    else if (this.limiter) driveF = 0;
    const engBrake = (1 - throttle) * 0.055 * s.mass * G * Math.sign(vLongBody) * smoothstep(0.5, 4, Math.abs(vLongBody)) * (this.rpm / s.maxRpm);
    this.throttleOut = throttle;
    // ---- forces
    let Fx = 0, Fy = -s.mass * G, Fz = 0, Tx = 0, Ty = 0, Tz = 0; let contacts = 0, onRoadCount = 0, slipSum = 0, dragSurf = 0;
    const cs = Math.cos(this.steer), sn = Math.sin(this.steer);
    for (let i = 0; i < 4; i++) {
      const wh = this.wheels[i];
      const mx = p[0] + lx * wh.x + ux * s.mountY + fx * wh.z, my = p[1] + ly * wh.x + uy * s.mountY + fy * wh.z, mz = p[2] + lz * wh.x + uz * s.mountY + fz * wh.z;
      const g = W.groundAt(mx, mz, wh.hint >= 0 ? wh.hint : this.hint); if (g.i >= 0) wh.hint = g.i; wh.gy = g.y;
      const dist = (my - g.y) * (uy > 0.2 ? 1 / uy : 5) * g.ny; // distance along the suspension axis
      let comp = s.restLen + s.radius - dist; wh.pcomp = wh.comp;
      if (comp <= 0) { wh.contact = false; wh.comp = 0; wh.fz = 0; wh.slipLat *= 0.9; wh.slipLong *= 0.9; wh.spin += wh.vLong / s.radius * dt; continue; }
      const maxC = s.restLen + 0.02; let fzN = 0;
      if (comp > maxC) { fzN += (comp - maxC) * s.k * 9; comp = Math.min(comp, maxC + 0.12); } // bump stop
      wh.comp = comp; const cv = (comp - wh.pcomp) / dt; fzN += s.k * comp + s.c * cv; fzN = clamp(fzN, 0, s.mass * G * 2.2);
      wh.contact = true; contacts++; wh.fz = fzN; wh.surface = g.surface; if (g.onRoad) onRoadCount++;
      const nx = g.nx, ny = g.ny, nz = g.nz; const surf = SURF[g.surface] || SURF.asphalt; dragSurf += surf.drag;
      // contact point + velocity there
      const cx = mx - p[0], cy = g.y - p[1], cz = mz - p[2]; if (!wh.wp) wh.wp = [0, 0, 0]; wh.wp[0] = mx; wh.wp[1] = g.y; wh.wp[2] = mz;
      const vx = v[0] + w[1] * cz - w[2] * cy, vy = v[1] + w[2] * cx - w[0] * cz, vz = v[2] + w[0] * cy - w[1] * cx;
      // wheel heading (steered at the front axle), projected on the ground plane
      let hx = fx, hy = fy, hz = fz; if (wh.front) { hx = fx * cs + lx * sn; hy = fy * cs + ly * sn; hz = fz * cs + lz * sn; }
      let d = hx * nx + hy * ny + hz * nz; hx -= nx * d; hy -= ny * d; hz -= nz * d; let l = Math.hypot(hx, hy, hz) || 1; hx /= l; hy /= l; hz /= l;
      const sx = ny * hz - nz * hy, sy = nz * hx - nx * hz, sz = nx * hy - ny * hx; // side (left) = n x h
      const vLong = vx * hx + vy * hy + vz * hz, vLat = vx * sx + vy * sy + vz * sz; wh.vLong = vLong;
      const mu = surf.mu * this.gripMul * (1 + 0.00002 * 0) * (1.06 - 0.06 * fzN / (s.mass * G / 4)); const fMax = mu * fzN;
      // longitudinal
      let fLong = 0; if (!wh.front) fLong += driveF * 0.5; fLong -= engBrake * (wh.front ? 0 : 0.5);
      const bf = brake * s.brakeForce * (wh.front ? 0.31 : 0.19); fLong -= bf * clamp(vLong / 0.6, -1, 1);
      fLong -= vLong * (5 + surf.drag * 260); // rolling resistance + soft-surface drag
      // lateral (slip angle)
      const alpha = Math.atan2(vLat, Math.max(Math.abs(vLong), 2.5)); let fLat = -fMax * pacejka(alpha);
      if (speed < 2.5) fLat = clamp(-vLat * s.mass * 2.2, -fMax, fMax) * 0.5; // low-speed damping, no oscillation
      // friction ellipse
      const lim = fMax; const useL = clamp(fLong / (lim * 1.05 + 1), -1, 1); fLat *= Math.sqrt(Math.max(0.12, 1 - useL * useL * 0.9));
      const over = Math.abs(fLong) - lim; wh.slipLong = over > 0 ? clamp(over / (lim + 1), 0, 1.5) : 0; if (over > 0) fLong = Math.sign(fLong) * lim;
      wh.slipLat = clamp((Math.abs(alpha) - 0.12) * 4.5, 0, 1.5) * smoothstep(4, 9, speed); slipSum += wh.slipLat;
      wh.spin += (vLong / s.radius + (wh.front ? 0 : wh.slipLong * 30 * Math.sign(fLong))) * dt;
      const tfx = nx * fzN + hx * fLong + sx * fLat, tfy = ny * fzN + hy * fLong + sy * fLat, tfz = nz * fzN + hz * fLong + sz * fLat;
      Fx += tfx; Fy += tfy; Fz += tfz;
      // apply slightly above the contact patch (limits body roll like anti-roll bars)
      const ax = cx + ux * s.cgRaise, ay = cy + uy * s.cgRaise, az = cz + uz * s.cgRaise;
      Tx += ay * tfz - az * tfy; Ty += az * tfx - ax * tfz; Tz += ax * tfy - ay * tfx;
    }
    this.contactCount = contacts; this.airtime = contacts === 0 ? this.airtime + dt : 0;
    // aero drag + downforce (nitro extends top speed)
    const cd = s.drag; Fx -= v[0] * speed * cd; Fy -= v[1] * speed * cd; Fz -= v[2] * speed * cd;
    const df = s.downforce * speed * speed * (contacts > 0 ? 1 : 0.2); Fx -= ux * df; Fy -= uy * df; Fz -= uz * df;
    // gentle self-stabilising yaw damping while sliding (keeps drifts recoverable)
    const yawRate = w[0] * ux + w[1] * uy + w[2] * uz; const slide = clamp(slipSum / 4, 0, 1); this.driftAmt += ((slide > 0.25 && speed > 12 ? 1 : 0) - this.driftAmt) * Math.min(1, dt * 3);
    const yd = -yawRate * s.inertia[1] * (0.35 + 2.4 * slide) * (contacts > 1 ? 1 : 0.1); Tx += ux * yd; Ty += uy * yd; Tz += uz * yd;
    // integrate linear
    v[0] += Fx / s.mass * dt; v[1] += Fy / s.mass * dt; v[2] += Fz / s.mass * dt;
    // integrate angular in body frame
    let tbx = Tx * lx + Ty * ly + Tz * lz, tby = Tx * ux + Ty * uy + Tz * uz, tbz = Tx * fx + Ty * fy + Tz * fz;
    let wbx = w[0] * lx + w[1] * ly + w[2] * lz, wby = w[0] * ux + w[1] * uy + w[2] * uz, wbz = w[0] * fx + w[1] * fy + w[2] * fz;
    const I = s.inertia; wbx += tbx / I[0] * dt; wby += tby / I[1] * dt; wbz += tbz / I[2] * dt;
    const ad = Math.exp(-dt * (contacts > 0 ? 1.4 : 0.3)); wbx *= ad; wbz *= ad; wby *= Math.exp(-dt * 0.25);
    wbx = clamp(wbx, -6, 6); wby = clamp(wby, -5, 5); wbz = clamp(wbz, -6, 6);
    w[0] = lx * wbx + ux * wby + fx * wbz; w[1] = ly * wbx + uy * wby + fy * wbz; w[2] = lz * wbx + uz * wby + fz * wbz;
    p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
    const q = this.q; const hx2 = w[0] * dt * 0.5, hy2 = w[1] * dt * 0.5, hz2 = w[2] * dt * 0.5;
    const qx = q[0] + hx2 * q[3] + hy2 * q[2] - hz2 * q[1], qy = q[1] + hy2 * q[3] + hz2 * q[0] - hx2 * q[2], qz = q[2] + hz2 * q[3] + hx2 * q[1] - hy2 * q[0], qw = q[3] - hx2 * q[0] - hy2 * q[1] - hz2 * q[2];
    const ql = Math.hypot(qx, qy, qz, qw); q[0] = qx / ql; q[1] = qy / ql; q[2] = qz / ql; q[3] = qw / ql; this.updateR();
    // ---- collisions
    this.impact = 0; this.scrape = 0; this.collideWorld(dt);
    // ---- track bookkeeping + safety
    const loc = T.locate(p[0], p[2], this.hint, 60);
    if (loc) { this.hint = loc.i; this.fi = loc.fi; this.lat = loc.lat; }
    this.onRoad = onRoadCount >= 2;
    const gC = W.groundAt(p[0], p[2], this.hint);
    if (this.onRoad && R[4] > 0.7 && loc) { this.lastValidFi = loc.fi; this.lastValidLat = loc.lat; }
    const bottom = p[1] - 0.25;
    if (bottom < gC.y - 0.45 || !isFinite(p[0] + p[1] + p[2]) || p[1] < -3) { this.safetyReset(bottom < gC.y - 0.45 ? 'under-terrain' : 'out-of-world'); return; }
    if (p[0] < W.H.x0 + 10 || p[0] > W.H.x1 - 10 || p[2] < W.H.z0 + 10 || p[2] > W.H.z1 - 10) { this.safetyReset('out-of-world'); return; }
    this.flipTime = R[4] < 0.25 ? this.flipTime + dt : 0; this.offTime = this.onRoad ? 0 : this.offTime + dt;
    this.stuckTime = (speed < 1.2 && (throttle > 0.5 || brake > 0.5) && this.raceActive) ? this.stuckTime + dt : 0;
    if (this.flipTime > 1.5) { this.events.push({ t: this.time, type: 'recover', reason: 'flipped' }); this.place(this.lastValidFi, 0, 6); }
    else if (this.offTime > 3.0) { this.events.push({ t: this.time, type: 'recover', reason: 'off-track' }); this.place(this.lastValidFi, clamp(this.lastValidLat || 0, -2, 2), 8); }
    else if (this.stuckTime > 3.0) { this.events.push({ t: this.time, type: 'recover', reason: 'stuck' }); this.place(this.lastValidFi, 0, 6); }
  }
  collideWorld(dt) {
    const s = this.spec, T = this.T, W = this.world, R = this.R, p = this.p, v = this.v, w = this.w; const hx = s.half[0], hz = s.half[2];
    const lx = R[0], lz = R[2], fx = R[6], fz = R[8]; const invM = 1 / s.mass, Iy = s.inertia[1];
    // 1) track barriers (lateral limits defined along the spline). Corners + mid-sides.
    for (let c = 0; c < 6; c++) {
      const ox = (c % 2 === 0 ? hx : -hx), oz = c < 2 ? hz : (c < 4 ? -hz : 0);
      const rx = lx * ox + fx * oz, rz = lz * ox + fz * oz; const cx = p[0] + rx, cz = p[2] + rz;
      const loc = T.locate(cx, cz, this.hint, 30); if (!loc) continue; const side = loc.lat < 0 ? 0 : 1, i = loc.i; const type = T.wallType[side][i]; if (type === WALL.NONE) continue;
      const lim = T.at(T.wallOff[side], loc.fi); const pen = Math.abs(loc.lat) - lim; if (pen <= 0 || pen > 2.5) continue;
      if (p[1] - 0.3 > T.profileY(loc.fi, loc.lat) + WALL_HEIGHT[type] + 0.6) continue; // flew over (never in practice)
      const sg = side === 0 ? 1 : -1; const nx = T.rx[i] * sg, nz = T.rz[i] * sg; // normal pointing back to the road
      p[0] += nx * pen; p[2] += nz * pen;
      const vcx = v[0] + w[1] * rz, vcz = v[2] - w[1] * rx; const vn = vcx * nx + vcz * nz;
      if (vn < 0) {
        const rn = rz * nx - rx * nz; const denom = invM + rn * rn / Iy; const j = -(1 + 0.18) * vn / denom;
        v[0] += nx * j * invM; v[2] += nz * j * invM; w[1] += rn * j / Iy * 0.7;
        const tx = -nz, tz = nx; const vt = vcx * tx + vcz * tz; const jt = clamp(-vt / denom, -0.22 * j, 0.22 * j); v[0] += tx * jt * invM; v[2] += tz * jt * invM;
        this.impact = Math.max(this.impact, -vn); if (Math.abs(vt) > 3) this.scrape = Math.max(this.scrape, Math.min(1, Math.abs(vt) / 30));
      } else if (Math.abs(v[0] * -nz + v[2] * nx) > 3) this.scrape = Math.max(this.scrape, 0.4);
    }
    // 2) rigid props / buildings (circle + box colliders in a spatial hash)
    const cols = W.queryColliders ? W.queryColliders(p[0], p[2], 6) : null;
    if (cols) for (const col of cols) {
      for (let k = -1; k <= 1; k++) {
        const oz = k * (hz - 0.85); const rx = fx * oz, rz = fz * oz; const cx = p[0] + rx, cz = p[2] + rz; let nx, nz, pen;
        if (col.box) { // oriented box: closest point
          const dx = cx - col.x, dz = cz - col.z; const ux2 = dx * col.c + dz * col.s, vz2 = -dx * col.s + dz * col.c; const qx = clamp(ux2, -col.hx, col.hx), qz = clamp(vz2, -col.hz, col.hz);
          let ex = ux2 - qx, ez = vz2 - qz; let d = Math.hypot(ex, ez);
          if (d < 1e-6) { const px2 = col.hx - Math.abs(ux2), pz2 = col.hz - Math.abs(vz2); if (px2 < pz2) { ex = Math.sign(ux2); ez = 0; pen = px2 + 0.95; } else { ex = 0; ez = Math.sign(vz2); pen = pz2 + 0.95; } d = 1; } else { pen = 0.95 - d; ex /= d; ez /= d; }
          if (pen <= 0) continue; nx = ex * col.c - ez * col.s; nz = ex * col.s + ez * col.c;
        } else { const dx = cx - col.x, dz = cz - col.z; const d = Math.hypot(dx, dz); pen = col.r + 0.95 - d; if (pen <= 0) continue; nx = dx / (d || 1); nz = dz / (d || 1); }
        if (col.top !== undefined && p[1] - 0.4 > col.top) continue;
        p[0] += nx * pen; p[2] += nz * pen; const vcx = v[0] + w[1] * rz, vcz = v[2] - w[1] * rx; const vn = vcx * nx + vcz * nz;
        if (vn < 0) { const rn = rz * nx - rx * nz; const denom = invM + rn * rn / Iy; const j = -(1.2) * vn / denom; v[0] += nx * j * invM; v[2] += nz * j * invM; w[1] += rn * j / Iy * 0.7; this.impact = Math.max(this.impact, -vn); }
      }
    }
    // 3) chassis floor never goes below the surface
    for (let c = 0; c < 4; c++) {
      const ox = (c % 2 === 0 ? hx * 0.8 : -hx * 0.8), oz = c < 2 ? hz * 0.9 : -hz * 0.9; const by = -0.22;
      const cx = p[0] + R[0] * ox + R[3] * by + R[6] * oz, cy = p[1] + R[1] * ox + R[4] * by + R[7] * oz, cz = p[2] + R[2] * ox + R[5] * by + R[8] * oz;
      const g = W.groundAt(cx, cz, this.hint); const pen = g.y + 0.03 - cy;
      if (pen > 0) { p[1] += pen * 0.6; const vn = v[0] * g.nx + v[1] * g.ny + v[2] * g.nz; if (vn < 0) { v[0] -= g.nx * vn; v[1] -= g.ny * vn; v[2] -= g.nz * vn; }
        // righting torque so the body does not dig in
        const rx = cx - p[0], ry = cy - p[1], rz = cz - p[2]; const f = pen * 9000 * dt; w[0] += (ry * g.nz - rz * g.ny) * f / s.inertia[0]; w[2] += (rx * g.ny - ry * g.nx) * f / s.inertia[2]; }
    }
  }
}

// car vs car: three circles per car, equal-mass impulses
export function collideCars(cars) {
  for (let a = 0; a < cars.length; a++) for (let b = a + 1; b < cars.length; b++) {
    const A = cars[a], B = cars[b]; const dx0 = A.p[0] - B.p[0], dz0 = A.p[2] - B.p[2]; if (dx0 * dx0 + dz0 * dz0 > 36 || Math.abs(A.p[1] - B.p[1]) > 2) continue;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const oa = i * (A.spec.half[2] - 0.9), ob = j * (B.spec.half[2] - 0.9);
      const rax = A.R[6] * oa, raz = A.R[8] * oa, rbx = B.R[6] * ob, rbz = B.R[8] * ob;
      const dx = A.p[0] + rax - B.p[0] - rbx, dz = A.p[2] + raz - B.p[2] - rbz; const d = Math.hypot(dx, dz); const pen = 1.86 - d; if (pen <= 0) continue;
      const nx = dx / (d || 1), nz = dz / (d || 1); A.p[0] += nx * pen * 0.5; A.p[2] += nz * pen * 0.5; B.p[0] -= nx * pen * 0.5; B.p[2] -= nz * pen * 0.5;
      const vax = A.v[0] + A.w[1] * raz, vaz = A.v[2] - A.w[1] * rax, vbx = B.v[0] + B.w[1] * rbz, vbz = B.v[2] - B.w[1] * rbx; const vn = (vax - vbx) * nx + (vaz - vbz) * nz;
      if (vn < 0) { const rna = raz * nx - rax * nz, rnb = rbz * nx - rbx * nz; const denom = 1 / A.spec.mass + 1 / B.spec.mass + rna * rna / A.spec.inertia[1] + rnb * rnb / B.spec.inertia[1]; const jn = -(1.25) * vn / denom;
        A.v[0] += nx * jn / A.spec.mass; A.v[2] += nz * jn / A.spec.mass; B.v[0] -= nx * jn / B.spec.mass; B.v[2] -= nz * jn / B.spec.mass; A.w[1] += rna * jn / A.spec.inertia[1] * 0.5; B.w[1] -= rnb * jn / B.spec.inertia[1] * 0.5;
        A.impact = Math.max(A.impact, -vn * 0.7); B.impact = Math.max(B.impact, -vn * 0.7); A.hitCar = B.hitCar = true; }
    }
  }
}
function qmul(a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; }
