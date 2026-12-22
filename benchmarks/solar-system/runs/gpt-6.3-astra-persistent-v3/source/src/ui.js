import { t, locale, number, name, fact, duration, controlText } from './i18n.js'
import { catalog, isMoon, isMinor } from './catalog.js'
import { AU, TAU, clamp } from './math.js'
import { icon } from './icons.js'
export const $ = (id) => document.getElementById(id)
export const listen = (el, ev, cb, options) => el.addEventListener(ev, cb, options)
export const speeds = [0.25, 1, 5, 15, 30, 60, 180, 300, 600, 1800, 3600, 21600, 86400, 259200, 604800]
export function rangeFill(el) {
  el.style.setProperty('--pct', (100 * (+el.value - el.min)) / (el.max - el.min) + '%')
}
export function btn(el, symbol, label, tip) {
  el.innerHTML = (symbol ? icon(symbol) : '') + (label ? '<span>' + label + '</span>' : '')
  el.dataset.tip = tip || label
  el.setAttribute('aria-label', label || tip)
  return el
}
export function notify(msg, ms = 2600) {
  $('notice').textContent = msg
  $('notice').hidden = false
  clearTimeout(notify.timer)
  notify.timer = setTimeout(() => ($('notice').hidden = true), ms)
}
function tooltips() {
  let timer
  const hide = () => {
    clearTimeout(timer)
    $('tip').hidden = true
  }
  listen(document, 'pointerover', (e) => {
    const target = e.target.closest('[data-tip]')
    if (!target || target.contains(e.relatedTarget)) return
    hide()
    timer = setTimeout(() => {
      if (!target.matches(':hover') || !target.dataset.tip) return
      const el = $('tip'),
        a = target.getBoundingClientRect()
      el.textContent = target.dataset.tip
      el.hidden = false
      el.style.left = clamp(a.x + (a.width - el.offsetWidth) * 0.5, 8, innerWidth - el.offsetWidth - 8) + 'px'
      el.style.top = (a.top > el.offsetHeight + 20 ? a.top - el.offsetHeight - 9 : a.bottom + 9) + 'px'
    }, 470)
  })
  listen(document, 'pointerdown', hide)
  listen(document, 'pointerout', (e) => {
    if (!e.target.closest('[data-tip]')?.contains(e.relatedTarget)) hide()
  })
  listen(window, 'blur', hide)
}

export class UI {
  constructor(app) {
    this.app = app
    this.names = new Map()
    this.hidden = false
    document.documentElement.lang = locale
    for (const [id, config] of Object.entries(controlText)) {
      const el = btn($(id), ...config)
      el.onclick = () => {
        el.blur()
        app.command(id)
      }
    }
    $('play').onclick = () => {
      $('play').blur()
      app.toggle()
    }
    const speed = $('speed')
    speed.dataset.tip = t('Simulation speed', 'Velocidade da simulação')
    speed.setAttribute('aria-label', speed.dataset.tip)
    speed.oninput = () => {
      app.chooseSpeed(speeds[+speed.value])
      rangeFill(speed)
    }
    $('space').setAttribute(
      'aria-label',
      t(
        'Solar System. Drag to orbit, scroll to zoom.',
        'Sistema Solar. Arraste para girar e role para aproximar.',
      ),
    )
    tooltips()
  }
  showInfo(b) {
    const el = $('info')
    if (!b || this.app.sandbox) {
      el.hidden = true
      return
    }
    const c = catalog[b.key]
    const data = [
      [t('Diameter', 'Diâmetro'), number(b.r * 2) + ' km'],
      [t('Rotation', 'Rotação'), duration(TAU / Math.abs(b.spin))],
    ]
    if (c.orbit) {
      const a = c.orbit[0] * (isMoon(b) ? 1 : AU)
      data.push([t('Orbit', 'Órbita'), duration(TAU * Math.sqrt(a ** 3 / (catalog[c.parent].mu + b.mu)))])
    } else
      data.push([t('Mass', 'Massa'), number((b.mu / 132712440041) * 333000) + ' ' + t('Earths', 'Terras')])
    el.innerHTML =
      '<button class="close" data-tip="' +
      t('Close', 'Fechar') +
      '" aria-label="' +
      t('Close', 'Fechar') +
      '">' +
      icon('close') +
      '</button><h2>' +
      name(b) +
      '</h2><p>' +
      fact(b) +
      '</p><dl>' +
      data.map(([a, v]) => '<div><dt>' + a + '</dt><dd>' + v + '</dd></div>').join('') +
      '</dl>'
    el.querySelector('button').onclick = () => {
      el.hidden = true
    }
    el.hidden = false
  }
  mode(box) {
    for (const key of ['tools', 'help', 'actions', 'replay', 'scenarios', 'panel']) $(key).hidden = !box
    for (const key of ['info', 'presets', 'meter', 'lesson']) $(key).hidden = true
    $('sandbox').hidden = box
    $('app').classList.toggle('lab', box)
  }
  sync() {
    const a = this.app,
      c = a.cam
    $('hud').hidden = c.opening || this.hidden
    if ($('hud').hidden) return
    for (const [key, on] of [
      ['true', c.trueScale],
      ['explore', !c.trueScale],
    ]) {
      $(key).classList.toggle('active', on)
      $(key).setAttribute('aria-pressed', on)
    }
    if (this.playing !== !a.paused) {
      this.playing = !a.paused
      const tip = (a.paused ? t('Play', 'Retomar') : t('Pause', 'Pausar')) + t(' · Space', ' · Espaço')
      btn($('play'), a.paused ? 'play' : 'pause', '', tip)
    }
    const rate = a.paused ? a.rate : a.displayRate
    const text = t('1 sec = ', '1 s = ') + duration(rate, true)
    if ($('rate').textContent !== text) $('rate').textContent = text
    if (!$('speed').matches(':active')) {
      const level = speeds.reduce(
        (j, v, i) => (Math.abs(Math.log(a.rate / v)) < Math.abs(Math.log(a.rate / speeds[j])) ? i : j),
        0,
      )
      if (+$('speed').value !== level || !$('speed').style.length) {
        $('speed').value = level
        rangeFill($('speed'))
      }
    }
    this.places()
  }
  places() {
    const a = this.app,
      c = a.cam,
      scale = innerWidth / c.width
    const boxes = [],
      ids = new Set()
    const selected = c.byId.get(c.focus)?.body
    const busy = a.sandbox && (a.box?.debug || a.box?.painting || a.box?.sceneBusy || !$('presets').hidden)
    const panel = $('panel')
    const from = innerHeight - (a.sandbox ? Math.min(210, innerHeight * 0.205) : innerHeight * 0.11)
    const margin = innerWidth * 0.027
    for (const el of [panel, $('info'), $('lesson'), $('presets')])
      if (!el.hidden) {
        const r = el.getBoundingClientRect()
        boxes.push([r.x - 8, r.y - 8, r.right + 8, r.bottom + 8])
      }
    const prepared = c.frames
      .slice()
      .sort(
        (p, q) => +isMoon(p.body) + +isMinor(p.body) - (+isMoon(q.body) + +isMinor(q.body)) || q.rad - p.rad,
      )
    if (!busy && !c.opening)
      for (const f of prepared) {
        const b = f.body,
          moon = isMoon(b),
          small = isMinor(b)
        const satellite = !!selected && b.parent === selected.id && moon
        const k = f.rad * scale
        if (
          b.cloud ||
          b.matter ||
          (!f.visible && !satellite) ||
          (!satellite && k > innerHeight * 0.18) ||
          b.hideLabel
        )
          continue
        if (a.sandbox && small && a.world.bodies.length > 28) continue
        if (moon && !satellite && k < 2.6 && !c.trueScale) continue
        if (moon && !satellite && c.trueScale && c.range > 5e7) continue
        if (!satellite && c.range < 3e6 && k < 2) continue
        if (selected && !c.traveling && c.range < selected.r * 15 && !satellite && k < 4) continue
        if (b.id === c.focus && k > 44) continue
        const minor = moon || small
        const clustered =
          c.trueScale && c.range > AU * 44 && ['sun', 'mercury', 'venus', 'earth', 'mars'].includes(b.key)
        const marker = k < 3.5 && !satellite
        const w = name(b).length * Math.max(7, innerWidth * 0.00455) + 18,
          h = Math.max(22, innerWidth * 0.015)
        let x = f.x * scale,
          y = f.y * scale,
          angle = 0
        const edge =
          satellite &&
          (!f.visible ||
            x < margin + w ||
            x > innerWidth - margin - w ||
            y < 110 ||
            y > from - 12 ||
            Math.hypot(x - innerWidth * 0.5, y - innerHeight * 0.5) <
              (c.byId.get(selected.id)?.rad || 0) * scale + w)
        if (edge) {
          const vx = x - innerWidth * 0.5,
            vy = y - innerHeight * 0.5
          angle = Math.atan2(vy, vx) + Math.PI / 4
          const factor = Math.min(
            (innerWidth * 0.5 - margin - w * 0.5) / Math.max(1, Math.abs(vx)),
            (innerHeight * 0.5 - 100) / Math.max(1, Math.abs(vy)),
          )
          x = innerWidth * 0.5 + vx * factor
          y = innerHeight * 0.5 + vy * factor
        }
        const offset = Math.max(10, k * (b.rings?.length ? 2.14 : 1) + 3)
        const variants = edge
          ? [
              [x - w / 2, y - h / 2],
              [x - w / 2, y + h * 0.63],
              [x - w / 2, y - h * 1.68],
              [x - w / 2, y + h * 1.7],
            ]
          : [
              [x + offset, y - h * 1.08],
              [x + offset, y - h * 0.28],
              [x - w - offset, y - h * 0.99],
              [x - w * 0.5, y - offset - h],
              [x - w * 0.5, y + offset],
              [x - offset - w, y + 0.3 * h],
            ]
        if (satellite) {
          const ridge = x < innerWidth * 0.5 ? margin : innerWidth - margin - w
          const top = clamp(y - h / 2, 120, from - 2 * h)
          for (const step of [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6])
            variants.push([ridge, top + step * h * 1.32])
          for (let i = 0; i < 4; i++) variants.push([margin, innerHeight * 0.28 + h * 1.8 * i])
        }
        if (clustered) {
          const offset = {
            sun: [0, -88],
            mercury: [0.57, 65],
            venus: [1.24, -36],
            earth: [-1.04, -53],
            mars: [-1.04, 47],
          }[b.key]
          const factor = Math.max(0.92, innerWidth / 1590)
          variants.unshift([x + offset[0] * 73 * factor - w / 2, y + offset[1] * factor - h * 0.5])
          for (const p of [1.42, 1.81])
            variants.push([x + offset[0] * 73 * factor * p - w / 2, y + offset[1] * factor * p - h * 0.5])
        }
        let choice = null
        for (const [tx, ty] of variants) {
          if (tx < 5 || ty < 75 || tx + w > innerWidth - 5 || ty + h > from) continue
          if (boxes.some(([x1, y1, x2, y2]) => tx < x2 && tx + w > x1 && ty < y2 && ty + h > y1)) continue
          if (
            !satellite &&
            !edge &&
            prepared.some(
              (o) =>
                o !== f &&
                o.visible &&
                o.rad > 6 &&
                Math.hypot(
                  clamp(o.x * scale, tx, tx + w) - o.x * scale,
                  clamp(o.y * scale, ty, ty + h) - o.y * scale,
                ) <
                  o.rad * scale + 1,
            )
          )
            continue
          boxes.push([tx - 3, ty - 2, tx + w + 3, ty + h + 2])
          choice = [tx, ty]
          break
        }
        if (!choice) continue
        let el = this.names.get(b.id)
        if (!el) {
          el = document.createElement('button')
          $('places').appendChild(el)
          el.onclick = () => {
            const b = a.world.bodies.find((v) => v.id === +el.dataset.id)
            if (b) a.fly(b)
          }
          this.names.set(b.id, el)
        }
        el.dataset.id = b.id
        el.dataset.tip = t('Fly to ', 'Ir para ') + name(b)
        el.className =
          'name' + (minor ? ' minor' : '') + (edge ? ' edge' : '') + (clustered ? ' clustered' : '')
        el.style.width = w + 'px'
        const text =
          name(b) + (clustered ? '<span class="leader"></span>' : '') + (marker && !edge ? '<i></i>' : '')
        if (el.dataset.label !== text) {
          el.innerHTML = text
          el.dataset.label = text
        }
        const [tx, ty] = choice
        el.style.transform = 'translate(' + Math.round(tx) + 'px,' + Math.round(ty) + 'px)'
        if (edge) el.style.setProperty('--angle', angle + 'rad')
        if (marker && !edge) {
          el.lastChild.style.left = x - tx - 3.5 + 'px'
          el.lastChild.style.top = y - ty - 3.5 + 'px'
        }
        if (clustered) {
          const connection = el.querySelector('.leader')
          const ox = x - tx,
            oy = y - ty
          const ex = clamp(ox, 3, w - 3),
            ey = clamp(oy, 1, h - 1)
          connection.style.cssText =
            'left:' +
            ox +
            'px;top:' +
            oy +
            'px;width:' +
            Math.max(1, Math.hypot(ey - oy, ex - ox) - 2) +
            'px;transform:rotate(' +
            Math.atan2(ey - oy, ex - ox) +
            'rad)'
          el.lastChild.style.left = ox - 2 + 'px'
          el.lastChild.style.top = oy - 2 + 'px'
        }
        ids.add(b.id)
      }
    for (const [id, el] of this.names)
      if (!ids.has(id)) {
        el.remove()
        this.names.delete(id)
      }
  }
}
