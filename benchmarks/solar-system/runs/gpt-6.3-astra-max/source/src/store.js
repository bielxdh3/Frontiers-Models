import { byId as B, major } from './catalog'
import { MIN, MAX } from './elements'
import { home } from './scene'
export const prefs = {
  lang: 'pt-BR',
  quality: 'auto',
  relative: false,
  enhance: true,
  exposure: 100,
  background: 88,
  labels: 'major',
  density: 16,
  orbits: 'all',
  lineOpacity: 100,
  belt: true,
  kuiper: false,
  minor: false,
  rings: false,
  satellites: false,
  grid: false,
  gridOpacity: 20,
  ecliptic: false,
  eclipticOpacity: 30,
  trails: false,
  duration: 30,
  plane: false,
  velocity: false,
  apsides: false,
  axis: false,
  lock: false,
  reduced: false,
  large: false,
  contrast: false,
  opacity: 94,
  units: 'km',
  iso: false,
  narrate: false,
  ambience: false,
  feedback: false,
}
export const initial = () => ({ t: Date.UTC(2014, 8, 11), playing: true, dir: 1, rate: 3600 })
const defaults = () => ({
  version: 1,
  p: { ...prefs },
  seen: false,
  fav: [],
  recent: [],
  visited: [],
  views: [],
  dates: [],
  notes: [],
  history: [],
  done: [],
  tours: [],
  discover: [],
  sequence: null,
  preset: null,
})
const one = (a, v) => a.includes(v)
const range = (x, l, h) => Number.isFinite(x) && x >= l && x <= h
const check = (x) => {
  if (!x) throw new Error('invalid')
}
const validText = (x, n = 80) => typeof x === 'string' && x.trim() && x.length <= n && !/[<>\x00-\x08]/.test(x)
const limits = {
  exposure: [25, 200],
  background: [0, 100],
  opacity: [70, 100],
  density: [1, 36],
  lineOpacity: [10, 100],
  gridOpacity: [1, 100],
  eclipticOpacity: [1, 100],
  duration: [1, 3650],
}
const enums = {
  lang: ['pt-BR', 'en'],
  quality: ['low', 'high', 'auto'],
  units: ['km', 'mi'],
  labels: ['none', 'selected', 'system', 'favorites', 'major', 'all'],
  orbits: ['all', 'system', 'selected', 'none'],
}
export function settings(o) {
  check(o && typeof o === 'object')
  const p = { ...prefs }
  for (const key of Object.keys(p))
    if (Object.hasOwn(o, key)) {
      const v = o[key]
      check(
        limits[key] ? range(v, ...limits[key]) : enums[key] ? enums[key].includes(v) : typeof v === 'boolean',
      )
      p[key] = v
    }
  return p
}
export function validateView(x) {
  check(
    x &&
      x.v &&
      typeof x.id === 'string' &&
      B[x.id] &&
      range(x.t, MIN, MAX) &&
      validText(x.title) &&
      typeof x.restore === 'boolean',
  )
  const { mode, target, zoom, yaw, elev, roll, px, py } = x.v
  check(
    typeof target === 'string' &&
      B[target] &&
      one(['overview', 'free', 'local', 'follow', 'focus'], mode) &&
      range(zoom, 0.01, 20) &&
      range(yaw, -100000, 100000) &&
      range(elev, -1.58, 1.58) &&
      range(roll, -7, 7) &&
      range(px, -2, 2) &&
      range(py, -2, 2),
  )
  check(mode === 'overview' || mode === 'free' || B[target].r)
  check(mode !== 'local' || B[target].children.length > 0)
  const { labels, orbits, relative, axis, grid, minor, satellites } = settings(x.layers)
  return {
    id: x.id,
    t: x.t,
    title: x.title,
    restore: x.restore,
    v: { mode, target, zoom, yaw, elev, roll, px, py },
    layers: { labels, orbits, relative, axis, grid, minor, satellites },
  }
}
export function validate(raw, soft = false) {
  check(raw && raw.version === 1)
  if (raw.scene) return { version: 1, scene: validateView(raw.scene) }
  const out = defaults()
  let bad = 0
  function accept(fn) {
    try {
      fn()
    } catch (e) {
      if (!soft) throw e
      bad++
    }
  }
  accept(() => (out.p = settings(raw.p)))
  out.seen = raw.seen === true
  for (const k of [
    'views',
    'dates',
    'notes',
    'history',
    'fav',
    'recent',
    'visited',
    'done',
    'tours',
    'discover',
  ]) {
    accept(() => {
      check(Array.isArray(raw[k]) && raw[k].length <= 500)
      for (const x of raw[k])
        accept(() => {
          if (k === 'views' || k === 'dates') out[k].push(validateView(x))
          else if (k === 'notes' || k === 'history') {
            check(
              x &&
                validText(x.title) &&
                validText(x.text, 1600) &&
                typeof x.id === 'string' &&
                B[x.id] &&
                range(x.t, MIN, MAX),
            )
            out[k].push({ id: x.id, t: x.t, title: x.title, text: x.text })
          } else {
            check(
              k === 'done'
                ? Number.isInteger(x) && range(x, 0, 11)
                : k === 'tours'
                  ? Number.isInteger(x) && range(x, 0, 5)
                  : k === 'discover'
                    ? one(['visit', 'moon', 'reverse', 'compare', 'scale'], x)
                    : typeof x === 'string' && B[x],
            )
            if (!out[k].includes(x)) out[k].push(x)
          }
        })
    })
  }
  if (raw.sequence != null)
    accept(() => {
      check(Number.isInteger(raw.sequence) && range(raw.sequence, 0, 11))
      out.sequence = raw.sequence
    })
  if (raw.preset)
    accept(() => {
      const { mass, a, e } = raw.preset
      check(range(mass, 0.1, 5) && range(a, 0.2, 5) && range(e, 0, 0.9))
      out.preset = { mass, a, e }
    })
  if (bad) out.bad = bad
  return out
}
const KEY = 'observatory.v1'
let db,
  issue = ''
try {
  const text = localStorage.getItem(KEY)
  db = text ? validate(JSON.parse(text), true) : defaults()
  if (db.bad || db.scene) {
    issue = 'partial'
    if (db.scene) db = defaults()
  }
} catch (e) {
  issue = e.name === 'SecurityError' ? 'storage' : 'partial'
  db = defaults()
}
export const S = {
  db,
  p: { ...db.p },
  issue,
  clock: initial(),
  view: home(),
  nav: innerWidth > 960,
  selected: 'sun',
  panel: '',
  tab: 'intro',
  modal: '',
  tour: null,
  photo: null,
  measure: null,
  welcome: !db.seen,
  clean: false,
  back: [],
  forward: [],
  trailStart: initial().t,
  step: 86400,
  span: 365,
  comparison: ['earth', 'mars'],
  ref: 'earth',
  filter: 'all',
  list: 'views',
  draft: '',
  query: '',
  learning: 0,
  lab: {},
  get reduced() {
    return this.p.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches
  },
}
export function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(S.db))
    return true
  } catch {
    S.issue = 'storage'
    return false
  }
}
export function snapshot(title, restore = true) {
  const { relative, labels, orbits, axis, grid, minor, satellites } = S.p
  return {
    title,
    id: S.selected,
    v: { ...S.view },
    restore,
    t: S.clock.t,
    layers: { relative, labels, orbits, axis, grid, minor, satellites },
  }
}
