import * as T from 'three'
import { byId as B, bodies, major } from './catalog'
import {
  tau,
  rad,
  days,
  clamp,
  display,
  span,
  world,
  point,
  orbit,
  solve,
  evaluate,
  axisAzimuth,
  ringSize,
  length,
  sub,
  add,
  mul,
  unit,
} from './model'
import { AU, DAY } from './elements'
import { material, ring, corona, canvas, random, surface } from './materials'
const vec = (a) => new T.Vector3(...a),
  Y = vec([0, 1, 0]),
  Z = vec([0, 0, 1]),
  O = [0, 0, 0]
export const home = () => ({
  mode: 'overview',
  target: 'sun',
  zoom: 1,
  yaw: 5.025,
  elev: 0.512,
  roll: -0.14,
  px: 0,
  py: 0,
})
export const groupOf = (id) => B[id]?.parent || id
const circles = (count, fn) => Array.from({ length: count }, (_, i) => fn(i / count))
function path(color, opacity = 0.32) {
  const line = new T.Line(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
  )
  line.frustumCulled = false
  return line
}
function setPath(obj, arr) {
  const old = obj.geometry.attributes.position
  if (!old || old.count !== arr.length) {
    obj.geometry.dispose()
    obj.geometry = new T.BufferGeometry().setFromPoints(arr)
  } else {
    arr.forEach((p, i) => old.setXYZ(i, p.x, p.y, p.z))
    old.needsUpdate = true
  }
}
function cloud(count, min, max, width, color, size) {
  const r = random(count),
    points = circles(count, () => {
      const t = r() * tau,
        d = span((min + r() * (max - min)) * AU)
      return vec([d * Math.cos(t), width * (r() - 0.5), d * Math.sin(t)])
    })
  return new T.Points(
    new T.BufferGeometry().setFromPoints(points),
    new T.PointsMaterial({
      size,
      color,
      sizeAttenuation: false,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    }),
  )
}
export class Scene {
  constructor(S, act, tr) {
    this.s = S
    this.act = act
    this.tr = tr
    this.el = document.querySelector('#space')
    this.sky = document.querySelector('#sky')
    this.hud = document.querySelector('#hud')
    this.ctx = this.hud.getContext('2d')
    this.camera = new T.PerspectiveCamera(24, 1, 0.01, 1200)
    this.root = new T.Scene()
    this.entries = {}
    this.points = []
    this.pointers = new Map()
    this.missing = new Set()
    this.dirty = true
    this.adapt = 1
    this.pivot = vec(O)
    this.lastView = null
    this.listeners = new AbortController()
    try {
      this.gl = new T.WebGLRenderer({
        canvas: this.el,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      })
    } catch {
      S.failed = true
    }
    if (this.gl) this.makeWorld()
    this.el.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      S.lost = true
      act('loss')
    })
    this.el.addEventListener('webglcontextrestored', () => {
      S.lost = false
      this.dirty = true
      act('recovered')
    })
    this.inputs()
  }
  makeWorld() {
    const solid = new T.SphereGeometry(1, 72, 48),
      low = new T.SphereGeometry(1, 28, 20),
      rng = random()
    this.low = low
    this.high = solid
    const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
    blank.needsUpdate = true
    for (let b of bodies) {
      const node = new T.Group(),
        axial = new T.Group()
      node.add(axial)
      let geom = solid
      if (['vesta', 'comet', 'phobos', 'deimos'].includes(b.id)) {
        geom = new T.IcosahedronGeometry(1, 5)
        const a = geom.attributes.position
        for (let i = 0; i < a.count; i++) {
          let x = a.getX(i),
            y = a.getY(i),
            z = a.getZ(i),
            k = 1 + 0.11 * Math.sin(6 * x + z * 4) * Math.cos(y * 5) + 0.055 * Math.sin(y * 11 + z * 12)
          a.setXYZ(i, x * k * 1.19, y * k * 0.82, z * k)
        }
        geom.computeVertexNormals()
      }
      const tex = surface(b),
        mesh = new T.Mesh(geom, material(b, tex, blank))
      if (b.id === 'haumea') mesh.scale.set(1.37, 0.72, 1)
      const axis = axisAzimuth(b.id) * rad,
        tilt = (b.tilt || 0) * rad
      axial.rotation.order = 'YXZ'
      axial.quaternion.setFromAxisAngle(Y, axis).multiply(new T.Quaternion().setFromAxisAngle(Z, -tilt))
      axial.add(mesh)
      const e = { node, axial, mesh, geom, tex, line: path('#94b4dc'), loaded: {} }
      if (ringSize(b) > 1) {
        e.ring = ring(b)
        axial.add(e.ring)
      }
      if (b.id === 'sun') {
        e.glow = corona()
        e.glow.scale.setScalar(9.16)
        node.add(e.glow)
      }
      this.root.add(node, e.line)
      this.entries[b.id] = e
      if (b.map) this.load(b.id, false)
    }
    this.load('clouds', false)
    this.belts = {
      belt: cloud(5000, 2.14, 3.28, 2.4, '#c4b9a9', 1.28),
      kuiper: cloud(4000, 30, 50, 6, '#a2bade', 1.5),
    }
    this.grid = new T.GridHelper(160, 32, 0x648cbc, 0x61738d)
    this.grid.material.transparent = true
    this.grid.material.depthWrite = false
    this.ecliptic = new T.PolarGridHelper(74, 12, 6, 160, 0x6badd3, 0x5688ae)
    this.ecliptic.material.transparent = true
    this.trail = Array.from({ length: 8 }, (_, i) => path('#ffd27d', 0.08 + 0.11 * i))
    this.plane = new T.Mesh(
      new T.CircleGeometry(1, 96),
      new T.MeshBasicMaterial({
        side: T.DoubleSide,
        color: 0x709dcd,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      }),
    )
    this.root.add(...Object.values(this.belts), this.grid, this.ecliptic, ...this.trail, this.plane)
  }
  load(id, hi) {
    const e = this.entries[id === 'clouds' ? 'earth' : id],
      key = id + (hi ? '' : '-sm')
    if (!e || e.loaded[key]) return
    e.loaded[key] = 1
    new T.TextureLoader().load(
      '/maps/' + key + '.webp',
      (t) => {
        if (this.disposed) {
          t.dispose()
          return
        }
        t.colorSpace = id === 'clouds' ? T.NoColorSpace : T.SRGBColorSpace
        t.wrapS = T.RepeatWrapping
        t.anisotropy = 4
        const slot = e.mesh.material.uniforms[id === 'clouds' ? 'clouds' : 'surface']
        if (hi || e.loaded[id] !== 2) {
          if (slot.value !== e.tex && !slot.value.isDataTexture) slot.value.dispose()
          slot.value = t
        } else t.dispose()
        e.loaded[key] = 2
        this.missing.delete(key)
        if (hi) this.missing.delete(id + '-sm')
        this.s.missingMaps = Array.from(this.missing)
        this.dirty = true
      },
      undefined,
      () => {
        e.loaded[key] = 0
        if (e.loaded[id] !== 2) {
          this.missing.add(key)
          this.act('assetFail')
        }
      },
    )
  }
  retry() {
    for (let key of this.missing) this.load(key.replace('-sm', ''), !key.endsWith('-sm'))
  }
  travel(next) {
    const c = this.s.view
    if (!this.s.reduced && this.lastView)
      this.flight = { start: performance.now(), ...this.lastView, duration: 950 }
    else this.flight = null
    this.s.view = next
    this.dirty = true
  }
  fit(physical) {
    const s = this.s,
      v = s.view,
      rel = s.p.relative,
      h = this.h,
      w = this.w
    const local = v.mode === 'local',
      overview = v.mode === 'overview' || v.mode === 'free'
    const b = B[v.target],
      x = physical[v.target]
    const side = s.panel && !s.full && !s.clean && !s.photo && w > 860 ? 355 : 0
    const nav = s.nav && w > 960 && !s.clean && !s.photo && !s.tour ? (w >= 1170 ? 206 : 180) : 0
    const sheet = s.panel && !s.clean && w <= 860 && !s.photo ? (w > h ? 0 : h * 0.48) : 0
    const tools = s.photo || s.clean ? 0 : s.tour ? 146 : 74
    const usable = Math.max(200, Math.min(w - side - nav - 76, h - sheet - tools - 108))
    let width = Math.max((116 * h) / (w - side - nav * 0.65), 70)
    let center = vec(x?.v || O),
      size = (x?.r || 1) * ringSize(b),
      F = 2 * Math.tan((24 * rad) / 2)
    if (overview) {
      center = vec(O)
      if (rel) width = Math.max((76 * h) / (w - side), 74)
      if (v.target === 'kuiper') width *= 1.4
    }
    if (local)
      size = Math.max(size, ...b.children.map((id) => length(display(B[id], [B[id].a, 0, 0], rel)) * 1.15))
    let distance =
      ((overview ? width : ((2 * size * h) / usable) * (b.id === 'saturn' || local ? 1.22 : 1.56)) / F) * v.zoom
    let elev = v.elev,
      yaw = v.yaw,
      roll = v.roll
    let shiftX = (nav - side) * 0.48 - (w < 1171 && nav ? 17 : 0),
      shiftY = -sheet * 0.45 - (s.clean ? 0 : s.photo ? 24 : s.tour ? 48 : s.welcome ? 32 : 10)
    if (!overview && s.panel && w <= 860 && w > h) shiftX = -w * 0.21
    if (h < 511 && overview && w > h && !s.photo) {
      width = Math.max(width, rel ? 105 : 115)
      shiftY = -9
    }
    if (w / h < 0.82 && overview && !s.photo) {
      width = ((rel ? 74 : 69) * h) / w
      roll -= 1.47
      shiftX -= w * 0.026
      shiftY -= s.welcome ? 21 : 0
    }
    const f = this.flight
    if (f) {
      const a = clamp((performance.now() - f.start) / f.duration, 0, 1),
        k = a * a * (3 - 2 * a)
      center = f.center.clone().lerp(center, k)
      distance =
        f.distance * (1 - k) + distance * k + f.center.distanceTo(center) * Math.sin(k * Math.PI) * 0.45
      yaw = f.yaw + Math.atan2(Math.sin(yaw - f.yaw), Math.cos(yaw - f.yaw)) * k
      elev = f.elev * (1 - k) + elev * k
      roll = f.roll * (1 - k) + roll * k
      if (a === 1) this.flight = null
    }
    this.lastView = { distance, center: center.clone(), yaw, elev, roll }
    const cam = this.camera
    cam.fov = s.photo?.fov || 24
    cam.position
      .set(Math.cos(elev) * Math.sin(yaw), Math.sin(elev), Math.cos(elev) * Math.cos(yaw))
      .multiplyScalar(distance)
      .add(center)
    cam.up.copy(Y)
    cam.lookAt(center)
    cam.rotateZ(roll)
    const pan = vec([v.px, v.py, 0])
      .applyQuaternion(cam.quaternion)
      .multiplyScalar(distance * F)
    cam.position.add(pan)
    this.pivot.copy(center).add(pan)
    cam.near = distance * 0.003
    cam.far = Math.max(350, 2 * distance + 160)
    cam.setViewOffset(w, h, -shiftX, -shiftY, w, h)
    cam.updateMatrixWorld()
    this.pixelF = h / (2 * Math.tan((cam.fov * rad) / 2))
    this.center = [w / 2 + shiftX, h / 2 + shiftY]
  }
  layout(rect) {
    const { s } = this,
      w = Math.round(rect.width),
      h = Math.round(rect.height)
    const factor =
      Math.min(devicePixelRatio, { low: 1, high: 2, auto: 1.65 }[s.p.quality]) *
      (s.p.quality === 'auto' ? this.adapt : s.p.quality === 'low' ? 0.85 : 1)
    if (w === this.w && h === this.h && factor === this.factor) return
    this.w = w
    this.h = h
    this.factor = factor
    this.dirty = true
    this.gl?.setSize(Math.round(w * factor), Math.round(h * factor), false)
    if (!this.gl) {
      this.el.width = w
      this.el.height = h
    }
    const dpi = Math.min(window.devicePixelRatio, 2)
    this.hud.width = w * dpi
    this.hud.height = h * dpi
    this.ctx.setTransform(dpi, 0, 0, dpi, 0, 0)
  }
  project(a) {
    const m = vec(a).applyMatrix4(this.camera.matrixWorldInverse),
      depth = -m.z
    m.applyMatrix4(this.camera.projectionMatrix)
    return { x: ((m.x + 1) * this.w) / 2, y: ((1 - m.y) * this.h) / 2, depth }
  }
  visible(b) {
    const { view: v, p, selected: id } = this.s
    if (!this.flight && !this.s.measure) {
      if (['focus', 'follow'].includes(v.mode))
        return b.id === v.target || (b.parent === v.target && p.satellites)
      if (v.mode === 'local') return b.parent === v.target || b.id === v.target
    }
    if (b.parent)
      return (
        (v.mode === 'local' && v.target === b.parent) ||
        v.target === b.id ||
        id === b.id ||
        (this.s.measure && [this.s.measure.a, this.s.measure.b].includes(b.id)) ||
        (p.satellites && groupOf(id) === b.parent)
      )
    return (
      major.includes(b.id) ||
      b.id === id ||
      v.target === b.id ||
      groupOf(id) === b.id ||
      p.minor ||
      (this.s.measure && [this.s.measure.a, this.s.measure.b].includes(b.id))
    )
  }
  draw() {
    const { s, ctx: g, w, h } = this,
      p = s.p,
      t = s.clock.t,
      sel = s.selected,
      v = s.view,
      state = (s.state = evaluate(t, p.relative))
    this.dirty = false
    this.fit(state)
    g.clearRect(0, 0, w, h)
    this.sky.style.opacity = p.background / 100
    let objects = []
    const local = v.mode === 'local' || (!['overview', 'free'].includes(v.mode) && B[v.target].parent)
    for (const b of bodies) {
      const id = b.id,
        q = state[id],
        e = this.entries[id],
        visible = !!this.visible(b)
      const P = this.project(q.v),
        r = (this.pixelF * q.r) / P.depth
      const showPath =
        visible &&
        (!['focus', 'follow'].includes(v.mode) || id !== v.target || p.orbits === 'selected') &&
        q.o &&
        ((p.orbits === 'all' && (!local || b.parent)) ||
          (p.orbits === 'selected' && id === sel) ||
          (p.orbits === 'system' && groupOf(id) === groupOf(sel)))
      if (P.depth > 0 && visible && P.x > -r * 3 && P.x < w + r * 3 && P.y > -r * 3 && P.y < h + r * 3)
        objects.push({ ...P, id, r })
      if (!e) {
        if (showPath)
          this.stroke(
            circles(121, (i) =>
              add(state[b.parent]?.v || O, world(display(b, point(b, q.o, (tau * i * 121) / 120), p.relative))),
            ),
            '#8fb7dc55',
          )
        continue
      }
      e.node.visible = visible
      e.line.visible = !!showPath
      if (!visible) continue
      e.node.position.set(...q.v)
      e.node.scale.setScalar(q.r)
      if (b.parent) {
        const dir = vec(q.local)
          .applyMatrix3(new T.Matrix3().set(1, 0, 0, 0, 0, 1, 0, -1, 0))
          .normalize()
          .negate()
        const normal = vec(world(point(b, q.o, 0)))
          .cross(vec(world(point(b, q.o, Math.PI / 2))))
          .normalize()
        e.axial.quaternion.setFromRotationMatrix(
          new T.Matrix4().makeBasis(normal.clone().cross(dir), normal, dir),
        )
      } else if (b.spin) e.mesh.rotation.y = ((days(t) % b.spin) * tau) / b.spin
      const u = e.mesh.material.uniforms
      u.drift.value = (days(t) * 0.04) % 1
      u.enhance.value = +p.enhance
      u.exposure.value = p.exposure / 100
      u.sunDir.value.set(...q.light)
      if (e.ring) {
        e.ring.visible = id === 'saturn' || p.rings || id === sel || id === v.target
        e.ring.material.uniforms.light.value
          .set(...q.light)
          .applyQuaternion(e.axial.quaternion.clone().invert())
          .applyAxisAngle(vec([1, 0, 0]), Math.PI / 2)
        e.ring.material.uniforms.exposure.value = p.exposure / 100
      }
      if (e.glow) {
        e.glow.material.opacity = p.enhance ? 1 : 0.57
        e.glow.rotation.z = days(t) * 0.01
      }
      if (e.geom === this.high) e.mesh.geometry = r > 32 ? this.high : this.low
      if (
        (r > 42 || id === 'earth') &&
        b.map &&
        p.quality !== 'low' &&
        !e.loaded[id] &&
        !this.missing.has(id)
      ) {
        this.load(id, true)
        if (id === 'earth') this.load('clouds', true)
      }
      if (!showPath) continue
      const key = p.relative + ':' + Math.floor(days(t) / 20)
      if (e.pathKey !== key) {
        e.pathKey = key
        setPath(
          e.line,
          circles(257, (f) => vec(world(display(b, point(b, q.o, (tau * f * 257) / 256), p.relative)))),
        )
      }
      e.line.position.set(...(state[b.parent]?.v || O))
      e.line.material.opacity = ((id === sel ? 0.7 : 0.34) * p.lineOpacity) / 100
      e.line.material.color.set(id === sel ? '#ffcf79' : '#8eabcf')
    }
    if (this.gl && !s.lost) {
      const o = state[sel]?.o
      for (let key in this.belts) {
        const z = this.belts[key]
        z.visible =
          (['overview', 'free'].includes(v.mode) || !!s.measure) &&
          !p.relative &&
          (p[key] || key === sel) &&
          !local
        z.geometry.setDrawRange(0, p.quality === 'low' ? 1100 : Infinity)
        z.material.size = (w < 660 ? 0.76 : 1.12) * this.factor
        z.material.opacity = w < 660 ? 0.21 : 0.36
      }
      for (let key of ['grid', 'ecliptic']) {
        this[key].visible = p[key]
        this[key].material.opacity = p[key + 'Opacity'] / 100
        this[key].scale.setScalar(p.relative ? 0.48 : 1)
      }
      this.plane.visible = !!(p.plane && o)
      if (this.plane.visible) {
        const pt = (a) => vec(world(display(B[sel], point(B[sel], o, a), p.relative))),
          A = pt(0)
        this.plane.position.set(...(state[B[sel].parent]?.v || O))
        this.plane.scale.setScalar(pt(Math.PI).length())
        this.plane.quaternion.setFromUnitVectors(Z, A.cross(pt(Math.PI / 2)).normalize())
      }
      this.trail.forEach((line, i) => {
        line.visible = !!(p.trails && o && s.trailStart != null && s.trailStart !== t)
        if (line.visible) {
          let dt =
            Math.sign(t - s.trailStart) *
            Math.min(p.duration * 86400000, Math.abs(t - s.trailStart), B[sel].period * 86400000)
          setPath(
            line,
            circles(13, (f) => {
              const time = t - dt * (1 - (i + (f * 13) / 12) / 8),
                b = B[sel],
                par = b.parent
              return vec(
                add(
                  par ? world(display(B[par], point(B[par], orbit(B[par], time)), p.relative)) : O,
                  world(display(b, point(b, orbit(b, time)), p.relative)),
                ),
              )
            }),
          )
        }
      })
      this.gl.render(this.root, this.camera)
    }
    objects.sort((a, b) => a.depth - b.depth)
    if (!this.gl || s.lost) {
      for (const o of [...objects].reverse()) {
        const r = Math.max(2, o.r),
          fill = g.createRadialGradient(o.x - r * 0.28, o.y - r * 0.38, 0, o.x, o.y, r)
        fill.addColorStop(0, B[o.id].color)
        fill.addColorStop(1, '#232b38')
        g.fillStyle = fill
        g.beginPath()
        g.arc(o.x, o.y, r, 0, tau)
        g.fill()
      }
    }
    this.points = objects
    this.annotations(state)
    this.labels()
    if (!s.photo && !s.clean) this.map(state)
  }
  stroke(ps, color, width = 1, dash = []) {
    const g = this.ctx
    g.beginPath()
    let pen = false
    for (let a of ps) {
      const { x, y, depth } = this.project(a)
      if (depth <= 0) {
        pen = false
        continue
      }
      if (pen) g.lineTo(x, y)
      else g.moveTo(x, y)
      pen = true
    }
    g.setLineDash(dash)
    g.lineWidth = width
    g.strokeStyle = color
    g.stroke()
    g.setLineDash([])
  }
  annotations(state) {
    const { s, ctx: g } = this,
      b = B[s.selected],
      q = state[s.selected],
      p = s.p
    const gold = '#ffd078',
      blue = '#81dfff'
    const draw = (a, end, color, txt, arrow = true) => {
      this.stroke([a, end], color, 1.5)
      const u = this.project(a),
        v = this.project(end)
      if (v.depth < 0) return
      g.save()
      g.translate(v.x, v.y)
      g.fillStyle = color
      g.font = '600 12px Manrope Variable, sans-serif'
      g.fillText(txt, 7, -7)
      if (arrow) {
        g.rotate(Math.atan2(v.y - u.y, v.x - u.x))
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo(-9, -4)
        g.lineTo(-9, 4)
        g.fill()
      } else {
        g.beginPath()
        g.arc(0, 0, 3, 0, tau)
        g.fill()
      }
      g.restore()
    }
    if (q) {
      const scale = this.lastView.distance / this.pixelF
      if (p.axis) {
        const a = Y.clone()
          .applyQuaternion(this.entries[b.id]?.axial.quaternion || new T.Quaternion())
          .multiplyScalar(q.r * 1.28 + 32 * scale)
          .toArray()
        draw(sub(q.v, a), add(q.v, a), blue, 'N')
      }
      if (q.o) {
        if (p.apsides)
          for (let [E, name] of [
            [0, 'Peri'],
            [Math.PI, 'Apo'],
          ]) {
            const a = add(state[b.parent]?.v || O, world(display(b, point(b, q.o, E), p.relative)))
            draw(a, a, gold, name, false)
          }
        if (p.velocity) {
          const velocity = mul(
            world(sub(point(b, orbit(b, s.clock.t + 5000)), point(b, orbit(b, s.clock.t - 5000)))),
            0.1,
          )
          draw(q.v, add(q.v, mul(velocity, scale * 4)), blue, length(velocity).toFixed(2) + ' km/s')
        }
        if (p.lock && b.parent) {
          const a = state[b.parent].v,
            d = unit(sub(a, q.v))
          this.stroke([q.v, a], gold, 1.2, [4, 5])
          draw(q.v, add(q.v, mul(d, q.r)), gold, this.tr(B[b.parent].name), false)
        }
      }
    }
    const comet = this.points.find((o) => o.id === 'comet')
    if (comet) {
      const a = state.comet,
        d = unit(a.v),
        activity = Math.min(1, 1 / (length(a.p) / AU) ** 2),
        l = (activity * 100 * comet.depth) / this.pixelF
      g.save()
      g.globalAlpha = 0.23 + 0.72 * activity
      this.stroke([a.v, add(a.v, mul(d, l))], blue, 2)
      this.stroke(
        circles(24, (f) =>
          add(add(a.v, mul(d, l * f * 0.8)), [l * d[2] * f * f * 0.3, 0, -l * d[0] * f * f * 0.3]),
        ),
        gold,
        3,
      )
      g.fillStyle = '#84dfff57'
      g.beginPath()
      g.arc(comet.x, comet.y, comet.r * 1.35 + activity * 6, 0, tau)
      g.fill()
      g.restore()
    }
    const m = s.measure
    if (m) {
      const a = state[m.a].v,
        d = state[m.b].v
      this.stroke([a, d], gold, 1.5, [6, 4])
      if (m.pulse) {
        const f = clamp((performance.now() - m.pulse) / 4000, 0, 1),
          P = this.project(add(m.from, mul(sub(m.to, m.from), f)))
        g.fillStyle = '#fff9b0'
        g.beginPath()
        g.arc(P.x, P.y, 6, 0, tau)
        g.fill()
        if (f === 1) m.pulse = 0
      }
    }
  }
  labels() {
    const { s, ctx: g, points, w, h } = this,
      p = s.p,
      boxes = []
    const priority = (o) =>
      o.id === s.selected
        ? 100
        : [s.measure?.a, s.measure?.b, groupOf(s.selected)].includes(o.id)
          ? 80
          : major.includes(o.id)
            ? 30
            : o.r
    const size = p.large ? 16 : w < 670 ? 12 : 14
    g.save()
    g.font = '600 ' + size + 'px "Manrope Variable", sans-serif'
    g.textBaseline = 'middle'
    for (const o of [...points].sort((a, b) => priority(b) - priority(a))) {
      const { x, y, r, id } = o,
        sel = id === s.selected,
        b = B[id]
      if (x < 0 || y < 0 || x > w || y > h) continue
      if (!s.photo && ['follow', 'focus'].includes(s.view.mode) && s.view.target === id && s.panel && r > 52)
        continue
      const hidden = points.some((j) => j.depth < o.depth && Math.hypot(j.x - x, j.y - y) < j.r)
      if (hidden) continue
      if (r < 3 && (p.labels !== 'none' || (sel && !s.photo && !s.clean))) {
        g.beginPath()
        g.arc(x, y, 3, 0, tau)
        g.strokeStyle = b.color
        g.stroke()
      }
      if (sel && (s.panel || s.view.mode !== 'overview') && !s.photo && !s.clean) {
        g.beginPath()
        g.arc(x, y, r + 7, 0, tau)
        g.setLineDash([4, 5])
        g.strokeStyle = '#ffd17d'
        g.stroke()
        g.setLineDash([])
      }
      if (
        p.labels === 'none' ||
        (p.labels === 'selected' && !sel) ||
        (p.labels === 'system' && groupOf(id) !== groupOf(s.selected)) ||
        (p.labels === 'favorites' && !s.db.fav.includes(id)) ||
        (p.labels === 'major' && !major.includes(id) && !sel && !b.parent) ||
        (priority(o) < 80 && boxes.length >= p.density)
      )
        continue
      const name = this.tr(b.name),
        width = g.measureText(name).width + 10,
        offset = Math.max(7, r) + size * 0.5 + 8
      const choices = [
        [x - width / 2, y + offset],
        [x - width / 2, y - offset],
        [x + r + 10, y],
        [x - r - width - 10, y],
      ]
      if (['uranus', 'neptune', 'earth', 'mars'].includes(id)) choices.unshift(choices.splice(1, 1)[0])
      const hit = choices.find(
        ([a, c]) =>
          a > 2 &&
          a + width < w &&
          c > 14 &&
          c < h - 18 &&
          !boxes.some(([xx, yy, ww]) => a < xx + ww + 4 && a + width + 4 > xx && Math.abs(c - yy) < 22) &&
          !points.some((j) => j !== o && Math.abs(j.y - c) < j.r + 9 && j.x + j.r > a && j.x - j.r < a + width),
      )
      if (!hit) continue
      const [a, c] = hit
      boxes.push([a, c, width])
      o.label = [a, c, width]
      g.save()
      g.shadowBlur = 6
      g.shadowColor = 'black'
      g.lineWidth = 3
      g.strokeStyle = '#020712b0'
      g.strokeText(name, a + 5, c)
      g.fillStyle = sel || id === 'sun' ? '#ffcf7e' : p.contrast ? '#fff' : '#e6edf8'
      g.fillText(name, a + 5, c)
      g.restore()
    }
    g.restore()
  }
  map(state) {
    const el = document.querySelector('#map')
    if (!el || el.offsetWidth === 0) return
    const g = el.getContext('2d'),
      v = this.s.view,
      local = v.mode === 'local',
      ids = local ? [v.target, ...B[v.target].children] : major
    const center = state[local ? v.target : 'sun'].v,
      dist = (id) => sub(state[id].v, center),
      max = Math.max(...ids.map((id) => length(dist(id)))) || 1
    g.clearRect(0, 0, 200, 200)
    this.mapped = []
    g.save()
    g.translate(100, 100)
    for (const id of ids) {
      const [x, , z] = mul(dist(id), 77 / max),
        r = Math.hypot(x, z)
      g.strokeStyle = '#8aafd34a'
      g.beginPath()
      g.arc(0, 0, r, 0, tau)
      g.stroke()
      g.fillStyle = B[id].color
      g.beginPath()
      g.arc(x, z, id === this.s.selected ? 8 : id === 'sun' ? 6 : 4, 0, tau)
      g.fill()
      this.mapped.push({ x, z, id })
    }
    g.rotate(-v.yaw)
    g.fillStyle = '#ffda92'
    g.beginPath()
    g.moveTo(0, 79)
    g.lineTo(7, 98)
    g.lineTo(-7, 98)
    g.fill()
    g.restore()
  }
  pick(x, y) {
    const found = this.points.filter((o) => {
      if (o.label && x >= o.label[0] && x < o.label[0] + o.label[2] && Math.abs(y - o.label[1]) < 12)
        return true
      if (Math.hypot(o.x - x, o.y - y) < Math.max(11, o.r + 3)) return true
      let ring = this.entries[o.id]?.ring
      if (!ring?.visible) return false
      const r = new T.Raycaster()
      r.setFromCamera(new T.Vector2((2 * x) / this.w - 1, 1 - (2 * y) / this.h), this.camera)
      return r.intersectObject(ring).length > 0
    })
    return found.map((o) => o.id)
  }
  manual(dx, dy, zoom = 1, pan = false) {
    const s = this.s,
      v = s.view
    if (this.flight) {
      v.yaw = this.lastView.yaw
      v.elev = this.lastView.elev
      this.flight = null
    }
    if (s.tour && !s.tour.paused) this.act('pauseTour')
    if (pan) {
      v.px = clamp(v.px - dx / this.h, -2, 2)
      v.py = clamp(v.py + dy / this.h, -2, 2)
    } else {
      v.yaw -= dx * 0.005
      v.elev = clamp(v.elev + dy * 0.005, -1.569, 1.569)
    }
    v.zoom = clamp(
      v.zoom * zoom,
      v.mode === 'local' ? 0.18 : ['overview', 'free'].includes(v.mode) ? 0.071 : 0.195,
      15,
    )
    this.dirty = true
  }
  inputs() {
    const el = this.hud,
      pts = this.pointers
    const distance = () => {
      const [a, b] = [...pts.values()]
      return Math.hypot(a.x - b.x, a.y - b.y) || 1
    }
    el.oncontextmenu = (e) => e.preventDefault()
    el.onpointerdown = (e) => {
      if (this.s.modal) return
      el.setPointerCapture(e.pointerId)
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      this.dragged = pts.size > 1
      this.start = [e.clientX, e.clientY]
    }
    el.onpointermove = (e) => {
      const p = pts.get(e.pointerId),
        x = e.clientX,
        y = e.clientY
      if (!p) {
        const rect = el.getBoundingClientRect()
        el.style.cursor = this.pick(x - rect.left, y - rect.top).length ? 'pointer' : 'grab'
        return
      }
      const d = pts.size > 1 ? distance() : 0,
        dx = x - p.x,
        dy = y - p.y
      if (Math.hypot(x - this.start[0], y - this.start[1]) > 5) this.dragged = true
      if (!this.dragged) return
      p.x = x
      p.y = y
      this.manual(dx, dy, d ? d / distance() : 1, d || e.shiftKey || e.buttons === 2 || this.s.pan)
    }
    el.onpointerup = (e) => {
      const rect = el.getBoundingClientRect()
      pts.delete(e.pointerId)
      if (!this.dragged && !this.s.photo) {
        const found = this.pick(e.clientX - rect.left, e.clientY - rect.top)
        if (found.length)
          this.act(found.length === 1 ? 'select' : 'disambiguate', found.length === 1 ? found[0] : found)
        else this.act('empty')
      }
    }
    el.onpointercancel = (e) => pts.delete(e.pointerId)
    el.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey && e.deltaMode !== 0) return
        e.preventDefault()
        this.manual(0, 0, Math.exp(clamp(e.deltaY, -180, 180) * 0.00145))
      },
      { passive: false, signal: this.listeners.signal },
    )
  }
  snapshot(scale = 1) {
    const c = canvas(Math.round(this.el.width * scale), Math.round(this.el.height * scale)),
      g = c.getContext('2d'),
      w = c.width,
      h = c.height
    g.fillStyle = '#01030a'
    g.fillRect(0, 0, w, h)
    if (this.sky.naturalWidth) {
      const k = Math.max(w / this.sky.naturalWidth, h / this.sky.naturalHeight)
      g.globalAlpha = this.s.p.background / 100
      g.drawImage(
        this.sky,
        (w - this.sky.naturalWidth * k) / 2,
        (h - this.sky.naturalHeight * k) / 2,
        this.sky.naturalWidth * k,
        this.sky.naturalHeight * k,
      )
      g.globalAlpha = 1
    }
    if (this.gl && !this.s.lost) g.drawImage(this.el, 0, 0, w, h)
    g.drawImage(this.hud, 0, 0, w, h)
    return c
  }
  dispose() {
    this.disposed = true
    this.listeners.abort()
    this.root.traverse((o) => {
      o.geometry?.dispose()
      o.material?.map?.dispose()
      if (o.material?.uniforms)
        for (const a of Object.values(o.material.uniforms)) if (a.value?.isTexture) a.value.dispose()
      o.material?.dispose()
    })
    for (const e of Object.values(this.entries)) e.tex.dispose()
    this.gl?.dispose()
  }
}
