import {
  PI,
  DEG,
  AU,
  add,
  sub,
  mul,
  mad,
  dot,
  cross,
  norm,
  len,
  dist,
  rotate,
  smooth,
  lerp,
  mix,
  clamp,
  O,
  Y,
  Z,
} from './math.js'
import { isMinor, isMoon, isStar } from './catalog.js'
export const HOME = 13.3 * AU,
  HOME_DIR = norm([0.23, 0.49, 1])
const ease = (x) => x * x * x * (10 + x * (-15 + 6 * x))
const logMix = (a, b, t) => Math.exp(mix(Math.log(a), Math.log(b), t))
const orbitDir = (dir, x, y) => {
  const az = rotate(dir, Y, x)
  const pitch = clamp(Math.asin(clamp(az[1], -1, 1)) + y, -1.556, 1.556)
  return add(mul(norm([az[0], 0, az[2]]), Math.cos(pitch)), mul(Y, Math.sin(pitch)))
}
function slerp(a, b, t) {
  const axis = cross(a, b)
  return rotate(a, len(axis) < 1e-7 ? Y : norm(axis), Math.acos(clamp(dot(a, b), -1, 1)) * t)
}
export function basis(dir, up = Y) {
  const right = norm(cross(up, dir))
  return { right, up: norm(cross(dir, right)), forward: mul(dir, -1) }
}
export function arrival(b, world) {
  const star = world.bodies.find(isStar)
  const sun = star && star !== b ? norm(sub(star.p, b.p)) : norm([-0.8, 0.42, 0.36])
  const side = norm(cross(Y, sun))
  let dir = norm(add(mad(mul(sun, 0.48), side, 0.84), mul(Y, 0.22)))
  if (b.key === 'saturn') {
    const along = norm(sub(dir, mul(b.axis, dot(dir, b.axis))))
    dir = norm(mad(along, b.axis, 0.265 * Math.sign(dot(sun, b.axis) || 1)))
    if (dot(dir, sun) < 0.27) dir = norm(mad(dir, sun, 0.2))
  } else if (b.key === 'enceladus') {
    const along = norm(cross(b.axis, sun))
    dir = norm(mad(mad(along, sun, 0.09), b.axis, -0.19))
  } else if (b.key === 'earth') dir = norm(mad(dir, sun, -0.32))
  if (b.key === 'mars') {
    dir = norm(mad(dir, b.axis, -dot(dir, b.axis) - 0.072))
    dir = norm(mad(dir, sun, 0.23 - dot(dir, sun)))
  }
  return { dir, range: b.r * (b.rings.length ? 5.36 : isStar(b) ? 3.85 : 3.96) }
}

// Draw coordinates stay separate from the inertial ones. The radial
// projection changes continuously, independent of membership of the scene.
export class Chart {
  constructor(weight, origin = O) {
    this.w = weight
    this.origin = origin
  }
  map(p) {
    if (!this.w) return p
    const v = sub(p, this.origin),
      d = len(v)
    if (!d) return p
    return mad(this.origin, v, Math.pow((AU * Math.log1p(d / (0.24 * AU))) / d, this.w))
  }
  inverse(q) {
    if (!this.w) return q
    const v = sub(q, this.origin),
      d = len(v)
    if (!d) return q
    let lo = 0,
      hi = Math.max(d * 2, AU * 120)
    for (let i = 0; i < 48; i++) {
      const r = (lo + hi) / 2
      if (r * Math.pow((AU * Math.log1p(r / (0.24 * AU))) / r, this.w) < d) lo = r
      else hi = r
    }
    return mad(this.origin, v, ((lo + hi) * 0.5) / d)
  }
}
function apparent(r, d, w) {
  return Math.exp(w * Math.log(Math.max(1, d / (r * 15))) * 0.795)
}
export class Camera {
  constructor() {
    this.focus = 0
    this.range = HOME
    this.goal = HOME
    this.dir = HOME_DIR
    this.look = null
    this.point = O
    this.trueScale = false
    this.explore = 1
    this.fov = 38
    this.flight = null
    this.intro = 0
    this.manual = false
    this.keys = new Set()
    this.velocity = O
    this.free = false
    this.ride = null
    this.near = null
    this.frames = []
    this.auto = null
    this.pad = 0
  }
  get opening() {
    return this.intro < 10
  }
  get traveling() {
    return !!this.flight
  }
  get wide() {
    return smooth(5e6, HOME * 0.5, this.range)
  }
  snapshot() {
    const { focus, range, goal, dir, point, trueScale, explore, manual, look, free } = this
    return structuredClone({ focus, range, goal, dir, point, trueScale, explore, manual, look, free })
  }
  restore(s) {
    this.cancel()
    Object.assign(this, structuredClone(s))
    this.intro = 11
  }
  cancel() {
    if (this.flight) this.focus = 0
    this.flight = null
    this.auto = null
    this.approach = null
    this.glance = 0
    this.manual = true
    if (this.look && !this.free) this.look = null
  }
  set(p, dir, d, id = 0) {
    this.point = p.slice()
    this.dir = dir
    this.range = this.goal = d
    this.focus = id
    this.look = null
    this.glance = 0
    this.free = false
    this.velocity = O
    this.ride = null
  }
  skip() {
    this.intro = 11
    this.set(O, HOME_DIR, HOME)
  }
  scale(on, world) {
    if (on === this.trueScale) return
    this.trueScale = on
    if (world.solar && !this.free && !this.focus && this.range > AU * 2 && !this.flight) {
      this.goal = on ? AU * 111 : HOME
      this.scaling = true
    }
  }
  fit(world) {
    const list = world.bodies
    if (world.solar) return { p: O, range: this.trueScale ? AU * 111 : HOME }
    if (!list.length) return { p: O, range: 47500 }
    const primary = list.reduce((a, b) => (a.r > b.r ? a : b))
    if (list.length === 1)
      return {
        p: primary.p,
        range: Math.max(primary.r * 5.8, primary.r * (primary.rings[0]?.outer || 1) * 3.2),
      }
    const lo = [Infinity, Infinity, Infinity],
      hi = mul(lo, -1)
    for (const b of list)
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], b.p[k] - b.r)
        hi[k] = Math.max(hi[k], b.p[k] + b.r)
      }
    const p = lerp(lo, hi, 0.5)
    let d = 0
    for (const b of list) d = Math.max(d, dist(b.p, p) + b.r)
    return { p, range: Math.max(500, d * 2.9) }
  }
  fly(b, world) {
    const dest = b ? arrival(b, world) : { ...this.fit(world), dir: HOME_DIR }
    this.travel(b?.id || 0, b?.p || dest.p, dest.dir, dest.range)
  }
  travel(id, p, dir, range, duration = 2.65) {
    this.intro = 11
    this.auto = null
    this.manual = false
    const fromRange = this.range,
      fromDir = mul(this.forward, -1)
    const pivot = this.chart.inverse(mad(this.eye, this.forward, fromRange))
    const fromId = this.flight ? 0 : this.focus
    const target = this.byId.get(id)
    const offset = sub(this.eye, target?.p || this.chart.map(p))
    const radial = len(offset) || fromRange
    const bearing = norm([dot(offset, this.right), dot(offset, this.up), dot(offset, fromDir)])
    const close =
      radial < Math.max(range, fromRange) * 1.4 && Math.max(range / fromRange, fromRange / range) < 30
    this.flight = {
      fromDir,
      fromRange,
      from: pivot,
      fromId,
      range,
      dir,
      p,
      id,
      elapsed: 0,
      radial,
      bearing,
      duration: duration * (close ? 0.68 : 1),
    }
    this.focus = id
    this.free = false
    this.velocity = O
    this.ride = null
    this.look = null
  }
  ringFlight(f, x, y) {
    const axis = f.body.axis
    const point = this.plane(x, y, f.p, axis)
    const off = sub(point, f.p),
      r = len(off) / f.r
    if (r < f.body.rings[0].inner || r > f.body.rings[0].outer) return false
    const side = Math.sign(dot(axis, sub(this.eye, f.p))) || 1
    this.travel(f.body.id, f.body.p, norm(mad(norm(off), axis, side * 0.00038)), r * f.body.r, 2.3)
    this.flight.glance = side
    return true
  }
  iceAim(target, side) {
    const axis = target.axis
    const yaw = Math.asin(clamp(target.r / this.range)) + 0.115
    return norm(mad(rotate(mul(this.dir, -1), axis, yaw), axis, -side * 0.035))
  }
  orbit(x, y) {
    if (this.glance && !this.free) this.startFree()
    this.cancel()
    if (this.free) this.look = mul(orbitDir(mul(this.look, -1), x, y), -1)
    else this.dir = orbitDir(this.dir, x, y)
  }
  zoom(amount) {
    if (this.glance && !this.free) this.startFree()
    this.cancel()
    if (this.free) {
      const step = (this.near?.gap || this.range) * clamp(-amount * 0.001, -0.5, 0.5)
      this.point = this.chart.inverse(mad(this.eye, this.look, step))
      return
    }
    this.goal = clamp(this.goal * Math.exp(clamp(amount * 0.00125, -1.7, 1.7)), 0.01, AU * 450)
  }
  startFree() {
    if (this.free) return
    this.cancel()
    this.free = true
    this.focus = 0
    this.look = this.forward
    this.point = this.chart.inverse(this.eye)
  }
  update(dt, world, width, height, sandbox = false) {
    this.width = width
    this.height = height
    const lookup = (id) => world.bodies.find((b) => b.id === id)
    this.approach = null
    const t = 1 - Math.exp(-dt * 8)
    this.explore = mix(this.explore, this.trueScale ? 0 : 1, t)
    if (Math.abs(this.explore - (this.trueScale ? 0 : 1)) < 0.0005) this.explore = this.trueScale ? 0 : 1
    let rollUp = Y
    const target = lookup(this.focus)
    this.pad = mix(this.pad, sandbox ? -0.046 : 0, t)
    if (this.opening) {
      const s = (this.intro = Math.min(10, this.intro + dt))
      const earth = world.bodies.find((b) => b.key === 'earth'),
        sun = world.bodies.find(isStar)
      const light = norm(sub(sun.p, earth.p))
      const x = smooth(0, 4, s)
      const r0 = 1.35 + x * 0.075
      const rise = Math.asin(1 / r0) + mix(-0.055, 0.067, x)
      const tangent = norm(cross(light, Y))
      const offset = norm(mad(Y, light, -dot(Y, light)))
      const angleDir = norm(add(mul(light, -Math.cos(rise)), mul(offset, Math.sin(rise))))
      const pull = ease(clamp((s - 3.3) / 6.7))
      const pan = smooth(3, 5.8, s)
      const fly = smooth(7.55, 10, s)
      this.point = lerp(earth.p, O, fly)
      this.dir = slerp(
        slerp(angleDir, arrival(earth, world).dir, smooth(3.2, 6.85, s)),
        HOME_DIR,
        smooth(6, 10, s),
      )
      const d = logMix(r0 * earth.r, HOME, pull)
      this.range = this.goal = d
      const nearAim = norm(add(mad(light, tangent, 0.135), mul(Y, -0.02 - 0.045 * x)))
      this.look = slerp(nearAim, mul(this.dir, -1), pan)
      if (s >= 10) this.skip()
    } else if (this.flight) {
      const f = this.flight,
        u = clamp((f.elapsed += dt) / f.duration)
      const dest = lookup(f.id)?.p || f.p
      const start = lookup(f.fromId)?.p || f.from
      // Carry the initial off-axis bearing in camera coordinates. The
      // destination stays on its path to the centre while the chart
      // transitions by several orders of magnitude beneath the camera.
      const q = ease(u)
      this.dir = norm(mad(slerp(f.fromDir, f.dir, q), Y, 0.14 * Math.sin(PI * q)))
      this.look = null
      if (target) {
        const align = smooth(0, 0.42, u)
        const travel = ease(clamp((u - 0.08) / 0.92))
        const distance = logMix(f.radial, f.range, travel)
        const unit = slerp(f.bearing, Z, align)
        this.range = this.goal = logMix(f.fromRange, distance, smooth(0, 0.32, u))
        this.approach = { id: f.id, distance, unit }
        this.point = dest
      } else {
        this.range = this.goal = logMix(f.fromRange, f.range, q)
        // First leave the local system, then pan across the wide field.
        const pan = smooth(0.73, 1, u)
        this.point = lerp(start, dest, pan)
      }
      if (f.glance && target)
        this.look = slerp(mul(this.dir, -1), this.iceAim(target, f.glance), smooth(0.32, 1, u))
      if (u >= 1) {
        this.set(dest, f.dir, f.range, f.id)
        this.flight = null
        this.glance = f.glance || 0
      }
    } else if (this.free) {
      const near = this.near
      if (this.ride) {
        const anchor = lookup(this.ride.id)
        if (anchor) this.point = add(this.point, sub(anchor.p, this.ride.p))
      }
      const keys = this.keys
      const on = (k) => +keys.has('Key' + k)
      const thrust = add(
        mul(this.look, on('W') - on('S')),
        add(mul(this.right, on('D') - on('A')), mul(this.up, on('E') - on('Q'))),
      )
      const speed = Math.max(0.025, (near?.gap || this.range) * 1.15) * (keys.has('ShiftLeft') ? 3.5 : 1)
      this.velocity = lerp(this.velocity, mul(norm(thrust), speed), 1 - Math.exp(-dt * 6))
      const maxTravel = Math.max(0.01, near?.gap ?? this.range) * 0.4
      this.point = mad(this.point, this.velocity, Math.min(dt, maxTravel / (len(this.velocity) || 1)))
      const estimate = Math.max(0.1, Math.max(near?.gap || this.range, near?.body.r || 1))
      this.range = this.goal = logMix(this.range, estimate, 1 - Math.exp(-dt * 3))
    } else if (this.auto && !this.manual) {
      const a = this.auto
      this.point = a.p
      this.focus = a.id || 0
      this.dir = slerp(this.dir, a.dir || this.dir, 1 - Math.exp(-dt * 4))
      this.goal = a.range
      this.range = logMix(this.range, this.goal, 1 - Math.exp(-dt * a.ease))
    } else {
      if (target) {
        this.point = target.p
        this.goal = Math.max(this.goal, 1.052 * target.r)
      }
      this.range = logMix(this.range, this.goal, 1 - Math.exp(-dt * (this.scaling ? 5 : 11)))
      if (Math.abs(1 - this.range / this.goal) < 0.001) this.scaling = false
    }
    if (!target && this.focus && !this.flight) this.focus = 0
    if (!this.flight && this.glance && target) this.look = this.iceAim(target, this.glance)
    this.fov = 38 - 6 * smooth(4e7, HOME, this.range)
    this.focal = (height * 0.5) / Math.tan(0.5 * this.fov * DEG)
    this.cx = width * (0.5 + this.pad * 1.64 * this.wide)
    this.cy = height * (0.5 + this.pad)
    this.chart = new Chart(
      this.explore * smooth(Math.log(8e6), Math.log(HOME), Math.log(this.range)),
      world.origin || O,
    )
    this.eye = this.free ? this.chart.map(this.point) : mad(this.chart.map(this.point), this.dir, this.range)
    const { forward, right, up } = basis(this.look ? mul(this.look, -1) : this.dir, rollUp)
    Object.assign(this, { forward, right, up })
    if (this.approach) {
      const { distance, unit } = this.approach
      this.approach.vector = mul(this.world([unit[0], unit[1], -unit[2]]), distance)
      this.eye = add(this.chart.map(this.point), this.approach.vector)
    }
    this.layout(world)
  }
  layout(world) {
    const chart = this.chart,
      frames = (this.frames = []),
      byId = new Map()
    const nearest = { body: null, gap: Infinity }
    for (const body of world.bodies) {
      const p = chart.map(body.p),
        d = dist(this.eye, p)
      let scale = apparent(body.r, Math.min(d, this.range * 1.65), this.explore)
      if (body.kind === 'gas') scale *= 1 + 0.22 * this.wide * this.explore
      if (isMinor(body))
        scale = Math.min(scale, Math.max(1, d / (body.r * (body.kind === 'comet' ? 405 : 370))))
      scale = mix(1, scale, 1 - smooth(2.2, 6.5, d / this.range))
      if (body.kind === 'hole') scale = mix(1, scale, smooth(2e6, 6e7, this.range))
      const f = { body, p, scale, r: body.r * scale }
      frames.push(f)
      byId.set(body.id, f)
    }
    this.byId = byId
    // Satellites leave the exaggerated local frame smoothly on escape.
    for (const f of frames) {
      const b = f.body,
        a = byId.get(b.parent)
      if (!a || !isMoon(b) || !this.explore) continue
      const v = sub(b.p, a.body.p),
        r = len(v)
      const linked = (1 - smooth(a.body.r * 80, a.body.r * 150, r)) * this.explore
      const radius = Math.min(
        r * a.scale,
        Math.max(a.r * 1.66, r + (0.9 + Math.log1p(r / a.body.r) * 0.45) * a.r),
      )
      const m = smooth(1, 3.5, a.scale) * linked
      f.p = lerp(f.p, mad(a.p, norm(v), radius), m)
      f.scale = mix(f.scale, Math.min(f.scale, a.scale * 1.3), m)
      f.r = f.scale * b.r
    }
    // Local contact and debris share a drawing scale. Constrain enlarged
    // discs in wide views so their limbs can't cross before contact.
    for (let i = 0; i < frames.length; i++)
      for (let j = 0; j < i; j++) {
        const a = frames[i],
          b = frames[j],
          raw = dist(a.body.p, b.body.p),
          touch = a.body.r + b.body.r
        const d = dist(a.p, b.p)
        if (raw < touch * 6 && (a.scale > 1 || b.scale > 1)) {
          const big = a.body.r > b.body.r ? a : b,
            small = a === big ? b : a
          const w = 1 - smooth(touch * 3, touch * 6, raw)
          small.p = lerp(small.p, mad(big.p, sub(small.body.p, big.body.p), big.scale), w)
          small.scale = mix(small.scale, big.scale, w)
          small.r = small.body.r * small.scale
        } else if (a.r + b.r > d * 0.72 && raw > touch && d > 0) {
          const factor = (d * 0.72) / (a.r + b.r)
          a.scale = Math.max(1, a.scale * factor)
          b.scale = Math.max(1, b.scale * factor)
          a.r = a.scale * a.body.r
          b.r = b.scale * b.body.r
        }
      }
    const destination = byId.get(this.approach?.id)
    if (destination) {
      this.eye = add(destination.p, this.approach.vector)
      this.point = this.chart.inverse(mad(this.eye, this.forward, this.range))
    }
    for (const f of frames) {
      if (f.body.loose || f.body.cloud) continue
      const d = dist(this.eye, f.p),
        gap = Math.max(0.001, d - f.r)
      if (gap < nearest.gap) {
        nearest.body = f.body
        nearest.gap = gap
      }
      if (d < f.r * 1.045 && !f.body.cloud) {
        this.eye = mad(f.p, d > 0 ? norm(sub(this.eye, f.p)) : this.dir, 1.045 * f.r)
        if (this.free) {
          this.point = chart.inverse(this.eye)
          this.velocity = O
        }
      }
    }
    this.near = nearest.body ? nearest : null
    this.ride =
      nearest.body && nearest.gap < nearest.body.r * 6
        ? { id: nearest.body.id, p: nearest.body.p.slice() }
        : null
    for (const f of frames) {
      const loc = this.view(sub(f.p, this.eye))
      f.c = loc
      f.z = loc[2]
      f.x = this.cx + (this.focal * loc[0]) / f.z
      f.y = this.cy - (this.focal * loc[1]) / f.z
      f.rad = (f.r * this.focal) / Math.sqrt(Math.max(0.00001, f.z * f.z - f.r * f.r))
      f.visible =
        f.z > 0 &&
        f.x + f.rad * 3 > 0 &&
        f.x - f.rad * 3 < this.width &&
        f.y + f.rad * 3 > 0 &&
        f.y - f.rad * 3 < this.height
    }
  }
  view(v) {
    return [dot(v, this.right), dot(v, this.up), dot(v, this.forward)]
  }
  world(v) {
    return add(mul(this.right, v[0]), add(mul(this.up, v[1]), mul(this.forward, v[2])))
  }
  project(p) {
    const c = this.view(sub(p, this.eye))
    return [this.cx + (this.focal * c[0]) / c[2], this.cy - (this.focal * c[1]) / c[2], c[2]]
  }
  ray(x, y) {
    return norm(this.world([(x - this.cx) / this.focal, (this.cy - y) / this.focal, 1]))
  }
  plane(x, y, p = this.chart.map(this.point), n = this.forward) {
    const ray = this.ray(x, y),
      t = dot(sub(p, this.eye), n) / dot(ray, n)
    return mad(this.eye, ray, Number.isFinite(t) && t > 0 ? t : this.range)
  }
  pick(x, y, pad = 11) {
    let best = null,
      depth = Infinity
    for (const f of this.frames) {
      if (!f.visible || f.body.cloud) continue
      if (Math.hypot(x - f.x, y - f.y) <= Math.max(f.rad, pad) && f.z < depth) {
        best = f
        depth = f.z
      }
    }
    return best
  }
}
