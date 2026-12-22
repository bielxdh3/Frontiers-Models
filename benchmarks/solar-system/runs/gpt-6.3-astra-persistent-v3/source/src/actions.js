import { add, sub, mul, norm, mad, dot, cross, dist, len, clamp, smooth, PI, G, Y, O } from './math.js'
import { activate, drop, addBody, get } from './dynamics.js'
import { escape } from './impact.js'
import { isSink, isStar, catalog } from './catalog.js'
import { STRIDE } from './matter.js'

export const brushRadius = {
  pull: 0.71,
  spin: 1,
  laser: 0.067,
  heat: 0.31,
  bomb: 0.2,
  slice: 0.055,
  anti: 0.19,
}
const density = [3.2, 7.85, 0.92, 2.74, 0.72]
export function resizeBody(b, mass, radius) {
  if (!(radius > 0 && mass > 0)) return
  const massFactor = mass / b.mu,
    length = radius / b.r,
    vel = Math.sqrt(massFactor / length)
  const d = b.matter
  if (d)
    for (let i = 0; i < d.length; i += STRIDE) {
      for (let j = 0; j < 3; j++) {
        d[i + j] *= length
        d[i + 4 + j] *= vel
      }
      d[i + 3] *= massFactor
      d[i + 11] *= length ** 3
      d[i + 12] *= length
      d[i + 13] *= vel
    }
  if (b.offset) b.offset = mul(b.offset, length)
  if (b.bound) b.bound *= length
  b.mu = mass
  b.r = radius
}
export function convert(b, mat) {
  const mu = ((G * 4) / 3) * PI * b.r ** 3 * density[mat] * 1e12
  resizeBody(b, mu, b.r)
  b.mat = mat
  b.heat = mat === 3 ? 1.35 : 0
  const d = b.matter
  if (d)
    for (let i = 0; i < d.length; i += STRIDE) {
      d[i + 15] = mat
      d[i + 7] = b.heat
    }
}
export function copyBody(world, b) {
  const clone = structuredClone(b)
  clone.id = world.next++
  if (clone.matter) for (let i = 14; i < clone.matter.length; i += STRIDE) clone.matter[i] = clone.id
  world.bodies.push(clone)
  return clone
}
export function surfaceOffset(cam, f, x, y) {
  const ray = cam.ray(x, y),
    center = sub(f.p, cam.eye),
    z = dot(center, ray)
  const closest = sub(mul(ray, z), center)
  const along = Math.sqrt(Math.max(0, f.r * f.r - dot(closest, closest)))
  return mul(mad(closest, ray, -along), 1 / f.scale)
}
export function brushTarget(b, templates) {
  if (!isSink(b) && b.kind !== 'anti') activate(b, templates, 15)
  return b
}
export function rotateBody(b, axis, theta) {
  const spin = theta * Math.sqrt(b.mu / b.r ** 3),
    d = b.matter
  const w = mad(mul(b.axis, b.spin), axis, spin)
  b.spin = len(w)
  b.axis = b.spin > 1e-16 ? norm(w) : Y
  if (!d) return
  for (let i = 0; i < d.length; i += 16) {
    const v = mul(cross(axis, d.subarray(i, i + 3)), spin)
    for (let k = 0; k < 3; k++) d[i + 4 + k] += v[k]
  }
}
// All brushes inject velocity or internal energy into the same live parcels.
// Radius is a fraction of the target radius. A unit of specific energy is MJ/kg.
export function impulse(b, op, point, dir, radius, strength, amount = 1, extra = {}) {
  const d = b.matter
  if (!d) return
  const a = 1 / b.r,
    reach = Math.max(0.015, radius),
    escapeSpeed = escape(b.mu, b.r)
  const binding = 0.5 * escapeSpeed ** 2
  let removed = 0,
    weight = 0
  const shift = extra.shift ? -1 : 1
  for (let i = 0; i < d.length; i += 16) {
    const px = (d[i] - point[0]) * a,
      py = (d[i + 1] - point[1]) * a,
      pz = (d[i + 2] - point[2]) * a
    const depth = px * dir[0] + py * dir[1] + pz * dir[2]
    let distance = Math.sqrt(px * px + py * py + pz * pz)
    let dx = px,
      dy = py,
      dz = pz
    if (op === 'slice') {
      distance = Math.abs(depth)
      dx = dir[0]
      dy = dir[1]
      dz = dir[2]
    } else if (op === 'laser') {
      dx -= dir[0] * depth
      dy -= dir[1] * depth
      dz -= dir[2] * depth
      distance = Math.hypot(dx, dy, dz)
    }
    const width = reach + Math.min(b.loose ? 0.6 : 0.15, d[i + 12] * a * 0.23)
    const w = Math.exp(-1.62 * (distance / width) ** 2)
    if (w < 0.00001 && op !== 'slice') continue
    const den = Math.max(0.014, distance)
    let push = 0,
      energy = 0,
      through = 0
    switch (op) {
      case 'pull':
        push = (-shift * amount * strength * escapeSpeed * 3.6 * w) / den
        energy = amount * strength * w * 0.18
        break
      case 'heat':
        energy = shift * amount * strength * w * (15 + binding * 0.45)
        if (energy > 0) through = -amount * w * escapeSpeed * smooth(1.9, 8, d[i + 7]) * 1.86
        break
      case 'laser': {
        const factor =
          w * amount * strength * (1 - smooth((extra.depth || 0.4) - 0.16, extra.depth || 0.4, depth))
        energy = (binding * 0.88 + 16) * factor
        push = (escapeSpeed * factor * 2.85) / den
        through = escapeSpeed * factor * (depth > 0.7 ? 4.2 : -5.1)
        break
      }
      case 'slice':
        push = Math.sign(depth) * escapeSpeed * (strength * 1.34 + 0.17 * w)
        energy = (0.14 * binding + 2.6) * w
        break
      case 'bomb':
        push = (escapeSpeed * w * strength * (extra.core ? 4.2 : 3.22)) / den
        energy = (binding * 1.52 + 13) * w * strength
        break
      case 'nova':
        energy = (binding * 0.32 + 7) * strength * w
        through = escapeSpeed * strength * (1.4 * w + 0.014)
        push = (escapeSpeed * 0.38 * strength * w) / den
        break
      case 'anti':
        if (distance < radius && removed + d[i + 3] <= extra.budget) {
          removed += d[i + 3]
          d[i + 3] = 0
          continue
        }
        const rim = Math.exp(-((distance - radius) ** 2) / (0.42 * width) ** 2)
        push = (escapeSpeed * rim * 0.082 * strength) / den
        energy = (Math.min(11, binding * 0.078) + 2.5) * strength * rim
        break
    }
    d[i + 4] += dx * push + dir[0] * through
    d[i + 5] += dy * push + dir[1] * through
    d[i + 6] += dz * push + dir[2] * through
    d[i + 7] = clamp(d[i + 7] + energy, 0, 3000)
    weight += w
  }
  if (removed) {
    let n = 0
    for (let i = 0; i < d.length; i += 16)
      if (d[i + 3] > 0) {
        if (n !== i) d.copyWithin(n, i, i + 16)
        n += 16
      }
    b.matter = d.slice(0, n)
    b.mu -= removed
  }
  if (op === 'heat' && extra.shift) b.heat = clamp(b.heat - amount * 1.6, -1, 0)
  if (op === 'heat' && !extra.shift && b.heat < 0) b.heat = Math.min(0, b.heat + amount * 2)
  b.age = 0
  return removed
}

export function carveAntimatter(world, templates, dt) {
  for (const a of world.bodies.filter((b) => b.kind === 'anti')) {
    for (const b of world.bodies) {
      if (b === a || b.kind === 'anti' || b.kind === 'hole' || dist(a.p, b.p) > a.r + b.r * 1.65) continue
      if (isStar(b)) {
        if (dist(a.p, b.p) > b.r + a.r) continue
        const dm = Math.min(a.mu, b.mu)
        b.mu -= dm
        a.mu -= dm
        b.flare = { dir: norm(sub(a.p, b.p)), energy: 35 }
      } else {
        brushTarget(b, templates)
        if (!b.matter?.length) continue
        const point = sub(a.p, b.p)
        const dm = impulse(b, 'anti', point, norm(point), a.r / b.r, clamp(dt / 27, 0.017, 0.65), 1, {
          budget: a.mu,
        })
        const prev = a.mu
        a.mu -= dm
        a.r *= Math.cbrt(Math.max(0, a.mu / prev))
        if (a.mu < b.mu / Math.max(1, b.matter.length / 16) && dist(a.p, b.p) < b.r) a.mu = 0
      }
      if (b.mu <= 0.000000000001) drop(world, b)
      if (a.mu <= 1e-11) {
        drop(world, a)
        break
      }
    }
  }
}
export function pickMatter(cam, x, y, limit = 26) {
  let closest = limit,
    hit = null
  for (const f of cam.frames) {
    const b = f.body,
      d = b.matter
    if (!d) continue
    for (let i = 0; i < d.length; i += 16) {
      const p = cam.project(mad(f.p, d.subarray(i, i + 3), f.scale))
      const r = Math.hypot(x - p[0], y - p[1])
      if (p[2] > 0 && r < closest) {
        closest = r
        hit = { body: b, index: i, point: Array.from(d.subarray(i, i + 3)), f }
      }
    }
  }
  return hit
}
export function separate(world, hit, clone = false) {
  const a = hit.body,
    src = a.matter
  const kept = [],
    taken = []
  const threshold = Math.max(a.r * 0.145, src[hit.index + 12] * 1.6)
  let p = O,
    v = O,
    mu = 0
  for (let i = 0; i < src.length; i += 16) {
    const choose = dist(src.subarray(i, i + 3), hit.point) < threshold
    const dst = choose ? taken : kept
    dst.push(...src.subarray(i, i + 16))
    if (choose) {
      p = mad(p, src.subarray(i, i + 3), src[i + 3])
      v = mad(v, src.subarray(i + 4, i + 7), src[i + 3])
      mu += src[i + 3]
    }
  }
  if (!mu || !kept.length) return clone ? copyBody(world, a) : a
  p = mul(p, 1 / mu)
  v = mul(v, 1 / mu)
  const b = addBody(world, a.key, add(a.p, p), add(a.v, v))
  b.matter = new Float32Array(taken)
  b.mu = mu
  b.r = threshold
  b.age = 0
  b.unstructured = true
  b.offset = O
  b.rings = []
  for (let i = 0; i < taken.length; i += 16)
    for (let k = 0; k < 3; k++) {
      b.matter[i + k] -= p[k]
      b.matter[i + k + 4] -= v[k]
    }
  if (!clone) {
    a.matter = new Float32Array(kept)
    a.mu -= mu
  }
  return b
}

// An isolated cluster can outlive its parent in the ballistic pool. Select
// in screen space, then recover neighbours in 3-D so we never cut through
// an unrelated tidal stream seen behind the first one.
export function pickGrains(world, cam, x, y, tolerance = 10, end = null) {
  const dx = end ? end[0] - x : 0,
    dy = end ? end[1] - y : 0
  const length2 = dx * dx + dy * dy
  let result = null,
    best = tolerance
  for (const c of world.crowds) {
    if (c.kind === 'belt' && cam.range < 1e7) continue
    const d = c.data,
      host = cam.byId.get(c.host)
    const linked = host && c.kind !== 'belt' && c.kind !== 'swarm'
    const scale = linked ? host.scale : 1
    const origin = linked ? mad(host.p, sub(c.p, host.body.p), scale) : cam.chart.map(c.p)
    const step = c.ring && host?.rad < 5 ? 8 : 1
    for (let j = 0; j < d.length; j += 12 * step) {
      const offset = d.subarray(j, j + 3)
      const p = cam.project(c.kind === 'belt' ? cam.chart.map(add(c.p, offset)) : mad(origin, offset, scale))
      if (p[2] <= 0) continue
      // The first end of a slice can be in empty space.
      const u = length2 ? clamp(((p[0] - x) * dx + (p[1] - y) * dy) / length2) : 0
      const gap = Math.hypot(p[0] - x - dx * u, p[1] - y - dy * u)
      if (gap < best) {
        result = {
          crowd: c,
          idx: j,
          point: Array.from(offset),
          scale,
          pixel: p[2] / cam.focal / scale,
          screen: p,
        }
        best = gap
      }
    }
  }
  return result
}
export function reclaim(world, hit, clone = false) {
  const { crowd, point, pixel } = hit,
    src = crowd.data
  const radius = Math.max(pixel * 31, src[hit.idx + 3] * 3.6)
  const chosen = [],
    left = []
  let mu = 0,
    center = O,
    v = O
  for (let i = 0; i < src.length; i += 12) {
    const off = src.subarray(i, i + 3)
    if (chosen.length < 512 && dist(off, point) <= radius) {
      chosen.push(i)
      const mass = src[i + 8]
      mu += mass
      center = mad(center, off, mass)
      v = mad(v, src.subarray(i + 4, i + 7), mass)
    } else left.push(i)
  }
  if (!chosen.length || !mu) return null
  center = mul(center, 1 / mu)
  v = mul(v, 1 / mu)
  const b = addBody(world, 'chunk', add(crowd.p, center), add(crowd.v, v))
  b.matter = new Float32Array(16 * chosen.length)
  b.angle = b.spin = b.age = 0
  b.offset = O
  b.cloud = false
  b.unstructured = true
  b.mu = mu
  b.r = Math.max(
    src[chosen[0] + 3] * 1.1,
    ...chosen.map((i) => dist(src.subarray(i, i + 3), center) + src[i + 3]),
  )
  b.bound = b.r
  b.loose = true
  for (const [k, j] of chosen.entries()) {
    const p = sub(src.subarray(j, j + 3), center),
      dv = sub(src.subarray(j + 4, j + 7), v)
    const m = src[j + 8],
      rad = src[j + 3],
      vol = ((4 * PI) / 3) * rad ** 3
    b.matter.set(
      [
        ...p,
        m,
        ...dv,
        src[j + 7],
        ...mul(p, 1 / b.r),
        vol,
        Math.cbrt(vol) * 1.94,
        Math.max(0.05, 1.9 * Math.sqrt(m / rad)),
        src[j + 9],
        src[j + 10],
      ],
      16 * k,
    )
  }
  if (!clone) {
    const temp = new Float32Array(left.length * 12)
    for (const [k, j] of left.entries()) temp.set(src.subarray(j, j + 12), k * 12)
    crowd.data = temp
    if (crowd.ring) crowd.ring.disturbed = true
    if (crowd.kind === 'belt') crowd.disturbed = true
    if (!temp.length) world.crowds = world.crowds.filter((c) => c !== crowd)
  }
  return b
}
