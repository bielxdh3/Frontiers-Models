// The complete DOM-free world: track, barrier layout and terrain. Physics, AI,
// validation and rendering all read ground heights from here.
import { clamp, saturate, smoothstep } from '../core/math.js';
import { Layout } from './layout.js';
import { CORRIDOR, Terrain } from './terrain.js';
import { Track } from './track.js';

export const VERGE = CORRIDOR;
export const GRID_SIZE = 6;

export class World {
  constructor(def) {
    this.def = def;
    this.seed = def.seed;
    this.track = new Track(def);
    this.layout = new Layout(this.track);
    this.terrain = new Terrain(this.track, def);
    this._f = {};
  }

  /** Height of the built road cross-section above its edge, `over` metres outward. */
  profile(s, side, over) {
    if (over <= 0) return 0;
    if (this.layout.onBridge(s) || this.track.zoneAt(s) === 'Z3') {
      return 0.12 * smoothstep(0.05, 0.3, over);            // raised stone sidewalk
    }
    if (over < 0.95 && this.layout.kerbAt(s, side)) return 0.032 * Math.sin((Math.PI * over) / 0.95);
    return -0.02 * saturate(over / VERGE);                  // verge falls away gently
  }

  /** Road, kerb, sidewalk or verge height at (s, d). The road mesh is built from this. */
  roadHeight(s, d) {
    const f = this.track.at(s, this._f);
    const hw = f.halfW;
    const edge = f.y - clamp(d, -hw, hw) * f.tanBank;
    return edge + this.profile(f.s, d >= 0 ? 1 : -1, Math.abs(d) - hw);
  }

  /** Collider height under a point: road cross-section near the track, terrain beyond. */
  groundY(x, z, s, d, halfW) {
    if (Math.abs(d) <= halfW + VERGE) return this.roadHeight(s, d);
    return this.terrain.height(x, z);
  }

  /** Staggered two-wide grid slot k (0 = pole) behind the start line. */
  gridSlot(k) {
    const row = Math.floor(k / 2);
    const right = k % 2 === 1;
    return { s: this.track.wrapS(this.track.startS - 6 - row * 8.5 - (right ? 3.6 : 0)), d: right ? 2.5 : -2.5 };
  }
}
