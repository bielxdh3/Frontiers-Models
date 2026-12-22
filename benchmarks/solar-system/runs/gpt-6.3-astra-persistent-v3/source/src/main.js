import { Sandbox } from './sandbox.js'
import { Gravity } from './grains.js'
import { Fluid } from './fluid.js'
import { device } from './gpu.js'
import { Renderer } from './render.js'
import { Camera } from './camera.js'
import { solarSystem, observe } from './catalog.js'
import { clamp, DAY, mix } from './math.js'
import { $, UI, listen } from './ui.js'
import { t } from './i18n.js'
import { Solver, settle } from './matter.js'

const load = $('loading')
const message = load.querySelector('.status span')
function progress(n, text) {
  load.querySelector('i').style.width = n + '%'
  load.querySelector('output').textContent = Math.round(n) + '%'
  message.textContent = text
}
function failure(reason) {
  load.className = 'error'
  load.hidden = false
  message.textContent = reason
  const b = $('retry')
  b.hidden = false
  b.textContent = t('Try again', 'Tentar novamente')
  b.onclick = () => location.reload()
}
class Orbitarium {
  constructor() {
    this.cam = new Camera()
    this.world = solarSystem()
    this.paused = false
    this.sandbox = false
    this.chosen = null
    this.rate = this.displayRate = 600
    this.ui = new UI(this)
    this.drag = null
    this.fps = 60
    this.templates = {}
    this.lastSpeed = 0
    this.frames = 0
    this.elapsed = 0
    this.inputs = []
    this.stepping = false
  }
  async load() {
    progress(1, t('Connecting to the GPU', 'Conectando à GPU'))
    const g = (this.g = await device())
    g.addEventListener('uncapturederror', (e) => console.error(e.error.message))
    g.lost.then(async () => {
      if (g !== this.g || !document.defaultView) return
      if (this.recovering) {
        failure(
          t(
            'Graphics could not be restored. Reload to try again.',
            'Não foi possível restaurar os gráficos. Recarregue para tentar de novo.',
          ),
        )
        return
      }
      this.recovering = true
      this.lost = true
      load.className = ''
      load.hidden = false
      progress(0, t('Restoring the scene', 'Restaurando a cena'))
      try {
        await this.load()
        this.recovering = false
        this.lost = false
        this.last = performance.now()
        requestAnimationFrame(this.frame)
      } catch {
        failure(
          t(
            'The graphics device disconnected. Reconnect it to continue.',
            'A GPU foi desconectada. Reconecte para continuar.',
          ),
        )
      }
    })
    progress(5, t('Preparing the sky', 'Preparando o céu'))
    this.renderer = await new Renderer(g, $('space')).init((f) =>
      progress(5 + 62 * f, t('Loading planetary maps', 'Carregando mapas planetários')),
    )
    progress(70, t('Preparing particle physics', 'Preparando a física de partículas'))
    this.grains = await new Gravity(g).init()
    this.renderer.effects = await new Fluid(this.renderer).init()
    this.solver = await new Solver(g).init()
    for (const [i, res] of [4, 6, 8, 11, 15].entries()) {
      this.templates[res] = await settle(this.solver, res)
      progress(73 + (i + 1) * 5, t('Settling planetary interiors', 'Estabilizando o interior dos planetas'))
    }
    this.cam.update(0, this.world, this.renderer.width, this.renderer.height, this.sandbox)
    this.renderer.draw(this.cam, this.world, { seconds: 0 })
    await g.queue.onSubmittedWorkDone()
    progress(100, t('Ready', 'Tudo pronto'))
    load.classList.add('ready')
    setTimeout(() => {
      if (load.classList.contains('ready')) load.hidden = true
    }, 500)
  }
  input(callback) {
    if (this.stepping) this.inputs.push(callback)
    else callback()
  }
  flush() {
    this.stepping = false
    const q = this.inputs.splice(0)
    for (const fn of q) fn()
  }
  fly(b) {
    this.cam.fly(b, this.world)
    this.ui.showInfo(b)
    if (this.sandbox) {
      this.box.select(b)
      this.box.attention = null
      this.cam.manual = true
    }
  }
  command(id) {
    if (this.stepping && !['clear', 'restart', 'leave'].includes(id))
      return this.input(() => this.command(id))
    if (['clear', 'restart', 'leave'].includes(id)) this.inputs.length = 0
    if (id === 'home') {
      this.cam.fly(null, this.world)
      // An explicit return to overview takes priority over auto-framing the impact.
      if (this.sandbox) this.cam.manual = true
      this.ui.showInfo(null)
    } else if (id === 'explore' || id === 'true') this.cam.scale(id === 'true', this.world)
    else if (id === 'sandbox') this.enter()
    else if (this.sandbox) this.box.command(id)
  }
  chooseSpeed(v) {
    this.chosen = this.rate = this.displayRate = v
    if (this.sandbox) this.box.speedChosen()
  }
  toggle() {
    if (this.sandbox && this.box.play()) return
    this.paused = !this.paused
  }
  enter() {
    if (!this.sandbox) this.box = new Sandbox(this)
  }
  hook() {
    const canvas = $('space'),
      cam = this.cam
    let lastPointer = null
    const position = (e) => [(e.clientX * cam.width) / innerWidth, (e.clientY * cam.height) / innerHeight]
    listen(document, 'contextmenu', (e) => e.preventDefault())
    listen(window, 'keydown', (e) => {
      if (cam.opening) {
        cam.skip()
        e.preventDefault()
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code === 'Space') {
        e.preventDefault()
        if (!e.repeat) this.toggle()
        return
      }
      if (e.target.tagName === 'SELECT') return
      if (e.code === 'KeyH') {
        this.ui.hidden = !this.ui.hidden
        return
      }
      if (e.code === 'Escape') {
        cam.cancel()
        if (this.sandbox) this.box.escape()
        else this.ui.showInfo(null)
        return
      }
      if (e.code === 'Home' && e.target.tagName !== 'INPUT') {
        e.preventDefault()
        this.command('home')
        return
      }
      if (e.code === 'KeyP' && this.sandbox && !e.repeat) {
        this.box.debug = !this.box.debug
        return
      }
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyQ', 'ShiftLeft'].includes(e.code)) {
        cam.keys.add(e.code)
        if (!e.code.startsWith('Shift')) {
          cam.startFree()
          this.ui.showInfo(null)
        }
      }
    })
    listen(window, 'keyup', (e) => cam.keys.delete(e.code))
    listen(window, 'blur', () => {
      cam.keys.clear()
      this.drag = null
      this.box?.cancelInput()
    })
    listen(
      document,
      'wheel',
      (e) => {
        if (e.target.closest('#panel, #presets')) return
        e.preventDefault()
        if (cam.opening) cam.skip()
        cam.zoom(e.deltaY * (e.deltaMode === 1 ? 20 : 1))
      },
      { passive: false },
    )
    listen(document, 'pointerdown', (e) => {
      if (cam.opening) {
        cam.skip()
        return
      }
      if (e.target !== canvas && !(e.button === 2 && e.target.closest('.name'))) return
      const [x, y] = position(e),
        f = cam.pick(x, y)
      canvas.setPointerCapture(e.pointerId)
      const right = e.button !== 0
      const turn = right || !this.sandbox || this.box?.cameraDrag(f, x, y)
      this.drag = { x, y, sx: x, sy: y, f, right, turn, moved: false }
      if (!turn)
        this.input(() => {
          if (this.sandbox) this.box.down(x, y, f, e)
        })
    })
    listen(document, 'pointermove', (e) => {
      const [x, y] = position(e),
        d = this.drag
      if (!d) {
        if (lastPointer && cam.free && cam.keys.size && e.target === canvas)
          cam.orbit((lastPointer[0] - x) * 0.00165, (y - lastPointer[1]) * 0.00165)
        lastPointer = [x, y]
        if (this.sandbox) this.box.hover(x, y, e)
        else if (e.target === canvas) canvas.style.cursor = cam.pick(x, y) ? 'pointer' : 'grab'
        return
      }
      const dx = x - d.x,
        dy = y - d.y
      d.x = x
      d.y = y
      d.moved ||= Math.hypot(d.sx - x, d.sy - y) > 4
      if (d.turn && d.moved) {
        canvas.style.cursor = 'grabbing'
        const speed = 3.27 / cam.height
        cam.orbit(-dx * speed, dy * speed)
      } else if (!d.turn) {
        const moved = d.moved
        this.input(() => this.box?.move(x, y, e, moved))
      }
    })
    const release = (e) => {
      const d = this.drag
      if (!d) return
      this.drag = null
      canvas.style.cursor = ''
      const [x, y] = position(e)
      if (e.type === 'pointercancel') {
        this.box?.cancelInput()
        return
      }
      if (!d.turn) {
        this.input(() => this.box?.up(x, y, e, d.moved))
        return
      }
      if (!d.moved && !d.right && !this.sandbox) {
        if (d.f) this.fly(d.f.body)
        else {
          const frame = cam.byId.get(cam.focus)
          if (frame?.body.rings.length && cam.ringFlight(frame, x, y)) return
          this.ui.showInfo(null)
        }
      }
    }
    listen(document, 'pointerup', release)
    listen(document, 'pointercancel', release)
    listen(canvas, 'dblclick', (e) => {
      if (this.sandbox && this.box.tool === 'hand') {
        const f = cam.pick(...position(e))
        if (f) this.fly(f.body)
      }
    })
  }
  frame = async (now) => {
    if (this.lost) return
    try {
      const raw = (now - this.last) / 1000
      const dt = clamp(raw, 0.001, 0.075)
      this.last = now
      const r = this.renderer,
        c = this.cam
      r.resize()
      let seconds = 0
      if (!this.sandbox) {
        this.rate = this.chosen ?? Math.exp(mix(Math.log(600), Math.log(DAY), c.wide))
        if (!this.paused) {
          seconds = this.rate * dt
          this.world.time += seconds
          observe(this.world)
        }
        this.displayRate = this.rate
      } else {
        this.stepping = true
        try {
          seconds = await this.box.advance(dt)
        } finally {
          this.flush()
        }
      }
      this.elapsed += Math.min(0.75, raw)
      this.frames++
      this.lastSpeed += seconds
      if (this.elapsed >= 0.42) {
        this.fps = this.frames / this.elapsed
        if (this.sandbox && !this.paused && this.lastSpeed > 0)
          this.displayRate = this.lastSpeed / this.elapsed
        this.frames = this.elapsed = this.lastSpeed = 0
      }
      c.update(dt, this.world, r.width, r.height, this.sandbox)
      this.ui.sync()
      const opts = this.sandbox ? this.box.present(dt) : {}
      r.draw(c, this.world, { seconds, ...opts })
      requestAnimationFrame(this.frame)
    } catch (e) {
      if (this.lost) return
      console.error(e)
      failure(
        t(
          'The scene could not continue. Reload to start again.',
          'Não foi possível continuar. Recarregue para começar de novo.',
        ),
      )
    }
  }
}
async function run() {
  document.body.classList.add('loaded')
  const app = new Orbitarium()
  try {
    await app.load()
  } catch (e) {
    console.error(e)
    failure(
      e.message === 'WebGPU'
        ? t(
            'Orbitarium needs WebGPU. Open it in a current desktop browser with hardware acceleration enabled.',
            'O Orbitarium precisa de WebGPU. Use um navegador de computador atualizado com aceleração de hardware ativada.',
          )
        : t(
            'Could not prepare the graphics. Check the local files and reload.',
            'Não foi possível preparar os gráficos. Confira os arquivos locais e recarregue.',
          ),
    )
    return
  }
  app.hook()
  app.last = performance.now()
  requestAnimationFrame(app.frame)
}
run()
