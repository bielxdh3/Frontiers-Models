import { add, sub, mul, unit, len, dot, cross, clamp, advance } from './math.js'

// Fit an initial velocity with a moving-target shooting method. There is no
// steering force during flight. The solar approximation supplies the three
// velocity derivatives. The final residual includes the other major masses
// and the satellites of the two travellers.
export function intercept(bodies, projectile, target, velocity, g, offset, side, requestedSpeed) {
  const start = sub(projectile.p, target.p),
    R = projectile.r + target.r
  const range = len(start),
    speed = requestedSpeed || len(sub(velocity, target.v))
  if (range < 100 * R || !g || !speed || bodies.length < 3) return { velocity }
  const t = range / Math.max(speed, 1),
    steps = clamp(Math.ceil(t / 4500), 180, 2200)
  const rest = bodies.filter((b) => b !== projectile && b !== target && !b.tiny)
  const stars = rest.filter((b) => b.star || b.hole)
  const field = rest.filter(
    (b) => b.mu > 20000 || b.star || b.hole || b.parent === target.key || b.parent === projectile.key,
  )
  function trial(v, full) {
    const sim = [projectile, target, ...(full ? field : stars)].map((b) => ({
      p: b.p,
      v: b.v,
      r: b.r,
      mu: b.mu,
      spin: 0,
      phase: 0,
    }))
    const [a, b] = sim
    a.v = v
    let path = []
    const n = full ? steps : 140,
      h = t / n
    for (let k = 0; k < n; k++) {
      if (full && k % Math.ceil(n / 98) === 0) path.push(a.p)
      advance(sim, h, g)
    }
    const dv = sub(a.v, b.v),
      normal = unit(cross(dv, cross(side, dv)))
    return { error: sub(sub(a.p, b.p), mul(normal, R * offset)), path }
  }
  let v = velocity,
    best = Infinity,
    result = velocity,
    flight
  for (let j = 0; j < 8; j++) {
    const base = trial(v, false)
    const { error, path } = j < 4 ? base : trial(v, true)
    const miss = len(error)
    if (!Number.isFinite(miss)) break
    if (j >= 4 && miss < best) {
      best = miss
      result = v
      flight = path
      if (miss < R * 0.09) break
    }
    const h = 0.0002
    const [x, y, z] = [
      [h, 0, 0],
      [0, h, 0],
      [0, 0, h],
    ].map((u) => mul(sub(trial(add(v, u), false).error, base.error), 1 / h))
    const det = dot(x, cross(y, z))
    if (Math.abs(det) < 1e-8) break
    const d = mul([dot(error, cross(y, z)), dot(error, cross(z, x)), dot(error, cross(x, y))], 1 / det)
    v = sub(v, mul(d, Math.min(1, 36 / (len(d) || 1))))
    if (len(sub(v, target.v)) > 65) break
  }
  return { velocity: result, flight }
}
