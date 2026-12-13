import { AU, C, catalog, DAY, ids, J2000, type Id, type Minor, type Moon, type Planet } from './catalog'
import { satellites, secular, small } from './elements'

export const RAD = Math.PI / 180,
  TAU = 2 * Math.PI
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(x, b))
export const mod = (x: number, m: number) => ((x % m) + m) % m
export type Vec = [number, number, number]
export const zero = (): Vec => [0, 0, 0]
export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k]
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const norm = (a: Vec) => Math.hypot(...a)
export const unit = (a: Vec) => mul(a, 1 / (norm(a) || 1))
export const mix = (a: Vec, b: Vec, k: number): Vec => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
]
export const days = (time: number) => (time - J2000) / (DAY * 1000)
// Physical vectors in J2000 ecliptic xyz (km). Apply this right-handed conversion only at the display boundary.
export const world = ([x, y, z]: Vec): Vec => [x, z, -y]
export const angle = (a: Vec, b: Vec) =>
  norm(a) * norm(b) > 0 ? Math.atan2(norm(cross(a, b)), dot(a, b)) / RAD : undefined
export function kepler(M: number, e: number, limit = 20) {
  if (!Number.isFinite(M) || !Number.isFinite(e) || e < 0 || e >= 1)
    throw RangeError('Invalid elliptic elements')
  const m = mod(M + Math.PI, TAU) - Math.PI
  let E = e < 0.8 ? m : Math.sign(m) * Math.PI
  for (let i = 0; i < Math.min(32, limit); i++) {
    const delta = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E))
    E -= delta
    if (Math.abs(delta) < 1e-12) return E
  }
  throw RangeError('Kepler iteration limit')
}
function poleOf([ra, dec]: readonly [number, number]): Vec {
  const a = ra * RAD,
    d = dec * RAD,
    t = 23.43928 * RAD
  const x = Math.cos(a) * Math.cos(d),
    y = Math.sin(a) * Math.cos(d),
    z = Math.sin(d)
  return [x, Math.cos(t) * y + Math.sin(t) * z, -Math.sin(t) * y + Math.cos(t) * z]
}
const north: Vec = [0, 0, 1]
// Use the spin angular-momentum direction and *positive* spin magnitude. Never negate twice.
export function pole(id: Id): Vec {
  const b = catalog[id]
  if (b.kind === 'moon') {
    const { u, v } = elements(id, J2000)
    return unit(cross(u, v))
  }
  if (!b.pole) return north
  const p = poleOf(b.pole)
  return b.spin! < 0 && p[2] > 0 ? mul(p, -1) : p
}
export interface Orbit {
  a: number
  e: number
  M: number
  u: Vec
  v: Vec
}
function basis(a: number, e: number, w: number, M: number, i: number, node: number, normal?: Vec): Orbit {
  const c = Math.cos(node * RAD),
    s = Math.sin(node * RAD),
    ci = Math.cos(i * RAD),
    si = Math.sin(i * RAD)
  const cx = Math.cos(w * RAD),
    sx = Math.sin(w * RAD)
  let x: Vec = [c, s, 0],
    y: Vec = [-s * ci, c * ci, si]
  if (normal) {
    const p = unit(cross(north, normal)),
      q = cross(normal, p)
    const toEcliptic = ([l, m, n]: Vec) => add(add(mul(p, l), mul(q, m)), mul(normal, n))
    x = toEcliptic(x)
    y = toEcliptic(y)
  }
  return { a, e, M: M * RAD, u: add(mul(x, cx), mul(y, sx)), v: sub(mul(y, cx), mul(x, sx)) }
}
const fixed = new Map<Id, Orbit>()
export function elements(id: Id, time: number): Orbit {
  const b = catalog[id],
    d = days(time)
  if (b.kind === 'planet') {
    const [el, rates] = secular[id as Planet]
    const [a, e, i, L, p, node] = el.map((x, n) => x + (rates[n] * d) / 36525)
    return basis(a * AU, e, p - node, L - p, i, node)
  }
  if (!b.period) throw RangeError('No parent orbit')
  let o = fixed.get(id)
  if (!o) {
    if (b.kind === 'moon') {
      const [parent, , , , a, e, w, M, i, n, , plane] = satellites[id as Moon]
      o = basis(a, e, w, M, i, n, id === 'moon' ? undefined : plane ? poleOf(plane) : pole(parent))
    } else if (id === 'comet') o = basis(b.a!, b.e!, 38, 0, b.i!, 24)
    else {
      const [, jd, a, e, w, m, i, n, period] = small[id as Minor]
      o = basis(a * AU, e, w, m - ((jd - 2451545) * 360) / period, i, n)
    }
    fixed.set(id, o)
  }
  return { ...o, M: o.M + (TAU * d) / b.period }
}
export function atE({ a, e, u, v }: Orbit, E: number): Vec {
  const x = a * (Math.cos(E) - e),
    y = a * Math.sqrt(1 - e * e) * Math.sin(E)
  return [x * u[0] + y * v[0], x * u[1] + y * v[1], x * u[2] + y * v[2]]
}
export function relative(id: Id, time: number): Vec {
  if (id === 'sun') return zero()
  const o = elements(id, time)
  return atE(o, kepler(o.M, o.e))
}
export function position(id: Id, time: number): Vec {
  const b = catalog[id]
  return b.kind === 'moon' ? add(relative(b.parent!, time), relative(id, time)) : relative(id, time)
}
export type Positions = Record<Id, Vec>
export function solarSystem(time: number) {
  const local = {} as Positions,
    helio = {} as Positions
  for (const id of ids) {
    const r = (local[id] = relative(id, time)),
      parent = catalog[id].parent
    helio[id] = parent && parent !== 'sun' ? add(helio[parent], r) : r
  }
  return { local, helio }
}
export const velocity = (id: Id, time: number) =>
  mul(sub(relative(id, time + 1000), relative(id, time - 1000)), 0.5)
export const lightDirection = (v: Vec) => unit(mul(v, -1))
export function spin(id: Id, time: number) {
  const b = catalog[id]
  return b.spin ? mod(days(time) / Math.abs(b.spin), 1) * TAU : 0
}
export function measure(a: Id, b: Id, t: number, observer?: Id) {
  if (!Number.isFinite(t) || a === b) return undefined
  const p = position(a, t),
    q = position(b, t),
    km = norm(sub(p, q))
  if (!(km > 0)) return undefined
  const o = observer ? position(observer, t) : undefined
  return {
    a,
    b,
    observer,
    time: t,
    km,
    au: km / AU,
    light: km / C,
    degrees: o ? angle(sub(p, o), sub(q, o)) : undefined,
  }
}
export function cometActivity(au: number) {
  return clamp((1 / (au * au) - 0.025) / 1.6, 0, 1)
}
