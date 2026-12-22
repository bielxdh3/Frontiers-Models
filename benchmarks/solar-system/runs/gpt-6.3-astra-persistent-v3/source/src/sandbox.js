import { $, notify } from './ui.js'
import { t, number } from './i18n.js'
import { defaults, Toolbox } from './toolbox.js'
import { camDirection, Replay } from './scenes.js'
import { isStar, isMinor, solarSystem, catalog } from './catalog.js'
import {
  get,
  empty,
  addBody,
  active,
  activate,
  rigid,
  approach,
  evolve,
  stableStep,
  fire,
} from './dynamics.js'
import { pickGrains, pickMatter, carveAntimatter, resizeBody } from './actions.js'
import { beltCloud, gasPlume, ringCloud, eject } from './grains.js'
import { relax } from './reassembly.js'
import { escape } from './impact.js'
import { Interactions } from './interactions.js'
import {
  cross,
  clamp,
  mad,
  add,
  sub,
  dist,
  len,
  lerp,
  dot,
  norm,
  mix,
  smooth,
  AU,
  DAY,
  Y,
  O,
  DEG,
} from './math.js'

export class Sandbox extends Interactions {
  constructor(app) {
    super()
    this.app = app
    this.cam = app.cam
    this.saved = {
      world: app.world,
      view: app.cam.snapshot(),
      paused: app.paused,
      chosen: app.chosen,
      rate: app.rate,
    }
    app.sandbox = true
    this.opts = defaults()
    this.tool = 'hand'
    this.selectedId = this.cam.focus
    this.history = new Replay()
    this.pointer = { x: 0, y: 0 }
    this.reset(structuredClone(this.saved.world))
    app.ui.mode(true)
    this.ui = new Toolbox(this)
    this.cam.manual = false
    this.select(get(this.world, this.cam.focus))
    let tutorial = true
    try {
      tutorial = !localStorage.getItem('orbitarium-tutorial-3')
    } catch {}
    if (tutorial) this.lesson(0)
  }
  get world() {
    return this.app.world
  }
  selected() {
    return get(this.world, this.selectedId)
  }
  select(b) {
    if (b?.id !== this.selectedId) {
      this.selectedId = b?.id || 0
      this.massRef = null
      this.opts.mass = this.opts.radius = 1
      this.ui?.render()
    }
    if (this.tool === 'mass' && b && !this.massRef) this.massRef = { mu: b.mu, r: b.r }
  }
  reset(world) {
    this.cancelInput()
    clearTimeout(notify.timer)
    $('notice').hidden = true
    if (this.replay) this.endReplay()
    this.app.world = world
    world.gravity = 1
    this.opts.gravity = 1
    this.pausedForTool = false
    this.debug = false
    this.painting = false
    this.scan = 0
    this.attention = null
    this.pair = null
    this.manualSpeed = false
    this.prep = null
    this.hoverBody = null
    this.massRef = null
    this.selectedId = 0
    this.preview = null
    this.deferred = null
    this.busy = false
    this.cam.manual = false
    this.cam.auto = null
    this.cam.flight = null
    this.history.reset()
    this.app.frames = this.app.lastSpeed = this.app.elapsed = 0
    this.app.chosen = this.saved.chosen
    this.app.rate = this.app.displayRate = this.saved.rate
    this.app.paused = this.saved.paused
    this.tool = 'hand'
    this.opts.mass = this.opts.radius = 1
    this.hoverHit = null
    this.paintPoints = []
    this.opts.gravity = 1
    this.tidal = null
    this.nova = null
    this.idle = 0
    this.focusTime = 0
    this.closeLesson()
    if (this.ui) {
      this.ui.presets(false)
      this.ui.render()
    }
    for (const b of world.bodies) for (const ring of b.rings) ringCloud(world, b, ring)
    const sun = world.bodies.find(isStar)
    if (world.solar && sun) beltCloud(world, this.app.renderer.belt, sun)
  }
  refreshView() {
    this.cam.update(0, this.world, this.app.renderer.width, this.app.renderer.height, this.app.sandbox)
    this.app.ui.sync()
  }
  command(id) {
    if (id === 'leave') {
      if (this.replay) this.endReplay()
      this.cancelInput()
      this.closeLesson()
      const a = this.app
      a.sandbox = false
      a.ui.mode(false)
      a.world = this.saved.world
      a.paused = this.saved.paused
      a.chosen = this.saved.chosen
      a.rate = this.saved.rate
      this.cam.restore(this.saved.view)
      a.ui.showInfo(get(a.world, this.cam.focus))
      $('guide').innerHTML = ''
      $('space').classList.remove('crosshair')
      $('readout').hidden = $('notice').hidden = true
      this.history.reset()
      a.box = null
    } else if (id === 'restart') {
      this.reset(structuredClone(this.saved.world))
      this.cam.restore(this.saved.view)
      this.cam.manual = false
      this.select(get(this.world, this.cam.focus))
    } else if (id === 'clear') {
      this.reset(empty())
      this.app.chosen = null
      this.app.paused = false
      this.cam.set(O, norm([0.05, 0.55, 1]), 47800)
      this.opts.create = 'earth'
      this.choose('bodies')
    } else if (id === 'scenarios') {
      if (this.replay) this.endReplay()
      this.closeLesson()
      this.ui.presets($('presets').hidden)
    } else if (id === 'help') {
      this.lesson(0)
    } else if (id === 'replay') {
      this.replay ? this.endReplay() : this.beginReplay()
    }
    this.refreshView()
  }
  restoreSolar() {
    this.reset(solarSystem())
    this.cam.skip()
    this.cam.manual = false
    this.app.paused = false
    this.refreshView()
  }
  escape() {
    if (this.replay) this.endReplay()
    this.cancelInput()
    this.ui.presets(false)
    this.closeLesson()
    this.choose('hand')
    this.cam.auto = null
  }
  choose(key) {
    if (this.replay) return
    this.cancelInput()
    if (this.tool === 'xray' && key !== 'xray') this.scan = 0
    this.tool = key
    this.hoverBody = null
    if (key === 'mass' && this.selected()) this.massRef = { mu: this.selected().mu, r: this.selected().r }
    this.ui?.presets(false)
    this.ui?.render()
    $('space').classList.toggle('crosshair', key !== 'hand')
    if (this.tutorial === 1 && key === 'hand') this.lesson(2)
    else if (key !== 'hand' && this.tutorial > 0 && this.tutorial < 4) this.closeLesson()
  }
  adjust(key) {
    const b = this.selected()
    if (key === 'gravity') {
      this.world.gravity = this.opts.gravity
      for (const c of this.world.crowds) if (c.ring && this.world.gravity !== 1) c.ring.disturbed = true
      if (this.world.gravity > 1.02)
        for (const b of this.world.bodies) if (b.frozen && b.thermal > 0.5) activate(b, this.app.templates)
    }
    if (b && this.tool === 'mass' && this.massRef) {
      resizeBody(b, this.massRef.mu * this.opts.mass, this.massRef.r * this.opts.radius)
      if (this.cam.focus === b.id) this.cam.goal = Math.max(b.r * 1.18, b.r * 4.25)
    }
  }
  play() {
    if (this.painting) {
      this.releaseShape()
      return true
    }
    if (this.replay) {
      this.replay.playing = !this.replay.playing
      this.app.paused = !this.replay.playing
      return true
    }
    return false
  }
  speedChosen() {
    this.manualSpeed = true
    if (this.replay) this.replay.rate = clamp(this.app.rate / 600, 0.025, 2)
  }
  focus(b, range = 5.1, hold = 5, force = false) {
    if (!b) return
    const c = this.cam
    if (!this.attention || this.attention.id !== b.id) {
      this.manualSpeed = false
      if (force || c.focus !== b.id) c.manual = false
    }
    this.attention = { id: b.id, range, hold }
    if (!c.manual && !c.flight && !c.free) {
      const f = c.byId.get(b.id)
      if (!f || !f.visible || f.rad < c.height * 0.1 || c.range > b.r * 20) {
        c.travel(b.id, b.p, c.dir, range * b.r, 1.6)
      }
    }
  }
  watch(a, b, launch = false) {
    if (!a || !b || a === b) return
    const q = approach(a, b, this.world.gravity)
    if (a.kind === 'hole' || b.kind === 'hole') {
      this.tidal = (a.kind === 'hole' ? b : a).id
      if (launch) {
        this.cam.manual = false
        this.manualSpeed = false
      }
      this.attention = null
      return
    }
    if (this.pair && [this.pair.a, this.pair.b].includes(a.id) && [this.pair.a, this.pair.b].includes(b.id))
      return
    if (launch) {
      this.cam.manual = false
      this.manualSpeed = false
    }
    this.pair = { a: a.id, b: b.id, age: 0, speed: q.vc, initial: q.r, total: q.touch, contact: null }
    this.attention = null
  }
  shoot(target) {
    if (!target) return
    const shot = addBody(this.world, this.opts.projectile, target.p)
    const c = this.cam
    const axis = norm(mad(c.right, c.up, 0.52)),
      side = norm(mad(c.up, c.right, -0.52))
    const min = escape((target.mu + shot.mu) * this.world.gravity, target.r + shot.r)
    const speed = Math.max(this.opts.requestedSpeed ?? 0, Math.ceil(min * 10) / 10, 0.025)
    fire(this.world, target, shot, speed, this.opts.angle, axis, side)
    this.app.paused = false
    this.watch(target, shot, true)
    this.manualSpeed = false
    this.select(target)
    if (this.opts.speed < min) {
      this.opts.speed = Math.ceil(min * 10) / 10
      this.ui.render()
    }
  }
  cameraDrag(f, x, y) {
    if (this.replay) return true
    if (this.tool !== 'hand' || f || this.overHandle) return false
    this.hoverHit = pickMatter(this.cam, x, y) || pickGrains(this.world, this.cam, x, y)
    return !this.hoverHit
  }
  beforeStep(dt) {
    const w = this.world,
      c = this.cam,
      a = this.app
    if (this.prep && !c.flight) {
      const target = get(w, this.prep)
      this.prep = null
      if (target) this.shoot(target)
    }
    if (!this.pair && !this.nova && w.bodies.length < 100) {
      let nearest = null
      for (let j = 0; j < w.bodies.length; j++)
        for (let k = 0; k < j; k++) {
          const b = w.bodies[j],
            p = w.bodies[k]
          if (
            b.cloud ||
            p.cloud ||
            isMinor(b) ||
            isMinor(p) ||
            b.kind === 'anti' ||
            p.kind === 'anti' ||
            (active(b) && active(p))
          )
            continue
          const q = approach(p, b, w.gravity)
          if (
            q.peri > q.touch * 1.5 ||
            q.inbound <= 0 ||
            q.r > Math.max(q.touch * 7, q.vc * (a.chosen || DAY) * 6)
          )
            continue
          if (!nearest || q.time < nearest.time) nearest = q
        }
      if (nearest) this.watch(nearest.a, nearest.b)
    }
    let rate = a.chosen ?? mix(600, DAY, c.wide)
    if (this.attention) {
      const b = get(w, this.attention.id)
      if (!b || this.attention.hold < 0) {
        this.attention = null
        c.auto = null
      } else {
        if (!c.manual && !c.flight && !c.free) {
          const bound = clamp((b.bound || b.r) / b.r, 1, 4)
          const spread = smooth(0.42, 1.45, ((b.kinetic || 0) * b.r) / b.mu)
          c.auto = {
            p: add(b.p, b.offset || O),
            range: Math.max(this.attention.range, mix(4.8, 3.55 * bound, spread)) * b.r,
            dir: c.dir,
            ease: 4,
            id: b.id,
          }
        }
        if (!this.manualSpeed) rate = clamp(Math.sqrt(b.r ** 3 / b.mu) * 0.208, 30, 420)
        if (!this.input && !c.traveling && !a.paused) this.attention.hold -= dt
      }
    }
    const pair = this.pair
    if (pair) {
      const left = get(w, pair.a),
        right = get(w, pair.b)
      if (!left || !right) {
        this.pair = null
        c.auto = null
      } else {
        const r = dist(left.p, right.p),
          touch = pair.total
        const v = pair.speed
        if (!a.paused && !this.pausedForTool) pair.age += dt
        const speedScale = clamp((0.35 * touch) / Math.max(0.001, v), 45, 680)
        if (!pair.contact && (r < touch * 1.04 || left.thermal > 0.29 || right.thermal > 0.29))
          pair.contact = pair.age
        const after = pair.contact ? pair.age - pair.contact : 0
        const far = smooth(touch * 2, touch * 12, r)
        const eta = (r - touch) / Math.max(v, dist(left.v, right.v), 0.01)
        if (!this.manualSpeed) {
          rate = pair.contact
            ? mix(speedScale, Math.max(320, speedScale * 1.8), smooth(1.1, 6, after))
            : Math.max(speedScale, eta * 0.74)
          if (r > touch * 6)
            rate = Math.max(rate, Math.min(34560000, eta * mix(0.95, 2.65, smooth(6, 50, r / touch))))
        }
        if (!c.manual && !c.flight && !c.free) {
          const a = left.r > right.r ? left : right,
            b = a === left ? right : left
          const p = add(a.p, a.offset || O),
            q = add(b.p, b.offset || O)
          const qSize = clamp(b.r / a.r)
          const flee = pair.contact && r > touch * 5
          const fraction = clamp(0.5 + (0.5 * (b.r - a.r)) / Math.max(r, 0.1), 0.08, 0.5)
          const mid = lerp(p, q, flee ? 0.06 : fraction * (1 - 0.68 * smooth(2, 8, after)))
          const radius = Math.max(a.r * 5.88, (Math.min(r, touch * 9.7) + touch) * (1.71 - 0.23 * qSize))
          const view = Math.max(
            a.r * 5.6,
            mix(radius, a.r * (6.8 + clamp(v / 10, 0, 5)), smooth(1.6, 7, after)),
          )
          const range = r > touch * 10 && !pair.contact ? Math.min(13 * AU, r * 2.08) : view
          // Keep the approach clear of a foreground silhouette. Rotate
          // the view toward the plane normal using the measured separation.
          const axis = norm(sub(q, p))
          const obliquity = dot(c.dir, axis)
          const untangle = pair.contact ? 0 : smooth(0.07, 0.54, Math.abs(obliquity))
          const angle = norm(mad(c.dir, axis, -obliquity * untangle * 0.92))
          c.auto = {
            p: mid,
            range,
            dir: len(angle) > 0.9 ? angle : c.dir,
            ease: pair.contact ? 4.5 : 7,
            id: a.id,
          }
        }
        if (after > 16 && (r > touch * 7 || (left.frozen && right.frozen))) {
          this.pair = null
          c.auto = null
        }
      }
    }
    if (this.tidal) {
      const near = get(w, this.tidal),
        hole = w.bodies.find((b) => b.kind === 'hole')
      if (near && hole) {
        const d = dist(near.p, hole.p),
          v = dist(near.v, hole.v)
        const orbitTime = d / (v + Math.sqrt(hole.mu / d))
        const stretch = clamp((near.bound || near.r) / near.r, 1, 180)
        const turn = smooth(9, 39, stretch)
        if (!this.manualSpeed) rate = clamp(orbitTime * 0.46, 8, 380)
        if (!c.manual && !c.flight && !c.free) {
          const range = Math.max(near.r * 7.5, Math.min(d * 2.9, near.r * (6 + 3.55 * stretch)))
          const radial = norm(sub(near.p, hole.p))
          const tangent = norm(cross(Y, radial))
          const follow = norm(mad(mad(radial, tangent, 0.31), Y, 0.155))
          const framing = norm(lerp(camDirection, follow, smooth(1.22, 2.45, stretch)))
          c.auto = { p: lerp(near.p, hole.p, 0.12 * turn), dir: framing, range, ease: 7, id: near.id }
        }
      } else {
        this.tidal = null
        c.auto = null
      }
    }
    if (this.nova) {
      const star = get(w, this.nova.id)
      if (star) {
        if (!this.manualSpeed) rate = 535
        if (!c.manual && !c.flight) {
          c.auto = {
            p: star.p,
            range: Math.max(AU * 5.25, this.nova.radius * 5.15),
            dir: camDirection,
            ease: 3,
          }
        }
      }
    }
    if (this.tutorial > 0 && this.tutorial < 4) rate = 1
    if (a.chosen != null && this.manualSpeed) rate = a.chosen
    return Math.max(0.01, rate)
  }
  transferGas(dt) {
    for (const h of this.world.bodies) {
      if (h.kind !== 'hole') continue
      for (const star of this.world.bodies.filter(isStar)) {
        const distance = dist(h.p, star.p)
        const gradient = ((2 * h.mu) / star.mu) * (star.r / distance) ** 3
        if (gradient < 0.11 || star.nextTransfer > this.world.time) continue
        const t = Math.sqrt(star.r ** 3 / star.mu)
        const dir = norm(sub(h.p, star.p))
        const mass0 = star.mu
        gasPlume(this.world, star, dir, clamp(gradient * 0.61, 0.09, 0.94), 86)
        const c = this.world.crowds.find((p) => p.kind === 'plume' && p.host === star.id)
        if (c) {
          const amount = clamp(0.033 * (gradient - 0.11), 0.00001, 0.057)
          star.mu = mass0 * (1 - amount)
          star.r *= Math.cbrt(1 - amount)
          for (let i = c.data.length - 86 * 12; i < c.data.length; i += 12)
            c.data[i + 8] = (mass0 * amount) / 86
        }
        star.nextTransfer = this.world.time + t * 0.046
      }
    }
  }
  async advance(dt) {
    const app = this.app,
      world = this.world
    if (this.replay) {
      if (this.replay.playing) this.rewind(dt)
      return 0
    }
    this.continuous(dt)
    const rate = this.beforeStep(dt)
    app.rate = rate
    if (app.paused || this.pausedForTool || this.painting || (this.tutorial > 0 && this.tutorial < 4))
      return 0
    const budget = rate * dt
    this.transferGas(budget)

    carveAntimatter(world, app.templates, budget)
    let seconds = rigid(world, budget, app.templates, (q) => this.watch(q.a, q.b))
    if (world.bodies.some(active) && budget - seconds > 1e-8) {
      const step = stableStep(world)
      const left = Math.min(step * 9, budget - seconds)
      const n = Math.max(1, Math.ceil(left / step))
      seconds += await evolve(world, app.solver, left / n, n)
    }
    if (app.world !== world || !app.sandbox) return 0
    this.tickNova(seconds)
    relax(world, seconds)
    for (const b of [...world.bodies]) if (b.cloud && b.age > 1800) eject(world, b)
    if (world.crowds.length) await app.grains.advance(world, seconds, app.templates)
    if (app.world !== world || !app.sandbox) return 0
    this.history.record(dt, world)
    return seconds
  }
  present(dt) {
    this.previewGuide()
    let n = this.world.bodies.reduce((s, b) => s + (b.matter?.length || 0) / 16, 0)
    n += this.world.crowds.reduce((s, c) => s + c.data.length / 12, 0)
    const meter = $('meter')
    meter.hidden = !this.debug && !this.replay
    if (this.debug) {
      meter.innerHTML =
        '<span><b>' +
        number(n) +
        '</b> ' +
        t('particles', 'partículas') +
        '</span> <span>' +
        Math.round(this.app.fps) +
        ' fps</span>'
    } else if (this.replay)
      meter.textContent =
        t('Replay', 'Rever') +
        '  ·  ' +
        number(this.replay.rate, 2) +
        '×  ·  ' +
        number(this.replay.at, 1) +
        ' s'
    const angle = this.opts.cut * DEG
    return { debug: this.debug, xray: this.scan, cut: [Math.sin(angle), 0, -Math.cos(angle)] }
  }
}
