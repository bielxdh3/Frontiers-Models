// Bodies that are being broken apart. Nearby bodies are turned into particles in
// a shared local frame that falls freely under the other bodies' gravity; when
// the matter calms it freezes into new whole bodies (and orbiting debris), and
// wakes again if something else strikes it.
//
// Nothing here scripts an outcome: every body, fragment and disc that results is
// read back from the simulated particles.

import { ParticleSim, G, type Attractor, type FrameStats, type SimField } from '../physics/sim';
import { instantiate, templateMaterials } from '../physics/instantiate';
import { COMPOSITIONS, MATERIALS } from '../physics/compositions';
import { pickTemplate } from '../physics/library';
import { bindTemplate, NEIGHBOURS, type TemplateBinding } from '../physics/binding';
import type { Template } from '../physics/templates';
import { ASLEEP, FIELD, MAX_FRAMES } from '../physics/sph.wgsl';
import { DUST, FRAME_POSE, POSES, POSE_FLOATS } from '../gfx/shaders/matter';
import type { MatterRenderer } from '../gfx/matter';
import { type V3, type Quat, add, sub, mul, len, dot, cross, norm, addScaled, qMul, qConj, qIdentity, qRotate, clamp } from '../core/math';
import { makeBody, type Body, type World } from '../world/world';
import type { BodyDef } from '../world/catalog';
import type { Piece, MatterView } from './pieces';

export const CAPACITY = 131072;
const EARTH = 5.97237e24;

export interface Cluster {
  frame: number;
  /** Frame origin, integrated by the N-body like a point mass. */
  pos: V3;
  vel: V3;
  mass: number;
  members: Body[];
  pieces: Set<Piece>;
  /** Simulated seconds since the last impact or disturbance. */
  quiet: number;
  /** Radius around the centre that holds three quarters of the mass, for framing. */
  spread: number;
}

interface Frozen {
  group: number;
  pivot: V3;
  q0: Quat;
  at: number; // simulation time of freezing
  pieces: Set<Piece>;
  dust: boolean;
}

interface Snapshot {
  count: number;
  posm: Float32Array;
  velu: Float32Array;
  info: Uint32Array;
  time: number;
}

export interface Absorbed {
  uid: number;
  mass: number;
  momentum: V3;
}

/** Radius holding three quarters of the matter, from a coarse log histogram. */
function spreadOf(P: Float32Array, idx: number[], centre: V3): number {
  const bins = new Float64Array(64);
  let total = 0;
  for (const i of idx) {
    const d = Math.hypot(P[i * 4] - centre[0], P[i * 4 + 1] - centre[1], P[i * 4 + 2] - centre[2]);
    const k = Math.min(63, Math.max(0, Math.floor(4 * Math.log2(d / 1e5))));
    bins[k] += P[i * 4 + 3];
    total += P[i * 4 + 3];
  }
  let sum = 0;
  for (let k = 0; k < 64; k++) {
    sum += bins[k];
    if (sum >= 0.75 * total) return 1e5 * 2 ** ((k + 1) / 4);
  }
  return 0;
}

/** Particles given to a body of this mass when it breaks on its own. */
function ownCount(b: Body): number {
  const c = b.def.composition;
  if (c === 'gas') return 24000;
  if (c === 'icegiant') return 16000;
  if (b.mass > 0.5 * EARTH) return 28000;
  if (b.mass > 0.05 * EARTH) return 16000;
  return b.mass > 1e22 ? 9000 : 6000;
}

export class Matter {
  readonly sim: ParticleSim;
  clusters: Cluster[] = [];
  private frozen = new Map<Body, Frozen>();
  private free: [number, number][] = [[0, CAPACITY]];
  private slots: boolean[] = new Array(64).fill(false);
  private groups: boolean[] = new Array(64).fill(false);
  private pieces = new Set<Piece>();
  /** Current owner (body uid) of every particle. */
  private owner = new Int32Array(CAPACITY);
  /** Bodies turned into particles so far: each gets the next colour. */
  private colours = 0;
  private bindings = new Map<string, TemplateBinding>();
  private infoCache = new Uint32Array(CAPACITY * 4);
  private dustData = new Float32Array(CAPACITY * 8);
  readonly view: MatterView = { pieces: [], poses: new Float32Array(POSES * POSE_FLOATS), live: false, particlesOnly: false };

  // stepping
  private vsig = 20000;
  private budget = 3;
  private nsPerStep = 0;
  private querySet: GPUQuerySet | null = null;
  private queryResolve!: GPUBuffer;
  private queryReads: { buf: GPUBuffer; busy: boolean; steps: number }[] = [];
  private pendingQuery: { buf: GPUBuffer; busy: boolean; steps: number } | null = null;
  private staging: { buf: GPUBuffer; busy: boolean }[] = [];
  private frameCounter = 0;
  private generation = 0;
  private analysisAt = 0;
  absorbed: Absorbed[] = [];
  /** Kilograms consumed by antimatter since last taken. */
  annihilated = 0;
  /** The last particle readback (a few frames old), for pointing at loose matter. */
  private lastSnap: Snapshot | null = null;
  /** Bodies the viewer is working with: capacity is never reclaimed from them. */
  keep: Set<Body> = new Set();
  /** Called when matter changes shape in the world (bodies born or destroyed). */
  onChange: () => void = () => {};

  constructor(
    private device: GPUDevice,
    private library: Map<string, Template>,
    private renderer: MatterRenderer,
    timestamps: boolean,
  ) {
    this.sim = new ParticleSim(device, CAPACITY);
    renderer.attach(this.sim);
    if (timestamps) {
      this.querySet = device.createQuerySet({ type: 'timestamp', count: 2 });
      this.queryResolve = device.createBuffer({ size: 16, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC });
      for (let i = 0; i < 4; i++) this.queryReads.push({ buf: device.createBuffer({ size: 16, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }), busy: false, steps: 0 });
    }
  }

  async init(progress?: (f: number) => void): Promise<void> {
    await this.sim.init();
    let done = 0;
    for (const [key, t] of this.library) {
      this.bindings.set(key, bindTemplate(t));
      progress?.(++done / this.library.size);
      // yield so the loading screen keeps painting
      if (done % 4 === 0) await new Promise((r) => setTimeout(r, 0));
    }
  }

  get busy(): boolean {
    return this.clusters.length > 0;
  }

  /** Particles the particle view draws: every one with mass. */
  get dotCount(): number {
    const s = this.lastSnap;
    let n = 0;
    for (const p of this.view.pieces) {
      // a body turned into particles since the last readback counts whole
      if (!s || p.start + p.count > s.count) {
        n += p.count;
        continue;
      }
      for (let i = p.start; i < p.start + p.count; i++) if (s.posm[i * 4 + 3] > 0) n++;
    }
    return n;
  }

  get liveCount(): number {
    let n = 0;
    for (const c of this.clusters) for (const p of c.pieces) n += p.count;
    return n;
  }

  get particleCount(): number {
    let n = 0;
    for (const p of this.pieces) n += p.count;
    return n;
  }

  /** The live cluster a body belongs to, if any. */
  clusterOf(b: Body): Cluster | undefined {
    return this.clusters.find((c) => c.members.includes(b));
  }

  isFrozen(b: Body): boolean {
    return this.frozen.has(b);
  }

  // ------------------------------------------------------------ allocation
  private alloc(n: number): number | null {
    for (let i = 0; i < this.free.length; i++) {
      const [a, b] = this.free[i];
      if (b - a >= n) {
        if (b - a === n) this.free.splice(i, 1);
        else this.free[i] = [a + n, b];
        return a;
      }
    }
    return null;
  }

  private dealloc(start: number, n: number): void {
    this.free.push([start, start + n]);
    this.free.sort((x, y) => x[0] - y[0]);
    for (let i = 0; i < this.free.length - 1; i++) {
      if (this.free[i][1] === this.free[i + 1][0]) {
        this.free[i][1] = this.free[i + 1][1];
        this.free.splice(i + 1, 1);
        i--;
      }
    }
  }

  private updateVolumes(): void {
    let max = 0, min = Infinity, mass = Infinity;
    for (const p of this.pieces) {
      const v0 = p.template.v0 * p.radius ** 3;
      max = Math.max(max, v0);
      min = Math.min(min, v0);
      mass = Math.min(mass, p.mass / p.count);
    }
    if (max > 0) {
      this.sim.maxV0 = max;
      this.sim.minV0 = min;
      if (this.pieces.size === 1) this.sim.massUnit = mass / 8;
    }
  }

  // ------------------------------------------------------------ making matter
  /** Turns a whole body into particles inside cluster `c`. Returns false if full. */
  private addPiece(c: Cluster, body: Body, count: number): boolean {
    const [key, t] = pickTemplate(this.library, body.def.composition, count);
    let start = this.alloc(t.count);
    if (start === null && this.reclaim(t.count)) start = this.alloc(t.count);
    const slot = this.slots.indexOf(false);
    if (start === null || slot < 0) {
      if (start !== null) this.dealloc(start, t.count);
      return false;
    }
    this.slots[slot] = true;
    const f = body.def.appearance.flattening ?? 0;
    let template = t;
    if (f > 0) {
      const pos = t.pos.slice();
      for (let i = 2; i < pos.length; i += 3) pos[i] *= 1 - f;
      template = { ...t, pos };
    }
    const rel = sub(body.pos, c.pos);
    const inst = instantiate(this.sim, template, {
      mass: body.mass,
      radius: body.radius,
      pos: rel,
      vel: sub(body.vel, c.vel),
      rotation: body.orientation,
      spin: body.omega,
      // the squashed body holds less volume: its materials must be that much denser
      volume: 1 - f,
      slot,
      frame: c.frame,
      source: body.uid,
      start,
    });
    const binding = this.bindings.get(key)!;
    const proxy = makeBody({ ...body.def, id: `matter-${body.uid}` }, `matter-${body.uid}-${slot}`);
    proxy.orientation = qIdentity();
    proxy.matter = true;
    // the skin is lit in world axes, where the ring plane is the planet's equator
    proxy.ringPole = qRotate(body.orientation, [0, 0, 1]);
    const piece: Piece = {
      key, template: t, binding, def: body.def, uid: body.uid, colour: this.colours++, slot, start, count: t.count,
      radius: body.radius, mass: body.mass, flattening: f, proxy, damage: 0,
    };
    const rest = new Float32Array(t.count * 4);
    for (let i = 0; i < t.count; i++) {
      rest[i * 4] = template.pos[i * 3];
      rest[i * 4 + 1] = template.pos[i * 3 + 1];
      rest[i * 4 + 2] = template.pos[i * 3 + 2];
      rest[i * 4 + 3] = binding.surface[i] + (t.layer[i] === 0 ? 2 : 0);
    }
    this.pieces.add(piece);
    c.pieces.add(piece);
    this.owner.fill(body.uid, start, start + t.count);
    this.infoCache.set(inst.info, start * 4);
    this.renderer.register(piece, rest, body.orientation);
    this.view.pieces.push(piece);
    this.updateVolumes();
    body.matter = true;
    return true;
  }

  private newCluster(bodies: Body[]): Cluster | null {
    let frame = -1;
    for (let f = 0; f < MAX_FRAMES; f++) if (!this.clusters.some((c) => c.frame === f)) { frame = f; break; }
    if (frame < 0) return null;
    let mass = 0;
    let pos: V3 = [0, 0, 0], vel: V3 = [0, 0, 0];
    for (const b of bodies) {
      mass += b.mass;
      pos = addScaled(pos, b.pos, b.mass);
      vel = addScaled(vel, b.vel, b.mass);
    }
    const c: Cluster = { frame, pos: mul(pos, 1 / mass), vel: mul(vel, 1 / mass), mass: 0, members: [], pieces: new Set(), quiet: 0, spread: 0 };
    this.clusters.push(c);
    return c;
  }

  /** Shifts a cluster's origin and velocity; particle coordinates move to match. */
  private rebase(c: Cluster, dp: V3, dv: V3): void {
    c.pos = add(c.pos, dp);
    c.vel = add(c.vel, dv);
    this.sim.applyImpulses([{ kind: FIELD.rebase, frame: c.frame, pos: dp, radius: 0, dir: dv }]);
  }

  /**
   * Brings bodies into one live cluster: new ones become particles, frozen ones
   * wake, live ones join. Returns the cluster, or null when out of capacity.
   */
  engage(bodies: Body[], world: World, gDial: number): Cluster | null {
    let c = bodies.map((b) => this.clusterOf(b)).find((x) => x !== undefined) ?? null;
    const fresh = bodies.filter((b) => this.clusterOf(b) !== c || !c);
    if (!fresh.length) return c;
    const created = !c;
    if (!c) c = this.newCluster(fresh);
    if (!c) return null;

    // particle counts in proportion to mass, so particles of the pair weigh alike
    const all = [...c.members, ...fresh];
    const big = all.reduce((a, b) => (b.mass > a.mass ? b : a));
    let bigCount = ownCount(big);
    if (fresh.some((b) => b !== big && b.mass > big.mass * 0.45)) bigCount = Math.min(bigCount, 16000);

    for (const b of fresh) {
      const other = this.clusterOf(b);
      if (other && other !== c) {
        this.join(c, other);
        continue;
      }
      // move the frame to the new barycentre before adding matter to it
      if (!created || c.members.length) {
        const total = c.mass + b.mass;
        if (total > 0) this.rebase(c, mul(sub(b.pos, c.pos), b.mass / total), mul(sub(b.vel, c.vel), b.mass / total));
      }
      const count = b === big ? bigCount : clamp(Math.round((bigCount * b.mass) / big.mass * 1.15), 1600, bigCount);
      let ok: boolean;
      if (this.frozen.has(b)) ok = this.wake(c, b);
      else ok = this.addPiece(c, b, count);
      if (!ok) continue;
      c.members.push(b);
      c.mass += b.mass;
    }
    c.quiet = 0;
    this.vsig = Math.max(this.vsig, this.estimateSpeed(c));
    this.sim.dirtyGravity = true;
    if (!c.members.length) {
      this.clusters.splice(this.clusters.indexOf(c), 1);
      return null;
    }
    // until the first readback places them, members ride their frame as they stand
    for (const m of c.members) this.offsets.set(m, { pos: sub(m.pos, c.pos), vel: sub(m.vel, c.vel), time: this.lastTime });
    this.setAttractors(world, gDial);
    this.generation++;
    this.onChange();
    return c;
  }

  private estimateSpeed(c: Cluster): number {
    let v = 0;
    for (const a of c.members) for (const b of c.members) v = Math.max(v, len(sub(a.vel, b.vel)));
    let escape = 0;
    for (const a of c.members) escape = Math.max(escape, Math.sqrt((2 * G * a.mass) / a.radius));
    return 1.3 * v + 1.6 * Math.max(escape, 9000);
  }

  private join(c: Cluster, other: Cluster): void {
    const total = c.mass + other.mass;
    const dp = mul(sub(other.pos, c.pos), other.mass / total);
    const dv = mul(sub(other.vel, c.vel), other.mass / total);
    this.rebase(c, dp, dv);
    // the other frame's coordinates are relative to its own origin
    this.sim.applyImpulses([{ kind: FIELD.join, frame: other.frame, pos: sub(c.pos, other.pos), radius: 0, dir: sub(c.vel, other.vel), extra: c.frame }]);
    for (const p of other.pieces) {
      c.pieces.add(p);
      for (let i = p.start; i < p.start + p.count; i++) this.infoCache[i * 4] = (this.infoCache[i * 4] & ~0x30000) | (c.frame << 16);
    }
    c.members.push(...other.members);
    c.mass = total;
    this.clusters.splice(this.clusters.indexOf(other), 1);
  }

  private wake(c: Cluster, b: Body): boolean {
    const f = this.frozen.get(b)!;
    const q = qMul(b.orientation, qConj(f.q0));
    const to = sub(b.pos, c.pos);
    const vel = sub(b.vel, c.vel);
    for (const p of f.pieces) {
      this.sim.wake(p.start, p.count, f.group, q, f.pivot, to, vel, b.omega, c.frame);
      c.pieces.add(p);
      // loose debris leaves its orbit and rejoins the simulation where it is now
      for (let i = p.start; i < p.start + p.count; i++) {
        const x = this.infoCache[i * 4];
        if (this.owner[i] !== b.uid || !(x & ASLEEP)) continue;
        if (x & DUST) {
          const [pos, v] = this.dustState(i, this.lastTime - f.at, G * b.mass);
          const posm = new Float32Array([to[0] + pos[0], to[1] + pos[1], to[2] + pos[2]]);
          this.device.queue.writeBuffer(this.sim.posm, i * 16, posm);
          const velu = new Float32Array([vel[0] + v[0], vel[1] + v[1], vel[2] + v[2]]);
          this.device.queue.writeBuffer(this.sim.velu, i * 16, velu);
          this.device.queue.writeBuffer(this.sim.info, i * 16, new Uint32Array([(x & ~(DUST | ASLEEP | 0xfe000000 | 0x30000)) | (c.frame << 16)]));
          this.infoCache[i * 4] = (x & ~(DUST | ASLEEP | 0xfe000000 | 0x30000)) | (c.frame << 16);
        } else {
          this.infoCache[i * 4] = (x & ~(ASLEEP | 0xfe000000 | 0x30000)) | (c.frame << 16);
        }
      }
    }
    this.groups[f.group] = false;
    this.frozen.delete(b);
    return true;
  }

  private dustState(i: number, t: number, gm: number): [V3, V3] {
    const d = this.dustData;
    const Pa: V3 = [d[i * 8], d[i * 8 + 1], d[i * 8 + 2]];
    const Qb: V3 = [d[i * 8 + 4], d[i * 8 + 5], d[i * 8 + 6]];
    const e = d[i * 8 + 3], M0 = d[i * 8 + 7];
    if (e < 0) return [addScaled(Pa, Qb, t), Qb];
    const a = len(Pa);
    const n = Math.sqrt(gm / (a * a * a));
    const M = (M0 + n * t) % (2 * Math.PI);
    let E = M + e * Math.sin(M);
    for (let k = 0; k < 12; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const pos = add(mul(Pa, Math.cos(E) - e), mul(Qb, Math.sin(E)));
    const rate = n / (1 - e * Math.cos(E));
    const vel = add(mul(Pa, -Math.sin(E) * rate), mul(Qb, Math.cos(E) * rate));
    return [pos, vel];
  }

  private lastTime = 0;

  // ------------------------------------------------------------ stepping
  /** Longest stable step and how many fit in one frame's GPU budget. */
  get stepSize(): number {
    const h = 1.05 * Math.cbrt(Math.max(this.sim.minV0, this.sim.maxV0 * 0.2));
    return (0.3 * h) / Math.max(this.vsig, 4000);
  }

  get spanPerFrame(): number {
    return this.busy ? this.stepSize * this.budget : Infinity;
  }

  /** Continuous force fields from the tool in hand, applied during this frame's steps. */
  setFields(list: SimField[]): void {
    this.sim.setFields(list);
  }

  /** Plans this frame's steps for a requested span of simulated time. */
  plan(requested: number): { steps: number; dt: number; span: number } {
    if (!this.busy || requested <= 0) return { steps: 0, dt: 0, span: Math.max(0, requested) };
    const dt = this.stepSize;
    let steps = Math.ceil(requested / dt - 1e-3);
    if (steps > this.budget) return { steps: this.budget, dt, span: this.budget * dt };
    steps = Math.max(1, steps);
    return { steps, dt: requested / steps, span: requested };
  }

  private setAttractors(world: World, gDial: number): void {
    const held = new Set<Body>();
    for (const c of this.clusters) for (const m of c.members) held.add(m);
    for (const c of this.clusters) {
      const list: { a: Attractor; w: number; uid: number }[] = [];
      for (const b of world.bodies) {
        if (held.has(b) || b.mass < 1e19 || b.hidden) continue;
        const rel = sub(b.pos, c.pos);
        const d = len(rel);
        const gm = G * b.mass * gDial;
        const kind = b.def.kind === 'blackhole' ? 1 : 0;
        list.push({ a: { pos: rel, radius: b.radius, gm, kind }, w: gm / d ** 3, uid: b.uid });
      }
      // other live clusters pull as points
      for (const o of this.clusters) {
        if (o === c) continue;
        const rel = sub(o.pos, c.pos);
        list.push({ a: { pos: rel, radius: 1, gm: G * o.mass * gDial, kind: 2 }, w: (G * o.mass) / len(rel) ** 3, uid: -1 });
      }
      list.sort((x, y) => y.w - x.w);
      this.sim.setFrameAttractors(c.frame, list.slice(0, 8).map((x) => x.a), list.slice(0, 8).map((x) => x.uid));
    }
  }

  /** Encodes this frame's particle steps; call once the N-body has advanced by the same span. */
  step(enc: GPUCommandEncoder, world: World, steps: number, dt: number, gDial: number): void {
    if (!steps || !this.busy) return;
    this.setAttractors(world, gDial);
    for (const c of this.clusters) c.quiet += steps * dt;
    const read = this.querySet ? this.queryReads.find((q) => !q.busy) : undefined;
    this.sim.step(enc, { dt, substeps: steps, gDial, cooling: 1, gravityEvery: 2 }, read ? this.querySet! : undefined);
    if (read) {
      read.busy = true;
      read.steps = steps;
      enc.resolveQuerySet(this.querySet!, 0, 2, this.queryResolve, 0);
      enc.copyBufferToBuffer(this.queryResolve, 0, read.buf, 0, 16);
      this.pendingQuery = read;
    }
  }

  /** After submitting the frame: read back timings, statistics and particles. */
  afterSubmit(world: World, time: number): void {
    this.lastTime = time;
    this.frameCounter++;
    const q = this.pendingQuery;
    this.pendingQuery = null;
    if (q) {
      q.buf.mapAsync(GPUMapMode.READ).then(
        () => {
          const t = new BigUint64Array(q.buf.getMappedRange());
          const ns = Number(t[1] - t[0]) / q.steps;
          q.buf.unmap();
          q.busy = false;
          if (ns > 0 && ns < 1e9) {
            this.nsPerStep = this.nsPerStep ? this.nsPerStep * 0.9 + ns * 0.1 : ns;
            // leave room in each frame for drawing
            const want = clamp(Math.floor(8.5e6 / this.nsPerStep), 1, 12);
            if (want !== this.budget && this.frameCounter % 10 === 0) this.budget += Math.sign(want - this.budget);
          }
        },
        () => (q.busy = false),
      );
    }
    if (!this.busy) return;
    const generation = this.generation;
    this.sim.readStats().then((s) => {
      if (s && generation === this.generation) this.applyStats(s);
    });
    if (this.frameCounter % 12 === 0) void this.snapshot(world, time);
  }

  private applyStats(s: FrameStats): void {
    this.annihilated += s.annihilatedUnits;
    if (s.maxSignalSpeed > 0) {
      // rise at once, relax slowly, so the step stays stable through impacts
      this.vsig = Math.max(s.maxSignalSpeed, this.vsig * 0.97);
    }
    for (const a of s.absorbed) {
      if (a.slot <= 0) continue;
      // momentum arrives relative to the frame the matter was in
      const v = this.clusters.find((c) => c.frame === a.frame)?.vel ?? [0, 0, 0];
      this.absorbed.push({ uid: a.slot, mass: a.mass, momentum: addScaled(a.momentum, v, a.mass) });
    }
  }

  private async snapshot(world: World, time: number): Promise<void> {
    const slot = this.staging.find((s) => !s.busy) ?? (this.staging.length < 2 ? this.addStaging() : undefined);
    if (!slot) return;
    slot.busy = true;
    const count = this.sim.count;
    const size = CAPACITY * 16;
    const enc = this.device.createCommandEncoder();
    enc.copyBufferToBuffer(this.sim.posm, 0, slot.buf, 0, count * 16);
    enc.copyBufferToBuffer(this.sim.velu, 0, slot.buf, size, count * 16);
    enc.copyBufferToBuffer(this.sim.info, 0, slot.buf, size * 2, count * 16);
    this.device.queue.submit([enc.finish()]);
    const generation = this.generation;
    try {
      await slot.buf.mapAsync(GPUMapMode.READ);
    } catch {
      slot.busy = false;
      return;
    }
    const data = slot.buf.getMappedRange();
    const snap: Snapshot = {
      count,
      posm: new Float32Array(data.slice(0, count * 16)),
      velu: new Float32Array(data.slice(size, size + count * 16)),
      info: new Uint32Array(data.slice(size * 2, size * 2 + count * 16)),
      time,
    };
    slot.buf.unmap();
    slot.busy = false;
    if (generation === this.generation) this.follow(world, snap);
  }

  private addStaging() {
    const s = { buf: this.device.createBuffer({ size: CAPACITY * 48, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }), busy: false };
    this.staging.push(s);
    return s;
  }

  // ------------------------------------------------------------ reading the matter
  /** Updates cluster frames and member positions, and freezes what has calmed. */
  private follow(world: World, snap: Snapshot): void {
    this.lastSnap = snap;
    for (const c of [...this.clusters]) {
      const idx = this.indices(c, snap);
      if (!idx.length) {
        if (!c.members.length) this.dissolve(world, c);
        continue;
      }
      let mass = 0, sx = 0, sy = 0, sz = 0, su = 0, sv = 0, sw = 0;
      const P = snap.posm, V = snap.velu;
      // barycentre of the matter, ignoring fragments that are long gone
      const reach = 60 * Math.max(...[...c.pieces].map((p) => p.radius));
      for (const i of idx) {
        const m = P[i * 4 + 3];
        const x = P[i * 4], y = P[i * 4 + 1], z = P[i * 4 + 2];
        if (x * x + y * y + z * z > reach * reach) continue;
        mass += m;
        sx += x * m;
        sy += y * m;
        sz += z * m;
        su += V[i * 4] * m;
        sv += V[i * 4 + 1] * m;
        sw += V[i * 4 + 2] * m;
      }
      if (mass <= 0) continue;
      const com: V3 = [sx / mass, sy / mass, sz / mass];
      const vel: V3 = [su / mass, sv / mass, sw / mass];
      c.mass = mass;
      c.spread = spreadOf(P, idx, com);
      if (len(com) > 2e5 || len(vel) > 5) this.rebase(c, com, vel);
      // where the bulk of each body's matter now is: flung debris does not drag it
      for (const b of c.members) {
        const own = idx.filter((i) => this.owner[i] === b.uid);
        if (!own.length) continue;
        let centre: V3 | null = null;
        let p: V3 = [0, 0, 0], v: V3 = [0, 0, 0], m = 0;
        for (let pass = 0; pass < 3; pass++) {
          m = 0;
          let px = 0, py = 0, pz = 0, vx = 0, vy = 0, vz = 0;
          const near = b.radius * (pass === 1 ? 2.2 : 1.5);
          for (const i of own) {
            const x = P[i * 4], y = P[i * 4 + 1], z = P[i * 4 + 2];
            if (centre && (x - centre[0]) ** 2 + (y - centre[1]) ** 2 + (z - centre[2]) ** 2 > near * near) continue;
            const w = P[i * 4 + 3];
            m += w;
            px += x * w;
            py += y * w;
            pz += z * w;
            vx += V[i * 4] * w;
            vy += V[i * 4 + 1] * w;
            vz += V[i * 4 + 2] * w;
          }
          p = [px, py, pz];
          v = [vx, vy, vz];
          if (m <= 0) break;
          centre = mul(p, 1 / m);
        }
        if (!centre || m <= 0) continue;
        this.offsets.set(b, { pos: sub(centre, com), vel: sub(mul(v, 1 / m), vel), time: snap.time });
      }
      this.measureDamage(c, snap);
    }
    if (snap.time - this.analysisAt > 600 || snap.time < this.analysisAt) {
      this.analysisAt = snap.time;
      for (const c of [...this.clusters]) if (c.quiet > 9000) this.tryFreeze(world, c, snap, false);
    }
  }

  private offsets = new Map<Body, { pos: V3; vel: V3; time: number }>();

  /** Particle indices of a cluster that are alive and simulated. */
  private indices(c: Cluster, snap: Snapshot): number[] {
    const out: number[] = [];
    for (const p of c.pieces) {
      for (let i = p.start; i < Math.min(p.start + p.count, snap.count); i++) {
        const x = snap.info[i * 4];
        if (snap.posm[i * 4 + 3] > 0 && !(x & ASLEEP) && ((x >> 16) & 3) === c.frame) out.push(i);
      }
    }
    return out;
  }

  private measureDamage(c: Cluster, snap: Snapshot): void {
    for (const p of c.pieces) {
      let cx = 0, cy = 0, cz = 0, n = 0;
      const end = Math.min(p.start + p.count, snap.count);
      for (let i = p.start; i < end; i++) {
        if (snap.posm[i * 4 + 3] <= 0) continue;
        cx += snap.posm[i * 4];
        cy += snap.posm[i * 4 + 1];
        cz += snap.posm[i * 4 + 2];
        n++;
      }
      if (!n) continue;
      cx /= n;
      cy /= n;
      cz /= n;
      let moved = 0, total = 0;
      for (let i = p.start; i < end; i += 3) {
        if (!p.binding.surface[i - p.start]) continue;
        total++;
        const r = Math.hypot(snap.posm[i * 4] - cx, snap.posm[i * 4 + 1] - cy, snap.posm[i * 4 + 2] - cz);
        const k = (i - p.start) * 3;
        // the rest shape of a spinning world is squashed along its axis
        const r0 = Math.hypot(p.template.pos[k], p.template.pos[k + 1], p.template.pos[k + 2] * (1 - p.flattening)) * p.radius;
        if (Math.abs(r - r0) > 0.07 * p.radius) moved++;
      }
      p.damage = Math.max(p.damage, total ? clamp((moved / total) * 2.2, 0, 1) : 0);
      p.proxy.hurt = p.damage;
    }
    for (const b of c.members) for (const p of c.pieces) if (p.uid === b.uid) b.hurt = Math.max(b.hurt, p.damage);
  }

  /** Positions members in the world from the latest readback (call every frame). */
  placeMembers(time: number): void {
    for (const c of this.clusters) {
      for (const b of c.members) {
        const o = this.offsets.get(b);
        if (o) {
          const dt = clamp(time - o.time, 0, 600);
          b.pos = add(c.pos, addScaled(o.pos, o.vel, dt));
          b.vel = add(c.vel, o.vel);
        }
      }
    }
  }

  // ------------------------------------------------------------ freezing
  /** Splits a calm cluster into whole bodies and orbiting debris. */
  private tryFreeze(world: World, c: Cluster, snap: Snapshot, force: boolean): boolean {
    const idx = this.indices(c, snap);
    if (idx.length < 8) {
      this.dissolve(world, c);
      return true;
    }
    const P = snap.posm, V = snap.velu;
    let spacing = 0;
    for (const p of c.pieces) spacing = Math.max(spacing, p.template.spacing * p.radius);
    const clumps = clump(P, idx, spacing * 1.35);
    const stats = clumps.map((members) => this.describe(members, snap));
    stats.sort((a, b) => b.mass - a.mass);
    const main = stats[0];
    const total = stats.reduce((s, x) => s + x.mass, 0);
    // settled? the main body must move as one solid
    if (!force && main.restless > (c.quiet > 36000 ? 420 : 150)) return false;
    const big = stats.filter((s, i) => i === 0 || (s.mass > total * 0.006 && s.members.length > 40));
    const small = stats.filter((s) => !big.includes(s));
    // companions still closing in are not settled yet
    for (let k = 1; k < big.length; k++) {
      const s = big[k];
      const rel = sub(s.com, main.com), v = sub(s.vel, main.vel);
      const d = len(rel);
      if (!force && d < 5 * main.radius && dot(rel, v) < 0 && periapsisOf(rel, v, G * (main.mass + s.mass)) < 1.3 * (main.radius + s.radius)) return false;
    }

    // ---- who becomes whom
    const taken = new Set<Body>();
    const assigned: { stat: (typeof stats)[number]; body: Body }[] = [];
    for (const s of big) {
      let best: Body | null = null, weight = 0;
      for (const b of c.members) {
        if (taken.has(b)) continue;
        let w = 0;
        for (const i of s.members) if (this.owner[i] === b.uid) w += P[i * 4 + 3];
        if (w > weight) {
          weight = w;
          best = b;
        }
      }
      const origin = this.originOf(c, this.majority(s.members));
      if (!best || weight < s.mass * 0.25) {
        best = makeBody(fragmentDef(origin.def, s.mass, s.radius), `fragment-${origin.def.id}`);
        best.fragment = true;
        best.orientation = origin.orientation;
        world.add(best);
      }
      taken.add(best);
      assigned.push({ stat: s, body: best });
    }

    const mainBody = assigned[0].body;
    const info = this.infoCache;
    let extra = 0;
    for (const entry of assigned) {
      const { stat: s, body } = entry;
      if (this.untouched(body, s.members)) {
        // nothing was disturbed: draw it whole again, sharp on every side
        body.pos = add(c.pos, s.com);
        body.vel = add(c.vel, s.vel);
        body.omega = s.omega;
        body.spinRate = len(s.omega);
        body.matter = false;
        for (const p of [...c.pieces]) if (p.uid === body.uid) this.releasePiece(p);
        continue;
      }
      const group = this.groups.indexOf(false, 1);
      if (group < 0) break;
      this.groups[group] = true;
      body.mass = s.mass;
      body.radius = s.radius;
      body.pos = add(c.pos, s.com);
      body.vel = add(c.vel, s.vel);
      body.omega = s.omega;
      body.spinRate = len(s.omega);
      body.matter = true;
      const f: Frozen = { group, pivot: s.com, q0: body.orientation, at: snap.time, pieces: new Set(), dust: false };
      for (const i of s.members) {
        info[i * 4] = (info[i * 4] & ~(0xfe000000 | DUST | 0x30000)) | ASLEEP | (group << 25) | (c.frame << 16);
        this.owner[i] = body.uid;
        f.pieces.add(this.pieceAt(i)!);
      }
      this.frozen.set(body, f);
    }

    // ---- loose matter: orbiting debris keeps circling, falling matter lands
    let home = this.frozen.get(mainBody);
    if (!home && small.length) {
      const group = this.groups.indexOf(false, 1);
      this.groups[group] = true;
      home = { group, pivot: main.com, q0: mainBody.orientation, at: snap.time, pieces: new Set(), dust: false };
      this.frozen.set(mainBody, home);
    }
    const mu = G * main.mass;
    for (const s of small) {
      if (!home) break;
      for (const i of s.members) {
        const r: V3 = [P[i * 4] - main.com[0], P[i * 4 + 1] - main.com[1], P[i * 4 + 2] - main.com[2]];
        const v: V3 = [V[i * 4] - main.vel[0], V[i * 4 + 1] - main.vel[1], V[i * 4 + 2] - main.vel[2]];
        const el = elements(r, v, mu);
        this.owner[i] = mainBody.uid;
        // escaping matter keeps flying in a straight line, marked by e < 0
        if (!el) this.dustData.set([r[0], r[1], r[2], -1, v[0], v[1], v[2], 0], i * 8);
        else this.dustData.set([...el.Pa, el.e, ...el.Qb, el.M0], i * 8);
        this.renderer.writeDust(i, this.dustData.subarray(i * 8, i * 8 + 8) as Float32Array<ArrayBuffer>);
        info[i * 4] = (info[i * 4] & ~(0xfe000000 | 0x30000)) | ASLEEP | DUST | (home.group << 25) | (c.frame << 16);
        home.pieces.add(this.pieceAt(i)!);
        home.dust = true;
        if (el) extra += P[i * 4 + 3];
      }
    }
    mainBody.mass += extra;

    for (const p of c.pieces) this.device.queue.writeBuffer(this.sim.info, p.start * 16, info.subarray(p.start * 4, (p.start + p.count) * 4));
    for (const b of c.members) {
      this.offsets.delete(b);
      if (!taken.has(b)) {
        this.frozen.delete(b);
        b.matter = false;
        world.remove(b);
      }
    }
    this.clusters.splice(this.clusters.indexOf(c), 1);
    this.generation++;
    this.onChange();
    return true;
  }

  /** A body whose own piece is complete, undisturbed and not mixed with anything else. */
  private untouched(body: Body, members: number[]): boolean {
    const own = [...this.pieces].filter((p) => p.uid === body.uid);
    if (own.length !== 1 || own[0].damage > 0.03 || own[0].skinned === false) return false;
    const p = own[0];
    let mine = 0;
    for (const i of members) if (i >= p.start && i < p.start + p.count) mine++;
    return mine > p.count * 0.99 && members.length < p.count * 1.01;
  }

  private pieceAt(i: number): Piece | undefined {
    for (const p of this.pieces) if (i >= p.start && i < p.start + p.count) return p;
    return undefined;
  }

  private majority(members: number[]): number {
    const count = new Map<number, number>();
    for (let k = 0; k < members.length; k += 4) {
      const u = this.owner[members[k]];
      count.set(u, (count.get(u) ?? 0) + 1);
    }
    let best = 0, n = 0;
    for (const [u, c] of count) if (c > n) { n = c; best = u; }
    return best;
  }

  private describe(members: number[], snap: Snapshot) {
    // scalar sums: a vector per particle would churn memory on every attempt
    const P = snap.posm, V = snap.velu;
    let mass = 0, cx = 0, cy = 0, cz = 0, ux = 0, uy = 0, uz = 0;
    for (const i of members) {
      const k = i * 4, m = P[k + 3];
      mass += m;
      cx += P[k] * m;
      cy += P[k + 1] * m;
      cz += P[k + 2] * m;
      ux += V[k] * m;
      uy += V[k + 1] * m;
      uz += V[k + 2] * m;
    }
    const com: V3 = [cx / mass, cy / mass, cz / mass];
    const vel: V3 = [ux / mass, uy / mass, uz / mass];
    // spin from angular momentum and the inertia tensor
    let lx = 0, ly = 0, lz = 0;
    const I = [0, 0, 0, 0, 0, 0]; // xx yy zz xy xz yz
    const radii = new Float64Array(members.length);
    let n = 0;
    for (const i of members) {
      const k = i * 4, m = P[k + 3];
      const x = P[k] - com[0], y = P[k + 1] - com[1], z = P[k + 2] - com[2];
      const u = V[k] - vel[0], v = V[k + 1] - vel[1], w = V[k + 2] - vel[2];
      lx += (y * w - z * v) * m;
      ly += (z * u - x * w) * m;
      lz += (x * v - y * u) * m;
      I[0] += m * (y * y + z * z);
      I[1] += m * (x * x + z * z);
      I[2] += m * (x * x + y * y);
      I[3] -= m * x * y;
      I[4] -= m * x * z;
      I[5] -= m * y * z;
      radii[n++] = Math.sqrt(x * x + y * y + z * z);
    }
    const omega = solve3(I, [lx, ly, lz]);
    let restless = 0;
    for (const i of members) {
      const k = i * 4;
      const x = P[k] - com[0], y = P[k + 1] - com[1], z = P[k + 2] - com[2];
      // what is left once the clump's rigid motion is taken away
      const du = V[k] - vel[0] - (omega[1] * z - omega[2] * y);
      const dv = V[k + 1] - vel[1] - (omega[2] * x - omega[0] * z);
      const dw = V[k + 2] - vel[2] - (omega[0] * y - omega[1] * x);
      restless += du * du + dv * dv + dw * dw;
    }
    radii.sort();
    const radius = radii[Math.floor(radii.length * 0.9)] * 1.06;
    return { members, mass, com, vel, omega, radius, restless: Math.sqrt(restless / members.length) };
  }

  /** Removes a cluster whose matter is all gone. */
  private dissolve(world: World, c: Cluster): void {
    for (const b of c.members) {
      world.remove(b);
      this.offsets.delete(b);
    }
    const pieces = [...c.pieces];
    this.clusters.splice(this.clusters.indexOf(c), 1);
    for (const p of pieces) {
      if (![...this.frozen.values()].some((f) => f.pieces.has(p))) this.releasePiece(p);
    }
    this.generation++;
    this.onChange();
  }

  /** Settles every live cluster now (scenario reset, leaving, or a forced calm). */
  calm(world: World, time: number): Promise<void> {
    return this.snapshot(world, time).then(() => {});
  }

  // ------------------------------------------------------------ working on matter
  /** Frees room by letting small far-gone fragments fade. */
  private reclaim(need: number): boolean {
    const small = [...this.frozen.keys()].filter((b) => !this.keep.has(b) && b.radius < 6e5).sort((a, b) => a.mass - b.mass);
    let freed = 0;
    for (const b of small) {
      const before = this.free.reduce((n, [a, z]) => n + z - a, 0);
      this.forget(b);
      b.alive = false;
      b.hidden = true;
      freed += this.free.reduce((n, [a, z]) => n + z - a, 0) - before;
      if (freed >= need * 1.2) break;
    }
    return freed > 0;
  }

  private originOf(c: Cluster, uid: number): { def: BodyDef; orientation: Quat } {
    const member = c.members.find((b) => b.uid === uid);
    if (member) return member;
    const piece = [...c.pieces].find((p) => p.uid === uid) ?? [...c.pieces][0];
    return { def: piece.def, orientation: qIdentity() };
  }

  /** The state of every particle right now. */
  private async fresh(): Promise<Snapshot> {
    const s = await this.sim.readParticles();
    return { ...s, time: this.lastTime };
  }

  /** Marks a cluster as being worked on, so it stays live and takes safe steps. */
  disturb(c: Cluster, speed = 12000): void {
    c.quiet = 0;
    this.vsig = Math.max(this.vsig, speed);
  }

  /** Pieces that hold some of this body's matter. */
  piecesOf(b: Body): Piece[] {
    const out: Piece[] = [];
    for (const p of this.pieces) {
      for (let i = p.start; i < p.start + p.count; i += 41) {
        if (this.owner[i] === b.uid) {
          out.push(p);
          break;
        }
      }
    }
    return out;
  }

  /** Applies one-shot blasts given in world coordinates to a cluster. */
  blast(c: Cluster, list: Omit<SimField, 'frame'>[], speed = 30000): void {
    this.sim.applyImpulses(list.map((f) => ({ ...f, pos: sub(f.pos as V3, c.pos), frame: c.frame })));
    this.disturb(c, speed);
    this.sim.dirtyGravity = true;
  }

  private writeInfo(p: Piece): void {
    this.device.queue.writeBuffer(this.sim.info, p.start * 16, this.infoCache.subarray(p.start * 4, (p.start + p.count) * 4));
  }

  /** Turns part of a live cluster into the rigid body `body`. */
  private freezeClump(c: Cluster, body: Body, members: number[], snap: Snapshot): boolean {
    const group = this.groups.indexOf(false, 1);
    if (group < 0) return false;
    this.groups[group] = true;
    const s = this.describe(members, snap);
    body.mass = s.mass;
    body.radius = s.radius;
    body.pos = add(c.pos, s.com);
    body.vel = add(c.vel, s.vel);
    body.omega = s.omega;
    body.spinRate = len(s.omega);
    body.matter = true;
    const f: Frozen = { group, pivot: s.com, q0: body.orientation, at: snap.time, pieces: new Set(), dust: false };
    for (const i of members) {
      this.infoCache[i * 4] = (this.infoCache[i * 4] & ~(0xfe000000 | DUST | 0x30000)) | ASLEEP | (group << 25) | (c.frame << 16);
      this.owner[i] = body.uid;
      const p = this.pieceAt(i);
      if (p) f.pieces.add(p);
    }
    for (const p of f.pieces) this.writeInfo(p);
    this.frozen.set(body, f);
    return true;
  }

  private massOf(members: number[], snap: Snapshot): number {
    let m = 0;
    for (const i of members) m += snap.posm[i * 4 + 3];
    return m;
  }

  private spacingOf(c: Cluster): number {
    let spacing = 0;
    for (const p of c.pieces) spacing = Math.max(spacing, p.template.spacing * p.radius);
    return spacing;
  }

  /**
   * Takes a body out of its live cluster as a rigid body that can be carried,
   * rescaled or cloned. Call with the clock paused.
   */
  async detach(world: World, body: Body): Promise<boolean> {
    const c = this.clusterOf(body);
    if (!c) return true;
    const generation = this.generation;
    const snap = await this.fresh();
    if (generation !== this.generation || !body.alive || !c.members.includes(body)) return false;
    const idx = this.indices(c, snap);
    const own = idx.filter((i) => this.owner[i] === body.uid);
    if (own.length < 8) return false;
    const clumps = clump(snap.posm, own, this.spacingOf(c) * 1.5);
    clumps.sort((a, b) => this.massOf(b, snap) - this.massOf(a, snap));
    const main = clumps[0];
    if (this.untouched(body, main)) {
      const s = this.describe(main, snap);
      body.pos = add(c.pos, s.com);
      body.vel = add(c.vel, s.vel);
      body.omega = s.omega;
      body.spinRate = len(s.omega);
      body.matter = false;
      for (const p of [...c.pieces]) if (p.uid === body.uid) this.releasePiece(p);
    } else if (!this.freezeClump(c, body, main, snap)) return false;
    c.members.splice(c.members.indexOf(body), 1);
    this.offsets.delete(body);
    c.mass = Math.max(0, c.mass - body.mass);
    if (!c.members.length && !this.indices(c, snap).some((i) => !(this.infoCache[i * 4] & ASLEEP))) this.dissolve(world, c);
    this.generation++;
    this.onChange();
    return true;
  }

  /** Where the nearest live particle under a ray is, in true space. */
  probe(origin: V3, dir: V3, angle: number, display: (c: Cluster) => { at: V3; scale: number }): V3 | null {
    const snap = this.lastSnap;
    if (!snap) return null;
    let best: V3 | null = null;
    let bestT = Infinity;
    for (const c of this.clusters) {
      const d = display(c);
      const o = mul(sub(origin, d.at), 1 / d.scale);
      const spacing = this.spacingOf(c);
      const idx = this.indices(c, snap);
      for (let k = 0; k < idx.length; k += 2) {
        const i = idx[k];
        const rx = snap.posm[i * 4] - o[0], ry = snap.posm[i * 4 + 1] - o[1], rz = snap.posm[i * 4 + 2] - o[2];
        const t = rx * dir[0] + ry * dir[1] + rz * dir[2];
        if (t <= 0 || t >= bestT) continue;
        const tol = Math.max(spacing * 1.2, t * angle);
        if (rx * rx + ry * ry + rz * rz - t * t > tol * tol) continue;
        bestT = t;
        best = add(c.pos, [snap.posm[i * 4], snap.posm[i * 4 + 1], snap.posm[i * 4 + 2]]);
      }
    }
    return best;
  }

  /**
   * The clump of live matter under a ray (in display space), made into a body
   * of its own. `display` gives each cluster's drawn origin and scale.
   */
  async grabAt(world: World, origin: V3, dir: V3, angle: number, display: (c: Cluster) => { at: V3; scale: number }): Promise<Body | null> {
    const snap = await this.fresh();
    let best: { c: Cluster; i: number } | null = null;
    let bestT = Infinity;
    for (const c of this.clusters) {
      const d = display(c);
      const o = mul(sub(origin, d.at), 1 / d.scale);
      const spacing = this.spacingOf(c);
      for (const i of this.indices(c, snap)) {
        const rx = snap.posm[i * 4] - o[0], ry = snap.posm[i * 4 + 1] - o[1], rz = snap.posm[i * 4 + 2] - o[2];
        const t = rx * dir[0] + ry * dir[1] + rz * dir[2];
        if (t <= 0 || t >= bestT) continue;
        const tol = Math.max(spacing * 0.8, t * angle);
        if (rx * rx + ry * ry + rz * rz - t * t > tol * tol) continue;
        bestT = t;
        best = { c, i };
      }
    }
    if (!best) return null;
    const { c } = best;
    const idx = this.indices(c, snap);
    const mine = clump(snap.posm, idx, this.spacingOf(c) * 1.35).find((g) => g.includes(best!.i));
    if (!mine || mine.length < 12) return null;
    const uid = this.majority(mine);
    const member = c.members.find((b) => b.uid === uid);
    if (member && mine.length > 0.5 * idx.filter((i) => this.owner[i] === uid).length) {
      return (await this.detach(world, member)) ? member : null;
    }
    const origin_ = this.originOf(c, uid);
    const s = this.describe(mine, snap);
    const body = makeBody(fragmentDef(origin_.def, s.mass, s.radius), `fragment-${origin_.def.id}`);
    body.fragment = true;
    body.orientation = origin_.orientation;
    body.drawn = body.radius;
    if (!this.freezeClump(c, body, mine, snap)) return null;
    world.add(body);
    c.mass = Math.max(0, c.mass - s.mass);
    this.generation++;
    this.onChange();
    return body;
  }

  /** Material values of a piece at its present mass and radius. */
  private setPieceMaterials(p: Piece): void {
    const list = templateMaterials(p.template, p.mass, p.radius, 1 - p.flattening);
    const names = p.composition ? [COMPOSITIONS[p.composition].core, COMPOSITIONS[p.composition].mantle] : null;
    list.forEach((m, k) => {
      if (names) {
        const spec = MATERIALS[names[k]];
        // keep the pressure profile that holds it in shape; change how it behaves
        m.gamma = spec.gamma;
        m.uMelt = spec.uMelt;
        m.uVap = spec.uVap;
      }
      this.sim.setMaterial(p.slot * 2 + k, m);
    });
  }

  /**
   * Changes the mass and size of a body that exists as matter (mass in kg,
   * radius in metres), keeping its shape and scars. Returns false when the body
   * is whole, in which case the caller just sets the numbers.
   */
  async scaleBody(world: World, body: Body, mass: number, radius: number): Promise<boolean> {
    if (this.clusterOf(body) && !(await this.detach(world, body))) return false;
    const f = this.frozen.get(body);
    if (!f) return false;
    const snap = await this.fresh();
    if (this.frozen.get(body) !== f) return false;
    const km = mass / body.mass, kr = radius / body.radius;
    for (const p of f.pieces) {
      const n = Math.min(p.count, snap.count - p.start);
      const posm = snap.posm.slice(p.start * 4, (p.start + n) * 4);
      const info = this.infoCache.slice(p.start * 4, (p.start + n) * 4);
      const infoF = new Float32Array(info.buffer);
      let own = 0, alive = 0;
      for (let k = 0; k < n; k++) {
        const i = p.start + k;
        if (posm[k * 4 + 3] <= 0) continue;
        alive++;
        if (this.owner[i] !== body.uid) continue;
        own++;
        posm[k * 4 + 3] *= km;
        if (info[k * 4] & DUST) {
          for (const o of [0, 1, 2, 4, 5, 6]) this.dustData[i * 8 + o] *= kr;
          this.renderer.writeDust(i, this.dustData.subarray(i * 8, i * 8 + 8) as Float32Array<ArrayBuffer>);
        } else {
          for (let a = 0; a < 3; a++) posm[k * 4 + a] = f.pivot[a] + (posm[k * 4 + a] - f.pivot[a]) * kr;
        }
        infoF[k * 4 + 2] *= kr ** 3;
      }
      this.sim.writeRange(p.start, posm, undefined, info);
      this.infoCache.set(info, p.start * 4);
      if (own > alive * 0.6) {
        p.radius *= kr;
        p.mass *= km;
        this.setPieceMaterials(p);
      }
    }
    body.mass = mass;
    body.radius = radius;
    this.updateVolumes();
    this.generation++;
    this.onChange();
    return true;
  }

  /** Changes what a body made of matter is made of; `def` carries the new looks. */
  async rematerial(world: World, body: Body, def: BodyDef, mass: number): Promise<boolean> {
    if (this.clusterOf(body) && !(await this.detach(world, body))) return false;
    if (!this.frozen.has(body)) return false;
    for (const p of this.piecesOf(body)) {
      p.def = def;
      p.proxy.def = { ...def, id: p.proxy.def.id };
      p.composition = def.composition;
    }
    body.def = def;
    await this.scaleBody(world, body, mass, body.radius);
    for (const p of this.piecesOf(body)) this.setPieceMaterials(p);
    if (def.composition === 'lava') {
      const snap = await this.fresh();
      const hot = MATERIALS.lava.uMelt * 1.15;
      for (const p of this.piecesOf(body)) {
        const n = Math.min(p.count, snap.count - p.start);
        const velu = snap.velu.slice(p.start * 4, (p.start + n) * 4);
        for (let k = 0; k < n; k++) if (this.owner[p.start + k] === body.uid) velu[k * 4 + 3] = Math.max(velu[k * 4 + 3], hot);
        this.sim.writeRange(p.start, undefined, velu);
      }
    }
    this.onChange();
    return true;
  }

  /** Gives `copy` its own set of `src`'s particles, scars, heat and all. */
  async copyBody(world: World, src: Body, copy: Body): Promise<boolean> {
    if (this.clusterOf(src) && !(await this.detach(world, src))) return false;
    const f = this.frozen.get(src);
    if (!f) return false;
    const snap = await this.fresh();
    if (this.frozen.get(src) !== f) return false;
    const group = this.groups.indexOf(false, 1);
    if (group < 0) return false;
    const made = new Set<Piece>();
    for (const p of f.pieces) {
      const n = Math.min(p.count, snap.count - p.start);
      let any = false;
      for (let k = 0; k < n && !any; k++) any = this.owner[p.start + k] === src.uid && snap.posm[(p.start + k) * 4 + 3] > 0;
      if (!any) continue;
      let start = this.alloc(p.count);
      if (start === null && this.reclaim(p.count)) start = this.alloc(p.count);
      const slot = this.slots.indexOf(false);
      if (start === null || slot < 0) {
        if (start !== null) this.dealloc(start, p.count);
        break;
      }
      this.slots[slot] = true;
      const posm = new Float32Array(p.count * 4), velu = new Float32Array(p.count * 4), info = new Uint32Array(p.count * 4);
      posm.set(snap.posm.subarray(p.start * 4, (p.start + n) * 4));
      velu.set(snap.velu.subarray(p.start * 4, (p.start + n) * 4));
      info.set(this.infoCache.subarray(p.start * 4, (p.start + n) * 4));
      for (let k = 0; k < p.count; k++) {
        const i = p.start + k;
        const mine = this.owner[i] === src.uid && posm[k * 4 + 3] > 0;
        if (!mine) posm[k * 4 + 3] = 0;
        const x = info[k * 4];
        const layer = (x >>> 20) & 1;
        const dust = x & DUST;
        info[k * 4] = ((slot * 2 + layer) | (slot << 8) | (layer << 20) | (x & 0x30000) | ASLEEP | (group << 25) | dust) >>> 0;
        info[k * 4 + 3] = copy.uid;
        this.owner[start + k] = mine ? copy.uid : 0;
        if (mine && dust) {
          this.dustData.copyWithin((start + k) * 8, i * 8, i * 8 + 8);
          this.renderer.writeDust(start + k, this.dustData.subarray((start + k) * 8, (start + k) * 8 + 8) as Float32Array<ArrayBuffer>);
        }
      }
      this.sim.put(start, posm, velu, info);
      this.infoCache.set(info, start * 4);
      this.sim.setMaterial(slot * 2, this.sim.material(p.slot * 2));
      this.sim.setMaterial(slot * 2 + 1, this.sim.material(p.slot * 2 + 1));
      const proxy = makeBody({ ...p.proxy.def, id: `matter-${copy.uid}` }, `matter-${copy.uid}-${slot}`);
      proxy.orientation = qIdentity();
      proxy.matter = true;
      proxy.hurt = p.proxy.hurt;
      proxy.ringPole = p.proxy.ringPole;
      const piece: Piece = { ...p, uid: copy.uid, colour: this.colours++, slot, start, proxy };
      this.pieces.add(piece);
      this.renderer.register(piece, this.restOf(piece), copy.orientation);
      this.renderer.copySkin(p.start, start, p.count);
      this.view.pieces.push(piece);
      made.add(piece);
    }
    if (!made.size) return false;
    this.groups[group] = true;
    this.frozen.set(copy, { group, pivot: f.pivot, q0: f.q0, at: f.at, pieces: made, dust: f.dust });
    copy.matter = true;
    copy.hurt = src.hurt;
    this.updateVolumes();
    this.generation++;
    this.onChange();
    return true;
  }

  private restOf(p: Piece): Float32Array<ArrayBuffer> {
    const t = p.template;
    const rest = new Float32Array(t.count * 4);
    const squash = 1 - p.flattening;
    for (let i = 0; i < t.count; i++) {
      rest[i * 4] = t.pos[i * 3];
      rest[i * 4 + 1] = t.pos[i * 3 + 1];
      rest[i * 4 + 2] = t.pos[i * 3 + 2] * squash;
      rest[i * 4 + 3] = p.binding.surface[i] + (p.skinned !== false && t.layer[i] === 0 ? 2 : 0);
    }
    return rest;
  }

  /**
   * Turns painted matter into a body: `points` are offsets from `body.pos` in
   * metres, one per particle, `spacing` apart. Gravity does the rest.
   */
  addShape(world: World, body: Body, points: Float32Array, spacing: number, heat: number, gDial: number): boolean {
    const n = points.length / 3;
    if (n < 8) return false;
    let start = this.alloc(n);
    if (start === null && this.reclaim(n)) start = this.alloc(n);
    const slot = this.slots.indexOf(false);
    const c = start !== null && slot >= 0 ? this.newCluster([body]) : null;
    if (start === null || !c) {
      if (start !== null) this.dealloc(start, n);
      return false;
    }
    this.slots[slot] = true;
    const R = body.radius;
    const [, ref] = pickTemplate(this.library, body.def.composition, n);
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) pos[i] = points[i] / R;
    const template: Template = { ...ref, count: n, pos, layer: new Uint8Array(n).fill(1), v0: (4 * Math.PI) / 3 / n, spacing: spacing / R };
    const self = new Uint32Array(n * NEIGHBOURS);
    for (let i = 0; i < self.length; i++) self[i] = Math.floor(i / NEIGHBOURS);
    const binding: TemplateBinding = { neighbours: self, surface: new Uint8Array(n), mesh: { vertices: new ArrayBuffer(0), indices: new Uint32Array(0) } };
    const inst = instantiate(this.sim, template, {
      mass: body.mass, radius: R, pos: sub(body.pos, c.pos), vel: sub(body.vel, c.vel), rotation: qIdentity(), spin: body.omega,
      slot, frame: c.frame, source: body.uid, heat, start,
    });
    const proxy = makeBody({ ...body.def, id: `matter-${body.uid}` }, `matter-${body.uid}-${slot}`);
    proxy.orientation = qIdentity();
    proxy.matter = true;
    const piece: Piece = {
      key: `shape-${body.uid}-${n}`, template, binding, def: body.def, uid: body.uid, colour: this.colours++, slot, start, count: n,
      radius: R, mass: body.mass, flattening: 0, proxy, damage: 0, skinned: false,
    };
    this.pieces.add(piece);
    c.pieces.add(piece);
    this.owner.fill(body.uid, start, start + n);
    this.infoCache.set(inst.info, start * 4);
    this.renderer.register(piece, this.restOf(piece), qIdentity());
    this.view.pieces.push(piece);
    c.members.push(body);
    c.mass += body.mass;
    body.matter = true;
    this.updateVolumes();
    this.vsig = Math.max(this.vsig, this.estimateSpeed(c));
    this.setAttractors(world, gDial);
    this.generation++;
    this.onChange();
    return true;
  }

  // ------------------------------------------------------------ drawing
  /**
   * Writes the pose table and places the lighting proxies.
   * `display` gives each cluster's drawn origin and scale for this frame.
   */
  present(world: World, camera: V3, time: number, display: (c: Cluster) => { at: V3; scale: number }): void {
    this.view.live = this.busy;
    writePoses(this.view.poses, camera, time, this.sleeping(), this.clusters.map((c) => ({ frame: c.frame, ...display(c) })));
    const bodies = new Map<number, Body>();
    for (const b of world.bodies) bodies.set(b.uid, b);
    for (const p of this.view.pieces) placeProxy(p, this.ownerOf(p, bodies));
  }

  /** Matter held still, each lot with the body it rides on. */
  sleeping(): Sleeper[] {
    return [...this.frozen].filter(([b]) => b.alive).map(([body, f]) => ({ body, group: f.group, q0: f.q0, pivot: f.pivot, at: f.at }));
  }

  /** The body that owns most of a piece (by sampling its particles). */
  ownerOf(p: Piece, bodies: Map<number, Body>): Body | undefined {
    for (let i = p.start; i < p.start + p.count; i += 97) {
      const b = bodies.get(this.owner[i]);
      if (b) return b;
    }
    return undefined;
  }

  // ------------------------------------------------------------ removal
  /** A body left the scene: its matter goes with it. */
  forget(b: Body): void {
    const c = this.clusterOf(b);
    if (c) {
      c.members.splice(c.members.indexOf(b), 1);
      c.mass = Math.max(0, c.mass - b.mass);
    }
    const f = this.frozen.get(b);
    if (f) {
      this.groups[f.group] = false;
      this.frozen.delete(b);
    }
    for (const p of [...this.pieces]) {
      let alive = 0;
      for (let i = p.start; i < p.start + p.count; i++) {
        if (this.owner[i] === b.uid) {
          this.owner[i] = 0;
          this.device.queue.writeBuffer(this.sim.posm, i * 16 + 12, new Float32Array([0]));
        } else if (this.owner[i] !== 0) alive++;
      }
      if (!alive) this.releasePiece(p);
    }
    if (c && !c.members.length && !c.pieces.size) this.clusters.splice(this.clusters.indexOf(c), 1);
    this.generation++;
  }

  private releasePiece(p: Piece): void {
    this.sim.erase(p.start, p.count);
    this.dealloc(p.start, p.count);
    this.slots[p.slot] = false;
    this.pieces.delete(p);
    this.view.pieces.splice(this.view.pieces.indexOf(p), 1);
    for (const c of this.clusters) c.pieces.delete(p);
    for (const f of this.frozen.values()) f.pieces.delete(p);
    this.renderer.release(p);
    this.updateVolumes();
  }

  clear(): void {
    for (const p of [...this.pieces]) this.releasePiece(p);
    this.sim.clear();
    this.clusters = [];
    this.frozen.clear();
    this.offsets.clear();
    this.free = [[0, CAPACITY]];
    this.slots.fill(false);
    this.groups.fill(false);
    this.owner.fill(0);
    this.absorbed = [];
    this.annihilated = 0;
    this.lastSnap = null;
    this.vsig = 20000;
    this.colours = 0;
    this.generation++;
  }
}

/** Matter held still, as the pose table needs it. */
export interface Sleeper {
  body: Body;
  group: number;
  q0: Quat;
  pivot: V3;
  at: number;
}

/** Where every sleeping group and every live frame is drawn, camera relative. */
export function writePoses(poses: Float32Array<ArrayBuffer>, camera: V3, time: number, sleepers: Sleeper[], frames: { frame: number; at: V3; scale: number }[]): void {
  for (const f of sleepers) {
    const b = f.body;
    const q = qMul(b.orientation, qConj(f.q0));
    // a molten surface keeps glowing for weeks
    const cool = Math.exp(-Math.max(0, time - f.at) / 2.6e6);
    poses.set([q[0], q[1], q[2], q[3], b.dpos[0] - camera[0], b.dpos[1] - camera[1], b.dpos[2] - camera[2], b.factor, f.pivot[0], f.pivot[1], f.pivot[2], cool, time - f.at, G * b.mass, b.radius * 0.99, 0], f.group * POSE_FLOATS);
  }
  for (const d of frames) poses.set([0, 0, 0, 1, d.at[0] - camera[0], d.at[1] - camera[1], d.at[2] - camera[2], d.scale, 0, 0, 0, 1, 0, 0, 0, 0], (FRAME_POSE + d.frame) * POSE_FLOATS);
}

/** Lighting and culling of a piece follow the body that owns it. */
export function placeProxy(p: Piece, owner: Body | undefined): void {
  if (!owner) return;
  const proxy = p.proxy;
  proxy.pos = owner.pos;
  proxy.dpos = owner.dpos;
  proxy.factor = owner.factor;
  proxy.drawn = p.radius * owner.factor;
}

/** Friends-of-friends grouping: particles closer than `link` belong together. */
function clump(posm: Float32Array, idx: number[], link: number): number[][] {
  // typed arrays throughout: this runs on tens of thousands of particles mid-collision
  const n = idx.length;
  let size = 16;
  while (size < n * 2) size *= 2;
  const heads = new Int32Array(size).fill(-1), next = new Int32Array(n), parent = new Int32Array(n);
  const hash = (x: number, y: number, z: number) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (size - 1);
  const find = (k: number): number => {
    while (parent[k] !== k) {
      parent[k] = parent[parent[k]];
      k = parent[k];
    }
    return k;
  };
  const l2 = link * link;
  for (let k = 0; k < n; k++) {
    parent[k] = k;
    const i = idx[k] * 4;
    const x = posm[i], y = posm[i + 1], z = posm[i + 2];
    const cx = Math.floor(x / link), cy = Math.floor(y / link), cz = Math.floor(z / link);
    // only particles already entered are here, so each pair is met once
    for (let dz = -1; dz <= 1; dz++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          for (let j = heads[hash(cx + dx, cy + dy, cz + dz)]; j >= 0; j = next[j]) {
            const o = idx[j] * 4;
            const ex = posm[o] - x, ey = posm[o + 1] - y, ez = posm[o + 2] - z;
            if (ex * ex + ey * ey + ez * ez > l2) continue;
            const p = find(k), q = find(j);
            if (p !== q) parent[p] = q;
          }
        }
      }
    }
    const own = hash(cx, cy, cz);
    next[k] = heads[own];
    heads[own] = k;
  }
  const groups = new Map<number, number[]>();
  for (let k = 0; k < n; k++) {
    const r = find(k);
    const g = groups.get(r);
    if (g) g.push(idx[k]);
    else groups.set(r, [idx[k]]);
  }
  return [...groups.values()];
}

function solve3(I: number[], L: V3): V3 {
  const [a, b, c, d, e, f] = I; // xx yy zz xy xz yz
  const det = a * (b * c - f * f) - d * (d * c - f * e) + e * (d * f - b * e);
  if (!Number.isFinite(det) || det === 0) return [0, 0, 0];
  const x = (L[0] * (b * c - f * f) - d * (L[1] * c - f * L[2]) + e * (L[1] * f - b * L[2])) / det;
  const y = (a * (L[1] * c - L[2] * f) - L[0] * (d * c - f * e) + e * (d * L[2] - L[1] * e)) / det;
  const z = (a * (b * L[2] - f * L[1]) - d * (d * L[2] - e * L[1]) + L[0] * (d * f - b * e)) / det;
  // a tiny clump can give meaningless rates
  const w = Math.hypot(x, y, z);
  return w < 0.002 ? [x, y, z] : mul([x, y, z], 0.002 / w);
}

function periapsisOf(r: V3, v: V3, mu: number): number {
  const h = len(cross(r, v));
  const energy = dot(v, v) / 2 - mu / len(r);
  const e = Math.sqrt(Math.max(0, 1 + (2 * energy * h * h) / (mu * mu)));
  return (h * h) / (mu * (1 + e));
}

/** Elliptic orbit about a point mass, or null when unbound. */
function elements(r: V3, v: V3, mu: number): { Pa: V3; Qb: V3; e: number; M0: number } | null {
  const d = len(r);
  const v2 = dot(v, v);
  const a = 1 / (2 / d - v2 / mu);
  if (!(a > 0) || a > 2e10) return null;
  const h = cross(r, v);
  const ev = sub(mul(cross(v, h), 1 / mu), mul(r, 1 / d));
  const e = Math.min(len(ev), 0.98);
  const P = e > 1e-6 ? norm(ev) : norm(r);
  const Q = norm(cross(norm(h), P));
  const x = dot(r, P), y = dot(r, Q);
  const b = a * Math.sqrt(1 - e * e);
  const E = Math.atan2(y / b, x / a + e);
  return { Pa: mul(P, a), Qb: mul(Q, b), e, M0: E - e * Math.sin(E) };
}

function fragmentDef(origin: BodyDef, mass: number, radius: number): BodyDef {
  const big = radius > 1e6;
  return {
    ...origin,
    id: `fragment-${origin.id}`,
    kind: big ? 'dwarf' : 'asteroid',
    name: { en: `${origin.name.en} fragment`, pt: `Fragmento de ${origin.name.pt}` },
    mass,
    radius,
    parent: undefined,
    appearance: { ...origin.appearance, atmosphere: undefined, rings: undefined, plume: undefined, height: undefined, clouds: undefined, flattening: 0 },
    blurb: {
      en: `Matter torn from ${origin.name.en}, gathered into a new body by its own gravity.`,
      pt: `Matéria arrancada de ${origin.name.pt}, reunida num novo corpo pela própria gravidade.`,
    },
    facts: { en: [], pt: [] },
  };
}

