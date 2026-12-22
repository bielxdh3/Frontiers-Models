import { name, tr, pt, entries, duration, fact } from './catalog.js'
import { icon } from './icons.js'
import { clamp, TAU, DAY, G, len, sub, unit, mul, add } from './math.js'
import { tools, panel, presets } from './tools.js'
export const $ = (id) => document.getElementById(id)
const btn = (id, label, key, tip = '') =>
  '<button id="' + id + '" data-tip="' + (tip || label) + '">' + (key ? icon(key) : '') + label + '</button>'
export const percent = (el) =>
  el.style.setProperty('--fill', ((el.value - el.min) * 100) / (el.max - el.min) + '%')
const rates = [
  1, 10, 30, 60, 180, 300, 600, 1200, 3600, 10800, 21600, 43200, 86400, 172800, 432000, 864000, 2592000,
]
const wideView = (c) => c.span > 5e8
const num = (x) => x.toLocaleString(pt ? 'pt-BR' : 'en-US', { maximumFractionDigits: 1 })
export function notice(s) {
  clearTimeout(notice.timer)
  $('notice').hidden = false
  $('notice').textContent = s
  notice.timer = setTimeout(() => ($('notice').hidden = true), 3000)
}
export class Interface {
  constructor(game) {
    this.g = game
    const guide = document.createElement('div')
    guide.id = 'lesson'
    guide.hidden = true
    $('ui').append(guide)
    this.names = new Map()
    $('home').innerHTML = icon('home') + tr('Overview', 'Visão geral')
    $('home').dataset.tip = tr('Return to the system · Home', 'Voltar ao sistema · Home')
    $('scales').innerHTML =
      btn(
        'explore',
        tr('Exploration', 'Exploração'),
        'explore',
        tr('Enlarge distant worlds', 'Ampliar mundos distantes'),
      ) +
      btn(
        'scale',
        tr('Proportional', 'Proporcional'),
        'scale',
        tr('True sizes and distances', 'Tamanhos e distâncias reais'),
      )
    $('actions').innerHTML =
      btn('help', '', 'help', tr('How to throw', 'Como lançar')) +
      btn('clear', tr('Clear all', 'Limpar tudo'), 'clear') +
      btn('restart', tr('Restart', 'Reiniciar'), 'restart') +
      btn('leave', tr('Leave', 'Sair'), 'exit')
    $('scenarios').innerHTML = presets
      .map(
        (s, i) =>
          '<button data-scene="' +
          i +
          '"><span>' +
          String(i + 1).padStart(2, '0') +
          '</span>' +
          s +
          '</button>',
      )
      .join('')
    $('handle').innerHTML = icon('aim')
    $('handle').dataset.tip = tr('Pull back to aim', 'Puxe para mirar')
    $('tools').innerHTML = Array.from(
      { length: 5 },
      (_, k) =>
        '<div class="group">' +
        tools
          .slice(k * 4, k * 4 + 4)
          .map(
            ([id, label, desc]) =>
              '<button id="' +
              id +
              '" class="tool" data-tip="' +
              desc +
              '">' +
              icon(id) +
              label +
              '</button>',
          )
          .join('') +
        '</div>',
    ).join('')
    document.documentElement.lang = pt ? 'pt-BR' : 'en'
    $('ui').addEventListener('click', (e) => {
      let b = e.target.closest('button')
      if (!b) return
      this.hideTip()
      b.blur()
      game.run(() => this.action(b))
    })
    $('ui').addEventListener('input', (e) => {
      const t = e.target
      if (t.type === 'range') percent(t)
      if (t.id === 'speed') {
        game.requested = rates[t.value]
        game.explicit = true
        game.boost = 0
      } else if (t.dataset.field) game.run(() => game.setting(t.dataset.field, +t.value))
    })
    $('ui').addEventListener('pointerover', (e) => {
      const el = e.target.closest('[data-tip]')
      this.hideTip()
      if (!el || !el.dataset.tip) return
      this.tip = setTimeout(() => {
        const t = $('tip'),
          r = el.getBoundingClientRect()
        t.textContent = el.dataset.tip
        t.hidden = false
        t.style.left = clamp(r.x + (r.width - t.offsetWidth) / 2, 8, innerWidth - t.offsetWidth - 8) + 'px'
        t.style.top = (r.top > 100 ? r.y - t.offsetHeight - 9 : r.bottom + 9) + 'px'
      }, 490)
    })
    $('ui').addEventListener('pointerout', () => this.hideTip())
    for (const el of document.querySelectorAll('button[data-tip]'))
      if (!el.textContent) el.setAttribute('aria-label', el.dataset.tip)
    this.mode()
  }
  hideTip() {
    clearTimeout(this.tip)
    $('tip').hidden = true
  }
  action(b) {
    const g = this.g,
      c = g.cam,
      key = b.id
    if (key !== 'scenes') $('scenarios').hidden = true
    if (key === 'home') {
      c.home(g.bodies)
      g.select(0)
    }
    if (key === 'explore' || key === 'scale') c.trueScale = key === 'scale'
    if (key === 'enter') g.enter()
    if (key === 'leave') g.leave()
    if (key === 'play') g.toggle()
    if (key === 'restart') g.restart()
    if (key === 'help') g.teach()
    if (key === 'skip') g.teach(false)
    if (key === 'clear') g.clear()
    if (key === 'replay') g.replay()
    if (key === 'scenes') $('scenarios').hidden = !$('scenarios').hidden
    if (key === 'release') {
      g.paused = false
      g.sculpt = 0
    }
    if (key === 'normal') g.setting('gravity', 1)
    if (key === 'system') g.system()
    if (b.dataset.field) g.setting(b.dataset.field, +b.dataset.value)
    if (b.dataset.key) {
      const id = +b.dataset.key
      c.fly(g.find(id), g.bodies)
      g.select(id)
    }
    if (b.classList.contains('tool')) g.tool(key)
    if (b.dataset.scene !== undefined) g.scenario(+b.dataset.scene)
  }
  mode() {
    const g = this.g,
      s = g.box
    $('ui').classList.toggle('sandbox', s)
    $('actions').hidden = $('panel').hidden = $('tools').hidden = !s
    $('scenarios').hidden = $('tutor').hidden = true
    const time =
      '<div class="rate"><span id="speedtxt"></span><input aria-label="' +
      tr('Time rate', 'Velocidade do tempo') +
      '" data-tip="' +
      tr('Set the simulation rate', 'Ajustar a velocidade do tempo') +
      '" type="range" min="0" max="16" id="speed"></div>'
    $('time').innerHTML = s
      ? btn(
          'replay',
          tr('Replay', 'Rever'),
          'replay',
          tr('Watch the last 10 seconds', 'Rever os últimos 10 segundos'),
        ) +
        btn('play', '', 'pause') +
        time +
        btn('scenes', tr('Scenarios', 'Cenários'), 'scenarios')
      : time + btn('play', '', 'pause') + btn('enter', tr('Enter sandbox', 'Entrar no sandbox'), 'sandbox')
    $('play').className = 'on'
    if (!s) $('enter').className = 'primary'
    this.playState = null
    this.prev = 0
    this.info()
    if (s) this.panel()
  }
  info() {
    const g = this.g,
      b = g.find(g.selected)
    $('info').hidden = !b || g.box
    if (!b || g.box) return
    const kids = g.bodies.filter((o) => o.parent === b.key && !b.star)
    let facts = [
      [tr('Diameter', 'Diâmetro'), num(Math.round(2 * b.r)) + ' km'],
      [tr('Rotation', 'Rotação'), duration(TAU / b.spin)],
    ]
    if (b.parent)
      facts.push([
        tr('One orbit', 'Uma órbita'),
        duration(TAU * Math.sqrt(b.a ** 3 / (g.find(b.parent).mu + b.mu))),
      ])
    else facts.push([tr('Mass', 'Massa'), num(b.mu / G / 1e30) + ' × 10³⁰ kg'])
    $('info').innerHTML =
      '<h2>' +
      name(b.id) +
      '</h2><p>' +
      fact(b.id) +
      '</p><dl>' +
      facts.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') +
      '</dl>' +
      (kids.length
        ? '<div class="moons">' +
          kids
            .map((k) => '<button data-key="' + k.key + '">' + icon('moon') + name(k.id) + '</button>')
            .join('') +
          '</div>'
        : '')
  }
  panel() {
    const g = this.g
    for (let [id] of tools) $(id).classList.toggle('on', id === g.active)
    $('panel').innerHTML = panel(g)
    $('panel').querySelectorAll('input').forEach(percent)
  }
  labels() {
    const g = this.g,
      c = g.cam
    let items = [],
      show = new Set(),
      bounds = []
    const wide = c.span > 1e8,
      small = innerWidth < 1500
    if (!g.debug && !c.flight && !g.gesture?.moved) {
      for (const b of g.bodies) {
        if (
          (!wide && b.depth > 80) ||
          !b.visible ||
          b.px > innerHeight * 0.126 ||
          (b.cloud && !b.settled && !wide) ||
          b.id === 27 ||
          b.tiny ||
          b.key === c.lock
        )
          continue
        if (b.parent && g.find(b.parent) && !g.find(b.parent).star && wide) continue
        if (g.box && !wide && g.bodies.length < 4 && !c.trueScale) continue
        items.push(b)
      }
    }
    items.sort((a, b) => a.id - b.id)
    for (let b of items) {
      let x = b.sx,
        y = b.sy,
        mark = b.px < 3.1 && b.id !== 22,
        size = mark ? 15 : b.px + 18
      if (x < 20 || x > innerWidth - 20 || y < 0 || y > innerHeight) continue
      if (
        g.box &&
        x > innerWidth - clamp(innerWidth * 0.165, 220, 285) - 46 &&
        Math.abs(y - (wideView(c) ? 184 : innerHeight * 0.44)) < 124
      )
        continue
      if (
        !wide &&
        g.bodies.some(
          (o) => o.visible && o.depth < b.depth && o.px > 12 && Math.hypot(o.sx - x, o.sy - y) < o.px * 1.1,
        )
      )
        continue
      let w = name(b.id).length * 3.55 + 11
      if (mark && b.id !== 22) x += w - 7
      let pick = (
        mark ? [0, 26, -26, 52, -52, 78, -78, 104, -104] : [size, -size, size + 25, -size - 25]
      ).find((dy) => {
        const cy = y + dy
        return (
          cy > 68 &&
          cy < innerHeight - (g.box ? 167 : 98) &&
          !bounds.some(([px, py, r]) => Math.abs(px - x) < r + w && Math.abs(cy - py) < 25)
        )
      })
      if (pick === undefined) continue
      y += pick
      x = clamp(x, w + 6, innerWidth - w - 6)
      let el = this.names.get(b.key)
      if (!el) {
        el = document.createElement('button')
        el.dataset.key = b.key
        el.textContent = b.fracture ? tr('Fragment', 'Fragmento') + ' ' + b.key : name(b.id)
        $('labels').append(el)
        this.names.set(b.key, el)
      }
      el.className = 'label' + (mark ? ' mark' : '') + (b.id > 9 ? ' small' : '')
      el.style.left = x + 'px'
      el.style.top = y + 'px'
      bounds.push([x, y, w])
      show.add(b.key)
    }
    for (const [key, el] of this.names)
      if (!show.has(key)) {
        el.remove()
        this.names.delete(key)
      }
  }
  update() {
    const g = this.g,
      c = g.cam
    $('ui').hidden = c.intro !== null || g.hidden || g.cinematic
    if ($('ui').hidden) return
    $('explore').classList.toggle('on', !c.trueScale)
    $('scale').classList.toggle('on', c.trueScale)
    if (g.paused !== this.playState) {
      this.playState = g.paused
      $('play').innerHTML = icon(g.paused ? 'play' : 'pause')
      $('play').dataset.tip =
        (g.paused ? tr('Play', 'Continuar') : tr('Pause', 'Pausar')) + tr(' · Space', ' · Espaço')
      $('play').setAttribute('aria-label', $('play').dataset.tip)
    }
    const speed = g.paused ? g.requested : g.measured || g.rate
    if (performance.now() - this.prev > 220 || this.prev === 0) {
      this.prev = performance.now()
      $('speedtxt').textContent = tr('1 s = ', '1 s = ') + duration(Math.max(1, speed))
      if (document.activeElement !== $('speed')) {
        $('speed').value = rates.reduce(
          (best, v, i) => (Math.abs(v - g.requested) < Math.abs(rates[best] - g.requested) ? i : best),
          0,
        )
        percent($('speed'))
      }
    }
    const b = g.find(g.selected)
    $('count').hidden = !g.debug
    if (g.debug)
      $('count').textContent =
        num(g.renderer.physical) +
        ' ' +
        tr('particles', 'partículas') +
        '   ·   ' +
        Math.round(g.fps) +
        ' fps'
    $('handle').hidden = !g.box || g.active !== 'hand' || !b?.visible || !!g.gesture || !!g.past || g.debug
    if (!$('handle').hidden) {
      $('handle').style.left = b.sx + b.px + 24 + 'px'
      $('handle').style.top = b.sy + 'px'
    }
    if (g.box) {
      $('replay').disabled = !g.past && g.history.length < 3
      $('replay').classList.toggle('on', !!g.past)
      $('tools').hidden = $('panel').hidden = !!g.past
      $('scenes').disabled = !!g.past
      for (const [id] of tools) $(id).disabled = !!b && g.denied(b, id)
    }
    $('ui').classList.toggle('wide', wideView(c))
    this.labels()
    const hold = g.gesture?.b
    const target = g.bodies.find((b) => b.id === (hold && hold.id !== 3 ? 3 : 4))
    const guide = $('lesson')
    guide.hidden = !g.tutorial || !target?.visible || !!c.flight || !!g.gesture?.target
    if (!guide.hidden) {
      guide.style.left = target.sx + 'px'
      guide.style.top = target.sy + 'px'
      guide.style.width = guide.style.height = Math.max(48, target.px * 2 + 20) + 'px'
    }
    $('hand').classList.toggle('learning', !!g.tutorial)
    if (g.tutorial) {
      const text = $('tutor').querySelector('p')
      const message = g.gesture?.target
        ? tr(
            'Release while moving to throw. Gravity takes over from here.',
            'Solte em movimento para arremessar. A gravidade faz o resto.',
          )
        : !target
          ? tr(
              'Use Bodies to place Earth and Mars, then select Hand.',
              'Use Corpos para colocar Terra e Marte. Depois, selecione Mão.',
            )
          : hold
            ? tr(
                'Drag toward the gold circle until the target lights up.',
                'Arraste na direção do círculo dourado até o alvo acender.',
              )
            : tr(
                'Hand is selected below. Press and hold Mars inside the gold circle.',
                'A ferramenta Mão está selecionada. Clique em Marte no círculo dourado e segure.',
              )
      if (text.textContent !== message) text.textContent = message
    }
  }
}
