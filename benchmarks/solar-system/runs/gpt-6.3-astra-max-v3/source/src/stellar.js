import { len, unit, mul, add, sub, cross, TAU, lerp, clamp, rng } from './math.js'
import { body } from './catalog.js'

// Estimate stellar overflow from the ratio of surface radius to Roche lobe.
// Gas leaves the facing hemisphere with the local rotation and pressure
// velocity. Its subsequent motion belongs to the same particle integrator.
export function overflow(worlds, star, hole, seconds, available, gravity) {
  const d = len(sub(star.p, hole.p)),
    q = Math.cbrt(star.mu / hole.mu)
  const lobe = (d * 0.49 * q * q) / (0.6 * q * q + Math.log1p(q))
  if (!gravity || star.r < lobe || star.dead || available < 96) return
  const rate = Math.sqrt((star.mu * gravity) / star.r ** 3) * clamp((star.r / lobe - 1) ** 1.5, 0.02, 5)
  star.loss = (star.loss || 0) + seconds * rate
  if (star.loss < 0.003) return
  const fraction = Math.min(0.085, star.loss)
  star.loss = 0
  const dm = fraction * star.mu,
    V = Math.sqrt((star.mu * gravity) / star.r)
  const dir = unit(sub(hole.p, star.p)),
    t = unit(cross(dir, Math.abs(dir[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1])),
    side = cross(dir, t)
  const count = 32,
    rand = rng(star.key * 581 + Math.floor(star.r))
  let gas = worlds.find((b) => b.stream === star.key)
  if (!gas) {
    if (worlds.length >= 95) return
    gas = body(27, add(star.p, mul(dir, star.r)), star.v.slice())
    Object.assign(gas, { tiny: true, stream: star.key, r: star.r, mu: 0, mat: 4, cloud: new Float32Array(0) })
    worlds.push(gas)
  }
  const n = gas.cloud.length
  const cloud = new Float32Array(n + 16 * count)
  cloud.set(gas.cloud)
  let mean = [0, 0, 0],
    dp = [0, 0, 0]
  for (let i = 0; i < count; i++) {
    const theta = TAU * rand(),
      s = 0.14 * Math.sqrt(rand())
    const radial = unit(add(dir, add(mul(t, s * Math.sin(theta)), mul(side, s * Math.cos(theta)))))
    const origin = mul(radial, star.r * (1.02 + 0.06 * rand()))
    const v = add(cross(mul(star.axis, star.spin), origin), mul(radial, V * (0.19 + 0.12 * rand())))
    const p = add(sub(star.p, gas.p), origin),
      u = add(sub(star.v, gas.v), v)
    mean = add(mean, mul(v, 1 / count))
    dp = add(dp, mul(origin, 1 / count))
    cloud.set(
      [...p, dm / count, ...u, 1.4 + rand(), ...radial, star.r * 0.022, 0, 0.04, 4, star.id],
      n + i * 16,
    )
  }
  gas.cloud = cloud
  gas.mu += dm
  gas.spatial = null
  star.mu -= dm
  star.r *= Math.cbrt(1 - fraction)
  star.p = sub(star.p, mul(dp, dm / star.mu))
  star.v = sub(star.v, mul(mean, dm / star.mu))
  star.flare = 0.88
  star.flareDir = dir
}

export function accrete(primary, other) {
  const f = other.mu / (primary.mu + other.mu)
  primary.flareDir = unit(sub(other.p, primary.p))
  primary.ripple = 0
  primary.p = lerp(primary.p, other.p, f)
  primary.v = lerp(primary.v, other.v, f)
  primary.mu += other.mu
  if (!primary.hole) primary.r = Math.cbrt(primary.r ** 3 + other.r ** 3)
  primary.flare = 3
  other.dead = true
}
