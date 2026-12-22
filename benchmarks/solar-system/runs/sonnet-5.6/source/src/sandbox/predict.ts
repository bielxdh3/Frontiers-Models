// Where a body would go: the same gravity as the scene, integrated ahead for the
// few bodies that matter. Used to draw the path before a throw.

import { G } from '../world/ephemeris';
import { type V3, add, sub, mul, len, dot, norm, addScaled, clamp } from '../core/math';

export interface Ghost {
  pos: V3;
  vel: V3;
  mass: number;
  radius: number;
  uid: number;
}

export interface Hit {
  uid: number;
  time: number;
  /** Speed relative to the body struck, m/s. */
  speed: number;
  /** Angle between velocity and centre line at contact, radians: 0 is head-on. */
  angle: number;
}

export interface Path {
  /** Positions relative to the frame body, placed where that body is now. */
  points: V3[];
  hit: Hit | null;
  /** Position of the thrown body relative to the watched one at closest approach. */
  closest: { offset: V3; distance: number; time: number } | null;
}

export interface PathOptions {
  /** Body in whose frame the path is drawn (usually the target or what is orbited). */
  frame?: number;
  /** Body whose closest approach is reported. */
  watch?: number;
  horizon?: number;
  steps?: number;
}

/** The handful of bodies whose pull shapes the path. */
export function influencers(all: Ghost[], mover: Ghost, keep: number[]): Ghost[] {
  const scored = all
    .filter((g) => g.uid !== mover.uid && g.mass > 1e18)
    .map((g) => {
      const d = len(sub(g.pos, mover.pos));
      return { g, score: keep.includes(g.uid) ? Infinity : g.mass / Math.max(d * d, 1) };
    })
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, 9).map((s) => s.g);
}

export function predict(mover: Ghost, others: Ghost[], gravity: number, opts: PathOptions = {}): Path {
  const list: Ghost[] = [{ ...mover, pos: [...mover.pos], vel: [...mover.vel] }, ...others.map((o) => ({ ...o, pos: [...o.pos] as V3, vel: [...o.vel] as V3 }))];
  const self = list[0];
  const horizon = opts.horizon ?? 4e7;
  const maxSteps = opts.steps ?? 1600;
  const frame = opts.frame !== undefined ? list.find((g) => g.uid === opts.frame) : undefined;
  const frame0: V3 = frame ? [...frame.pos] : [0, 0, 0];
  const watch = opts.watch !== undefined ? list.find((g) => g.uid === opts.watch) : undefined;
  const acc = list.map((): V3 => [0, 0, 0]);

  const accelerate = () => {
    for (const a of acc) a[0] = a[1] = a[2] = 0;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const dx = list[j].pos[0] - list[i].pos[0], dy = list[j].pos[1] - list[i].pos[1], dz = list[j].pos[2] - list[i].pos[2];
        const r2 = Math.max(dx * dx + dy * dy + dz * dz, 1e12);
        const k = (gravity * G) / (r2 * Math.sqrt(r2));
        acc[i][0] += dx * k * list[j].mass;
        acc[i][1] += dy * k * list[j].mass;
        acc[i][2] += dz * k * list[j].mass;
        acc[j][0] -= dx * k * list[i].mass;
        acc[j][1] -= dy * k * list[i].mass;
        acc[j][2] -= dz * k * list[i].mass;
      }
    }
  };

  const points: V3[] = [];
  const record = () => points.push(frame && frame !== self ? add(sub(self.pos, frame.pos), frame0) : [...self.pos]);
  record();
  let closest: Path['closest'] = null;
  let hit: Hit | null = null;
  let time = 0;
  let turned = 0;
  let previous: V3 | null = null;
  accelerate();
  for (let s = 0; s < maxSteps && time < horizon; s++) {
    // the step follows the tightest pair involving the mover
    let dt = horizon / 200;
    for (let j = 1; j < list.length; j++) {
      const rel = sub(list[j].pos, self.pos);
      const d = len(rel);
      const v = len(sub(list[j].vel, self.vel));
      const mu = G * Math.max(gravity, 0.05) * (list[j].mass + self.mass);
      dt = Math.min(dt, (0.04 * d) / Math.max(v, 1), 0.05 * Math.sqrt((d * d * d) / mu));
    }
    dt = clamp(dt, 1, horizon / 50);
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      p.vel = addScaled(p.vel, acc[i], dt / 2);
      p.pos = addScaled(p.pos, p.vel, dt);
    }
    accelerate();
    for (let i = 0; i < list.length; i++) list[i].vel = addScaled(list[i].vel, acc[i], dt / 2);
    time += dt;
    record();

    if (watch) {
      const offset = sub(self.pos, watch.pos);
      const d = len(offset);
      if (!closest || d < closest.distance) closest = { offset, distance: d, time };
    }
    let struck: Ghost | null = null;
    for (let j = 1; j < list.length; j++) {
      if (len(sub(list[j].pos, self.pos)) < list[j].radius + self.radius) struck = list[j];
    }
    if (struck) {
      const r = sub(struck.pos, self.pos), v = sub(self.vel, struck.vel);
      const speed = len(v);
      hit = { uid: struck.uid, time, speed, angle: Math.acos(clamp(dot(norm(r), mul(v, 1 / Math.max(speed, 1))), -1, 1)) };
      break;
    }
    // stop once the path has gone round its frame a full turn
    if (frame && frame !== self) {
      const rel = norm(sub(self.pos, frame.pos));
      if (previous) turned += Math.acos(clamp(dot(previous, rel), -1, 1));
      previous = rel;
      if (turned > Math.PI * 2.05) break;
    }
  }
  return { points, hit, closest };
}
