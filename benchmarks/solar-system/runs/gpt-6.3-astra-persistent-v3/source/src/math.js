// Cartesian coordinates in km. Time in seconds. mu is GM in km³/s².
export const PI = Math.PI,
  TAU = PI * 2,
  DEG = PI / 180,
  G = 6.6743e-20,
  AU = 149597870.7,
  DAY = 86400
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a, b, t) => a + (b - a) * t
export function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
export const mad = (a, b, t) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t]
export const lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const len = (a) => Math.sqrt(dot(a, a)),
  dist = (a, b) => len(sub(a, b))
export const norm = (a) => mul(a, 1 / (len(a) || 1))
export const rotate = (a, k, t) =>
  add(mul(a, Math.cos(t)), add(mul(cross(k, a), Math.sin(t)), mul(k, dot(k, a) * (1 - Math.cos(t)))))
export function rng(seed = 1) {
  let x = seed >>> 0
  return () => {
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    return (x >>> 0) / 4294967296
  }
}
export const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  O = [0, 0, 0]
