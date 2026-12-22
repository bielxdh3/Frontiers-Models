// Matter: which bodies are made of particles right now, where those particles live, and how they come and go.
//
// A particle is in one of three states. In a domain it is simulated in full. In a resting body it lies frozen in the
// body's own frame, exactly as the simulation left it, so nothing changes to the eye. Adrift, it is loose debris that
// touches nothing and only follows gravity. Matter moves between these states; it is never replaced by a picture.
import { BU, type Gpu, Kernel, Readback, storage } from '../gpu/kit.ts';
import { type Q4, type V3, add, clamp, cross, dist, dot, len, lerp, mad, mul, norm, qAxis, qConj, qIdent, qMul, qNorm, qRot, smooth, sub } from '../math.ts';
import type { Look } from '../app/looks.ts';
import type { Body, World } from '../app/world.ts';
import type { ClusterJob, ClusterResult, Clump as Found, ThinJob, ThinResult } from './cluster.worker.ts';
import { GAS_STIFF, HS, type Template, loadTemplate } from './build.ts';
import { G, Mat, MATERIALS } from './materials.ts';
import type { Clump } from './nbody.ts';
import { type Layer, type Profile, TAB, type ThermalSpec, sample, softness, solveProfile } from './profile.ts';
import { SKIN_K, type SkinTable, buildSkin } from './skin.ts';
import { DEFAULT_STEP, type ExtDef, MatterSolver, type RootDiag, type SlotDef } from './solver.ts';
import * as W from './wgsl-matter.ts';
import { MAX_DOMAINS, MAX_EXT, MAX_ROOTS } from './wgsl.ts';

/** mark of a body whose matter has gone into something else */
export const GONE = -1;
export const BLOCK = 2048, FLAG = 0x80000000, NAMES = 786432, BANK = 393216, RELICS = 64;
export const TEMPLATES = [6144, 12288, 24576, 49152, 73728];

/** Where some particles came from: remembers the surface they had, so that skins can go on showing it. */
export interface Relic { slot: number; n: number; base: number; R: number; polar: number; tpl: Tpl | null; restT: Float32Array; surfT: number; look: Look | null; id: string; uid: number; seed: number; material: number | null; cuts: { n: V3; d: number }[]; share: number; gas: boolean }
interface Tpl extends Template { gpu: GPUBuffer; skin: SkinTable; near: GPUBuffer }
export interface Shell { relic: Relic; owner: Domain | Resting; side: number; buf: GPUBuffer; uni: GPUBuffer; fresh: boolean; done: boolean; /** frames left in which a resting skin still settles into its new frame */ left: number; visible: boolean; groups: Map<string, GPUBindGroup> }

export interface Tracked { body: Body; c: V3; v: V3; R: number; ratio: number; m0: number; R0: number; mass: number; w: V3; stir: number; /** relic slots the body was made of */ slots: number[]; heat: number; heat0: number; broken: number; axis: V3; hot: V3; glow: number; quiet: number; /** small constant distance between the centre of the particles and the centre of the drawing */ off: V3 | null; /** 1 for a ball, 0 for a disc, a rod or a heap of pieces */ round: number }
export interface Domain { id: number; org: V3; vel: V3; start: number; end: number; pieces: Piece[]; bodies: Tracked[]; tau: number; scale: number; age: number; real: number; calm: number; touched: number; asked: boolean; clumps: Clump[]; stirred: boolean; injected: boolean; /** how often its deep interior has been made coarser, and when it was last violent */ thinned: number; calmer: number; /** seconds in which the machine could not keep up with it */ heavy: number; /** relics some of its particles may come from */ slots: Set<number>; /** gas torn from a star: it never forms bodies, and is drawn along with this one */ near?: Body | null; free?: boolean }
interface Piece { kind: 'keep' | 'bank' | 'fill' | 'raw'; start: number; count: number; list?: number; pivot?: V3; q?: Q4; offset?: V3; vel?: V3; omega?: V3; rigid?: boolean; /** the list holds pairs that become one particle each */ join?: boolean; warm?: number; fill?: FillSpec; raw?: Raw }
interface FillSpec { relic: Relic; prof: Profile; center: V3; vel: V3; omega: V3; q: Q4; warm: number; frost: number }
export interface Raw { pos: Float32Array; vel: Float32Array; mat: Uint32Array; hold: Float32Array; ref: Uint32Array }
/** A body at rest that keeps the particles it is made of. */
export interface Resting { id: number; body: Body; start: number; count: number; blocks: [number, number]; slots: number[]; coolAt: number; heat: number }
/** Loose debris: no contact any more, only gravity. */
export interface Adrift { id: number; org: V3; vel: V3; start: number; count: number; blocks: [number, number]; born: number; mass: number; near: Body | null; fade: number; slots: number[]; /** seconds it has been drifting */ real: number; /** in a replay it lies among the moving particles, not in the bank */ moved?: boolean; /** glowing gas of a star: how far it reaches */ spread?: number }

/** Tool action on the matter of one domain; see BRUSH for the meaning of each number. */
export interface Op { shape: 'ball' | 'beam' | 'side' | 'all' | 'front'; soft?: number; at: V3; radius: number; axis?: V3; length?: number; along?: number; out?: number; swirl?: number; pull?: number; heat?: number; toT?: number; cool?: number; remove?: number; slot?: number; crack?: boolean; open?: boolean; boiling?: boolean; /** velocity the matter is carried off with, and how completely, 0..1 */ drive?: V3; grip?: number; onEaten?: (mass: number) => void }
const SHAPES = { ball: 0, beam: 1, side: 2, all: 3, front: 4 };

export interface MatterEvents { gone(b: Body, into: Body | null): void; swallowed(by: Body, mass: number, energy: number, dir: V3): void; born(b: Body): void; rested(b: Body): void }

let nextId = 1;
export class Matter {
  readonly solver: MatterSolver;
  // resting and drifting particles
  bPos: GPUBuffer; bVel: GPUBuffer; bMat: GPUBuffer; bHold: GPUBuffer; bRef: GPUBuffer; bSurf: GPUBuffer; bKin: GPUBuffer;
  names: GPUBuffer; private listBuf: GPUBuffer; private part: GPUBuffer; private sums: GPUBuffer; private eaten: GPUBuffer; private landed: GPUBuffer; /** particles hidden under whole skin need no drawing of their own */ veil: GPUBuffer; bVeil: GPUBuffer;
  readonly domains: Domain[] = []; readonly resting: Resting[] = []; readonly adrift: Adrift[] = [];
  readonly relics: (Relic | undefined)[] = new Array(RELICS); shells: Shell[] = [];
  private tpl = new Map<number, Tpl>(); private gasTpl = new Map<number, Tpl>(); readonly k: Record<string, Kernel> = {}; private profiles = new Map<string, Profile>(); private sumsOf = new Map<string, number>();
  private nameFree: [number, number][] = [[0, NAMES]]; private bankFree: [number, number][] = [[0, BANK / BLOCK]];
  dirty = false; /** counts how often the particles have been laid out anew */ layout = 0; /** called before that happens, while the old arrangement still stands */ onLayout: ((enc: GPUCommandEncoder) => void) | null = null; private ops: { d: Domain; op: Op }[] = []; private fresh = new Set<number>();
  private trackRead: Readback; private eatenRead: Readback; private worker: Worker; private jobs = new Map<number, (r: ClusterResult | ThinResult) => void>(); private snapBuf: GPUBuffer | null = null; private snapBusy = false;
  private trash: { b: GPUBuffer; at: number }[] = []; private uniforms: { b: GPUBuffer; size: number }[] = []; private uniNext = 0; frameNo = 0;
  /** what is known about the last finished frames */
  diag: RootDiag[] = []; limit = 0.004; private owed = 0; stepsNow = 0; alive = 0; time = 0;
  gravity = 1;
  /** bodies about to meet something: they stay awake */
  awaited = new Set<Body>();
  events: MatterEvents = { gone: () => {}, swallowed: () => {}, born: () => {}, rested: () => {} };
  private callbacks: (() => void)[] = [];
  /** particles granted to a large body; lowered on slower machines */
  detail = 49152;

  constructor(readonly gpu: Gpu, capacity = 131072) {
    const d = gpu.device; this.solver = new MatterSolver(gpu, capacity);
    const v = (n: string) => storage(d, n, BANK * 16); this.bPos = v('bPos'); this.bVel = v('bVel'); this.bMat = v('bMat'); this.bHold = v('bHold'); this.bRef = v('bRef'); this.bSurf = v('bSurf'); this.bKin = v('bKin');
    this.names = storage(d, 'names', NAMES * 4); this.listBuf = storage(d, 'lists', capacity * 4 * 2); this.part = storage(d, 'trackPart', MAX_ROOTS * W.MAX_TRACK * 96); this.sums = storage(d, 'trackSum', W.MAX_TRACK * 96);
    this.veil = storage(d, 'veil', capacity * 4); this.bVeil = storage(d, 'bVeil', BANK * 4); this.eaten = storage(d, 'eaten', W.MAX_OPS * 4); this.landed = storage(d, 'landed', 24 * 4);
    this.trackRead = new Readback(d, 'track', W.MAX_TRACK * 96, 4); this.eatenRead = new Readback(d, 'eaten', W.MAX_OPS * 4, 4);
    this.worker = new Worker(new URL('./cluster.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e: MessageEvent<ClusterResult | ThinResult>) => { const f = this.jobs.get(e.data.id); this.jobs.delete(e.data.id); f?.(e.data); };
  }

  // ---------------------------------------------------------------- preparation
  static readonly prepareSteps = 23 + 13 + TEMPLATES.length * 2;
  async compile(step: () => void) {
    const d = this.gpu.device, mk = (n: string, code: string, b: ('u' | 'r' | 'w')[]) => { this.k[n] = new Kernel(d, n, code, 'main', b); };
    mk('fill', W.FILL, ['u', 'r', 'w', 'w', 'w', 'w', 'w', 'w']); mk('moveA', W.MOVE_A, ['u', 'r', 'r', 'r', 'r', 'w', 'w', 'w']); mk('moveB', W.MOVE_B, ['u', 'r', 'r', 'r', 'r', 'w', 'w', 'w', 'r']); mk('moveC', W.MOVE_C, ['u', 'r', 'r', 'w']);
    mk('kill', W.KILL, ['u', 'w']); mk('scale', W.SCALE, ['u', 'w', 'w', 'w', 'w', 'w']); mk('retag', W.RETAG, ['u', 'w']); mk('map', W.MAP, ['u', 'r', 'r', 'w']); mk('brush', W.BRUSH, ['u', 'w', 'w', 'w', 'w', 'r', 'w', 'r']); mk('track', W.TRACK, ['u', 'r', 'r', 'r', 'r', 'r', 'w']); mk('trackSum', W.TRACK_SUM, ['u', 'r', 'w']);
    mk('drift', W.DRIFT, ['u', 'w', 'w', 'w', 'w']); mk('skin', W.SKIN, ['u', 'r', 'r', 'r', 'r', 'r', 'w', 'w']);
    await Promise.all([this.solver.compile(() => step()), ...Object.values(this.k).map((k) => k.compile().then(step))]);
  }
  async prepare(step: () => void) {
    const d = this.gpu.device;
    for (const [n, kind] of TEMPLATES.flatMap((n) => [[n, 'ball'], [n, 'gas']] as const)) {
      const t = await loadTemplate(n, kind), skin = buildSkin(t), p = new Float32Array(n * 4); for (let i = 0; i < n; i++) { p[i * 4] = t.pos[i * 3]; p[i * 4 + 1] = t.pos[i * 3 + 1]; p[i * 4 + 2] = t.pos[i * 3 + 2]; p[i * 4 + 3] = t.g[i]; }
      const gpu = storage(d, `tpl${n}`, p.byteLength), near = storage(d, `near${n}`, skin.index.byteLength); d.queue.writeBuffer(gpu, 0, p); d.queue.writeBuffer(near, 0, skin.index as Uint32Array<ArrayBuffer>);
      (kind === 'gas' ? this.gasTpl : this.tpl).set(n, { ...t, gpu, near, skin }); step(); await new Promise((r) => setTimeout(r));
    }
  }

  // ---------------------------------------------------------------- interiors
  layersOf(b: Body): { layers: Layer[]; thermal: ThermalSpec } {
    if (b.material === null) return { layers: b.layers, thermal: b.thermal };
    const m = b.material as Mat, t = b.thermal, warm = m === Mat.Lava; return { layers: [{ mat: m, to: 1 }], thermal: warm ? { surface: 1.7, mantle: 1.8, core: 2.4 } : { surface: Math.min(t.surface, MATERIALS[m].Tm * 0.8 || t.surface), mantle: Math.min(t.mantle, (MATERIALS[m].Tm || 9) * 0.85), core: Math.min(t.core, (MATERIALS[m].Tm || 9) * 1.3) } };
  }
  profileOf(b: Body): Profile {
    const { layers, thermal } = this.layersOf(b), key = [b.mass.toPrecision(5), b.radius.toPrecision(5), ...layers.map((l) => `${l.mat}:${l.to}`), thermal.mantle, thermal.core].join('|');
    let p = this.profiles.get(key); if (!p) { p = solveProfile(b.mass, b.radius, layers, thermal, softness(b.mass, b.radius, layers)); if (this.profiles.size > 200) this.profiles.clear(); this.profiles.set(key, p); } return p;
  }
  private massSum(p: Profile, t: Template): number { // so that the particles add up to the body's real mass
    if (p.layers.every((l) => l.mat === Mat.Gas)) return p.mass / t.g.reduce((a, b) => a + b, 0);
    const V = (4 / 3) * Math.PI * p.radius ** 3 / t.n; let s = 0; for (let i = 0; i < t.n; i++) s += sample(p.rho, Math.min(1, Math.hypot(t.pos[i * 3], t.pos[i * 3 + 1], t.pos[i * 3 + 2]))); return p.mass / (s * V);
  }

  // ---------------------------------------------------------------- queries
  domainOf(b: Body | null | undefined): Domain | undefined { return b && b.matter !== null ? this.domains.find((d) => d.id === b.matter) : undefined; }
  tracked(b: Body): Tracked | undefined { return this.domainOf(b)?.bodies.find((t) => t.body === b); }
  restOf(b: Body): Resting | undefined { return b.rest === null ? undefined : this.resting.find((r) => r.id === b.rest); }
  get busy() { return this.domains.length > 0; }
  /** Everything that attracts but is not a whole body. */
  clumps(): Clump[] { return this.domains.flatMap((d) => d.clumps); }

  // ---------------------------------------------------------------- waking up
  private slotFree(): number { for (let i = 0; i < RELICS; i++) if (!this.relics[i]) return i; return -1; }
  private take(list: [number, number][], n: number, again = true): number { for (const f of list) if (f[1] >= n) { const s = f[0]; f[0] += n; f[1] -= n; return s; } if (again && this.limbo.length) { this.thaw(true); this.onForget(); return this.take(list, n, false); } return -1; }
  /** Room that has been given up is not written over while a replay may still want to show what lies there. */
  private limbo: { list: [number, number][]; s: number; n: number; at: number }[] = []; memory: { now: number; oldest: number } | null = null; onForget: () => void = () => {};
  private free(list: [number, number][], s: number, n: number) { if (this.memory) this.limbo.push({ list, s, n, at: this.memory.now }); else this.give(list, s, n); }
  private thaw(all = false) { for (const l of [...this.limbo]) if (all || !this.memory || this.memory.oldest > l.at) { this.limbo.splice(this.limbo.indexOf(l), 1); this.give(l.list, l.s, l.n); } }
  private give(list: [number, number][], s: number, n: number) { list.push([s, n]); list.sort((a, b) => a[0] - b[0]); for (let i = 0; i + 1 < list.length;) if (list[i][0] + list[i][1] === list[i + 1][0]) { list[i][1] += list[i + 1][1]; list.splice(i + 1, 1); } else i++; for (let i = list.length - 1; i >= 0; i--) if (!list[i][1]) list.splice(i, 1); }
  /** Particles a body gets: as many as the budget allows, and enough for the smaller partner to have a shape of its own. */
  private choose(b: Body, largest: number, room: number): number {
    const share = b.mass / largest, crowd = this.used(), want = this.detail * (share > 0.5 ? 1 : share > 0.25 ? 0.5 : share > 0.006 ? 0.25 : 0.125) * (crowd > 90000 ? 0.25 : crowd > 58000 ? 0.5 : 1); /* the more there is already, the coarser what comes next */ let n = TEMPLATES[0]; for (const t of TEMPLATES) if (t <= want * 1.01 && t <= room) n = t; return n;
  }
  /** simulated particles that exist right now, in motion, at rest and adrift */
  get total(): number { return this.alive + this.resting.reduce((a, r) => a + r.count, 0) + this.adrift.reduce((a, r) => a + r.count, 0); }
  used(): number { return this.domains.reduce((a, d) => a + Math.ceil(d.pieces.reduce((s, p) => s + p.count, 0) / BLOCK) * BLOCK, 0); }

  /** Turns whole bodies into matter, all in one domain. Nothing visible changes: same outline, map, rotation and light. */
  wake(bodies: Body[], lookOf: (b: Body) => Look, largest = 0, most = Infinity): Domain | null {
    const list = bodies.filter((b) => b.alive && b.kind !== 'star' && b.kind !== 'blackhole'); if (!list.length) return null;
    const known = [...new Set(list.map((b) => this.domainOf(b)).filter((d): d is Domain => !!d))], todo = list.filter((b) => b.matter === null);
    if (!todo.length && known.length === 1) { known[0].touched = 0; known[0].calm = 0; return known[0]; }
    if (!known.length && this.domains.length >= MAX_DOMAINS) { const at = list[0].pos, near = this.domains.map((x) => ({ x, d: dist(x.org, at) / Math.max(x.scale, list[0].radius) })).sort((p, q) => p.d - q.d)[0]; if (near.d > 60) return null; known.push(near.x); } // all places are taken: it joins a group close by
    let D = known[0]; const big = Math.max(largest, ...list.map((b) => b.mass), ...known.flatMap((k) => k.bodies.map((t) => t.m0)));
    if (!D) {
      const m = list.reduce((a, b) => a + b.mass, 0), c = mul(list.reduce<V3>((a, b) => mad(a, b.pos, b.mass), [0, 0, 0]), 1 / m), v = mul(list.reduce<V3>((a, b) => mad(a, b.vel, b.mass), [0, 0, 0]), 1 / m);
      D = { id: nextId++, org: c, vel: v, start: 0, end: 0, pieces: [], bodies: [], tau: 1, scale: 1, age: 0, real: 0, calm: 0, touched: 0, asked: false, clumps: [], stirred: false, injected: false, thinned: 0, calmer: 0, heavy: 0, slots: new Set() }; this.domains.push(D);
    }
    for (const o of known.slice(1)) this.join(D, o);
    for (const b of todo.sort((a, c) => c.mass - a.mass)) {
      const R = this.restOf(b), c = sub(b.pos, D.org), v = sub(b.vel, D.vel); let count = 0, own: number[] = [];
      if (R) { own = [...R.slots];
        if (this.used() + R.count > this.solver.capacity) continue; count = R.count;
        D.pieces.push({ kind: 'bank', start: R.start, count: R.count, pivot: [0, 0, 0], q: [...b.q] as Q4, offset: c, vel: v, omega: [...b.omega] as V3, rigid: true, warm: this.coolingOf(R) });
        for (const s of this.shells) if (s.owner === R) { s.owner = D; s.done = false; s.groups.clear(); } this.resting.splice(this.resting.indexOf(R), 1); this.free(this.bankFree, R.blocks[0], R.blocks[1]); b.rest = null;
      } else {
        const room = this.solver.capacity - this.used(); if (room < TEMPLATES[0]) continue; const n = this.choose(b, big, Math.min(room, most)); let slot = this.slotFree(); while (slot < 0 && this.makeRoom()) slot = this.slotFree(); let base = slot < 0 ? -1 : this.take(this.nameFree, n); while (slot >= 0 && base < 0 && this.makeRoom()) base = this.take(this.nameFree, n); if (slot < 0 || base < 0) continue;
        const prof = this.profileOf(b), T = (prof.layers.every((l) => l.mat === Mat.Gas) ? this.gasTpl : this.tpl).get(n)!, look = lookOf(b), restT = new Float32Array(20); for (let i = 0; i < 20; i++) restT[i] = sample(prof.T, Math.min(1, 0.75 + i / 76)) + b.heat * this.hotness(0.75 + i / 76); count = n;
        const relic: Relic = { slot, n, base, R: b.radius, polar: b.polar, tpl: T, restT, surfT: this.layersOf(b).thermal.surface + b.heat, look, id: b.id, uid: b.uid, seed: b.seed, material: b.material, cuts: [], share: 1, gas: prof.layers.every((l) => l.mat === Mat.Gas) }; this.relics[slot] = relic; this.fresh.add(slot); own = [slot];
        D.pieces.push({ kind: 'fill', start: 0, count: n, fill: { relic, prof, center: c, vel: v, omega: [...b.omega] as V3, q: [...b.q] as Q4, warm: b.heat, frost: b.frost } }); this.shell(relic, D, 0);
      }
      for (const s of own) D.slots.add(s); b.matter = D.id; const tau = Math.sqrt(b.radius ** 3 / (G * b.mass)); D.tau = D.bodies.length ? Math.min(D.tau, tau) : tau; 
      D.bodies.push({ body: b, c, v, R: b.radius, R0: b.radius, ratio: 0, m0: b.mass, mass: b.mass, w: [...b.omega] as V3, stir: 0, slots: own, heat: 0, heat0: -1, broken: 0, axis: [0, 0, 1], hot: [0, 0, 0], glow: 0, quiet: 0, off: null, round: 1 }); void count;
    }
    D.bodies.sort((a, b) => b.mass - a.mass); D.scale = D.bodies[0]?.R ?? D.scale; D.touched = 0; D.calm = 0; D.asked = false; this.dirty = true; this.limit = Math.min(this.limit, 0.0045 * D.tau); return D.bodies.length ? D : null;
  }
  private hotness(f: number) { const t = clamp((f - 0.55) / 0.45, 0, 1); return t * t * (3 - 2 * t); }
  /** Two groups of matter meet and become one. */
  join(a: Domain, b: Domain) {
    if (a === b) return; const o = sub(b.org, a.org), v = sub(b.vel, a.vel);
    for (const p of b.pieces) a.pieces.push({ ...p, pivot: p.pivot ?? [0, 0, 0], offset: add(p.offset ?? [0, 0, 0], o), vel: add(p.vel ?? [0, 0, 0], v), ...(p.fill ? { fill: { ...p.fill, center: add(p.fill.center, o), vel: add(p.fill.vel, v) } } : {}) });
    for (const t of b.bodies) { t.c = add(t.c, o); t.v = add(t.v, v); t.body.matter = a.id; a.bodies.push(t); } for (const s of this.shells) if (s.owner === b) s.owner = a;
    a.tau = Math.min(a.tau, b.tau); a.scale = Math.max(a.scale, b.scale); a.calm = 0; a.touched = 0; a.asked = false; for (const s of b.slots) a.slots.add(s); a.stirred ||= b.stirred; a.injected ||= b.injected; this.domains.splice(this.domains.indexOf(b), 1); this.dirty = true;
  }
  /** Matter made from scratch: painted shapes, torn gas, thrown rock. Arrays are in the domain's frame. */
  inject(D: Domain, raw: Raw, o: { id: string; seed: number; R: number; gas?: boolean }): Relic | null {
    const n = raw.pos.length / 4, slot = this.slotFree(); if (slot < 0 || this.used() + n > this.solver.capacity) return null; const base = this.take(this.nameFree, Math.ceil(n / 256) * 256); if (base < 0) return null;
    for (let i = 0; i < n; i++) { raw.mat[i * 4 + 3] = (raw.mat[i * 4 + 3] & 15) | (slot << 4); raw.ref[i * 4 + 3] = (raw.ref[i * 4 + 3] & 15) | (slot << 4) | (i << 10); }
    const relic: Relic = { slot, n: Math.ceil(n / 256) * 256, base, R: o.R, polar: 1, tpl: null, restT: new Float32Array(20), surfT: 0, look: null, id: o.id, uid: -1, seed: o.seed, material: null, cuts: [], share: 1, gas: !!o.gas }; this.relics[slot] = relic;
    D.slots.add(slot); D.pieces.push({ kind: 'raw', start: 0, count: n, raw }); D.injected = true; D.stirred = true; D.touched = 0; D.calm = 0; D.asked = false; this.dirty = true; return relic;
  }
  /** An empty domain, for matter that is about to be made. */
  open(org: V3, vel: V3, scale: number, tau: number): Domain { const D: Domain = { id: nextId++, org, vel, start: 0, end: 0, pieces: [], bodies: [], tau, scale, age: 0, real: 0, calm: 0, touched: 0, asked: false, clumps: [], stirred: true, injected: true, thinned: 0, calmer: 0, heavy: 0, slots: new Set() }; this.domains.push(D); return D; }

  private shell(relic: Relic, owner: Domain | Resting, side: number, from?: Shell): Shell | null {
    if (!relic.tpl || !relic.look) return null; const d = this.gpu.device, bytes = relic.tpl.skin.verts * 64, buf = storage(d, `skin-${relic.id}`, bytes), s: Shell = { relic, owner, side, buf, uni: d.createBuffer({ size: 256, usage: BU.UNIFORM | BU.COPY_DST }), fresh: !from, done: false, left: 5, visible: true, groups: new Map() };
    if (from) this.copies.push([from.buf, buf, bytes]); this.shells.push(s); return s;
  }
  private copies: [GPUBuffer, GPUBuffer, number][] = [];
  private dropShell(s: Shell) { this.shells.splice(this.shells.indexOf(s), 1); this.trash.push({ b: s.buf, at: this.frameNo }, { b: s.uni, at: this.frameNo }); }

  // ---------------------------------------------------------------- tools
  act(D: Domain, op: Op) { if (this.ops.length < W.MAX_OPS) this.ops.push({ d: D, op }); D.touched = 0; D.calm = 0; D.stirred = true; D.asked = false; }
  /** Parts a body along a plane. Skins are cut exactly; the plane is remembered in the material itself. */
  cut(D: Domain, at: V3, n: V3) {
    for (const r of new Set(this.shells.filter((s) => s.owner === D).map((s) => s.relic))) {
      const t = D.bodies.find((x) => x.body.uid === r.uid); if (!t || r.cuts.length >= 2) continue; // older cuts have long since melted into the wound
      const nl = qRot(qConj(t.body.q), n), w: V3 = [nl[0], nl[1], nl[2] * r.polar], l = len(w), d = dot(sub(at, t.c), n) / (r.R * l); if (Math.abs(d) > 0.985) continue;
      const bit = 1 << r.cuts.length; r.cuts.push({ n: mul(w, 1 / l), d }); for (const s of this.shells.filter((x) => x.owner === D && x.relic === r)) this.shell(r, D, s.side | bit, s);
    }
    D.stirred = true;
  }

  // ---------------------------------------------------------------- one frame
  /** The longest time the matter can follow in one frame, ks. */
  maxAdvance(): number { return this.busy ? Math.max(0, this.maxSteps() * this.limit * 0.86 - this.owed) : Infinity; }
  /** substeps per frame this machine has proved it can take; raised and lowered by what a whole frame really costs */
  allow = 2;
  private maxSteps() { return clamp(Math.floor(this.allow), 1, 24); }
  /** Told after every frame how long the graphics card worked on it. */
  afford(ms: number) { if (!(ms > 0) || this.stepsNow < 1) return; const full = this.stepsNow >= Math.floor(this.allow); if (ms > 14.5) this.allow -= 0.22; else if (ms > 12.8) this.allow -= 0.04; else if (full && ms < 11.2) this.allow += 0.05; this.allow = clamp(this.allow, 1, 24); }

  private uni(data: ArrayBuffer | ArrayBufferView): GPUBuffer {
    const bytes = data.byteLength, size = bytes <= 256 ? 256 : 4096; let u = this.uniforms.slice(this.uniNext).findIndex((x) => x.size === size); if (u >= 0) { u += this.uniNext; const t = this.uniforms[u]; this.uniforms[u] = this.uniforms[this.uniNext]; this.uniforms[this.uniNext] = t; } else { this.uniforms.splice(this.uniNext, 0, { b: this.gpu.device.createBuffer({ size, usage: BU.UNIFORM | BU.COPY_DST }), size }); }
    const b = this.uniforms[this.uniNext++].b; this.gpu.device.queue.writeBuffer(b, 0, data as ArrayBuffer); return b;
  }
  private run(p: GPUComputePassEncoder, k: string, x: number, ...b: GPUBuffer[]) { p.setPipeline(this.k[k].pipeline); p.setBindGroup(0, this.k[k].bind(...b)); p.dispatchWorkgroups(x); }

  /** Lays the particles out anew after bodies woke, met, parted or came to rest. */
  private rebuild(enc: GPUCommandEncoder) {
    this.onLayout?.(enc); const S = this.solver, d = this.gpu.device, old = S.n; let at = 0;
    if (old > 0) for (const [a, b] of [[S.idPos, S.sPos], [S.idVel, S.sVel], [S.idMat, S.sMat], [S.idHold, S.sHold], [S.idSurf, S.sNrm], [S.idRef, S.sRef]]) enc.copyBufferToBuffer(a, 0, b, 0, old * 16);
    const raws: [Raw, number][] = [], p = enc.beginComputePass({ label: 'rebuild' });
    for (const D of this.domains) {
      D.start = at; const merged: Piece = { kind: 'keep', start: at, count: 0 };
      for (const x of D.pieces) {
        const wg = Math.ceil(x.count / 256);
        if (x.kind === 'fill') this.run(p, 'fill', wg, this.fillUni(x.fill!, at), x.fill!.relic.tpl!.gpu, S.idPos, S.idVel, S.idMat, S.idHold, S.idRef, S.idSurf);
        else if (x.kind === 'raw') raws.push([x.raw!, at]);
        else {
          const bank = x.kind === 'bank', u = this.moveUni(x, at); this.run(p, 'moveA', wg, u, this.listBuf, bank ? this.bPos : S.sPos, bank ? this.bVel : S.sVel, bank ? this.bSurf : S.sNrm, S.idPos, S.idVel, S.idSurf);
          this.run(p, 'moveB', wg, u, this.listBuf, bank ? this.bMat : S.sMat, bank ? this.bHold : S.sHold, bank ? this.bRef : S.sRef, S.idMat, S.idHold, S.idRef, bank ? this.bPos : S.sPos);
        }
        at += x.count;
      }
      const end = Math.ceil(at / BLOCK) * BLOCK; if (end > at) this.run(p, 'kill', Math.ceil((end - at) / 256), this.uni(new Uint32Array([at, end, 0, 0])), S.idPos); D.end = end; at = end; merged.count = end - D.start; D.pieces = [merged];
    }
    p.end(); S.n = at; this.layout++; this.dirty = false;
    for (const [r, o] of raws) { // made on the CPU: goes through a staging buffer so that it lands in the right order
      const n = r.pos.length / 4, st = d.createBuffer({ size: n * 80, usage: BU.COPY_SRC | BU.COPY_DST }); [r.pos, r.vel, r.mat, r.hold, r.ref].forEach((a, i) => d.queue.writeBuffer(st, i * n * 16, a as Float32Array<ArrayBuffer>));
      [S.idPos, S.idVel, S.idMat, S.idHold, S.idRef].forEach((b, i) => enc.copyBufferToBuffer(st, i * n * 16, b, o * 16, n * 16)); enc.clearBuffer(S.idSurf, o * 16, n * 16); this.trash.push({ b: st, at: this.frameNo });
    }
    if (at > 0) this.map(enc, 0, at, false);
  }
  private map(enc: GPUCommandEncoder, lo: number, hi: number, bank: boolean) {
    const u = new Uint32Array(20); u.set([lo, hi, bank ? FLAG : 0, 0]); this.relics.forEach((r, i) => { if (r) u[4 + i] = r.base; }); const all = new Uint32Array(4 + 64); all.set(u.subarray(0, 4)); this.relics.forEach((r, i) => { if (r) all[4 + i] = r.base; });
    const p = enc.beginComputePass({ label: 'names' }); this.run(p, 'map', Math.ceil((hi - lo) / 256), this.uni(all), bank ? this.bPos : this.solver.idPos, bank ? this.bRef : this.solver.idRef, this.names); p.end();
  }
  private fillUni(f: FillSpec, dst: number): GPUBuffer {
    const a = new ArrayBuffer(48 + 80 + 32 + 202 * 16), F = new Float32Array(a), U = new Uint32Array(a), { relic: r, prof: P } = f, t = r.tpl!, V = ((4 / 3) * Math.PI * r.R ** 3) / t.n, L = P.layers, e2 = 1 - r.polar ** 2, e = Math.sqrt(Math.max(0, e2)), /* a flattened body is squeezed harder than the round one its profile was made for (Maclaurin's spheroid) */ flat = e > 0.05 ? (3 / e2) * (1 - (Math.sqrt(1 - e2) * Math.asin(e)) / e) : 1, bias = r.gas ? r.polar ** 2 * flat - 1 : (1 + 0.055 * Math.min(1, Math.max(0, P.eta[0] - 1) / 0.6)) * flat - 1;
    U.set([dst, t.n, r.slot, r.gas ? 1 : 0]); F.set([...f.center, r.R, ...f.vel, HS * t.spacing * r.R, ...f.omega, r.polar, ...f.q], 4); F.set([this.massSum(P, t), bias, P.Kscale * (r.gas ? GAS_STIFF[t.n] : 1), V, P.rho[0], f.warm, f.frost, 0], 20);
    F.set([L[0]?.to ?? 1, L[1]?.to ?? 1, L[2]?.to ?? 1, 1], 28); U.set([L[0].mat, (L[1] ?? L[0]).mat, (L[2] ?? L[1] ?? L[0]).mat, (L[2] ?? L[1] ?? L[0]).mat], 32); for (let i = 0; i <= TAB; i++) F.set([P.rho[i], P.eta[i], P.P[i], P.T[i]], 36 + i * 4); F.set([P.rho[TAB], P.eta[TAB], P.P[TAB], P.T[TAB]], 36 + 201 * 4); return this.uni(a);
  }
  private moveUni(x: Piece, dst: number): GPUBuffer {
    const a = new ArrayBuffer(96), F = new Float32Array(a), U = new Uint32Array(a); U.set([x.list ?? x.start, dst, x.count, (x.list !== undefined ? 1 : 0) | (x.rigid ? 2 : 0) | (x.join ? 4 : 0)]); F.set([...(x.pivot ?? [0, 0, 0]), x.warm ?? 1, ...(x.q ?? [0, 0, 0, 1]), ...(x.offset ?? [0, 0, 0]), 0, ...(x.vel ?? [0, 0, 0]), 0, ...(x.omega ?? [0, 0, 0]), 0], 4); return this.uni(a);
  }

  /**
   * Advances all matter by dt together with the whole bodies, whose motion over the same time is already known:
   * `was` gives where they stood when the frame began. Returns callbacks for after the submit.
   */
  encode(enc: GPUCommandEncoder, world: World, was: Map<Body | Domain | Adrift, { pos: V3; vel: V3 }>, dt: number, real: number, cool: number) {
    const S = this.solver; this.frameNo++; this.uniNext = 0; this.callbacks = []; if (this.limbo.length) this.thaw(); this.clock += dt; this.lately = dt;
    for (const R of this.resting) R.coolAt += dt;
    while (this.trash.length && this.trash[0].at < this.frameNo - 4) this.trash.shift()!.b.destroy();
    for (const D of this.domains) { D.age += dt; D.real += real; D.touched += real; }
    const rebuilt = this.dirty; if (rebuilt) this.rebuild(enc);
    for (const [a, b, n] of this.copies) enc.copyBufferToBuffer(a, 0, b, 0, n); this.copies = [];
    if (S.n > 0 && (dt > 0 || this.owed > 1e-9 || this.ops.length || rebuilt)) {
      const touched = this.ops.length > 0; if (touched) this.brush(enc);
      const advance = dt + this.owed, ext: ExtDef[][] = this.domains.map((D) => this.extOf(world, D, was, dt, this.owed)), fresh = this.fresh.size > 0; this.owed = 0;
      const slots: (SlotDef | undefined)[] = this.relics.map((r, i) => { if (!r) return undefined; const t = this.domains.flatMap((D) => D.bodies).find((x) => x.body.uid === r.uid) ?? this.domains[0]?.bodies[0]; return { center: t?.c ?? [0, 0, 0], vel: t?.v ?? [0, 0, 0], omega: t?.w ?? [0, 0, 0], qHold: [0, 0, 0, 1], radius: r.R, fresh: this.fresh.has(i), base: r.base }; });
      S.setWorld(this.domains.map((D, i) => { const a = was.get(D)!, acc: V3 = dt > 0 ? mul(sub(D.vel, a.vel), 1 / dt) : [0, 0, 0]; const m = D.bodies[0]; return { start: D.start, end: D.end, center: m ? m.c : [0, 0, 0], scale: D.scale, acc, ext: ext[i] }; }), slots);
      const w = Math.max(1e-3, ...this.diag.map((r) => r.closing)), tau = Math.min(...this.domains.map((D) => D.tau)), cap = Math.min(0.015 * tau, 0.3 / w), h = Math.min(cap, Math.max(this.limit * 0.86, cap * 0.02)), steps = advance > 0 ? Math.min(24, Math.max(1, Math.ceil(advance / h - 1e-6) + (this.limit < cap && this.allow > 1.6 ? 1 : 0))) : 0;
      S.timer.begin(); S.encode(enc, { ...DEFAULT_STEP, theta: lerp(0.98, DEFAULT_STEP.theta, smooth(1.2, 3, this.allow)), advance, dt: cap, steps, gravity: this.gravity, cool, walkEvery: clamp(Math.floor(0.19 / (w * h)), 1, 6) }, fresh, rebuilt || touched); // far pull is summed up more coarsely when the card is at its limit
      this.stepsNow = steps; if (fresh) this.fresh.clear();
      const got = S.readClock(enc, (c) => { this.owed += Math.max(0, advance - c.time); if (c.limit > 0 && c.steps > 0) this.limit = clamp(c.limit, 1e-5, 0.015 * tau * 1.2); this.time = c.time; }); if (got) this.callbacks.push(got);
      const lay = this.layout, doms = this.domains.map((D) => ({ D, start: D.start, end: D.end }));
      this.callbacks.push(S.readDiag(enc, (roots) => { if (lay !== this.layout) return; this.diag = roots; this.alive = roots.reduce((a, r) => a + r.count, 0); for (const { D, start, end } of doms) D.clumps = roots.slice(start / BLOCK, end / BLOCK).filter((r) => r.mass > 0 && isFinite(r.x + r.y + r.z + r.px + r.py + r.pz)).map((r) => ({ dom: D.id, m: r.mass, x: D.org[0] + r.x / r.mass, y: D.org[1] + r.y / r.mass, z: D.org[2] + r.z / r.mass, vx: D.vel[0] + r.px / r.mass, vy: D.vel[1] + r.py / r.mass, vz: D.vel[2] + r.pz / r.mass })); }));
      this.swallow(enc, ext, world); this.track(enc); this.callbacks.push(S.timer.end(enc));
    }
    this.drift(enc, world, was, dt, real, cool);
    this.skins(enc);
  }
  /** Run after the queue has received the frame. */
  after() { for (const c of this.callbacks) c(); this.callbacks = []; }
  private extList: (Body | null)[][] = [];
  private extOf(world: World, D: Domain, was: Map<Body | Domain | Adrift, { pos: V3; vel: V3 }>, dt: number, owed: number): ExtDef[] {
    // the solver has room for a limited number of outside bodies: every group gets its share, and keeps those it feels or touches most
    const o = was.get(D)!, room = Math.min(90, Math.floor(MAX_EXT / this.domains.length)), all: { w: number; e: ExtDef; b: Body | null }[] = [], M = Math.max(D.bodies.reduce((a, t) => a + t.m0, 0), 1e-9);
    for (const b of world.bodies) {
      if (!b.alive || b.leaving || b.matter !== null) continue; const w = was.get(b) ?? b, acc: V3 = dt > 0 ? mul(sub(b.vel, w.vel), 1 / dt) : [0, 0, 0], x = sub(w.pos, o.pos), v = sub(w.vel, o.vel);
      const dark = b.kind === 'blackhole', d = Math.max(len(x), b.radius); all.push({ w: b.mass / (d * d) + (d < 4 * (b.radius + 3 * D.scale) ? 1e12 / d : 0), b, e: { pos: mad(x, v, -owed), vel: v, acc, gm: G * b.mass, radius: b.radius * (dark ? 1 : 0.975), kind: b.kind !== 'comet' ? 2e8 / M : 0 } });
    }
    // matter of the other domains, as seen from here
    for (const O of this.domains) if (O !== D) for (const c of O.clumps) all.push({ w: c.m / Math.max(1e-9, (c.x - o.pos[0]) ** 2 + (c.y - o.pos[1]) ** 2 + (c.z - o.pos[2]) ** 2), b: null, e: { pos: sub([c.x, c.y, c.z], o.pos), vel: sub([c.vx ?? 0, c.vy ?? 0, c.vz ?? 0], o.vel), acc: [0, 0, 0], gm: G * c.m, radius: O.scale * 0.6, kind: 0 } });
    if (all.length > room) { all.sort((a, b) => b.w - a.w); all.length = room; } this.extList[this.domains.indexOf(D)] = all.map((x) => x.b); return all.map((x) => x.e);
  }
  /** Stars and black holes add what falls into them. */
  private swallow(enc: GPUCommandEncoder, ext: ExtDef[][], world: World) {
    const lists = this.domains.map((D, i) => ({ D, who: this.extList[i], ext: ext[i] })); if (!ext.some((e) => e.some((x) => x.kind > 0))) return;
    const got = this.solver.readAbsorb(enc, (a) => {
      let k = 0; for (const { D, who, ext: e } of lists) for (let j = 0; j < e.length; j++, k++) {
        const b = who[j]; if (!b || e[j].kind <= 0) continue; const s = e[j].kind, m = a[k * 8] / s; if (!(m > 0)) continue; const p: V3 = [a[k * 8 + 1] / (s * 0.01), a[k * 8 + 2] / (s * 0.01), a[k * 8 + 3] / (s * 0.01)];
        b.vel = mad(b.vel, p, 1 / (b.mass + m)); b.mass += m; const dir = len(p) > 0 ? norm(mul(p, -1)) : ([0, 0, 1] as V3); this.events.swallowed(b, m, a[k * 8 + 5] / (s * 0.001), D.bodies[0] ? norm(sub(add(D.org, D.bodies[0].c), b.pos)) : dir);
      }
      void world;
    });
    if (got) this.callbacks.push(got);
  }

  // ---------------------------------------------------------------- where the bodies are inside the matter
  private track(enc: GPUCommandEncoder) {
    const list = this.domains.flatMap((D) => D.bodies.map((t) => ({ D, t, c: [...t.c] as V3, v: [...t.v] as V3, r: t.R * (t.ratio ? 1.22 : 1.1) }))).slice(0, W.MAX_TRACK), lay = this.layout, roots = this.solver.n / BLOCK; if (!list.length) return;
    const a = new ArrayBuffer(16 + MAX_ROOTS * 4 + W.MAX_TRACK * 48), U = new Uint32Array(a), F = new Float32Array(a); U[0] = this.solver.n; U[1] = list.length; this.domains.forEach((D) => { for (let r = D.start / BLOCK; r < D.end / BLOCK; r++) U[4 + r] = D.id; });
    list.forEach((x, i) => { F.set([...x.c, x.r], 4 + MAX_ROOTS + i * 4); F.set([...x.v, x.D.id], 4 + MAX_ROOTS + W.MAX_TRACK * 4 + i * 4); const o = 4 + MAX_ROOTS + W.MAX_TRACK * 8 + i * 4; if (x.t === x.D.bodies[0]) U.set([0xffffffff, 0xffffffff], o); else for (const s of x.t.slots) U[o + (s >> 5)] |= 1 << (s & 31); });
    const p = enc.beginComputePass({ label: 'track' }), S = this.solver; this.run(p, 'track', roots * W.MAX_TRACK, this.uni(a), S.idPos, S.idVel, S.idMat, S.idHold, S.idSurf, this.part); this.run(p, 'trackSum', 1, this.uni(new Uint32Array([roots, 0, 0, 0])), this.part, this.sums); p.end();
    const stamp = this.clock, get = this.trackRead.copy(enc, this.sums); if (!get) return;
    this.callbacks.push(() => get((data) => { if (lay !== this.layout) return; const f = new Float32Array(data), late = this.clock - stamp; list.forEach((x, i) => this.found(x, f.subarray(i * 24, i * 24 + 24), late)); }));
  }
  /** simulated time since the start; used to carry late measurements forward */
  clock = 0; /** and during the last frame */ private lately = 0;
  private found(x: { D: Domain; t: Tracked; c: V3; v: V3 }, f: Float32Array, late: number) {
    const { t, D } = x, M = f[3]; if (!D.bodies.includes(t)) return; if (!(M > 0) || !isFinite(f[11] + f[4])) { t.mass = 0; return; }
    const dr: V3 = [f[0] / M, f[1] / M, f[2] / M], dv: V3 = [f[4] / M, f[5] / M, f[6] / M], c = add(x.c, dr), v = add(x.v, dv), L = sub([f[8], f[9], f[10]], mul(cross(dr, dv), M)), J = Math.max(1e-30, f[11] - M * dot(dr, dr)), w = mul(L, 1.5 / J), rg = Math.sqrt(J / M);
    if (!t.ratio) t.ratio = t.R0 / rg; t.R = rg * t.ratio; t.mass = M; t.w = w; t.heat = f[7]; if (t.heat0 < 0) t.heat0 = t.heat; t.broken = f[19] / M;
    t.stir = Math.sqrt(Math.max(0, f[15] / M - dot(dv, dv) - dot(w, mul(L, 1 / M)))); const seen = mad(c, v, late); if (!t.off) t.off = dist(seen, t.c) < 0.01 * t.R ? sub(seen, t.c) : [0, 0, 0]; const now = sub(seen, t.off), jump = dist(now, t.c); t.v = v; t.c = jump < t.R * 0.12 ? add(mul(t.c, 0.55), mul(now, 0.45)) : now;
    const g = f[23]; t.glow = g; t.hot = g > 0 ? [f[20] / g + x.c[0] - c[0], f[21] / g + x.c[1] - c[1], f[22] / g + x.c[2] - c[2]] : [0, 0, 0];
    // direction in which the body is drawn out
    const X = [f[12] / M - dr[0] * dr[0], f[13] / M - dr[1] * dr[1], f[14] / M - dr[2] * dr[2], f[16] / M - dr[0] * dr[1], f[17] / M - dr[0] * dr[2], f[18] / M - dr[1] * dr[2]]; const third = (X[0] + X[1] + X[2]) / 3, lean = Math.sqrt((X[0] - third) ** 2 + (X[1] - third) ** 2 + (X[2] - third) ** 2 + 2 * (X[3] ** 2 + X[4] ** 2 + X[5] ** 2)) / Math.max(third, 1e-12), size = rg / Math.max(t.R0, 1e-9); t.round = clamp((0.62 - lean) / 0.35, 0, 1) * clamp((1.9 * 0.66 - size) / 0.4, 0, 1); let e: V3 = t.axis; for (let i = 0; i < 6; i++) e = norm([X[0] * e[0] + X[3] * e[1] + X[4] * e[2] + 1e-12, X[3] * e[0] + X[1] * e[1] + X[5] * e[2], X[4] * e[0] + X[5] * e[1] + X[2] * e[2]]); t.axis = e;
  }
  /** Moves the visible bodies with the matter that forms them. Called once per frame, after the domains moved. */
  follow(dt: number) {
    for (const D of [...this.domains]) {
      for (const t of [...D.bodies]) {
        t.c = mad(t.c, t.v, dt); const b = t.body; b.pos = add(D.org, t.c); b.vel = add(D.vel, t.v); b.mass = t.mass; b.radius = t.R; b.omega = t.w; const w = len(t.w); if (w > 0) b.q = qNorm(qMul(qAxis(mul(t.w, 1 / w), w * dt), b.q));
        const other = D.bodies.find((o) => o !== t && o.m0 >= t.m0 && dist(o.c, t.c) < 0.62 * o.R + 0.25 * Math.min(t.R, o.R) && len(sub(o.v, t.v)) < 1.15 * Math.sqrt((2 * G * (o.mass + t.mass)) / Math.max(o.R, 1e-9)));
        t.quiet = other ? t.quiet + 1 : 0;
        if (t.mass < 0.05 * t.m0 || (other && t.quiet > 14)) { D.bodies.splice(D.bodies.indexOf(t), 1); b.matter = GONE; b.alive = false; b.leaving = true; this.events.gone(b, other?.body ?? null); }
      }
    }
  }

  // ---------------------------------------------------------------- tools, loose debris, skins
  private brush(enc: GPUCommandEncoder) {
    const list = this.ops.splice(0), a = new ArrayBuffer(16 + MAX_ROOTS * 4 + W.MAX_OPS * 96), U = new Uint32Array(a), F = new Float32Array(a); U[0] = this.solver.n; U[1] = list.length; U[2] = (Math.random() * 1e9) >>> 0; this.domains.forEach((D) => { for (let r = D.start / BLOCK; r < D.end / BLOCK; r++) U[4 + r] = D.id; });
    const eats: { i: number; s: number; cb: (m: number) => void }[] = [];
    list.forEach(({ d: D, op: o }, i) => { const b = 4 + MAX_ROOTS + i * 24, s = o.remove ? 1e6 / Math.max(D.bodies.reduce((x, t) => x + t.m0, 0), 1e-9) : 0; F.set([...o.at, o.radius, ...(o.axis ?? [0, 0, 1]), o.remove ? s : (o.length ?? 0), o.along ?? 0, o.out ?? 0, o.swirl ?? 0, o.pull ?? 0, o.heat ?? 0, o.toT ?? 0, o.cool ?? 0, o.remove ?? 0], b); U.set([SHAPES[o.shape] | (Math.round((o.soft ?? 1) * 15) << 4), D.id, o.slot ?? 255, (o.crack ? 1 : 0) | (o.open ? 4 : 0) | (o.boiling ? 16 : 0)], b + 16); if (o.drive) F.set([...o.drive, o.grip ?? 1], b + 20); if (o.onEaten) eats.push({ i, s, cb: o.onEaten }); });
    const S = this.solver, p = enc.beginComputePass({ label: 'brush' }); this.run(p, 'brush', Math.ceil(S.n / 256), this.uni(a), S.idPos, S.idVel, S.idMat, S.idHold, S.idRef, this.eaten, S.idSurf); p.end();
    if (eats.length) { const get = this.eatenRead.copy(enc, this.eaten); enc.clearBuffer(this.eaten); if (get) this.callbacks.push(() => get((x) => { const v = new Uint32Array(x); for (const e of eats) e.cb(v[e.i] / e.s); })); }
  }
  private drift(enc: GPUCommandEncoder, world: World, was: Map<Body | Domain | Adrift, { pos: V3; vel: V3 }>, dt: number, real: number, cool: number) {
    for (const A of [...this.adrift]) { // dust of old events thins out and is gone in the end
      A.born += dt; A.real += real; if (A.real > 240 || (this.adrift.length > 4 && A === this.adrift[0])) A.fade -= real / 5; if (A.fade <= 0) { this.adrift.splice(this.adrift.indexOf(A), 1); this.free(this.bankFree, A.blocks[0], A.blocks[1]); this.tidy(); continue; }
      if (dt <= 0) continue; const o = was.get(A)!, list = world.bodies.filter((b) => b.alive && !b.leaving).map((b) => ({ b, w: b.mass / Math.max(1e-9, dist(b.pos, A.org)) ** 2 })).sort((x, y) => y.w - x.w).slice(0, 24).map((x) => x.b);
      const a = new ArrayBuffer(48 + 24 * 48), U = new Uint32Array(a), F = new Float32Array(a); let fast = 1e9; for (const b of list) fast = Math.min(fast, Math.sqrt(b.radius ** 3 / (G * this.gravity * b.mass + 1e-30))); const steps = clamp(Math.ceil(dt / (0.08 * fast)), 1, 40);
      U.set([A.start, A.start + A.count, steps, list.length]); F.set([dt, cool, 0, 0, ...mul(sub(A.vel, o.vel), 1 / dt), 0], 4); list.forEach((b, i) => { const w = was.get(b) ?? b, acc = mul(sub(b.vel, w.vel), 1 / dt); F.set([...sub(w.pos, o.pos), G * this.gravity * b.mass, ...sub(w.vel, o.vel), b.radius, ...acc, 1e6 / Math.max(A.mass, 1e-9)], 12 + i * 12); });
      const p = enc.beginComputePass({ label: 'drift' }); this.run(p, 'drift', Math.ceil(A.count / 64), this.uni(a), this.bPos, this.bVel, this.bMat, this.landed); p.end();
    }
  }
  private veiled = false;
  private skins(enc: GPUCommandEncoder) {
    const list = this.shells.filter((s) => !s.done && ('pieces' in s.owner || s.owner.count > 0)), living = list.some((s) => 'pieces' in s.owner); if (living || this.veiled) enc.clearBuffer(this.veil); this.veiled = living; /* what an earlier skin covered must not stay hidden */ if (!list.length) return; const p = enc.beginComputePass({ label: 'skins' }), S = this.solver, q = this.gpu.device.queue;
    for (const s of list) {
      const r = s.relic, t = r.tpl!, live = 'pieces' in s.owner, D = s.owner as Domain, lo = s.owner.start, hi = live ? D.end : lo + (s.owner as Resting).count, T = live ? (D.bodies.find((x) => x.slots.includes(r.slot)) ?? D.bodies[0]) : undefined; q.writeBuffer(s.uni, 0, this.skinUni(r, s.side, lo, hi, live, s.fresh, T, live ? D.tau : 1));
      const key = live ? 'live' : 'rest'; let g = s.groups.get(key); if (!g) { g = this.k.skin.bind(s.uni, t.near, this.names, live ? S.idPos : this.bPos, live ? S.idMat : this.bMat, live ? S.idRef : this.bRef, s.buf, live ? this.veil : this.bVeil); s.groups.set(key, g); }
      p.setPipeline(this.k.skin.pipeline); p.setBindGroup(0, g); p.dispatchWorkgroups(Math.ceil(t.skin.verts / 64)); s.fresh = false; if (!live && --s.left <= 0) s.done = true;
    }
    p.end();
  }

  /** What the fitting of a skin needs to know. Side: which side of each cut; 256 gas; 512 tears and burns are given, not found. */
  skinUni(r: Relic, side: number, lo: number, hi: number, live: boolean, first: boolean, T?: Tracked, tau = 1): ArrayBuffer {
    const t = r.tpl!, a = new ArrayBuffer(256), U = new Uint32Array(a), F = new Float32Array(a); U.set([t.skin.verts, t.skin.grid, r.base, r.slot, lo, hi, live ? 0 : FLAG, r.cuts.length]); F.set([r.R, t.spacing, r.polar, r.surfT], 8); U.set([first ? 1 : 0, side | (r.gas ? 256 : 0)], 12); F[14] = 0.02;
    F[15] = T ? clamp((T.broken - 0.42) * 1.8, 0, 1) * clamp(T.glow / 160 - 0.1, 0, 1) : 0; if (T && len(T.hot) > 0) F.set([...qRot(qConj(T.body.q), norm(T.hot)), Math.min(1, this.lately / (3 * tau))], 44); r.cuts.forEach((c, i) => F.set([...c.n, c.d], 16 + i * 4)); F.set(r.restT, 24); return a;
  }

  // ---------------------------------------------------------------- coming to rest
  /** Share of the heat a resting body still has: a glowing world darkens over weeks. */
  coolingOf(R: Resting): number { return 1 / (1 + R.coolAt / 2500); }
  /** Looks for matter that has calmed down, and lets it rest. */
  settle(world: World, force = false) {
    for (const D of this.domains) {
      if (this.forced.has(D)) { if (!D.asked && !this.dirty && !this.snapBusy) { D.asked = true; void this.rest(D, world, true); } continue; }
      const quiet = (t: Tracked) => t.stir < 0.05 * Math.sqrt((2 * G * Math.max(t.mass, 1e-12)) / t.R) + 0.002 && !D.bodies.some((b) => b !== t && dist(t.c, b.c) < 1.6 * (t.R + b.R));
      D.calm = D.bodies.some(quiet) || !D.bodies.length ? D.calm + 1 : 0; const long = D.free ? D.touched > (D.near?.kind === 'blackhole' ? 26 : 8) : D.age > (D.stirred ? 5 : 1.2) * D.tau && D.real > 2.5 && D.touched > 2.2;
      const m = D.bodies[0]; if (m && m.broken > 0.05) D.stirred = true; if (m) { const wild = m.stir > 0.17 * Math.sqrt((2 * G * Math.max(m.mass, 1e-12)) / m.R); D.calmer = wild ? 0 : D.calmer + 1; D.heavy = this.allow < 1.25 && this.stepsNow > 0 ? D.heavy + 1 / 60 : Math.max(0, D.heavy - 1 / 60);
        const calmNow = D.calmer > 90 && D.thinned < 2 && D.end - D.start > 20480 && D.touched > 1.5, tooMuch = D.heavy > 1.6 && D.thinned < 6 && D.end - D.start > 45000; if (D.stirred && (calmNow || tooMuch) && !this.dirty && !this.snapBusy && !this.ops.length && m.broken > 0.05) { D.thinned++; D.calmer = 0; D.heavy = -2; void this.thin(D); continue; } }
      if (D.bodies.some((t) => this.awaited.has(t.body))) { D.calm = 0; continue; }
      if (D.asked || this.dirty || this.snapBusy || !(force || (long && D.calm > 70))) continue; D.asked = true; void this.rest(D, world);
    }
  }
  /** Copies the state of all active matter to the CPU without stalling a frame. */
  private async snapshot(): Promise<{ pos: Float32Array; vel: Float32Array; mat: Uint32Array; surf: Float32Array; ref: Uint32Array; n: number } | null> {
    if (this.snapBusy) return null; this.snapBusy = true; const S = this.solver, d = this.gpu.device, n = S.n, bytes = n * 16; if (!this.snapBuf) this.snapBuf = d.createBuffer({ label: 'snapshot', size: S.capacity * 80, usage: BU.MAP_READ | BU.COPY_DST });
    try { const enc = d.createCommandEncoder(); [S.idPos, S.idVel, S.idMat, S.idSurf, S.idRef].forEach((b, i) => enc.copyBufferToBuffer(b, 0, this.snapBuf!, i * bytes, bytes)); d.queue.submit([enc.finish()]); await this.snapBuf.mapAsync(GPUMapMode.READ, 0, bytes * 5); const all = this.snapBuf.getMappedRange(0, bytes * 5).slice(0); this.snapBuf.unmap(); return { n, pos: new Float32Array(all, 0, n * 4), vel: new Float32Array(all, bytes, n * 4), mat: new Uint32Array(all, bytes * 2, n * 4), surf: new Float32Array(all, bytes * 3, n * 4), ref: new Uint32Array(all, bytes * 4, n * 4) }; }
    catch { return null; } finally { this.snapBusy = false; }
  }
  /** Joins neighbouring particles deep inside, where nobody can see the difference; the matter then needs fewer and longer steps. */
  private async thin(D: Domain) {
    const layout = this.layout, { start, end } = D, s = await this.snapshot(); if (!s || layout !== this.layout) return; const id = nextId++, deep = this.relics.map((r) => (r ? (r.tpl ? r.R * (1 - 3.5 * r.tpl.spacing) : 1e9) : 0)); let m = 0; for (let i = start; i < end; i += 97) m = Math.max(m, s.pos[i * 4 + 3]);
    const r = await new Promise<ThinResult>((ok) => { this.jobs.set(id, ok as (r: ClusterResult | ThinResult) => void); const job: ThinJob = { id, thin: true, pos: s.pos, vel: s.vel, mat: s.mat, surf: s.surf, ref: s.ref, lo: start, hi: end, deep, cap: m * 2.4 }; this.worker.postMessage(job, [s.pos.buffer]); });
    if (layout !== this.layout || this.dirty || !this.domains.includes(D) || r.pairs.length < 3000) return; const q = this.gpu.device.queue, n = r.singles.length; q.writeBuffer(this.listBuf, 0, r.singles as Uint32Array<ArrayBuffer>); q.writeBuffer(this.listBuf, n * 4, r.pairs as Uint32Array<ArrayBuffer>);
    D.pieces = [{ kind: 'keep', start: 0, count: n, list: 0 }, { kind: 'keep', start: 0, count: r.pairs.length / 2, list: n, join: true }]; this.dirty = true;
  }
  /** Asks the worker what the matter of some domains consists of. */
  async examine(list: Domain[], minMass = 0.004): Promise<{ r: ClusterResult; stamp: number; layout: number } | null> {
    const layout = this.layout, ranges = list.map((D) => [D.start, D.end] as [number, number]), stamp = this.clock, s = await this.snapshot(); if (!s || layout !== this.layout) return null; const id = nextId++;
    const r = await new Promise<ClusterResult>((ok) => { this.jobs.set(id, ok as (r: ClusterResult | ThinResult) => void); const job: ClusterJob = { id, n: s.n, pos: s.pos, vel: s.vel, mat: s.mat, surf: s.surf, ref: s.ref, ranges, G: G * this.gravity, minMass }; this.worker.postMessage(job, [s.pos.buffer]); });
    return layout === this.layout ? { r, stamp, layout } : null;
  }
  private async rest(D: Domain, world: World, all = false) {
    const e = await this.examine([D], 0.0012); if (!e || !this.domains.includes(D) || this.dirty) { D.asked = false; D.calm = 0; return; } const { r } = e, late = this.clock - e.stamp, big = D.free ? [] : r.clumps.filter((c) => c.count >= 200);
    const still = (c: Found) => c.rms < 0.07 * c.escape + 0.004 && (c.brisk < 0.004 || D.age > 40 * D.tau) && !big.some((o) => o !== c && o.mass > 0.002 * c.mass && this.contact(c, o) < 2.5 * Math.sqrt(c.radius ** 3 / (G * c.mass))), calm = all ? big : big.filter(still), wild = big.filter((c) => !calm.includes(c));
    this.forced.delete(D); if (!calm.length && (wild.length || r.loose.count < 0)) { D.asked = false; D.calm = 10; return; } // with neither calm nor wild pieces left, only dust remains, and that drifts off by itself
    // a body that came through untouched goes back to being whole, exactly as it was
    const whole = !wild.length && !D.stirred && !D.injected && r.loose.count === 0 && calm.length === D.bodies.length && D.bodies.every((t) => t.broken < 0.035 && Math.abs(t.mass / t.m0 - 1) < 0.002 && Math.abs(t.heat - t.heat0) < 0.02 * (t.heat0 + 0.05 * t.mass) && Math.abs(t.R / t.R0 - 1) < 0.02 && !this.shells.some((s) => s.owner === D && s.relic.cuts.length));
    // which body a clump is: the one found at its place (of two that have become one, the larger lives on), or else the one most of its matter came from
    const owner = (c: Found): Tracked | undefined => D.bodies.filter((t) => dist(t.c, mad(c.c as V3, c.v as V3, late)) < 0.5 * c.radius).sort((a, b) => b.m0 - a.m0)[0] ?? (() => { const s = c.slots[0]; if (!s || s.mass < 0.5 * c.mass || big.some((o) => o !== c && o.slots.some((x) => x.slot === s.slot && x.mass > s.mass))) return undefined; return D.bodies.filter((t) => t.slots.includes(s.slot)).sort((a, b) => b.m0 - a.m0)[0]; })();
    if (whole && calm.every((c) => owner(c) && c.slots.length === 1)) {
      for (const c of calm) { const t = owner(c)!, b = t.body, w = len(c.w); b.q = qNorm(w > 0 ? qMul(qAxis(mul(c.w as V3, 1 / w), w * late), c.slots[0].q) : c.slots[0].q); b.mass = t.m0; b.radius = t.R0; b.matter = null; this.release(this.relics[c.slots[0].slot]!); }
      this.shut(D); return;
    }
    // particles of each calm clump, in the clump's own frame, go to the bank; the rest goes on
    const index = new Map(calm.map((c, i) => [r.clumps.indexOf(c), i])), lists: number[][] = calm.map(() => []), rest: number[] = []; for (let i = D.start; i < D.end; i++) { const l = r.label[i], k = index.get(l); if (k !== undefined) lists[k].push(i); else if (l > -2) rest.push(i); }
    const enc = this.gpu.device.createCommandEncoder(), q = this.gpu.device.queue; this.uniNext = 0; let at = 0; const keep: Resting[] = [], gone = new Set<Tracked>();
    for (let k = 0; k < calm.length; k++) {
      const c = calm[k], n = lists[k].length, blocks = Math.ceil(n / BLOCK), start = this.take(this.bankFree, blocks); if (start < 0) { if (this.makeRoom()) k--; else rest.push(...lists[k]); continue; }
      const t = owner(c), cc = mad(c.c as V3, c.v as V3, late); let b: Body; if (t && !gone.has(t)) { b = t.body; gone.add(t); D.bodies.splice(D.bodies.indexOf(t), 1); } else { b = this.born(c, D, cc); world.bodies.push(b); this.events.born(b); }
      Object.assign(b, { pos: add(D.org, cc), vel: add(D.vel, c.v as V3), mass: c.mass, radius: c.radius, omega: c.w as V3, q: qIdent(), matter: null, material: null, heat: 0, frost: 0, polar: 1, layers: this.mixOf(c) });
      const R: Resting = { id: nextId++, body: b, start: start * BLOCK, count: n, blocks: [start, blocks], slots: c.slots.map((s) => s.slot), coolAt: 0, heat: c.heat }; b.rest = R.id; this.resting.push(R); keep.push(R);
      q.writeBuffer(this.listBuf, at * 4, new Uint32Array(lists[k])); this.bankIn(enc, at, n, R.start, cc); at += n;
      for (const s of c.slots) { const rel = this.relics[s.slot]; if (rel?.tpl && s.mass > 0.02 * c.mass) for (const f of this.shells.filter((x) => x.owner === D && x.relic === rel)) this.shell(rel, R, f.side, f); }
      this.events.rested(b);
    }
    const free = rest.length > 24;
    if (free && !wild.length) { // nothing left that presses on anything: loose debris follows gravity alone
      const n = Math.min(rest.length, 24576), step = Math.ceil(rest.length / n), pick = step > 1 ? rest.filter((_, i) => i % step === 0) : rest, blocks = Math.ceil(pick.length / BLOCK), start = this.take(this.bankFree, blocks);
      if (start >= 0) { q.writeBuffer(this.listBuf, at * 4, new Uint32Array(pick)); this.bankIn(enc, at, pick.length, start * BLOCK, [0, 0, 0]); this.adrift.push({ id: nextId++, org: [...D.org] as V3, vel: [...D.vel] as V3, start: start * BLOCK, count: pick.length, blocks: [start, blocks], born: 0, mass: r.loose.bound + r.loose.free, near: keep[0]?.body ?? D.near ?? null, fade: 1, slots: [...D.slots], real: D.free ? 240 : 0, spread: D.free ? Math.sqrt(D.clumps.reduce((a, c) => a + dist([c.x, c.y, c.z], D.org) ** 2, 0) / Math.max(1, D.clumps.length)) : undefined }); }
      if (keep[0]) keep[0].body.mass += r.loose.bound; // what circles the body goes on pulling
    }
    this.map(enc, 0, BANK, true); q.submit([enc.finish()]);
    if (wild.length) { // the domain shrinks to what is still in motion, and moves its frame there
      const known = new Set(wild.filter((w) => { const t = owner(w); return !!t && D.bodies.includes(t); }));
      q.writeBuffer(this.listBuf, at * 4, new Uint32Array(rest)); let m = 0, c: V3 = [0, 0, 0], v: V3 = [0, 0, 0]; for (const w of wild) { m += w.mass; c = mad(c, w.c as V3, w.mass); v = mad(v, w.v as V3, w.mass); } v = mul(v, 1 / m); c = mad(mul(c, 1 / m), v, late);
      D.pieces = [{ kind: 'keep', start: 0, count: rest.length, list: at, pivot: c, vel: mul(v, -1) }]; D.org = add(D.org, c); D.vel = add(D.vel, v); for (const t of D.bodies) { t.c = sub(t.c, c); t.v = sub(t.v, v); }
      for (const w of wild) { if (known.has(w)) continue; const x = sub(mad(w.c as V3, w.v as V3, late), c), b = this.born(w, D, x); b.vel = add(D.vel, sub(w.v as V3, v)); b.matter = D.id; world.bodies.push(b); this.events.born(b); D.bodies.push(this.follower(b, x, sub(w.v as V3, v), w.slots.map((s) => s.slot))); }
      D.bodies.sort((a, b) => b.mass - a.mass); const w0 = wild[0]; D.scale = w0.radius; D.tau = Math.min(...wild.map((w) => Math.sqrt(w.radius ** 3 / (G * w.mass)))); D.clumps = []; D.asked = false; D.calm = 0; D.stirred = true; this.dirty = true; this.limit = 0.004;
      const share = new Map<number, number>(); for (const w of wild) for (const s of w.slots) share.set(s.slot, (share.get(s.slot) ?? 0) + s.mass); for (const s of [...this.shells]) if (s.owner === D && !(share.get(s.relic.slot)! > 0.05 * w0.mass)) this.dropShell(s);
      return;
    }
    for (const t of D.bodies) { t.body.matter = GONE; t.body.alive = false; t.body.leaving = true; this.events.gone(t.body, keep[0]?.body ?? null); } this.shut(D); this.tidy();
  }
  private follower(body: Body, c: V3, v: V3, slots: number[]): Tracked { return { body, c, v, R: body.radius, R0: body.radius, ratio: 0, m0: body.mass, mass: body.mass, w: [...body.omega] as V3, stir: 0, slots, heat: 0, heat0: -1, broken: 1, axis: [0, 0, 1], hot: [0, 0, 0], glow: 0, quiet: 0, off: null, round: 0 }; }
  /** Time until two clumps touch, following their orbit about each other; infinite if they miss. */
  private contact(a: Found, b: Found): number {
    const r = sub(b.c as V3, a.c as V3), v = sub(b.v as V3, a.v as V3), d = len(r), mu = G * this.gravity * (a.mass + b.mass), h = len(cross(r, v)), e = 0.5 * dot(v, v) - mu / d, ec = Math.sqrt(Math.max(0, 1 + (2 * e * h * h) / (mu * mu))), rp = (h * h) / (mu * (1 + ec)), sum = a.radius + b.radius; if (d < 1.15 * sum) return 0; if (rp > 1.25 * sum || (e >= 0 && dot(r, v) >= 0)) return Infinity;
    // step the two-body motion forward; coarse steps are enough for a decision
    let x = r, u = v, t = 0; for (let i = 0; i < 400; i++) { const l = len(x); if (l < 1.15 * sum) return t; const f = 0.03 * Math.sqrt(l ** 3 / mu); u = mad(u, x, (-mu / l ** 3) * f); x = mad(x, u, f); t += f; } return Infinity;
  }
  private bankIn(enc: GPUCommandEncoder, list: number, n: number, dst: number, pivot: V3) {
    enc.clearBuffer(this.bVeil, dst * 4, Math.ceil(n / BLOCK) * BLOCK * 4);
    const S = this.solver, u = this.moveUni({ kind: 'keep', start: 0, count: n, list, pivot }, dst), p = enc.beginComputePass({ label: 'rest' }), wg = Math.ceil(n / 256); this.run(p, 'moveA', wg, u, this.listBuf, S.idPos, S.idVel, S.idSurf, this.bPos, this.bVel, this.bSurf); this.run(p, 'moveB', wg, u, this.listBuf, S.idMat, S.idHold, S.idRef, this.bMat, this.bHold, this.bRef, S.idPos); this.run(p, 'moveC', wg, u, this.listBuf, S.idKin, this.bKin);
    const end = Math.ceil((dst + n) / BLOCK) * BLOCK; if (end > dst + n) this.run(p, 'kill', Math.ceil((end - dst - n) / 256), this.uni(new Uint32Array([dst + n, end, 0, 0])), this.bPos); p.end();
  }
  private mixOf(c: Found): Layer[] { const r = this.relics[c.slots[0]?.slot ?? -1]; return r?.gas ? [{ mat: Mat.Gas, to: 1 }] : [{ mat: Mat.Iron, to: 0.5 }, { mat: Mat.Rock, to: 1 }]; }
  /** Set by the owner: makes the record of a body that nobody placed, such as a moon torn from a planet. */
  born: (c: Found, D: Domain, at: V3) => Body = () => { throw new Error('no maker'); };
  private makeRoom(): boolean { // the bank is full: forget the oldest loose debris, then the smallest far body
    const a = this.adrift.sort((x, y) => y.born - x.born)[0]; if (a) { this.adrift.splice(this.adrift.indexOf(a), 1); this.give(this.bankFree, a.blocks[0], a.blocks[1]); this.tidy(); return true; }
    const r = [...this.resting].sort((x, y) => x.body.mass - y.body.mass)[0]; if (!r) return false; this.forget(r); return true;
  }
  /** A resting body loses its particles and is drawn as plain material from now on. */
  forget(r: Resting) { r.body.rest = null; r.body.material = r.body.kind === 'gas' ? Mat.Gas : Mat.Rock; r.body.heat = 0; this.dropRest(r); }
  private dropRest(r: Resting) { const i = this.resting.indexOf(r); if (i < 0) return; this.resting.splice(i, 1); this.free(this.bankFree, r.blocks[0], r.blocks[1]); for (const s of [...this.shells]) if (s.owner === r) this.dropShell(s); this.tidy(); }
  private shut(D: Domain) { for (const s of [...this.shells]) if (s.owner === D) this.dropShell(s); const i = this.domains.indexOf(D); if (i >= 0) this.domains.splice(i, 1); this.dirty = true; if (!this.domains.length) { this.solver.n = 0; this.diag = []; this.alive = 0; this.owed = 0; this.limit = 0.004; this.dirty = false; this.layout++; } this.tidy(); }
  private release(r: Relic) { if (this.relics[r.slot] !== r) return; this.relics[r.slot] = undefined; this.free(this.nameFree, r.base, r.n); }
  /** Relics nobody refers to any more give their names back. */
  private tidy() { const used = new Set<number>(); for (const r of [...this.resting, ...this.domains, ...this.adrift]) r.slots.forEach((s) => used.add(s)); this.relics.forEach((r) => { if (r && !used.has(r.slot)) this.release(r); }); }

  private pinned = new Set<Body>(); private forced = new Set<Domain>();
  /** Someone takes hold of matter that is still moving: it stiffens in the shape it has, and flows on when it is let go. */
  pin(b: Body, _w: World) { const D = this.domainOf(b); if (!D) return; this.pinned.add(b); this.forced.add(D); D.asked = false; }
  unpin(b: Body) { if (!this.pinned.delete(b)) return; for (const D of this.forced) if (D.bodies.some((t) => t.body === b)) this.forced.delete(D); if (b.rest !== null && b.alive) this.again.push(b); }
  /** bodies to be woken again at the next opportunity */
  again: Body[] = [];

  /** Makes a resting body heavier or larger. Pressures, energies and sizes scale together, so that it stays in balance. */
  scale(R: Resting, km: number, kr: number) {
    const enc = this.gpu.device.createCommandEncoder(), a = new ArrayBuffer(32), U = new Uint32Array(a), F = new Float32Array(a); U[0] = R.start; U[1] = R.start + R.count; F[2] = km; F[3] = kr; const p = enc.beginComputePass(); this.run(p, 'scale', Math.ceil(R.count / 256), this.uni(a), this.bPos, this.bVel, this.bMat, this.bHold, this.bRef); p.end(); this.gpu.device.queue.submit([enc.finish()]); this.uniNext = Math.max(this.uniNext, 0);
    for (const s of R.slots) { const r = this.relics[s]; if (r) r.R *= kr; } for (const s of this.shells) if (s.owner === R) { s.done = false; s.left = 5; }
  }
  /** A second body made of the same particles, with names of its own. */
  twin(R: Resting, b: Body): boolean {
    const old = R.slots.map((s) => this.relics[s]).filter((r): r is Relic => !!r), start = this.take(this.bankFree, R.blocks[1]); if (start < 0) return false; const map = new Uint32Array(64).fill(255), made: Relic[] = [];
    for (const r of old) { const slot = this.slotFree(), base = slot < 0 ? -1 : this.take(this.nameFree, r.n); if (base < 0) { this.give(this.bankFree, start, R.blocks[1]); for (const m of made) this.release(m); return false; } const c: Relic = { ...r, slot, base, uid: b.uid, cuts: r.cuts.map((x) => ({ ...x })) }; this.relics[slot] = c; made.push(c); map[r.slot] = slot; }
    const enc = this.gpu.device.createCommandEncoder(), n = R.blocks[1] * BLOCK * 16, to = start * BLOCK; for (const buf of [this.bPos, this.bVel, this.bMat, this.bHold, this.bRef, this.bSurf, this.bKin]) enc.copyBufferToBuffer(buf, R.start * 16, buf === this.bPos ? this.twinBuf(n) : this.twinBuf(n), 0, n), this.flushTwin(enc, buf, to * 16, n); enc.clearBuffer(this.bVeil, to * 4, R.blocks[1] * BLOCK * 4);
    const u = new Uint32Array(4 + 64); u.set([to, to + R.count, 0, 0]); u.set(map, 4); const p = enc.beginComputePass(); this.run(p, 'retag', Math.ceil(R.count / 256), this.uni(u), this.bRef); p.end(); const N: Resting = { ...R, id: nextId++, body: b, start: to, blocks: [start, R.blocks[1]], slots: made.map((m) => m.slot) }; b.rest = N.id; this.resting.push(N);
    for (const s of this.shells.filter((x) => x.owner === R)) { const c = made[old.indexOf(s.relic)]; if (c) this.shell(c, N, s.side, s); } this.map(enc, 0, BANK, true); this.gpu.device.queue.submit([enc.finish()]); return true;
  }
  /** Copies inside one buffer need a stop in between. */
  private stop: GPUBuffer | null = null;
  private twinBuf(n: number): GPUBuffer { if (!this.stop || this.stop.size < n) { this.stop?.destroy(); this.stop = this.gpu.device.createBuffer({ size: n, usage: BU.COPY_SRC | BU.COPY_DST }); } return this.stop; }
  private flushTwin(enc: GPUCommandEncoder, to: GPUBuffer, at: number, n: number) { enc.copyBufferToBuffer(this.stop!, 0, to, at, n); }

  /** A body that is only now being made, such as a shape somebody paints. */
  adopt(D: Domain, b: Body) { b.matter = D.id; const t = this.follower(b, [0, 0, 0], [0, 0, 0], []); D.bodies = [t]; }
  /** Replaces everything in a domain by a new set of particles. */
  paint(D: Domain, b: Body, raw: Raw, c: V3) {
    for (const r of this.relics) if (r && r.uid === -2 - D.id) this.release(r); D.pieces = []; const rel = this.inject(D, raw, { id: b.id, seed: b.seed, R: 8 }); if (!rel) return; rel.uid = -2 - D.id; this.fresh.add(rel.slot); let m = 0, r2 = 0; const n = raw.pos.length / 4; for (let i = 0; i < n; i++) { const w = raw.pos[i * 4 + 3]; m += w; r2 += w * ((raw.pos[i * 4] - c[0]) ** 2 + (raw.pos[i * 4 + 1] - c[1]) ** 2 + (raw.pos[i * 4 + 2] - c[2]) ** 2); }
    const t = D.bodies[0]; if (!t) return; const R = Math.max(1.2, Math.cbrt((3 * m) / (4 * Math.PI * 4.6e-3))), rg = Math.sqrt(r2 / m); t.c = [...c] as V3; t.v = [0, 0, 0]; t.mass = t.m0 = m; t.R = t.R0 = Math.max(R, rg * 1.9); t.ratio = 0; t.slots = [rel.slot]; t.off = null; b.mass = m; b.radius = t.R; D.tau = Math.sqrt(R ** 3 / (G * m)); D.scale = R;
  }

  /** Takes a body away together with its matter. */
  remove(b: Body) {
    const r = this.restOf(b); if (r) this.dropRest(r); b.rest = null; const D = this.domainOf(b); if (!D) return; const t = D.bodies.find((x) => x.body === b)!; D.bodies.splice(D.bodies.indexOf(t), 1); b.matter = null;
    if (!D.bodies.length) this.shut(D); else this.act(D, { shape: 'ball', soft: 0, at: t.c, radius: t.R * 1.35, remove: 1 });
  }
  clear() { this.memory = null; this.thaw(true); this.pinned.clear(); this.forced.clear(); this.again = []; for (const D of [...this.domains]) { D.bodies.forEach((t) => { t.body.matter = null; }); this.shut(D); } for (const r of [...this.resting]) { r.body.rest = null; this.dropRest(r); } for (const a of this.adrift.splice(0)) this.give(this.bankFree, a.blocks[0], a.blocks[1]); this.ops = []; this.fresh.clear(); this.tidy(); }
}
