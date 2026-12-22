// Race rules: grid, countdown, ordered checkpoints, laps, live positions, finish and classification.
import { mod, ringDiff } from '../core/math.ts';
import type { PhysicsWorld } from '../physics/world.ts';
import type { Frame } from '../world/track.ts';
import { DT } from '../physics/world.ts';
import type { Checkpoint } from '../world/world.ts';
import { Driver, slipstream } from './ai.ts';

export type Phase = 'grid' | 'countdown' | 'race' | 'done';
export interface Entry { car: number; name: string; crossed: number; lap: number; lapStart: number; laps: number[]; best: number; progress: number; pos: number; finished: number; approx: boolean; offT: number; maxOffT: number }
export type RaceEvent = { type: 'count'; n: number } | { type: 'lap'; car: number; lap: number; time: number; best: boolean } | { type: 'finish'; car: number; pos: number; time: number } | { type: 'pass'; by: number; over: number; time: number; s: number; genuine: boolean } | { type: 'checkpoint'; car: number; i: number } | { type: 'cut'; car: number; missed: number };
export interface Row { pos: number; name: string; car: number; time: number; best: number; approx: boolean; player: boolean }

export const GRID = { first: 8, step: 8, lateral: 2.35 };
export class Race {
  P: PhysicsWorld; cps: Checkpoint[]; laps: number; entries: Entry[] = []; phase: Phase = 'grid'; clock = 0; count = 3.6; player: number; drivers: Driver[] = []; events: RaceEvent[] = []; onEvent: ((e: RaceEvent) => void) | null = null; order: number[] = []; private lead = new Map<number, number>(); private lastReset: number[] = []; private seen = 0; private shown = 4; private fr = {} as Frame;
  constructor(P: PhysicsWorld, cps: Checkpoint[], laps: number, player: number, names: string[]) { this.P = P; this.cps = cps; this.laps = laps; this.player = player; names.forEach((name, car) => { this.entries.push({ car, name, crossed: 0, lap: 0, lapStart: 0, laps: [], best: 0, progress: 0, pos: car + 1, finished: 0, approx: false, offT: 0, maxOffT: 0 }); this.lastReset.push(-99); }); }
  /** Places everybody behind the line by raycast onto the road. `slots[car]` = grid slot. */
  grid(slots: number[]) { const T = this.P.track; slots.forEach((g, car) => { this.P.spawn(car, T.startS - GRID.first - 1.5 - g * GRID.step, g % 2 ? GRID.lateral : -GRID.lateral); const c = this.P.cars[car]; c.frozen = true; c.nitro = 0.5; c.ctl.throttle = c.ctl.brake = c.ctl.steer = 0; c.ctl.nitro = false; }); this.phase = 'grid'; this.clock = 0; this.count = 3.6; this.shown = 4; this.rank(); }
  start() { this.phase = 'countdown'; }
  private emit(e: RaceEvent) { this.events.push(e); this.onEvent?.(e); }
  /** Runs once per physics step, before it. */
  step() {
    const P = this.P; if (this.phase === 'countdown') { this.count -= DT; const n = Math.ceil(this.count); if (n < this.shown && n >= 0) { this.shown = n; this.emit({ type: 'count', n }); } if (this.count <= 0) { this.phase = 'race'; for (const c of P.cars) c.frozen = false; } }
    const go = this.phase === 'race' || this.phase === 'done' ? this.clock : -1; for (const d of this.drivers) { if (go < 0) { const c = P.cars[d.car].ctl; c.throttle = this.phase === 'countdown' && this.count < 1.6 ? 0.55 : 0.12; c.brake = 0; c.steer = 0; c.nitro = false; } else d.update(DT, go); } slipstream(P); if (go < 0) return; this.clock += DT; const N = P.track.length, n = this.cps.length;
    while (this.seen < P.events.length) { const e = P.events[this.seen++]; if (e.type === 'reset') this.lastReset[e.car] = this.clock; } if (this.seen > P.events.length) this.seen = P.events.length;
    for (const e of this.entries) {
      const st = P.state[e.car], f = P.track.frame(st.s, this.fr), off = Math.abs(st.t) - f.hw; e.offT = off > 3 ? e.offT + DT : 0; e.maxOffT = Math.max(e.maxOffT, e.offT); let next = this.cps[e.crossed % n], d = ringDiff(st.s, next.s, N), d0 = ringDiff(st.lastS, next.s, N);
      if (d0 < 0 && d >= 0 && d < 40 && off < 5) { const at = next.i; e.crossed++; next = this.cps[e.crossed % n]; this.emit({ type: 'checkpoint', car: e.car, i: at }); if (at === 0) { if (e.lap > 0 && !e.finished) { const t = this.clock - e.lapStart; e.laps.push(t); const best = !e.best || t < e.best; if (best) e.best = t; this.emit({ type: 'lap', car: e.car, lap: e.lap, time: t, best }); if (e.lap >= this.laps) { e.finished = this.clock; e.pos = this.entries.filter(q => q.finished && q !== e).length + 1; this.emit({ type: 'finish', car: e.car, pos: e.pos, time: this.clock }); } } if (!e.finished) { e.lapStart = e.laps.length ? this.clock : 0; e.lap++; } } }
      // distance raced; it cannot run ahead of the next checkpoint, so a short cut gains nothing
      const toNext = -ringDiff(st.s, next.s, N), nextD = e.crossed === 0 ? 0 : this.total(e.crossed); e.progress = nextD - Math.max(0, toNext);
      if (e.crossed > 0 && toNext < -45 && toNext > -60 && e.crossed % n !== 0) { const last = this.events[this.events.length - 1]; if (!(last && last.type === 'cut' && last.car === e.car)) this.emit({ type: 'cut', car: e.car, missed: next.i }); }
    }
    this.rank(); if (this.phase === 'race' && this.entries[this.player].finished) this.phase = 'done';
  }
  private rel(i: number) { return mod(this.cps[i % this.cps.length].s - this.cps[0].s, this.P.track.length); }
  /** Race distance of the k-th checkpoint counted from the start line. */
  private total(k: number) { const n = this.cps.length; return Math.floor(k / n) * this.P.track.length + this.rel(k % n); }
  private rank() {
    const E = this.entries, s = E.slice().sort((a, b) => (a.finished && b.finished ? a.finished - b.finished : a.finished ? -1 : b.finished ? 1 : b.progress - a.progress)); if (this.phase === 'grid' || this.phase === 'countdown') { const N = this.P.track.length, S = this.P.track.startS; s.sort((a, b) => ringDiff(this.P.state[b.car].s, S, N) - ringDiff(this.P.state[a.car].s, S, N)); } s.forEach((e, i) => { e.pos = i + 1; }); this.order = s.map(e => e.car); if (this.phase !== 'race') return;
    // overtakes, with two metres of hysteresis so that side-by-side running is not counted again and again
    for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const d = E[i].progress - E[j].progress, k = i * 16 + j, p = this.lead.get(k); if (Math.abs(d) < 3.2) continue; const now = d > 0 ? 1 : -1; if (p === undefined) { this.lead.set(k, now); continue; } if (p !== now) { this.lead.set(k, now); const by = now > 0 ? i : j, over = now > 0 ? j : i; this.emit({ type: 'pass', by, over, time: this.clock, s: this.P.state[by].s, genuine: this.clock - this.lastReset[by] > 6 && this.clock - this.lastReset[over] > 6 && E[over].offT === 0 }); } }
  }
  /** Classification. Cars still running get a projection from their own average speed, marked as approximate. */
  results(): Row[] { const D = this.laps * this.P.track.length; return this.entries.map(e => { let time = e.finished, approx = false; if (!time) { const v = Math.max(12, Math.max(0, e.progress) / Math.max(1, this.clock)); time = this.clock + Math.max(0, D - e.progress) / v; approx = true; } return { pos: 0, name: e.name, car: e.car, time, best: e.best, approx, player: e.car === this.player }; }).sort((a, b) => (a.approx === b.approx ? a.time - b.time : a.approx ? 1 : -1)).map((r, i) => ({ ...r, pos: i + 1 })); }
}
