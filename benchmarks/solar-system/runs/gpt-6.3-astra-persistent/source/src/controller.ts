import { tours } from './content/tours'
import { calendar, language } from './locale'
import { Capture, Sound } from './media'
import { aim, axisView } from './scene/camera'
import { Engine, visibleSet, type Bridge } from './scene/engine'
import { catalog, children, host, major, type Id, type Region } from './science/catalog'
import { Clock, type ClockState } from './science/clock'
import { baseline, type Sandbox } from './science/labs'
import { clamp, measure, position } from './science/orbit'
import {
  decodeImport,
  defaults,
  emptyLibrary,
  KEY,
  loadLocal,
  overlays,
  overview,
  recordSchema,
  type Camera,
  type Entry,
  type Library,
  type Photo,
  type Popup,
  type Prefs,
  type Ruler,
  type SceneFile,
  type Tab,
  type Tool,
} from './state'

type MemoryView = {
  camera: Camera
  selected: Id | null
  local: Id | null
  inspector: boolean
  tab: Tab
  expanded: boolean
  revealed: Id[]
  hidden: Id[]
}
export type Collection = Entry['type'] | 'favorites' | 'transfer'
type Editor = {
  type: Entry['type']
  initialTitle: string
  initialId: Id | null
  title: string
  id: Id | null
  note: string
  restoreDate: boolean
  original?: Entry
  parameters?: Sandbox
  scene: SceneFile
}
type TourState = {
  id: number
  index: number
  previous: MemoryView
  clock: ClockState
  visited: number[]
  elapsed: number
  paused: boolean
  auto: boolean
  finished: boolean
  hover: boolean
}
type Action =
  | 'play'
  | 'reverse'
  | 'resetView'
  | 'resetTime'
  | 'orbits'
  | 'labels'
  | 'search'
  | 'focus'
  | 'follow'
  | 'compare'
  | 'photo'
  | 'clean'
  | 'help'
  | 'grand'
  | 'fullscreen'
  | 'free'
  | 'scale'
  | 'mute'
export type MeasureResult = NonNullable<ReturnType<typeof measure>>
type LessonState = {
  id: number
  stage: number
  ok: boolean
  error: boolean
  hint: boolean
  sequence: boolean
  choice?: number
}
const short = () => matchMedia('(max-width: 1050px), (max-height: 570px)').matches
const unique = <T>(a: T[]) => [...new Set(a)]
const toggle = <T>(a: T[], x: T) => (a.includes(x) ? a.filter(v => v !== x) : [x, ...a])
const uid = () =>
  typeof crypto?.randomUUID === 'function'
    ? crypto.randomUUID()
    : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
export class Observatory implements Bridge {
  toolTick?: (dt: number) => void
  private version = 0
  private listeners = new Set<() => void>()
  private live = new Set<() => void>()
  private lastUi = 0
  private serial = 0
  library: Library
  storage: ReturnType<typeof loadLocal>['problem']
  constructor() {
    const { data, problem } = loadLocal()
    this.library = data
    this.storage = problem
    this.welcome = data.welcome
  }
  subscribed = (cb: () => void) => {
    this.listeners.add(cb)
    return () => {
      this.listeners.delete(cb)
    }
  }
  current = () => this.version
  pulse = (cb: () => void) => {
    this.live.add(cb)
    return () => {
      this.live.delete(cb)
    }
  }
  stamp = () => this.serial
  private emitLive() {
    this.serial++
    for (const cb of this.live) cb()
  }
  update = () => {
    this.version++
    if (this.engine) this.engine.dirty = true
    for (const cb of this.listeners) cb()
  }
  error = (kind: string) => {
    const { tr } = this.l
    const messages: Record<string, string> = {
      capture: tr(
        'A captura falhou. Reduza a resolução ou use a imagem estática.',
        'Capture failed. Reduce resolution or try a still image.',
      ),
      graphics: tr('Falha na cena 3D. Diagrama disponível.', '3D scene failed. Diagram available.'),
      range: tr(
        'Fora do intervalo do modelo. Escolha de 1800 até o início de 2050.',
        'Outside the model range. Choose 1800 through the start of 2050.',
      ),
      clip: tr(
        'Cópia indisponível. Selecione o texto para copiar.',
        'Clipboard unavailable. Select the text to copy.',
      ),
      storage: tr(
        'Salvo apenas nesta sessão. Exporte uma cópia no diário.',
        'Kept for this session only. Export a copy in the journal.',
      ),
      import: tr(
        'Arquivo inválido, muito grande ou de versão incompatível. Nada foi alterado.',
        'Invalid, oversize or unsupported file. Nothing has changed.',
      ),
      fullscreen: tr(
        'Tela cheia indisponível. Use o modo sem distrações.',
        'Fullscreen unavailable. Use distraction-free mode.',
      ),
    }
    this.toast(messages[kind] || kind, 5500)
  }
  engine?: Engine
  clock = new Clock()
  camera = overview()
  travel = 0
  selected: Id | null = null
  hover: Id | null = null
  local: Id | null = null
  revealed: Id[] = []
  hidden: Id[] = []
  inspector = false
  expanded = false
  navigator = false
  rail = true
  tab: Tab = 'overview'
  pop: Popup | null = null
  tool: Tool | null = null
  toolsBack: Tool[] = []
  dialogReturn: HTMLElement | null = null
  editor: Editor | null = null
  confirm: { title: string; fn: () => void } | null = null
  collection: Collection = 'view'
  pendingImport: Library | SceneFile | null = null
  query = ''
  multi: { ids: Id[]; x: number; y: number } = { ids: [], x: 0, y: 0 }
  clean = false
  photo: Photo | null = null
  ruler: Ruler | null = null
  measures: MeasureResult[] = []
  history: MemoryView[] = []
  future: MemoryView[] = []
  compare: Id[] = ['earth', 'mars']
  reference: Id = 'earth'
  sample: Sandbox = { ...baseline }
  currentTerm = ''
  articleScroll = 0
  articleTrail: { id: string; y: number }[] = []
  mission = -1
  lesson: LessonState | null = null
  tour: TourState | null = null
  tourChanges: Partial<Prefs> = {}
  tourOverrides: Partial<Prefs> = {}
  private photoPrior?: { paused: boolean; view: MemoryView }
  private previousLabels: Prefs['labels'] = 'major'
  private previousPaths: Prefs['paths'] = 'all'
  private noticeTimer = 0
  notice = ''
  announcement = ''
  hint: 'selection' | 'time' | 'scale' | null = null
  tutorialHints = new Set<string>()
  welcome: boolean
  voice = new Sound(this.update)
  capture = new Capture(this.update, () => this.error('capture'))
  get l() {
    return language(this.library.prefs.lang)
  }
  get prefs() {
    return this.library.prefs
  }
  get settings(): Prefs {
    const p = this.prefs
    const base = this.tour ? { ...p, ...this.tourOverrides, ...this.tourChanges } : p
    const photo = this.photo
    if (!photo) return base
    return {
      ...base,
      exposure: photo.exposure,
      bg: photo.bg,
      labels: photo.labels ? 'major' : 'none',
      paths: photo.paths ? 'all' : 'none',
      grid: false,
      ecliptic: false,
      cardinal: false,
      axes: false,
      trail: false,
      tidal: false,
      velocity: false,
      plane: false,
      nodes: false,
      apsides: false,
    }
  }
  get favorites() {
    return this.library.favorites
  }
  get reduce() {
    return (
      this.prefs.motion === 'reduce' ||
      (this.prefs.motion === 'system' && matchMedia('(prefers-reduced-motion: reduce)').matches)
    )
  }
  get displayMap() {
    return this.settings.map && !this.photo && !this.clean
  }
  get stopped() {
    return !!this.tool || !!this.confirm || !!this.editor || !!this.pendingImport
  }
  get running() {
    return !!this.capture.recordingNow || !!this.ruler?.pulse
  }
  get target() {
    return this.selected || this.camera.target
  }
  get stop() {
    return this.tour ? tours[this.tour.id].stops[this.tour.index] : null
  }
  get tourDuration() {
    return Math.max(7000, (this.stop ? this.l.local(this.stop.text).split(/\s+/).length : 0) * 400 + 2300)
  }
  get bounded() {
    return this.clock.boundary
  }
  get visible() {
    return visibleSet(this, this.settings)
  }
  get currentMeasure() {
    const r = this.ruler
    return r ? measure(r.a, r.b, r.frozen ?? this.clock.time, r.observer) : undefined
  }
  mount(screen: HTMLCanvasElement, overlay: HTMLCanvasElement, map: HTMLCanvasElement) {
    this.engine = new Engine(this, screen, overlay, map)
    this.applyLanguage()
    if (this.storage === 'invalid')
      this.toast(
        this.l.tr(
          'Alguns registros locais são inválidos. Abra Diário → Meus dados para recuperar os itens válidos.',
          'Some local entries are invalid. Open Journal → My data to recover valid entries.',
        ),
        7500,
      )
    if (this.storage === 'session') this.error('storage')
    this.update()
    const onHide = () => {
      if (document.hidden) {
        this.voice.cancel()
        this.capture.stop()
      }
      this.voice.sync(this.prefs)
    }
    const onResize = () => {
      if (this.capture.recordingNow) {
        this.capture.stop()
        this.toast(
          this.l.tr(
            'A gravação parou para preservar o enquadramento anterior ao redimensionamento.',
            'Recording stopped to preserve the frame before resizing.',
          ),
        )
      }
      this.update()
    }
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    media.addEventListener('change', onResize)
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('resize', onResize)
    document.addEventListener('fullscreenchange', onResize)
    return () => {
      media.removeEventListener('change', onResize)
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('fullscreenchange', onResize)
      this.engine?.dispose()
      this.engine = undefined
      this.voice.dispose()
      this.capture.dispose()
    }
  }
  tick = (now: number, dt: number, done?: string) => {
    if (done) {
      this.toast(this.l.tr('Período orbital concluído.', 'Orbital period complete.'))
      if (this.lesson?.id === 4 && done === 'mercury') this.solve()
    }
    if (this.clock.boundary && !this.boundaryNotified) {
      this.boundaryNotified = true
      this.error('range')
    }
    if (!this.clock.boundary) this.boundaryNotified = false
    if (now - this.lastUi > 160) {
      this.emitLive()
      this.lastUi = now
    }
    if (this.ruler?.pulse && now - this.ruler.pulse > 3300) {
      this.ruler.pulse = null
      this.update()
    }
    const tour = this.tour
    if (tour && !tour.paused && tour.auto && !tour.hover && !tour.finished) {
      tour.elapsed += dt
      if (tour.elapsed >= this.tourDuration) this.tourStep(1)
    }
  }
  frameReady = (now: number) => {
    if (this.capture.recordingNow && this.engine) this.capture.frame(this.engine, now)
  }
  private boundaryNotified = false
  applyLanguage() {
    document.documentElement.lang = this.l.pt ? 'pt-BR' : 'en'
    document.title = this.l.tr('Observatório do Sistema Solar', 'Solar System Observatory')
  }
  toast(message: string, ms = 3400) {
    clearTimeout(this.noticeTimer)
    this.notice = message
    this.noticeTimer = window.setTimeout(() => {
      this.notice = ''
      this.update()
    }, ms)
    this.update()
  }
  persist(feedback = false) {
    try {
      if (this.storage === 'invalid') {
        if (feedback) this.error('storage')
        return false
      }
      const data = JSON.stringify(this.library)
      if (new TextEncoder().encode(data).length > 2_000_000) throw Error()
      localStorage.setItem(KEY, data)
      this.storage = ''
      if (feedback) this.toast(this.l.tr('Salvo neste navegador.', 'Saved in this browser.'))
      return true
    } catch {
      this.storage = 'session'
      if (feedback) this.error('storage')
      return false
    }
  }
  prefsPatch(changes: Partial<Prefs>, save = true) {
    const old = this.settings
    Object.assign(this.prefs, changes)
    if (this.tour) Object.assign(this.tourChanges, changes)
    if (changes.lang) {
      this.applyLanguage()
      if (this.tour && !this.tour.paused) this.narrate()
    }
    if (changes.scale && changes.scale !== old.scale) {
      this.camera = { ...this.camera, zoom: 1, pan: [0, 0, 0] }
      if (changes.scale === 'relative') this.hint = 'scale'
      else if (this.hint === 'scale') this.hint = null
    }
    if (changes.labels && changes.labels !== 'none') this.previousLabels = changes.labels
    if (changes.paths && changes.paths !== 'none') this.previousPaths = changes.paths
    if (save) this.persist()
    this.update()
  }
  resetVisual() {
    const { lang, units, date, ambient, feedback, muted, voice } = this.prefs
    this.prefsPatch({ ...defaults(), lang, units, date, ambient, feedback, muted, voice })
  }
  dismissWelcome() {
    if (this.welcome) {
      this.welcome = false
      this.library.welcome = false
      this.persist()
    }
  }
  discover(i: number) {
    if (!this.library.discoveries.includes(i)) {
      this.library.discoveries.push(i)
      this.persist()
    }
  }
  togglePopup(key: Popup | null) {
    this.pop = this.pop === key ? null : key
    if (this.pop) {
      if (this.pop === 'search') {
        this.query = ''
        this.pauseTour()
      }
      if (!['view', 'size', 'layers'].includes(this.pop)) this.dismissWelcome()
      if (this.pop === 'time' && !this.tutorialHints.has('time')) {
        this.hint = 'time'
        this.tutorialHints.add('time')
      }
    } else if (this.hint === 'time') this.hint = null
    this.update()
  }
  open(tool: Tool, remember = true) {
    if (!this.tool) this.dialogReturn = document.activeElement as HTMLElement
    if (this.tool && tool !== this.tool && remember) this.toolsBack.push(this.tool)
    if (!remember) this.toolsBack = []
    this.pop = null
    this.clean = false
    this.dismissWelcome()
    this.pauseTour()
    this.tool = tool
    this.update()
  }
  closeTool(all = false) {
    if (all) this.toolsBack = []
    this.tool = this.toolsBack.pop() || null
    if (!this.tool) {
      this.clock.last = performance.now()
      requestAnimationFrame(() => this.restoreFocus())
    }
    this.update()
  }
  restoreFocus() {
    if (this.dialogReturn?.isConnected && this.dialogReturn.getBoundingClientRect().width)
      this.dialogReturn.focus({ preventScroll: true })
    else this.engine?.overlay.focus({ preventScroll: true })
    this.dialogReturn = null
  }
  escape() {
    if (this.confirm) {
      this.confirm = null
    } else if (this.pendingImport) this.pendingImport = null
    else if (this.editor) {
      this.cancelEditor()
      return
    } else if (this.tool) {
      this.closeTool()
      return
    } else if (this.pop) this.togglePopup(null)
    else if (this.capture.shot) this.capture.clear()
    else if (this.photo) this.exitPhoto()
    else if (this.clean) this.clean = false
    else if (this.navigator) this.navigator = false
    else if (this.ruler?.pick) this.ruler.pick = null
    else if (this.inspector) {
      this.inspector = false
      this.expanded = false
    } else if (this.ruler) {
      this.ruler = null
      this.expanded = false
    } else if (this.tour) this.exitTour()
    else if (this.lesson) this.lesson = null
    else if (this.welcome) this.dismissWelcome()
    else if (this.hint) this.hint = null
    else if (this.clock.orbit) {
      this.clock.cancelOrbit()
      this.clock.paused = true
    }
    this.update()
  }
  run(action: Action, keepPanel = false) {
    const c = this.clock,
      p = this.settings
    if (!keepPanel) this.pop = null
    switch (action) {
      case 'play':
        c.paused = !c.paused
        c.last = performance.now()
        break
      case 'reverse':
        c.reverse()
        if (c.direction < 0) this.discover(2)
        break
      case 'resetTime':
        c.reset()
        this.hint = null
        break
      case 'resetView':
        this.resetView()
        break
      case 'labels':
        if (this.photo) this.photo.labels = !this.photo.labels
        else this.prefsPatch({ labels: p.labels === 'none' ? this.previousLabels : 'none' })
        break
      case 'orbits':
        if (this.photo) this.photo.paths = !this.photo.paths
        else this.prefsPatch({ paths: p.paths === 'none' ? this.previousPaths : 'none' })
        break
      case 'search':
        this.togglePopup('search')
        break
      case 'focus':
        this.focus(this.target)
        break
      case 'follow':
        if (this.camera.mode === 'follow' && this.target === this.camera.target) this.run('free')
        else this.focus(this.target, true)
        break
      case 'free':
        if (this.engine) {
          this.record()
          this.pauseTour()
          this.camera = this.engine.rig.free(this.camera)
          this.local = null
        }
        break
      case 'compare':
        this.openComparison()
        break
      case 'photo':
        if (this.photo) this.takePhoto()
        else this.enterPhoto()
        break
      case 'clean':
        this.clean = !this.clean
        this.dismissWelcome()
        this.pauseTour()
        break
      case 'help':
        this.open('help')
        break
      case 'grand':
        this.startTour(0)
        break
      case 'scale':
        this.prefsPatch({ scale: p.scale === 'relative' ? 'explore' : 'relative' })
        break
      case 'mute':
        this.sound({ muted: this.voice.active ? !this.prefs.muted : false })
        break
      case 'fullscreen':
        if (document.fullscreenElement) document.exitFullscreen().catch(() => this.error('fullscreen'))
        else if (document.fullscreenEnabled)
          document.documentElement.requestFullscreen().catch(() => this.error('fullscreen'))
        else this.error('fullscreen')
    }
    this.update()
    this.emitLive()
  }
  changeTime(t: number) {
    this.pauseTour()
    if (!this.clock.jump(t)) this.error('range')
    else {
      if (this.ruler) this.ruler.pulse = null
      this.update()
      this.emitLive()
    }
  }
  step(delta: number) {
    this.changeTime(this.clock.time + delta * 1000)
  }
  rate(signed: number) {
    if (!this.clock.speed(signed)) return false
    if (signed < 0) this.discover(2)
    this.update()
    this.emitLive()
    return true
  }
  orbit(id: Id) {
    this.pauseTour()
    this.pop = null
    if (!this.clock.observe(id, catalog[id].period || 0)) this.error('range')
    this.update()
  }
  getView(): MemoryView {
    return structuredClone({
      camera: this.camera,
      local: this.local,
      selected: this.selected,
      inspector: this.inspector,
      tab: this.tab,
      expanded: this.expanded,
      revealed: this.revealed,
      hidden: this.hidden,
    })
  }
  record() {
    if (this.photo || this.tour) return
    this.history.push(this.getView())
    if (this.history.length > 24) this.history.shift()
    this.future = []
  }
  private restore(v: MemoryView) {
    Object.assign(this, structuredClone(v))
    this.travel++
    this.pop = null
    this.update()
  }
  navigate(forward = false) {
    this.pauseTour()
    const from = forward ? this.future : this.history,
      to = forward ? this.history : this.future
    const item = from.pop()
    if (item) {
      to.push(this.getView())
      this.restore(item)
    }
  }
  manual = (camera: Camera, start: boolean) => {
    if (start) {
      this.record()
      this.pauseTour()
    }
    const repaint = this.camera.mode !== camera.mode || this.pop || this.welcome
    this.camera = camera
    this.pop = null
    this.dismissWelcome()
    if (repaint) this.update()
  }
  pick = (ids: Id[], fly: boolean, x: number, y: number) => {
    if (this.photo || this.clean) return
    if (this.pop) {
      this.pop = null
      this.update()
      return
    }
    if (ids.length === 0) {
      if (this.welcome) this.dismissWelcome()
      else this.inspector = false
      this.update()
      return
    }
    if (ids.length > 1) {
      this.multi = { ids, x, y }
      this.pop = 'pick'
      this.update()
      return
    }
    this.select(ids[0], fly)
  }
  favorite(id: Id) {
    this.library.favorites = toggle(this.favorites, id)
    this.persist()
    this.update()
  }
  private visit(id: Id) {
    this.library.recent = [id, ...this.library.recent.filter(v => v !== id)].slice(0, 12)
    this.library.visited = unique([id, ...this.library.visited])
    if (catalog[id].kind === 'planet') this.discover(0)
    this.persist()
  }
  private reveal(id: Id) {
    this.hidden = this.hidden.filter(v => v !== id)
    if (!major.includes(id)) this.revealed = unique([...this.revealed, id])
  }
  showObject(id: Id, show: boolean) {
    if (show) this.reveal(id)
    else this.hidden = unique([...this.hidden, id])
    this.update()
  }
  select(id: Id, fly = false, show = true) {
    if (this.ruler?.pick) {
      this.endpoint(this.ruler.pick, id)
      this.pop = null
      this.navigator = false
      this.update()
      return
    }
    this.pauseTour()
    this.record()
    this.pop = null
    this.dismissWelcome()
    this.clean = false
    if (this.tool) this.closeTool(true)
    if (short()) this.navigator = false
    this.selected = id
    this.inspector = show
    this.tab = 'overview'
    this.expanded = false
    this.reveal(id)
    this.visit(id)
    if (!this.tutorialHints.has('selection')) {
      this.hint = 'selection'
      this.tutorialHints.add('selection')
    }
    if (fly) {
      this.local = catalog[id].kind === 'moon' ? host(id) : null
      this.camera = aim(id, position(id, this.clock.time))
      this.travel++
    } else if (this.engine?.rig.moving || (this.camera.mode === 'follow' && id !== this.camera.target)) {
      this.camera = this.engine?.rig.free(this.camera) || this.camera
    }
    this.announcement = this.l.name(id) + ' · ' + this.l.tr('selecionado', 'selected')
    this.interact('select', id)
    this.update()
  }
  focus(id: Id, follow = false) {
    this.pauseTour()
    this.record()
    this.pop = null
    this.dismissWelcome()
    this.selected = id
    this.reveal(id)
    this.local = catalog[id].kind === 'moon' ? host(id) : null
    if (follow && this.camera.target === id && this.camera.mode === 'focus') {
      const rig = this.engine?.rig
      const yaw = rig?.view && !rig.moving ? rig.view.yaw : this.camera.yaw
      this.camera = { ...this.camera, mode: 'follow', yaw, sunYaw: undefined }
    } else this.camera = aim(id, position(id, this.clock.time), follow ? 'follow' : 'focus')
    this.travel++
    this.visit(id)
    if (follow && this.local) this.discover(1)
    this.announcement =
      (follow ? this.l.tr('Seguindo ', 'Following ') : this.l.tr('Foco em ', 'Focused on ')) + this.l.name(id)
    this.update()
  }
  system(id: Id) {
    this.pauseTour()
    this.record()
    const target = host(id)
    if (!children(target).length) {
      this.resetView(false)
      return
    }
    this.local = target
    this.reveal(target)
    this.selected = id
    this.pop = null
    this.inspector = true
    this.tab = 'system'
    this.expanded = false
    this.camera = aim(target, position(target, this.clock.time), 'system')
    if (target === 'uranus') this.camera = { ...this.camera, yaw: 45, pitch: 24 }
    this.travel++
    this.interact('system', target)
    this.update()
  }
  resetView(record = true) {
    if (record) this.record()
    this.pauseTour()
    this.pop = null
    this.local = null
    this.inspector = false
    this.navigator = false
    this.camera = overview()
    this.travel++
    this.hint = null
    this.update()
  }
  preset(type: 'top' | 'low' | 'polar' | 'equator' | 'wide' | 'overview') {
    if (type === 'overview') {
      this.resetView()
      return
    }
    this.pauseTour()
    this.record()
    this.pop = null
    if (type === 'polar' || type === 'equator') {
      this.camera = axisView(this.target, type === 'polar')
      this.reveal(this.target)
      this.local = host(this.target) === this.target ? null : host(this.target)
    } else if (type === 'wide') {
      this.camera = { ...overview(), mode: 'wide', yaw: 0, pitch: 89.99, roll: 0 }
      this.local = null
    } else {
      this.camera = {
        ...this.camera,
        pitch: type === 'top' ? 89.99 : 8,
        roll: type === 'top' ? 0 : -8,
        yaw: type === 'top' ? 0 : this.camera.yaw,
        pan: [0, 0, 0],
        zoom: 1,
      }
    }
    this.travel++
    this.update()
  }
  region(id: Region) {
    if (id === 'oort') {
      this.open('beyond')
      return
    }
    this.resetView()
    this.selected = null
    this.camera = { ...overview(), mode: id, pitch: 43, roll: 0 }
    this.prefsPatch(id === 'belt' ? { asteroids: true } : { kuiper: true, dwarfs: true })
    this.toast(this.l.name(id) + this.l.tr(' · população representativa', ' · representative population'))
  }

  openComparison(pair?: Id[]) {
    if (pair) this.compare = pair
    else if (this.selected && !this.compare.includes(this.selected))
      this.compare = [this.selected, this.selected === 'earth' ? 'mars' : 'earth']
    if (!this.compare.includes(this.reference)) this.reference = this.compare[0]
    this.open('compare')
    this.discover(3)
  }
  setCompare(ids: Id[]) {
    this.compare = unique(ids).slice(0, 4)
    if (!this.compare.includes(this.reference)) this.reference = this.compare[0]
    this.update()
  }
  startRuler(a: Id = this.target, b: Id = a === 'earth' ? 'moon' : 'earth') {
    this.pauseTour()
    this.record()
    this.pop = null
    this.navigator = false
    this.inspector = false
    this.expanded = false
    this.dismissWelcome()
    this.ruler = {
      a,
      b,
      observer: a === 'sun' || b === 'sun' ? 'mars' : 'sun',
      frozen: null,
      pick: null,
      pulse: null,
    }
    this.fitRuler()
  }
  fitRuler() {
    if (!this.ruler) return
    const { a, b } = this.ruler
    this.local = host(a) === host(b) ? host(a) : null
    this.camera = this.local
      ? aim(this.local, position(this.local, this.clock.time), 'system')
      : { ...overview(), pitch: 48, roll: 0, zoom: 0.73 }
    if (['eris', 'haumea', 'makemake', 'pluto'].some(id => id === host(a) || id === host(b)))
      this.camera.zoom = 0.4
    this.travel++
    this.update()
  }
  endpoint(k: 'a' | 'b', id: Id) {
    if (!this.ruler) return
    this.ruler[k] = id
    this.ruler.pick = null
    this.ruler.pulse = null
    this.fitRuler()
  }
  pulseLight() {
    if (!this.ruler || !this.currentMeasure) return
    this.ruler.frozen = this.currentMeasure.time
    this.ruler.pulse = performance.now()
    this.interact('pulse', this.ruler.a + '-' + this.ruler.b)
    this.update()
  }
  takePhoto() {
    if (this.engine) this.capture.snap(this.engine)
  }
  enterPhoto() {
    if (this.photo) return
    this.pauseTour()
    this.dismissWelcome()
    this.pop = null
    this.clean = false
    this.photoPrior = { paused: this.clock.paused, view: this.getView() }
    this.clock.paused = true
    const p = this.settings
    this.photo = {
      aspect: 'auto',
      guides: false,
      exposure: p.exposure,
      bg: p.bg,
      fov: 22,
      labels: false,
      paths: false,
      freeze: true,
      caption: false,
      size: 1,
    }
    this.update()
  }
  exitPhoto() {
    this.capture.dispose()
    this.photo = null
    if (this.photoPrior) {
      this.clock.paused = this.photoPrior.paused
      this.clock.last = performance.now()
      this.restore(this.photoPrior.view)
      this.photoPrior = undefined
    }
    this.update()
  }
  photoPreset(id: Id) {
    this.selected = id
    this.local = null
    this.camera = aim(
      id,
      position(id, this.clock.time),
      'focus',
      id === 'earth' ? 78 : id === 'saturn' ? 46 : 32,
    )
    this.reveal(id)
    this.travel++
    this.update()
  }
  sound(changes: Partial<Prefs>) {
    this.voice.enable()
    this.prefsPatch(changes)
    void this.voice.sync(this.prefs)
    if (this.tour && !this.tour.paused && changes.voice) this.narrate()
  }
  startTour(id: number) {
    if (this.tour) this.exitTour()
    this.closeTool(true)
    this.dismissWelcome()
    this.pop = null
    this.lesson = null
    this.ruler = null
    this.navigator = false
    this.tour = {
      id,
      index: 0,
      elapsed: 0,
      auto: false,
      paused: false,
      previous: this.getView(),
      clock: this.clock.snapshot(),
      visited: [],
      finished: false,
      hover: false,
    }
    this.clock.cancelOrbit()
    this.gotoStop(0)
  }
  gotoStop(index: number, resume = false) {
    const t = this.tour
    if (!t) return
    this.voice.cancel()
    const list = tours[t.id].stops
    this.pop = null
    this.ruler = null
    this.inspector = false
    this.navigator = false
    this.clean = false
    this.expanded = false
    if (index >= list.length) {
      t.finished = true
      t.paused = true
      if (t.visited.length >= Math.min(list.length, Math.max(3, Math.ceil(list.length * 0.7)))) {
        this.library.tours = unique([...this.library.tours, t.id])
        this.persist()
      }
      this.update()
      return
    }
    t.index = clamp(index, 0, list.length - 1)
    t.visited = unique([...t.visited, t.index])
    if (!resume) t.elapsed = 0
    t.paused = false
    t.finished = false
    t.hover = false
    const { id, overlays, side, mode } = list[t.index]
    this.selected = id
    this.hidden = []
    this.revealed = [id]
    this.local = mode === 'system' || catalog[id].kind === 'moon' ? host(id) : null
    this.tourOverrides = {
      scale: 'explore',
      labels: 'major',
      paths: mode === 'overview' || mode === 'belt' ? 'all' : mode === 'system' ? 'system' : 'none',
      axes: false,
      velocity: false,
      tidal: false,
      trail: false,
      plane: false,
      nodes: false,
      apsides: false,
      grid: false,
      asteroids: false,
      dwarfs: false,
      comet: false,
      moons: false,
      ...overlays,
    }
    this.camera =
      mode === 'overview' || mode === 'belt'
        ? { ...overview(), mode }
        : aim(
            this.local && mode === 'system' ? this.local : id,
            position(id, this.clock.time),
            mode || 'follow',
            side,
          )
    this.travel++
    this.narrate()
    this.update()
  }
  narrate() {
    if (this.stop) this.voice.speak(this.prefs, this.l.local(this.stop.text))
  }
  pauseTour() {
    if (this.tour && !this.tour.paused) {
      this.tour.paused = true
      this.voice.cancel()
      this.update()
    }
  }
  resume() {
    if (this.tour) this.gotoStop(this.tour.index, true)
  }
  tourStep(delta: number) {
    if (this.tour) this.gotoStop(this.tour.index + delta)
  }
  exitTour() {
    const t = this.tour
    if (!t) return
    this.voice.cancel()
    this.tour = null
    this.tourOverrides = {}
    this.tourChanges = {}
    this.ruler = null
    this.restore(t.previous)
  }
  deeper() {
    const stop = this.stop,
      t = this.tour
    if (!stop || !t) return
    const { id, action } = stop
    this.pauseTour()
    if (action === 'photo') this.enterPhoto()
    else if (action === 'system') this.system(id)
    else if (action === 'measure') {
      const earth = id === 'moon' || id === 'mars'
      this.startRuler(earth ? 'earth' : 'sun', id === 'sun' ? 'earth' : id)
    } else if (!action || action === 'inspect') this.select(id, true)
    else if (action === 'compare') this.openComparison(id === 'jupiter' ? ['io', 'callisto'] : ['earth', id])
    else {
      if (action === 'missions') this.mission = stop.mission ?? -1
      this.open(action)
    }
  }
  term(id: string, from?: { id: string; y: number }) {
    if (from) this.articleTrail.push(from)
    else this.articleTrail = []
    this.articleScroll = 0
    this.currentTerm = id
    if (this.tool !== 'glossary') this.open('glossary')
    else this.update()
  }
  sceneFile(): SceneFile {
    return {
      version: 1,
      type: 'scene',
      selected: this.selected,
      camera: structuredClone(this.camera),
      time: this.clock.time,
      overlays: overlays(this.settings),
    }
  }
  restoreScene(scene: SceneFile, restoreDate = true, keepRuler = false) {
    this.record()
    if (this.tour) this.exitTour()
    this.dismissWelcome()
    this.closeTool(true)
    this.pop = null
    this.navigator = false
    if (!keepRuler) this.ruler = null
    if (restoreDate) this.changeTime(scene.time)
    this.prefsPatch(scene.overlays)
    this.selected = scene.selected
    this.camera = structuredClone(scene.camera)
    this.travel++
    this.local =
      this.camera.mode === 'system' || catalog[this.camera.target].kind === 'moon'
        ? host(this.camera.target)
        : null
    this.revealed = unique([this.camera.target, ...(this.selected ? [this.selected] : [])])
    this.hidden = []
    this.inspector = !!this.selected && !keepRuler
    this.tab = 'overview'
    this.update()
  }
  edit(type: Entry['type'], original?: Entry, parameters?: Sandbox) {
    this.pop = null
    this.pauseTour()
    const { name, tr, lang } = this.l
    const id = original ? original.id : type === 'note' ? this.selected || this.camera.target : this.selected
    const t = original?.time ?? this.clock.time
    const scene = original?.scene || this.sceneFile()
    const target = id ? name(id) : tr('Sistema Solar', 'Solar System')
    const title =
      original?.title ||
      (type === 'experiment' ? tr('Órbita hipotética', 'Hypothetical orbit') : target) +
        ' · ' +
        calendar(t, lang, this.prefs.date)
    this.editor = {
      type,
      original,
      title,
      initialTitle: title,
      initialId: id,
      id,
      note: original?.note || '',
      scene,
      parameters: parameters || original?.parameters,
      restoreDate: original?.restoreDate ?? true,
    }
    this.update()
  }
  cancelEditor() {
    const e = this.editor
    if (!e) return
    if (
      e.note !== (e.original?.note || '') ||
      e.initialTitle !== e.title ||
      e.initialId !== e.id ||
      e.restoreDate !== (e.original?.restoreDate ?? true)
    ) {
      this.ask(this.l.tr('Descartar as alterações não salvas?', 'Discard unsaved changes?'), () => {
        this.editor = null
      })
    } else this.editor = null
    this.update()
  }
  saveEditor() {
    const e = this.editor
    if (!e) return false
    const item: Entry = {
      type: e.type,
      key: e.original?.key || uid(),
      id: e.id,
      title: e.title.trim(),
      time: e.original?.time ?? e.scene.time,
      scale: e.original?.scale ?? e.scene.overlays.scale,
    }
    if (e.type === 'note') item.note = e.note.trim()
    else if (e.type === 'experiment') item.parameters = e.parameters
    else {
      item.scene = e.scene
      item.restoreDate = e.restoreDate
    }
    if (!recordSchema.safeParse(item).success || (!e.original && this.library.entries.length >= 500))
      return false
    this.library.entries = [item, ...this.library.entries.filter(i => i.key !== item.key)]
    this.collection = item.type
    this.editor = null
    this.persist(true)
    this.update()
    return true
  }
  openEntry(e: Entry) {
    if (e.scene)
      this.restoreScene(e.scene, e.type === 'mark' || e.restoreDate, !!this.ruler && e.type === 'mark')
    else if (e.parameters) {
      this.sample = structuredClone(e.parameters)
      this.open('kepler')
    } else {
      this.closeTool(true)
      this.changeTime(e.time)
      if (e.id) this.select(e.id, true)
    }
  }
  bookmark(dir: number) {
    const sorted = this.library.entries.filter(e => e.type === 'mark').sort((a, b) => dir * (a.time - b.time))
    const item = sorted.find(m => dir * (m.time - this.clock.time) > 1) || sorted[0]
    if (item) this.openEntry(item)
  }
  duplicate(e: Entry) {
    if (this.library.entries.length >= 500) {
      this.error(this.l.tr('Limite de 500 registros.', 'Limit of 500 records.'))
      return
    }
    this.library.entries.unshift({
      ...structuredClone(e),
      title: e.title.slice(0, 78) + this.l.tr(' · cópia', ' · copy'),
      key: uid(),
    })
    this.persist(true)
    this.update()
  }
  ask(title: string, fn: () => void) {
    this.confirm = { title, fn }
    this.update()
  }
  openLibrary(collection: Collection = 'view') {
    this.collection = collection
    this.open('library')
  }
  previewImport(text: string) {
    try {
      this.pendingImport = decodeImport(text)
      this.update()
      return true
    } catch {
      this.pendingImport = null
      this.error('import')
      return false
    }
  }
  acceptImport() {
    const data = this.pendingImport
    this.pendingImport = null
    if (!data) return
    if (data.type === 'scene') this.restoreScene(data)
    else {
      if (this.tour) this.exitTour()
      this.library = data
      this.storage = ''
      this.persist(true)
      this.applyLanguage()
      this.welcome = data.welcome
      this.voice.dispose()
      this.voice = new Sound(this.update)
      this.update()
    }
  }
  clearAll() {
    this.ask(
      this.l.tr(
        'Apagar preferências, favoritos, progresso e todas as anotações deste navegador?',
        'Delete preferences, favorites, progress and all entries from this browser?',
      ),
      () => {
        if (this.tour) this.exitTour()
        this.library = emptyLibrary()
        this.welcome = true
        this.storage = ''
        this.measures = []
        this.lesson = null
        this.applyLanguage()
        this.voice.dispose()
        this.voice = new Sound(this.update)
        try {
          localStorage.removeItem(KEY)
        } catch {
          this.storage = 'session'
        }
        this.update()
      },
    )
  }

  startLesson(id: number, sequence = false) {
    if (this.tour) this.exitTour()
    this.lesson = null
    this.dismissWelcome()
    this.closeTool(true)
    this.resetView()
    this.ruler = null
    const target: Id[] = [
      'sun',
      'mars',
      'venus',
      'moon',
      'mercury',
      'earth',
      'saturn',
      'europa',
      'moon',
      'earth',
      'sun',
      'pluto',
    ]
    this.select(target[id], id !== 0 && id !== 4 && id !== 10, false)
    this.lesson = { id, stage: 0, ok: false, error: false, hint: false, sequence }
    if (sequence) {
      this.library.sequence = id
      this.persist()
    }
    this.update()
  }
  lessonAction() {
    const q = this.lesson
    if (!q) return
    switch (q.id) {
      case 0:
      case 7:
        this.togglePopup('search')
        break
      case 1:
        this.openComparison(['earth', 'mars'])
        break
      case 2:
        this.select('venus', true)
        this.tab = 'data'
        this.update()
        break
      case 3:
        this.open('phases')
        break
      case 4:
        this.orbit('mercury')
        break
      case 5:
        this.open('seasons')
        break
      case 6:
        this.focus('saturn')
        this.interact('inspect', 'saturn')
        break
      case 8:
        this.sample = { ...baseline }
        this.open('kepler')
        break
      case 9:
        this.startRuler('earth', 'moon')
        break
      case 10:
        this.open('scale')
        break
      case 11:
        this.select('pluto', true)
        this.tab = 'sources'
        this.update()
    }
  }
  guess(choice: number) {
    const q = this.lesson
    if (!q) return
    const correct = [-1, 0, 1, -1, -1, -1, 1, -1, -1, -1, -1, 0][q.id]
    q.choice = choice
    q.error = choice !== correct
    if (!q.error) {
      if (q.id === 1) q.stage = 1
      else this.solve()
    }
    this.update()
  }
  interact(event: string, value: string) {
    const q = this.lesson
    if (!q || q.ok) return
    const key = event + '/' + value
    if (q.id === 0 || q.id === 7) {
      if (event === 'select') {
        if (value === (q.id === 0 ? 'earth' : 'jupiter')) this.solve()
        else q.error = true
      }
    }
    if (
      key ===
      [
        '',
        'ratio/earth',
        'data/venus',
        'phase/full',
        '',
        'tilt/zero',
        'inspect/saturn',
        '',
        'gravity/moon',
        'pulse/earth-moon',
        'scale/sun',
        'sources/pluto',
      ][q.id]
    ) {
      if ([2, 6, 11].includes(q.id)) q.stage = 1
      else if (q.id !== 1 || q.stage === 1) this.solve()
      this.update()
    }
  }
  solve() {
    const q = this.lesson
    if (!q) return
    q.ok = true
    q.error = false
    this.library.activities = unique([...this.library.activities, q.id])
    if (q.sequence) this.library.sequence = q.id === 11 ? null : q.id + 1
    this.persist()
    this.update()
  }
}
export const app = new Observatory()
