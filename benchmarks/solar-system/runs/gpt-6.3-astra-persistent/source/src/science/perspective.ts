import { DAY, MAX, MIN, type Planet } from './catalog'
import {
  RAD,
  TAU,
  atE,
  elements,
  clamp,
  cross,
  dot,
  mod,
  mul,
  norm,
  position,
  sub,
  unit,
  type Orbit,
} from './orbit'

export type Target = Exclude<Planet, 'earth'>
export type Observer = 'earth' | 'sun'
export const dayMs = DAY * 1000
export const traceLength = 180
export const limitCenter = (t: number) =>
  clamp(t, MIN + (dayMs * traceLength) / 2, MAX - (dayMs * traceLength) / 2)

// Heliocentric J2000 ecliptic nodes. A nearly coplanar orbit has no useful
// visible intersection line. All distances are physical kilometers.
export function eclipticNodes({ a, e, u, v }: Orbit) {
  const node = cross([0, 0, 1], cross(u, v))
  if (norm(node) < Math.sin(0.05 * RAD)) return
  const along = unit(node)
  function point(sign: number) {
    const dir = mul(along, sign)
    return mul(dir, (a * (1 - e * e)) / (1 + e * dot(u, dir)))
  }
  return { ascending: point(1), descending: point(-1) }
}

export function sightline(target: Target, observer: Observer, t: number) {
  const body = position(target, t),
    origin = position(observer, t),
    ray = sub(body, origin)
  const longitude = mod(Math.atan2(ray[1], ray[0]) / RAD, 360)
  const latitude = Math.atan2(ray[2], Math.hypot(ray[0], ray[1])) / RAD
  return { body, origin, ray, longitude, latitude, distance: norm(ray) }
}

// Unwrap longitude by accumulated small steps, never by testing raw 0/360 values.
export const turn = (from: number, to: number) => mod(to - from + 180, 360) - 180
export function skyTrack(target: Target, observer: Observer, mid: number) {
  const start = limitCenter(mid) - (dayMs * traceLength) / 2
  let change = 0,
    previous: number | undefined
  const samples = Array.from({ length: traceLength + 1 }, (_, day) => {
    const time = start + day * dayMs,
      s = sightline(target, observer, time)
    const advance = previous == null ? 0 : turn(previous, s.longitude)
    change += advance
    previous = s.longitude
    return { time, change, advance, ...s }
  })
  return samples.map((sample, i) => {
    const rate =
      i === 0
        ? samples[1].advance
        : i === traceLength
          ? sample.advance
          : (samples[i + 1].advance + sample.advance) * 0.5
    return { ...sample, rate }
  })
}

// Locate a nearby interval with sustained apparent backward motion using the
// same model as the scene. At most about two Mars synodic periods are scanned.
export function reversal(target: Target, t: number) {
  const centers: number[] = []
  let begin: number | undefined
  const start = clamp(t - 820 * dayMs, MIN, MAX - 1640 * dayMs)
  for (let i = 0; i <= 1640; i += 2) {
    const time = start + i * dayMs
    const prev = sightline(target, 'earth', time).longitude
    if (i === 1640) break
    const delta = turn(prev, sightline(target, 'earth', time + 2 * dayMs).longitude)
    if (delta < 0 && begin == null) begin = time
    if (delta >= 0 && begin != null) {
      if (begin !== start) centers.push((time + begin) / 2)
      begin = undefined
    }
  }
  const valid = centers.filter(c => c === limitCenter(c))
  const near = valid.sort((a, b) => Math.abs(a - t) - Math.abs(b - t))[0]
  return near ?? limitCenter(t)
}

export function pathPoints(target: Planet, t: number) {
  const o = elements(target, t)
  return Array.from({ length: 145 }, (_, j) => atE(o, (TAU * j) / 144))
}
