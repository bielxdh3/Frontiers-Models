// Handling measurements on a flat asphalt test pad, using the exact vehicle module the game uses (runs in Node and in the browser tests).
import { Vehicle, CAR_SPECS, DT } from './vehicle.js';
function flatWorld() { const T = { N: 1, ds: 1, pos: () => ({ x: 0, y: 0, z: 0 }), heading: () => 0, locate: () => null, nearest: () => null, at: () => 0, profileY: () => 0, bank: [0], grade: [0], tx: [0], tz: [1], rx: [-1], rz: [0], y: [0] }; return { T, H: { x0: -1e7, x1: 1e7, z0: -1e7, z1: 1e7 }, flat: true, groundAt: () => ({ y: 0, nx: 0, ny: 1, nz: 0, surface: 'asphalt', onRoad: true, i: 0 }), queryColliders: () => [] }; }
export function makeCar(model) { const car = new Vehicle(CAR_SPECS[model], flatWorld(), 0); car.place(0, 0, 0); car.raceActive = false; return car; }
function run(car, secs, fn) { const n = Math.round(secs / DT); for (let k = 0; k < n; k++) { Object.assign(car.input, fn(k * DT)); car.step(DT); } }
export function measure(model) {
  const out = { model };
  // straight line: 0-100, top speed without and with nitro, acceleration gain at 100 km/h
  { const car = makeCar(model); let t100 = null; run(car, 60, t => { if (t100 === null && car.speed * 3.6 >= 100) t100 = t; return { throttle: 1, brake: 0, steer: 0, nitro: false }; }); out.zeroTo100 = +t100.toFixed(2); out.topSpeedKmh = +(car.speed * 3.6).toFixed(1);
    car.nitro = 1; let vmax = 0; run(car, 3.1, () => { car.nitro = Math.max(car.nitro, 0.5); vmax = Math.max(vmax, car.speed); return { throttle: 1, brake: 0, steer: 0, nitro: true }; }); run(car, 25, () => { car.nitro = 1; vmax = Math.max(vmax, car.speed); return { throttle: 1, brake: 0, steer: 0, nitro: true }; }); out.topSpeedNitroKmh = +(vmax * 3.6).toFixed(1); out.nitroTopSpeedGainKmh = +(out.topSpeedNitroKmh - out.topSpeedKmh).toFixed(1); }
  { const acc = (nitro) => { const car = makeCar(model); run(car, 30, () => ({ throttle: car.speed * 3.6 < 100 ? 1 : 0, brake: 0, steer: 0, nitro: false })); while (car.speed * 3.6 > 100) (Object.assign(car.input, { throttle: 0, brake: 0.1, steer: 0, nitro: false }), car.step(DT)); car.nitro = 1; const v0 = car.speed; run(car, 1.5, () => ({ throttle: 1, brake: 0, steer: 0, nitro })); return (car.speed - v0) / 1.5; }; const a0 = acc(false), a1 = acc(true); out.accelAt100 = +a0.toFixed(2); out.accelAt100Nitro = +a1.toFixed(2); out.nitroAccelGainPct = +((a1 / a0 - 1) * 100).toFixed(1); }
  // steering sign: input steer = +1 is what the D key produces; clockwise seen from above = heading turning toward the car's right
  { const car = makeCar(model); run(car, 4, () => ({ throttle: 0.6, brake: 0, steer: 0, nitro: false })); const f0 = [car.R[6], car.R[8]], r0 = [-car.R[0], -car.R[2]]; run(car, 1.0, () => ({ throttle: 0.4, brake: 0, steer: 1, nitro: false })); const f1 = [car.R[6], car.R[8]]; const towardRight = f1[0] * r0[0] + f1[1] * r0[1]; out.dKeySteer = { headingTowardRight: +towardRight.toFixed(3), clockwiseFromAbove: towardRight > 0.02, frontWheelAngle: +car.steer.toFixed(3), frontAxleSteers: car.wheels[0].steerable !== false }; }
  // constant-radius corner: hold a circle of radius R with a simple driver, raise speed until the car can no longer stay within 1.5 m
  out.skidpad = {}; for (const R of [30, 35, 40]) { let best = 0; for (let kmh = 50; kmh <= 120; kmh += 2.5) { const car = makeCar(model); const vt = kmh / 3.6; let ok = true, maxDev = 0, integ = 0.2; const cx = -R, cz = 0; // circle centre to the car's right (x east; car starts heading +z; right = -x)
      run(car, 26, t => { const dx = car.p[0] - cx, dz = car.p[2] - cz; const r = Math.hypot(dx, dz); const dev = r - R; if (t > 12) { maxDev = Math.max(maxDev, Math.abs(dev)); if (Math.abs(car.speed - vt) > 1.6) ok = ok && t < 14; }
        // driver: PI on radial error + heading error against the circle tangent (centre on the car's right => clockwise from above)
        const tX = -dz / r, tZ = dx / r; const he = tX * -car.R[0] + tZ * -car.R[2]; integ = Math.max(-1, Math.min(1, integ + (dev * 0.25 + he * 1.2) * DT)); const steer = Math.max(-1, Math.min(1, 0.3 * dev + 2.2 * he + integ));
        const err = vt - car.speed; return { throttle: err > 0 ? Math.min(1, 0.25 + err * 0.5) : 0.1, brake: 0, steer, nitro: false }; });
      if (maxDev < 1.5 && ok && Math.abs(car.speed - vt) < 1.6) best = kmh; else if (best > 0) break; } out.skidpad['R' + R] = best; }
  return out;
}
