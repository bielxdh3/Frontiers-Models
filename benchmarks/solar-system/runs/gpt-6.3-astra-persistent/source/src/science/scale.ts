import { AU, catalog, children, diameter, type Id, ids } from './catalog'
import { add, clamp, mul, norm, type Positions, type Vec, world, zero } from './orbit'
export type Scale = 'explore' | 'relative'
// One continuous radial transform for all heliocentric points, paths and belt samples.
export const knots = [
  [0, 0],
  [0.39, 12.5],
  [0.72, 18.5],
  [1, 24],
  [1.52, 30],
  [3, 35],
  [5.2, 41.5],
  [9.54, 54.5],
  [19.2, 65],
  [30.1, 76],
  [48, 92],
  [100, 116],
]
export function compress(au: number) {
  for (let i = 1; i < knots.length; i++) {
    const [b, y] = knots[i]
    if (au <= b) {
      const [a, x] = knots[i - 1]
      return x + ((y - x) * (au - a)) / (b - a)
    }
  }
  return 116 + Math.log(au / 100) * 22
}
const rank = Object.fromEntries(
  ids.map(id => [
    id,
    children(catalog[id].parent || 'sun')
      .sort((a, b) => catalog[a].a! - catalog[b].a!)
      .indexOf(id),
  ]),
)
// The same km-to-scene factor for every quantity in relative scale.
export const KM = 2.5 / AU
export function radius(id: Id, blend: number) {
  const b = catalog[id],
    r = b.radius
  const adjusted =
    (b.kind === 'moon' ? 1.03 : b.kind === 'asteroid' || b.kind === 'comet' ? 1.3 : 1.93) *
    Math.pow(r / 6371.0084, 0.375)
  return Math.min(7.95, adjusted) * (1 - blend) + r * KM * blend
}
export const ringRatio = (id: Id) => (catalog[id].ring ? catalog[id].ring![1] / catalog[id].radius : 1)
export function distanceMap(id: Id, km: number, blend: number) {
  const b = catalog[id]
  // Local orbits keep their eccentricity. Display semimajor axes are ranked in parent radii.
  const adjusted =
    b.kind === 'moon' ? ((3.9 + rank[id] * 2.05) * radius(b.parent!, 0) * km) / b.a! : compress(km / AU)
  return adjusted * (1 - blend) + km * KM * blend
}
export function project(id: Id, v: Vec, blend: number): Vec {
  const r = norm(v)
  return r > 0 ? world(mul(v, distanceMap(id, r, blend) / r)) : zero()
}
export function scenePositions(local: Positions, blend: number) {
  const result = {} as Positions
  for (const id of ids) {
    const b = catalog[id],
      r = project(id, local[id], blend)
    result[id] = b.kind === 'moon' ? add(result[b.parent!], r) : r
  }
  return result
}
export function extent(id: Id, blend: number, system = false) {
  const r = radius(id, blend) * ringRatio(id)
  if (!system) return r
  return Math.max(
    r,
    ...children(id).map(k => distanceMap(k, catalog[k].a! * (1 + catalog[k].e!), blend) + radius(k, blend)),
  )
}
export function miniature(id: Id, ref: Id, referenceCM: number) {
  const k = clamp(referenceCM, 0.01, 100000) / diameter(ref)
  return { cm: diameter(id) * k, distanceM: ((catalog[id].a ?? 0) * k) / 100 }
}
