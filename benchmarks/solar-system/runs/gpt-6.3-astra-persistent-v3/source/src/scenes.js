import { AU, add, sub, mul, norm, dist, cross, len, mad, lerp, mix, clamp, rng, O, X, Y, Z } from './math.js'
import { catalog, solarSystem, isSink, isMinor } from './catalog.js'
import { addBody, empty, encounter, activate, get, drop } from './dynamics.js'
import { inbound } from './impact.js'
import { impulse } from './actions.js'
import { gasPlume, spawnDust } from './grains.js'
import { scenarios } from './toolbox.js'
import { $, btn, notify } from './ui.js'
import { t } from './i18n.js'
import { icon } from './icons.js'

export const camDirection = norm([-0.16, 0.74, 0.89])
export function makeScene(index, makeTorus) {
  if (index < 4) {
    const [speed, angle] = [
      [1, 0],
      [2, 55],
      [5, 0],
      [1, 45],
    ][index]
    const w = encounter(speed, angle)
    return { w, dir: norm([0.33, 0.834, 0.65]), point: [8100, 0, 0], range: 55500, pair: w.bodies.slice() }
  }
  let w = empty(),
    point = O,
    dir = camDirection,
    range = 66000,
    rate = 460,
    pair = null,
    follow = 0
  const put = (key, p, v = O) => addBody(w, key, p, v)
  if (index === 4) {
    const h = put('hole', O)
    const d = 895000,
      peri = 265000
    const a = put('earth', [d, 0, 0], inbound(h.mu, peri, d, Math.sqrt((2 * h.mu) / peri), 90, X, [0, 0, -1]))
    point = a.p
    range = 128000
    rate = 155
    follow = a.id
    dir = norm([0.25, 0.89, 0.31])
  } else if (index === 5) {
    const a = put('earth', O),
      b = put('moon', [384400, 0, 0])
    b.parent = a.id
    range = 750000
    point = [181000, 0, 0]
    pair = [a, b]
  } else if (index === 6) {
    const a = put('saturn', O)
    const along = norm(cross(a.axis, Z))
    const p = mad(mul(along, -1.993 * a.r), a.axis, 3.64 * a.r)
    put('neptune', p, mul(a.axis, -61))
    range = 620000
    point = [-75000, 0, 0]
    rate = 705
    dir = norm([0.15, 0.25, 1])
  } else if (index === 7) {
    const a = makeTorus(w)
    point = a.p
    range = 53500
    dir = norm([-0.2, 0.82, 0.67])
    rate = 525
  } else if (index === 8) {
    const a = put('jupiter', O)
    const b = put('earth', [168000, 0, 65200], [-23, 0, 5.5])
    range = 485000
    point = [56500, 0, 0]
    dir = norm([0.05, 0.37, 1])
    pair = [a, b]
  } else if (index === 9) {
    put('earth', O)
    const random = rng(27201),
      data = []
    for (let j = 0; j < 1350; j++) {
      const x = 11100 + random() * 40500,
        y = (random() - 0.5) * 19400,
        z = (random() - 0.5) * 18700
      const r = 22 + random() ** 4 * 123
      const v = mul(norm([-x, -y * 0.65, -z * 0.37]), 8 + random() * 13)
      data.push(x, y, z, r, ...v, 0, 8.2e-7 * r ** 3, w.next, 0, 0)
    }
    spawnDust(w, 'swarm', O, O, data)
    range = 76400
    point = [9800, 0, 0]
    rate = 405
  } else if (index === 10) {
    const a = put('sun', [-3200000, 0, 0]),
      b = put('red', [3200000, 0, 0])
    b.mu *= 2.7
    b.r *= 2.7
    const q = b.mu / (b.mu + a.mu),
      v = Math.sqrt((a.mu + b.mu) / 6400000)
    a.p[0] = -q * 6400000
    b.p[0] = (1 - q) * 6400000
    a.v = [0, 0, q * v]
    b.v = [0, 0, -(1 - q) * v]
    const d = 18800000
    put('earth', [d, 0, 0], [0, 0, -Math.sqrt((a.mu + b.mu) / d)])
    range = 54200000
    rate = 12700
  } else if (index === 11) {
    w = solarSystem()
    drop(w, w.bodies[0])
    range = AU * 13.3
    rate = 259200
    dir = norm([0.23, 0.49, 1])
  }
  return { w, point, dir, range, rate, pair, follow }
}

// Record state, not images. Each mapped GPU grain buffer is immutable
// between calls, so consecutive frames can share undisturbed populations.
function snapshot(w) {
  const { crowds, ...rest } = w
  const saved = structuredClone(rest)
  saved.crowds = crowds.map((c) => ({
    ...c,
    ring: c.ring ? { ...c.ring } : undefined,
    p: c.p.slice(),
    v: c.v.slice(),
  }))
  return saved
}
export class Replay {
  constructor() {
    this.reset()
  }
  reset() {
    this.frames = []
    this.now = 0
    this.next = 0
    this.bytes = 0
  }
  record(dt, w) {
    this.now += dt
    if (this.now < this.next) return
    this.next = this.now + 0.093
    const bytes =
      w.bodies.reduce((n, b) => n + (b.matter?.byteLength || 0), 0) +
      w.crowds.reduce((n, c) => n + c.data.byteLength, 0)
    this.frames.push({ time: this.now, world: snapshot(w), bytes })
    this.bytes += bytes
    while (
      this.frames.length > 2 &&
      (this.now - this.frames[0].time > 10.2 || this.bytes > 192 * 1024 * 1024)
    )
      this.bytes -= this.frames.shift().bytes
  }
  at(elapsed) {
    const time = this.frames[0].time + elapsed
    let idx = this.frames.findIndex((f) => f.time > time)
    if (idx === -1) return this.frames.at(-1).world
    if (!idx) return this.frames[0].world
    const a = this.frames[idx - 1],
      b = this.frames[idx],
      f = clamp((time - a.time) / (b.time - a.time))
    const out = { ...a.world, time: mix(a.world.time, b.world.time, f) }
    out.bodies = a.world.bodies.map((o) => {
      const p = get(b.world, o.id)
      if (!p || dist(o.p, p.p) > Math.max(o.r * 20, len(o.v) * (b.world.time - a.world.time) * 2.5)) return o
      const val = { ...o, p: lerp(o.p, p.p, f), v: lerp(o.v, p.v, f), angle: mix(o.angle, p.angle, f) }
      if (p.offset && o.offset) val.offset = lerp(o.offset, p.offset, f)
      if (o.matter && o.matter.length === p.matter?.length) {
        const d = (val.matter = o.matter.slice())
        for (let j = 0; j < d.length; j += 16)
          for (const k of [0, 1, 2, 7]) d[j + k] = mix(d[j + k], p.matter[j + k], f)
      }
      return val
    })
    return out
  }
}

export class Programs {
  scenario(index) {
    const s = makeScene(index, (w) => this.torus(w))
    this.reset(s.w)
    this.cam.set(s.point, s.dir, s.range, s.follow)
    this.app.paused = false
    this.app.chosen = s.rate ?? null
    this.app.rate = this.app.displayRate = s.rate || 490
    if (s.pair) this.watch(...s.pair, true)
    if (s.follow) {
      this.tidal = s.follow
      this.cam.manual = false
    }
    this.select(s.follow ? get(s.w, s.follow) : null)
    this.refreshView()
    this.history.record(0.01, s.w)
    notify(t(...scenarios[index]), 1700)
  }
  beginReplay() {
    const frames = this.history.frames
    if (frames.length < 3) {
      notify(t('Let the simulation run for a moment.', 'Deixe a simulação rodar por um instante.'))
      return
    }
    const a = this.app
    this.cancelInput()
    this.replay = {
      live: this.world,
      view: this.cam.snapshot(),
      paused: a.paused,
      speed: a.rate,
      display: a.displayRate,
      scan: this.scan,
      rate: 0.35,
      chosen: a.chosen,
      manual: this.manualSpeed,
      playing: true,
      at: 0,
      end: frames.at(-1).time - frames[0].time,
    }
    this.cam.cancel()
    this.cam.focus = 0
    this.cam.manual = false
    a.paused = false
    a.world = this.history.at(0)
    this.scan = 0
    this.ui.presets(false)
    $('app').classList.add('replaying')
    btn($('replay'), 'close', t('Live', 'Ao vivo'), t('Return to the present', 'Voltar ao presente'))
  }
  rewind(dt) {
    const r = this.replay
    r.at += dt * r.rate
    if (r.at >= r.end) {
      r.at = r.end
      r.playing = false
      this.app.paused = true
    }
    this.app.world = this.history.at(r.at)
    if (!this.cam.manual && this.pair) {
      const a = get(this.world, this.pair.a),
        b = get(this.world, this.pair.b)
      if (a && b) this.cam.point = lerp(a.p, b.p, 0.32)
    }
  }
  endReplay() {
    const a = this.app,
      r = this.replay
    a.world = r.live
    this.cam.restore(r.view)
    a.paused = r.paused
    a.chosen = r.chosen
    a.rate = r.speed
    a.displayRate = r.display
    this.scan = r.scan
    this.manualSpeed = r.manual
    this.replay = null
    $('app').classList.remove('replaying')
    $('panel').hidden = false
    btn($('replay'), 'replay', t('Replay', 'Rever'), t('Slow-motion replay', 'Rever em câmera lenta'))
  }
  lesson(n) {
    if (this.replay) this.endReplay()
    try {
      localStorage.setItem('orbitarium-tutorial-3', 'seen')
    } catch {}
    const lesson = $('lesson')
    if (n === 1) {
      const w = empty()
      addBody(w, 'earth', [-10050, 0, 0])
      addBody(w, 'mars', [10050, 0, 0])
      this.reset(w)
      this.cam.set(O, norm([0, 0.55, 1]), 41500)
      this.refreshView()
      this.app.paused = false
      this.app.chosen = null
      this.choose('hand')
    }
    this.tutorial = n
    const steps = [
      [
        t('Throw a planet', 'Arremesse um planeta'),
        t(
          'Try a short practice shot with Mars and Earth. Restart brings this system back.',
          'Pratique um arremesso com Marte e a Terra. Reiniciar traz este sistema de volta.',
        ),
      ],
      [
        t('Choose the Hand', 'Escolha a Mão'),
        t('Click the first tool in the bar below.', 'Clique na primeira ferramenta da barra abaixo.'),
      ],
      [
        t('Pick up Mars', 'Pegue Marte'),
        t(
          'Hold the red planet and drag it toward Earth.',
          'Segure o planeta vermelho e arraste em direção à Terra.',
        ),
      ],
      [
        t('Release in motion', 'Solte em movimento'),
        t(
          'Aim at Earth. Let go while Mars is moving, before they touch.',
          'Mire na Terra. Solte Marte em movimento antes de encostar.',
        ),
      ],
      [
        t('Watch the impact', 'Observe o impacto'),
        t(
          'Use the wheel to zoom or press P to see the actual particles.',
          'Use a roda do mouse para aproximar ou tecle P para ver as partículas.',
        ),
      ],
    ]
    lesson.innerHTML =
      '<strong>' +
      t('Quick start', 'Primeiros passos') +
      (n ? '  ·  ' + n + ' / 4' : '') +
      '</strong><h2>' +
      steps[n][0] +
      '</h2><p>' +
      steps[n][1] +
      '</p><div class="row"><button class="flat">' +
      t('Skip', 'Pular') +
      '</button></div>'
    const row = lesson.querySelector('.row')
    row.firstChild.onclick = () => {
      if (n > 0 && n < 4) this.command('restart')
      this.closeLesson()
    }
    if (!n || n === 4) {
      if (n === 4) row.firstChild.hidden = true
      const b = document.createElement('button')
      b.className = 'accent'
      b.innerHTML = (n ? t('Done', 'Concluir') : t('Try it', 'Experimentar')) + icon(n ? 'check' : 'arrow')
      b.onclick = () => (n ? this.closeLesson() : this.lesson(1))
      row.appendChild(b)
    }
    $('tools')
      .querySelector('[data-tool="hand"]')
      ?.classList.toggle('guided', n === 1)
    lesson.hidden = false
  }
  closeLesson() {
    this.tutorial = null
    $('lesson').hidden = true
    $('tools').querySelector('.guided')?.classList.remove('guided')
  }
  burst(star) {
    this.app.paused = false
    this.manualSpeed = false
    this.cam.manual = false
    this.cam.flight = null
    this.pair = null
    this.nova = {
      id: star.id,
      sourceRadius: star.r,
      sourceMu: star.mu,
      elapsed: 0,
      radius: 0,
      struck: new Set(),
    }
  }
  tickNova(dt) {
    const n = this.nova
    if (!n) return
    const w = this.world,
      star = get(w, n.id)
    if (!star) {
      this.nova = null
      delete w.shell
      this.cam.auto = null
      return
    }
    n.elapsed += dt
    if (n.elapsed < 490) {
      star.r = n.sourceRadius * (1 - 0.94 * (n.elapsed / 490) ** 2)
      return
    }
    if (!n.radius) {
      star.r = Math.min(n.sourceRadius * 0.04, 11800)
      star.mu *= 0.53
      star.key = 'remnant'
      star.flare = { dir: Y, energy: 96 }
      gasPlume(w, star, Y, 1.31, 350)
    }
    const previous = n.radius
    n.radius = (n.elapsed - 490) * 47500
    w.shell = { p: star.p.slice(), r: n.radius, previous }
    for (const b of w.bodies.slice()) {
      if (b === star || isSink(b) || n.struck.has(b.id)) continue
      const d = dist(star.p, b.p)
      if (n.radius < d - b.r) continue
      n.struck.add(b.id)
      const normal = norm(sub(b.p, star.p))
      const power = clamp(0.94 * (AU / Math.max(1, d)) ** 1.16, 0.025, 2.8)
      if ((isMinor(b) && !b.matter) || b.kind === 'anti') {
        b.heat += power * 2
        b.v = mad(b.v, normal, power * 7)
        continue
      }
      activate(b, this.app.templates, 8)
      impulse(b, 'nova', mul(normal, -b.r * 0.84), normal, 1.12, power)
    }
    if (n.radius > AU * 47) {
      this.nova = null
      delete w.shell
      this.cam.auto = null
    }
  }
}
