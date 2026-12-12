import { AU, C, DAY, G, J2000, MAX, MIN, planetElements } from './elements.js'
import { byId as B, bodies } from './catalog.js'
export const rad = Math.PI / 180,
  tau = Math.PI * 2,
  clamp = (x, a, b) => Math.max(a, Math.min(x, b)),
  length = (p) => Math.hypot(...p),
  mul = (p, k) => p.map((x) => x * k),
  add = (p, q) => p.map((x, i) => x + q[i]),
  sub = (p, q) => p.map((x, i) => x - q[i]),
  unit = (p) => mul(p, 1 / (length(p) || 1))
export const days = (t) => (t - J2000) / 86400000
export function solve(m, e, limit = 16) {
  if (!Number.isFinite(m) || !(e >= 0 && e < 1)) throw RangeError('ellipse')
  m %= tau
  let x = e < 0.8 ? m : Math.sign(m) * Math.PI
  for (let j = 0; j < limit; j++) {
    const d = (x - e * Math.sin(x) - m) / (1 - e * Math.cos(x))
    x -= d
    if (Math.abs(d) < 1e-12) return x
  }
  throw RangeError('convergence')
}
// Scientific vectors in ecliptic J2000 axes (km). Always rotate about the parent centre.
export function orbit(b, t) {
  const d = days(t),
    p = planetElements[b.id]
  if (p) {
    const [a, e, i, L, peri, n] = p.slice(0, 6).map((v, j) => v + (p[j + 6] * d) / 36525)
    return { a: a * AU, e, i, n, w: peri - n, m: (L - peri) * rad }
  }
  if (b.el) {
    const [a, e, i, n, w, m] = b.el
    return { a: a * AU, e, i, n, w, m: m * rad + (tau * (d - 9655.5)) / b.period }
  }
  if (b.sat) {
    const [e, w, m, i, n] = b.sat
    return { a: b.a, e, i, n, w, m: m * rad + (tau * d) / b.period }
  }
}
export const axisAzimuth = (id) =>
  ({ earth: 90, saturn: -65, uranus: 164, jupiter: 80, neptune: 22, pluto: 134 })[id] ?? 0
export function point(b, o, E = solve(o.m, o.e)) {
  const { cos, sin, sqrt } = Math,
    x = o.a * (cos(E) - o.e),
    y = o.a * sqrt(1 - o.e ** 2) * sin(E)
  const w = o.w * rad,
    i = o.i * rad,
    n = o.n * rad,
    u = x * cos(w) - y * sin(w),
    v = x * sin(w) + y * cos(w)
  let X = cos(n) * u - sin(n) * v * cos(i),
    Y = sin(n) * u + cos(n) * v * cos(i),
    Z = v * sin(i)
  if (b.parent && b.id !== 'moon') {
    const a = axisAzimuth(b.parent) * rad,
      k = (B[b.parent].tilt || 0) * rad
    const xx = X * cos(k) + Z * sin(k)
    Z = -X * sin(k) + Z * cos(k)
    X = xx * cos(a) - Y * sin(a)
    Y = xx * sin(a) + Y * cos(a)
  }
  return [X, Y, Z]
}
export const world = ([x, y, z]) => [x, z, -y]
export const radius = (b, relative) =>
  relative
    ? b.r / AU
    : b.id === 'sun'
      ? 6.15
      : b.parent
        ? 0.24 + 0.58 * (b.r / 2000) ** 0.55
        : b.type === 'planet'
          ? 0.58 + 1.43 * (b.r / 6371) ** 0.44
          : 0.42 + 0.45 * (b.r / 1200) ** 0.55
export const ringSize = (b) => (b.id === 'saturn' ? 2.34 : b.id === 'uranus' ? 2.03 : 1)
export const span = (a) => 10.8 * Math.log1p((7.3 * a) / AU)
export function display(b, p, relative) {
  if (relative) return mul(p, 1 / AU)
  const r = length(p)
  if (!r) return p
  if (!b.parent) return mul(p, span(r) / r)
  const parent = B[b.parent],
    R = radius(parent, false)
  return mul(
    p,
    (R * ringSize(parent) +
      (0.95 + Math.sqrt(R) * 1.4) * Math.sqrt(r / Math.min(...parent.children.map((id) => B[id].a)))) /
      r,
  )
}
export function evaluate(t, relative = false) {
  let all = {}
  for (let b of bodies) {
    const o = orbit(b, t),
      local = o ? point(b, o) : [0, 0, 0],
      parent = all[b.parent]
    let p = parent ? add(parent.p, local) : local
    const shown = world(display(b, local, relative))
    all[b.id] = {
      o,
      local,
      p,
      r: radius(b, relative),
      v: parent ? add(parent.v, shown) : shown,
      light: unit(world(mul(p, -1))),
    }
  }
  return all
}
export function measure(state, a, b, observer) {
  if (!state[a] || !state[b] || a === b) return null
  const x = state[a].p,
    y = state[b].p,
    km = length(sub(x, y)),
    obs = state[observer]?.p
  let angle = null
  if (obs && observer !== a && observer !== b) {
    const i = unit(sub(x, obs)),
      j = unit(sub(y, obs))
    angle =
      Math.acos(
        clamp(
          i.reduce((s, v, k) => s + v * j[k], 0),
          -1,
          1,
        ),
      ) / rad
  }
  return { km, au: km / AU, seconds: km / C, angle }
}
export function parseRate(raw) {
  const s = String(raw).trim().replace(',', '.')
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s) || Math.abs(+s) > 31557600 || (+s !== 0 && Math.abs(+s) < 0.01))
    return null
  return Number(s)
}
export function tick(c, elapsed) {
  if (!c.playing) return false
  const next = c.t + clamp(elapsed, 0, 500) * c.rate * c.dir
  c.t = clamp(next, MIN, MAX)
  if (next !== c.t) {
    c.playing = false
    return true
  }
  return false
}
export function season(tilt, phase, lat) {
  const dec = Math.asin(Math.sin(tilt * rad) * Math.sin(phase * rad))
  const x = -Math.tan(lat * rad) * Math.tan(dec)
  return { dec: dec / rad, hours: (Math.acos(clamp(x, -1, 1)) * 24) / Math.PI }
}
export function lunar(angle, tilted) {
  const i = tilted ? 5.16 * rad : 0,
    a = angle * rad
  return { fraction: (1 - Math.cos(a) * Math.cos(i)) / 2, offset: Math.asin(Math.cos(a) * Math.sin(i)) / rad }
}
export function experiment(m, a, e, M) {
  const mu = G * m * B.sun.mass,
    r = a * AU * 1000,
    E = solve(M, e),
    dist = r * (1 - e * Math.cos(E))
  return {
    T: (tau * Math.sqrt(r ** 3 / mu)) / DAY,
    q: a * (1 - e),
    Q: a * (1 + e),
    v: Math.sqrt(mu * (2 / dist - 1 / r)) / 1000,
    E,
  }
}
export const gravity = (mass, r) => (G * mass) / (r * 1000) ** 2
export const fmt = (n, lang, dec = 2) =>
  n == null || !Number.isFinite(n)
    ? 'â€”'
    : n.toLocaleString(lang, {
        maximumFractionDigits: dec,
        minimumFractionDigits: 0,
        ...(Math.abs(n) >= 1e10 || (n !== 0 && Math.abs(n) < 0.001)
          ? { notation: 'scientific', maximumFractionDigits: 4 }
          : {}),
      })
