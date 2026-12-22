// The last seconds again, as they were simulated. While the sandbox runs, each
// moment of play is kept: the particles (on the GPU) and a copy of everything
// drawn around them. Playing back writes into buffers of its own and draws from
// copies, so the present stays exactly as it was left.

import { type V3, type Quat, add, sub, mul, lerp3, lerp, clamp, qSlerp, dist } from '../core/math';
import { World, type Body } from '../world/world';
import { focusRadius } from '../view/scale';
import type { BodyDef } from '../world/catalog';
import type { ReplayBuffers, Packed } from '../gfx/replay';
import type { MatterRenderer } from '../gfx/matter';
import { POSES, POSE_FLOATS } from '../gfx/shaders/matter';
import type { Piece, MatterView } from './pieces';
import { writePoses, placeProxy, type Sleeper } from './matter';
import { Extras, type Rock, type Ring, type Shell, type Ember, type Mark, type Blob, type Ripple, type Paint } from './extras';
import type { Sandbox, Flash } from './sandbox';

/** Seconds of play kept, and how often a moment of it is kept. */
export const WINDOW = 10;
const INTERVAL = 1 / 12;
const SLOTS = 128;

interface BodyState {
  body: Body;
  def: BodyDef;
  pos: V3;
  vel: V3;
  mass: number;
  radius: number;
  orientation: Quat;
  omega: V3;
  hidden: boolean;
  matter: boolean;
  hurt: number;
  glow: number;
  frost: number;
  feeding: number;
}

interface PieceState {
  piece: Piece;
  owner: number;
  clip: Piece['clip'];
  composition: Piece['composition'];
  def: BodyDef;
  hurt: number;
  frost: number;
}

/** A thing that moves on its own, with the one it is a copy of. */
type Kept<T> = [ref: T, copy: T];

interface Around {
  rocks: Rock[];
  rockAt: Float64Array;
  rings: { ring: Ring; centre: V3; at: Float32Array; alive: Uint8Array }[];
  marks: Mark[];
  blobs: Kept<Blob>[];
  shells: Kept<Shell>[];
  embers: Kept<Ember>[];
  ripples: Ripple[];
  paint: Paint | null;
  flashes: Flash[];
  wash: number;
}

export interface Moment extends Packed {
  /** Seconds of running time seen when it was kept. */
  real: number;
  /** The simulation clock. */
  time: number;
  /** Particle registrations made so far (see MatterRenderer.overwritten). */
  stamp: number;
  dots: number;
  bodies: BodyState[];
  clusters: { frame: number; pos: V3; members: number[] }[];
  sleepers: { uid: number; group: number; q0: Quat; pivot: V3; at: number }[];
  pieces: PieceState[];
  around: Around;
}

const copy3 = (v: V3): V3 => [v[0], v[1], v[2]];

function snapshot(sb: Sandbox, at: Packed & { real: number; time: number; stamp: number }): Moment {
  const matter = sb.matter, ex = sb.extras;
  const byUid = new Map(sb.world.bodies.map((b) => [b.uid, b]));
  const bodies = sb.world.bodies.map((b): BodyState => ({
    body: b, def: b.def, pos: copy3(b.pos), vel: copy3(b.vel), mass: b.mass, radius: b.radius,
    orientation: [b.orientation[0], b.orientation[1], b.orientation[2], b.orientation[3]], omega: copy3(b.omega),
    hidden: b.hidden, matter: b.matter, hurt: b.hurt, glow: b.glow, frost: b.frost,
    feeding: b.def.kind === 'blackhole' ? sb.feeding(b) : 0,
  }));
  const rockAt = new Float64Array(ex.rocks.length * 3);
  ex.rocks.forEach((r, i) => rockAt.set(r.p, i * 3));
  const rings = ex.rings.map((ring) => {
    const pos = new Float32Array(ring.count * 3);
    for (let i = 0; i < ring.count; i++) {
      pos[i * 3] = ring.data[i * 6];
      pos[i * 3 + 1] = ring.data[i * 6 + 1];
      pos[i * 3 + 2] = ring.data[i * 6 + 2];
    }
    return { ring, centre: copy3(ring.centre), at: pos, alive: ring.alive.slice() };
  });
  const around: Around = {
    rocks: ex.rocks.slice(),
    rockAt,
    rings,
    marks: ex.marks.map((m) => ({ ...m })),
    blobs: ex.blobs.map((b): Kept<Blob> => [b, { ...b, pos: copy3(b.pos) }]),
    shells: ex.shells.map((s): Kept<Shell> => [s, { ...s, centre: copy3(s.centre) }]),
    embers: ex.embers.map((e): Kept<Ember> => [e, { ...e, p: copy3(e.p) }]),
    ripples: ex.ripples.map((r) => ({ ...r })),
    paint: ex.paint ? { ...ex.paint, points: ex.paint.points.slice() } : null,
    flashes: sb.flashes.map((f) => ({ ...f })),
    wash: ex.flash,
  };
  return {
    ...at,
    dots: matter.dotCount + ex.dotCount,
    bodies,
    clusters: matter.clusters.map((c) => ({ frame: c.frame, pos: copy3(c.pos), members: c.members.map((m) => m.uid) })),
    sleepers: matter.sleeping().map((s) => ({ uid: s.body.uid, group: s.group, q0: s.q0, pivot: copy3(s.pivot), at: s.at })),
    pieces: matter.view.pieces.map((p) => ({
      piece: p,
      owner: matter.ownerOf(p, byUid)?.uid ?? p.uid,
      clip: p.clip ? { normal: copy3(p.clip.normal), mode: p.clip.mode } : null,
      composition: p.composition,
      def: p.proxy.def,
      hurt: p.proxy.hurt,
      frost: p.proxy.frost,
    })),
    around,
  };
}

/** Keeps the moments of the last few seconds of play. */
export class Recorder {
  readonly moments: Moment[] = [];
  private real = 0;
  private next = 0;
  private slot = 0;

  constructor(readonly buffers: ReplayBuffers, private renderer: MatterRenderer) {}

  /** Counts a frame of running time and says whether this one is to be kept. */
  step(dt: number): boolean {
    this.real += dt;
    return this.real >= this.next;
  }

  /** Seconds of play that can be shown again. */
  get seconds(): number {
    const m = this.moments;
    return m.length > 1 ? m[m.length - 1].real - m[0].real : 0;
  }

  /** Keeps the state being drawn this frame; call after the particle steps are encoded. */
  keep(enc: GPUCommandEncoder, sb: Sandbox, time: number): void {
    this.next = this.real + INTERVAL * 0.9;
    const slot = this.slot;
    this.slot = (slot + 1) % SLOTS;
    const count = sb.matter.sim.count;
    if (count) this.buffers.pack(enc, slot, count);
    const m = this.moments;
    m.push(snapshot(sb, { slot, count, real: this.real, time, stamp: this.renderer.stamp }));
    while (m.length >= SLOTS || (m.length > 2 && m[1].real <= this.real - WINDOW)) m.shift();
  }

  /** Forgets moments whose particle ranges have since been given to something else. */
  trim(): void {
    const m = this.moments;
    for (let i = m.length - 1; i >= 0; i--) {
      if (this.renderer.overwritten(m[i].pieces.map((p) => p.piece), m[i].stamp)) {
        m.splice(0, i + 1);
        return;
      }
    }
  }

  /** The scene was replaced: what came before belongs to another. */
  reset(): void {
    this.moments.length = 0;
    this.next = 0;
  }
}

/** Plays kept moments back. Built when the replay opens; `close` ends it. */
export class Replay {
  readonly world = new World(false);
  readonly view: MatterView = { pieces: [], poses: new Float32Array(POSES * POSE_FLOATS), live: true, particlesOnly: false, followFrozen: true };
  readonly extras: Extras;
  /** Playback position, in seconds of recorded play. */
  at: number;
  playing = true;
  speed = 0.25;
  /** Simulation clock at the instant shown, and how far it moved in the last frame. */
  time: number;
  span = 0;
  dots = 0;
  private index = 0;
  private rested = 0;
  /** Skin refinements owed after a jump in time. */
  private settle = 10;
  private shown: { a: Moment; b: Moment; t: number };
  private ghosts = new Map<number, Body>();
  private copies = new Map<Piece, Piece>();
  private owners = new Map<Piece, number>();
  private rings = new Map<Ring, Ring>();
  private feeds = new Map<Body, number>();
  private flashes: Flash[] = [];
  private frames: { frame: number; pos: V3; members: Body[] }[] = [];
  private sleepers: Sleeper[] = [];
  private kept: Body | null = null;
  private partner: Body | null = null;

  constructor(private moments: Moment[], private buffers: ReplayBuffers, private renderer: MatterRenderer) {
    this.world.onRails = false;
    const self = this;
    // the extras draw themselves; give them this scene to look at
    this.extras = new Extras({
      world: this.world,
      get flashes() {
        return self.flashes;
      },
      feeding: (b: Body) => self.feeds.get(b) ?? 0,
    } as unknown as Sandbox);
    this.at = moments[0].real;
    this.time = moments[0].time;
    this.shown = { a: moments[0], b: moments[0], t: 0 };
    renderer.beginReplay(buffers.source);
    this.apply();
  }

  close(): void {
    this.renderer.endReplay();
  }

  private get first(): number {
    return this.moments[0].real;
  }

  private get last(): number {
    return this.moments[this.moments.length - 1].real;
  }

  /** How far through, 0 to 1. */
  get progress(): number {
    return (this.at - this.first) / Math.max(this.last - this.first, 1e-3);
  }

  /** Seconds of play between the instant shown and the present. */
  get ago(): number {
    return this.last - this.at;
  }

  seek(share: number): void {
    this.at = this.first + clamp(share, 0, 1) * (this.last - this.first);
    this.rested = 0;
    this.settle = 10;
  }

  /** Plays on by `dt` seconds (looping) and sets the scene to that instant. */
  advance(dt: number): void {
    if (this.playing) {
      if (this.at >= this.last) {
        this.rested += dt;
        if (this.rested > 1.5) this.seek(0);
      } else this.at = Math.min(this.last, this.at + dt * this.speed);
    }
    this.apply();
  }

  private ghost(of: Body): Body {
    let g = this.ghosts.get(of.uid);
    if (!g) {
      g = { ...of, dpos: copy3(of.dpos), parentBody: null, alive: true };
      this.ghosts.set(of.uid, g);
    }
    return g;
  }

  /**
   * The body the camera can stay with all the way through, preferably
   * `current`; what meets it is then kept in view (see `framing`).
   */
  anchor(current: Body | null): Body | null {
    const all = (uid: number) => this.moments.every((m) => m.bodies.some((s) => s.body.uid === uid && !s.hidden));
    const last = this.moments[this.moments.length - 1].bodies;
    let pick = current && all(current.uid) ? last.find((s) => s.body.uid === current.uid) : undefined;
    pick ??= last.filter((s) => !s.hidden && all(s.body.uid)).sort((x, y) => y.mass - x.mass)[0];
    pick ??= this.moments[0].bodies.filter((s) => !s.hidden).sort((x, y) => y.mass - x.mass)[0];
    if (!pick) return null;
    this.kept = this.ghost(pick.body);
    // what is about to meet it: the heaviest world near it at the start
    const start = this.moments[0].bodies.filter((s) => !s.hidden);
    const centre = start.find((s) => s.body.uid === pick.body.uid) ?? pick;
    const reach = 40 * focusRadius(pick.body);
    const near = start.filter((s) => s.body.uid !== pick.body.uid && s.mass > 1e19 && dist(s.pos, centre.pos) < reach).sort((x, y) => y.mass - x.mass)[0];
    this.partner = near ? this.ghost(near.body) : null;
    this.apply();
    return this.kept;
  }

  /** Where the camera should stand to watch the meeting, while both are there. */
  framing(): { dist: number; lead: V3 } | null {
    const a = this.kept, b = this.partner;
    if (!a || !b || a.hidden || b.hidden || !this.world.bodies.includes(b)) return null;
    const apart = dist(a.pos, b.pos);
    const big = Math.max(a.radius, b.radius);
    return { dist: clamp(1.25 * apart + big * 3.2, big * 5.2, Math.max(big * 22, 1.6 * apart)), lead: mul(sub(b.dpos, a.dpos), 0.45) };
  }

  private apply(): void {
    const ms = this.moments;
    while (this.index + 1 < ms.length && ms[this.index + 1].real <= this.at) this.index++;
    while (this.index > 0 && ms[this.index].real > this.at) this.index--;
    const a = ms[this.index], b = ms[Math.min(this.index + 1, ms.length - 1)];
    const t = b.real > a.real ? clamp((this.at - a.real) / (b.real - a.real), 0, 1) : 0;
    const near = t < 0.5 ? a : b;
    this.shown = { a, b, t };
    const time = a.time + (b.time - a.time) * t;
    this.span = Math.max(0, time - this.time);
    this.time = time;
    this.dots = near.dots;

    const inA = new Map(a.bodies.map((s) => [s.body, s]));
    const inB = new Map(b.bodies.map((s) => [s.body, s]));
    const byUid = new Map<number, Body>();
    const bodies: Body[] = [];
    this.feeds.clear();
    for (const s of near.bodies) {
      const g = this.ghost(s.body);
      const x = inA.get(s.body) ?? s, y = inB.get(s.body) ?? s;
      g.def = s.def;
      g.hidden = s.hidden;
      g.matter = s.matter;
      g.pos = lerp3(x.pos, y.pos, t);
      g.vel = lerp3(x.vel, y.vel, t);
      g.mass = lerp(x.mass, y.mass, t);
      g.radius = lerp(x.radius, y.radius, t);
      g.orientation = qSlerp(x.orientation, y.orientation, t);
      g.omega = s.omega;
      g.hurt = s.hurt;
      g.glow = lerp(x.glow, y.glow, t);
      g.frost = s.frost;
      if (s.feeding) this.feeds.set(g, s.feeding);
      bodies.push(g);
      byUid.set(g.uid, g);
    }
    // the camera's body stays, unseen, through moments that lack it
    if (this.kept && !byUid.has(this.kept.uid)) {
      this.kept.hidden = true;
      bodies.push(this.kept);
    }
    this.world.bodies = bodies;

    this.frames = near.clusters.map((c) => {
      const x = a.clusters.find((o) => o.frame === c.frame) ?? c, y = b.clusters.find((o) => o.frame === c.frame) ?? c;
      return { frame: c.frame, pos: lerp3(x.pos, y.pos, t), members: c.members.flatMap((uid) => byUid.get(uid) ?? []) };
    });
    this.sleepers = near.sleepers.flatMap((s) => {
      const body = byUid.get(s.uid);
      return body ? [{ body, group: s.group, q0: s.q0, pivot: s.pivot, at: s.at }] : [];
    });
    this.owners.clear();
    this.view.pieces = near.pieces.map((p) => {
      let c = this.copies.get(p.piece);
      if (!c) {
        c = { ...p.piece, proxy: { ...p.piece.proxy } };
        this.copies.set(p.piece, c);
      }
      c.clip = p.clip;
      c.composition = p.composition;
      c.proxy.def = p.def;
      c.proxy.hurt = p.hurt;
      c.proxy.frost = p.frost;
      this.owners.set(c, p.owner);
      return c;
    });
    this.restore(a, b, near, t, byUid);
  }

  private restore(a: Moment, b: Moment, near: Moment, t: number, byUid: Map<number, Body>): void {
    const ex = this.extras, s = near.around, x = a.around, y = b.around;
    const on = (body: Body): Body => byUid.get(body.uid) ?? this.ghost(body);

    // rocks: the same ones sit at the same places in both lists, but for removals
    let inX: Map<Rock, number> | null = null, inY: Map<Rock, number> | null = null;
    const slot = (list: Around, rock: Rock, i: number, map: () => Map<Rock, number>): number => (list.rocks[i] === rock ? i : map().get(rock) ?? -1);
    ex.rocks = s.rocks.map((r, i) => {
      const j = slot(x, r, i, () => (inX ??= new Map(x.rocks.map((v, k) => [v, k]))));
      const k = slot(y, r, i, () => (inY ??= new Map(y.rocks.map((v, n) => [v, n]))));
      const from = j >= 0 ? j : k, to = k >= 0 ? k : j;
      const p: V3 = [
        lerp(x.rockAt[from * 3] ?? 0, y.rockAt[to * 3] ?? 0, t),
        lerp(x.rockAt[from * 3 + 1] ?? 0, y.rockAt[to * 3 + 1] ?? 0, t),
        lerp(x.rockAt[from * 3 + 2] ?? 0, y.rockAt[to * 3 + 2] ?? 0, t),
      ];
      return { ...r, p };
    });

    ex.rings = s.rings.map((r) => {
      const p = x.rings.find((o) => o.ring === r.ring) ?? r, q = y.rings.find((o) => o.ring === r.ring) ?? r;
      let out = this.rings.get(r.ring);
      if (!out) {
        out = { ...r.ring, data: new Float64Array(r.ring.count * 6), alive: r.alive };
        this.rings.set(r.ring, out);
      }
      const d = out.data;
      for (let i = 0; i < out.count; i++) {
        for (let k = 0; k < 3; k++) d[i * 6 + k] = lerp(p.at[i * 3 + k], q.at[i * 3 + k], t);
      }
      out.alive = r.alive;
      out.centre = lerp3(p.centre, q.centre, t);
      out.host = r.ring.host ? on(r.ring.host) : null;
      return out;
    });

    // the state of one thing in `first`, else in `then`, else as it is now
    const pick = <T>(first: Kept<T>[], then: Kept<T>[], ref: T, now: T): T => (first.find((k) => k[0] === ref) ?? then.find((k) => k[0] === ref))?.[1] ?? now;
    ex.blobs = s.blobs.map(([ref, v]) => {
      const p = pick(x.blobs, y.blobs, ref, v), q = pick(y.blobs, x.blobs, ref, v);
      return { ...v, pos: lerp3(p.pos, q.pos, t), radius: lerp(p.radius, q.radius, t) };
    });
    ex.shells = s.shells.map(([ref, v]) => {
      const p = pick(x.shells, y.shells, ref, v), q = pick(y.shells, x.shells, ref, v);
      return { ...v, centre: lerp3(p.centre, q.centre, t), radius: lerp(p.radius, q.radius, t) };
    });
    ex.embers = s.embers.map(([ref, v]) => {
      const p = pick(x.embers, y.embers, ref, v), q = pick(y.embers, x.embers, ref, v);
      return { ...v, p: lerp3(p.p, q.p, t) };
    });
    ex.marks = s.marks.map((m) => ({ ...m, body: on(m.body) }));
    ex.ripples = s.ripples.map((r) => ({ ...r, body: on(r.body) }));
    ex.paint = s.paint;
    ex.flash = lerp(x.wash, y.wash, t);
    const since = this.at - a.real;
    this.flashes = x.flashes.map((f) => ({ ...f, age: f.age + since })).filter((f) => f.age < f.life);
  }

  /** A cluster is drawn about its most massive body, enlarged as that body is. */
  private frameShown(f: { pos: V3; members: Body[] }): { primary: Body | null; at: V3; scale: number } {
    let primary: Body | null = null;
    for (const m of f.members) if (!primary || m.mass > primary.mass) primary = m;
    if (!primary) return { primary, at: f.pos, scale: 1 };
    return { primary, at: add(primary.dpos, mul(sub(f.pos, primary.pos), primary.factor)), scale: primary.factor };
  }

  /** The counterpart of Sandbox.share, after the scale system has placed bodies. */
  share(): void {
    for (const f of this.frames) {
      const { primary, scale } = this.frameShown(f);
      if (!primary) continue;
      for (const m of f.members) {
        if (m === primary) continue;
        m.dpos = add(primary.dpos, mul(sub(m.pos, primary.pos), scale));
        m.factor = scale;
        m.drawn = m.radius * scale;
      }
    }
  }

  /** Poses and lighting for this camera. */
  present(camera: V3): void {
    writePoses(this.view.poses, camera, this.time, this.sleepers, this.frames.map((f) => ({ frame: f.frame, ...this.frameShown(f) })));
    for (const [piece, uid] of this.owners) placeProxy(piece, this.ghosts.get(uid));
    this.view.followPasses = this.settle;
    this.settle = 1;
  }

  /** Spreads the particles of the instant shown into the buffers being drawn. */
  encode(enc: GPUCommandEncoder): void {
    this.buffers.blend(enc, this.shown.a, this.shown.b, this.shown.t);
  }
}
