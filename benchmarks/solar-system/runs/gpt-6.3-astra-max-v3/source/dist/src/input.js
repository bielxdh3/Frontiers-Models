import {
  add,
  sub,
  len,
  mul,
  clamp,
  TAU,
  rad,
  unit,
  dot,
  cross,
  lerp,
  smooth,
  mix,
  zero,
  escape,
  encounter,
  rng,
  rotate,
} from './math.js'
import { intercept } from './targeting.js'
import { body, name, tr, Z } from './catalog.js'
import { $, notice } from './ui.js'
import { cloudOf, CAP } from './matter.js'
import { matterCount, impulse } from './simulation.js'
function worldAt(c, x, y, reference, up = false) {
  const dir = c.ray(x, y),
    plane = up || Math.abs(dot(dir, Z)) < 0.06 ? c.fwd : Z
  const t = dot(sub(reference, c.eye), plane) / dot(plane, dir)
  let target = add(c.eye, mul(dir, t > 0 ? t : c.dist))
  if (!c.warp) return target
  let a = 0,
    b = 2e12,
    R = len(target)
  for (let i = 0; i < 45; i++) {
    const x = (a + b) / 2
    if (c.map([x, 0, 0])[0] < R) a = x
    else b = x
  }
  return mul(unit(target), 0.5 * (a + b))
}
function surface(c, b, x, y) {
  const ray = c.ray(x, y),
    d = sub(b.pos, c.eye)
  const v = sub(mul(ray, dot(ray, d)), d)
  const off = sub(v, mul(ray, Math.sqrt(Math.max(0, b.draw ** 2 - dot(v, v)))))
  return mul(unit(off), b.r)
}
function relevant(g, p, ignore) {
  let best,
    score = -1
  for (const b of g.bodies) {
    if (b === ignore || b.tiny) continue
    const dist = len(sub(p, b.p)),
      w = b.mu / Math.max(b.r ** 2, dist ** 2)
    if (w > score) {
      score = w
      best = b
    }
  }
  return best
}
function parked(b, o, orbital, g) {
  if (!o) return zero()
  if (!orbital) return o.v.slice()
  const r = sub(b.p, o.p)
  return add(
    o.v,
    mul(unit(cross(Z, r)), Math.sqrt((g.gravity * (o.mu + b.mu)) / Math.max(len(r), b.r + o.r))),
  )
}
function hint(g, x, y, w, text, line = false) {
  const el = $('brush')
  el.hidden = false
  el.style.left = x + 'px'
  el.style.top = y + 'px'
  el.style.width = w + 'px'
  el.style.height = (line ? 1 : w) + 'px'
  el.style.transform = 'translate(-50%,-50%)'
  el.style.borderRadius = line ? '0' : '100%'
  $('aim').hidden = !text
  if (text) {
    $('aim').style.left = clamp(x + 24, 10, innerWidth - 280) + 'px'
    $('aim').style.top = clamp(y - 52, 10, innerHeight - 120) + 'px'
    $('aim').textContent = text
  }
}
function trajectory(g, b, v, stop) {
  const c = g.cam
  let p = b.p.slice(),
    t = 0
  const length = stop ? len(sub(b.p, stop.p)) : Math.max(b.r * 10, c.span * 0.64)
  const dt = length / Math.max(0.15, stop ? len(sub(v, stop.v)) : len(v)) / 95
  g.path = [c.map(p)]
  for (let i = 0; i < 128; i++) {
    let a = zero(),
      finish = false
    for (const o of g.bodies) {
      if (o === b || o.tiny) continue
      const d = sub(add(o.p, mul(o.v, t)), p),
        r = len(d)
      if (r < b.r + o.r) {
        finish = true
        break
      }
      a = add(a, mul(d, (g.gravity * o.mu) / r ** 3))
    }
    if (finish) break
    p = add(p, mul(add(v, mul(a, dt * 0.5)), dt))
    v = add(v, mul(a, dt))
    t += dt
    g.path.push(c.map(p))
  }
}
function aim(g, e, speed, dir) {
  const b = e.b,
    c = g.cam
  const [x, y] = c.project(c.map(b.p))
  const p = c.project(add(c.map(b.p), mul(dir, c.span * 0.09)))
  let dx = p[0] - x,
    dy = p[1] - y,
    r = Math.hypot(dx, dy) || 1
  dx /= r
  dy /= r
  let target,
    dist = Infinity,
    off = 0
  for (const o of g.bodies) {
    if (o === b || !o.visible || o.tiny) continue
    const vx = o.sx - x,
      vy = o.sy - y,
      D = vx * dx + vy * dy
    const miss = vy * dx - vx * dy,
      window = Math.max(o.px + Math.min(b.px, 36), 32)
    if (D >= -o.px && D < dist && Math.abs(miss) < window * 1.34) {
      target = o
      dist = D
      off = clamp(miss / window, -0.985, 0.985)
    }
  }
  e.target = target
  e.speed = speed
  e.fitted = null
  let text = speed.toFixed(1) + ' km/s'
  if (target) {
    const T = target,
      R = b.r + T.r,
      D = len(sub(b.p, T.p)),
      unitD = unit(sub(b.p, T.p))
    let v = Math.sqrt(speed * speed + escape(b, T, g.gravity) ** 2 * Math.max(0, 1 - R / Math.max(D, R)))
    const side = unit(cross(c.fwd, unitD))
    const tang = clamp((v * R * off) / Math.max(D, R), -speed * 0.98, speed * 0.98)
    e.velocity = add(T.v, add(mul(unitD, -Math.sqrt(speed ** 2 - tang ** 2)), mul(side, tang)))
    e.off = off
    e.side = side
    if (D > R * 100 && g.bodies.length > 2) {
      const last = g.solution
      if (
        !last ||
        last.target !== target.key ||
        last.b !== b.key ||
        performance.now() - last.at > 152 ||
        len(sub(last.start, b.p)) > D * 0.08
      ) {
        g.solution = {
          at: performance.now(),
          target: target.key,
          b: b.key,
          start: b.p,
          ...intercept(g.bodies, b, target, e.velocity, g.gravity, off, side),
        }
      }
      if (g.solution.flight) {
        e.velocity = g.solution.velocity
        e.fitted = g.solution.flight
      }
    }
    if (e.fitted) {
      const effective = len(sub(e.velocity, T.v))
      text = effective.toFixed(1) + ' km/s'
      v = Math.sqrt(effective ** 2 + escape(b, T, g.gravity) ** 2 * (1 - R / D))
    }
    text +=
      '  →  ' +
      name(T.id) +
      ' · ' +
      v.toFixed(1) +
      ' km/s · ' +
      Math.round(Math.asin(Math.abs(off)) / rad) +
      '°'
    hint(g, T.sx, T.sy, Math.max(32, 2 * T.px + 14), text)
  } else {
    e.velocity = add(parked(b, relevant(g, b.p, b), !e.create || g.options.orbit, g), mul(dir, speed))
    hint(g, e.x, e.y, 10, text)
  }
  if (e.fitted) g.path = e.fitted.map((p) => c.map(p))
  else trajectory(g, b, e.velocity, target)
}
function finishThrow(g, e) {
  const b = e.b,
    aimed = e.handle || e.create
  const still = !e.moved || (!aimed && performance.now() - e.last > 185)
  const o =
    e.target ||
    g.bodies.find(
      (a) => a !== b && a.visible && Math.hypot(a.sx - e.x, a.sy - e.y) < Math.max(18, a.px + b.px * 0.56),
    )
  if (
    o &&
    ((!e.handle && Math.hypot(o.sx - e.x, o.sy - e.y) < Math.max(27, o.px + b.px * 0.58)) ||
      len(sub(o.p, b.p)) < o.r + b.r)
  ) {
    const R = b.r + o.r
    const dir = unit(sub(e.origin, o.p))
    const v = len(dir) > 0.1 ? dir : g.cam.right
    b.p = add(o.p, mul(v, R * 2.72))
    if (!still) {
      const speed = Math.sqrt((e.speed || 10) ** 2 + escape(o, b, g.gravity) ** 2 * (1 - 1 / 2.72))
      encounter(o, b, v, unit(cross(g.cam.fwd, v)), R * 2.72, speed, Math.asin(e.off || 0), g.gravity)
    } else b.v = parked(b, o, true, g)
    g.cam.span = g.cam.goal = R * 4.15
    g.cam.center = lerp(o.p, b.p, 0.35)
  } else if (o && !still && e.fitted) {
    b.v = intercept(g.bodies, b, o, e.velocity, g.gravity, e.off || 0, e.side, e.speed).velocity
  } else b.v = still ? parked(b, relevant(g, b.p, b), !e.create || !!g.options.orbit, g) : e.velocity || b.v
  if (o && !still) g.pairUp(o, b)
  else if (o && still && !e.create) {
    g.track(o, b, true)
    g.paused = true
  }
  g.solution = null
  b.parent = null
  g.edited = true
  if (g.tutorial) g.teach(false)
}
function sculpt(g, e) {
  const c = g.cam
  g.paused = true
  let b = g.find(g.sculpt)
  if (!b) {
    if (g.bodies.length >= 96) return
    b = body(27, c.center.slice())
    b.r = c.span * 0.15
    b.mu = 398600 * (b.r / 6371) ** 3
    b.cloud = new Float32Array(0)
    b.voxels = new Set()
    b.paint = true
    b.brushStep = c.span * 0.009
    g.sculpt = b.key
    g.bodies.push(b)
  }
  const h = b.brushStep,
    w = h * 3.4 * g.options.brush
  const center = worldAt(c, e.x, e.y, c.center, true)
  if (e.sample && len(sub(e.sample, center)) < h * 1.3) return
  e.sample = center
  const base = sub(center, b.p)
  b.extent = Math.max(b.extent || b.r, len(base))
  const res = []
  const limit = Math.min(12500 - b.cloud.length / 16, CAP - matterCount(g.bodies) - 64)
  const m = 398600 * (h / 6371) ** 3 * 0.14,
    spacing = h / Math.SQRT2
  const [x, y, z] = base.map((v) => Math.round(v / spacing)),
    n = Math.ceil(w / spacing)
  for (let i = x - n; i <= x + n; i++)
    for (let j = y - n; j <= y + n; j++)
      for (let k = z - n; k <= z + n; k++) {
        if ((i + j + k) & 1 || res.length >= limit * 16) continue
        const key = i * 1048576 + j * 1024 + k
        if (b.voxels.has(key)) continue
        const p = mul([i, j, k], spacing)
        if (len(sub(p, base)) > w) continue
        b.voxels.add(key)
        res.push(...p, m, 0, 0, 0, 0, ...mul(p, 1 / b.r), h, 0, 0.09, 0, b.key)
      }
  let a = new Float32Array(b.cloud.length + res.length)
  a.set(b.cloud)
  a.set(res, b.cloud.length)
  b.cloud = a
  b.mu = (a.length / 16) * m
}
export const gestures = {
  press(e) {
    if (!this.box || this.past || e.button === 2) {
      this.gesture = { x: e.x, y: e.y, b: this.hit(e.x, e.y), button: e.button, orbit: true }
      return
    }
    const k = this.active,
      c = this.cam
    const handle = !!e.target.closest('#handle')
    const grain = handle ? null : pickMatter(this, e.x, e.y)
    let b = handle ? this.find(this.selected) : grain?.b || this.hit(e.x, e.y)
    if (this.denied(b || {}, k)) {
      notice(tr('Unavailable on this body', 'Indisponível neste corpo'))
      return
    }
    if (k === 'gravity' || (k === 'nova' && !b?.star)) return
    const now = performance.now()
    const a = (this.gesture = {
      x: e.x,
      y: e.y,
      x0: e.x,
      y0: e.y,
      t: now,
      last: now,
      shift: e.shiftKey,
      b,
      handle,
    })
    if (k === 'hand' && !b) {
      a.orbit = true
      this.select(0)
      return
    }
    if (k === 'sculpt') {
      sculpt(this, a)
      return
    }
    if (k === 'swarm') {
      a.freeze = true
      return
    }
    if (k === 'hole' && b?.hole) {
      this.bodies = this.bodies.filter((o) => o !== b)
      this.select(0)
      return
    }
    if (k === 'bodies' || k === 'hole') {
      if (this.bodies.length >= 96) return
      const p = worldAt(c, e.x, e.y, c.map(c.center))
      const other = relevant(this, p)
      b = a.b = body(k === 'hole' ? 26 : this.options.body, p)
      if (k === 'hole') b.mu = 398600.44 * 10 ** this.options.holeMass
      b.v = parked(b, other, this.options.orbit, this)
      this.bodies.push(b)
      this.edited = true
      if (this.bodies.length === 1 && b.r * 2 > c.span * 0.78) c.fly(b, this.bodies, true)
      c.layout(this.bodies)
      a.create = true
      a.freeze = true
      if (k === 'hole') {
        a.freeze = false
        this.paused = false
        return
      }
    }
    if (!b && k === 'slice') {
      b = a.b =
        this.find(this.selected) || this.bodies.filter((b) => b.visible).sort((a, b) => b.px - a.px)[0]
    }
    if (!b) return
    if (k === 'hand' && this.clickKey === b.key && now - this.clickTime < 380) {
      c.fly(b, this.bodies)
      this.select(b.key)
      this.gesture = null
      return
    }
    const part = k === 'clone' && detach(this, b, grain?.p, true)
    if (part) {
      a.b = b = part
      a.freeze = true
    }
    if (k === 'clone' && !part) {
      if (matterCount(this.bodies) + (b.cloud?.length || 0) / 16 > CAP - 32 || this.bodies.length >= 96) {
        this.gesture = null
        return
      }
      const clone = structuredClone(b)
      clone.key = body(b.id).key
      clone.parent = null
      this.bodies.push(clone)
      b = a.b = clone
      a.freeze = true
      this.edited = true
    }
    a.origin = b.p.slice()
    a.pick = grain?.p
    a.local = a.pick || surface(c, b, e.x, e.y)
    a.begin = a.local
    a.from = c.map(b.p)
    a.pixel = b.px
    if (k !== 'xray' || !this.pair) this.select(b.key)
    if (['hand', 'clone', 'bodies'].includes(k)) return
    if (k === 'slice' || k === 'ring') a.freeze = true
    if (['pull', 'heat', 'laser', 'bomb'].includes(k)) a.hold = true
    this.act('start', b, a)
    if (a.hold) this.act('hold', b, a)
  },
  move(e) {
    const a = this.gesture,
      k = this.active,
      c = this.cam
    if (!a) {
      if (k === 'launch') this.path = null
      if (!this.box || this.past || e.target.tagName !== 'CANVAS' || ['gravity', 'hand'].includes(k)) {
        $('brush').hidden = $('aim').hidden = true
        return
      }
      const b = this.hit(e.x, e.y),
        size = b?.px || 60
      if (k === 'launch' && b) {
        const projectile = body(this.options.projectile)
        const n = unit(add(c.right, mul(c.up, 0.52))),
          T = unit(cross(mul(c.fwd, -1), n))
        const speed = Math.max(0.18, escape(b, projectile, this.gravity)) * this.options.power
        encounter(
          b,
          projectile,
          n,
          T,
          (b.r + projectile.r) * 2.65,
          speed,
          this.options.angle * rad,
          this.gravity,
        )
        trajectory(this, projectile, projectile.v, b)
      }
      let w =
        k === 'laser'
          ? size * 0.2
          : k === 'heat'
            ? size * 0.53
            : k === 'sculpt'
              ? innerHeight * 0.061 * this.options.brush
              : k === 'anti'
                ? 2 * size * this.options.portion
                : k === 'pull'
                  ? size * 0.65
                  : k === 'bodies'
                    ? (2 * body(this.options.body).r * innerHeight) / c.span
                    : 26
      hint(
        this,
        e.x,
        e.y,
        clamp(w, 14, innerHeight * 0.58),
        k === 'launch' && b
          ? name(b.id) +
              ' · ' +
              (this.options.power * escape(b, body(this.options.projectile), this.gravity)).toFixed(1) +
              ' km/s'
          : '',
        k === 'slice',
      )
      return
    }
    let dx = e.x - a.x,
      dy = e.y - a.y
    if (!a.moved && Math.hypot(e.x - (a.x0 ?? a.x), e.y - (a.y0 ?? a.y)) <= 3) return
    const now = performance.now(),
      elapsed = Math.max(8, now - a.last)
    a.moved = true
    a.x = e.x
    a.y = e.y
    a.last = now
    a.shift = e.shiftKey
    if (a.orbit) {
      c.drag(dx, dy)
      return
    }
    let b = a.b
    if (k === 'hand' && a.pick && !a.freeze && !a.handle) {
      const part = detach(this, b, a.pick, false)
      if (part) {
        a.b = b = part
        a.from = b.p
        a.origin = b.p.slice()
        c.layout(this.bodies)
        this.select(b.key)
      }
    }
    if (k === 'sculpt') {
      sculpt(this, a)
      return
    }
    if (k === 'swarm' || k === 'slice') {
      const d = Math.hypot(a.x - a.x0, a.y - a.y0)
      hint(this, (a.x + a.x0) / 2, (a.y + a.y0) / 2, d, '', true)
      $('brush').style.transform += ' rotate(' + Math.atan2(a.y - a.y0, a.x - a.x0) + 'rad)'
      return
    }
    if (!b && ['laser', 'heat', 'pull'].includes(k)) {
      const start = this.hit(e.x, e.y)
      if (start && !this.denied(start, k)) {
        a.b = start
        a.local = surface(c, start, e.x, e.y)
        a.hold = true
        this.select(start.key)
        this.act('start', start, a)
      }
    }
    if (!b?.pos) return
    a.local = a.pick && b.cloud ? pickMatter(this, a.x, a.y, [b])?.p || a.local : surface(c, b, a.x, a.y)
    if (k === 'spin') {
      a.arc = Math.atan2(
        (a.x - b.sx) * dy - (a.y - b.sy) * dx,
        (a.x - b.sx) * (a.x - dx - b.sx) + (a.y - b.sy) * (a.y - dy - b.sy),
      )
      this.act('move', b, a)
    }
    if (k === 'ring') {
      a.outer = clamp(Math.hypot(a.x - b.sx, a.y - b.sy) / b.px, 1.45, 5)
      hint(this, b.sx, b.sy, b.px * 2 * a.outer, '')
      return
    }
    if (['pull', 'laser', 'heat'].includes(k))
      hint(this, e.x, e.y, clamp(b.px * (k === 'laser' ? 0.2 : 0.5), 12, 300), '')
    if (!['hand', 'bodies', 'clone'].includes(k)) return
    if (!a.freeze) {
      a.freeze = true
      if (c.lock === b.key) {
        c.lock = 0
        c.center = a.origin
      }
    }
    const d = c.ray(e.x, e.y),
      v = worldAt(c, e.x, e.y, a.from, e.shiftKey)
    if ((k === 'hand' && !a.handle) || k === 'clone') b.p = v
    if (k !== 'clone') {
      const slingshot = a.handle || a.create
      const distance = Math.hypot(e.x - a.x0, e.y - a.y0)
      const speed = slingshot
        ? clamp(distance * 0.17, 0.25, 60)
        : clamp((27 * Math.hypot(dx, dy)) / elapsed, 0, 60)
      const current = worldAt(c, e.x - dx, e.y - dy, a.from, e.shiftKey)
      const dir = slingshot ? unit(mul(sub(v, a.origin), a.handle ? -1 : 1)) : unit(sub(v, current))
      aim(this, a, speed, dir)
    }
  },
  release(e) {
    const a = this.gesture,
      b = a?.b,
      c = this.cam,
      k = this.active
    this.gesture = null
    this.path = null
    $('aim').hidden = $('brush').hidden = true
    if (!a) return
    if (a.orbit) {
      if (!this.box && b && !a.moved && a.button === 0) {
        c.fly(b, this.bodies)
        this.select(b.key)
      }
      return
    }
    if (k === 'hand' && b && !a.moved) {
      this.clickTime = performance.now()
      this.clickKey = b.key
      return
    }
    if (k === 'swarm') {
      const p = worldAt(c, a.x0, a.y0, c.map(c.center), true),
        q = worldAt(c, a.x, a.y, c.map(c.center), true)
      const dir = a.moved ? unit(sub(q, p)) : unit(sub(c.center, p))
      this.swarm(p, mul(dir, 19), c.span * 0.072, 510)
      return
    }
    if (!b) return
    if (k === 'hand' || k === 'bodies') {
      finishThrow(this, a)
      return
    }
    if (k === 'ring') {
      b.ring = [1.2, a.outer || 2.32, this.options.ice]
      this.addBand(b)
      return
    }
    if (k === 'clone' && !a.moved) b.p = add(b.p, mul(c.right, b.r * 3))
    this.act('end', b, a)
  },
}

// Ray pick the solver's current coordinates, including pieces beyond the original disk.
function pickMatter(g, x, y, bodies = g.bodies) {
  const c = g.cam,
    dir = c.ray(x, y)
  let best = Infinity,
    hit
  for (const b of bodies) {
    if (!b.cloud || !b.pos) continue
    const q = b.cloud,
      f = b.draw / b.r,
      center = sub(b.pos, c.eye),
      size = Math.max(q[11] * f * 0.77, c.span * 0.006)
    for (let i = 0; i < q.length; i += 16) {
      const X = center[0] + q[i] * f,
        Y = center[1] + q[i + 1] * f,
        Z = center[2] + q[i + 2] * f
      const t = X * dir[0] + Y * dir[1] + Z * dir[2]
      if (t < 0 || t > best) continue
      const u = (X - t * dir[0]) ** 2 + (Y - t * dir[1]) ** 2 + (Z - t * dir[2]) ** 2
      if (u < size * size) {
        best = t
        hit = { b, p: [q[i], q[i + 1], q[i + 2]] }
      }
    }
  }
  return hit
}
function detach(g, b, center, clone) {
  const q = b.cloud
  if (!q || !center || g.bodies.length > 90 || len(center) < 1.22 * b.r) return
  const R = Math.max(3.2 * q[11], 0.35 * b.r)
  let fragment = [],
    remain = [],
    position = zero(),
    velocity = zero(),
    mass = 0
  for (let i = 0; i < q.length; i += 16) {
    const p = [q[i], q[i + 1], q[i + 2]]
    if (len(sub(p, center)) < R) {
      fragment.push(...q.subarray(i, i + 16))
      const m = q[i + 3]
      position = add(position, mul(p, m))
      velocity = add(velocity, mul([q[i + 4], q[i + 5], q[i + 6]], m))
      mass += m
    } else remain.push(...q.subarray(i, i + 16))
  }
  if (!remain.length || !mass || matterCount(g.bodies) + (clone ? fragment.length / 16 : 0) > CAP - 64) return
  const dp = mul(position, 1 / mass),
    dv = mul(velocity, 1 / mass)
  const o = body(b.id, add(b.p, dp), add(b.v, dv))
  Object.assign(o, {
    r: R,
    mu: mass,
    mat: b.mat,
    phase: b.phase,
    spin: b.spin,
    ring: null,
    cloud: new Float32Array(fragment),
  })
  impulse(o, (p, v) => ({ p: sub(p, dp), v: sub(v, dv) }))
  if (!clone) {
    b.mu -= mass
    b.cloud = new Float32Array(remain)
    b.skin = 0
  }
  g.bodies.push(o)
  return o
}
