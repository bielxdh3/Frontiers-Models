// Distances in km, time in s, gravitational parameters in km^3/s^2.
export const AU = 149597870.7,
  DAY = 86400,
  TAU = Math.PI * 2,
  rad = Math.PI / 180,
  G = 6.6743e-20
export const zero = () => [0, 0, 0],
  add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = (a) => Math.sqrt(dot(a, a)),
  unit = (a) => mul(a, 1 / (len(a) || 1)),
  clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)),
  mix = (a, b, t) => a + (b - a) * t,
  lerp = (a, b, t) => add(a, mul(sub(b, a), t))
export const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t)),
  rotate = (a, u, t) =>
    add(add(mul(a, Math.cos(t)), mul(cross(u, a), Math.sin(t))), mul(u, dot(u, a) * (1 - Math.cos(t))))
export function rng(seed = 17) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function encounter(a, b, direction, tangent, d, speed, angle, g = 1) {
  const r = a.r + b.r,
    mu = g * (a.mu + b.mu),
    vt = (speed * r * Math.sin(angle)) / d
  const vr = Math.sqrt(Math.max(0, speed * speed + 2 * mu * (1 / d - 1 / r) - vt * vt))
  b.p = add(a.p, mul(direction, d))
  b.v = add(a.v, sub(mul(tangent, vt), mul(direction, vr)))
}
export function escape(a, b, g = 1) {
  return Math.sqrt((2 * g * (a.mu + b.mu)) / (a.r + b.r))
}
// Kick-drift-kick with a single shared step. Return the mean acceleration of each local frame.
export function advance(bodies, dt, g) {
  const n = bodies.length,
    acc = Array.from({ length: n }, zero)
  for (let k = 0; k < 2; k++) {
    if (g)
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const a = bodies[i],
            b = bodies[j],
            x = b.p[0] - a.p[0],
            y = b.p[1] - a.p[1],
            z = b.p[2] - a.p[2]
          const h = Math.max(x * x + y * y + z * z, (a.r + b.r) ** 2 * 0.55)
          const f = (g * 0.5) / (h * Math.sqrt(h)),
            fa = f * b.mu,
            fb = f * a.mu
          const u = acc[i],
            v = acc[j]
          u[0] += x * fa
          u[1] += y * fa
          u[2] += z * fa
          v[0] -= x * fb
          v[1] -= y * fb
          v[2] -= z * fb
        }
    if (!k)
      for (let i = 0; i < n; i++) {
        const b = bodies[i]
        b.p = add(b.p, mul(add(b.v, mul(acc[i], dt)), dt))
      }
  }
  for (let i = 0; i < n; i++) {
    let b = bodies[i]
    b.v = add(b.v, mul(acc[i], dt))
    b.phase = (b.phase + dt * b.spin) % TAU
  }
  return acc
}
