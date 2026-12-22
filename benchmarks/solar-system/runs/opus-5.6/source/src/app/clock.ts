// One clock for everything. It decides how much simulated time a real second covers, never how large a physics step is.
import { clamp, lerp, smooth } from '../math.ts';

export const MIN_RATE = 1, MAX_RATE = 31557600; // real time ... one year per second
const CALM = 432000, NEAR = 600;

export class Clock {
  paused = false;
  /** the viewer's own choice; null while the clock looks after itself */
  chosen: number | null = null;
  /** when the viewer last moved the control */
  touched = -1e9;
  /** simulated seconds per real second now asked for, and really achieved */
  rate = CALM; achieved = CALM;
  /** ceiling while detailed matter is simulated, or a pace set for watching an event */
  ceiling = Infinity;
  /** slowest pace while a journey is under way */
  floor = 0;
  /** 0..1: the body in view sits in another body's shadow; the automatic pace hurries it back into the light */
  eclipse = 0;
  private worked: { real: number; sim: number }[] = [];

  /** Calm pace: days per second in the overview, about ten minutes per second next to a body. */
  static auto(s: number): number { const t = smooth(Math.log(2.6e3), Math.log(1.0e6), Math.log(Math.max(s, 1))); return Math.exp(lerp(Math.log(NEAR), Math.log(CALM), t)); }

  update(dt: number, s: number) {
    const goal0 = Math.min(this.chosen ?? Clock.auto(s) * (1 + 8 * this.eclipse), this.ceiling), goal = Math.min(Math.max(goal0, this.floor), this.ceiling), k = 1 - Math.exp(-dt * (this.chosen !== null || this.ceiling < this.rate ? 9 : 2.6));
    this.rate = Math.exp(lerp(Math.log(this.rate), Math.log(clamp(goal, MIN_RATE, MAX_RATE)), k));
  }
  /** Simulated time wanted for a frame, ks. */
  step(dt: number): number { return this.paused ? 0 : (this.rate * dt) / 1000; }
  /** Feedback from the simulation, so that the display never lies. */
  report(dtReal: number, simKs: number) {
    if (this.paused) return;
    this.worked.push({ real: dtReal, sim: simKs * 1000 }); if (this.worked.length > 24) this.worked.shift();
    let r = 0, s = 0; for (const w of this.worked) { r += w.real; s += w.sim; } if (r > 0) this.achieved = s / r;
  }
}
