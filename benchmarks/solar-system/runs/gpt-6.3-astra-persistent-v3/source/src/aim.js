import { DEG, O, norm, cross, sub, mad, len, dist, add, mul, clamp } from './math.js'
import { solveTransfer } from './transfer.js'
import { inbound } from './impact.js'
import { primary, orbitalVelocity } from './dynamics.js'

export function handle(cam, b) {
  const f = cam.byId.get(b?.id)
  if (!f?.visible) return null
  const d = Math.max(f.rad + 34, 49)
  const sign = f.x < cam.width * 0.48 ? -1 : 1
  return [f.x + d * 0.84 * sign, f.y + d * 0.55]
}
// Integrate both sides of a launch for the preview. The same mu, units
// and inverse-square force as the free flight are used here.
function acceleration(p, bodies, ignore, g, time) {
  let ax = 0,
    ay = 0,
    az = 0
  for (const b of bodies) {
    if (b === ignore) continue
    const x = b.p[0] + b.v[0] * time - p[0],
      y = b.p[1] + b.v[1] * time - p[1],
      z = b.p[2] + b.v[2] * time - p[2]
    const r2 = x * x + y * y + z * z
    const k = (g * b.mu) / Math.max(r2, b.r * b.r) ** 1.5
    ax += k * x
    ay += k * y
    az += k * z
  }
  return [ax, ay, az]
}
function relativePath(world, b, p, v, target, tmax, quality = 72) {
  const source = world.bodies.filter((q) => q !== b && q !== target && (q.mu > 5e5 || dist(q.p, p) < 1e7))
  let a = p.slice(),
    u = v.slice(),
    q = target?.p.slice(),
    w = target?.v.slice(),
    t = 0
  const path = [a],
    g = world.gravity,
    mu = target ? g * (target.mu + b.mu) : 0
  const touch = target ? target.r + b.r : 0
  let r = target ? dist(a, q) : Infinity
  for (let j = 0; j < quality * 3 && t < tmax; j++) {
    let step = Math.min(tmax / quality, tmax - t)
    if (target) {
      step = Math.min(step, (0.11 * r) / Math.max(0.01, dist(w, u)))
      if (r <= touch) break
    }
    const k1 = acceleration(a, source, b, g, t)
    let k2
    if (target) {
      k2 = acceleration(q, source, target, g, t)
      const dv = mul(sub(q, a), g / (r * r * r))
      for (let l = 0; l < 3; l++) {
        k1[l] += dv[l] * target.mu
        k2[l] -= dv[l] * b.mu
      }
      w = mad(w, k2, step * 0.5)
      q = mad(q, w, step)
    }
    u = mad(u, k1, step * 0.5)
    a = mad(a, u, step)
    t += step
    const k3 = acceleration(a, source, b, g, t)
    if (target) {
      r = dist(a, q)
      const k4 = acceleration(q, source, target, g, t)
      const dv = mul(sub(q, a), g / Math.max(touch, r) ** 3)
      for (let l = 0; l < 3; l++) {
        k3[l] += dv[l] * target.mu
        k4[l] -= dv[l] * b.mu
      }
      w = mad(w, k4, step * 0.5)
    }
    u = mad(u, k3, step * 0.5)
    path.push(a)
  }
  return { path, error: target ? sub(a, q) : O }
}
export function solution(world, cam, b, vector, speed, forceTarget = null, final = false) {
  const { gravity: g } = world
  const f = cam.byId.get(b.id)
  const px = f ? cam.project(cam.chart.map(b.p)) : [cam.cx, cam.cy]
  const vlen = Math.hypot(...vector) || 1
  const vx = vector[0] / vlen,
    vy = vector[1] / vlen
  let hit = null,
    best = Infinity
  for (const target of cam.frames) {
    if (!target.visible || target.body === b || target.body.cloud) continue
    const x = target.x - px[0],
      y = target.y - px[1]
    const forward = x * vx + y * vy,
      diff = x * vy - y * vx
    const width = Math.max(21, target.rad + 11)
    let score = Math.abs(diff) / width
    if (target.body === forceTarget) score = 0
    if (((score < 1.31 && forward > 2) || target.body === forceTarget) && score < best) {
      hit = { body: target.body, diff, width }
      best = score
    }
  }
  const host = primary(world, b.p, b)
  let dir = norm(add(mul(cam.right, vx), mul(cam.up, -vy)))
  if (Math.abs(cam.forward[1]) > 0.1) dir = norm(mad(dir, cam.forward, -dir[1] / cam.forward[1]))
  let velocity = add(orbitalVelocity(host, b.p, g), mul(dir, speed))
  let impact = 0,
    angle = 0,
    tmax = (cam.range * 0.58) / Math.max(0.5, speed)
  if (hit) {
    const target = hit.body,
      m = (b.mu + target.mu) * g
    const r = b.r + target.r,
      p = sub(b.p, target.p),
      d = Math.max(r, len(p)),
      axis = norm(p)
    const crossTrack = norm(cross(axis, cam.forward))
    const offset = clamp(hit.diff / (hit.width * 1.32), -0.944, 0.944)
    angle = Math.asin(offset) / DEG
    impact = Math.sqrt(speed * speed + Math.max(0, 2 * m * (1 / r - 1 / d)))
    velocity = add(target.v, inbound(m, r, d, impact, angle, axis, crossTrack))
    if (d > 150 * r && speed > 0.2 && world.bodies.length <= 48) {
      const course = solveTransfer(world, b, target, speed, offset, cam.forward, final)
      if (Number.isFinite(course.speed) && course.residual < r * 10)
        return { ...course, side: offset, transfer: true }
    }
    tmax = Math.min(2e9, (1.18 * d) / Math.max(0.1, speed, 0.33 * impact))
  }
  const { path } = relativePath(world, b, b.p, velocity, hit?.body, tmax)
  return { velocity, impact, angle: Math.abs(angle), target: hit?.body, speed, path, time: tmax }
}

export function firingArc(world, c, target, shot, speed, angle) {
  const touch = target.r + shot.r
  const axis = norm(mad(c.right, c.up, 0.52)),
    side = norm(mad(c.up, c.right, -0.52))
  const d = touch * 2.51
  const mu = (target.mu + shot.mu) * world.gravity
  let p = mul(axis, d),
    v = inbound(mu, touch, d, speed, angle, axis, side)
  const pts = []
  for (let i = 0; i < 144; i++) {
    const r = len(p)
    pts.push(p)
    if (r <= touch) break
    const dt = (0.026 * touch) / Math.max(0.001, len(v))
    v = mad(v, p, (-0.5 * dt * mu) / r ** 3)
    p = mad(p, v, dt)
    v = mad(v, p, (-0.5 * dt * mu) / len(p) ** 3)
  }
  return pts
}
