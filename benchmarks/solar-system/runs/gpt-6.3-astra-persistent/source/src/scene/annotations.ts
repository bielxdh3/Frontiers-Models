import * as T from 'three'
import { language } from '../locale'
import { type Id, AU, catalog, DAY, host, major, MAX, MIN } from '../science/catalog'
import {
  type Vec,
  add,
  atE,
  clamp,
  cometActivity,
  elements,
  mul,
  norm,
  pole,
  position,
  relative,
  sub,
  TAU,
  unit,
  velocity,
  world,
} from '../science/orbit'
import { eclipticNodes } from '../science/perspective'
import { project, radius, ringRatio } from '../science/scale'
import type { Ruler } from '../state'
import type { Rect, Rig } from './camera'
import { type Space, showPath } from './world'

export type Point = { x: number; y: number; depth: number }
export type Spot = Point & { id: Id; r: number; ring: number; occult: boolean; bounds?: Rect }
export type AnnotationInput = {
  favorites: Id[]
  ruler: Ruler | null
  timeSequence: number
  direction: number
  now: number
  reduce: boolean
  avoid: Rect[]
  hover: Id | null
  hideLabels?: boolean
}
const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const contains = (r: Rect, x: number, y: number) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h
export const keyColor = '#6ce3fe'
const warm = '#ffcc87'
export class Annotations {
  spots: Spot[] = []
  private matrices = new T.Matrix4()
  private v = new T.Vector3()
  private w = 0
  private h = 0
  private center: Vec = [0, 0, 0]
  private camera: Vec = [0, 0, 0]
  private f = 1
  private point = (p: Vec): Point => {
    const v = this.v.set(p[0] - this.center[0], p[1] - this.center[1], p[2] - this.center[2])
    const m = this.matrices.elements
    const depth = m[3] * v.x + m[7] * v.y + m[11] * v.z + m[15]
    v.applyMatrix4(this.matrices)
    return { x: (v.x + 1) * this.w * 0.5, y: (1 - v.y) * this.h * 0.5, depth }
  }
  private labelsToAvoid: Rect[] = []
  private offsets = new Map<Id, number>()
  private trailKey = ''
  private samples: Vec[] = []
  private startTrail = 0
  private g!: CanvasRenderingContext2D
  private font = 14
  private s!: Space
  private input!: AnnotationInput
  private l = language('pt')
  pick(x: number, y: number, touch = false) {
    const hit = this.spots.filter(p => !p.occult && p.bounds && contains(p.bounds, x, y))
    if (hit.length) return hit.map(o => o.id)
    const rayScores = this.spots
      .filter(p => !p.occult)
      .map(p => {
        const d = Math.hypot(x - p.x, y - p.y)
        let ring = false
        if (p.ring > p.r) {
          const normal = world(pole(p.id))
          const focus = this.s.positions[p.id]
          // A ray/plane test includes the ring, but never the transparent corners of its bounding box.
          const sx = x - p.x,
            sy = y - p.y
          const V = unit(sub(this.camera, focus)),
            N = new T.Vector3(...normal)
          const basis = this.basis
          const dv = basis[0].clone().multiplyScalar(sx).addScaledVector(basis[1], -sy)
          const h = N.dot(new T.Vector3(...V))
          if (Math.abs(h) > 0.0001) {
            const r = dv.addScaledVector(new T.Vector3(...V), -dv.dot(N) / h).length()
            ring = r >= p.r * 0.98 && r <= p.ring + 4
          }
        }
        return { id: p.id, score: ring ? 0 : Math.max(0, d - p.r), d }
      })
    return rayScores
      .filter(a => a.score < (touch ? 18 : 9))
      .sort((a, b) => a.score - b.score || a.d - b.d)
      .map(a => a.id)
  }
  private basis = [new T.Vector3(), new T.Vector3()]
  private dot(p: Point, r: number, color: string) {
    if (p.depth <= 0) return
    const g = this.g
    g.fillStyle = color
    g.beginPath()
    g.arc(p.x, p.y, r, 0, TAU)
    g.fill()
  }
  private line(a: Point, b: Point, color: string, dash: number[] = [], arrow = false) {
    if (a.depth <= 0 || b.depth <= 0) return
    const g = this.g
    g.beginPath()
    g.moveTo(a.x, a.y)
    g.lineTo(b.x, b.y)
    g.strokeStyle = color
    g.setLineDash(dash)
    g.stroke()
    g.setLineDash([])
    if (arrow) {
      const t = Math.atan2(b.y - a.y, b.x - a.x)
      g.beginPath()
      g.moveTo(b.x, b.y)
      g.lineTo(b.x - 9 * Math.cos(t - 0.4), b.y - 9 * Math.sin(t - 0.4))
      g.lineTo(b.x - 9 * Math.cos(t + 0.4), b.y - 9 * Math.sin(t + 0.4))
      g.closePath()
      g.fillStyle = color
      g.fill()
    }
  }
  private tag(p: Point, text: string, color = keyColor) {
    if (p.depth <= 0) return
    const g = this.g
    g.save()
    g.font = '600 ' + (this.font - 1) + 'px Inter Variable, sans-serif'
    const w = g.measureText(text).width + 18
    this.labelsToAvoid.push({ x: p.x - w / 2 - 4, y: p.y - 16, w: w + 8, h: 32 })
    g.fillStyle = 'rgba(3,13,27,.89)'
    g.beginPath()
    g.roundRect(p.x - w / 2, p.y - 12, w, 25, 6)
    g.fill()
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = color
    g.fillText(text, p.x, p.y + 1)
    g.restore()
  }
  sync(
    g: CanvasRenderingContext2D,
    s: Space,
    rig: Rig,
    w: number,
    h: number,
    input: AnnotationInput,
    fallback = false,
  ) {
    this.g = g
    this.s = s
    this.input = input
    this.l = language(s.prefs.lang)
    this.w = w
    this.h = h
    this.center = rig.view!.center
    this.camera = add(this.center, rig.camera.position.toArray())
    this.font = (w < 700 ? 12 : 14) + (s.prefs.large ? 2 : 0)
    this.f = (h * rig.camera.projectionMatrix.elements[5]) / 2
    this.matrices.multiplyMatrices(rig.camera.projectionMatrix, rig.camera.matrixWorldInverse)
    this.basis[0].setFromMatrixColumn(rig.camera.matrixWorld, 0)
    this.basis[1].setFromMatrixColumn(rig.camera.matrixWorld, 1)
    const p = s.prefs
    this.labelsToAvoid = []
    g.clearRect(0, 0, w, h)
    this.spots = []
    for (const id of s.visible) {
      const pos = this.point(s.positions[id])
      if (pos.depth <= 0) continue
      const r = (radius(id, s.blend) * this.f) / pos.depth
      const ring = r * (id === 'saturn' || p.faint ? ringRatio(id) : 1)
      if (pos.x + ring < 0 || pos.x - ring > w || pos.y + ring < 0 || pos.y - ring > h) continue
      this.spots.push({ ...pos, r, ring, id, occult: false })
    }
    for (const b of this.spots) b.occult = this.spots.some(a => a.depth < b.depth && dist(a, b) + b.r < a.r)
    g.save()
    if (fallback) {
      for (const id of s.visible)
        if (showPath(id, s)) {
          const o = elements(id, s.time),
            parent = s.positions[catalog[id].parent!]
          let prev: Point | undefined
          for (let k = 0; k <= 180; k++) {
            const pt = this.point(add(parent, project(id, atE(o, (k * TAU) / 180), s.blend)))
            if (prev) this.line(prev, pt, '#465876')
            prev = pt
          }
        }
      for (const b of [...this.spots].sort((a, b) => b.depth - a.depth)) {
        this.dot(b, b.r, catalog[b.id].color)
        if (b.id === 'saturn') {
          g.beginPath()
          g.ellipse(b.x, b.y, b.ring, b.ring * 0.29, -0.35, 0, TAU)
          g.strokeStyle = '#dfc7a9'
          g.lineWidth = Math.max(1, b.ring * 0.15)
          g.stroke()
          g.lineWidth = 1
        }
      }
    }
    if (p.grid || p.cardinal || p.ecliptic) this.frame()
    const comet = this.spots.find(a => a.id === 'comet')
    if (comet && !comet.occult) this.comet(comet)
    if (s.selected && s.visible.has(s.selected)) this.science(s.selected)
    if (input.ruler) this.measure(input.ruler)
    if (!input.hideLabels) this.labels()
    g.restore()
  }
  private labels() {
    const { s, input, g, w, h } = this
    const { prefs: p, selected, local } = s
    const important = (id: Id) =>
      id === selected || id === input.ruler?.a || id === input.ruler?.b || id === local || id === input.hover
    const priority = (id: Id) =>
      id === selected ? 10 : important(id) ? 8 : input.favorites.includes(id) ? 5 : major.includes(id) ? 4 : 2
    const ordered = [...this.spots].sort((a, b) => priority(b.id) - priority(a.id))
    const taken = [...input.avoid, ...this.labelsToAvoid]
    for (const a of ordered) {
      const range = Math.max(2, a.r)
      taken.push({ x: a.x - range - 3, y: a.y - range - 3, w: range * 2 + 6, h: range * 2 + 6 })
    }
    const { name } = this.l
    let count = 0
    for (const a of ordered) {
      const { id, x, y, r, ring } = a
      if (a.occult) continue
      const active = id === selected || id === input.hover
      const marker = r < 2.1
      if (marker) {
        this.dot(a, 2.3, catalog[id].color)
        g.strokeStyle = catalog[id].color + 'b0'
        g.beginPath()
        g.arc(x, y, 5.5, 0, TAU)
        g.stroke()
      }
      if (active && p.labels !== 'none' && r < 70 && ring < Math.min(w, h) * 0.16) {
        const k = Math.max(r + 6, 10)
        g.lineWidth = 1.6
        g.strokeStyle = keyColor
        g.beginPath()
        for (let i = 0; i < 4; i++) {
          g.beginPath()
          g.arc(x, y, k, ((i + 0.22) * Math.PI) / 2, ((i + 0.78) * Math.PI) / 2)
          g.stroke()
        }
        g.lineWidth = 1
      }
      if (
        p.labels === 'none' ||
        (!important(id) &&
          ((p.labels === 'favorites' && !input.favorites.includes(id)) ||
            p.labels === 'selection' ||
            (p.labels === 'system' &&
              catalog[id].parent !== (local || host(selected || 'sun')) &&
              id !== selected) ||
            (p.density === 'low' && count > 4) ||
            (p.density === 'normal' && count > 12)))
      )
        continue
      if (ring > Math.min(w, h) * 0.18 && !input.ruler) continue
      g.font = (active || p.contrast ? '680 ' : '560 ') + this.font + 'px "Inter Variable",Arial,sans-serif'
      const label = name(id),
        tw = Math.ceil(g.measureText(label).width),
        lw = tw + 21,
        lh = this.font + 9
      const off = Math.max(marker ? 7 : r, id === 'saturn' ? r * 1.24 : r) + lh / 2 + (id === 'sun' ? 12 : 4)
      const hor = Math.max(marker ? 8 : ring, 4) + lw / 2 + 6
      const options = [
        [0, off],
        [0, -off],
        [hor, 0],
        [-hor, 0],
        [hor * 0.84, off],
        [-hor * 0.84, off],
        [hor * 0.84, -off],
        [-hor * 0.84, -off],
      ]
      const last = this.offsets.get(id) ?? 0
      const order = [last, ...options.map((_, i) => i).filter(i => i !== last)]
      const rect = (i: number) => ({
        x: x + options[i][0] - lw / 2,
        y: y + options[i][1] - lh / 2,
        w: lw,
        h: lh,
      })
      const ok = (r: Rect) =>
        r.x > 4 && r.y > 4 && r.x + r.w < w - 4 && r.y + r.h < h - 4 && !taken.some(b => overlap(r, b))
      const i = order.find(n => ok(rect(n)))
      if (i === undefined) continue
      this.offsets.set(id, i)
      const bounds = (a.bounds = rect(i))
      taken.push(bounds)
      count++
      g.save()
      if (i > 3) {
        this.line(
          { ...a, x: x + Math.sign(options[i][0]) * (r + 2), y: y + Math.sign(options[i][1]) * 3 },
          { ...a, x: x + options[i][0] - (Math.sign(options[i][0]) * lw) / 2, y: y + options[i][1] },
          '#8298ab',
        )
      }
      const tx = bounds.x + lw / 2,
        ty = bounds.y + lh / 2
      if (active || p.contrast) {
        g.fillStyle = active ? '#102b39e8' : '#040b17ee'
        g.beginPath()
        g.roundRect(bounds.x, bounds.y, lw, lh, 7)
        g.fill()
        if (active) {
          g.strokeStyle = '#70e4ff9c'
          g.stroke()
        }
      }
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.lineJoin = 'round'
      g.lineWidth = 3
      g.strokeStyle = '#020613a0'
      g.strokeText(label, tx, ty + 0.8)
      g.shadowColor = '#000'
      g.shadowBlur = 4
      g.fillStyle = active ? keyColor : p.contrast ? 'white' : id === 'sun' ? '#ffe5b9' : '#edf3ff'
      g.fillText(label, tx, ty + 0.8)
      g.restore()
    }
  }
  private frame() {
    const { g, s } = this,
      { prefs: p } = s
    const origin = s.positions[s.local || 'sun'],
      r = s.local ? radius(s.local, s.blend) * 12 : 78
    g.save()
    if (p.ecliptic) {
      g.beginPath()
      g.globalAlpha = p.eclipticAlpha
      g.fillStyle = '#25588766'
      for (let j = 0; j <= 120; j++) {
        const a = (j * TAU) / 120,
          pt = this.point(add(origin, [r * Math.cos(a), 0, r * Math.sin(a)]))
        if (pt.depth > 0) g.lineTo(pt.x, pt.y)
      }
      g.fill()
    }
    if (p.grid) {
      g.globalAlpha = p.gridAlpha
      for (let k = -10; k <= 10; k++) {
        const a = (r * k) / 10
        this.line(this.point(add(origin, [a, 0, r])), this.point(add(origin, [a, 0, -r])), '#5e99c5')
        this.line(this.point(add(origin, [r, 0, a])), this.point(add(origin, [-r, 0, a])), '#5e99c5')
      }
    }
    if (p.cardinal) {
      g.globalAlpha = p.cardinalAlpha
      for (const [v, t] of [
        [[1, 0, 0], '+X'],
        [[0, 0, -1], '+Y'],
        [[0, 1, 0], '+Z · N'],
      ] as const) {
        const a = this.point(origin),
          b = this.point(add(origin, mul([...v], r * 0.6)))
        this.line(a, b, keyColor, [3, 4], true)
        this.tag(b, t)
      }
    }
    g.restore()
  }
  private science(id: Id) {
    const { s, input, g, l } = this,
      { prefs: p, positions, time, blend } = s
    const origin = positions[id],
      r = radius(id, blend),
      b = catalog[id],
      pt = this.point(origin)
    const parent = positions[b.parent || 'sun']
    const axis = (v: Vec) => this.point(add(origin, v))
    if (p.axes) {
      const v = mul(world(pole(id)), r * 1.55)
      this.line(axis(mul(v, -1)), axis(v), warm, [5, 3], true)
      this.tag(axis(v), l.tr('Eixo', 'Axis'), warm)
    }
    if (p.tidal && b.kind === 'moon') {
      const a = axis(mul(unit(sub(parent, origin)), r * 0.9))
      this.dot(a, 5, warm)
      this.line(a, this.point(parent), warm, [4, 4], true)
      const c = this.point(add(origin, mul(sub(parent, origin), 0.5)))
      this.tag(c, l.tr('Face voltada para ', 'Facing ') + l.name(b.parent!), warm)
    }
    if (id === 'sun') return
    const o = elements(id, time)
    const point = (v: Vec) => this.point(add(parent, project(id, v, blend)))
    if (p.apsides)
      for (const k of [0, 1]) {
        const a = point(atE(o, k * Math.PI)),
          isMoon = b.kind === 'moon'
        this.dot(a, 4, warm)
        this.tag(
          { ...a, y: a.y + 18 },
          k
            ? isMoon
              ? l.tr('Apoastro', 'Apoapsis')
              : l.tr('Afélio', 'Aphelion')
            : isMoon
              ? l.tr('Periastro', 'Periapsis')
              : l.tr('Periélio', 'Perihelion'),
          warm,
        )
      }
    if (p.nodes && b.parent === 'sun' && !s.local) {
      const nodes = eclipticNodes(o)
      if (nodes) {
        for (const up of [true, false]) {
          const mark = point(up ? nodes.ascending : nodes.descending)
          if (mark.depth <= 0 || mark.x < 0 || mark.y < 0 || mark.x > this.w || mark.y > this.h) continue
          this.dot(mark, 4, keyColor)
          this.tag(
            { ...mark, y: mark.y + (up ? -18 : 18) },
            up ? l.tr('↑ Nó ascendente', '↑ Ascending node') : l.tr('↓ Nó descendente', '↓ Descending node'),
          )
        }
      }
    }
    if (p.plane) {
      g.beginPath()
      for (let i = 0; i <= 120; i++) {
        const a = point(atE(o, (TAU * i) / 120))
        if (a.depth > 0) g.lineTo(a.x, a.y)
      }
      g.fillStyle = '#4fcdff25'
      g.fill()
    }
    if (p.velocity) {
      const v = velocity(id, time),
        speed = norm(v)
      const a = axis(world(unit(v)))
      const f = clamp(speed * 2, 12, 140) / (dist(a, pt) || 1)
      const end = { ...pt, x: pt.x + (a.x - pt.x) * f, y: pt.y + (a.y - pt.y) * f }
      this.line(pt, end, keyColor, [], true)
      this.tag({ ...end, y: end.y - 18 }, l.n(speed) + ' km/s')
    }
    if (p.trail) {
      const k = [input.timeSequence, id, p.trailDays, input.direction].join()
      const length = Math.min(p.trailDays, b.period! * 2) * DAY * 1000
      if (this.trailKey !== k || Math.abs(this.startTrail - s.time) > length / 140) {
        this.samples = []
        this.startTrail = s.time
        this.trailKey = k
        for (let j = 1; j <= 128; j++) {
          const t = time - ((length * j) / 128) * input.direction
          if (t < MIN || t > MAX) break
          this.samples.push(relative(id, t))
        }
      }
      let a = pt
      g.save()
      g.lineWidth = 2.35
      for (let j = 0; j < this.samples.length; j++) {
        const b = point(this.samples[j])
        if (p.fade) g.globalAlpha = 1 - j / 128
        this.line(a, b, warm)
        a = b
      }
      g.restore()
    } else this.trailKey = ''
  }
  private measure(r: Ruler) {
    const t = r.frozen ?? this.s.time,
      { positions, blend } = this.s
    const target = (id: Id): Vec => {
      if (r.frozen === null) return positions[id]
      const parent = catalog[id].parent!
      return catalog[id].kind === 'moon'
        ? add(project(parent, relative(parent, t), blend), project(id, relative(id, t), blend))
        : project(id, relative(id, t), blend)
    }
    const a = this.point(target(r.a)),
      b = this.point(target(r.b))
    if (a.depth <= 0 || b.depth <= 0) return
    this.g.lineWidth = 1.6
    this.line(a, b, keyColor, [5, 5])
    this.dot(a, 4, keyColor)
    this.dot(b, 4, keyColor)
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, depth: 1 }
    const km = norm(sub(position(r.a, t), position(r.b, t)))
    this.tag({ ...mid, y: mid.y - 14 }, (r.frozen !== null ? '❄ ' : '') + '≈ ' + this.l.n(km, 0) + ' km')
    if (r.pulse !== null) {
      const u = clamp((this.input.now - r.pulse) / 3000, 0, 1)
      this.dot({ ...mid, x: a.x + u * (b.x - a.x), y: a.y + u * (b.y - a.y) }, 6, warm)
    }
  }
  private comet(a: Spot) {
    const { s, g } = this
    const active = cometActivity(norm(s.helio.comet) / AU)
    if (active < 0.0001) return
    const r = Math.max(3, a.r)
    const strength = Math.sqrt(active)
    const rad = world(unit(s.helio.comet)),
      tangent = world(unit(velocity('comet', s.time)))
    const v = this.point(add(s.positions.comet, rad)),
      u = this.point(add(s.positions.comet, tangent))
    const length = Math.max(52, Math.min(Math.min(this.w, this.h) * 0.57, r * 12)) * strength
    const dir = Math.atan2(v.y - a.y, v.x - a.x)
    const curve = -Math.sin(Math.atan2(u.y - a.y, u.x - a.x) - dir)
    g.save()
    g.translate(a.x, a.y)
    g.rotate(dir)
    g.globalCompositeOperation = 'lighter'
    // Translucent filaments follow the projected anti-solar ray. Dust bends away
    // from the tangential motion. The particle envelope is only illustrative.
    for (const dust of [false, true]) {
      const d = length * (dust ? 0.78 : 1)
      const grad = g.createLinearGradient(0, 0, d, 0)
      grad.addColorStop(0, dust ? '#ffda9d' : '#b2faff')
      grad.addColorStop(0.43, dust ? '#ffd69977' : '#66abff9f')
      grad.addColorStop(1, dust ? '#bf8f5200' : '#3595ff00')
      g.strokeStyle = grad
      g.lineCap = 'round'
      for (let i = -15; i <= 15; i++) {
        const f = i / 15,
          spread = f * (dust ? 0.16 : 0.07)
        g.lineWidth = Math.max(1.2, r * (dust ? 0.45 : 0.21))
        g.globalAlpha = strength * (dust ? 0.054 : 0.095) * (1 - f * f)
        g.beginPath()
        g.moveTo(r * 0.41, r * f * 0.58)
        g.quadraticCurveTo(d * 0.45, d * spread * 0.38, d, d * (spread + (dust ? 0.37 * curve : 0)))
        g.stroke()
      }
    }
    g.globalAlpha = strength
    const size = r * (1.2 + 2.08 * strength)
    const coma = g.createRadialGradient(0, 0, 0, 0, 0, size)
    coma.addColorStop(0, '#b7f0ff69')
    coma.addColorStop(0.31, '#5be4e755')
    coma.addColorStop(0.59, '#30cfff20')
    coma.addColorStop(1, '#57d6ee00')
    g.fillStyle = coma
    g.fillRect(-size, -size, 2 * size, 2 * size)
    g.restore()
  }
}
