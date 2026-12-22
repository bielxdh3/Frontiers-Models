// Two-body bookkeeping: work back from contact conditions to where a collision should start.
import { G } from './materials.ts';

export function mutualEscape(m1: number, r1: number, m2: number, r2: number) {
  return Math.sqrt((2 * G * (m1 + m2)) / (r1 + r2));
}

/**
 * Relative position and velocity of body 2 with respect to body 1, `gap` contact distances away, such that gravity
 * alone brings them to first contact with the given speed and angle (0 = head-on, 90 = just misses).
 */
export function approach(m1: number, r1: number, m2: number, r2: number, speed: number, angleDeg: number, gap: number) {
  const mu = G * (m1 + m2), d = r1 + r2, a = (angleDeg * Math.PI) / 180;
  // at contact body 2 sits on +x and moves towards -x, tilted by the angle
  let x = d, y = 0, vx = -speed * Math.cos(a), vy = speed * Math.sin(a), t = 0;
  const acc = (x: number, y: number) => { const r3 = Math.pow(x * x + y * y, 1.5); return [(-mu * x) / r3, (-mu * y) / r3]; };
  while (Math.hypot(x, y) < gap * d && t < 1e5) {
    const h = -0.002 * Math.sqrt(Math.pow(Math.hypot(x, y), 3) / mu); // backwards in time
    let [ax, ay] = acc(x, y);
    vx += (ax * h) / 2; vy += (ay * h) / 2; x += vx * h; y += vy * h;
    [ax, ay] = acc(x, y);
    vx += (ax * h) / 2; vy += (ay * h) / 2; t -= h;
  }
  return { x, y, vx, vy, time: t };
}
