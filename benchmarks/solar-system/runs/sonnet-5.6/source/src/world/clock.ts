// The single simulation clock. Speed changes how much simulated time passes per
// real second and never changes the physics step.

export const RATES = [1, 60, 600, 3600, 21600, 86400, 432000, 2592000, 31557600];

export class Clock {
  /** Seconds since J2000. */
  time: number;
  paused = false;
  /** Rate picked by the viewer; null while the automatic rate applies. */
  userRate: number | null = null;
  /** Eased automatic rate. */
  private auto = 86400;
  /** Rate requested for this frame, after automatic slowing. */
  rate = 86400;
  /** Simulated seconds per real second actually achieved (smoothed). */
  achieved = 86400;
  /** Ceiling imposed while detailed matter is being simulated. */
  ceiling = Infinity;
  /** Temporary automatic slow-down while a tool acts. */
  slow = Infinity;
  /** Rate an approach or collision asks for, standing in for the viewer's until calm. */
  event: number | null = null;
  /** The viewer picked a speed during the current event, so it is left alone. */
  overruled = false;

  constructor(time: number) {
    this.time = time;
  }

  /** Sets the automatic rate at once, without easing. */
  reset(r: number): void {
    this.auto = r;
    this.rate = this.paused ? 0 : r;
  }

  setRate(r: number): void {
    this.userRate = r;
    // the viewer is not overruled by automatic slowing afterwards
    this.slow = Infinity;
    if (this.event !== null) this.overruled = true;
    this.event = null;
  }

  /** Lets an approach or collision set the pace; null hands it back. */
  setEvent(r: number | null): void {
    if (r === null) this.overruled = false;
    this.event = this.overruled ? null : r;
  }

  /** Advances the automatic rate towards its target and returns this frame's requested rate. */
  update(dtReal: number, autoTarget: number): number {
    const k = 1 - Math.exp(-dtReal * 1.6);
    this.auto = Math.exp(Math.log(this.auto) + (Math.log(autoTarget) - Math.log(this.auto)) * k);
    if (Math.abs(this.auto / autoTarget - 1) < 0.01) this.auto = autoTarget;
    let r = this.event ?? this.userRate ?? this.auto;
    r = Math.min(r, this.ceiling, this.slow);
    this.rate = this.paused ? 0 : r;
    return this.rate;
  }

  /** Records how much simulated time actually passed. */
  advance(simSeconds: number, dtReal: number): void {
    this.time += simSeconds;
    if (dtReal > 0 && !this.paused) {
      const inst = simSeconds / dtReal;
      this.achieved = this.achieved <= 0 || !Number.isFinite(this.achieved) ? inst : this.achieved + (inst - this.achieved) * Math.min(1, dtReal * 4);
    }
  }

  /** The nearest nominal rate to the one in force, for the speed control. */
  stepIndex(r = this.userRate ?? this.auto): number {
    let best = 0;
    for (let i = 1; i < RATES.length; i++) if (Math.abs(Math.log(RATES[i] / r)) < Math.abs(Math.log(RATES[best] / r))) best = i;
    return best;
  }
}
