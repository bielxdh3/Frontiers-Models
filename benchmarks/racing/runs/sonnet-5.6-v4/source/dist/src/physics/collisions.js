// Barrier and car-to-car collisions. Barriers are checked in track space
// (lateral offset against the barrier line), so no speed can tunnel through.
import { clamp, saturate, wrapAngle } from '../core/math.js';

const RESTITUTION = 0.18;
const WALL_FRICTION = 0.22;

/** Apply impulse (px, pz) at offset (rx, rz) from the centre of mass. */
function impulse(car, rx, rz, px, pz) {
  car.vx += px / car.spec.mass;
  car.vz += pz / car.spec.mass;
  car.yawRate += (rx * pz - rz * px) / car.spec.inertia;
}

function contactPoints(car, out) {
  const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
  const rx = -fz, rz = fx;
  const hl = car.spec.length / 2 - 0.12, hw = car.spec.width / 2;
  const offsets = [[hl, -hw * 0.82], [hl, hw * 0.82], [-hl, -hw * 0.86], [-hl, hw * 0.86], [hl * 0.4, -hw], [hl * 0.4, hw], [-hl * 0.45, -hw], [-hl * 0.45, hw]];
  for (let i = 0; i < offsets.length; i++) {
    const [a, b] = offsets[i];
    const p = out[i] || (out[i] = {});
    p.rx = fx * a + rx * b;
    p.rz = fz * a + rz * b;
  }
  return out;
}

export function collideBarriers(car, world) {
  const { track, layout } = world;
  const points = contactPoints(car, car._contacts || (car._contacts = []));
  const proj = car._cproj || (car._cproj = {});
  let worst = null;
  for (const p of points) {
    track.project(car.x + p.rx, car.z + p.rz, car.trackIndex, proj);
    const side = proj.d >= 0 ? 1 : -1;
    const limit = layout.barrier(proj.s, side);
    const pen = Math.abs(proj.d) - limit;
    if (pen > 0 && (!worst || pen > worst.pen)) {
      const f = track.at(proj.s);
      worst = { pen, side, nx: -f.rx * side, nz: -f.rz * side, rx: p.rx, rz: p.rz, heading: f.heading, type: layout.barrierType(proj.s, side) };
    }
  }
  car.scraping = car.scraping > 0.05 ? car.scraping * 0.86 : 0; // a grind touches only every other step
  if (!worst) return null;

  const { nx, nz, rx, rz, pen } = worst;
  car.x += nx * pen;
  car.z += nz * pen;
  // velocity of the contact point (positive yaw rate turns clockwise from above)
  const vpx = car.vx - car.yawRate * rz;
  const vpz = car.vz + car.yawRate * rx;
  const vn = vpx * nx + vpz * nz;
  let strength = 0;
  if (vn < 0) {
    strength = -vn;
    const rn = rx * nz - rz * nx;
    const jn = (-(1 + RESTITUTION) * vn) / (1 / car.spec.mass + (rn * rn) / car.spec.inertia);
    const tx = -nz, tz = nx;
    const vt = vpx * tx + vpz * tz;
    const rt = rx * tz - rz * tx;
    let jt = -vt / (1 / car.spec.mass + (rt * rt) / car.spec.inertia);
    jt = clamp(jt, -WALL_FRICTION * jn, WALL_FRICTION * jn);
    impulse(car, rx, rz, nx * jn + tx * jt, nz * jn + tz * jt);
  }
  // shallow hits glide along the wall instead of sticking nose-first
  const speed = car.speed;
  if (speed > 3) {
    const travel = Math.atan2(car.vx, -car.vz);
    const tangent = Math.abs(wrapAngle(travel - worst.heading)) < Math.PI / 2 ? worst.heading : wrapAngle(worst.heading + Math.PI);
    const err = wrapAngle(tangent - car.heading);
    if (Math.abs(err) < 0.75) {
      car.heading = wrapAngle(car.heading + err * 0.06);
      car.yawRate *= 0.9;
    }
  }
  car.scraping = saturate(speed / 25);
  if (strength > 1.2 && car.collisionCooldown <= 0.2) {
    car.events.push({ type: 'impact', strength, kind: worst.type, x: car.x + rx, z: car.z + rz });
    car.collisionCooldown = 0.6;
  } else if (strength > 0.3) car.collisionCooldown = Math.max(car.collisionCooldown, 0.3);
  return worst;
}

const CIRCLES = [-0.33, 0, 0.33];

export function collideCars(cars, events) {
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j];
      const dx = b.x - a.x, dz = b.z - a.z;
      if (dx * dx + dz * dz > 30 || Math.abs(a.y - b.y) > 1.6) continue;
      const afx = Math.sin(a.heading), afz = -Math.cos(a.heading);
      const bfx = Math.sin(b.heading), bfz = -Math.cos(b.heading);
      const ra = a.spec.width * 0.49, rb = b.spec.width * 0.49;
      let worst = null;
      for (const ka of CIRCLES) {
        const ax = a.x + afx * ka * a.spec.length, az = a.z + afz * ka * a.spec.length;
        for (const kb of CIRCLES) {
          const bx = b.x + bfx * kb * b.spec.length, bz = b.z + bfz * kb * b.spec.length;
          const ex = bx - ax, ez = bz - az;
          const dist = Math.hypot(ex, ez);
          const pen = ra + rb - dist;
          if (pen > 0 && (!worst || pen > worst.pen)) {
            const nx = dist > 1e-4 ? ex / dist : -afz, nz = dist > 1e-4 ? ez / dist : afx;
            worst = { pen, nx, nz, px: ax + nx * ra, pz: az + nz * ra };
          }
        }
      }
      if (!worst) continue;
      const { pen, nx, nz } = worst;
      const ma = a.spec.mass, mb = b.spec.mass;
      a.x -= nx * pen * (mb / (ma + mb)); a.z -= nz * pen * (mb / (ma + mb));
      b.x += nx * pen * (ma / (ma + mb)); b.z += nz * pen * (ma / (ma + mb));
      const rax = worst.px - a.x, raz = worst.pz - a.z, rbx = worst.px - b.x, rbz = worst.pz - b.z;
      const vax = a.vx - a.yawRate * raz, vaz = a.vz + a.yawRate * rax;
      const vbx = b.vx - b.yawRate * rbz, vbz = b.vz + b.yawRate * rbx;
      const vn = (vbx - vax) * nx + (vbz - vaz) * nz;
      if (vn >= 0) continue;
      const ran = rax * nz - raz * nx, rbn = rbx * nz - rbz * nx;
      // yaw response is softened so contact nudges rather than spins cars
      const jn = (-(1 + 0.12) * vn) / (1 / ma + 1 / mb + (ran * ran) / (a.spec.inertia * 2) + (rbn * rbn) / (b.spec.inertia * 2));
      impulse(a, rax * 0.5, raz * 0.5, -nx * jn, -nz * jn);
      impulse(b, rbx * 0.5, rbz * 0.5, nx * jn, nz * jn);
      const strength = -vn;
      if (strength > 1.0 && (a.collisionCooldown <= 0 || b.collisionCooldown <= 0)) {
        a.collisionCooldown = b.collisionCooldown = 0.5;
        const e = { type: 'impact', strength, kind: 'car', x: worst.px, z: worst.pz, a: a.id, b: b.id };
        a.events.push(e);
        if (events) events.push(e);
      }
    }
  }
}
