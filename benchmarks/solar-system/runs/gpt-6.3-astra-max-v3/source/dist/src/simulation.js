import { captureFrame, seek } from './playback.js'
import { body, solar, Z, tr } from './catalog.js'
import { stride, CAP, sound, cloudOf } from './matter.js'
import {
  add,
  sub,
  len,
  mul,
  zero,
  clamp,
  TAU,
  DAY,
  AU,
  rng,
  rad,
  escape,
  advance,
  unit,
  dot,
  cross,
  rotate,
  encounter,
  lerp,
  smooth,
  mix,
} from './math.js'
import { notice, $ } from './ui.js'
import { action, setting, defaults, initial } from './tools.js'
const copy = structuredClone
const dynamic = (b) => b.cloud && !b.frozen
const lightTime = (b) => Math.sqrt(b.r ** 3 / b.mu)
export function matterCount(list) {
  return list.reduce((n, b) => n + 32 * Math.ceil((b.cloud?.length || 0) / 512), 0)
}
export function impulse(b, fn) {
  if (!b.cloud) return
  const q = b.cloud
  for (let i = 0; i < q.length; i += 16) {
    let p = [q[i], q[i + 1], q[i + 2]],
      v = [q[i + 4], q[i + 5], q[i + 6]]
    const r = fn(p, v, q[i + 7], i)
    if (!r) continue
    if (r.p) q.set(r.p, i)
    if (r.v) q.set(r.v, i + 4)
    if (r.t !== undefined) q[i + 7] = clamp(r.t, -1, 4)
    if (r.remove) q[i + 3] = 0
  }
}
function transformGrains(b, angle, dt) {
  const q = b.cloud
  const N = b.axis,
    c = Math.cos(angle),
    s = Math.sin(angle),
    k = 1 - c,
    decay = Math.exp(-dt / 50000)
  for (let i = 0; i < q.length; i += 16) {
    for (let j = i; j < i + 7; j += 4) {
      const x = q[j],
        y = q[j + 1],
        z = q[j + 2],
        w = (x * N[0] + y * N[1] + z * N[2]) * k
      q[j] = x * c + (N[1] * z - N[2] * y) * s + w * N[0]
      q[j + 1] = y * c + (N[2] * x - N[0] * z) * s + w * N[1]
      q[j + 2] = z * c + (N[0] * y - N[1] * x) * s + w * N[2]
    }
    q[i + 7] *= decay
  }
}
import { overflow, accrete } from './stellar.js'
import { populateBelt } from './belt.js'
import { partition } from './fragments.js'
function consolidate(g, clouds) {
  const live = clouds.filter((b) => !b.dead && !b.dust && !b.stream)
  if (!live.length || g.gesture || !g.gravity || g.nova) return
  const oldest = live.find(
    (b) => b.age >= (b.nextCheck || Math.max(6800, Math.min(15400, lightTime(b) * 13))),
  )
  if (!oldest) return
  const cluster = live.filter(
    (b) => b === oldest || len(sub(b.p, oldest.p)) < Math.max(b.r * 25, oldest.r * 25),
  )
  if (cluster.some((b) => !b.loose && b.age < 3800)) return
  // Limit work during dispersal, and never attach a passing cloud to the spin of its source.
  for (const b of cluster) b.nextCheck = b.age + (b.loose ? 6800 : 3200)
  const room = Math.min(12, 94 - g.bodies.length, Math.floor((CAP - matterCount(g.bodies)) / 32))
  if (room < 1) return
  const parts = partition(cluster, g.gravity, room)
  if (!parts) return
  let heaviest = parts[0]
  for (const b of parts) {
    delete b.nextCheck
    if (!b.loose && b.mu > heaviest.mu) heaviest = b
  }
  const keys = new Set(cluster.map((b) => b.key))
  g.bodies = g.bodies.filter((b) => !keys.has(b.key)).concat(parts)
  if (keys.has(g.selected)) g.select(heaviest.key)
  if (g.pair?.some((key) => keys.has(key))) g.pair = null
  if (keys.has(g.cam.lock)) g.cam.lock = heaviest.key
  if (g.cam.follow?.some((key) => keys.has(key)) && !g.cam.manual) g.track(heaviest)
}
export class Sandbox {
  constructor() {
    this.options = defaults()
    this.active = 'hand'
    this.gravity = 1
    this.hidden = false
  }
  snapshot() {
    const c = this.cam
    return copy({
      bodies: this.bodies,
      selected: this.selected,
      time: this.time,
      paused: this.paused,
      requested: this.requested,
      explicit: this.explicit,
      rate: this.rate,
      camera: {
        center: c.center,
        pitch: c.pitch,
        yaw: c.yaw,
        span: c.span,
        goal: c.goal,
        lock: c.lock,
        focus: c.focus,
        trueScale: c.trueScale,
        scale: c.scale,
        free: c.free,
        eyeFree: c.eyeFree,
      },
    })
  }
  reset() {
    this.gravity = 1
    this.options = defaults()
    this.active = 'hand'
    this.history = []
    this.past = null
    this.manualRate = false
    this.requested = 600
    this.explicit = false
    this.edited = false
    this.paused = false
    this.cam.stop()
    this.cam.extent = 0
    this.cam.lock = 0
    this.cam.manual = false
    this.debug = false
    this.gesture = null
    this.hidden = false
    this.selected = 0
    this.belt = false
    this.rocks = null
    this.sculpt = 0
    this.nova = null
    this.boost = 0
    this.pair = null
    this.pendingLaunch = null
    this.path = null
    this.tutorial = false
    this.time = 0
    this.carry = 0
    this.bodies = []
    this.auto = 0
    $('brush').hidden = $('aim').hidden = $('scenarios').hidden = $('tutor').hidden = true
  }
  enter() {
    this.original = this.snapshot()
    this.box = true
    this.restart()
    let first = false
    try {
      first = !localStorage.getItem('orbitarium-first-flight')
      localStorage.setItem('orbitarium-first-flight', '1')
    } catch {
      first = !this.visited
    }
    if (first) {
      this.teach()
      this.visited = true
    }
  }
  restart() {
    this.reset()
    const { camera, ...state } = copy(this.original)
    Object.assign(this, state)
    Object.assign(this.cam, camera)
    this.belt = true
    if (this.box) {
      this.rocks = populateBelt(this.bodies[0], this.time)
      for (const b of this.bodies) if (b.ring) this.addBand(b)
    }
    this.cam.layout(this.bodies)
    this.ui.mode()
  }
  leave() {
    this.box = false
    this.restart()
  }
  clear() {
    this.reset()
    this.cam.home([], true)
    this.cam.pitch = 0.36
    this.ui.mode()
  }
  system() {
    this.reset()
    this.bodies = solar()
    this.rocks = populateBelt(this.bodies[0], 0)
    this.belt = true
    for (const b of this.bodies) if (b.ring) this.addBand(b)
    this.cam.home(this.bodies, true)
    this.ui.mode()
  }
  denied(b, t) {
    return b.hole
      ? ['laser', 'slice', 'bomb', 'heat', 'material', 'spin', 'anti', 'xray'].includes(t)
      : b.star && ['slice', 'material'].includes(t)
  }
  tool(t) {
    if (this.past) {
      this.replay()
      return
    }
    if (t !== 'xray') for (const b of this.bodies) delete b.xray
    if (this.tutorial && t !== 'hand') this.teach(false)
    this.active = t
    this.pendingLaunch = null
    this.gesture = null
    this.path = null
    $('brush').hidden = $('aim').hidden = true
    if (t === 'sculpt') {
      this.paused = true
      this.sculpt = 0
    }
    if (t === 'nova' && !this.bodies.some((b) => b.star)) {
      const a = body(0, add(this.cam.center, [0, 0, 0]))
      this.bodies.push(a)
      this.cam.fly(a, this.bodies, true)
    }
    this.ui.panel()
  }
  scenario(i) {
    initial(this, i)
  }
  setting(k, v) {
    setting(this, k, v)
  }
  act(type, b, e) {
    return action(this, type, b, e)
  }
  teach(on = true) {
    this.tutorial = on
    $('tutor').hidden = !on
    if (on) {
      this.tool('hand')
      $('tutor').innerHTML =
        '<strong>' +
        tr('Throw a world', 'Arremesse um planeta') +
        '</strong><p>' +
        tr(
          'Hand is selected below. Press and hold Mars inside the gold circle.',
          'A ferramenta Mão está selecionada. Clique em Marte no círculo dourado e segure.',
        ) +
        '</p><button id="skip">' +
        tr('Skip', 'Pular') +
        '</button>'
      const earth = this.bodies.find((b) => b.id === 3),
        mars = this.bodies.find((b) => b.id === 4)
      if (earth && mars && this.bodies.length > 6 && this.cam.span < 2e9) this.cam.home(this.bodies, false)
    }
  }
  wake(b, d = 20) {
    if (!b || b.star || b.hole) return false
    if (!b.cloud) {
      let spare = CAP - matterCount(this.bodies)
      const level = [24, 20, 14, 10, 8].find(
        (k) => k <= d && this.solver.seeds.get(k).sites.length + 32 <= spare,
      )
      if (!level) return false
      this.solver.populate(b, level)
    }
    b.age = 0
    delete b.nextCheck
    b.frozen = false
    return true
  }
  track(a, b, force = false) {
    const c = this.cam
    if (!force && c.manual) return
    c.stop()
    c.lock = 0
    c.manual = false
    c.free = false
    c.follow = [a.key, b?.key]
    c.focus = a.key
  }
  pairUp(a, b) {
    this.pair = [a.key, b.key]
    this.auto = 0
    this.edited = true
    this.track(a, b, true)
    this.explicit = false
  }
  launch(a, id, factor, angle) {
    if (this.bodies.length >= 96) return
    if (this.cam.span > (a.r + body(id).r) * 11) {
      this.pendingLaunch = { key: a.key, id, factor, angle }
      this.cam.fly(a, this.bodies)
      this.cam.flight.duration = 1.5
      return
    }
    const b = body(id),
      right = this.cam.right,
      up = this.cam.up
    const dir = unit(add(right, mul(up, 0.52))),
      T = unit(cross(mul(this.cam.fwd, -1), dir))
    const speed = Math.max(0.18, escape(a, b, this.gravity)) * factor
    encounter(a, b, dir, T, (a.r + b.r) * 2.65, speed, angle * rad, this.gravity)
    this.bodies.push(b)
    this.pairUp(a, b)
    this.paused = false
    this.cam.span = this.cam.goal = (a.r + b.r) * 4.28
    this.cam.center = lerp(a.p, b.p, 0.4)
  }
  encounters() {
    const B = this.bodies
    let near = null,
      safe = 900,
      detailed = 0
    for (let i = 0; i < B.length; i++)
      for (let j = i + 1; j < B.length; j++) {
        let a = B[i],
          b = B[j]
        if (a.dead || b.dead) continue
        if (a.mu < b.mu) [a, b] = [b, a]
        const delta = sub(b.p, a.p),
          d = len(delta),
          v = sub(b.v, a.v),
          s = len(v),
          R = a.r + b.r
        const closing = -dot(v, delta) / Math.max(1, d)
        const gap = Math.max(0, d - R),
          time = gap / Math.max(0.01, closing)
        if (d < R * 1.01 && (b.star || b.hole) && (a.star || a.hole)) {
          if (a.star === b.star || d < Math.max(a.hole ? a.r : b.r, 0.07 * R)) {
            if (b.hole && !a.hole) accrete(b, a)
            else accrete(a, b)
            continue
          }
        }
        if (!a.cloud && !b.cloud && closing > 0 && d < R + 2e3 * s)
          safe = Math.min(safe, Math.max(0.2, (gap * 0.22 + R * 0.03) / Math.max(1, s)))
        const roche = b.r * Math.cbrt(a.mu / b.mu)
        const directed = this.pair?.includes(a.key) && this.pair?.includes(b.key)
        const risky = (d < 2.65 * R || d < 3.6 * roche) && (closing > 0.03 || d < R * 1.07 || a.hole)
        if (b.swarm && d < R * 1.6 && !a.cloud) this.wake(a, 20)
        if (
          !a.tiny &&
          !b.tiny &&
          (risky || (directed && d < 2.81 * R)) &&
          (!a.cloud || !b.cloud || a.frozen || b.frozen)
        ) {
          if (!dynamic(a) && !a.star && !a.hole) this.wake(a, 24)
          if (!dynamic(b) && !b.star && !b.hole) this.wake(b, b.r < a.r * 0.72 && !a.hole ? 14 : 20)
          this.edited = true
        }
        if (directed && gap > R * 5 && closing < 0 && !a.hole) {
          this.pair = null
          this.boost = 0
        }
        if ((directed || risky || (time < 20000 && closing > s * 0.98 && d < 8 * R)) && !a.tiny && !b.tiny) {
          if (!near || time < near.time) near = { a, b, d, s, R, time, gap, closing }
        }
        if ((dynamic(a) || dynamic(b)) && d < 4 * R) detailed = Math.max(detailed, s)
      }
    this.bodies = B.filter((b) => !b.dead)
    return { near, safe, detailed }
  }
  async simulate(dt) {
    if (this.pendingLaunch && !this.cam.flight) {
      const { key, id, factor, angle } = this.pendingLaunch
      this.pendingLaunch = null
      if (this.find(key) && this.cam.lock === key) this.launch(this.find(key), id, factor, angle)
    }
    if (this.past) {
      if (!this.paused) {
        this.cursor += dt * 0.33
        seek(this)
      }
      return 0
    }
    if (this.gesture?.hold && this.active === 'bomb') {
      const e = this.gesture
      const radius = clamp((performance.now() - e.t) / 1500)
      $('aim').hidden = false
      $('aim').textContent = Math.round(radius * 100) + '%'
      $('aim').style.left = e.x + 14 + 'px'
      $('aim').style.top = e.y - 36 + 'px'
    }
    if (this.gesture?.hold) this.act('hold', this.gesture.b, this.gesture)
    if (this.paused || this.gesture?.freeze) return 0
    if (this.cam.follow && !this.cam.manual) {
      let extent = 0
      const primary = this.find(this.cam.follow[0])
      for (let b of this.bodies)
        if (b.cloud && !b.tiny && (this.cam.follow.includes(b.key) || this.cam.follow.includes(b.host))) {
          if (primary && b.host === primary.key) {
            let sep = len(sub(primary.p, b.p)),
              dv = sub(primary.v, b.v)
            if (sep < primary.r * 11 && dot(dv, dv) < (2.4 * primary.mu) / sep)
              extent = Math.max(extent, sep * 0.76)
          }
          const values = []
          for (let j = 0; j < b.cloud.length; j += 16 * 39)
            values.push(Math.hypot(b.cloud[j], b.cloud[j + 1], b.cloud[j + 2]))
          values.sort((a, b) => a - b)
          extent = Math.max(extent, values[Math.floor(0.91 * values.length)] || 0)
        }
      this.cam.extent = extent
    }
    let { near, safe, detailed } = this.encounters()
    const B = this.bodies,
      c = this.cam
    const clouds = B.filter(dynamic)
    let speed = this.requested
    if (near?.a.hole && !c.manual) {
      c.pitch = 0.32
    }
    if (!this.explicit) {
      speed = clouds.some((b) => !b.loose && !b.dust) ? 360 : this.boost || this.requested
      if (clouds.length && clouds.every((b) => b.loose || b.dust)) speed = Math.max(600, speed)
      if (near) {
        const { a, b, d, gap, s, closing, R, time } = near
        const tau = R / Math.max(0.2, escape(a, b), s)
        if (!c.manual && !c.follow) this.track(a, b)
        const watch = clamp(tau * 0.76, 80, 950)
        if (closing > 0 && gap > 0)
          speed = Math.max(watch, Math.min(time * 0.72, Math.max(watch, (gap / Math.max(0.5, s)) * 0.6)))
        else speed = watch * 1.36
        if (clouds.length && closing < 0 && gap > R) speed = Math.max(320, watch)
        if (a.hole && d < 5e5 && !b.cloud) this.wake(b, 20)
        if (gap > 50 * R && closing > 0) speed = Math.max(speed, Math.min(time * 1.55, 5e6))
        if (a.hole) {
          speed = clamp((d / Math.max(1, s)) * 0.36, 48, 520)
          if (!c.manual && c.follow) {
            c.follow = null
            c.yaw = Math.atan2(b.p[1] - a.p[1], b.p[0] - a.p[0]) - 0.34
            c.center = lerp(a.p, b.p, 0.91)
            c.goal = Math.max(92000, d * 0.44)
          }
        }
      }
    }
    if (!this.explicit && !near) {
      for (const b of clouds)
        if (b.paint) {
          speed = clamp(Math.sqrt((b.extent || b.r) ** 3 / b.mu) * 0.32, 400, 5400)
        }
    }
    if (!near && !clouds.length && !this.gesture) this.boost = 0
    if (this.nova) this.supernova(dt)
    if (this.nova && !this.explicit) speed = this.nova.r > 0 ? 2600 : 350
    if (this.tutorial && !this.explicit) speed = 600
    let step = dt * speed
    const stars = B.filter((b) => b.star)
    const holes = B.filter((b) => b.hole)
    if (clouds.length) {
      let h = Math.min(15, safe)
      for (let b of clouds) {
        const travel = b.loose || b.dust ? 0 : detailed
        h = Math.min(h, (b.cloud[11] * 0.177) / (sound(b) + 0.34 * travel), lightTime(b) * 0.017)
        for (let sink of B)
          if (sink.hole || sink.star) {
            const d = len(sub(b.p, sink.p)),
              v = len(sub(b.v, sink.v))
            if (d < 8 * (b.r + sink.r) + 4 * v) h = Math.min(h, (0.26 * sink.r) / Math.max(1, v))
          }
      }
      h = Math.max(0.012, h)
      // CFL ceiling and bounded subcycles. Unused fractions carry into the next frame.
      h = Math.min(h, Math.max(0.01, Math.min(clouds.every((b) => b.paint) ? 12 : 4, speed / 60)))
      const budget = step + (this.carry || 0)
      const n = clamp(Math.floor(budget / h), 1, clouds.every((b) => b.loose || b.dust) ? 24 : 10)
      step = Math.min(budget, n * h)
      this.carry = Math.min(h, budget - step)
      for (const b of clouds) this.annihilate(b, step)
      for (const b of B)
        if (b.frozen) {
          b.cache = b.cloud
          b.cloud = null
        }
      try {
        await this.solver.step(B, step / n, n, this.gravity)
      } finally {
        for (const b of B)
          if (b.cache) {
            b.cloud = b.cache
            delete b.cache
          }
      }
      for (const b of clouds) {
        b.age += step
      }
      this.bodies = B.filter((b) => !b.dead)
      consolidate(this, clouds)
    } else {
      step = Math.min(step, safe * 128)
      const n = clamp(Math.ceil(step / safe), 1, 128)
      for (let k = 0; k < n; k++) advance(B, step / n, this.gravity)
    }
    for (let b of this.bodies) {
      if (b.frozen) transformGrains(b, step * b.spin, step)
      if (b.ripple !== undefined) b.ripple += dt * 2.5
      b.flare *= Math.exp(-dt * 1.5)
    }
    for (const star of stars)
      for (const hole of holes)
        overflow(this.bodies, star, hole, step, CAP - matterCount(this.bodies), this.gravity)
    this.rate = step / dt
    if (this.nova?.r > 0) this.nova.r += step * 14500
    return step
  }
  supernova(dt) {
    const n = this.nova,
      star = this.find(n.key)
    if (!star) {
      this.nova = null
      return
    }
    if (n.r === 0) {
      n.timer += dt
      star.collapse = 1 - smooth(n.timer) * 0.76
      if (n.timer >= 1) {
        n.r = star.r
        n.p = star.p
        Object.assign(star, { mu: star.mu * 0.14, r: star.r * 0.03, collapse: 1, id: 28, flare: 2 })
      }
    } else {
      for (const b of this.bodies) {
        const d = len(sub(b.p, n.p))
        if (b.star || b.hole || d > n.r || n.hit.includes(b.key)) continue
        n.hit.push(b.key)
        if (!this.wake(b, 10)) continue
        const dir = unit(sub(b.p, n.p)),
          power = clamp(AU / d, 0.02, 3)
        impulse(b, (p, v, t) => {
          const f = (power * clamp(-dot(p, dir) / b.r + 0.35) * len(p)) / b.r
          return { v: add(v, mul(dir, f * sound(b) * 0.88)), t: t + 2.3 * f }
        })
      }
      if (n.r > 10 * AU) this.nova = null
    }
  }
  record() {
    if (this.box && !this.past && !this.paused && this.elapsed - (this.stamp || 0) > 0.098) {
      this.stamp = this.elapsed
      this.history.push(captureFrame(this))
      while (this.history.length > 104 || this.history[0]?.at < this.elapsed - 10.3) this.history.shift()
    }
  }
  replay() {
    if (this.past) {
      const { pose, ...live } = this.past
      Object.assign(this, live)
      Object.assign(this.cam, pose)
      this.cam.keys.clear()
      this.playRocks = null
      this.past = null
    } else if (this.history.length) {
      this.past = {
        bodies: this.bodies,
        time: this.time,
        nova: this.nova,
        paused: this.paused,
        pose: structuredClone(this.cam),
        debug: this.debug,
        selected: this.selected,
        requested: this.requested,
        explicit: this.explicit,
        rocks: this.rocks,
      }
      this.cursor = this.history[0].at
      this.paused = false
      this.cam.stop()
      this.cam.lock = 0
      this.cam.free = false
      this.cam.manual = false
      seek(this)
    }
  }
}
export const matterActions = {
  swarm(p, v, r, n) {
    const room = CAP - matterCount(this.bodies) - 64
    if (room < 128 || this.bodies.length >= 96) return
    const b = body(27, p, v),
      rand = rng(b.key * 13),
      pts = []
    for (let i = 0; i < Math.min(n, room); i++) {
      const dir = unit([rand() - 0.5, rand() - 0.5, rand() - 0.5])
      pts.push({ p: mul(dir, r * Math.cbrt(rand())), v: mul(dir, rand() * 0.41) })
    }
    b.mu = clamp(140 * (r / 4500) ** 3, 0.001, 5000)
    b.r = r
    b.tiny = true
    b.swarm = true
    cloudOf(b, pts, r * 0.027)
    this.bodies.push(b)
    this.edited = true
  },
  addBand(b) {
    if (!b.ring) return
    const [lo, hi, rock] = b.ring,
      n = 3500,
      q = new Float32Array(n * 16)
    const rand = rng(222),
      e = unit(cross([0, 1, 0], b.axis)),
      f = cross(b.axis, e)
    for (let j = 0; j < n; j++) {
      const angle = TAU * rand(),
        r = b.r * mix(lo, hi, rand())
      const u = add(mul(e, Math.cos(angle)), mul(f, Math.sin(angle)))
      const v = mul(cross(b.axis, u), Math.sqrt((b.mu * this.gravity) / r))
      q.set(
        [...mul(u, r), (b.mu * 1e-7) / n, ...v, 0, ...u, 0.014 * b.r, 0, 0.01, rock ? 0 : 2, b.key],
        j * 16,
      )
    }
    b.band = q
  },
  rings(step) {
    for (const b of this.bodies) {
      if (!b.band) continue
      const close = this.bodies.find(
        (o) => o !== b && !o.tiny && len(sub(o.p, b.p)) < b.r * b.ring[1] * 1.42 + o.r,
      )
      const q = b.band
      if (
        (close || this.gravity !== 1 || dynamic(b)) &&
        matterCount(this.bodies) + q.length / 16 < CAP - 64
      ) {
        const ring = body(27, b.p.slice(), b.v.slice())
        ring.mu = b.mu * 1e-7
        ring.r = b.r
        ring.tiny = true
        ring.dust = true
        ring.host = b.key
        ring.mat = b.ring[2] ? 0 : 2
        ring.cloud = q
        b.disrupted = true
        b.band = null
        this.bodies.push(ring)
        if (close && !close.star && !close.hole && !close.cloud) this.wake(close, 10)
        continue
      }
      if (!step) continue
      const z = b.axis
      for (let i = 0; i < q.length; i += 16) {
        const r = Math.hypot(q[i], q[i + 1], q[i + 2])
        const angle = step * Math.sqrt(b.mu / r ** 3),
          s = Math.sin(angle),
          c = Math.cos(angle)
        for (let k = i; k < i + 7; k += 4) {
          const x = q[k],
            y = q[k + 1],
            w = q[k + 2]
          q[k] = x * c + (z[1] * w - z[2] * y) * s
          q[k + 1] = y * c + (z[2] * x - z[0] * w) * s
          q[k + 2] = w * c + (z[0] * y - z[1] * x) * s
        }
      }
    }
  },
  annihilate(b, dt) {
    const a = b.anti
    if (!a || !b.cloud || !dt) return
    a.p = add(a.p, mul(a.v, dt))
    const q = b.cloud
    for (let i = 0; i < q.length; i += 16) {
      const d = sub([q[i], q[i + 1], q[i + 2]], a.p),
        t = len(d) / a.r
      if (t < 1 && a.left > 0) {
        a.left -= q[i + 3]
        q[i + 3] = 0
      } else if (t < 1.65) {
        q[i + 7] = Math.max(q[i + 7], 4 * (1.65 - t))
        const u = mul(unit(d), dt * 0.013 * (1.65 - t))
        for (let j = 0; j < 3; j++) q[i + 4 + j] += u[j]
      }
    }
    if (a.left <= 0 || len(a.p) > b.r * 1.3) delete b.anti
  },
}
