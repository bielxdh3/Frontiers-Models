// The opening: close over Earth's night side, the Sun comes up over the limb, and
// one continuous pull-back shows the whole system. Any key or click skips it.

import { type V3, add, sub, mul, addScaled, norm, len, dot, cross, clamp, smootherstep, slerpDir, rotateAround, qRotate } from '../core/math';
import { spinAxis } from '../world/ephemeris';
import type { Body, World } from '../world/world';
import { CameraRig, dirFrom, anglesOf, OVERVIEW_EXPLORE } from './camera';
import { helio } from './scale';

const PULL = 5.0; // seconds until the pull-back begins
const END = 12.5;
const DEG = Math.PI / 180;
/** Camera distance from Earth's centre, in radii: low, yet the surface stays sharp. */
const ALT = 1.24;
/** Sun seen this far left of the view axis, limb this far above it. */
const YAW = 19 * DEG;
const PITCH = 5 * DEG;
/** Land the view looks at: the Nile and the eastern Mediterranean. */
const LAND = { lat: 29, lon: 34 };
const TABLE = 96;

interface Shot {
  n: V3; // camera direction from Earth
  forward: V3;
  ground: V3; // direction of the ground point near the view centre
}

/** Geometry of the low shot for a Sun `rise` radians above the solid limb. */
function lowShot(earth: Body, anti: V3, rise: number): Shot {
  const axis = spinAxis(earth.frame);
  const limb = Math.asin(1 / ALT);
  const beta = limb + rise;
  const phi = Math.asin(clamp(dot(anti, axis), -1, 1));
  // turn from the midnight point toward morning until the Sun stands at `beta`
  const theta = Math.acos(clamp((Math.cos(beta) - Math.sin(phi) ** 2) / Math.cos(phi) ** 2, -1, 1));
  const n = rotateAround(anti, axis, theta);
  const sun = mul(anti, -1);
  const level = norm(addScaled(sun, n, -dot(sun, n)));
  const ahead = rotateAround(level, n, -YAW);
  const tilt = limb - PITCH; // from straight down
  const forward = norm(add(mul(n, -Math.cos(tilt)), mul(ahead, Math.sin(tilt))));
  const ground = norm(add(mul(n, Math.cos(14 * DEG)), mul(ahead, Math.sin(14 * DEG))));
  return { n, forward, ground };
}

/** The hour of today that puts the chosen land in front of the camera. */
export function openingTime(world: World, now: number): number {
  const earth = world.get('earth');
  if (!earth) return now;
  const la = LAND.lat * DEG, lo = LAND.lon * DEG;
  const local: V3 = [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
  // simulation time counts from noon, so civil midnight sits half a day off
  const midnight = Math.floor((now + 43200) / 86400) * 86400 - 43200;
  let best = now;
  let score = -Infinity;
  for (let i = 0; i < 144; i++) {
    const t = midnight + i * 600;
    world.updateEphemeris(t);
    const s = dot(qRotate(earth.orientation, local), lowShot(earth, norm(earth.pos), 0).ground);
    if (s > score) {
      score = s;
      best = t;
    }
  }
  return best;
}

export class Opening {
  t = 0;
  private speed = 1;
  done = false;
  /** Body the scale system should treat as the one being visited. */
  focus: Body | null;
  private readonly table = new Float64Array(TABLE + 1);
  private readonly endAz: number;

  constructor(private world: World, private rig: CameraRig) {
    const earth = world.get('earth')!;
    this.focus = earth;
    this.endAz = anglesOf(norm(earth.pos))[0] + 0.55;
    const a = Math.log(earth.radius * ALT), b = Math.log(OVERVIEW_EXPLORE);
    for (let i = 1; i <= TABLE; i++) this.table[i] = this.table[i - 1] + Math.exp(a + (b - a) * ((i - 0.5) / TABLE));
    for (let i = 1; i <= TABLE; i++) this.table[i] /= this.table[TABLE];
    rig.mode = 'script';
    this.apply();
  }

  /** How far the pull-back has come, 0..1. */
  get progress(): number {
    return smootherstep(PULL, END, this.t);
  }

  /** Simulation speed wanted now: nearly still over Earth, then the overview pace. */
  get rate(): number {
    return this.t < PULL + 1.6 ? 20 : 86400;
  }

  get hintVisible(): boolean {
    return !this.done && this.t > 1.2 && this.t < PULL + 1.5 && this.speed === 1;
  }

  skip(): void {
    this.speed = Math.max(this.speed, (END - this.t) / 0.9);
  }

  update(dt: number): void {
    if (this.done) return;
    this.t = Math.min(END, this.t + dt * this.speed);
  }

  /** Places the camera for the current moment. */
  apply(): void {
    const t = this.t;
    const earth = this.world.get('earth')!;
    const centre = helio(earth.pos);
    const anti = norm(earth.pos);
    const rise = (-1.7 + 4.9 * smootherstep(0, PULL + 1.6, t)) * DEG;
    const shot = lowShot(earth, anti, rise);
    const p = smootherstep(PULL, END, t);

    const x = p * TABLE;
    const i = Math.min(TABLE - 1, Math.floor(x));
    const g = this.table[i] + (this.table[i + 1] - this.table[i]) * (x - i);
    const anchor = add(centre, mul(sub(this.rig.hub(), centre), g));
    const height = Math.exp(Math.log(earth.radius * ALT) * (1 - p) + Math.log(OVERVIEW_EXPLORE) * p);
    const endDir = dirFrom(this.endAz, 0.5);
    const dir = slerpDir(shot.n, endDir, p);
    let pos = addScaled(anchor, dir, height);
    // never through anything on the way out
    for (const b of this.world.bodies) {
      if (b.hidden || b === earth) continue;
      const v = sub(pos, b.dpos);
      const d = len(v);
      const r = b.drawn * 1.3;
      if (d < r && d > 0) pos = add(b.dpos, mul(v, r / d));
    }
    const rig = this.rig;
    rig.pos = pos;
    // the view turns to the Sun a little ahead of the camera's own travel
    const aim = add(anchor, mul(sub(this.rig.hub(), anchor), smootherstep(PULL + 2.5, END - 0.8, t)));
    const toAnchor = norm(sub(aim, pos));
    rig.forward = slerpDir(shot.forward, toAnchor, smootherstep(PULL - 0.3, PULL + 3.2, t));
    let up = slerpDir(shot.n, [0, 0, 1], smootherstep(PULL, END - 1, t));
    // keep the horizon level: up stays square to the view
    up = norm(addScaled(up, rig.forward, -dot(up, rig.forward)));
    if (len(cross(up, rig.forward)) < 1e-3) up = [0, 0, 1];
    rig.up = up;
    this.focus = height < earth.radius * 700 ? earth : null;

    if (t >= END && !this.done) {
      this.done = true;
      this.focus = null;
      rig.up = [0, 0, 1];
      rig.place(null, this.endAz, 0.5, OVERVIEW_EXPLORE);
    }
  }
}
