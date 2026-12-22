// The bodies of the scene. In observation they follow the ephemeris; in the
// sandbox the same objects are moved by N-body gravity instead.

import { type V3, type Quat, qMul, qFromAxis, sub, len } from '../core/math';
import { BODIES, type BodyDef } from './catalog';
import { ephemerisStates, poleFrame, spinAngle } from './ephemeris';

export interface Body {
  id: string;
  def: BodyDef;
  mass: number;
  radius: number;
  pos: V3;
  vel: V3;
  /** Body frame to world, without the spin angle. */
  frame: Quat;
  spin: number; // rad about the body z axis
  spinRate: number; // rad per second of simulation time
  orientation: Quat;
  /** Display state, recomputed every frame by the scale system. */
  dpos: V3;
  factor: number;
  drawn: number; // drawn radius in metres
  /** How much the apparent-size cap reduced the enlargement (1 = not at all). */
  capped: number;
  /** Closeness ramp of the body's system, 0 = true proportion, 1 = widest view. */
  wide: number;
  parentBody: Body | null;
  childWeight: number;
  alive: boolean;
  hidden: boolean;
  /** Sandbox: angular velocity (rad/s, world axes). */
  omega: V3;
  /** Sandbox: stable identity, also the particle's body of origin. */
  uid: number;
  /** Sandbox: drawn from simulated particles instead of as a whole sphere. */
  matter: boolean;
  /** Sandbox: made by the viewer or born from a collision. */
  fragment: boolean;
  /** Sandbox: how much of the surface has been disturbed, 0 to 1. */
  hurt: number;
  /** Sandbox: how frozen over the surface is after cooling, 0 to 1. */
  frost: number;
  /** Sandbox: surface temperature of a whole body scorched from outside, K. */
  glow: number;
  /** Ring axis in the lighting frame, when that is not the body's own (skins). */
  ringPole?: V3;
}

let uids = 0;
export const nextUid = (): number => ++uids;

export function makeBody(def: BodyDef, id = def.id): Body {
  const [ra, dec, , rate] = def.rotation;
  return {
    id,
    def,
    mass: def.mass,
    radius: def.radius,
    pos: [0, 0, 0],
    vel: [0, 0, 0],
    frame: poleFrame(ra, dec),
    spin: 0,
    spinRate: (rate * Math.PI) / 180 / 86400,
    orientation: [0, 0, 0, 1],
    dpos: [0, 0, 0],
    factor: 1,
    drawn: def.radius,
    wide: 0,
    parentBody: null,
    childWeight: 0,
    capped: 1,
    alive: true,
    hidden: false,
    omega: [0, 0, 0],
    uid: nextUid(),
    matter: false,
    fragment: false,
    hurt: 0,
    frost: 0,
    glow: 0,
  };
}

export class World {
  bodies: Body[] = [];
  private index = new Map<string, Body>();
  /** True while the bodies follow their ephemeris (observation mode). */
  onRails = true;
  private serial = 0;

  constructor(populate = true) {
    if (populate) for (const def of BODIES) this.add(makeBody(def));
  }

  add(b: Body): Body {
    if (this.index.has(b.id)) b.id = `${b.id}-${++this.serial}`;
    this.bodies.push(b);
    this.index.set(b.id, b);
    return b;
  }

  remove(b: Body): void {
    b.alive = false;
    this.index.delete(b.id);
    const i = this.bodies.indexOf(b);
    if (i >= 0) this.bodies.splice(i, 1);
  }

  clear(): void {
    for (const b of this.bodies) b.alive = false;
    this.bodies = [];
    this.index.clear();
  }

  get(id: string): Body | undefined {
    return this.index.get(id);
  }

  /** The most massive star, if any. */
  get sun(): Body | undefined {
    let best: Body | undefined;
    for (const b of this.bodies) if (b.def.kind === 'star' && (!best || b.mass > best.mass)) best = b;
    return best;
  }

  updateEphemeris(t: number): void {
    const states = ephemerisStates(t);
    for (const b of this.bodies) {
      const s = states.get(b.id);
      if (!s) continue;
      b.pos = s.pos;
      b.vel = s.vel;
      b.spin = spinAngle(b.def.id, t);
      this.orient(b);
    }
  }

  orient(b: Body): void {
    b.orientation = qMul(b.frame, qFromAxis([0, 0, 1], b.spin));
  }

  nearest(p: V3): { body: Body; distance: number } | null {
    let best: { body: Body; distance: number } | null = null;
    for (const b of this.bodies) {
      if (b.hidden) continue;
      const d = len(sub(b.dpos, p)) - b.drawn;
      if (!best || d < best.distance) best = { body: b, distance: d };
    }
    return best;
  }
}
