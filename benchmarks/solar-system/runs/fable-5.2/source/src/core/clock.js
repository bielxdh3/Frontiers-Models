// The single authoritative simulation clock.
// rate = simulated seconds per real second (1 = real time). Pause, direction and magnitude are
// three independent pieces of state: pausing never changes the chosen speed, and reversing never
// changes the magnitude. Real elapsed time comes from the caller (performance.now deltas).
import { TIME_RANGE, DAY_S, WEEK_S, MONTH30_S, JULIAN_YEAR_S, tierOfMs } from './units.js';

export const RATE_PRESETS = Object.freeze([
  { id: 'x1', rate: 1 }, { id: 'x10', rate: 10 }, { id: 'x100', rate: 100 }, { id: 'x1000', rate: 1000 },
  { id: 'hour', rate: 3600 }, { id: 'day', rate: DAY_S }, { id: 'week', rate: WEEK_S }, { id: 'month', rate: MONTH30_S },
  { id: 'year', rate: JULIAN_YEAR_S },
]);
export const RATE_MIN = 1;
export const RATE_MAX = 10 * JULIAN_YEAR_S;   // 10 Julian years per second
export const DEFAULT_RATE = DAY_S;            // 1 day of simulation per real second = 86,400x
export const MAX_FRAME_MS = 250;              // longest real interval integrated in one step

/** Logarithmic slider mapping: position in [0,1] <-> rate in [RATE_MIN, RATE_MAX]. */
export const rateFromSlider = (u) => Math.exp(Math.log(RATE_MIN) + Math.min(1, Math.max(0, u)) * (Math.log(RATE_MAX) - Math.log(RATE_MIN)));
export const sliderFromRate = (r) => (Math.log(Math.min(RATE_MAX, Math.max(RATE_MIN, r))) - Math.log(RATE_MIN)) / (Math.log(RATE_MAX) - Math.log(RATE_MIN));

export class SimClock {
  constructor({ startMs = TIME_RANGE.DEFAULT_MS, rate = DEFAULT_RATE, playing = true } = {}) {
    this.startMs = startMs;
    this.simMs = startMs;
    this.rate = rate;
    this.direction = 1;
    this.playing = playing;
    this.suspended = false;            // true while the page is hidden; no time is integrated
    this.pauseAtModelBoundary = true;
    this.lastStop = null;              // { kind, atMs, ... } of the most recent automatic stop
    this._listeners = new Set();
  }
  on(fn) { this._listeners.add(fn); return () => this._listeners.delete(fn); }
  _emit(type, detail = {}) { for (const fn of this._listeners) fn({ type, ...detail }); }
  get tier() { return tierOfMs(this.simMs); }
  get signedRate() { return this.playing ? this.direction * this.rate : 0; }

  play() { if (!this.playing) { this.playing = true; this._emit('play'); } }
  pause(reason = 'user') { if (this.playing) { this.playing = false; this._emit('pause', { reason }); } }
  toggle() { if (this.playing) this.pause(); else this.resume(); }
  /** Resume; if the clock is parked on a hard limit, turn around is NOT automatic: it just reports. */
  resume() {
    if (this.direction > 0 && this.simMs >= TIME_RANGE.MAX_MS) { this._emit('blocked', { edge: 'max' }); return false; }
    if (this.direction < 0 && this.simMs <= TIME_RANGE.MIN_MS) { this._emit('blocked', { edge: 'min' }); return false; }
    this.play(); return true;
  }
  setRate(rate) {
    if (!Number.isFinite(rate)) return;
    const r = Math.min(RATE_MAX, Math.max(RATE_MIN, Math.abs(rate)));
    if (r !== this.rate) { this.rate = r; this._emit('rate'); }
  }
  setDirection(dir) {
    const d = dir < 0 ? -1 : 1;
    if (d !== this.direction) { this.direction = d; this._emit('direction'); }
  }
  reverse() { this.setDirection(-this.direction); }

  /** Jump to an instant. Returns { clamped } so callers can explain an out-of-range request. */
  setTime(ms, source = 'user') {
    if (!Number.isFinite(ms)) return { clamped: false, rejected: true };
    const c = Math.min(TIME_RANGE.MAX_MS, Math.max(TIME_RANGE.MIN_MS, ms));
    const prevTier = this.tier;
    this.simMs = c;
    this._emit('jump', { source, clamped: c !== ms, tierChanged: prevTier !== this.tier });
    return { clamped: c !== ms, rejected: false };
  }
  step(deltaMs) { return this.setTime(this.simMs + deltaMs, 'step'); }
  /** Reset Simulation: the deterministic start instant, default speed, forward, paused state preserved by caller. */
  reset() {
    this.simMs = this.startMs; this.rate = DEFAULT_RATE; this.direction = 1; this.lastStop = null;
    this._emit('reset');
  }

  /**
   * Integrate real elapsed milliseconds. Bounded per call so a stalled or backgrounded page can
   * never produce a large jump. Stops exactly on the supported limits and on the model boundary.
   */
  advance(realMs) {
    if (!this.playing || this.suspended || !(realMs > 0)) return 0;
    const dt = Math.min(realMs, MAX_FRAME_MS);
    const prev = this.simMs;
    let next = prev + this.direction * this.rate * dt;
    let stop = null;
    if (next >= TIME_RANGE.MAX_MS) { next = TIME_RANGE.MAX_MS; stop = { kind: 'range-end', edge: 'max' }; }
    else if (next <= TIME_RANGE.MIN_MS) { next = TIME_RANGE.MIN_MS; stop = { kind: 'range-end', edge: 'min' }; }
    else if (this.pauseAtModelBoundary) {
      // Stop when the step reaches or crosses a boundary instant. A clock already parked exactly on
      // the boundary (prev === B) is free to leave in either direction, so resuming never re-triggers.
      for (const B of [TIME_RANGE.PRIMARY_MIN_MS, TIME_RANGE.PRIMARY_MAX_MS]) {
        if (this.direction > 0 ? (prev < B && next >= B) : (prev > B && next <= B)) {
          const from = this.direction > 0 ? tierOfMs(B - 1) : tierOfMs(B);
          next = B; stop = { kind: 'model-boundary', boundaryMs: B, from, to: from === 'primary' ? 'extended' : 'primary' };
          break;
        }
      }
    }
    this.simMs = next;
    if (stop) {
      this.playing = false;
      this.lastStop = { ...stop, atMs: next };
      this._emit('auto-stop', this.lastStop);
    }
    return next - prev;
  }
  /** Page visibility: integration is suspended while hidden; nothing is caught up afterwards. */
  setSuspended(s) {
    if (s !== this.suspended) { this.suspended = s; this._emit(s ? 'suspend' : 'unsuspend'); }
  }
  snapshot() { return { simMs: this.simMs, rate: this.rate, direction: this.direction, playing: this.playing }; }
}
