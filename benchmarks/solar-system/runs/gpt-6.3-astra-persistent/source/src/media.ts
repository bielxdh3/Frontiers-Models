import type { Engine } from './scene/engine'
import type { Prefs, Shot } from './state'

export function download(url: string, filename: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
}
export function saveText(text: string, name: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  download(url, name)
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function csv(table: (string | number)[][]) {
  return (
    '\ufeff' +
    table.map(row => row.map(v => '"' + String(v).replaceAll('"', '""') + '"').join(';')).join('\r\n')
  )
}
export const canSpeak = () =>
  typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined'
export const hasAudio = () => typeof AudioContext !== 'undefined'
export const supportsVideo = () =>
  typeof MediaRecorder !== 'undefined' &&
  typeof HTMLCanvasElement.prototype.captureStream === 'function' &&
  MediaRecorder.isTypeSupported?.('video/webm')
export class Sound {
  private context?: AudioContext
  private drones: OscillatorNode[] = []
  private gain?: GainNode
  private ready = false
  private seq = 0
  failed = false
  speechFailed = false
  constructor(private update: () => void) {}
  get active() {
    return this.ready
  }
  enable() {
    this.ready = true
    this.failed = false
    this.speechFailed = false
  }
  async sync(p: Prefs) {
    if (p.muted || !p.voice) this.cancel()
    if (p.muted || !this.ready || document.hidden || (!p.ambient && !p.feedback)) {
      if (this.context?.state === 'running') await this.context.suspend().catch(() => {})
      return
    }
    try {
      if (!hasAudio()) throw Error()
      const ctx = (this.context ??= new AudioContext())
      if (!this.gain) {
        const gain = (this.gain = ctx.createGain())
        gain.gain.value = 0
        gain.connect(ctx.destination)
        for (const f of [73.416, 110.12, 146.83, 147.13, 219.96]) {
          const o = ctx.createOscillator()
          o.frequency.value = f
          o.connect(gain)
          o.start()
          this.drones.push(o)
        }
      }
      if (ctx.state === 'suspended') await ctx.resume()
      if (ctx.state !== 'running') throw Error()
      this.gain.gain.setTargetAtTime(p.ambient ? 0.014 : 0, ctx.currentTime, 0.28)
    } catch {
      this.failed = true
      this.ready = false
      this.update()
    }
  }
  click(p: Prefs) {
    if (!this.ready || !p.feedback || p.muted || this.context?.state !== 'running') return
    const ctx = this.context,
      o = ctx.createOscillator(),
      g = ctx.createGain()
    o.connect(g)
    g.connect(ctx.destination)
    o.frequency.value = 492
    g.gain.value = 0.027
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.085)
    o.start()
    o.stop(ctx.currentTime + 0.1)
    o.onended = () => {
      o.disconnect()
      g.disconnect()
    }
  }
  speak(p: Prefs, text: string) {
    this.cancel()
    if (!this.ready || p.muted || !p.voice || !canSpeak() || document.hidden) return
    const token = this.seq
    try {
      const u = new SpeechSynthesisUtterance(text)
      u.lang = p.lang === 'pt' ? 'pt-BR' : 'en-US'
      u.rate = 0.98
      u.volume = 0.85
      u.onerror = e => {
        if (this.seq === token && !['interrupted', 'canceled'].includes(e.error)) {
          this.speechFailed = true
          this.update()
        }
      }
      speechSynthesis.speak(u)
    } catch {
      this.speechFailed = true
      this.update()
    }
  }
  cancel() {
    this.seq++
    if (canSpeak()) speechSynthesis.cancel()
  }
  dispose() {
    this.cancel()
    this.drones.forEach(d => d.stop())
    this.context?.close().catch(() => {})
  }
}
export class Capture {
  shot: Shot | null = null
  busy = false
  private token = 0
  private recording?: { canvas: HTMLCanvasElement; recorder: MediaRecorder; start: number; last: number }
  get recordingNow() {
    return !!this.recording
  }
  get elapsed() {
    return this.recording ? (performance.now() - this.recording.start) / 1000 : 0
  }
  constructor(
    private update: () => void,
    private fail: () => void,
  ) {}
  private accept(blob: Blob | null, c: HTMLCanvasElement, token: number, video = false) {
    if (token !== this.token) return
    this.busy = false
    if (blob?.size) {
      this.clear()
      this.shot = { url: URL.createObjectURL(blob), width: c.width, height: c.height, video }
    } else this.fail()
    this.update()
  }
  snap(engine: Engine) {
    if (this.busy || this.recording) return
    const token = ++this.token
    try {
      this.busy = true
      this.update()
      const c = engine.capture(engine.app.photo?.size)
      c.toBlob(blob => this.accept(blob, c, token), 'image/png')
    } catch {
      this.busy = false
      this.fail()
    }
  }
  record(engine: Engine) {
    if (!supportsVideo() || this.busy || this.recording) return
    const token = ++this.token
    let stream: MediaStream | undefined
    try {
      const canvas = engine.capture()
      stream = canvas.captureStream(24)
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm', videoBitsPerSecond: 5500000 })
      const chunks: Blob[] = []
      recorder.ondataavailable = e => {
        if (e.data.size) chunks.push(e.data)
      }
      recorder.onerror = () => {
        this.stop()
        this.fail()
      }
      recorder.onstop = () => {
        stream!.getTracks().forEach(track => track.stop())
        this.accept(new Blob(chunks, { type: 'video/webm' }), canvas, token, true)
      }
      recorder.start(500)
      this.recording = { canvas, recorder, start: performance.now(), last: 0 }
      this.update()
    } catch {
      stream?.getTracks().forEach(t => t.stop())
      this.fail()
    }
  }
  frame(engine: Engine, now: number) {
    const r = this.recording
    if (!r) return
    if (now - r.start >= 15000) {
      this.stop()
      return
    }
    if (now - r.last < 1000 / 24) return
    try {
      r.last = now
      engine.capture(1, r.canvas)
    } catch {
      this.stop()
      this.fail()
    }
  }
  stop() {
    if (!this.recording) return
    const { recorder } = this.recording
    this.recording = undefined
    if (recorder.state !== 'inactive') {
      this.busy = true
      recorder.stop()
    }
    this.update()
  }
  clear() {
    if (this.shot) URL.revokeObjectURL(this.shot.url)
    this.shot = null
  }
  dispose() {
    this.token++
    this.stop()
    this.busy = false
    this.clear()
  }
}
