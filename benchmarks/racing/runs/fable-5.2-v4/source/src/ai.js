// AI: spline-derived racing line, curvature speed profile, pure-pursuit steering, overtaking + avoidance. Same physics as the player.
import { clamp, lerp, smoothstep, wrap } from './util.js';
import { G } from './vehicle.js';

export const DIFFICULTY = { easy: { grip: 0.80, top: 0.86, assert: 0.4, nitro: 0, thr: 0.72 }, normal: { grip: 0.91, top: 0.95, assert: 0.7, nitro: 0.5, thr: 0.88 }, hard: { grip: 1.0, top: 1.0, assert: 1.0, nitro: 1, thr: 1 } };

export function buildRacingLine(T) {
  const N = T.N; const lat = new Float32Array(N); const margin = 1.7; const K = 10;
  const px = new Float32Array(N), pz = new Float32Array(N);
  for (let it = 0; it < 260; it++) {
    for (let i = 0; i < N; i++) { px[i] = T.x[i] + T.rx[i] * lat[i]; pz[i] = T.z[i] + T.rz[i] * lat[i]; }
    for (let i = 0; i < N; i++) { const a = wrap(i - K, N), b = wrap(i + K, N); const mx = (px[a] + px[b]) / 2, mz = (pz[a] + pz[b]) / 2; const d = (mx - px[i]) * T.rx[i] + (mz - pz[i]) * T.rz[i]; const lim = T.hw[i] - margin - (T.sidewalk[0][i] ? 0.3 : 0); lat[i] = clamp(lat[i] + d * 0.5, -lim, lim); }
  }
  // smooth
  for (let p = 0; p < 3; p++) { const c = Float32Array.from(lat); for (let i = 0; i < N; i++) { let s = 0; for (let k = -4; k <= 4; k++) s += c[wrap(i + k, N)]; lat[i] = s / 9; } }
  const curv = new Float32Array(N);
  for (let i = 0; i < N; i++) { px[i] = T.x[i] + T.rx[i] * lat[i]; pz[i] = T.z[i] + T.rz[i] * lat[i]; }
  for (let i = 0; i < N; i++) { const a = wrap(i - 5, N), b = wrap(i + 5, N); const ax = px[i] - px[a], az = pz[i] - pz[a], bx = px[b] - px[i], bz = pz[b] - pz[i]; const cr = ax * bz - az * bx, dot = ax * bx + az * bz; curv[i] = Math.atan2(cr, dot) / (Math.hypot(ax, az) + Math.hypot(bx, bz)) * 2; }
  for (let p = 0; p < 2; p++) { const c = Float32Array.from(curv); for (let i = 0; i < N; i++) { let s = 0; for (let k = -3; k <= 3; k++) s += c[wrap(i + k, N)]; curv[i] = s / 7; } }
  // rubber intensity for the road shader: braking zones + corners
  const rubber = new Float32Array(N); for (let i = 0; i < N; i++) rubber[i] = clamp(Math.abs(curv[i]) * 55, 0.15, 1);
  for (let p = 0; p < 2; p++) { const c = Float32Array.from(rubber); for (let i = 0; i < N; i++) { let s = 0; for (let k = 0; k <= 40; k += 4) s = Math.max(s, c[wrap(i + k, N)] * (1 - k / 60)); rubber[i] = s; } }
  return { lat, curv, rubber, px, pz };
}
export function speedProfile(T, line, grip = 1, topSpeed = 68) {
  const N = T.N; const v = new Float32Array(N); const mu = 0.71 * grip;
  for (let i = 0; i < N; i++) { const k = Math.abs(line.curv[i]); const df = 1 + 0.0009 * 30 * 30; v[i] = Math.min(topSpeed, Math.sqrt(mu * G * df / Math.max(k, 1e-4))); if (T.zone[i] === 2) v[i] = Math.min(v[i], topSpeed * 0.9); }
  const aB = 10 * grip; for (let p = 0; p < 2; p++) for (let i = N - 1; i >= 0; i--) { const n = wrap(i + 1, N); const lim = Math.sqrt(v[n] * v[n] + 2 * aB * T.ds); if (v[i] > lim) v[i] = lim; }
  return v;
}

export class AIDriver {
  constructor(car, T, line, diffName = 'normal', seed = 1) {
    this.car = car; this.T = T; this.line = line; this.diff = DIFFICULTY[diffName]; const jitter = 1 + (((seed * 9301 + 49297) % 233280) / 233280 - 0.5) * 0.045;
    this.pace = jitter; this.vProfile = speedProfile(T, line, this.diff.grip * jitter, 70 * this.diff.top); this.offset = 0; this.offsetTarget = 0; this.blocked = 0; this.stuckT = 0; this.reverseT = 0; this.launch = 0.9 + ((seed * 7919) % 100) / 500;
  }
  update(dt, cars, raceOn) {
    const car = this.car, T = this.T, N = T.N, line = this.line; const inp = car.input; const sp = car.speed; const i0 = car.hint < 0 ? 0 : car.hint;
    if (!raceOn) { inp.throttle = 0; inp.brake = 1; inp.steer = 0; inp.nitro = false; return; }
    // ---- traffic: find the nearest car ahead on a similar line
    let ahead = null, aheadGap = 1e9; let sideBlockL = false, sideBlockR = false; let sideL = -1e9, sideR = 1e9, sideAhead = false;
    for (const o of cars) { if (o === car) continue; let ds = wrap(o.fi - car.fi + N / 2, N) - N / 2; const dl = o.lat - car.lat;
      if (ds > 0 && ds < 38 && Math.abs(dl) < 2.3 && ds < aheadGap) { ahead = o; aheadGap = ds; }
      if (Math.abs(ds) < 6.5) { if (dl < 0 && dl > -4.2) { sideBlockL = true; sideL = Math.max(sideL, o.lat); if (ds > 0) sideAhead = true; } if (dl > 0 && dl < 4.2) { sideBlockR = true; sideR = Math.min(sideR, o.lat); if (ds > 0) sideAhead = true; } } }
    const hw = T.hw[i0]; const base = line.lat[i0];
    if (ahead && ahead.speed < sp + 4) {
      const closing = sp - ahead.speed; const want = closing > -1.5 || aheadGap < 10;
      if (want) { // pick the side with more room
        const roomL = (ahead.lat) - (-hw + 1.5), roomR = (hw - 1.5) - ahead.lat; let dir = roomR > roomL ? 1 : -1; if (dir > 0 && sideBlockR) dir = -1; else if (dir < 0 && sideBlockL) dir = 1;
        const tgt = clamp(ahead.lat + dir * 2.9, -hw + 1.4, hw - 1.4); this.offsetTarget = tgt - base; this.blocked = Math.abs(tgt - ahead.lat) < 2.3 ? 1 : 0;
      }
    } else { this.offsetTarget *= Math.exp(-dt * 0.8); this.blocked = 0; }
    // keep away from a car alongside
    if (sideBlockL && !sideBlockR) this.offsetTarget = Math.max(this.offsetTarget, 0.6); if (sideBlockR && !sideBlockL) this.offsetTarget = Math.min(this.offsetTarget, -0.6);
    const rate = 2.2 * (0.6 + 0.6 * this.diff.assert); this.offset += clamp(this.offsetTarget - this.offset, -rate * dt, rate * dt);
    // ---- steering: pure pursuit on the (offset) racing line
    const look = 7 + sp * 0.42; const li = wrap(Math.round(car.fi + look / T.ds), N); const lim = T.hw[li] - 1.35;
    let tl = clamp(line.lat[li] + this.offset, -lim, lim); this.squeezed = false;
    // a car alongside owns its strip: keep 2.7 m between centres, never leave the asphalt to do it
    if (sideBlockL) tl = Math.max(tl, sideL + 2.7); if (sideBlockR) tl = Math.min(tl, sideR - 2.7); tl = clamp(tl, -lim, lim); if ((sideBlockL && tl - sideL < 2.3) || (sideBlockR && sideR - tl < 2.3)) this.squeezed = true; const tx = T.x[li] + T.rx[li] * tl, tz = T.z[li] + T.rz[li] * tl;
    const dx = tx - car.p[0], dz = tz - car.p[2]; const R = car.R; const lf = dx * R[6] + dz * R[8], ll = dx * R[0] + dz * R[2]; // forward / left components
    const ang = Math.atan2(ll, Math.max(1, lf)); // + = target to the left
    const lock = car.spec.steerMax * lerp(1, 0.2, smoothstep(55, 185, sp * 3.6));
    const wheelbase = car.spec.zf - car.spec.zr; const desired = Math.atan(2 * wheelbase * Math.sin(ang) / Math.max(4, Math.hypot(lf, ll)));
    inp.steer = clamp(-desired / lock * 1.15, -1, 1);
    // ---- speed control: look ahead along the profile
    let vt = 1e9; const span = Math.round(clamp(sp * 0.9, 8, 60)); for (let k = 0; k <= span; k += 3) { const j = wrap(i0 + k, N); const allow = Math.sqrt(this.vProfile[j] * this.vProfile[j] + 2 * 9.5 * this.diff.grip * k * T.ds); if (allow < vt) vt = allow; }
    if (Math.abs(this.offset) > 0.8) vt *= 0.985;
    if (this.squeezed && sideAhead) vt = Math.min(vt, sp - 1.5); // no room: the car behind yields
    if (ahead && this.blocked && aheadGap < 9 + sp * 0.25) vt = Math.min(vt, ahead.speed - 0.5 + (aheadGap - 6) * 0.4);
    const err = vt - sp;
    if (err > 0.5) { inp.throttle = clamp(0.35 + err * 0.25, 0, 1); inp.brake = 0; }
    else if (err < -1.2) { inp.throttle = 0; inp.brake = clamp(-err * 0.22, 0, 1); }
    else { inp.throttle = 0.3; inp.brake = 0; }
    // traction sanity: ease off when sliding
    if (car.driftAmt > 0.5 && sp > 10) inp.throttle *= 0.6;
    inp.throttle = Math.min(inp.throttle, this.diff.thr); // driver commitment (same car, less throttle on lower difficulties)
    if (car.time < this.launch) inp.throttle = Math.min(inp.throttle, 0.0 + car.time / this.launch * 0.6); // human-like reaction at the start
    // nitro on straights
    inp.nitro = this.diff.nitro > 0 && car.nitro > 0.5 + (1 - this.diff.nitro) * 0.4 && Math.abs(line.curv[i0]) < 0.004 && err > 4 && sp > 25 || (inp.nitro && car.nitro > 0.05 && err > 2 && Math.abs(line.curv[i0]) < 0.006);
    // ---- unstick: reverse briefly if pinned against something
    if (sp < 1.0 && car.time > 3) this.stuckT += dt; else this.stuckT = Math.max(0, this.stuckT - dt * 2);
    if (this.stuckT > 1.2) { this.reverseT = 1.1; this.stuckT = 0; }
    if (this.reverseT > 0) { this.reverseT -= dt; inp.throttle = 0; inp.brake = 1; inp.steer = -inp.steer; inp.nitro = false; }
  }
}
