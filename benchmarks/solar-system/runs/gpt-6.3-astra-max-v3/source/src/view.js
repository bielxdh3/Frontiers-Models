import { add, mul, len, sub, unit, dot, cross, lerp, clamp, smooth, mix, rad, AU, zero } from './math.js'
import { Z } from './catalog.js'
const FULL = 6.55e9
const sizes = [260, 43, 64, 81, 55, 173, 132, 96, 94, 40, 14, 7, 6, 9, 9, 10, 4, 8, 9, 12, 14, 10, 8]
const grid = [
  [0, 0],
  [0.39, 630],
  [0.72, 989],
  [1, 1380],
  [1.52, 1770],
  [2.75, 2160],
  [5.2, 2650],
  [9.54, 3410],
  [19.19, 4160],
  [30, 4980],
  [40, 5510],
]
function warped(d) {
  const x = d / AU,
    i = grid.findIndex((pair) => pair[0] >= x)
  if (i < 1) return i === 0 ? 0 : 5510e6 * (x / 40) ** 0.45
  const [x1, y1] = grid[i - 1],
    [x2, y2] = grid[i]
  return mix(y1, y2, (x - x1) / (x2 - x1)) * 1e6
}
const logmix = (x, y, t) => Math.exp(mix(Math.log(Math.max(0.000001, x)), Math.log(Math.max(0.000001, y)), t))
const angles = (v) => [Math.atan2(v[1], v[0]), Math.asin(clamp(unit(v)[2], -0.999, 0.999))]
const toEye = (y, p) => [Math.cos(y) * Math.cos(p), Math.sin(y) * Math.cos(p), Math.sin(p)]
export class Camera {
  constructor() {
    this.span = this.goal = FULL
    this.yaw = -Math.PI / 2
    this.pitch = 0.53
    this.center = zero()
    this.lock = 0
    this.focus = 0
    this.scale = 0
    this.trueScale = false
    this.intro = 0
    this.keys = new Set()
    this.inertia = zero()
    this.manual = false
    this.free = false
  }
  get aspect() {
    return innerWidth / innerHeight
  }
  get overview() {
    return FULL * Math.max(1, 1.745 / this.aspect)
  }
  heading() {
    return toEye(this.yaw, this.pitch)
  }
  fit(bodies) {
    if (!bodies.length) return { center: zero(), span: 53000 }
    if (bodies.some((b) => b.parent) && bodies.length > 10) return { center: zero(), span: this.overview }
    if (bodies.length === 1) return { center: bodies[0].p, span: bodies[0].r * (bodies[0].ring ? 5.5 : 4) }
    let l = [Infinity, Infinity, Infinity],
      r = l.map((x) => -x)
    for (const b of bodies)
      for (let k = 0; k < 3; k++) {
        l[k] = Math.min(l[k], b.p[k] - b.r)
        r[k] = Math.max(r[k], b.p[k] + b.r)
      }
    return { center: lerp(l, r, 0.5), span: Math.max(len(sub(l, r)) * 1.21, 10) }
  }
  home(bodies, snap = false) {
    const { center, span } = this.fit(bodies)
    this.manual = false
    this.focus = 0
    this.free = false
    this.follow = null
    this.goto(0, center, span, -Math.PI / 2, 0.53, snap ? 0 : 2.4)
  }
  goto(key, center, span, yaw, pitch, duration) {
    this.lock = 0
    this.inertia = zero()
    this.intro = null
    this.free = false
    if (!duration) {
      this.center = center
      this.span = this.goal = span
      this.yaw = yaw
      this.pitch = pitch
      this.lock = key
      this.flight = null
      return
    }
    const turn = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw))
    this.flight = {
      key,
      center,
      start: this.center,
      span,
      from: this.span,
      yaw: this.yaw,
      turn,
      pitch,
      oldPitch: this.pitch,
      duration,
      t: 0,
    }
  }
  fly(b, bodies, immediate = false) {
    if (!b) return
    this.follow = null
    this.manual = true
    this.focus = b.key
    const sun = bodies.find((o) => o.star && o !== b)
    const dir = sun ? unit(sub(sun.p, b.p)) : unit([-1, -0.5, 0.3])
    let yaw = angles(dir)[0] + 1.12,
      pitch = 0.18
    if (b.star) {
      yaw = -1.47
      pitch = 0.12
    }
    if (b.ring) {
      pitch = 0.2
      if (Math.abs(dot(toEye(yaw, pitch), b.axis)) < 0.13) pitch = 0.04
    }
    if (b.id === 16) pitch = -0.16
    this.goto(b.key, b.p, b.r * (b.ring ? 4.98 : b.hole ? 7.5 : 3.29), yaw, pitch, immediate ? 0 : 2.32)
  }
  stop() {
    this.flight = null
    this.autoTarget = 0
    this.manual = true
    this.follow = null
  }
  drag(dx, dy) {
    this.stop()
    this.yaw -= dx * 0.004
    this.pitch = clamp(this.pitch + dy * 0.004, -1.55, 1.55)
  }
  zoom(delta) {
    this.stop()
    if (this.free) {
      this.eyeFree = add(
        this.eyeFree,
        mul(this.fwd, -clamp(delta * 0.0018, -0.78, 0.78) * (this.travel || this.span * 0.22)),
      )
      return
    }
    this.goal = clamp(this.goal * Math.exp(clamp(delta * 0.0013, -1, 1)), 0.01, 3e10)
  }
  map(p) {
    if (!this.warp) return p
    const d = len(p)
    return mul(p, logmix(d, warped(d), this.warp) / (d || 1))
  }
  project(p) {
    const v = mul(sub(p, this.eye), 1 / this.dist),
      d = dot(v, this.fwd)
    return [
      innerWidth * 0.5 + (dot(v, this.right) * this.focal) / d,
      innerHeight * 0.5 - (dot(v, this.up) * this.focal) / d,
      d,
    ]
  }
  ray(x, y) {
    return unit(
      add(
        this.fwd,
        add(
          mul(this.right, (x - innerWidth / 2) / this.focal),
          mul(this.up, (innerHeight / 2 - y) / this.focal),
        ),
      ),
    )
  }
  layout(bodies) {
    const { span } = this,
      table = new Map(bodies.map((b) => [b.key, b]))
    this.warp = (1 - this.scale) * smooth(Math.log(span / 1e7) / Math.log(FULL / 1e7))
    this.tan = mix(0.409, 0.219, this.warp)
    this.dist = span / (2 * this.tan)
    this.focal = (0.5 * innerHeight) / this.tan
    const lock = table.get(this.lock)
    for (const b of bodies) {
      const r = b.r,
        m = sizes[b.id] || 130
      const mag = Math.max(1, (m * 1e6) / r)
      const alpha = clamp(Math.log(mag) / Math.log(Math.max(2, FULL / (r * 9))), 0, 0.87)
      b.draw = r * (1 + (Math.min(mag, Math.max(1, span / (r * 9)) ** alpha) - 1) * (1 - this.scale))
      if (b.cloud || b.hole) {
        const scale = 1 + (Math.max(1, span / (r * 64)) ** 0.73 - 1) * (1 - this.scale)
        b.draw = Math.min(b.draw, r * scale)
      }
      b.pos = this.map(b.p)
    }
    for (const b of bodies) {
      let o = table.get(b.parent)
      if (o && !o.star && len(sub(b.p, o.p)) < b.a * 3) {
        let dif = sub(b.p, o.p),
          R = len(dif)
        const k = clamp(Math.log(span / (8 * o.r)) / Math.log(FULL / (8 * o.r))) * (1 - this.scale)
        const D = logmix(R, o.draw * (o.ring ? 2.72 : 1.28) + (o.draw * 0.089 * R) / o.r, k)
        b.pos = add(o.pos, mul(dif, D / (R || 1)))
        b.draw = Math.min(b.draw, Math.max(b.r, (D - o.draw) * 0.38))
      }
    }
    for (let i = 0; i < bodies.length; i++)
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i],
          b = bodies[j],
          D = len(sub(a.pos, b.pos)),
          r = a.draw + b.draw,
          d = len(sub(a.p, b.p))
        if (D > r * 1.5 && (d > 10 * (a.r + b.r) || a.parent === b.key || b.parent === a.key)) continue
        if (d < 10 * (a.r + b.r)) {
          const t = smooth((10 - d / (a.r + b.r)) / 6),
            s = mix(Math.min(a.draw / a.r, b.draw / b.r), 1, t)
          let base = a.r > b.r ? a : b,
            sat = base === a ? b : a
          sat.pos = lerp(sat.pos, add(base.pos, mul(sub(sat.p, base.p), s)), t)
          a.draw = mix(a.draw, a.r * s, t)
          b.draw = mix(b.draw, b.r * s, t)
        }
        const k = clamp(len(sub(a.pos, b.pos)) / (1.055 * (a.draw + b.draw)))
        a.draw = Math.max(a.r, a.draw * k)
        b.draw = Math.max(b.r, b.draw * k)
      }
    // Keep fragments, disturbed rings and the remnant in a common local frame.
    for (const b of bodies) {
      const o = table.get(b.host)
      if (!o || o === b || len(sub(o.p, b.p)) > o.r * 140) continue
      const f = o.draw / o.r
      b.draw = b.r * f
      b.pos = add(o.pos, mul(sub(b.p, o.p), f))
    }
    let center = lock ? lock.pos : this.map(this.center)
    if (this.flight?.key) {
      const f = this.flight,
        b = table.get(f.key)
      if (b) center = lerp(this.map(f.start), b.pos, f.pan)
    }
    this.fwd = mul(this.heading(), -1)
    this.right = unit(cross(this.fwd, Z))
    this.up = cross(this.right, this.fwd)
    this.eye = sub(center, mul(this.fwd, this.dist))
    if (this.flight)
      for (const b of bodies) {
        if (b.tiny || b.hole) continue
        const delta = sub(this.eye, b.pos),
          h = len(delta)
        if (h < b.draw * 1.07)
          this.eye = add(b.pos, mul(h > 0.00001 ? unit(delta) : this.heading(), b.draw * 1.07))
      }
    if (this.free) this.eye = this.eyeFree
    if (this.intro !== null && this.intro < 5.1) {
      const e = bodies[3],
        sun = bodies[0],
        t = this.intro
      const L = unit(sub(sun.p, e.p)),
        side = unit(cross(L, Z)),
        slope = unit(add(Z, mul(side, -0.16)))
      const h = 1.225 + 0.16 * smooth(t / 5) + 1.45 * smooth((t - 2.9) / 2.2)
      const alpha = Math.asin(1 / h) + mix(-0.06, 0.105, smooth(t / 4.7))
      const eyeDir = add(mul(L, -Math.cos(alpha)), mul(slope, Math.sin(alpha)))
      const pitch = -0.033 - smooth((t - 3.25) / 1.85) * (alpha - 0.033)
      this.eye = add(e.p, mul(eyeDir, e.r * h))
      this.fwd = unit(add(mul(L, Math.cos(pitch)), mul(slope, Math.sin(pitch))))
      this.right = unit(cross(this.fwd, Z))
      this.up = cross(this.right, this.fwd)
      ;[this.yaw, this.pitch] = angles(eyeDir)
      this.span = this.goal = 2 * this.tan * e.r * h
      this.dist = e.r * h
      this.center = e.p
    }
    for (const b of bodies) {
      const [x, y, d] = this.project(b.pos)
      b.sx = x
      b.sy = y
      b.depth = d
      b.px = (this.focal * b.draw) / (this.dist * Math.max(0.00001, d))
      b.visible =
        d > 0 && x > -b.px * 3 && x < innerWidth + b.px * 3 && y > -b.px * 3 && y < innerHeight + b.px * 3
    }
  }
  update(dt, bodies) {
    const lock = bodies.find((b) => b.key === this.lock)
    if (this.intro !== null) {
      this.intro += dt
      if (this.intro >= 5.1) this.goto(0, zero(), this.overview, -Math.PI / 2, 0.53, 4.75)
    }
    if (this.flight) {
      let f = this.flight,
        b = bodies.find((o) => o.key === f.key)
      f.t = clamp(f.t + dt / f.duration)
      const t = smooth(f.t),
        back = f.span > f.from
      f.pan = smooth(back ? (f.t - 0.57) / 0.43 : f.t / 0.43)
      this.span = this.goal = logmix(f.from, f.span, back ? smooth(f.t / 0.98) : smooth((f.t - 0.13) / 0.87))
      this.center = lerp(f.start, b?.p || f.center, f.pan)
      this.yaw = f.yaw + f.turn * t
      this.pitch = mix(f.oldPitch, f.pitch, t) + 0.13 * Math.sin(Math.PI * t)
      if (f.t === 1) {
        this.lock = f.key
        this.flight = null
        if (this.autoTarget === f.key && f.key && !this.manual) {
          this.lock = 0
          this.follow = [f.key]
          this.autoTarget = 0
        }
      }
    } else if (this.follow && !this.manual) {
      const [a, b] = this.follow.map((k) => bodies.find((o) => o.key === k))
      if (a) {
        const d = b ? len(sub(a.p, b.p)) : 0
        this.center = b ? lerp(a.p, b.p, clamp(b.r / (a.r + b.r), 0.18, 0.82)) : a.p
        this.goal = Math.max(
          (this.extent || 0) * 3.32,
          a.r * 4.9,
          b ? b.r * 4.9 : 0,
          (d + a.r + (b?.r || 0)) * 1.18,
        )
        this.center = sub(this.center, mul(this.up || Z, this.goal * 0.062))
      }
    } else if (lock) this.center = lock.p
    if (!this.free) {
      this.goal = Math.max(this.goal, (lock?.draw || 0) * 0.88)
      this.span = logmix(this.span, this.goal, 1 - Math.exp(-dt * 9))
    }
    if ([...this.keys].some((k) => k !== 'shift') || this.free) {
      if (!this.free) {
        this.stop()
        this.eyeFree = this.eye
        this.free = true
        this.lock = 0
        this.focus = 0
      }
      let closest,
        dist = Infinity
      for (const b of bodies) {
        const d = len(sub(this.eyeFree, b.pos)) - b.draw
        if (d < dist) {
          dist = d
          closest = b
        }
      }
      if (closest && dist < closest.draw * 12) {
        if (this.carried === closest.key) this.eyeFree = add(this.eyeFree, sub(closest.pos, this.last))
        this.carried = closest.key
        this.last = closest.pos
      } else this.carried = 0
      const k = (key) => Number(this.keys.has(key)),
        speed =
          Math.min(this.span * 2, Math.max(dist, (closest?.draw || 100) * 0.05)) *
          (this.keys.has('shift') ? 3 : 0.75)
      this.travel = speed
      const dir = add(
        mul(this.fwd, k('w') - k('s')),
        add(mul(this.right, k('d') - k('a')), mul(this.up, k('e') - k('q'))),
      )
      this.inertia = lerp(this.inertia, dir, 1 - Math.exp(-dt * 7))
      this.eyeFree = add(this.eyeFree, mul(this.inertia, dt * speed))
      for (const b of bodies)
        if (len(sub(this.eyeFree, b.pos)) < b.draw * 1.055)
          this.eyeFree = add(b.pos, mul(unit(sub(this.eyeFree, b.pos)), b.draw * 1.055))
    }
    this.layout(bodies)
  }
}
