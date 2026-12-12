import { AU, C, catalog, DAY, G, type Id } from './catalog'
import { atE, clamp, kepler, mod, RAD, TAU, type Orbit } from './orbit'

export function daylight(tilt: number, longitude: number, latitude: number) {
  const dec = Math.asin(Math.sin(tilt * RAD) * Math.sin(longitude * RAD))
  const lat = latitude * RAD
  const constant = Math.sin(lat) * Math.sin(dec),
    varying = Math.cos(lat) * Math.cos(dec)
  const horizon = Math.abs(varying) < 1e-12 && Math.abs(constant) < 1e-12
  const hours = horizon
    ? undefined
    : constant >= varying
      ? 24
      : constant <= -varying
        ? 0
        : (24 * Math.acos(clamp(-constant / varying, -1, 1))) / Math.PI
  return { dec: dec / RAD, hours, horizon, noon: 90 - Math.abs(latitude - dec / RAD) }
}
export function phase(degrees: number, tilted: boolean, lunarKm = 384400) {
  const a = mod(degrees, 360) * RAD
  // Sun in +x. Artificial line of nodes at 90° so tilt is visible at new and full.
  const i = tilted ? 5.16 * RAD : 0
  const x = Math.cos(a) * Math.cos(i),
    y = Math.sin(a),
    z = Math.cos(a) * Math.sin(i)
  const frac = clamp((1 - x) / 2, 0, 1)
  return {
    x,
    y,
    z,
    frac,
    waxing: a < Math.PI,
    index: Math.round((a * 4) / Math.PI) % 8,
    sunDeg: (2 * Math.asin(catalog.sun.radius / AU)) / RAD,
    moonDeg: (2 * Math.asin(catalog.moon.radius / lunarKm)) / RAD,
  }
}
export interface Sandbox {
  mass: number
  a: number
  e: number
  kg: number
  body: Id
}
export const baseline: Sandbox = { mass: 1, a: 1, e: 0.0167, kg: 70, body: 'earth' }
export function gravity(massKg: number, radiusKm: number, kg: number) {
  if (!(massKg > 0 && radiusKm > 0 && kg >= 0 && Number.isFinite(kg + massKg + radiusKm)))
    throw RangeError('Physical values outside model')
  const g = (G * massKg) / (radiusKm * 1000) ** 2
  return { g, weight: g * kg }
}
export function twoBody(mass: number, a: number, e: number, fraction: number) {
  if (!(mass >= 0.1 && mass <= 5 && a >= 0.2 && a <= 10 && e >= 0 && e <= 0.9 && Number.isFinite(fraction)))
    throw RangeError('Parameters outside model')
  const M = fraction * TAU,
    E = kepler(M, e)
  const model: Orbit = { a, e, M, u: [1, 0, 0], v: [0, 1, 0] }
  const [x, y] = atE(model, E),
    metres = a * AU * 1000
  const gm = G * mass * catalog.sun.mass!,
    r = metres * (1 - e * Math.cos(E))
  return {
    x,
    y,
    period: (TAU * Math.sqrt(metres ** 3 / gm)) / DAY,
    peri: a * (1 - e),
    apo: a * (1 + e),
    v: Math.sqrt(gm * (2 / r - 1 / metres)) / 1000,
    light: r / (C * 1000),
  }
}
