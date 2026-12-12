import { DAY, MAX, MIN } from './catalog'
import { clamp } from './orbit'

export const START = Date.UTC(2030, 7, 1, 12)
export const INITIAL_RATE = 1000
export const rates = [1, 10, 100, 1000, 3600, DAY, 7 * DAY, 30 * DAY]
export const MAX_RATE = DAY * 365.25
export function parseRate(value: string) {
  const clean = value.trim().replace(',', '.')
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(clean)) return null
  const n = Number(clean)
  return Number.isFinite(n) && Math.abs(n) <= MAX_RATE && (n === 0 || Math.abs(n) >= 0.01) ? n : null
}
// Shift the window at a validity boundary so the requested span is preserved.
export function timelineWindow(center: number, spanDays: number) {
  if (!Number.isFinite(center) || !(spanDays > 0) || !Number.isFinite(spanDays))
    throw RangeError('Invalid timeline window')
  const length = Math.min(MAX - MIN, spanDays * DAY * 1000)
  const lo = clamp(Math.round((center - length / 2) / 1000) * 1000, MIN, MAX - length)
  return { lo, hi: lo + length }
}
export type ClockState = { time: number; rate: number; direction: 1 | -1; paused: boolean }
export class Clock implements ClockState {
  time = START
  rate = INITIAL_RATE
  direction: 1 | -1 = 1
  paused = false
  last?: number
  suspended = false
  seq = 0
  orbit?: { from: number; to: number; before: ClockState; id: string }
  boundary = false
  tick(now: number) {
    const ms = clamp(now - (this.last ?? now), 0, 500)
    this.last = now
    if (this.paused || this.suspended) return
    const target = this.time + ms * this.rate * this.direction
    if (this.orbit && (target - this.orbit.to) * this.direction >= 0) {
      const done = this.orbit
      this.cancelOrbit()
      this.paused = true
      this.time = done.to
      return done.id
    }
    this.time = clamp(target, MIN, MAX)
    if (target <= MIN || target >= MAX) {
      this.paused = true
      this.boundary = true
      this.cancelOrbit()
    }
  }
  snapshot(): ClockState {
    return { time: this.time, rate: this.rate, direction: this.direction, paused: this.paused }
  }
  visibility(hidden: boolean, now: number) {
    this.suspended = hidden
    this.last = now
  }
  cancelOrbit() {
    if (this.orbit) {
      const { rate, direction } = this.orbit.before
      this.rate = rate
      this.direction = direction
      this.orbit = undefined
    }
  }
  speed(signed: number) {
    if (!Number.isFinite(signed) || Math.abs(signed) > MAX_RATE || (signed !== 0 && Math.abs(signed) < 0.01))
      return false
    this.cancelOrbit()
    if (signed === 0) this.paused = true
    else {
      this.rate = Math.abs(signed)
      this.direction = signed < 0 ? -1 : 1
    }
    this.boundary = false
    return true
  }
  reverse() {
    this.cancelOrbit()
    this.direction = this.direction === 1 ? -1 : 1
    this.boundary = false
  }
  jump(t: number, pause = true) {
    if (!Number.isFinite(t) || t < MIN || t > MAX) return false
    this.cancelOrbit()
    this.time = t
    this.paused = pause
    this.seq++
    this.boundary = false
    this.last = undefined
    return true
  }
  step(seconds: number) {
    return this.jump(this.time + seconds * 1000)
  }
  restore(s: ClockState) {
    this.jump(s.time, s.paused)
    this.speed(s.rate * s.direction)
  }
  reset() {
    this.restore({ time: START, rate: INITIAL_RATE, direction: 1, paused: false })
  }
  observe(id: string, periodDays: number) {
    const delta = periodDays * DAY
    if (!(delta > 0) || this.time + delta * 1000 > MAX) return false
    this.cancelOrbit()
    this.orbit = { from: this.time, to: this.time + delta * 1000, before: this.snapshot(), id }
    this.paused = false
    this.direction = 1
    this.rate = Math.min(MAX_RATE, delta / 12)
    return true
  }
}
