import { len, dot, add, sub, mul, cross, mad, norm, dist, O, Y } from './math.js'
import { active, addBody, drop } from './dynamics.js'
import { pack } from './matter.js'

// Compute the rigid rotation which preserves the full angular momentum.
// The diagonal is regularized by a parcel's own finite moment of inertia.
export function angularVelocity(d, torque = null) {
  let xx = 0,
    xy = 0,
    xz = 0,
    yy = 0,
    yz = 0,
    zz = 0,
    L = O
  for (let i = 0; i < d.length; i += 16) {
    const x = d[i],
      y = d[i + 1],
      z = d[i + 2],
      m = d[i + 3]
    const v = d.subarray(i + 4, i + 7)
    if (!torque) L = mad(L, cross([x, y, z], v), m)
    const self = 0.015 * d[i + 12] ** 2
    xx += m * (y * y + z * z + self)
    yy += m * (x * x + z * z + self)
    zz += m * (x * x + y * y + self)
    xy -= m * x * y
    xz -= m * x * z
    yz -= m * y * z
  }
  if (torque) L = torque
  const c0 = [xx, xy, xz],
    c1 = [xy, yy, yz],
    c2 = [xz, yz, zz]
  const det = dot(c0, cross(c1, c2))
  if (Math.abs(det) < 1e-25) return O
  return mul([dot(L, cross(c1, c2)), dot(c0, cross(L, c2)), dot(c0, cross(c1, L))], 1 / det)
}
function freeze(b) {
  const w = angularVelocity(b.matter)
  b.spin = len(w)
  b.axis = b.spin ? norm(w) : Y
  b.freezeAngle = b.angle
  b.frozen = true
}
function residual(b) {
  const w = angularVelocity(b.matter)
  let v2 = 0
  const d = b.matter
  for (let j = 0; j < d.length; j += 16) {
    const dv = sub(d.subarray(j + 4, j + 7), cross(w, d.subarray(j, j + 3)))
    v2 += dot(dv, dv) * d[j + 3]
  }
  return v2 / b.mu
}
function recenter(b) {
  const d = b.matter
  let p = O,
    v = O,
    mu = 0
  for (let j = 0; j < d.length; j += 16) {
    const m = d[j + 3]
    mu += m
    p = mad(p, d.subarray(j, j + 3), m)
    v = mad(v, d.subarray(j + 4, j + 7), m)
  }
  p = mul(p, 1 / mu)
  v = mul(v, 1 / mu)
  b.mu = mu
  b.p = add(b.p, p)
  b.v = add(b.v, v)
  let r2 = 0
  for (let j = 0; j < d.length; j += 16) {
    for (let k = 0; k < 3; k++) {
      d[j + k] -= p[k]
      d[j + 4 + k] -= v[k]
    }
    r2 = Math.max(r2, d[j] ** 2 + d[j + 1] ** 2 + d[j + 2] ** 2)
  }
  b.bound = Math.sqrt(r2)
  b.offset = O
}
function absorb(a, b, keep) {
  const p = sub(b.p, a.p),
    v = sub(b.v, a.v)
  const shared = new Float32Array(keep.length * 16)
  for (const [j, i] of keep.entries()) {
    shared.set(b.matter.subarray(i, i + 16), j * 16)
    for (let k = 0; k < 3; k++) {
      shared[j * 16 + k] += p[k]
      shared[j * 16 + 4 + k] += v[k]
      // Foreign material retains its origin and layer, not a new surface map.
      shared[j * 16 + k + 8] *= 0.37
    }
  }
  a.matter = pack([a.matter, shared])
}
function cool(b, dt) {
  const d = b.matter,
    decay = Math.exp(-dt * 0.000045)
  for (let j = 7; j < d.length; j += 16) d[j] *= decay
  b.thermal *= decay
}
// The centre of mass can lie in the gap between outgoing streams.
// Use a local mass peak as a seed, then converge the neighbourhood.
function densestOffset(a) {
  const d = a.matter,
    h = a.r * 0.56
  const cells = new Map()
  let max = 0,
    peak = null
  for (let i = 0; i < d.length; i += 16) {
    const x = d[i],
      y = d[i + 1],
      z = d[i + 2],
      m = d[i + 3]
    const key = Math.floor(x / h) + ',' + Math.floor(y / h) + ',' + Math.floor(z / h)
    let c = cells.get(key)
    if (!c) {
      c = [0, 0, 0, 0]
      cells.set(key, c)
    }
    c[0] += x * m
    c[1] += y * m
    c[2] += z * m
    c[3] += m
    if (c[3] > max) {
      max = c[3]
      peak = c
    }
  }
  if (!peak || max < a.mu * 0.002) return null
  let center = mul(peak, 1 / max)
  for (let k = 0; k < 5; k++) {
    let p = O,
      sum = 0
    for (let i = 0; i < d.length; i += 16) {
      const q = d.subarray(i, i + 3)
      const w = d[i + 3] / (1 + (dist(q, center) / a.r) ** 6)
      p = mad(p, q, w)
      sum += w
    }
    if (sum < a.mu * 0.035) return null
    center = mul(p, 1 / sum)
  }
  return center
}
// Sparse checks, well after the dynamical time. Keep the remnant as its
// actual frozen parcel configuration. Loose grains still coast separately.
export function relax(world, dt) {
  for (const b of world.bodies) if (b.frozen) cool(b, dt)
  if (world.time < (world.nextRelax || 0)) return
  world.nextRelax = world.time + 430
  const groups = world.bodies
    .filter((b) => active(b) && !b.cloud && b.matter.length)
    .sort((a, b) => b.mu - a.mu)
  for (const a of groups) {
    if (!world.bodies.includes(a) || a.frozen) continue
    const dyn = Math.sqrt(a.r ** 3 / a.mu)
    if (a.age < Math.min(16000, Math.max(1300, 6 * dyn))) continue
    if (a.bound > a.r * 3) {
      const peak = densestOffset(a)
      if (peak) a.offset = peak
    }
    const center = add(a.p, a.offset || O)
    for (const b of groups) {
      if (
        a === b ||
        !world.bodies.includes(b) ||
        b.frozen ||
        b.mu > a.mu ||
        dist(center, b.p) > a.r * 3 + b.bound
      )
        continue
      const capture = [],
        other = []
      for (let j = 0; j < b.matter.length; j += 16) {
        const p = add(b.p, b.matter.subarray(j, j + 3))
        const v = sub(add(b.v, b.matter.subarray(j + 4, j + 7)), a.v)
        if (dist(p, center) < a.r * 1.32 && dot(v, v) < (1.15 * a.mu) / a.r) capture.push(j)
        else other.push(j)
      }
      if (capture.length < 0.6 * (b.matter.length / 16)) continue
      absorb(a, b, capture)
      if (other.length) {
        const d = new Float32Array(other.length * 16)
        for (const [k, j] of other.entries()) d.set(b.matter.subarray(j, j + 16), k * 16)
        b.matter = d
        recenter(b)
        b.cloud = true
      } else drop(world, b)
      recenter(a)
    }
    // Release outer parcels from a settled core. Ballistic dust is handled
    // by the separate GPU orbit integrator without a pressure timestep.
    const keep = [],
      loose = []
    for (let j = 0; j < a.matter.length; j += 16) {
      const dest = dist(a.matter.subarray(j, j + 3), a.offset || O) > a.r * 1.59 ? loose : keep
      dest.push(j)
    }
    if (keep.length < (0.11 * a.matter.length) / 16) {
      // Retain mutual gravity for a disrupted but still massive group.
      // Only isolated, unbound low-mass sprays can coast as a whole.
      if (a.age > dyn * 13 && a.matter.length < 16 * 96 && a.kinetic > a.mu / a.r) a.cloud = true
      continue
    }
    if (loose.length && a.age > dyn * 12) {
      const c = addBody(world, 'chunk', a.p, a.v)
      c.matter = new Float32Array(loose.length * 16)
      for (const [k, j] of loose.entries()) c.matter.set(a.matter.subarray(j, j + 16), k * 16)
      recenter(c)
      c.age = a.age
      c.cloud = true
      const d = new Float32Array(keep.length * 16)
      for (const [k, j] of keep.entries()) d.set(a.matter.subarray(j, j + 16), k * 16)
      a.matter = d
      recenter(a)
    }
    if (a.bound > a.r * 1.65 || (a.thermal > 0.98 && a.age < dyn * 29)) continue
    if (residual(a) > (0.007 * a.mu) / a.r) continue
    if (groups.some((b) => b !== a && world.bodies.includes(b) && dist(a.p, b.p) < 1.65 * (a.r + b.r)))
      continue
    freeze(a)
  }
}
