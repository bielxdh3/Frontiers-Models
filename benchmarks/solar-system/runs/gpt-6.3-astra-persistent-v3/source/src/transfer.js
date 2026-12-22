import { sub, mul, mad, dot, dist, len, cross, norm, clamp } from './math.js'

// A differential corrector for the release velocity of long throws.
// First solve a coarse boundary-value problem with the dominant masses,
// then resolve the target's own motion using the full N-body initial state.
// The prediction is disposable. Nothing here touches a live body.
function integrate(objects, velocity, total, g, soft, maxStep, pathCount = 0, stop = false) {
  const n = objects.length,
    xyz = new Float64Array(3 * n),
    v = new Float64Array(3 * n)
  const mu = new Float64Array(n),
    rad = new Float64Array(n),
    acc = new Float64Array(3 * n)
  for (let i = 0; i < n; i++) {
    const a = objects[i]
    xyz.set(a.p, i * 3)
    v.set(i ? a.v : velocity, i * 3)
    mu[i] = a.mu * g
    rad[i] = a.r
  }
  const path = []
  const steps = Math.ceil(total / maxStep)
  const dt = total / steps
  const stepRecord = Math.round(steps / pathCount)
  let time = 0
  let nearest = Infinity
  const boundary = soft || Math.max((rad[0] + rad[1]) * 11, dt * len(sub(velocity, objects[1].v)) * 19)
  for (let k = 0; k <= steps; k++) {
    const dx = xyz[0] - xyz[3],
      dy = xyz[1] - xyz[4],
      dz = xyz[2] - xyz[5]
    const separation = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (pathCount && k % stepRecord === 0) path.push(Array.from(xyz.subarray(0, 3)))
    if (stop && (separation < boundary || separation > nearest)) break
    nearest = separation
    acc.fill(0)
    for (let i = 1; i < n; i++) {
      const ix = i * 3
      for (let j = 0; j < i; j++) {
        const jx = j * 3
        const x = xyz[ix] - xyz[jx],
          y = xyz[ix + 1] - xyz[jx + 1],
          z = xyz[ix + 2] - xyz[jx + 2]
        let r2 = x * x + y * y + z * z
        if (i === 1) r2 = Math.max(r2, soft * soft)
        if (r2 < (rad[i] + rad[j]) ** 2) r2 = (rad[i] + rad[j]) ** 2
        const s = 1 / (r2 * Math.sqrt(r2))
        const ai = mu[j] * s,
          aj = mu[i] * s
        acc[ix] -= x * ai
        acc[ix + 1] -= y * ai
        acc[ix + 2] -= z * ai
        acc[jx] += x * aj
        acc[jx + 1] += y * aj
        acc[jx + 2] += z * aj
      }
    }
    const h = k === 0 || k === steps ? 0.5 * dt : dt
    for (let j = 0; j < v.length; j++) v[j] += acc[j] * h
    if (k === steps) break
    for (let j = 0; j < v.length; j++) xyz[j] += v[j] * dt
    time += dt
  }
  const p = [xyz[0] - xyz[3], xyz[1] - xyz[4], xyz[2] - xyz[5]]
  let rel = [v[0] - v[3], v[1] - v[4], v[2] - v[5]]
  if (stop && time < total) rel = mad(rel, sub(acc.subarray(0, 3), acc.subarray(3, 6)), dt * 0.5)
  return { p, rel, time, path, point: Array.from(xyz.subarray(0, 3)) }
}
const inverse = (c0, c1, c2) => {
  const a = cross(c1, c2),
    b = cross(c2, c0),
    c = cross(c0, c1),
    det = dot(a, c0)
  if (Math.abs(det) < 1e-22) return null
  return (x) => [dot(a, x) / det, dot(b, x) / det, dot(c, x) / det]
}
function offset(state, gmu, r, side, aim) {
  const v = state.rel
  const speed = Math.max(0.01, len(v))
  const speedAtImpact = Math.sqrt(Math.max(0, speed ** 2 + 2 * gmu * (1 / r - 1 / Math.max(r, len(state.p)))))
  const transverse = norm(cross(aim, v))
  const scale = (speedAtImpact * r * side) / speed
  return mul(transverse, scale)
}
function error(state, mu, r, side, eye, time) {
  const transverse = offset(state, mu, r, side, eye)
  return sub(mad(state.p, state.rel, time - state.time), transverse)
}
function simplify(bodies) {
  const reduced = bodies.slice(0, 2).map((b) => ({ ...b }))
  for (const b of bodies.slice(2)) if (b.mu > 1.9e5) reduced.push({ ...b })
  for (const b of bodies.slice(2))
    if (b.mu < 1.9e5 && b.parent && b.mu > 1) {
      const host = reduced.find((q) => q.id === b.parent)
      if (!host || dist(host.p, b.p) > 4e6) continue
      const k = b.mu / (b.mu + host.mu)
      host.p = mad(host.p, sub(b.p, host.p), k)
      host.v = mad(host.v, sub(b.v, host.v), k)
      host.mu += b.mu
    }
  return reduced
}
export function solveTransfer(world, body, target, speed, side, eye, final = false, fixedTime = false) {
  const objects = [body, target, ...world.bodies.filter((a) => a !== body && a !== target && a.mu > 1e-3)]
  const coarse = simplify(objects)
  const g = world.gravity,
    mu = (body.mu + target.mu) * g,
    r = body.r + target.r
  const to = sub(target.p, body.p),
    d = len(to)
  const v0 = clamp(speed, 6, 60)
  let duration = d / v0,
    velocity = mad(target.v, norm(to), v0)
  let invJacobian = (x) => mul(x, 1 / duration)
  let best = Infinity,
    selected = velocity.slice(),
    chosenTime = duration,
    selectedInverse = invJacobian
  const steps = 368
  const span = Math.max(r * 10, 0.0004 * d)
  // Newton steps with a finite-difference Jacobian of the coarse solve.
  for (let step = 0; step < 13; step++) {
    const advance = (v) => integrate(coarse, v, duration, g, span, duration / steps)
    const state = advance(velocity)
    const miss = error(state, mu, r, side, eye, duration)
    const size = len(miss)
    const actual = dist(velocity, target.v),
      diff = actual - v0
    const score = size + (fixedTime ? 0 : (d * 0.14 * Math.abs(diff)) / v0)
    if (score < best) {
      best = score
      selected = velocity.slice()
      chosenTime = duration
      selectedInverse = invJacobian
    }
    if (size < r * 0.04 && (fixedTime || Math.abs(diff) < 0.04)) break
    const eps = Math.max(0.00001, v0 * 2e-6)
    const deriv = []
    for (let j = 0; j < 3; j++) {
      const test = velocity.slice()
      test[j] += eps
      const changed = advance(test)
      deriv.push(mul(sub(changed.p, state.p), 1 / eps))
    }
    invJacobian = inverse(...deriv) || invJacobian
    let delta = invJacobian(miss)
    if (!fixedTime && size < 0.28 * d) {
      const unit = norm(sub(velocity, target.v))
      const response = invJacobian(state.rel)
      const slope = dot(unit, response)
      if (Math.abs(slope) > 1e-14) {
        const shift = clamp((diff - dot(unit, delta)) / slope, -0.25 * duration, 0.25 * duration)
        duration += shift
        delta = mad(delta, response, shift)
      }
    }
    velocity = mad(velocity, delta, -Math.min(1, v0 / Math.max(1, len(delta))))
  }
  // Some launch-speed spheres miss the transfer family entirely. In
  // that case keep the fixed-time intercept and show its actual speed.
  if (!fixedTime && best > r * 0.55) return solveTransfer(world, body, target, speed, side, eye, final, true)
  velocity = selected
  duration = chosenTime
  invJacobian = selectedInverse
  const step = Math.max(duration / 120000, clamp(duration / 18000, 240, 1750))
  if (final && best < d * 0.07) {
    // End the high-resolution prediction just outside the capture sphere.
    // Project the remaining miss into the encounter plane and correct
    // the initial velocity. The force law during the actual throw is unchanged.
    let last = Infinity
    for (let j = 0; j < 4; j++) {
      const s = integrate(objects, velocity, duration * 1.1, g, 0, step, 0, true)
      const axis = norm(s.rel)
      const lateral = mad(s.p, axis, -dot(s.p, axis))
      const miss = sub(lateral, offset(s, mu, r, side, eye))
      if (len(miss) < 0.041 * r || len(miss) > last * 1.5) break
      last = len(miss)
      velocity = mad(velocity, invJacobian(miss), -1)
    }
  }
  const preview = integrate(coarse, velocity, duration, g, span, duration / steps, 90)
  const impact = Math.sqrt(Math.max(0, dot(preview.rel, preview.rel) + (2 * mu) / r))
  const actualSpeed = dist(velocity, target.v)
  return {
    velocity,
    path: preview.path,
    impact,
    angle: Math.abs(Math.asin(side)) / DEGREE,
    target,
    speed: actualSpeed,
    time: duration,
    residual: best,
  }
}
const DEGREE = Math.PI / 180
