import { add, sub, mad, mul, dot, dist, norm, len, clamp, TAU, X, Y, O, rng } from './math.js'
import { catalog, isStar, isSink } from './catalog.js'
import { addBody, drop, primary, orbitalVelocity, get } from './dynamics.js'
import {
  pickGrains,
  reclaim,
  brushRadius,
  pickMatter,
  surfaceOffset,
  rotateBody,
  convert,
  impulse,
  copyBody,
  separate,
  brushTarget,
} from './actions.js'
import { ringCloud, gasPlume, spawnDust } from './grains.js'
import { escape } from './impact.js'
import { handle, solution, firingArc } from './aim.js'
import { Sculptor } from './sculpt.js'
import { forbidden } from './toolbox.js'
import { $, notify } from './ui.js'
import { t, name, number } from './i18n.js'

const line = (x, y, X, Y, more = '') => '<path d="M' + x + ',' + y + ' L' + X + ',' + Y + '" ' + more + '/>'
const circle = (x, y, r, more = '') => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" ' + more + '/>'
function path(coords, more = '') {
  return (
    '<path d="M' +
    coords
      .map((p) =>
        p
          .slice(0, 2)
          .map((n) => n.toFixed(1))
          .join(' '),
      )
      .join(' L') +
    '" ' +
    more +
    '/>'
  )
}
export class Interactions extends Sculptor {
  cancelInput() {
    if (this.input?.op === 'hand' && this.input.held && this.input.initial) {
      const { body, initial } = this.input
      body.p = initial.p
      body.v = initial.v
    }
    this.input = null
    this.pausedForTool = false
    this.preview = null
    this.overHandle = false
    $('guide').innerHTML = ''
    $('readout').hidden = true
  }
  hover(x, y, e) {
    const c = this.cam,
      canvas = $('space')
    this.pointer = { x, y, over: e.target === canvas, shift: e.shiftKey }
    if (this.replay || !this.pointer.over) return
    const handlePos = this.tool === 'hand' ? handle(c, this.selected()) : null
    this.overHandle = !!handlePos && Math.hypot(x - handlePos[0], y - handlePos[1]) < 21
    const f = c.pick(x, y)
    this.hoverHit = f ? null : pickMatter(c, x, y)
    const b = f?.body || this.hoverHit?.body
    if (this.hoverBody !== b) {
      this.hoverBody = b
      if (this.tool === 'launch') this.ui.render()
    }
    canvas.style.cursor =
      this.tool === 'hand'
        ? this.overHandle
          ? 'crosshair'
          : 'grab'
        : forbidden(this.tool, b)
          ? 'not-allowed'
          : 'crosshair'
  }
  placement(x, y, reference = null, vertical = false, start = null) {
    const c = this.cam
    const pivot = reference ? c.chart.map(reference) : c.chart.map(c.point)
    const n = Math.abs(dot(c.forward, Y)) > 0.085 ? Y : c.forward
    if (vertical && start) {
      const s = dist(c.eye, pivot) / c.focal
      return mad(start.p, Y, (start.y - y) * s)
    }
    const p = c.plane(x, y, pivot, n)
    return c.chart.inverse(p)
  }
  down(x, y, frame, e) {
    this.closePopups()
    const op = this.tool,
      w = this.world,
      c = this.cam,
      o = this.opts
    const handlePos = op === 'hand' ? handle(c, this.selected()) : null
    const aiming = !!handlePos && Math.hypot(x - handlePos[0], y - handlePos[1]) < 23
    if (aiming) frame = c.byId.get(this.selectedId)
    let hit = !frame ? pickMatter(c, x, y) : null
    let f = frame || hit?.f
    let b = f?.body
    const loose =
      !f && !['bodies', 'sculpt', 'swarm', 'supernova', 'gravity', 'hole'].includes(op)
        ? pickGrains(w, c, x, y)
        : null
    if (loose && op !== 'hand' && op !== 'clone') {
      b = reclaim(w, loose)
      if (b) {
        this.refreshView()
        f = c.byId.get(b.id)
      }
    }
    if (forbidden(op, b)) {
      notify(t('This tool is unavailable here.', 'Esta ferramenta não funciona aqui.'))
      return
    }
    const p = this.placement(x, y)
    const start = {
      op,
      x,
      y,
      sx: x,
      sy: y,
      frame: f,
      body: b,
      hit,
      loose,
      surface: hit?.point || (f ? surfaceOffset(c, f, x, y) : null),
      p,
      start: performance.now(),
      last: performance.now(),
      aiming,
      shift: e.shiftKey,
      held: false,
      vector: [0, 0],
      speed: 0,
      age: 0,
    }
    this.input = start
    this.pointer = { x, y, over: true, shift: e.shiftKey }
    if (b && op !== 'clone') this.select(b)
    if (op === 'hand') {
      if (b) start.initial = { p: b.p.slice(), v: b.v.slice() }
    } else if (op === 'launch' && b) {
      if (f.rad < c.height * 0.064 || c.range > 17 * b.r) {
        this.prep = b.id
        this.app.fly(b)
      } else this.shoot(b)
    } else if (op === 'bodies') {
      const a = primary(w, p)
      const v = o.orbit ? orbitalVelocity(a, p, w.gravity) : a?.v || O
      const b = addBody(w, o.create, p, v)
      b.parent = a?.id || 0
      for (const ring of b.rings) ringCloud(w, b, ring)
      start.body = b
      start.initial = { p, v }
      this.select(b)
      this.pausedForTool = true
    } else if (op === 'swarm') {
      start.points = [p]
      this.pausedForTool = true
    } else if (op === 'sculpt') {
      this.sculpt(x, y)
    } else if (op === 'slice' || op === 'ring') {
      this.pausedForTool = true
    } else if (op === 'bomb' && b) {
      this.pausedForTool = true
      start.charge = 0.065
    } else if (op === 'hole') {
      if (b?.kind === 'hole') {
        drop(w, b)
        this.select(null)
        return
      }
      const at = f ? mad(b.p, c.ray(x, y), -Math.max(14500, b.r * 2.9)) : p
      const host = primary(w, at)
      const hole = addBody(w, 'hole', at, host?.v || O)
      hole.mu = catalog.earth.mu * 10 ** o.hole
      hole.r = clamp(5800 * Math.pow(hole.mu / catalog.sun.mu, 0.084), 1350, 16000)
      this.select(hole)
      if (host && dist(host.p, hole.p) < 180 * Math.max(hole.r, host.r)) this.watch(host, hole, true)
    } else if (op === 'anti') {
      const r = (b?.r || 6371) * o.anti
      const pos = b ? mad(add(b.p, start.surface), norm(start.surface), r * 0.58) : p
      const a = addBody(
        w,
        'anti',
        pos,
        b ? mad(b.v, norm(start.surface), -escape(b.mu, b.r) * 0.11) : primary(w, p)?.v || O,
      )
      a.r = r
      a.mu = (b?.mu || catalog.earth.mu) * o.anti ** 3 * 1.6
      if (b) this.focus(b)
    } else if (op === 'supernova') {
      const star = isStar(b || {}) ? b : w.bodies.find(isStar)
      if (!star) {
        const created = addBody(w, 'sun', p)
        this.cam.set(created.p, c.dir, created.r * 4.6, created.id)
        this.select(created)
        notify(t('A star is ready. Click it to begin.', 'Estrela criada. Clique nela para começar.'))
      } else if (isStar(b || {})) this.burst(b)
      else this.app.fly(star)
    } else if (op === 'material' && b) {
      convert(b, +o.mat)
      this.focus(b)
    } else if (op === 'mass' && b) {
      this.massRef ??= { mu: b.mu, r: b.r }
      this.focus(b, 5.1)
    } else if (op === 'xray' && b) {
      this.scan = this.scan === b.id ? 0 : b.id
      if (this.scan) {
        if (!isStar(b) && !b.matter) {
          brushTarget(b, this.app.templates)
          b.frozen = true
          b.freezeAngle = b.angle
        }
        if (!this.pair) this.focus(b, 4.8, 12)
      }
    } else if (['laser', 'heat', 'pull', 'spin'].includes(op) && b) {
      if (!isStar(b)) brushTarget(b, this.app.templates)
      if (!this.pair) this.focus(b, 5.9, 4)
      if (op !== 'spin') this.applyBeam(start, 0.03)
    }
  }
  closePopups() {
    if (!$('presets').hidden) this.ui.presets(false)
  }
  move(x, y, e, moved) {
    const drag = this.input
    if (!drag) return
    const now = performance.now(),
      dt = Math.max(2, now - drag.last)
    const dx = x - drag.x,
      dy = y - drag.y
    const prevX = drag.x,
      prevY = drag.y
    if (Math.hypot(dx, dy) > 0) drag.last = now
    Object.assign(drag, { x, y, shift: e.shiftKey })
    this.pointer = { x, y, over: true, shift: e.shiftKey }
    if (!moved) return
    const w = this.world,
      c = this.cam,
      o = this.opts
    let b = drag.body
    if (!b && drag.loose && (drag.op === 'hand' || drag.op === 'clone')) {
      b = drag.body = reclaim(w, drag.loose, drag.op === 'clone')
      if (!b) return
      drag.initial = { p: b.p.slice(), v: b.v.slice() }
      if (drag.op === 'clone') {
        drag.held = true
        drag.source = drag.initial
        this.pausedForTool = true
      }
      this.refreshView()
      this.select(b)
    }
    if (drag.op === 'hand' && b) {
      if (!drag.held) {
        if (drag.hit && !drag.aiming) {
          b = drag.body = separate(w, drag.hit)
          drag.initial = { p: b.p.slice(), v: b.v.slice() }
          this.select(b)
          this.refreshView()
        }
        drag.held = true
        this.pausedForTool = true
        if (!drag.aiming && c.focus === b.id) {
          c.point = b.p.slice()
          c.focus = 0
        }
        c.cancel()
        $('space').style.cursor = 'grabbing'
      }
      if (drag.aiming) {
        drag.vector = [drag.sx - x, drag.sy - y]
        drag.speed = clamp(Math.hypot(...drag.vector) / (0.32 * c.height)) * 60
      } else {
        const start = drag.initial
        const floor = this.placement(x, y, start.p, e.shiftKey, { p: start.p, y: drag.sy })
        const base = this.placement(drag.sx, drag.sy, start.p)
        const translated = add(start.p, sub(floor, base))
        b.p = e.shiftKey ? floor : translated
        const speed = (Math.hypot(dx, dy) * 1000) / dt
        drag.speed = clamp(60 * (1 - Math.exp(-speed / 1280)), 0, 60)
        drag.vector = [dx, dy]
        const near = c.frames.find(
          (f) => f.visible && f.body !== b && Math.hypot(f.x - x, f.y - y) < f.rad + 6,
        )
        drag.over = near?.body
      }
      this.preview = solution(w, c, b, drag.vector, drag.speed, drag.over)
      if (this.tutorial === 2) this.lesson(3)
    } else if (drag.op === 'bodies') {
      drag.vector = [x - drag.sx, y - drag.sy]
      drag.speed = 60 * clamp(Math.hypot(...drag.vector) / (0.29 * c.height))
      this.preview = solution(w, c, b, drag.vector, drag.speed)
    } else if (drag.op === 'clone' && b) {
      if (!drag.held) {
        drag.source = b
        b = drag.body = drag.hit ? separate(w, drag.hit, true) : copyBody(w, b)
        drag.held = true
        this.pausedForTool = true
        for (const ring of b.rings) ringCloud(w, b, ring)
      }
      b.p = this.placement(x, y, drag.source.p, e.shiftKey, { p: drag.source.p, y: drag.sy })
      this.select(b)
    } else if (drag.op === 'spin' && b) {
      const f = c.byId.get(b.id)
      if (!f) return
      const ax = prevX - f.x,
        ay = prevY - f.y,
        bx = x - f.x,
        by = y - f.y
      let turn = Math.atan2(ax * by - ay * bx, ax * bx + ay * by)
      if (
        Math.abs(ax * by - ay * bx) < 0.01 ||
        Math.min(Math.hypot(ax, ay), Math.hypot(bx, by)) < f.rad * 0.17
      )
        turn = dx / Math.max(8, f.rad)
      rotateBody(b, b.axis, clamp(turn, -0.65, 0.65) * o.spin * 0.79)
    } else if (drag.op === 'swarm') {
      if (Math.hypot(x - drag.sx, y - drag.sy) > 2) drag.points.push(this.placement(x, y))
    } else if (drag.op === 'sculpt') this.sculpt(x, y)
    else if (['heat', 'laser', 'pull'].includes(drag.op)) {
      let f = c.pick(x, y)
      if (!f && !drag.body) {
        const cluster = pickGrains(w, c, x, y)
        const piece = cluster && reclaim(w, cluster)
        if (piece) {
          this.refreshView()
          f = c.byId.get(piece.id)
          this.select(piece)
        }
      }
      if (f && !forbidden(drag.op, f.body)) {
        if (drag.body !== f.body) brushTarget(f.body, this.app.templates)
        drag.body = f.body
        drag.frame = f
        if (drag.op === 'laser') drag.drill = 0
      }
    }
  }
  up(x, y, e, moved) {
    const d = this.input
    if (!d) return
    const c = this.cam,
      w = this.world,
      b = d.body,
      o = this.opts,
      op = d.op
    this.pausedForTool = false
    if (this.preview?.transfer && b && !(op === 'hand' && !d.aiming && performance.now() - d.last > 139)) {
      this.preview = solution(w, c, b, d.vector, d.speed, this.preview.target, true)
    }
    if (op === 'hand' && b && d.held) {
      const paused = performance.now() - d.last > 139
      const held = !d.aiming && (paused || d.speed < 1)
      const near = d.over || w.bodies.find((a) => a !== b && dist(a.p, b.p) < (a.r + b.r) * 1.06)
      if (near && !d.aiming) {
        const f = c.byId.get(near.id)
        const n = norm(mad(c.right, x - (f?.x || x) + 0.001, c.up, (f?.y || y) - y))
        b.p = mad(near.p, n, 2.35 * (b.r + near.r))
        b.v = near.v.slice()
        this.watch(near, b, true)
        this.cam.travel(0, lerpSafe(b.p, near.p, 0.5), c.dir, 6.5 * (b.r + near.r), 1.9)
        if (this.tutorial === 3) this.lesson(2)
      } else if (held) {
        const host = primary(w, b.p, b)
        b.v = orbitalVelocity(host, b.p, w.gravity)
        b.parent = host?.id || 0
        if (this.tutorial === 3) this.lesson(2)
      } else if (this.preview) {
        b.v = this.preview.velocity
        b.parent = 0
        if (this.preview.target) this.watch(this.preview.target, b, true)
        this.manualSpeed = false
        if (this.tutorial === 3) this.lesson(4)
      }
    } else if (op === 'bodies' && b) {
      if (this.preview && moved) {
        b.v = this.preview.velocity
        if (this.preview.target) this.watch(this.preview.target, b, true)
      }
      const host = primary(w, b.p, b)
      if (!host && c.range < b.r * 3.9) c.set(b.p, c.dir, b.r * 5.4, b.id)
    } else if (op === 'swarm') this.spray(d)
    else if (op === 'ring' && b) {
      const f = c.byId.get(b.id) || d.frame
      const start = Math.hypot(d.sx - f.x, d.sy - f.y) / Math.max(1, f.rad)
      const end = Math.hypot(x - f.x, y - f.y) / Math.max(1, f.rad)
      const inner = clamp(start, 1.15, 2.12),
        outer = moved ? clamp(end, inner + 0.32, 6) : 2.26
      const ring = { inner, outer, ice: o.ice === 'ice', natural: false }
      if (b.rings.length) {
        for (const c of w.crowds) if (c.host === b.id && c.ring) c.ring.disturbed = true
      }
      b.rings.unshift(ring)
      ringCloud(w, b, ring)
      this.focus(b, Math.max(6.8, outer * 3.61))
    } else if (op === 'bomb' && b) {
      const core = o.core === 'core',
        q = d.charge || 0.08
      if (isStar(b)) gasPlume(w, b, norm(d.surface), 0.52 + q * 1.98, 900)
      else {
        brushTarget(b, this.app.templates)
        const width = core ? 0.52 + 1.12 * q : 0.15 + q * 0.57
        impulse(b, 'bomb', core ? O : d.surface, norm(d.surface), width, 0.1 + 0.94 * q, 1, { core })
      }
      if (!this.pair) this.focus(b, 5.1 + q * 3)
      this.updateCharge(0)
    } else if (op === 'slice') this.cut(d, x, y)
    else if (op === 'clone' && b && !moved) {
      const twin = copyBody(w, b)
      twin.p = mad(b.p, c.right, b.r * 2.4)
      this.watch(b, twin, true)
    }
    if (op === 'sculpt' && this.painting) this.painting.prev = null
    this.input = null
    this.preview = null
    this.overHandle = false
    $('readout').hidden = true
  }
  cut(d, x, y) {
    const c = this.cam
    const dx = x - d.sx,
      dy = y - d.sy
    const l = Math.hypot(dx, dy)
    const ax = l > 3 ? dx / l : 1,
      ay = l > 3 ? dy / l : 0
    const normal = norm(add(mul(c.right, -ay), mul(c.up, -ax)))
    if (!d.body && this.world.crowds.length) {
      const hit = pickGrains(this.world, c, d.sx, d.sy, 8, [x, y])
      if (hit) {
        d.body = reclaim(this.world, hit)
        if (d.body) {
          this.refreshView()
          this.select(d.body)
        }
      }
    }
    for (const f of c.frames) {
      const b = f.body
      if (!f.visible || isSink(b)) continue
      const along = (f.x - d.sx) * ax + (f.y - d.sy) * ay
      const off = (f.x - d.sx) * -ay + (f.y - d.sy) * ax
      if ((Math.abs(off) > f.rad || along < -f.rad || along > l + f.rad) && b !== d.body) continue
      brushTarget(b, this.app.templates)
      const point = mul(normal, clamp(-off / Math.max(0.1, f.rad), -0.9, 0.9) * b.r)
      impulse(b, 'slice', point, normal, 0.058, this.opts.spread)
      if (!this.pair) this.focus(b, 6.3)
    }
  }
  applyBeam(d, dt) {
    const c = this.cam,
      b = d.body,
      o = this.opts
    const f = c.byId.get(b.id)
    if (!f || forbidden(d.op, b)) return
    const p = d.hit?.point || surfaceOffset(c, f, d.x, d.y)
    if (isStar(b)) {
      if (!d.plume || d.age > d.plume) {
        gasPlume(this.world, b, norm(p), d.op === 'pull' ? 1.64 : 0.92, 105)
        d.plume = d.age + 0.16
      }
      return
    }
    const radius = brushRadius[d.op]
    const strength = d.op === 'pull' ? o.force : d.op === 'laser' ? o.power : o.temp
    d.drill = (d.drill || 0) + dt
    if (!b.matter || b.frozen) brushTarget(b, this.app.templates)
    impulse(b, d.op, p, c.ray(d.x, d.y), radius, strength, Math.min(dt, 0.057), {
      shift: d.shift || c.keys.has('ShiftLeft'),
      depth: 0.52 + d.drill * 1.4,
    })
  }
  continuous(dt) {
    const d = this.input
    if (!d) return
    d.age += dt
    if (d.body && ['laser', 'heat', 'pull'].includes(d.op)) this.applyBeam(d, dt)
    if (d.op === 'bomb' && d.body) {
      d.charge = clamp(0.075 + (performance.now() - d.start) / 1480)
      this.updateCharge(d.charge)
    }
  }
  updateCharge(q) {
    const el = $('panel').querySelector('.charge')
    if (!el) return
    const value = Math.round(q * 100) + '%'
    el.querySelector('i').style.width = value
    el.parentElement.querySelector('output').textContent = value
  }
  spray(d) {
    const w = this.world,
      c = this.cam
    const points = d.points,
      origin = points[0],
      host = primary(w, origin)
    let v = norm(sub(points.at(-1), origin))
    if (!len(v)) v = host ? norm(sub(host.p, origin)) : c.right
    const data = [],
      random = rng((w.time + 1) * 1979 + w.next)
    const scale = clamp(c.range * 0.033, 22, 2e6)
    const count = clamp(Math.round((85 + points.length * 4) * this.opts.density), 6, 2400)
    for (let i = 0; i < count; i++) {
      const jitter = mul([random() - 0.5, random() - 0.5, random() - 0.5], scale * 2.2)
      const r = clamp(16 + random() ** 3 * 137, 2, Math.max(5, (host?.r || 6000) * 0.041))
      const off = add(sub(points[Math.floor(random() * points.length)], origin), jitter)
      const vel = mad(mul(v, 8 + random() * 14), norm(jitter), random() * 1.6)
      data.push(...off, r, ...vel, 0, 7.97e-7 * r ** 3, w.next, 0, 0)
    }
    spawnDust(w, 'swarm', origin, host?.v || O, data)
    w.next++
    if (host && c.range < host.r * 40) this.focus(host, 6.3)
  }
  previewGuide() {
    const c = this.cam,
      op = this.tool,
      o = this.opts,
      d = this.input
    const guide = $('guide'),
      read = $('readout')
    const { x, y, over } = this.pointer
    const scale = innerWidth / c.width
    guide.setAttribute('viewBox', '0 0 ' + c.width + ' ' + c.height)
    let html = '',
      caption = ''
    const f = c.pick(x, y) || this.hoverHit?.f
    const selected = this.selected()
    if (!this.replay && !this.debug && $('presets').hidden) {
      if (
        op === 'hand' &&
        selected &&
        !d &&
        (!this.pair || this.cam.manual || this.app.paused) &&
        !this.tidal
      ) {
        const handlePos = handle(c, selected),
          body = c.byId.get(selected.id)
        if (handlePos && body) {
          const [hx, hy] = handlePos
          const u = norm([hx - body.x, hy - body.y, 0])
          html += line(body.x + body.rad * u[0], body.y + body.rad * u[1], hx, hy, 'stroke-dasharray="3 4"')
          html += circle(hx, hy, 12, 'fill="#191b20"') + circle(hx, hy, 4, 'fill="#ffc473"')
          if (this.overHandle) caption = t('Pull back to aim', 'Puxe para mirar')
        }
      }
      if (this.preview) {
        const pr = this.preview
        const pts = pr.path.map((q) => c.project(c.chart.map(q))).filter((p) => p[2] > 0)
        if (pts.length > 1) html += path(pts, 'stroke-width="2.1" stroke-dasharray="5 6"')
        caption = number(pr.speed, 1) + ' km/s'
        if (pr.target) {
          const hit = c.byId.get(pr.target.id)
          if (hit) html += circle(hit.x, hit.y, Math.max(19, hit.rad + 8), 'stroke-width="2"')
          caption =
            number(pr.speed, 1) +
            ' km/s  ·  ' +
            name(pr.target) +
            ' · ' +
            t('impact ', 'impacto ') +
            number(pr.impact, 1) +
            ' km/s · ' +
            number(pr.angle) +
            '°'
        }
      } else if (over && op !== 'hand' && op !== 'gravity') {
        let radius = Math.max(9, (brushRadius[op] || 0.085) * (f?.rad || 132))
        if (op === 'bomb') radius = (f?.rad || 84) * (0.16 + 0.8 * (d?.charge || 0))
        if (op === 'anti') radius = (f?.rad || 95) * o.anti
        if (op === 'sculpt') radius = c.height * o.brush * 0.5
        if (op === 'bodies' || op === 'clone')
          radius = clamp(
            op === 'clone' ? f?.rad || 10 : (c.focal * catalog[o.create].r) / c.range,
            9,
            c.height * 0.32,
          )
        if (op === 'ring' && d?.frame)
          html += circle(
            d.frame.x,
            d.frame.y,
            Math.max(d.frame.rad * 1.44, Math.hypot(x - d.frame.x, y - d.frame.y)),
          )
        else if (op === 'slice' && d)
          html += line(d.sx, d.sy, x, y, 'stroke-width="2.6"') + circle(d.sx, d.sy, 4)
        else if (op === 'launch' && f) {
          const r = f.body.r + catalog[o.projectile].r
          const target = f.body,
            mu = (target.mu + catalog[o.projectile].mu) * this.world.gravity
          const speed = Math.max(escape(mu, r), o.speed)
          const steps = firingArc(
            this.world,
            c,
            target,
            catalog[o.projectile],
            Math.max(0.025, speed),
            o.angle,
          ).map((p) => c.project(mad(f.p, p, f.scale)))
          html +=
            path(steps, 'stroke-dasharray="5 5"') +
            circle(f.x, f.y, Math.max(f.rad, 12) + 4) +
            circle(...steps[0].slice(0, 2), 7, 'fill="#ffc473"')
          caption = number(speed, 1) + ' km/s · ' + number(o.angle) + '°'
        } else html += circle(x, y, radius, 'stroke-dasharray="5 3"')
        if (op === 'laser' && d) {
          html += line(
            x + c.height * 0.32,
            c.height + 15,
            x,
            y,
            'stroke="#ff7b38" stroke-opacity=".36" stroke-width="8"',
          )
          html +=
            line(x + c.height * 0.32, c.height + 15, x, y, 'stroke="#ffdec2" stroke-width="1.9"') +
            circle(x, y, 4, 'fill="white"')
        }
        if (op === 'spin' && f) {
          const speed = Math.abs(f.body.spin)
          const period = TAU / Math.max(1e-12, speed)
          caption = t('Rotation  ', 'Rotação  ') + number(period / 3600, 2) + ' h'
        }
        if (op === 'swarm' && d) html += line(d.sx, d.sy, x, y, 'stroke-dasharray="4 5"')
        if (forbidden(op, f?.body)) caption = t('Unavailable', 'Indisponível')
      }
    }
    guide.innerHTML = html
      ? '<g fill="none" stroke="#ffcb87" stroke-width="1.55" stroke-linecap="round">' + html + '</g>'
      : ''
    read.hidden = !caption
    if (caption) {
      read.textContent = caption
      read.style.left = clamp(x * scale + 19, 8, innerWidth - read.offsetWidth - 8) + 'px'
      read.style.top = clamp(y * scale + 16, 8, innerHeight - 60) + 'px'
    }
  }
}
function lerpSafe(a, b, t) {
  return mad(a, sub(b, a), t)
}
