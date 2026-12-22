import { DEG, norm, cross, mul, add, len, dot, sub, X, Z } from './math.js'

// Resolve the inward branch of the two-body conic from the energy
// and specific angular momentum at first geometric contact.
export function inbound(mu, r, d, speed, degrees, axis = X, side = Z) {
  const h = speed * r * Math.sin(degrees * DEG)
  const vt = h / d
  const vr = -Math.sqrt(Math.max(0, speed * speed + 2 * mu * (1 / d - 1 / r) - vt * vt))
  return add(mul(norm(axis), vr), mul(norm(side), vt))
}
export function escape(mu, r) {
  return Math.sqrt((2 * mu) / r)
}
export function elements(p, v, mu) {
  const h = cross(p, v),
    r = len(p),
    e = sub(mul(cross(v, h), 1 / mu), norm(p))
  return { e: len(e), a: 1 / (2 / r - dot(v, v) / mu), normal: norm(h), peri: norm(e), l: dot(h, h) / mu }
}
export function initialPair(multiplier, angle, separation = 24500) {
  const mu1 = 398600.436,
    mu2 = 42828.375,
    r1 = 6371,
    r2 = 3389.5,
    mu = mu1 + mu2
  const d = [separation, 0, 0],
    v = inbound(mu, r1 + r2, separation, multiplier * escape(mu, r1 + r2), angle)
  return [
    { mu: mu1, r: r1, p: mul(d, -mu2 / mu), v: mul(v, -mu2 / mu) },
    { mu: mu2, r: r2, p: mul(d, mu1 / mu), v: mul(v, mu1 / mu) },
  ]
}
