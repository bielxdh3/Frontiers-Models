import { Belt } from './belt.js'
import { Camera } from './view.js'
import { Renderer } from './renderer.js'
import { tr, solar } from './catalog.js'
import { Solver, anchors } from './matter.js'
import { advance, clamp, smooth, mix, DAY } from './math.js'
import { Interface, $, notice } from './ui.js'

import { Sandbox, matterActions } from './simulation.js'
import { gestures } from './input.js'
class Game extends Sandbox {
  constructor() {
    super()
    this.cam = new Camera()
    this.bodies = solar()
    this.time = 0
    this.elapsed = 0
    this.paused = false
    this.debug = false
    this.belt = true
    this.rate = this.requested = 600
    this.history = []
    this.fps = 60
    this.pending = []
    this.manualRate = false
    this.selected = 0
    this.ui = new Interface(this)
    this.controls()
  }
  find(key) {
    return this.bodies.find((b) => b.key === key)
  }
  select(key) {
    this.selected = key
    this.ui.info()
    if (this.box) this.ui.panel()
  }
  toggle() {
    this.paused = !this.paused
    this.sculpt = 0
  }
  run(fn) {
    if (this.busy) this.pending.push(fn)
    else fn()
  }
  skip() {
    this.cinematic = false
    this.cam.home(this.bodies, true)
    this.cam.layout(this.bodies)
  }
  controls() {
    const canvas = document.querySelector('canvas'),
      c = this.cam
    const skip = (e) => {
      if (c.intro !== null || this.cinematic) {
        this.skip()
        e.preventDefault()
        e.stopImmediatePropagation()
        return true
      }
    }
    addEventListener('keydown', (e) => {
      if (skip(e) || e.repeat) return
      const key = e.key.toLowerCase()
      if (key === 'escape') {
        c.stop()
        $('scenarios').hidden = true
        if (this.box) this.run(() => this.tool('hand'))
      }
      if (key === 'home') {
        c.home(this.bodies)
        this.select(0)
      }
      if (key === ' ') {
        e.preventDefault()
        this.toggle()
      }
      if (key === 'h') this.hidden = !this.hidden
      if (key === 'p' && this.box) this.debug = !this.debug
      if (['w', 'a', 's', 'd', 'q', 'e', 'shift'].includes(key)) c.keys.add(key)
    })
    addEventListener('keyup', (e) => c.keys.delete(e.key.toLowerCase()))
    addEventListener('blur', () => c.keys.clear())
    addEventListener('contextmenu', (e) => e.preventDefault())
    addEventListener(
      'wheel',
      (e) => {
        if (e.target.closest('select')) return
        e.preventDefault()
        c.zoom(e.deltaY)
      },
      { passive: false },
    )
    addEventListener('pointerdown', (e) => {
      if (skip(e)) return
      if (e.button !== 2 && e.target !== canvas && e.target.closest('#handle') === null) return
      e.preventDefault()
      $('scenarios').hidden = true
      canvas.setPointerCapture(e.pointerId)
      this.run(() => this.press(e))
    })
    addEventListener('pointermove', (e) => this.run(() => this.move(e)))
    addEventListener('pointerup', (e) => this.run(() => this.release(e)))
    addEventListener('pointercancel', () => {
      this.gesture = null
    })
  }
  hit(x, y) {
    return this.bodies
      .filter((b) => b.visible && Math.hypot(x - b.sx, y - b.sy) < Math.max(17, b.px * 1.055))
      .sort((a, b) => a.depth - b.depth)[0]
  }
  async frame(dt) {
    this.elapsed += dt
    this.realDt = dt
    const c = this.cam
    c.scale = mix(c.scale, +c.trueScale, 1 - Math.exp(-dt * 7))
    if (Math.abs(c.scale - Number(c.trueScale)) < 0.0002) c.scale = +c.trueScale
    if (c.intro !== null) this.cinematic = true
    c.update(dt, this.bodies)
    if (c.intro === null && !c.flight) this.cinematic = false
    if (!this.past && !this.explicit)
      this.requested = mix(600, DAY * 2, smooth(Math.log(c.span / 5e6) / Math.log(400)))
    this.rate = this.requested
    let step = this.paused ? 0 : dt * this.rate
    if (this.box) {
      step = await this.simulate(dt)
      if (!this.past) {
        this.time += step
        await this.beltSolver.step(this.rocks, this.bodies, step, this.gravity)
      }
      this.record()
    } else if (step) {
      let n = Math.ceil(step / 720)
      for (let k = 0; k < n; k++) advance(this.bodies, step / n, 1)
      this.time += step
    }
    if (this.box && !this.past) this.rings(step)
    if (c.lock) {
      const b = this.find(c.lock)
      if (b) c.center = b.p
    }
    c.layout(this.bodies)
    this.renderer.draw(this)
    this.ui.update()
    return step
  }
  start() {
    let then = performance.now(),
      frames = 0,
      sim = 0,
      last = then
    const refresh = async (now) => {
      if (this.lost) return
      let dt = clamp((now - then) * 0.001, 0.001, 0.08)
      then = now
      try {
        this.busy = true
        sim += await this.frame(dt)
        this.busy = false
        frames++
        if (now - last >= 500) {
          this.fps = (frames * 1000) / (now - last)
          this.measured = (sim * 1000) / (now - last)
          frames = sim = 0
          last = now
        }
        for (const cb of this.pending.splice(0)) cb()
      } catch (err) {
        this.busy = false
        console.error(err)
        this.paused = true
        notice(tr('Simulation paused', 'Simulação pausada'))
      }
      if (!this.lost) requestAnimationFrame(refresh)
    }
    requestAnimationFrame(refresh)
  }
}
function progress(v, task) {
  $('gauge').firstChild.style.width = v * 100 + '%'
  $('loader').querySelector('p').textContent = task + '   ·   ' + Math.floor(v * 100) + '%'
}
Object.assign(Game.prototype, gestures, matterActions)
async function boot(game) {
  $('loader').hidden = false
  progress(0.01, tr('Connecting to WebGPU', 'Conectando à GPU'))
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })
  if (!adapter) throw Error('WebGPU')
  const device = await adapter.requestDevice()
  device.addEventListener('uncapturederror', (e) => console.error(e.error.message))
  const g = game || new Game()
  device.lost.then((info) => {
    if (!g.lost) {
      g.lost = true
      g.busy = false
      g.gesture = null
      g.pending = []
      g.cam.keys.clear()
      setTimeout(() => boot(g).catch(fail), 400)
    }
  })
  g.solver = await new Solver(device).init()
  g.beltSolver = await new Belt().init(device)
  for (let [i, n] of [24, 20, 14, 10, 8].entries()) {
    progress(0.04 + i * 0.031, tr('Settling planetary interiors', 'Equilibrando o interior dos planetas'))
    await g.solver.prep(n)
  }
  g.renderer = new Renderer(device, document.querySelector('canvas'))
  await g.renderer.init(
    (t) =>
      progress(
        0.2 + t * 0.8,
        t < 0.18 ? tr('Preparing light', 'Preparando a luz') : tr('Loading worlds', 'Carregando mundos'),
      ),
    anchors(g.solver.seeds),
  )
  await document.fonts.ready
  g.lost = false
  $('loader').hidden = true
  g.start()
}
function fail(err) {
  console.error(err)
  $('gauge').hidden = true
  if (err.message !== 'WebGPU') {
    $('loader').querySelector('p').textContent = tr(
      'The graphics resources could not be loaded. Check the site files and WebGPU support, then reload.',
      'Não foi possível carregar os recursos gráficos. Confira os arquivos e o suporte a WebGPU e recarregue.',
    )
    return
  }
  $('loader').querySelector('p').textContent = tr(
    'Orbitarium requires WebGPU. Open this page on localhost or HTTPS in a desktop browser with hardware acceleration enabled.',
    'O Orbitarium requer WebGPU. Abra esta página em localhost ou HTTPS em um navegador de computador com aceleração de hardware ativada.',
  )
}
boot().catch(fail)
