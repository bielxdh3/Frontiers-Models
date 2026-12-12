import * as T from 'three'
import { AdaptiveQuality } from './quality'
import { iso, language } from '../locale'
import { catalog, children, host, ids, major, textureCredit, type Id } from '../science/catalog'
import type { Clock } from '../science/clock'
import { clamp, norm, solarSystem, sub } from '../science/orbit'
import { scenePositions } from '../science/scale'
import { type Camera, type Photo, type Prefs, type Ruler } from '../state'
import { Annotations } from './annotations'
import { Assets } from './assets'
import { Rig, type Rect, type SceneSize } from './camera'
import { World, type Quality, type Space } from './world'

export interface Bridge {
  frameReady?: (now: number) => void
  toolTick?: (dt: number) => void
  camera: Camera
  travel: number
  selected: Id | null
  clock: Clock
  settings: Prefs
  favorites: Id[]
  local: Id | null
  revealed: Id[]
  hidden: Id[]
  photo: Photo | null
  ruler: Ruler | null
  reduce: boolean
  clean: boolean
  hover: Id | null
  stopped: boolean
  displayMap: boolean
  running: boolean
  update: () => void
  error: (kind: string) => void
  tick: (now: number, dt: number, done?: string) => void
  manual: (camera: Camera, start: boolean) => void
  pick: (ids: Id[], fly: boolean, x: number, y: number) => void
}
export function visibleSet(s: Bridge, p: Prefs) {
  const a = new Set<Id>(major)
  for (const id of ids) {
    const b = catalog[id]
    if (
      (p.moons && b.kind === 'moon') ||
      (p.dwarfs && b.kind === 'dwarf') ||
      (p.asteroids && id === 'vesta') ||
      (p.comet && id === 'comet')
    )
      a.add(id)
  }
  if (s.local) {
    a.add(s.local)
    for (const id of children(s.local)) a.add(id)
  }
  for (const id of s.revealed) a.add(id)
  // A close view isolates the subject from foreground bodies enlarged for the overview.
  const c = s.camera
  if (
    (c.zoom > 0.65 || c.target === 'comet') &&
    (c.mode === 'focus' || c.mode === 'follow' || c.mode === 'system')
  ) {
    for (const id of a) if (id !== c.target && host(id) !== s.local && id !== s.selected) a.delete(id)
  }
  for (const id of s.hidden) a.delete(id)
  if (s.ruler) {
    a.add(s.ruler.a)
    a.add(s.ruler.b)
  }
  return a
}
function crop(aspect: Photo['aspect'], W: number, H: number) {
  const [a, b] = aspect.split(':').map(Number)
  const ratio = a / b || W / H
  const w = Math.round(Math.min(H * ratio, W)),
    h = Math.round(Math.min(W / ratio, H))
  return { x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w, h }
}
const rect = (b: DOMRect): Rect => ({ x: b.x, y: b.y, w: b.width, h: b.height })
const dprs = { low: 1, medium: 1.4, high: 2 }
export class Engine {
  readonly rig = new Rig()
  readonly hud = new Annotations()
  private restoreExtension: WEBGL_lose_context | null = null
  private gl?: T.WebGLRenderer
  private world?: World
  private assets = new Assets(() => {
    this.dirty = true
    this.app.update()
  })
  private ctx: CanvasRenderingContext2D
  private loop = 0
  private controller = new AbortController()
  private last = 0
  private previousTime = -1
  private previousBlend = -1
  private avoid: Rect[] = []
  private z: SceneSize = { x: 0, y: 0, w: 1, h: 1, width: 1, height: 1, portrait: false }
  private pixels = 1
  private auto = new AdaptiveQuality(innerWidth < 900 ? 'medium' : 'high')
  private deltas: number[] = []
  private mapHits: { x: number; y: number; id: Id }[] = []
  private active = true
  private drawSize = ''
  private keys = new Map<number, { x: number; y: number }>()
  private gesture?: { x: number; y: number; drag: boolean; pinch?: number; pan: boolean }
  private lastTap = 0
  private tapId?: Id
  private nextMap = 0

  private errorHandled = false
  private forceResize = false
  dirty = true
  quality: Quality = 'high'
  frames = 0
  fps = 0
  lost = false
  fallback = false
  ready = false
  get refining() {
    return this.assets.pending.size
  }
  get failed() {
    return this.assets.failed.size
  }
  get failures() {
    return [...this.assets.failed]
  }
  get stats() {
    return {
      fps: this.fps,
      quality: this.quality,
      frames: this.frames,
      width: this.screen.width,
      height: this.screen.height,
      draw: this.gl?.info.render.calls,
      geometries: this.gl?.info.memory.geometries,
      textures: this.gl?.info.memory.textures,
      programs: this.gl?.info.programs?.length,
    }
  }
  constructor(
    readonly app: Bridge,
    readonly screen: HTMLCanvasElement,
    readonly overlay: HTMLCanvasElement,
    readonly map: HTMLCanvasElement,
  ) {
    this.ctx = overlay.getContext('2d')!
    this.create()
    this.bind()
    this.loop = requestAnimationFrame(this.animate)
  }
  private create() {
    try {
      const ctx = this.screen.getContext('webgl2', {
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      })
      if (!ctx) throw Error('WebGL2')
      this.restoreExtension = ctx.getExtension('WEBGL_lose_context')
      this.gl = new T.WebGLRenderer({ canvas: this.screen, context: ctx, antialias: true, alpha: false })
      this.gl.outputColorSpace = T.SRGBColorSpace
      this.gl.setClearColor(0x030714)
      this.gl.debug.onShaderError = (_, program, vert, frag) => {
        console.error(ctx.getProgramInfoLog(program), ctx.getShaderInfoLog(vert), ctx.getShaderInfoLog(frag))
        this.fallback = true
        this.app.error('graphics')
      }
      this.world = new World(this.assets)
      this.fallback = false
    } catch {
      this.fallback = true
    }
  }
  retry() {
    if (this.lost) {
      try {
        this.restoreExtension?.restoreContext()
      } catch {
        this.app.error('graphics')
      }
      return
    }
    if (this.fallback) {
      this.world?.dispose()
      this.gl?.dispose()
      this.assets = new Assets(() => {
        this.dirty = true
        this.app.update()
      })
      this.create()
    }
    this.assets.retry()
    this.errorHandled = false
    this.forceResize = true
    this.dirty = true
    this.app.update()
  }
  private animate = (now: number) => {
    if (!this.active) return
    this.loop = requestAnimationFrame(this.animate)
    if (document.hidden) return
    const dt = Math.max(0, Math.min(500, now - (this.last || now)))
    this.last = now
    const a = this.app
    if (a.stopped) {
      a.clock.last = now
      a.toolTick?.(dt)
      return
    }
    const done = a.clock.tick(now)
    a.tick(now, dt, done)
    // During a context outage, keep the interactive diagram and calculations available.
    const q = a.settings.quality
    this.quality = q === 'auto' ? this.auto.current : q
    if (
      this.previousTime === a.clock.time &&
      !this.dirty &&
      !this.rig.moving &&
      !a.running &&
      this.previousBlend === this.rig.blend
    )
      return
    if (q === 'auto' && this.auto.sample(dt, innerWidth < 900)) {
      this.quality = this.auto.current
      this.dirty = true
      a.update()
    } else if (q !== 'auto') this.auto.reset()
    if (!this.dirty && this.quality === 'low' && now - this.lastPaint < 30) return
    try {
      if (this.dirty) this.layout()
      this.dirty = false
      this.paint(now)
      a.frameReady?.(now)
      this.previousTime = a.clock.time
      this.previousBlend = this.rig.blend
      if (!this.ready) {
        this.ready = true
        a.update()
      }
    } catch (err) {
      if (!this.errorHandled) {
        this.errorHandled = true
        console.error(err)
        this.fallback = true
        a.error('graphics')
        this.dirty = true
      }
      return
    }
    const ms = now - this.lastPaint
    this.frames++
    this.lastPaint = now
    if (ms > 0 && ms < 250) this.deltas.push(ms)
    if (this.deltas.length >= 34) {
      this.fps = Math.round((1000 * this.deltas.length) / this.deltas.reduce((v, d) => v + d, 0))
      this.deltas = []
    }
  }
  private lastPaint = 0
  private layout() {
    const W = this.overlay.clientWidth || innerWidth,
      H = this.overlay.clientHeight || innerHeight
    let x = 0,
      y = 0,
      w = W,
      h = H
    this.avoid = []
    const photo = this.app.photo
    const portrait = H > W * 1.2
    if (photo) {
      const c = crop(photo.aspect, W, H)
      this.avoid = [
        { x: 0, y: 0, w: W, h: c.y },
        { x: 0, y: c.y + c.h, w: W, h: c.y },
        { x: 0, y: 0, w: c.x, h: H },
        { x: c.x + c.w, y: 0, w: c.x, h: H },
      ]
    } else if (!this.app.clean) {
      let right = W,
        bottom = H
      for (const element of document.querySelectorAll<HTMLElement>('[data-cover]')) {
        const r = element.getBoundingClientRect()
        if (!r.width || !r.height) continue
        this.avoid.push(rect(r))
        switch (element.dataset.cover) {
          case 'left':
            x = Math.max(x, r.right + 6)
            break
          case 'right':
            right = Math.min(right, r.left - 6)
            break
          case 'top':
            y = Math.max(y, r.bottom + 6)
            break
          case 'bottom':
            bottom = Math.min(bottom, r.top - 6)
            break
          case 'sheet':
            if (r.width >= W * 0.75) bottom = Math.min(bottom, r.top - 6)
            else if (r.x > W * 0.25) right = Math.min(right, r.x - 8)
            else x = Math.max(x, r.right + 8)
            break
          case 'welcome':
            if (portrait) bottom = Math.min(bottom, r.top)
            break
        }
      }
      w = right - x
      h = bottom - y
      if (w < 100) {
        x = 0
        w = W
      }
      if (h < 32) {
        y = 0
        h = Math.max(32, bottom)
      }
    }
    this.z = { x, y, w, h, width: W, height: H, portrait }
    this.pixels = Math.min(devicePixelRatio || 1, dprs[this.quality], Math.sqrt(4800000 / (W * H)))
    this.resize(this.pixels)
  }
  private resize(pixels: number) {
    const { width, height } = this.z,
      w = Math.round(width * pixels),
      h = Math.round(height * pixels)
    const key = w + 'x' + h
    if (this.drawSize === key && !this.forceResize) return
    this.drawSize = key
    this.forceResize = false
    if (this.gl) this.gl.setSize(w, h, false)
    this.overlay.width = w
    this.overlay.height = h
    this.ctx.setTransform(pixels, 0, 0, pixels, 0, 0)
  }
  private paint(now: number, exporting = false) {
    const a = this.app,
      t = a.clock.time,
      p = a.settings,
      rig = this.rig
    rig.setScale(p.scale === 'relative', now, a.reduce)
    const { local, helio } = solarSystem(t)
    const positions = scenePositions(local, rig.blend)
    const size = this.z
    rig.update(a.camera, a.travel, positions, size, now, a.reduce, a.photo?.fov, helio)
    const space: Space = {
      positions,
      helio,
      time: t,
      prefs: p,
      quality: this.quality,
      visible: visibleSet(a, p),
      selected: a.selected,
      local: a.local,
      focus: a.camera.target,
      blend: rig.blend,
    }
    if (!this.lost && !this.fallback && this.world && this.gl) {
      this.world.update(space, rig, size.height)
      this.gl.render(this.world.scene, rig.camera)
    }
    this.hud.sync(
      this.ctx,
      space,
      rig,
      size.width,
      size.height,
      {
        favorites: a.favorites,
        ruler: a.photo ? null : a.ruler,
        timeSequence: a.clock.seq,
        direction: a.clock.direction,
        now,
        reduce: a.reduce,
        avoid: this.avoid,
        hover: exporting ? null : a.hover,
      },
      this.fallback || this.lost,
    )
    if (
      a.displayMap &&
      (now > this.nextMap || (!a.clock.paused && this.frames % 3 === 0) || a.clock.paused)
    ) {
      this.nextMap = now + 120
      this.drawMap(space)
    }
  }
  private drawMap(s: Space) {
    const g = this.map.getContext('2d')!
    const r = 61,
      mid = 76
    g.setTransform(2, 0, 0, 2, 0, 0)
    g.clearRect(0, 0, 152, 152)
    const origin = s.local || 'sun'
    const set = s.local ? children(s.local) : major.slice(1)
    const d = (id: Id) => sub(s.positions[id], s.positions[origin])
    const extent = Math.max(...set.map(id => norm(d(id))), 0.00001)
    g.save()
    g.translate(mid, mid)
    g.strokeStyle = '#6a95ba66'
    g.lineWidth = 0.7
    this.mapHits = []
    for (const id of [...set, origin]) {
      const v = d(id),
        f = r / extent,
        x = v[0] * f,
        y = v[2] * f
      g.beginPath()
      g.arc(0, 0, norm(v) * f, 0, Math.PI * 2)
      g.stroke()
      g.fillStyle = catalog[id].color
      g.beginPath()
      g.arc(x, y, id === origin ? 4.4 : 2.6, 0, Math.PI * 2)
      g.fill()
      this.mapHits.push({ x: x + mid, y: y + mid, id })
      if (id === this.app.selected || id === s.focus) {
        g.beginPath()
        g.arc(x, y, 6, 0, Math.PI * 2)
        g.strokeStyle = '#71eaff'
        g.stroke()
        g.strokeStyle = '#6a95ba66'
      }
    }
    const yaw = (this.rig.view!.yaw * Math.PI) / 180
    g.rotate(-yaw)
    g.beginPath()
    g.moveTo(0, 59)
    g.lineTo(-5, 68)
    g.lineTo(5, 68)
    g.closePath()
    g.fillStyle = '#8ae5fa'
    g.fill()
    g.restore()
    g.font = '11px sans-serif'
    g.fillStyle = '#b6d4e7'
    g.fillText('+Y', 69, 11)
    g.fillText('+X', 136, 81)
  }
  mapSelect(x: number, y: number) {
    const match = [...this.mapHits].sort(
      (a, b) => Math.hypot(x - a.x, y - a.y) - Math.hypot(x - b.x, y - b.y),
    )[0]
    return match?.id
  }
  private move = (dx: number, dy: number, factor = 1, pan = false, start = false) => {
    const a = this.app
    const c = this.rig.manual(a.camera, dx, dy, factor, pan)
    a.manual(c, start)
    this.dirty = true
  }
  control(kind: string, amount = 1) {
    const delta = kind === 'left' || kind === 'up' ? -1 : 1
    if (kind === 'in' || kind === 'out')
      this.move(0, 0, Math.pow(1.26, kind === 'in' ? amount : -amount), false, true)
    else
      this.move(
        ['left', 'right'].includes(kind) ? delta * 52 : 0,
        ['up', 'down'].includes(kind) ? delta * 52 : 0,
        1,
        amount < 0,
        true,
      )
  }
  private wheelAt = -1000
  private bind() {
    const canvas = this.overlay,
      a = this.app,
      signal = this.controller.signal
    const two = () => {
      const [f, s] = [...this.keys.values()]
      return f && s ? Math.hypot(f.x - s.x, f.y - s.y) : undefined
    }
    canvas.addEventListener(
      'pointerdown',
      e => {
        if (e.button > 2) return
        canvas.setPointerCapture(e.pointerId)
        this.keys.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (this.keys.size === 1)
          this.gesture = { x: e.clientX, y: e.clientY, drag: false, pan: e.button !== 0 || e.shiftKey }
        if (this.keys.size === 2 && this.gesture) {
          this.move(0, 0, 1, false, true)
          this.gesture.drag = true
          this.gesture.pinch = two()
        }
      },
      { signal },
    )
    canvas.addEventListener(
      'pointermove',
      e => {
        const k = e.pointerId,
          x = e.clientX,
          y = e.clientY,
          old = this.keys.get(k),
          prev = this.gesture
        if (!prev || !old) {
          const id = e.pointerType === 'mouse' ? (this.hud.pick(x, y)[0] ?? null) : null
          if (a.hover !== id) {
            a.hover = id
            canvas.style.cursor = id ? 'pointer' : 'grab'
            this.dirty = true
          }
          return
        }
        const first = !prev.drag
        if (first && Math.hypot(x - prev.x, y - prev.y) < 5) return
        prev.drag = true
        this.keys.set(k, { x, y })
        canvas.style.cursor = 'grabbing'
        if (this.keys.size > 1) {
          const pinch = two()
          const f = pinch && prev.pinch ? clamp(pinch / prev.pinch, 0.8, 1.2) : 1
          this.move((x - old.x) / 2, (y - old.y) / 2, f, true, first)
          prev.pinch = pinch
        } else this.move(x - old.x, y - old.y, 1, prev.pan, first)
      },
      { signal },
    )
    const release = (e: PointerEvent) => {
      this.keys.delete(e.pointerId)
      if (this.keys.size > 0) return
      const g = this.gesture
      canvas.style.cursor = 'grab'
      this.gesture = undefined
      if (
        !g ||
        g.drag ||
        e.type !== 'pointerup' ||
        e.button !== 0 ||
        Math.hypot(g.x - e.clientX, g.y - e.clientY) > 6
      )
        return
      const ids = this.hud.pick(e.clientX, e.clientY, e.pointerType !== 'mouse')
      const now = performance.now(),
        fly = ids.length === 1 && ids[0] === this.tapId && now - this.lastTap < 370
      this.lastTap = now
      this.tapId = ids[0]
      a.pick(ids, fly, e.clientX, e.clientY)
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      canvas.addEventListener(type, release, { signal })
    canvas.addEventListener(
      'pointerleave',
      () => {
        a.hover = null
        this.dirty = true
      },
      { signal },
    )
    canvas.addEventListener(
      'wheel',
      e => {
        if (e.ctrlKey || e.metaKey) return
        e.preventDefault()
        const now = performance.now()
        this.move(
          0,
          0,
          Math.exp(-clamp(e.deltaY * (e.deltaMode ? 18 : 1), -250, 250) * 0.0016),
          false,
          now - this.wheelAt > 400,
        )
        this.wheelAt = now
      },
      { passive: false, signal },
    )
    canvas.addEventListener('contextmenu', e => e.preventDefault(), { signal })
    window.addEventListener(
      'resize',
      () => {
        this.dirty = true
      },
      { signal },
    )
    document.addEventListener(
      'visibilitychange',
      () => {
        a.clock.visibility(document.hidden, performance.now())
        this.dirty = true
        this.last = 0
      },
      { signal },
    )
    let recovery = 0
    signal.addEventListener('abort', () => clearTimeout(recovery))
    this.screen.addEventListener(
      'webglcontextlost',
      e => {
        e.preventDefault()
        this.lost = true
        this.screen.style.visibility = 'hidden'
        a.update()
        clearTimeout(recovery)
        recovery = window.setTimeout(() => {
          if (this.lost) this.retry()
        }, 1100)
      },
      { signal },
    )
    this.screen.addEventListener(
      'webglcontextrestored',
      () => {
        clearTimeout(recovery)
        this.screen.style.visibility = ''
        this.lost = false
        this.forceResize = true
        this.dirty = true
        a.update()
      },
      { signal },
    )
  }
  photoFrame() {
    const { width: W, height: H } = this.z
    return crop(this.app.photo?.aspect ?? 'auto', W, H)
  }
  capture(scale: 1 | 2 = 1, recording?: HTMLCanvasElement) {
    const photo = this.app.photo
    const { width: W, height: H } = this.z
    const max = Math.min(this.gl?.capabilities.maxTextureSize || 4096, 8192)
    const dpi = Math.min(this.pixels * scale, max / W, max / H, Math.sqrt(12e6 / (W * H)))
    const { x, y, w, h } = this.photoFrame()
    const output = recording || document.createElement('canvas')
    if (!recording) {
      output.width = Math.round(w * dpi)
      output.height = Math.round(h * dpi)
    }
    const g = output.getContext('2d')
    if (!g || this.lost) throw Error('Capture unavailable')
    try {
      if (scale > 1) this.resize(dpi)
      if (!recording) this.paint(performance.now(), true)
      const blit = (src: HTMLCanvasElement) =>
        g.drawImage(
          src,
          Math.round(x * dpi),
          Math.round(y * dpi),
          output.width,
          output.height,
          0,
          0,
          output.width,
          output.height,
        )
      g.fillStyle = '#040911'
      g.fillRect(0, 0, output.width, output.height)
      if (!this.fallback) blit(this.screen)
      blit(this.overlay)
      if (photo?.caption) {
        const { tr, name } = language(this.app.settings.lang),
          id = this.app.selected || this.app.camera.target
        const size = Math.min(w / 30, h / 18, 24) * dpi
        const grad = g.createLinearGradient(0, output.height - size * 5, 0, output.height)
        grad.addColorStop(0, 'rgba(2,6,12,0)')
        grad.addColorStop(1, 'rgba(2,6,12,.95)')
        g.fillStyle = grad
        g.fillRect(0, 0, output.width, output.height)
        g.fillStyle = 'white'
        g.font = '600 ' + size + 'px "Space Grotesk Variable",sans-serif'
        g.fillText(
          this.app.camera.mode === 'overview' && !this.app.selected
            ? tr('Sistema Solar', 'Solar System')
            : name(id),
          size,
          output.height - size * 2.5,
        )
        g.font = '500 ' + size * 0.6 + 'px "Inter Variable",sans-serif'
        const scale =
          this.app.settings.scale === 'explore'
            ? tr('Escala de exploração', 'Exploration scale')
            : tr('Escala relativa', 'Relative scale')
        g.fillText(
          iso(this.app.clock.time).slice(0, 19).replace('T', ' ') + ' UTC  ·  ' + scale + ' ≈',
          size,
          output.height - size * 1.55,
          output.width - 2 * size,
        )
        g.fillStyle = '#bed5e7'
        g.fillText(
          tr('Mapas adaptados', 'Adapted maps') + ' · ' + textureCredit,
          size,
          output.height - size * 0.66,
          output.width - 2 * size,
        )
      }
      return output
    } finally {
      if (scale > 1) {
        this.resize(this.pixels)
        this.dirty = true
      }
    }
  }
  dispose() {
    if (!this.active) return
    this.active = false
    cancelAnimationFrame(this.loop)
    this.controller.abort()
    this.world?.dispose()
    this.gl?.dispose()
  }
}
