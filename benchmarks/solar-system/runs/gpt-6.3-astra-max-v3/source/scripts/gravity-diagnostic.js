// Independent checks of escape and debris motion using the solver's output.
import { body } from '../src/catalog.js'
import { zero, sub, add, unit, mul, dot, len, cross, encounter, escape, rad } from '../src/math.js'
import { Solver } from '../src/matter.js'
function center(samples) {
  let m = 0,
    p = zero(),
    v = zero()
  for (const s of samples) {
    m += s.m
    p = add(p, mul(s.x, s.m))
    v = add(v, mul(s.v, s.m))
  }
  return { m, p: mul(p, 1 / m), v: mul(v, 1 / m) }
}
export function analyze(list) {
  let samples = []
  for (const b of list) {
    let f = b.cloud
    for (let i = 0; i < f.length; i += 16) {
      samples.push({
        m: f[i + 3],
        x: add(b.p, f.subarray(i, i + 3)),
        v: add(b.v, f.subarray(i + 4, i + 7)),
        temp: f[i + 7],
        weight: f[i + 13] % 1,
      })
    }
  }
  let core = samples.filter((s) => s.weight > 0.055),
    system = center(samples)
  if (!core.length) return { dispersed: true }
  const cells = new Map()
  for (let point of core) {
    const cell = point.x.map((x) => Math.floor(x / 3200)).join()
    if (!cells.has(cell)) cells.set(cell, [])
    cells.get(cell).push(point)
  }
  let remnant = center([...cells.values()].sort((a, b) => b.length - a.length)[0])
  for (let i = 0; i < 6; i++) {
    let inner = core.filter((s) => len(sub(s.x, remnant.p)) < 8500)
    if (inner.length < 30) break
    remnant = center(inner)
  }
  // A second diagnostic uses the system barycentre, with no assumed final remnant.
  const radial = samples
    .map((s) => ({ ...s, r: Math.max(250, len(sub(s.x, system.p))), speed: len(sub(s.v, system.v)) }))
    .sort((a, b) => a.r - b.r)
  let potential = radial.reduce((m, s) => m + s.m / s.r, 0),
    enclosed = 0,
    escapingMass = 0
  for (let s of radial) {
    potential -= s.m / s.r
    if (0.5 * s.speed ** 2 > potential + enclosed / s.r) escapingMass += s.m
    enclosed += s.m
  }
  let bound = samples,
    sorted = samples
      .map((s) => ({ ...s, r: Math.max(250, len(sub(s.x, remnant.p))), speed: len(sub(s.v, remnant.v)) }))
      .sort((a, b) => a.r - b.r)
  // Spherical shell potential, recomputed after removing energetic samples.
  for (let i = 0; i < 8; i++) {
    let phi = 0,
      m = 0
    for (let s of sorted) if (!s.escaped) phi += s.m / s.r
    for (let s of sorted) {
      if (!s.escaped) {
        m += s.m
        phi -= s.m / s.r
      }
      s.escaped = 0.5 * s.speed ** 2 > m / s.r + phi
    }
  }
  bound = sorted.filter((s) => !s.escaped)
  let orbit = 0,
    out = 0,
    h = zero(),
    inner = 0,
    cold = 0
  for (let s of bound) {
    const r = sub(s.x, remnant.p),
      u = sub(s.v, remnant.v),
      L = cross(r, u)
    if (s.r > 8000) out += s.m
    if (s.r < 7300) inner += s.m
    if (s.r > 9000 && dot(L, L) > remnant.m * 6600) {
      orbit += s.m
      h = add(h, mul(L, s.m))
    }
    if (s.temp < 0.05) cold += s.m
  }
  let pct = (x) => +((100 * x) / system.m).toFixed(2)
  return {
    mass: +system.m.toFixed(2),
    barycentricEscape: pct(escapingMass),
    escapePct: pct(system.m - (bound.length ? center(bound).m : 0)),
    innerPct: pct(inner),
    outerBoundPct: pct(out),
    orbitPct: pct(orbit),
    coldBound: pct(cold),
    meanVelocity: system.v.map((x) => +x.toFixed(4)),
    radius90: Math.round(sorted[Math.floor(samples.length * 0.9)].r),
  }
}
export async function bench(settings) {
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
  const gpu = await adapter.requestDevice()
  const solver = await new Solver(gpu).init()
  await solver.prep(24)
  await solver.prep(14)
  const data = []
  for (const [speed, theta, milestones] of settings) {
    const a = body(3),
      b = body(4)
    encounter(
      a,
      b,
      unit([1, 0, 0.55]),
      unit([-0.55, 0, 1]),
      2.76 * (a.r + b.r),
      escape(a, b) * speed,
      theta * rad,
    )
    const list = speed ? [a, b] : [a]
    solver.populate(a, 24)
    solver.populate(b, 14)
    let t = 0
    for (let at of milestones) {
      while (t < at) {
        const dt = speed > 3 && t < 1000 ? 2 : 4,
          k = Math.min(48, Math.ceil((at - t) / dt))
        await solver.step(list, dt, k, 1)
        t += k * dt
      }
      const sample = { speed, theta, t, ...analyze(list) }
      if (t === milestones.at(-1)) {
        const { islands, aggregate, partition } = await import('/src/fragments.js')
        const parts = islands(list)
        sample.connected = parts
          .slice(0, 6)
          .map((g) => ({
            n: g.length,
            massPct: +((aggregate(g).mu / sample.mass) * 100).toFixed(3),
            bound: aggregate(g).bound,
          }))
        const groups = partition(list)
        sample.partition = groups?.map((b) => ({
          kind: b.loose ? 'debris' : 'remnant',
          radius: Math.round(b.r),
          mass: +b.mu.toFixed(2),
        }))
      }
      data.push(sample)
      console.log(JSON.stringify(sample))
    }
  }
  gpu.destroy()
  return data
}
