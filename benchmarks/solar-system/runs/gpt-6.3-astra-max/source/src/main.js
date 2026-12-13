import './style.css'
import { Scene, home, groupOf } from './scene'
import { S, initial, persist, prefs, snapshot, validate } from './store'
import { DAY, AU, MIN, MAX } from './elements'
import { axisAzimuth, orbit, length, point, tick, parseRate, clamp, evaluate, measure, rad, tau } from './model'
import { byId as B, major, bodies, catalog, types } from './catalog'
import { $, name, tr, date, btn, button, close, ic, num, esc, download, norm } from './ui'
import { chrome } from './chrome'
import { page, live, titles, results } from './panels'
import { tool, scienceUpdate, toolAction } from './tools'
import { learn, learnAction, tourBar, tourTick } from './learn'
import { personal, personalAction, photoBar, updateCapture } from './personal'

let toastTimer,
  scene,
  lastFocus,
  dt = 0,
  frames = 0,
  lastSample = 0,
  slow = 0,
  fast = 0
export function toast(t) {
  clearTimeout(toastTimer)
  $('#toast').textContent = tr(t)
  toastTimer = setTimeout(() => ($('#toast').textContent = ''), 3400)
}
export function save(msg) {
  if (!persist())
    toast(
      'Sem armazenamento. Use Exportar para guardar a sessão.|Storage unavailable. Export to keep this session.',
    )
  else if (msg) toast(msg)
}
export function earned(k) {
  if (!S.db.discover.includes(k)) {
    S.db.discover.push(k)
    save()
  }
}
export function dismiss() {
  if (S.welcome) {
    S.welcome = false
    S.db.seen = true
    save()
  }
}
const modal = $('#dialog'),
  shell = $('#shell')
function focusKey() {
  const el = document.activeElement
  if (!el) return
  if (el.dataset.key) return '[data-key="' + el.dataset.key + '"]'
  if (el.dataset.act)
    return '[data-act="' + el.dataset.act + '"][data-value="' + CSS.escape(el.dataset.value || '') + '"]'
}
export function render() {
  scene.dirty = true
  const key = focusKey(),
    scroll = $('.panel .scroll')?.scrollTop || 0
  const q = S.p
  document.documentElement.lang = q.lang
  document.documentElement.className = (q.large ? 'large ' : '') + (q.contrast ? 'contrast' : '')
  document.documentElement.style.setProperty('--alpha', q.opacity / 100)
  document.title = tr('Observatório do Sistema Solar|Solar System Observatory')
  $('#hud').setAttribute(
    'aria-label',
    tr(
      'Vista espacial. Setas giram, mais e menos ajustam o zoom. Tab sai da cena.|Space view. Arrow keys orbit, plus and minus zoom. Tab leaves the scene.',
    ),
  )
  shell.innerHTML =
    chrome() +
    (S.panel && !S.clean && !S.photo
      ? '<section class="panel ' +
        (S.expanded ? 'big' : '') +
        '">' +
        heading(S.panel, true) +
        '<div class="scroll">' +
        body(S.panel) +
        '</div></section>'
      : '') +
    (S.photo ? photoBar() : !S.clean && !S.panel ? tourBar() : '')
  if ($('.panel .scroll')) $('.panel .scroll').scrollTop = scroll
  if (key && !modal.open) shell.querySelector(key)?.focus({ preventScroll: true })
  if (S.modal) renderDialog()
  if (S.saveProgress) {
    save()
    S.saveProgress = false
  }
  layout()
}
function heading(id, panel) {
  const [t, i] = titles[id] || ['Observatório|Observatory', 'Orbit']
  return (
    '<div class="paneltop">' +
    (panel ? '' : S.stack?.length ? btn('pop', 'Voltar|Back', 'ArrowLeft', '', 'icon') : '') +
    ic(i) +
    '<h2 ' +
    (panel ? '' : 'id="dialogTitle"') +
    '>' +
    tr(t) +
    '</h2>' +
    (panel && innerWidth <= 860
      ? btn(
          'expand',
          'Alternar altura|Toggle height',
          S.expanded ? 'ChevronsDown' : 'ChevronsUp',
          '',
          'icon right',
        )
      : '') +
    close() +
    '</div>'
  )
}
function body(id) {
  return page(id) ?? tool(id) ?? learn(id) ?? personal(id) ?? ''
}
function renderDialog(reset = false) {
  const id = S.modal,
    key = focusKey(),
    active = document.activeElement,
    top = reset ? 0 : modal.querySelector('.scroll')?.scrollTop || 0
  modal.className = [
    'compare',
    'lab',
    'orbit',
    'phase',
    'seasons',
    'beyond',
    'missions',
    'activities',
    'album',
    'glossary',
    'motion',
  ].includes(id)
    ? 'wide'
    : ''
  modal.innerHTML =
    heading(id, false) +
    '<section class="scroll">' +
    (['compare', 'orbit', 'lab', 'seasons', 'beyond', 'phase', 'motion'].includes(id)
      ? '<small class="freezeLabel">' + tr('Cena principal em pausa|Main scene paused') + '</small>'
      : '') +
    body(id) +
    '</section>'
  if (!modal.open) modal.showModal()
  modal.querySelector('.scroll').scrollTop = top
  if (reset || !key)
    (modal.querySelector('[autofocus]') || modal.querySelector('.close'))?.focus({ preventScroll: true })
  else {
    const target = modal.querySelector(key) || modal.querySelector('.close')
    target.focus({ preventScroll: true })
    if (active.selectionStart != null && target.tagName === 'INPUT' && target.type === 'text')
      target.setSelectionRange(active.selectionStart, active.selectionStart)
  }
}
export function closeModal() {
  if (modal.open) {
    modal.close()
    modal.innerHTML = ''
    S.modal = ''
    S.stack = []
    if (lastFocus) $(lastFocus)?.focus({ preventScroll: true })
  }
}
function interrupt() {
  if (S.tour && !S.tour.paused) act('pauseTour')
}
export function open(id) {
  dismiss()
  interrupt()
  if (id === 'scale') earned('scale')
  if (['compare', 'seasons', 'orbit', 'phase', 'lab'].includes(id)) S.tried = id
  if (id === 'measure' && !S.measure)
    S.measure = {
      a: B[S.selected].r ? S.selected : 'earth',
      b: S.selected === 'earth' ? 'moon' : 'earth',
      observer: 'sun',
    }
  if (id === 'compare') {
    if (S.comparison.length >= 2) earned('compare')
    S.spinCompare = false
  }
  if (id === 'inspect' || id === 'measure') {
    closeModal()
    S.panel = id
    S.expanded = false
    if (innerWidth <= 1100) S.nav = false
    render()
    $('.panel .close')?.focus({ preventScroll: true })
    return
  }
  if (!S.modal) {
    lastFocus = focusKey()
    S.stack = []
    render()
  } else if (S.modal !== id) S.stack.push({ id: S.modal, scroll: modal.querySelector('.scroll').scrollTop })
  S.modal = id
  if (id === 'catalog') {
    S.query = ''
    S.filter = 'all'
  }
  if (id === 'calendar') {
    S.anchor = S.clock.t
  }
  renderDialog(true)
  if (S.saveProgress) {
    save()
    S.saveProgress = false
  }
}
export function travel(v) {
  if (JSON.stringify(S.view) !== JSON.stringify(v)) {
    S.back.push({ ...S.view })
    if (S.back.length > 20) S.back.shift()
    S.forward = []
  }
  scene.travel(v)
}
export function focus(id = S.selected, mode = 'focus', preset) {
  const b = B[id]
  if (!b?.r) {
    if (id === 'oort') return open('beyond')
    travel({ ...home(), target: id })
    render()
    return
  }
  const q = evaluate(S.clock.t)[id],
    angle = Math.atan2(q.light[0], q.light[2])
  let v = { ...home(), target: id, mode, yaw: id === 'sun' ? 0 : angle + 0.68, elev: 0.27, roll: 0 }
  if (id === 'saturn') {
    v.yaw = angle + 0.73
    const tilt = b.tilt * rad,
      side = Math.sin(tilt) * Math.sin(v.yaw - axisAzimuth(id) * rad),
      up = Math.cos(tilt)
    v.elev = Math.asin(0.43 / Math.hypot(side, up)) - Math.atan2(side, up)
  }
  if (mode === 'local') {
    v.elev = 1.12
    v.yaw = axisAzimuth(id) * rad + Math.PI / 2
    if (id === 'uranus' || id === 'pluto') v.elev = -0.36
  }
  if (preset) Object.assign(v, preset)
  travel(v)
  render()
}
export function setTarget(id) {
  if (!B[id]) return
  if (S.selected !== id) S.until = null
  S.selected = id
  S.tab = 'intro'
  S.trailStart = S.clock.t
  if (!S.db.visited.includes(id)) S.db.visited.push(id)
  S.db.recent = [id, ...S.db.recent.filter((x) => x !== id)].slice(0, 12)
  if (B[id].type === 'planet') earned('visit')
  save()
}
export function jump(t) {
  if (!Number.isFinite(t) || t > MAX || t < MIN) return false
  S.clock.t = t
  S.clock.playing = false
  S.until = null
  S.observed = null
  S.trailStart = t
  scene.dirty = true
  if (S.measure) S.measure.pulse = 0
  return true
}
export function pref(k, v) {
  S.p[k] = v
  if (!S.photo) {
    S.db.p[k] = v
    if (S.tour) S.tour.overridden[k] = v
    save()
  }
  if (k === 'relative') {
    scene.dirty = true
    if (v)
      toast(
        'Escala real. Os círculos localizam discos minúsculos. Use Focar.|True scale. Circles locate tiny disks. Use Focus.',
      )
  }
  if (k === 'trails') S.trailStart = S.clock.t
  scene.dirty = true
}
const ctx = {
  S,
  act,
  open,
  render,
  closeModal,
  focus,
  travel,
  toast,
  save,
  earned,
  jump,
  setTarget,
  pref,
  home,
  dismiss,
  get scene() {
    return scene
  },
}
export function act(a, v = '', el) {
  const c = S.clock
  if (a === 'loss' || a === 'recovered' || a === 'assetFail') {
    if (a === 'assetFail') {
      S.missingMaps = Array.from(scene?.missing || [])
      toast(
        'Mapa indisponível. Alternativa ilustrativa ativa. Veja Configurações.|Missing map. Illustration enabled. See Settings.',
      )
    } else render()
    return
  }
  if (a === 'open') return open(v)
  if (a === 'close') {
    if (S.modal) {
      closeModal()
      render()
      return
    }
    if (S.photo) return act('leavePhoto')
    if (S.clean) return act('clean')
    if (S.panel) {
      S.panel = ''
      S.measure = null
      S.pickEnd = null
      S.expanded = false
      render()
      $('#hud').focus()
      return
    }
    if (S.tour) return act('exitTour')
    if (S.welcome) return act('dismiss')
    if (S.nav) S.nav = false
  } else if (a === 'pop') {
    const prev = S.stack.pop()
    if (!prev) return closeModal()
    S.modal = prev.id
    renderDialog(true)
    modal.querySelector('.scroll').scrollTop = prev.scroll
    return
  } else if (a === 'explore') {
    S.panel = ''
    S.measure = null
    S.nav = !S.nav
    dismiss()
  } else if (a === 'nav') {
    S.nav = !S.nav
    dismiss()
  } else if (a === 'expand') S.expanded = !S.expanded
  else if (a === 'empty') {
    dismiss()
    if (innerWidth < 961) S.nav = false
  } else if (a === 'dismiss') {
    dismiss()
    toast(
      matchMedia('(pointer:coarse)').matches
        ? 'Arraste para girar · pince para ampliar · toque para inspecionar|Drag to orbit · pinch to zoom · tap to inspect'
        : 'Arraste para girar · role para ampliar · clique para inspecionar · R para voltar|Drag to orbit · scroll to zoom · click to inspect · R to reset',
    )
  } else if (a === 'play') {
    if (S.modal === 'catalog') closeModal()
    dismiss()
    c.playing = !c.playing
  } else if (a === 'reverse') {
    dismiss()
    c.dir *= -1
    S.until = null
    if (c.dir < 0) earned('reverse')
  } else if (a === 'previous' || a === 'next') {
    jump(clamp(c.t + (a === 'next' ? 1 : -1) * S.step * 1000, MIN, MAX))
  } else if (a === 'in' || a === 'out') {
    dismiss()
    scene.manual(0, 0, a === 'in' ? 0.78 : 1.28)
  } else if (a === 'reset') {
    dismiss()
    interrupt()
    closeModal()
    travel(home())
  } else if (a === 'clean') {
    closeModal()
    S.clean = !S.clean
    dismiss()
    interrupt()
  } else if (a === 'fullscreen') {
    closeModal()
    if (document.fullscreenElement) document.exitFullscreen()
    else if (document.fullscreenEnabled) document.documentElement.requestFullscreen().catch(() => act('clean'))
    else act('clean')
    return
  } else if (a === 'disambiguate') {
    S.hits = v
    return open('hits')
  } else if (a === 'select') {
    dismiss()
    interrupt()
    closeModal()
    if (S.pickEnd && S.measure) return act('chooseEnd', v)
    if (S.measure) {
      S.measure = null
      S.pickEnd = null
    }
    if (S.selected === v && S.panel === 'inspect') return focus(v)
    scene.flight = null
    setTarget(v)
    open('inspect')
    if (v === 'oort') return
    if (!major.includes(v) || !['overview', 'free'].includes(S.view.mode)) focus(v)
    toast(name(v) + ' · ' + tr(B[v].r ? 'Focar para aproximar|Focus for a close view' : '≈'))
    return
  } else if (a === 'focus' || a === 'follow' || a === 'local') {
    interrupt()
    closeModal()
    let id = v || S.selected
    if (a === 'follow' && B[id].parent) earned('moon')
    if (a === 'local') {
      id = groupOf(id)
      if (!B[id].children.length) return
      S.panel = ''
      S.measure = null
    }
    return focus(id, a)
  } else if (a === 'tab') {
    S.tab = v
  } else if (a === 'labels' || a === 'orbits') {
    if (S.modal === 'catalog') closeModal()
    pref(a, S.p[a] === 'none' ? (a === 'labels' ? 'major' : 'all') : 'none')
  } else if (
    !handle(a, v, el) &&
    !toolAction(ctx, a, v, el) &&
    !learnAction(ctx, a, v, el) &&
    !personalAction(ctx, a, v, el)
  )
    return
  render()
}
function layout() {
  const stage = $('#stage'),
    aspect = Number(S.photo?.aspect)
  stage.style.width = aspect ? Math.min(innerWidth, innerHeight * aspect) + 'px' : '100%'
  stage.style.height = aspect ? Math.min(innerHeight, innerWidth / aspect) + 'px' : '100%'
  $('#guides').style.display = S.photo?.guides ? 'block' : 'none'
  scene.layout(stage.getBoundingClientRect())
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b || b.disabled) return
  if (b.id === 'locator') {
    const r = b.getBoundingClientRect(),
      x = (200 * (e.clientX - r.left)) / r.width - 100,
      z = (200 * (e.clientY - r.top)) / r.height - 100
    let near = scene.mapped?.find((p) => Math.hypot(x - p.x, z - p.z) < 13)
    if (!near || near.id === 'sun') act('reset')
    else {
      setTarget(near.id)
      focus(near.id)
    }
  } else if (b.dataset.act) act(b.dataset.act, b.dataset.value, b)
})
modal.oncancel = (e) => {
  e.preventDefault()
  act('close')
}
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey || (e.repeat && e.target !== $('#hud'))) return
  const key = e.key.toLowerCase(),
    el = e.target
  if (S.modal === 'catalog' && ['arrowdown', 'arrowup', 'enter'].includes(key)) {
    const list = [...document.querySelectorAll('#results button')],
      i = list.indexOf(el)
    if (key === 'enter') {
      if (el.id === 'query') {
        e.preventDefault()
        list[0]?.click()
      }
      return
    }
    e.preventDefault()
    if (key === 'arrowup' && i <= 0) $('#query').focus()
    else list[clamp(i + (key === 'arrowdown' ? 1 : -1), 0, list.length - 1)]?.focus()
    return
  }
  if (key === 'escape') {
    e.preventDefault()
    act('close')
    return
  }
  if (
    modal.open ||
    el.matches('textarea,input,select,[contenteditable]') ||
    (el.matches('button,a') && key === ' ')
  )
    return
  if (el === $('#hud') && key.startsWith('arrow')) {
    e.preventDefault()
    scene.manual(
      key === 'arrowleft' ? -28 : key === 'arrowright' ? 28 : 0,
      key === 'arrowup' ? 25 : key === 'arrowdown' ? -25 : 0,
      1,
      e.shiftKey,
    )
    return
  }
  if (e.repeat) return
  const action = {
    ' ': 'play',
    r: 'reset',
    l: 'labels',
    o: 'orbits',
    f: 'focus',
    t: 'follow',
    p: 'photo',
    c: 'compare',
    h: 'clean',
    '+': 'in',
    '=': 'in',
    '-': 'out',
    '/': 'search',
    '?': 'help',
  }[key]
  if (action && (!S.photo || ['play', 'in', 'out'].includes(action))) {
    e.preventDefault()
    if (action === 'search' || action === 'help') open(action === 'search' ? 'catalog' : 'help')
    else act(action)
  }
})
let narrow = innerWidth < 961
window.addEventListener('resize', () => {
  if (narrow !== innerWidth < 961) {
    narrow = !narrow
    S.nav = !narrow
    render()
  } else layout()
})
document.addEventListener('visibilitychange', () => {
  dt = 0
  if (document.hidden) {
    interrupt()
    act('suspend')
  }
})
function frame(ms) {
  requestAnimationFrame(frame)
  if (document.hidden) return
  const elapsed = dt ? ms - dt : 0
  dt = ms
  const standalone = ['compare', 'orbit', 'lab', 'seasons', 'beyond', 'phase', 'prediction', 'motion'].includes(
    S.modal,
  )
  if (!standalone && tick(S.clock, elapsed)) {
    toast('Limite de datas atingido|Date boundary reached')
    render()
  }
  if (S.until && !S.clock.playing && (S.clock.t === MIN || S.clock.t === MAX)) S.until = null
  if (S.until && (S.clock.t - S.until) * S.clock.dir >= 0) {
    jump(S.until)
    S.observed = S.selected
    toast('Órbita concluída|Orbit completed')
    render()
  }
  tourTick(ctx, elapsed)
  if (scene.dirty || (!standalone && (S.clock.playing || scene.flight || S.measure?.pulse))) scene.draw()
  if (
    S.db.sequence != null &&
    S.modal === 'exercise' &&
    S.observed &&
    S.db.sequence === 4 &&
    !S.db.done.includes(4)
  )
    render()
  scienceUpdate(ctx, elapsed)
  updateCapture(ctx)
  if (ms - lastSample >= 200) {
    lastSample = ms
    if ($('#date')) {
      $('#date').textContent = date(S.clock.t)
      $('#utc').textContent = new Date(S.clock.t).toISOString().slice(11, 19) + ' UTC'
    }
    live()
  }
  if (elapsed && S.clock.playing && !standalone) {
    frames++
    S.fps = (S.fps || 60) * 0.93 + (0.07 * 1000) / elapsed
    if (frames % 90 === 0 && S.p.quality === 'auto') {
      slow = S.fps < 28 ? slow + 1 : 0
      fast = S.fps > 55 ? fast + 1 : 0
      if (slow >= 2 && scene.adapt > 0.7) {
        scene.adapt = Math.max(0.7, scene.adapt - 0.15)
        slow = 0
        layout()
      } else if (fast >= 6 && scene.adapt < 1) {
        scene.adapt = Math.min(1, scene.adapt + 0.15)
        fast = 0
        layout()
      }
    }
  }
}
function setRate(v) {
  const value = parseRate(v)
  if (value == null) {
    if ($('.error'))
      $('.error').textContent = tr('Taxa inválida. Confira o intervalo.|Invalid rate. Check the range.')
    return false
  }
  S.until = null
  if (value === 0) S.clock.playing = false
  else {
    S.clock.rate = Math.abs(value)
    S.clock.dir = Math.sign(value)
  }
  return true
}
async function cacheOffline() {
  try {
    S.cache = 'loading'
    render()
    await navigator.serviceWorker.register('/worker.js')
    await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((_, reject) => setTimeout(() => reject(Error()), 18000)),
    ])
    S.cache = 'ready'
  } catch {
    S.cache = 'failed'
  }
  render()
}
function handle(a, v, el) {
  const c = S.clock,
    b = B[S.selected]
  switch (a) {
    case 'offline':
      cacheOffline()
      return false
    case 'focusSaturn':
      setTarget('saturn')
      act('focus')
      break
    case 'fav':
      S.db.fav = S.db.fav.includes(v) ? S.db.fav.filter((id) => id !== v) : [...S.db.fav, v]
      save()
      break
    case 'system':
      setTarget(v)
      act('local', v)
      break
    case 'checkTask': {
      const panel = S.panel
      open('exercise')
      S.panel = panel
      break
    }
    case 'clearQuery':
      S.query = ''
      S.filter = 'all'
      break
    case 'retry':
      scene.retry()
      closeModal()
      toast('Recursos solicitados|Resources requested')
      break
    case 'relative':
      if (S.measure) S.measure.pulse = 0
      pref('relative', v === '1')
      closeModal()
      scene.travel({ ...S.view, zoom: 1, px: 0, py: 0 })
      break
    case 'resetLayers':
      for (const k of [
        'orbits',
        'labels',
        'lineOpacity',
        'density',
        'axis',
        'grid',
        'velocity',
        'apsides',
        'lock',
        'plane',
        'minor',
        'belt',
        'kuiper',
        'rings',
        'satellites',
        'trails',
        'ecliptic',
      ])
        pref(k, prefs[k])
      break
    case 'clearTrail':
      S.trailStart = c.t
      break
    case 'back':
    case 'forward': {
      const stack = S[a],
        other = a === 'back' ? S.forward : S.back
      if (stack.length) {
        other.push({ ...S.view })
        scene.travel(stack.pop())
      }
      closeModal()
      break
    }
    case 'pan':
      S.pan = !S.pan
      closeModal()
      break
    case 'free':
    case 'top':
    case 'low':
      closeModal()
      travel({ ...home(), mode: 'free', elev: a === 'top' ? 1.569 : a === 'low' ? 0.13 : 0.5, roll: 0 })
      break
    case 'polar':
    case 'equator': {
      closeModal()
      const az = axisAzimuth(b.id) * rad,
        tilt = (b.tilt || 0) * rad
      focus(b.id, 'focus', {
        yaw: a === 'polar' ? az + Math.PI / 2 : az,
        elev: a === 'polar' ? Math.PI / 2 - tilt : 0,
      })
      break
    }
    case 'custom':
      if (!setRate($('#custom').value)) return false
      break
    case 'rate':
      setRate(c.dir * Number(v))
      break
    case 'complete':
      if (b.period) {
        S.until = c.t + c.dir * b.period * 86400000
        c.rate = Math.min(31557600, (b.period * DAY) / 12)
        c.playing = true
        closeModal()
        travel({ ...home(), mode: b.parent ? 'local' : 'overview', target: b.parent || 'sun', elev: 1.17 })
      }
      break
    case 'simReset':
      S.clock = initial()
      S.until = null
      S.anchor = S.trailStart = S.clock.t
      closeModal()
      break
    case 'when': {
      const input = $('#when')
      if (!input.value || !input.checkValidity() || !jump(Date.parse(input.value + 'Z'))) {
        $('.error').textContent = tr(
          'Use uma data válida de 1800 a 2050.|Enter a valid date from 1800 to 2050.',
        )
        return false
      }
      S.anchor = c.t
      break
    }
    case 'now':
      jump(Date.now())
      S.anchor = c.t
      break
    case 'historical':
      jump(Date.UTC(1969, 6, 20))
      setTarget('moon')
      closeModal()
      focus()
      break
    case 'periEvent': {
      const o = orbit(B.earth, c.t),
        next = c.t + (((tau - (o.m % tau)) % tau) / tau) * B.earth.period * 86400000
      if (jump(next)) {
        S.anchor = c.t
        setTarget('earth')
        closeModal()
        travel(home())
        toast('Periélio aproximado · Terra|Approximate perihelion · Earth')
      } else $('.error').textContent = tr('Evento fora do intervalo|Event out of range')
      break
    }
    case 'tutorial':
      closeModal()
      S.panel = ''
      S.welcome = true
      S.db.seen = false
      save()
      travel(home())
      break
    case 'profile': {
      let profile = [
        { labels: 'none', orbits: 'none', enhance: true, background: 100, quality: 'high' },
        { labels: 'all', orbits: 'all', contrast: true, large: true, background: 15 },
        { labels: 'all', axis: true, velocity: true, grid: true, orbits: 'all' },
        { quality: 'low', background: 0, belt: false, orbits: 'selected', reduced: true },
      ][v]
      for (let [k, x] of Object.entries(profile)) pref(k, x)
      break
    }
    case 'visualReset':
      for (let k in prefs)
        if (!['lang', 'units', 'iso', 'ambience', 'feedback', 'narrate'].includes(k)) pref(k, prefs[k])
      break
    default:
      return false
  }
  return true
}
document.addEventListener('input', (e) => {
  const el = e.target,
    k = el.dataset.key,
    v = el.value
  if (el.id === 'query') {
    S.query = v
    $('#results').innerHTML = results()
    return
  }
  if (el.type === 'range') {
    const output = el.parentNode.querySelector('output')
    if (output) output.textContent = num(+v, 3) + el.dataset.unit
    if (k === 'scrub') {
      jump(clamp(S.anchor + Number(v) * S.span * 86400, MIN, MAX))
      live()
      return
    }
    if (k === 'log') {
      setRate(S.clock.dir * Number(Math.min(31557600, 10 ** Number(v)).toFixed(2)))
      $('#custom').value = S.clock.dir * S.clock.rate
      return
    }
    if (k in prefs) {
      S.p[k] = +v
      scene.dirty = true
      return
    }
  }
  if (k || el.id) act('typing', v, el)
})
document.addEventListener('change', (e) => {
  const el = e.target,
    k = el.dataset.key
  if (!k) return
  const v = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value
  if (Object.hasOwn(prefs, k)) pref(k, v)
  else if (k === 'filter') S.filter = v
  else if (k === 'span' || k === 'step') {
    S[k] = +v
    S.anchor = S.clock.t
  } else if (k === 'scrub') S.anchor = S.clock.t
  else if (k !== 'log') return act('change', v, el)
  if (k === 'ambience' && S.audio) {
    act('mute')
    act('sound')
  }
  if (k === 'lang') document.querySelector('html').lang = v
  render()
})

S.canCache = import.meta.env.PROD && window.isSecureContext && 'serviceWorker' in navigator
S.cache = S.canCache && navigator.serviceWorker.controller ? 'ready' : ''
scene = new Scene(S, act, tr)
render()
scene.draw()
$('#loading').remove()
if (S.issue)
  toast(
    S.issue === 'storage'
      ? 'Armazenamento indisponível · sessão temporária|Storage unavailable · temporary session'
      : 'Dados locais inválidos foram ignorados|Invalid local records were skipped',
  )
document.fonts.ready.then(() => (scene.dirty = true))
requestAnimationFrame(frame)
window.addEventListener('pagehide', (e) => {
  if (!e.persisted) scene.dispose()
})
