import { clamp, dot, len, dist, norm, add, sub, mul, mad, cross, rotate, O, X, Y } from './math.js'
import { isStar, isSink, birth, catalog } from './catalog.js'
import { realize, pack } from './matter.js'
import { inbound, escape } from './impact.js'

export const get = (world, id) => world.bodies.find((b) => b.id === id)
export function addBody(world, key, p, v = O) {
  const b = birth(key, p, v, world.next++)
  world.bodies.push(b)
  return b
}
export const empty = () => ({
  bodies: [],
  time: 0,
  next: 1,
  gravity: 1,
  solar: false,
  origin: O,
  events: [],
  crowds: [],
})
export const active = (b) => !!b.matter && !b.frozen
export function primary(world, p, ignore) {
  let best,
    score = 0
  for (const b of world.bodies)
    if (b !== ignore && !b.cloud) {
      const a = b.mu / Math.max(b.r, dist(p, b.p)) ** 2
      if (a > score) {
        score = a
        best = b
      }
    }
  return best
}
export function orbitalVelocity(host, p, g = 1, plane = Y) {
  if (!host) return O.slice()
  const r = sub(p, host.p),
    speed = Math.sqrt((g * host.mu) / Math.max(host.r, len(r)))
  let t = cross(plane, r)
  if (len(t) < 1e-6) t = cross(X, r)
  return mad(host.v, norm(t), speed)
}
export function fire(world, target, shot, speed, angle, axis, tangent, separation) {
  const r = target.r + shot.r,
    d = separation || r * 2.51
  const v = inbound((target.mu + shot.mu) * world.gravity, r, d, speed, angle, axis, tangent)
  shot.p = mad(target.p, axis, d)
  shot.v = add(target.v, v)
  shot.parent = target.parent
}
export function encounter(multiplier, angle) {
  const world = empty(),
    a = addBody(world, 'earth', O),
    b = addBody(world, 'mars', O)
  const vc = multiplier * escape(a.mu + b.mu, a.r + b.r)
  fire(world, a, b, vc, angle, X, [0, 0, -1], 24500)
  const f = b.mu / (a.mu + b.mu),
    p = mul(b.p, f),
    v = mul(b.v, f)
  for (const body of world.bodies) {
    body.p = sub(body.p, p)
    body.v = sub(body.v, v)
  }
  return world
}
export function drop(world, b) {
  world.bodies = world.bodies.filter((v) => v !== b)
  for (const child of world.bodies) if (child.parent === b.id) child.parent = 0
}
function accrete(world, b, a) {
  const f = a.mu / (b.mu + a.mu)
  b.v = mad(b.v, sub(a.v, b.v), f)
  b.mu += a.mu
  if (isStar(b) && isStar(a)) b.r = Math.cbrt(b.r ** 3 + a.r ** 3)
  b.flare = { dir: norm(sub(a.p, b.p)), energy: 24 }
  drop(world, a)
}
export function activate(b, templates, res = 15) {
  if (!b || isSink(b) || b.kind === 'anti') return false
  if (b.matter) {
    if (b.frozen) thaw(b)
    b.age = 0
    return false
  }
  const data = realize(templates[res], { ...b, p: O, v: O, heat: Math.max(0, b.heat) }, b.id)
  b.matter = data
  b.age = 0
  b.thermal = Math.max(0, b.heat)
  b.offset = O
  b.surfaceAngle = b.angle
  b.startR = b.r
  b.bound = b.r
  b.res = res
  return true
}
function thaw(b) {
  const d = b.matter,
    angle = b.angle - b.freezeAngle
  for (let i = 0; i < d.length; i += 16) {
    const p = rotate(d.subarray(i, i + 3), b.axis, angle)
    d.set(p, i)
    d.set(mul(cross(b.axis, p), b.spin), i + 4)
  }
  b.offset = rotate(b.offset, b.axis, angle)
  b.frozen = false
}
function kick(bodies, h) {
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i]
    for (let j = 0; j < i; j++) {
      const b = bodies[j]
      const x = b.p[0] - a.p[0],
        y = b.p[1] - a.p[1],
        z = b.p[2] - a.p[2]
      const r = Math.max(0.01, Math.sqrt(x * x + y * y + z * z), (a.r + b.r) * 0.55)
      const f = h / (r * r * r),
        fa = f * b.mu,
        fb = f * a.mu
      a.v[0] += x * fa
      a.v[1] += y * fa
      a.v[2] += z * fa
      b.v[0] -= x * fb
      b.v[1] -= y * fb
      b.v[2] -= z * fb
    }
  }
}
export function leapfrog(world, h) {
  const bodies = world.bodies
  if (world.gravity) kick(bodies, 0.5 * h * world.gravity)
  for (const a of bodies) {
    a.p[0] += h * a.v[0]
    a.p[1] += h * a.v[1]
    a.p[2] += h * a.v[2]
    a.angle += h * a.spin
    if (a.flare) a.flare.energy *= Math.exp(-h / Math.max(150, Math.sqrt(a.r ** 3 / a.mu)))
  }
  if (world.gravity) kick(bodies, 0.5 * h * world.gravity)
  world.time += h
}
export function approach(a, b, g = 1) {
  const p = sub(b.p, a.p),
    v = sub(b.v, a.v),
    r = len(p),
    speed = len(v),
    touch = a.r + b.r
  const inbound = -dot(p, v) / Math.max(r, 0.001)
  const mu = g * (a.mu + b.mu),
    vc = Math.sqrt(Math.max(0, speed * speed + 2 * mu * (1 / touch - 1 / Math.max(0.01, r))))
  const h = len(cross(p, v))
  const peri = mu
    ? (h * h) /
      (mu + Math.sqrt(Math.max(0, mu * mu + (speed * speed - (2 * mu) / Math.max(0.00001, r)) * h * h)))
    : h / (speed || 1)
  return {
    a,
    b,
    r,
    speed,
    touch,
    inbound,
    mu,
    vc,
    peri,
    time: (r - touch) / Math.max(0.000001, 0.5 * (inbound + vc)),
  }
}
// Advance rigid centroids by bounded kick-drift-kick steps. Re-evaluate
// proximity at each step, including the entire distance a fast body can sweep.
export function rigid(world, budget, templates, onMeet = () => {}, cap = 1480) {
  let consumed = 0
  for (let k = 0; k < cap && consumed < budget; k++) {
    let h = Math.min(budget - consumed, 240)
    const bodies = world.bodies
    for (let i = 0; i < bodies.length; i++)
      for (let j = 0; j < i; j++) {
        const a = bodies[i],
          b = bodies[j]
        const dx = b.p[0] - a.p[0],
          dy = b.p[1] - a.p[1],
          dz = b.p[2] - a.p[2]
        const d2 = dx * dx + dy * dy + dz * dz
        const vx = b.v[0] - a.v[0],
          vy = b.v[1] - a.v[1],
          vz = b.v[2] - a.v[2]
        const v2 = vx * vx + vy * vy + vz * vz
        const r = a.r + b.r
        if (d2 > Math.max(16 * r * r, 64 * h * h * v2) && a.kind !== 'hole' && b.kind !== 'hole') continue
        const d = Math.sqrt(d2)
        const speed = Math.sqrt(v2) + Math.sqrt((world.gravity * (a.mu + b.mu)) / Math.max(0.01, d))
        h = Math.min(h, Math.max(0.0001, (0.12 * d) / (speed + 0.000001)))
        if (active(a) && active(b)) continue
        const q = approach(a, b, world.gravity)
        if (isSink(a) && isSink(b)) {
          if (d <= r) {
            const sink = a.kind === 'hole' || (b.kind !== 'hole' && a.mu > b.mu) ? a : b
            accrete(world, sink, sink === a ? b : a)
            return consumed
          }
          continue
        }
        const hole = a.kind === 'hole' ? a : b.kind === 'hole' ? b : null
        const small = a.r < b.r ? a : b,
          big = a.r < b.r ? b : a
        const tidal = hole
          ? 1.72 * (a === hole ? b : a).r * Math.cbrt(hole.mu / Math.max(1e-18, (a === hole ? b : a).mu))
          : 0
        const closing = q.inbound >= -0.00001 && (q.peri < r * 1.64 || q.speed < 0.0001)
        if ((a.kind === 'anti' || b.kind === 'anti') && d > r * 1.48) continue
        if ((d < Math.max(r * 2.53, tidal) && (closing || d < tidal)) || d <= r * 1.025) {
          let changed = false
          for (const t of [big, small]) {
            if (active(t) || isSink(t) || t.kind === 'anti') continue
            const wasFrozen = t.frozen
            let res = t === big || isSink(big) ? 15 : t.r / big.r > 0.72 ? 11 : t.r / big.r > 0.31 ? 8 : 6
            if (bodies.filter(active).length > 2) res = Math.min(8, res)
            changed = activate(t, templates, res) || wasFrozen || changed
          }
          if (changed) {
            onMeet(q)
            return consumed
          }
        }
      }
    if (world.bodies.some(active)) break
    leapfrog(world, h)
    consumed += h
  }
  return consumed
}
export function stableStep(world) {
  let h = 12,
    velocity = 0
  const group = world.bodies.filter(active)
  for (const a of group) {
    const data = a.matter
    let vmax = 0
    for (let i = 0; i < data.length; i += 16) {
      const sq = data[i + 4] ** 2 + data[i + 5] ** 2 + data[i + 6] ** 2
      vmax = Math.max(vmax, sq)
    }
    velocity = Math.max(velocity, Math.sqrt(vmax))
    for (const b of group) if (b !== a) velocity = Math.max(velocity, dist(a.v, b.v))
    const cs = data[13],
      range = data[12]
    h = Math.min(h, (0.155 * range) / (cs + velocity * 0.72 + 0.001))
    for (const b of world.bodies)
      if (isSink(b)) {
        const d = dist(a.p, b.p)
        h = Math.min(h, (0.012 * d) / (dist(a.v, b.v) + Math.sqrt(b.mu / d)))
      }
  }
  return clamp(h, 0.0001, 12)
}
function centerOfMass(bodies) {
  let p = O,
    v = O,
    mu = 0
  for (const a of bodies) {
    p = mad(p, a.p, a.mu)
    v = mad(v, a.v, a.mu)
    mu += a.mu
  }
  return [mul(p, 1 / (mu || 1)), mul(v, 1 / (mu || 1))]
}
function islands(world) {
  const remaining = new Set(world.bodies.filter(active)),
    groups = []
  while (remaining.size) {
    const group = [remaining.values().next().value]
    remaining.delete(group[0])
    for (const a of group) {
      for (const b of remaining)
        if (dist(a.p, b.p) < 100 * (a.r + b.r) + (a.bound || 0) + (b.bound || 0)) {
          group.push(b)
          remaining.delete(b)
        }
    }
    groups.push(group)
  }
  return groups
}
function prepare(world, group) {
  const [origin, velocity] = centerOfMass(group)
  const packed = pack(group.map((b) => b.matter))
  let i = 0
  for (const body of group) {
    const p = sub(body.p, origin),
      v = sub(body.v, velocity)
    for (let stop = i + body.matter.length; i < stop; i += 16) {
      for (let k = 0; k < 3; k++) {
        packed[i + k] += p[k]
        packed[i + 4 + k] += v[k]
      }
    }
  }
  const others = world.bodies.filter((b) => !group.includes(b))
  const fields = others.map((b) => [
    ...sub(b.p, origin),
    b.mu,
    ...sub(b.v, velocity),
    b.r,
    isSink(b) ? 1 : 0,
    0,
    0,
    0,
  ])
  return { group, origin, velocity, packed, others, fields }
}
function returnToLocal(a, data, base, v0, dt) {
  let p = [0, 0, 0],
    v = [0, 0, 0],
    mu = 0,
    heat = 0
  for (let i = 0; i < data.length; i += 16) {
    const m = data[i + 3]
    for (let k = 0; k < 3; k++) {
      p[k] += data[i + k] * m
      v[k] += data[i + k + 4] * m
    }
    mu += m
    heat += m * data[i + 7]
  }
  if (!mu) return false
  p = mul(p, 1 / mu)
  v = mul(v, 1 / mu)
  const old = add(sub(a.p, base), a.offset || O)
  let x = 0,
    y = 0,
    z = 0,
    w = 0,
    v2 = 0,
    r2 = 0
  const scale = a.r * a.r
  for (let i = 0; i < data.length; i += 16) {
    const dx = data[i] - old[0],
      dy = data[i + 1] - old[1],
      dz = data[i + 2] - old[2]
    const weight = data[i + 3] / (1 + ((dx * dx + dy * dy + dz * dz) / scale) ** 3)
    for (let k = 0; k < 3; k++) {
      data[i + k] -= p[k]
      data[i + 4 + k] -= v[k]
    }
    x += data[i] * weight
    y += data[i + 1] * weight
    z += data[i + 2] * weight
    w += weight
    v2 += (data[i + 4] ** 2 + data[i + 5] ** 2 + data[i + 6] ** 2) * data[i + 3]
    r2 = Math.max(r2, data[i] ** 2 + data[i + 1] ** 2 + data[i + 2] ** 2)
  }
  a.offset = w > mu * 0.028 ? [x / w, y / w, z / w] : O
  a.p = add(base, p)
  a.v = add(v0, v)
  a.mu = mu
  a.matter = data
  a.age = (a.age || 0) + dt
  a.bound = Math.sqrt(r2)
  a.thermal = heat / mu
  a.kinetic = v2 / (2 * mu)
  return true
}
function absorb(parcel, i, m, j, body, dv) {
  const fraction = m / (body.mu + m)
  for (let k = 0; k < 3; k++) body.v[k] += fraction * (parcel[i + 4 + k] + dv[k] - body.v[k])
  body.mu += m
  if (!body.flare) body.flare = { dir: norm(sub(parcel.subarray(i, i + 3), j)), energy: 0 }
  body.flare.energy = Math.min(50, body.flare.energy + 0.64)
}
export async function evolve(world, solver, dt, steps) {
  const duration = dt * steps
  const jobs = islands(world).map((group) => prepare(world, group))
  const results = []
  for (const job of jobs) results.push(await solver.run(job.packed, dt, steps, world.gravity, job.fields))
  leapfrog(world, duration)
  for (let k = 0; k < jobs.length; k++) {
    const { group, origin, velocity, others, fields } = jobs[k]
    const out = results[k],
      base = mad(origin, velocity, duration)
    let start = 0
    for (const b of group) {
      const end = start + b.matter.length
      let write = start
      for (let i = start; i < end; i += 16) {
        if (out[i + 3] > 0 && Number.isFinite(out[i] + out[i + 1] + out[i + 2] + out[i + 7])) {
          if (write !== i) out.copyWithin(write, i, i + 16)
          write += 16
        } else if (out[i + 3] < 0) {
          const index = -out[i + 3] - 1
          absorb(out, i, b.matter[i - start + 3], fields[index], others[index], velocity)
        }
      }
      if (!returnToLocal(b, out.subarray(start, write), base, velocity, duration)) drop(world, b)
      start = end
    }
  }
  return duration
}
export function gravStep(point, v, bodies, h, g, exclude) {
  let a = O
  for (const b of bodies)
    if (b !== exclude) {
      const r = sub(b.p, point)
      a = mad(a, r, (g * b.mu) / Math.max(1, b.r, len(r)) ** 3)
    }
  return mad(v, a, h)
}
