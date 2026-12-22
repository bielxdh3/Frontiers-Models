import { G, O, add, sub, mul, mad, dist, clamp, rng } from './math.js'
import { addBody, primary } from './dynamics.js'
import { Programs } from './scenes.js'

function materialize(body, points, spacing, center) {
  const volume = spacing ** 3
  const mu = G * 3.2e12 * volume
  let radius = 0
  for (const p of points) radius = Math.max(radius, dist(center, p) + spacing * 0.27)
  body.mu = mu * points.length
  body.r = radius
  body.matter = new Float32Array(16 * points.length)
  const sound = clamp(1.91 * Math.sqrt(body.mu / radius), 2.8, 68)
  for (let k = 0; k < points.length; k++) {
    const p = sub(points[k], center)
    body.matter.set(
      [...p, mu, 0, 0, 0, 0, ...mul(p, 1 / radius), volume, spacing * 1.94, sound, body.id, 0],
      k * 16,
    )
  }
  body.offset = O
  body.age = 0
  body.angle = 0
  body.spin = 0
  body.bound = radius
  body.unstructured = true
}
export function torus(world) {
  const a = addBody(world, 'chunk', O)
  const arr = [],
    h = 625,
    random = rng(9821)
  for (let i = -23; i <= 23; i++)
    for (let j = -6; j <= 6; j++)
      for (let k = -23; k <= 23; k++) {
        const r = Math.hypot(i, k)
        if ((r - 14.5) ** 2 + j * j > 5.4 ** 2) continue
        arr.push([i, j, k].map((x) => (x + 0.12 * (random() - 0.5)) * h))
      }
  materialize(a, arr, h, O)
  return a
}

export class Sculptor extends Programs {
  torus(w) {
    return torus(w)
  }
  sculpt(x, y) {
    const c = this.cam,
      r = c.range
    if (!this.painting) {
      const parent = primary(this.world, c.point)
      const b = addBody(this.world, 'chunk', c.point, parent?.v || O)
      const spacing = clamp(r * 0.0115, 3, 3200)
      this.painting = {
        b,
        spacing,
        origin: c.point.slice(),
        right: c.right,
        up: c.up,
        front: c.forward,
        cells: new Set(),
        points: [],
        prev: null,
      }
      this.app.paused = true
      this.select(b)
      this.ui.render()
    }
    const s = this.painting,
      scale = r / c.focal / s.spacing
    const radius = clamp(c.height * this.opts.brush * 0.5 * scale, 1.6, 8)
    const px = (x - c.cx) * scale,
      py = (c.cy - y) * scale
    const count = s.prev
      ? Math.max(1, Math.ceil((Math.hypot(px - s.prev[0], py - s.prev[1]) / radius) * 2))
      : 1
    const [ax, ay] = s.prev || [px, py]
    const n = Math.ceil(radius)
    for (let k = 1; k <= count; k++) {
      const xx = ax + ((px - ax) * k) / count,
        yy = ay + ((py - ay) * k) / count
      for (let i = Math.floor(xx) - n; i <= Math.ceil(xx) + n; i++)
        for (let j = Math.floor(yy) - n; j <= Math.ceil(yy) + n; j++)
          for (let z = -n; z <= n; z++) {
            if ((i - xx) ** 2 + (j - yy) ** 2 + z * z > radius * radius) continue
            const id = i + 8192 * j + 67108864 * z
            if (s.cells.has(id) || s.points.length >= 10000) continue
            const point = mul(mad(mad(mul(s.right, i), s.up, j), s.front, z), s.spacing)
            s.cells.add(id)
            s.points.push(point)
          }
    }
    s.prev = [px, py]
    const center = mul(s.points.reduce(add, O), 1 / s.points.length)
    s.b.p = add(s.origin, center)
    materialize(s.b, s.points, s.spacing, center)
  }
  releaseShape() {
    const s = this.painting
    if (!s) return
    this.painting = false
    this.app.paused = false
    this.focus(s.b, 4.1, 9)
    this.ui.render()
  }
}
