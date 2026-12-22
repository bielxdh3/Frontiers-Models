import { name, tr, entries, Z, body, solar } from './catalog.js'
import { populateBelt } from './belt.js'
import { icon } from './icons.js'
import {
  mul,
  sub,
  unit,
  add,
  len,
  cross,
  dot,
  clamp,
  rad,
  TAU,
  escape,
  zero,
  rng,
  AU,
  lerp,
  encounter,
} from './math.js'
import { impulse, matterCount } from './simulation.js'
import { cloudOf, sound, CAP } from './matter.js'
const names = (a, b) => tr(a, b).split('|')
export const presets = names(
  'Slow encounter|Grazing blow|Fast head-on|Birth of the Moon|Planet and black hole|The Moon falls|The intruder|Doughnut world|Earth meets Jupiter|Asteroid storm|Two suns|The Sun is gone',
  'Encontro lento|De raspão|Choque frontal|Nascimento da Lua|Planeta e buraco negro|A queda da Lua|O intruso|Planeta em anel|Terra contra Júpiter|Tempestade de asteroides|Dois sóis|O Sol se foi',
)
const labels = names(
  'Hand|Launch|Pull|Spin|Bodies|Swarm|Ring|Sculpt|Laser|Slice|Bomb|Black hole|Mass|Heat|Material|Clone|Gravity|Supernova|Antimatter|X-ray',
  'Mão|Lançar|Puxar|Girar|Corpos|Enxame|Anel|Esculpir|Laser|Fatiar|Bomba|Buraco|Massa|Calor|Material|Clonar|Gravidade|Supernova|Antimatéria|Raio X',
)
const help = names(
  'Drag and release to throw. Click to select, then pull back the handle to aim.|Click a world to fire a projectile at it.|Hold to attract matter. Shift pushes it away.|Drag around a world to spin it up.|Click to place a world or drag to throw it.|Paint a stream of flying asteroids.|Drag out from a world to set the outer edge.|Draw with rock while time stands still.|Hold and sweep across a surface to melt it.|Draw a line through a world to split it.|Hold to charge, then release to detonate.|Click to place a black hole. Click it again to remove it.|Select a world and adjust its mass and radius.|Hold to melt matter. Hold Shift to freeze it.|Click a world to change its composition.|Drag a copy away from the original.|Adjust the attraction between all bodies.|Click a star to trigger a stellar explosion.|Drop antimatter onto the surface of a world.|Click a world to reveal its interior.',
  'Arraste e solte para arremessar. Selecione e puxe a alça para mirar.|Clique em um mundo para disparar um projétil.|Segure para atrair matéria. Shift para repelir.|Arraste em torno de um mundo para acelerar o giro.|Clique para criar ou arraste para arremessar.|Pinte um fluxo de asteroides em movimento.|Arraste a partir do planeta para definir o limite externo.|Desenhe com rocha enquanto o tempo está parado.|Segure e passe sobre a superfície para derretê-la.|Trace uma linha através de um planeta para dividi-lo.|Segure para carregar e solte para detonar.|Clique para criar um buraco negro. Clique nele para removê-lo.|Selecione um mundo e ajuste a massa e o raio.|Segure para derreter. Use Shift para congelar.|Clique em um planeta para mudar sua composição.|Arraste uma cópia para longe do original.|Ajuste a atração entre todos os corpos.|Clique em uma estrela para provocar uma explosão estelar.|Solte antimatéria sobre a superfície de um planeta.|Clique em um mundo para ver o interior.',
)
export const tools =
  'hand launch pull spin bodies swarm ring sculpt laser slice bomb hole mass heat material clone gravity nova anti xray'
    .split(' ')
    .map((k, i) => [k, labels[i], help[i]])
export const defaults = () => ({
  projectile: 4,
  power: 2,
  angle: 35,
  force: 1,
  body: 3,
  orbit: 0,
  ice: 0,
  depth: 1,
  holeMass: 5.52,
  mass: 1,
  size: 1,
  material: 2,
  gravity: 1,
  brush: 1,
  cut: 1.35,
  portion: 0.24,
  plane: 10,
})
const matNames = names('Rock|Iron|Ice|Lava|Gas', 'Rocha|Ferro|Gelo|Lava|Gás')
const pairs = (ids) => ids.map((id) => [id, name(id)])
export function value(g, k) {
  const v = g.options[k]
  if (k === 'power') {
    const a = g.find(g.selected) || body(3)
    return (Math.max(0.18, escape(a, body(g.options.projectile), g.gravity)) * v).toFixed(1) + ' km/s'
  }
  if (k === 'angle' || k === 'plane') return v + '°'
  if (k === 'holeMass') return Math.round(10 ** v).toLocaleString() + ' M⊕'
  if (k === 'portion') return Math.round(v * 100) + '%'
  return +v.toFixed(2) + '×'
}
export function panel(g) {
  const [id, n, desc] = tools.find((t) => t[0] === g.active)
  const s = g.options
  const range = (k, label, min, max, step) =>
    '<div class="control"><label for="f-' +
    k +
    '">' +
    label +
    '<output id="o-' +
    k +
    '">' +
    value(g, k) +
    '</output></label><input id="f-' +
    k +
    '" data-field="' +
    k +
    '" type="range" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    s[k] +
    '"></div>'
  const list = (k, items) =>
    '<select data-field="' +
    k +
    '" aria-label="' +
    n +
    '">' +
    items
      .map(
        ([i, label]) =>
          '<option value="' + i + '" ' + (s[k] === i ? 'selected' : '') + '>' + label + '</option>',
      )
      .join('') +
    '</select>'
  const toggle = (k, a, b) =>
    '<div class="switch">' +
    [a, b]
      .map(
        (v, i) =>
          '<button data-field="' +
          k +
          '" data-value="' +
          i +
          '" class="' +
          (s[k] === i ? 'on' : '') +
          '">' +
          v +
          '</button>',
      )
      .join('') +
    '</div>'
  let html = ''
  switch (id) {
    case 'launch':
      html =
        list('projectile', pairs([19, 25, 10, 4, 3, 5])) +
        range('power', tr('Impact', 'Impacto'), 1, 6, 0.05) +
        range('angle', tr('Angle', 'Ângulo'), 0, 84, 1)
      break
    case 'bodies':
      html =
        list('body', pairs([...Array(23).keys(), 23, 24])) +
        toggle('orbit', tr('At rest', 'Em repouso'), tr('In orbit', 'Em órbita')) +
        '<button id="system" class="action">' +
        tr('Solar System', 'Sistema Solar') +
        '</button>'
      break
    case 'ring':
      html = toggle('ice', tr('Ice', 'Gelo'), tr('Rock', 'Rocha'))
      break
    case 'sculpt':
      html =
        range('brush', tr('Brush', 'Pincel'), 0.4, 3, 0.1) +
        '<button id="release" class="action primary">' +
        tr('Release', 'Soltar') +
        '</button>'
      break
    case 'slice':
      html = range('cut', tr('Separation', 'Separação'), 0, 3, 0.05)
      break
    case 'bomb':
      html = toggle('depth', tr('Surface', 'Superfície'), tr('Core', 'Núcleo'))
      break
    case 'hole':
      html = range('holeMass', tr('Mass', 'Massa'), 0, 7, 0.01)
      break
    case 'mass':
      html =
        range('mass', tr('Mass', 'Massa'), 0.1, 10, 0.05) + range('size', tr('Radius', 'Raio'), 0.25, 4, 0.05)
      break
    case 'material':
      html = list(
        'material',
        matNames.map((v, i) => [i, v]),
      )
      break
    case 'gravity':
      html =
        range('gravity', tr('Gravity', 'Gravidade'), 0, 10, 0.05) +
        '<button id="normal" class="action">' +
        tr('Restore 1×', 'Restaurar 1×') +
        '</button>'
      break
    case 'anti':
      html = range('portion', tr('Radius', 'Raio'), 0.05, 0.65, 0.01)
      break
    case 'xray':
      html = range('plane', tr('Section', 'Seção'), -89, 89, 1)
      break
    case 'pull':
    case 'laser':
    case 'heat':
      html = range('force', tr('Strength', 'Força'), 0.15, 3, 0.05)
      break
  }
  return '<h2>' + icon(id) + n + '</h2><p>' + desc + '</p>' + html
}
export function setting(g, k, v) {
  const s = g.options
  s[k] = v
  const b = g.find(g.selected)
  if (k === 'gravity') {
    g.gravity = v
    g.edited = v !== 1 || g.edited
    if (v === 1) g.ui.panel()
  }
  if (k === 'projectile' || k === 'depth' || k === 'ice' || k === 'orbit') g.ui.panel()
  if (k === 'plane' && b) b.xray = v * rad || 0.000001
  if (k === 'mass' || k === 'size') {
    if (!b) return
    if (!b.baseline) b.baseline = [b.mu, b.r]
    const [m, r] = b.baseline
    const f = (r * s.size) / b.r,
      q = (m * s.mass) / b.mu
    b.mu = m * s.mass
    b.r = r * s.size
    if (b.cloud)
      for (let i = 0; i < b.cloud.length; i += 16) {
        for (let j = 0; j < 3; j++) b.cloud[i + j] *= f
        b.cloud[i + 3] *= q
        b.cloud[i + 11] *= f
      }
    g.edited = true
  }
  const o = document.getElementById('o-' + k)
  if (o) o.textContent = value(g, k)
}
function eject(g, b, dir) {
  b.flareDir = dir
  b.flare = 1
  const mass = b.mu * 0.00008,
    r = b.r * 0.08
  if (g.bodies.length >= 96 || matterCount(g.bodies) > CAP - 320) return
  const gas = body(27, add(b.p, mul(dir, b.r * 1.02)), add(b.v, mul(dir, Math.sqrt(b.mu / b.r))))
  gas.r = r
  gas.mat = 3
  gas.mu = mass
  gas.tiny = true
  g.bodies.push(gas)
  b.mu -= mass
  g.wake(gas, 8)
}
export function action(g, type, b, e) {
  const k = g.active,
    s = g.options,
    c = g.cam
  if (!b || g.denied(b, k) || g.past) return
  const d = e.local || zero(),
    dir = unit(d),
    power = s.force
  const V = Math.sqrt(b.mu / b.r),
    R = b.r
  const dt = clamp(g.realDt || 0.016, 0.003, 0.055)
  const held = type === 'hold',
    start = type === 'start',
    end = type === 'end'
  if (start) {
    if (k === 'launch') {
      g.launch(b, s.projectile, s.power, s.angle)
      return
    }
    if (k === 'xray') {
      if (!b.star && !b.cloud) {
        g.wake(b)
        b.frozen = true
      }
      b.xray = s.plane * rad || 0.00001
      return
    }
    if (k === 'mass') {
      b.baseline = [b.mu, b.r]
      s.mass = s.size = 1
      g.ui.panel()
      return
    }
    if (k === 'material') {
      const old = b.mu
      b.mat = s.material
      b.changed = true
      b.mu = ((4 * Math.PI) / 3) * R ** 3 * [3.2, 7.87, 0.92, 2.7, 0.43][b.mat] * 6.6743e-8
      if (b.cloud)
        for (let i = 0; i < b.cloud.length; i += 16) {
          b.cloud[i + 3] *= b.mu / old
          b.cloud[i + 14] = b.mat
          b.cloud[i + 7] = b.mat === 3 ? 0.92 : 0
        }
      g.edited = true
      return
    }
    if (k === 'nova' && b.star) {
      g.nova = { key: b.key, p: b.p, timer: 0, r: 0, hit: [] }
      g.paused = false
      g.explicit = false
      g.edited = true
      c.goto(b.key, b.p, AU * 24, -Math.PI / 2, 1.1, 1.3)
      return
    }
    if (k === 'anti') {
      if (b.star) {
        b.mu *= 1 - s.portion ** 3
        eject(g, b, dir)
        return
      }
      b.anti = { p: d, v: mul(dir, -0.23 * V), r: R * s.portion, left: b.mu * s.portion ** 3 * 0.9 }
    }
    if (!['bomb', 'heat', 'laser', 'pull', 'slice', 'spin', 'anti'].includes(k)) return
    g.edited = true
    if (!b.star && !g.wake(b, 24)) return
    if (!c.manual && b.px < innerHeight * 0.105) {
      c.fly(b, g.bodies)
      c.manual = false
      c.autoTarget = b.key
    }
    if (!g.explicit) g.boost = 250
  }
  if (b.star) {
    if ((held && ['heat', 'laser', 'pull'].includes(k)) || (end && k === 'bomb')) {
      if (!e.lastEject || g.elapsed - e.lastEject > 0.48) {
        eject(g, b, dir)
        e.lastEject = g.elapsed
      }
    }
    if (k === 'spin' && type === 'move') b.flat = clamp((b.flat || 0) + Math.abs(e.arc) * 0.05, 0, 0.38)
    return
  }
  if (!b.cloud) return
  if (k === 'spin' && type === 'move') {
    const omega = mul(c.fwd, ((e.arc * V) / R) * 0.48)
    impulse(b, (p, v) => ({ v: add(v, cross(omega, p)) }))
  }
  if (held && ['heat', 'laser', 'pull'].includes(k)) {
    const reverse = e.shift ? -1 : 1
    const width = (k === 'pull' ? 0.72 : k === 'laser' ? 0.093 : 0.31) * R
    impulse(b, (p, v, t) => {
      const delta = sub(d, p),
        depth = dot(delta, c.fwd)
      const dist = k === 'laser' ? len(sub(delta, mul(c.fwd, depth))) : len(delta)
      const fall = Math.exp((-dist * dist) / (width * width))
      const f = fall * dt * power
      if (f < 1e-7) return
      if (k === 'pull')
        return {
          v: add(v, mul(unit(add(delta, mul(dir, 0.42 * R))), V * 3.2 * f * reverse)),
          t: t + f * 0.08,
        }
      if (k === 'laser') {
        const axis = unit(add(sub(p, d), mul(c.fwd, depth)))
        return { t: t + 10 * f, v: add(v, mul(add(mul(dir, 1.6), axis), V * 7 * f)) }
      }
      return { t: t + reverse * f * 3.35, v: t > 1.1 && reverse === 1 ? add(v, mul(unit(p), V * 5 * f)) : v }
    })
  }
  if (end && k === 'bomb') {
    const q = clamp((performance.now() - e.t) / 1500, 0.13, 1)
    const origin = s.depth ? zero() : d
    impulse(b, (p, v, t) => {
      const x = sub(p, origin),
        u = len(x) / R
      const f = q * Math.exp((-u * u) / (0.034 + q * q * 0.79)) * 4.4
      return { v: add(v, mul(unit(x), V * f)), t: t + f }
    })
  }
  if (end && k === 'slice') {
    const N = unit(add(mul(c.up, e.x - e.x0), mul(c.right, e.y - e.y0)))
    impulse(b, (p, v, t) => {
      const dist = dot(sub(p, e.begin), N),
        edge = Math.exp(-Math.abs(dist) / (0.073 * R))
      return { v: add(v, mul(N, Math.sign(dist) * V * (s.cut * 0.78 + 0.24 * edge))), t: t + 0.99 * edge }
    })
  }
}
export function initial(g, index) {
  g.clear()
  const c = g.cam,
    a = body(3),
    b = body(4)
  if (index < 4) {
    const speed = [1, 2, 5, 1][index] * escape(a, b),
      angle = [0, 55, 0, 45][index] * rad
    const D = 2.76 * (a.r + b.r)
    encounter(a, b, unit([1, 0, 0.55]), unit([-0.55, 0, 1]), D, speed, angle)
    a.phase = -0.62
    g.bodies = [a, b]
    g.pairUp(a, b)
    c.goto(0, mul(b.p, 0.33), 38000, -Math.PI / 2, 0.22, 0)
    c.follow = [a.key, b.key]
  } else if (index === 4) {
    const h = body(26),
      r = 265000,
      d = 1150000
    encounter(h, a, [1, 0, 0], [0, 1, 0], d, Math.sqrt((2 * h.mu) / (h.r + a.r)), 0)
    const v = Math.sqrt((2 * h.mu) / d)
    a.v = [-v * Math.sqrt(1 - r / d), v * Math.sqrt(r / d), 0]
    g.bodies = [h, a]
    g.pairUp(h, a)
    c.goto(0, mul(a.p, 0.89), d * 0.44, -0.34, 0.32, 0)
  } else if (index === 5) {
    const m = body(10, [384400, 0, 0])
    g.bodies = [a, m]
    g.pairUp(a, m)
    c.goto(0, mul(m.p, 0.4), 394000, -Math.PI / 2, 0.23, 0)
    g.boost = 58000
  } else if (index === 6) {
    const sat = body(6)
    b.p = [104000, -240000, 36000]
    b.v = [-2, 41, -7]
    g.bodies = [sat, b]
    g.addBand(sat)
    c.goto(sat.key, sat.p, 410000, -Math.PI / 2, 1.1, 0)
    g.boost = 1250
  } else if (index === 7) {
    const q = body(27),
      pts = [],
      r = rng()
    for (let i = -25; i <= 25; i++)
      for (let j = -25; j <= 25; j++)
        for (let k = -6; k <= 6; k++) {
          const p = mul([i, j, k], 840 / Math.SQRT2)
          if ((i + j + k) & 1 || Math.hypot(Math.hypot(p[0], p[1]) - 11300, p[2]) > 3200) continue
          pts.push({ p })
        }
    cloudOf(q, pts, 840)
    g.bodies = [q]
    c.goto(q.key, q.p, 41200, -Math.PI / 2, 0.84, 0)
  } else if (index === 8) {
    const j = body(5)
    encounter(j, a, unit([1, 0, 0.55]), unit([-0.55, 0, 1]), 210000, escape(j, a) * 1.16, 23 * rad)
    g.bodies = [j, a]
    g.pairUp(j, a)
    c.goto(0, lerp(j.p, a.p, 0.32), 300000, -Math.PI / 2, 0.15, 0)
  } else if (index === 9) {
    g.bodies = [a]
    c.goto(0, [7600, 0, 0], 35700, -Math.PI / 2, 0.4, 0)
    g.swarm([31400, 0, 5400], [-17, 0, -3], 8000, 1200)
    g.wake(a, 20)
  } else if (index === 10) {
    const x = body(0, [-0.12 * AU, 0, 0]),
      y = body(23, [0.12 * AU, 0, 0])
    const v = Math.sqrt((x.mu + y.mu) / (0.24 * AU))
    x.v = [0, (-v * y.mu) / (x.mu + y.mu), 0]
    y.v = [0, (v * x.mu) / (x.mu + y.mu), 0]
    a.p = [0, 0.86 * AU, 0]
    a.v = [-36, 0, 0]
    g.bodies = [x, y, a]
    c.goto(0, zero(), 1.7e9, -Math.PI / 2, 0.74, 0)
  } else {
    const system = solar()
    g.rocks = populateBelt(system[0], 0)
    g.bodies = system.slice(1)
    c.goto(0, zero(), c.overview, -Math.PI / 2, 0.53, 0)
  }
  g.edited = true
  c.layout(g.bodies)
  g.ui.panel()
}
