import { add, sub, dot, cross, len, unit, mul, zero, rotate, clamp } from './math.js'
import { body } from './catalog.js'

// A spatial hash and disjoint sets identify connected matter across all
// progenitors. No impact preset or simulator event participates.
export function islands(sources) {
  const origin = sources[0].p,
    velocity = sources[0].v,
    samples = []
  let cell = 0
  for (const owner of sources) {
    const q = owner.cloud,
      dp = sub(owner.p, origin),
      dv = sub(owner.v, velocity)
    for (let j = 0; j < q.length; j += 16) {
      const h = q[j + 11]
      cell = Math.max(cell, h * 1.46)
      samples.push({
        owner,
        j,
        x: add(dp, q.subarray(j, j + 3)),
        v: add(dv, q.subarray(j + 4, j + 7)),
        m: q[j + 3],
        h,
      })
    }
  }
  const parent = Int32Array.from(samples, (_, i) => i)
  function root(i) {
    while (i !== parent[i]) {
      parent[i] = parent[parent[i]]
      i = parent[i]
    }
    return i
  }
  const bins = new Map(),
    key = (x, y, z) => x + 8192 * y + 67108864 * z
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i],
      p = a.x,
      x = Math.floor(p[0] / cell),
      y = Math.floor(p[1] / cell),
      z = Math.floor(p[2] / cell)
    for (let k = -1; k <= 1; k++)
      for (let l = -1; l <= 1; l++)
        for (let m = -1; m <= 1; m++) {
          const group = bins.get(key(x + k, y + l, z + m))
          if (!group) continue
          for (let j of group) {
            const b = samples[j],
              q = b.x
            const dist2 = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2
            if (dist2 < (0.71 * (a.h + b.h)) ** 2) parent[root(i)] = root(j)
          }
        }
    const bucket = key(x, y, z)
    if (!bins.has(bucket)) bins.set(bucket, [])
    bins.get(bucket).push(i)
  }
  const parts = new Map()
  for (let i = 0; i < samples.length; i++) {
    const k = root(i)
    if (!parts.has(k)) parts.set(k, [])
    parts.get(k).push(samples[i])
  }
  return [...parts.values()].sort((a, b) => b.length - a.length)
}

export function aggregate(group, gravity = 1) {
  let mu = 0,
    center = zero(),
    velocity = zero(),
    temp = 0,
    volume = 0
  const shares = new Map()
  for (const s of group) {
    mu += s.m
    center = add(center, mul(s.x, s.m))
    velocity = add(velocity, mul(s.v, s.m))
    temp += s.m * s.owner.cloud[s.j + 7]
    volume += s.h ** 3 / Math.SQRT2
    shares.set(s.owner, (shares.get(s.owner) || 0) + s.m)
  }
  center = mul(center, 1 / mu)
  velocity = mul(velocity, 1 / mu)
  const origin = [...shares.keys()].sort((a, b) => shares.get(b) - shares.get(a))[0]
  let L = zero(),
    variance = 0,
    I = 0
  const radii = []
  for (const s of group) {
    const dp = sub(s.x, center),
      dv = sub(s.v, velocity)
    L = add(L, mul(cross(dp, dv), s.m))
    radii.push(len(dp) + s.h * 0.49)
  }
  const axis = len(L) > 1e-12 ? unit(L) : origin.axis
  for (const s of group) {
    const d = cross(axis, sub(s.x, center))
    I += s.m * dot(d, d)
  }
  const spin = len(L) / Math.max(I, 1e-20)
  for (const s of group) {
    const w = sub(sub(s.v, velocity), mul(cross(axis, sub(s.x, center)), spin))
    variance += s.m * dot(w, w)
  }
  radii.sort((a, b) => a - b)
  const r = radii[Math.floor(0.992 * group.length)]
  const equivalent = Math.cbrt((3 * volume) / (4 * Math.PI))
  const bound =
    group.length >= 10 &&
    r < 1.6 * equivalent &&
    variance / mu < (0.28 * gravity * mu) / r &&
    spin * spin * r * r < (1.35 * gravity * mu) / r
  return { mu, center, velocity, axis, spin, origin, r, hot: temp / mu, bound, variance: variance / mu }
}

// Rebuild an outer surface from the measured samples, preserving material
// indices. Another encounter can deform and rupture this surface again.
export function hull(b) {
  const q = b.cloud,
    cells = Array.from({ length: 72 * 36 }, () => [])
  for (let j = 0; j < q.length; j += 16) {
    const p = q.subarray(j, j + 3),
      r = len(p)
    if (r < 0.43 * b.r) continue
    const lon = ((Math.atan2(p[1], p[0]) / Math.PI) * 36 + 72) % 72
    const lat = Math.min(35.999, (Math.asin(clamp(p[2] / r, -1, 1)) / Math.PI) * 36 + 18)
    cells[Math.floor(lat) * 72 + Math.floor(lon)].push({ v: mul(p, 1 / r), index: j / 16, r: r / b.r })
  }
  const anchors = new Float32Array(73 * 37 * 12),
    indices = new Uint32Array(anchors.buffer)
  for (let y = 0; y <= 36; y++)
    for (let x = 0; x <= 72; x++) {
      const lon = (x * Math.PI) / 36,
        lat = ((y - 18) * Math.PI) / 36
      const n = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)]
      const a = [1e9, 1e9, 1e9, 1e9],
        ix = [0, 0, 0, 0],
        off = (y * 73 + x) * 12
      const size = clamp(Math.ceil(32 / Math.cbrt(q.length / 16)), 3, 14),
        w = Math.min(36, Math.ceil(size / Math.max(0.01, Math.cos(lat))))
      for (let j = Math.max(0, y - size); j < Math.min(y + size, 36); j++)
        for (let i = x - w; i < x + w; i++) {
          for (const s of cells[j * 72 + ((i + 72) % 72)]) {
            const d = 2 * (1 - dot(s.v, n)) + 0.63 * (1 - s.r) ** 2 + 0.0003
            if (d >= a[3]) continue
            let k = 3
            while (k && a[k - 1] > d) {
              a[k] = a[k - 1]
              ix[k] = ix[k - 1]
              k--
            }
            a[k] = d
            ix[k] = s.index
          }
        }
      const weight = a.map((d) => 1 / d),
        sum = weight.reduce((x, y) => x + y)
      anchors.set([...n, a[0] > 0.2 ? -2 : -1], off)
      indices.set(ix, off + 4)
      anchors.set(
        weight.map((w) => w / sum),
        off + 8,
      )
    }
  return anchors
}
export function partition(sources, gravity = 1, room = 12) {
  if (!sources.length || gravity === 0) return null
  const groups = islands(sources),
    result = [],
    free = [],
    used = new Set()
  for (const group of groups) {
    if (group.length < 10 || result.length >= room) {
      free.push(...group)
      continue
    }
    const state = aggregate(group, gravity)
    if (!state.bound) {
      free.push(...group)
      continue
    }
    result.push({ state, group })
  }
  if (
    !result.length &&
    (sources.every((b) => b.loose) ||
      groups[0].length > sources.reduce((a, b) => a + b.cloud.length / 16, 0) * 0.15)
  )
    return null
  if (free.length) result.push({ state: aggregate(free, gravity), group: free, loose: true })
  const rebuilt = []
  for (const { state, group, loose } of result) {
    const src = state.origin
    const reuse = !used.has(src.key)
    const base = reuse ? src : body(src.id)
    used.add(base.key)
    const b = {
      ...base,
      mu: state.mu,
      p: add(sources[0].p, state.center),
      v: add(sources[0].v, state.velocity),
      r: loose ? Math.max(group[0].h, src.r) : state.r,
      hot: state.hot,
      phase: 0,
      phase0: 0,
      axis: state.axis,
      spin: state.spin,
      mat: src.mat,
      skin: 0,
      cloud: new Float32Array(16 * group.length),
      age: 0,
      settled: !loose,
      frozen: !loose,
      loose: !!loose,
      tiny: !!loose,
      spatial: null,
      spatialClock: 0,
      ring: null,
      band: null,
      initial: 16 * group.length,
      parent: null,
      outer: state.r,
      host: rebuilt[0]?.key || src.host,
      fracture: !reuse || src.fracture,
      shape: null,
      paint: false,
      swarm: false,
      dust: false,
    }
    for (let i = 0; i < group.length; i++) {
      const s = group[i],
        q = s.owner.cloud,
        k = i * 16
      b.cloud.set(q.subarray(s.j, s.j + 16), k)
      const p = sub(s.x, state.center)
      b.cloud.set(p, k)
      b.cloud.set(loose ? sub(s.v, state.velocity) : mul(cross(state.axis, p), state.spin), k + 4)
      if (!s.owner.settled && !s.owner.loose) {
        const axis = s.owner.axis,
          ex = unit(cross([0, 1, 0], axis)),
          u = rotate(ex, axis, s.owner.phase0 || 0)
        const n = q.subarray(s.j + 8, s.j + 11)
        b.cloud.set([dot(n, u), dot(n, cross(axis, u)), dot(n, axis)], k + 8)
      }
    }
    if (!loose && group.length >= 64) b.shape = hull(b)
    rebuilt.push(b)
  }
  return rebuilt
}
