import type { Quality } from './world'

// Sample actual available frames before the low-power render cap. Sustained
// pressure steps down sooner than recovery can step up. Idle gaps are ignored.
export class AdaptiveQuality {
  private elapsed = 0
  private count = 0
  private pressure = 0
  private headroom = 0
  constructor(public current: Quality) {}
  reset() {
    this.elapsed = 0
    this.count = 0
    this.pressure = 0
    this.headroom = 0
  }
  sample(ms: number, compact: boolean) {
    const before = this.current
    if (ms <= 0 || ms > 250) return false
    this.elapsed += ms
    this.count++
    if (this.elapsed < 2000) return false
    const fps = (1000 * this.count) / this.elapsed
    this.count = 0
    this.elapsed = 0
    this.pressure = fps < 27 ? this.pressure + 1 : 0
    this.headroom = fps > 52 ? this.headroom + 1 : 0
    if (this.pressure >= 2) {
      this.current = before === 'high' ? 'medium' : 'low'
      this.reset()
    } else if (this.headroom >= 4) {
      this.current = before === 'low' ? 'medium' : compact ? 'medium' : 'high'
      this.reset()
    }
    return this.current !== before
  }
}
