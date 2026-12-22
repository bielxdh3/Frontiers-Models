// The memory behind the replay: the last seconds of the simulated matter, kept as particles and not as pictures.
//
// Some fifteen times a second the place, motion, heat and surface of every particle go into sixteen bytes. Played back,
// the particles travel on smooth curves through the recorded places, in buffers of their own, so the living simulation
// is never touched. Skins are fitted anew to the replayed particles; only their tears and burns have to be remembered.
import { BU, type Gpu, Kernel, storage } from '../gpu/kit.ts';
import { BANK, BLOCK, FLAG, type Matter, NAMES, type Relic, type Shell } from './matter.ts';
import { GRAINS, GRID, ROWS, type Rings, SETS, TOTAL } from './rings.ts';
import type { SkinTable } from './skin.ts';
import { MAX_ROOTS } from './wgsl.ts';

const ROOM = MAX_ROOTS * BLOCK, UNI = 256, SLOTS = 192;

const CODE = /* wgsl */ `
const SPAN = 10.4; // places are stored on a logarithmic scale: fine near the middle, far enough for streams of debris
fn enc(x: f32, top: f32) -> u32 { let a = abs(x) * 4.0; return u32(clamp(round(sign(x) * log(a + sqrt(a * a + 1.0)) / SPAN * top) + top + 1.0, 1.0, 2.0 * top + 1.0)); }
fn dec(c: u32, top: f32) -> f32 { let y = (f32(c) - top - 1.0) / top * SPAN; let e = exp(abs(y)); return sign(y) * (e - 1.0 / e) * 0.125; }
`;
const PACK = CODE + /* wgsl */ `
struct P { start: u32, count: u32, dst: u32, pad: u32, scale: f32 };
@group(0) @binding(0) var<uniform> U: P;
@group(0) @binding(1) var<storage, read> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read> mat: array<vec4u>;
@group(0) @binding(4) var<storage, read> surf: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> out: array<vec4u>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= U.count) { return; } let i = U.start + g.x; let p = pos[i]; var o = vec4u(0u);
  if (p.w > 0.0) {
    let q = p.xyz / U.scale; let x = enc(q.x, 1048575.0); let y = enc(q.y, 1048575.0); let z = enc(q.z, 1048575.0); let s = surf[i];
    o = vec4u(x | (y << 21u), (y >> 11u) | (z << 10u) | 0x80000000u, pack2x16float(vec2f(min(bitcast<f32>(mat[i].z), 60000.0), vel[i].w)), pack4x8snorm(vec4f(s.xyz / 1.6, s.w - 1.0)));
  }
  out[U.dst + g.x] = o;
}
`;
/** Between two recorded instants a particle follows the curve that also fits the instants before and after. */
const EXPAND = CODE + /* wgsl */ `
struct E { count: u32, dst: u32, flags: u32, f: f32, off: vec4u, t: vec4f, scale: f32 }; // flags: 1 the instant before is of the same kind, 2 the next, 4 the one after
@group(0) @binding(0) var<uniform> U: E;
@group(0) @binding(1) var<storage, read> a: array<vec4u>;
@group(0) @binding(2) var<storage, read> b: array<vec4u>;
@group(0) @binding(3) var<storage, read> c: array<vec4u>;
@group(0) @binding(4) var<storage, read> d: array<vec4u>;
@group(0) @binding(5) var<storage, read> kind: array<vec4u>;
@group(0) @binding(6) var<storage, read_write> pos: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> vel: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> mat: array<vec4u>;
@group(0) @binding(9) var<storage, read_write> surf: array<vec4f>;
fn place(v: vec4u) -> vec3f { return vec3f(dec(v.x & 0x1FFFFFu, 1048575.0), dec((v.x >> 21u) | ((v.y & 0x3FFu) << 11u), 1048575.0), dec((v.y >> 10u) & 0x1FFFFFu, 1048575.0)) * U.scale; }
fn there(v: vec4u) -> bool { return (v.y >> 31u) == 1u; }
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let k = g.x; if (k >= U.count) { return; } let i = U.dst + k; let B = b[U.off.y + k]; if (!there(B)) { pos[i] = vec4f(0.0); vel[i] = vec4f(0.0, 0.0, 0.0, 1e-3); mat[i] = vec4u(0u); surf[i] = vec4f(0.0); return; }
  let p1 = place(B); let h = max(U.t.z - U.t.y, 1e-9); let s = U.f; var p = p1; var v = vec3f(0.0); var m = unpack2x16float(B.z); var n = unpack4x8snorm(B.w);
  var hasA = false; var pa = vec3f(0.0); if ((U.flags & 1u) != 0u) { let A = a[U.off.x + k]; hasA = there(A); pa = place(A); }
  var C = vec4u(0u); if ((U.flags & 2u) != 0u) { C = c[U.off.z + k]; }
  if (there(C)) {
    let p2 = place(C); var u = (p2 - p1) / h; var w = u; if (hasA) { u = (p2 - pa) / max(U.t.z - U.t.x, 1e-9); } if ((U.flags & 4u) != 0u) { let D = d[U.off.w + k]; if (there(D)) { w = (place(D) - p1) / max(U.t.w - U.t.y, 1e-9); } }
    let s2 = s * s; let s3 = s2 * s; p = p1 * (2.0 * s3 - 3.0 * s2 + 1.0) + u * (h * (s3 - 2.0 * s2 + s)) + p2 * (3.0 * s2 - 2.0 * s3) + w * (h * (s3 - s2)); v = mix(u, w, s); m = mix(m, unpack2x16float(C.z), s); n = mix(n, unpack4x8snorm(C.w), s);
  } else if (hasA) { v = (p1 - pa) / max(U.t.y - U.t.x, 1e-9); p = p1 + v * (h * s); }
  pos[i] = vec4f(p, 1.0); vel[i] = vec4f(v, m.y); mat[i] = vec4u(0u, 0u, bitcast<u32>(m.x), kind[i].w); surf[i] = vec4f(n.xyz * 1.6, n.w + 1.0);
}
`;
/** Tears and burns of a skin, one byte each. */
const MARK = /* wgsl */ `
struct M { verts: u32, flags: u32, f: f32, pad: f32 };
@group(0) @binding(0) var<uniform> U: M;
@group(0) @binding(1) var<storage, read> skin: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> out: array<u32>;
fn both(v: u32) -> u32 { if (v >= U.verts) { return 0u; } let t = skin[v * 4u].w; return select(u32(clamp(t, 0.0, 1.0) * 254.99), 255u, t >= 1.0) | (u32(clamp(skin[v * 4u + 2u].w, 0.0, 1.0) * 255.0) << 8u); }
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) g: vec3u) { let v = g.x * 2u; if (v < U.verts) { out[g.x] = both(v) | (both(v + 1u) << 16u); } }
`;
const UNMARK = /* wgsl */ `
struct M { verts: u32, flags: u32, f: f32, pad: f32 };
@group(0) @binding(0) var<uniform> U: M;
@group(0) @binding(1) var<storage, read> a: array<u32>;
@group(0) @binding(2) var<storage, read> b: array<u32>;
@group(0) @binding(3) var<storage, read_write> skin: array<vec4f>;
fn two(w: u32, v: u32) -> vec2f { let x = w >> (16u * (v & 1u)); return vec2f(f32(x & 255u), f32((x >> 8u) & 255u)) / 255.0; }
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) g: vec3u) { let v = g.x; if (v >= U.verts) { return; } let x = two(a[v / 2u], v); let y = mix(x, two(b[v / 2u], v), U.f); skin[v * 4u].w = select(y.x, 1.0, x.x >= 1.0); skin[v * 4u + 2u].w = y.y; }
`;
const RING_IN = CODE + /* wgsl */ `
struct R { first: u32, count: u32, scale: f32, pad: f32 };
@group(0) @binding(0) var<uniform> U: R;
@group(0) @binding(1) var<storage, read> gx: array<vec4f>;
@group(0) @binding(2) var<storage, read> gv: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> out: array<vec2u>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= U.count) { return; } let id = U.first + g.x; let p = gx[id]; let q = p.xyz / U.scale; let x = enc(q.x, 131071.0); let y = enc(q.y, 131071.0); let z = enc(q.z, 131071.0);
  out[g.x] = vec2u(x | (y << 18u), (y >> 14u) | (z << 4u) | (u32(clamp(p.w, 0.0, 1.0) * 127.0) << 22u) | (u32(gv[id].w + 0.5) << 29u));
}
`;
/** Grains go around their planet between two records: angle, distance and height are blended, not the straight line. */
const RING_OUT = GRID + CODE + /* wgsl */ `
struct R { n: vec4f, ring: vec4f, k: vec4u, t: vec4f }; // normal, G M; inner, outer, scale, share of the way; first, grains, flags, set; time between the records, and since the first. flags: 1 first record, 2 second, 4 belt
@group(0) @binding(0) var<uniform> U: R;
@group(0) @binding(1) var<storage, read> a: array<vec2u>;
@group(0) @binding(2) var<storage, read> b: array<vec2u>;
@group(0) @binding(3) var<storage, read> phase: array<vec2f>;
@group(0) @binding(4) var<storage, read_write> gx: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> gv: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> list: array<u32>;
@group(0) @binding(7) var<storage, read_write> count: array<atomic<u32>>;
fn place(v: vec2u) -> vec3f { return vec3f(dec(v.x & 0x3FFFFu, 131071.0), dec((v.x >> 18u) | ((v.y & 15u) << 14u), 131071.0), dec((v.y >> 4u) & 0x3FFFFu, 131071.0)) * U.ring.z; }
fn turnTo(p: vec3f, q: vec3f, f: f32) -> vec3f {
  let N = U.n.xyz; let zp = dot(p, N); let zq = dot(q, N); let ep = p - N * zp; let eq = q - N * zq; let rp = length(ep); let rq = length(eq); if (rp < 1e-6 || rq < 1e-6 || U.n.w <= 0.0) { return mix(p, q, f); }
  let d = atan2(dot(cross(ep, eq), N), dot(ep, eq)); let r = 0.5 * (rp + rq); let w = sqrt(U.n.w / (r * r * r)) * U.t.x; let an = (d + TURN * round((w - d) / TURN)) * f; let e = ep / rp; return N * mix(zp, zq, f) + (e * cos(an) + cross(N, e) * sin(an)) * mix(rp, rq, f);
}
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= U.k.y) { return; } let id = U.k.x + i; let slots = (U.k.z & 4u) == 0u; var x = vec3f(0.0); var c = 1.0; var st = 0.0; let f = U.ring.w;
  if (slots) { let B = ringBase(U.n.xyz); let row = i / COLS; let r = slotR(i, U.ring.x, U.ring.y); let an = phase[U.k.w * ROWS + row].x + (f32(i % COLS) + gh(i * 3u + 2u)) * TURN / f32(COLS); x = (B[0] * cos(an) + B[1] * sin(an)) * r; }
  if ((U.k.z & 1u) != 0u) {
    let A = a[i]; let sa = A.y >> 29u; c = f32((A.y >> 22u) & 127u) / 127.0; st = f32(sa); var B = vec2u(0u); var sb = 9u; if ((U.k.z & 2u) != 0u) { B = b[i]; sb = B.y >> 29u; c = mix(c, f32((B.y >> 22u) & 127u) / 127.0, f); }
    if (sa == 1u) { let p = place(A); x = p; if (sb == 1u) { x = turnTo(p, place(B), f); } else if (U.n.w > 0.0) { let N = U.n.xyz; let z = dot(p, N); let e = p - N * z; let r = max(length(e), 1e-6); let an = sqrt(U.n.w / (r * r * r)) * U.t.y; x = N * z + e * cos(an) + cross(N, e) * sin(an); } } else if (sa == 0u && sb == 1u && c < 0.996) { st = 1.0; }
  }
  if (st > 0.5 && st < 1.5 && slots) { list[atomicAdd(&count[1], SUB) / SUB] = id; }
  gx[id] = vec4f(x, c); gv[id] = vec4f(0.0, 0.0, 0.0, st);
}
`;

/** Something several instants share; its room is used again once nobody needs it. */
class Held { users = 0; constructor(readonly buf: GPUBuffer) {} }
export interface Range { at: number; count: number; scale: number; /** loose debris: which group, and where it lies in the bank */ id: number; bank: number }
/** What stays the same as long as the particles are not laid out anew. */
interface Still { key: string; ref: Held; mat: Held }
export interface ShellMark { shell: Shell; marks: Held; verts: number }
interface RingMark { index: number; key: object | null; buf: Held; time: number; seen: number }
/** One recorded instant. */
export interface Instant { /** where the names of each relic begin */ base: Uint32Array; time: number; seen: number; layout: number; total: number; ranges: Range[]; buf: Held; still: Still; kin: Held; marks: ShellMark[]; grains: (RingMark | null)[] }
export interface ShownShell { mark: ShellMark; relic: Relic; side: number; lo: number; hi: number; live: boolean; out: GPUBuffer }

export class Recorder {
  readonly pos: GPUBuffer; readonly vel: GPUBuffer; readonly mat: GPUBuffer; readonly surf: GPUBuffer; readonly ref: GPUBuffer; readonly kin: GPUBuffer; readonly names: GPUBuffer; readonly veil: GPUBuffer; readonly bVeil: GPUBuffer;
  readonly gx: GPUBuffer; readonly gv: GPUBuffer; readonly phase: GPUBuffer; readonly list: GPUBuffer; readonly args: GPUBuffer; private count: GPUBuffer;
  private k: Record<string, Kernel> = {}; private u: GPUBuffer; private next = 0; private pool: Held[] = []; private ghost: GPUBuffer; private all = new Set<Held>();
  /** what is laid out for viewing at the moment */
  private shown: { still: Still; kin: Held; rests: string } | null = null; private lastStill: Still | null = null; private lastKin: { held: Held; seen: number; layout: number } | null = null; private settled = new Map<Shell, Held>(); private lastGrains: (RingMark | null)[] = [];
  static readonly pipelineCount = 6;
  constructor(readonly gpu: Gpu, readonly m: Matter, readonly rings: Rings) {
    const d = gpu.device, s = (n: string, b: number) => storage(d, `replay-${n}`, b); this.pos = s('pos', ROOM * 16); this.vel = s('vel', ROOM * 16); this.mat = s('mat', ROOM * 16); this.surf = s('surf', ROOM * 16); this.ref = s('ref', ROOM * 16); this.kin = s('kin', ROOM * 16); this.names = s('names', NAMES * 4); this.veil = s('veil', ROOM * 4); this.bVeil = s('bVeil', BANK * 4);
    this.gx = s('grainX', TOTAL * 16); this.gv = s('grainV', TOTAL * 16); this.phase = s('phase', ROWS * SETS * 8); this.list = s('grainList', TOTAL * 4); this.count = s('grainCount', 80); this.args = d.createBuffer({ size: 16, usage: BU.INDIRECT | BU.COPY_DST }); this.ghost = s('none', 64);
    this.u = d.createBuffer({ size: UNI * SLOTS, usage: BU.UNIFORM | BU.COPY_DST });
  }
  async compile(step: () => void) {
    const mk = (n: string, code: string, b: ('ud' | 'r' | 'w')[]) => { this.k[n] = new Kernel(this.gpu.device, `replay-${n}`, code, 'main', b); };
    mk('pack', PACK, ['ud', 'r', 'r', 'r', 'r', 'w']); mk('expand', EXPAND, ['ud', 'r', 'r', 'r', 'r', 'r', 'w', 'w', 'w', 'w']); mk('mark', MARK, ['ud', 'r', 'w']); mk('unmark', UNMARK, ['ud', 'r', 'r', 'w']); mk('ringIn', RING_IN, ['ud', 'r', 'r', 'w']); mk('ringOut', RING_OUT, ['ud', 'r', 'r', 'r', 'w', 'w', 'w', 'w']);
    await Promise.all(Object.values(this.k).map((k) => k.compile().then(step)));
  }

  // ---------------------------------------------------------------- room
  private take(bytes: number): Held { const size = Math.ceil(bytes / 65536) * 65536, i = this.pool.findIndex((h) => h.buf.size === size); if (i >= 0) return this.pool.splice(i, 1)[0]; const h = new Held(storage(this.gpu.device, 'replay-room', size)); this.all.add(h); return h; }
  private keep(h: Held): Held { h.users++; return h; }
  private drop(h: Held) { if (--h.users > 0) return; h.users = 0; this.pool.push(h); while (this.pool.length > 14) { const old = this.pool.shift()!; this.all.delete(old); old.buf.destroy(); } }
  /** bytes held for the replay */
  get bytes(): number { let n = 0; for (const h of this.all) n += h.buf.size; return n; }
  begin() { this.next = 0; }
  private uni(a: ArrayBuffer): GPUBufferBinding & { at: number } { const at = (this.next++ % SLOTS) * UNI; this.gpu.device.queue.writeBuffer(this.u, at, a); return { buffer: this.u, size: UNI, at }; }
  private run(p: GPUComputePassEncoder, k: string, x: number, u: ArrayBuffer, ...b: GPUBuffer[]) { const K = this.k[k], at = this.uni(u); p.setPipeline(K.pipeline); p.setBindGroup(0, K.bind({ buffer: this.u, size: UNI }, ...b), [at.at]); p.dispatchWorkgroups(x); }

  // ---------------------------------------------------------------- taking an instant
  /** Records everything the picture is made of right now. `ranges` lists the groups of particles that exist. */
  take_(enc: GPUCommandEncoder, o: { time: number; seen: number; ranges: Range[]; shells: Shell[]; calm: (index: number) => boolean }): Instant {
    const { m, rings } = this, S = m.solver, total = o.ranges.reduce((a, r) => Math.max(a, r.at + Math.ceil(r.count / BLOCK) * BLOCK), 0), key = `${m.layout}:${o.ranges.map((r) => `${r.id}@${r.at}`).join()}`, buf = this.keep(this.take(Math.max(1, total) * 16));
    // what does not change until the particles are laid out anew
    let still = this.lastStill; if (!still || still.key !== key) { if (still) { this.drop(still.ref); this.drop(still.mat); } still = { key, ref: this.keep(this.take(Math.max(1, total) * 16)), mat: this.keep(this.take(Math.max(1, total) * 16)) }; for (const r of o.ranges) { const n = r.count * 16; enc.copyBufferToBuffer(r.id < 0 ? S.idRef : m.bRef, (r.id < 0 ? r.at : r.bank) * 16, still.ref.buf, r.at * 16, n); enc.copyBufferToBuffer(r.id < 0 ? S.idMat : m.bMat, (r.id < 0 ? r.at : r.bank) * 16, still.mat.buf, r.at * 16, n); } this.lastStill = still; }
    this.keep(still.ref); this.keep(still.mat); let kin = this.lastKin; if (!kin || kin.layout !== m.layout || o.seen - kin.seen > 0.45 || kin.held.buf.size < total * 16) { if (kin) this.drop(kin.held); const h = this.keep(this.take(Math.max(1, total) * 16)); for (const r of o.ranges) enc.copyBufferToBuffer(r.id < 0 ? S.idKin : m.bKin, (r.id < 0 ? r.at : r.bank) * 16, h.buf, r.at * 16, r.count * 16); kin = this.lastKin = { held: h, seen: o.seen, layout: m.layout }; } this.keep(kin.held);
    const p = enc.beginComputePass({ label: 'record' }), marks: ShellMark[] = [];
    for (const r of o.ranges) { const a = new ArrayBuffer(32), U = new Uint32Array(a); U.set([r.id < 0 ? r.at : r.bank, r.count, r.at, 0]); new Float32Array(a)[4] = r.scale; if (r.id < 0) this.run(p, 'pack', Math.ceil(r.count / 256), a, S.idPos, S.idVel, S.idMat, S.idSurf, buf.buf); else this.run(p, 'pack', Math.ceil(r.count / 256), a, m.bPos, m.bVel, m.bMat, m.bSurf, buf.buf); }
    for (const s of o.shells) { // a skin at rest is remembered once
      const verts = s.relic.tpl!.skin.verts; let h = s.done ? this.settled.get(s) : undefined; if (!h) { h = this.take(verts * 2); this.run(p, 'mark', Math.ceil(verts / 128), new Uint32Array([verts, 0, 0, 0]).buffer, s.buf, h.buf); if (s.done) this.settled.set(s, this.keep(h)); } marks.push({ shell: s, marks: this.keep(h), verts });
    }
    for (const [s, h] of this.settled) if (!m.shells.includes(s)) { this.settled.delete(s); this.drop(h); }
    const grains: (RingMark | null)[] = []; for (const s of [...rings.sets, ...(rings.belt ? [rings.belt] : [])]) {
      if (o.calm(s.index)) { const old = this.lastGrains[s.index]; if (old) this.drop(old.buf); this.lastGrains[s.index] = null; continue; } let g = this.lastGrains[s.index]; const n = s.index < SETS ? GRAINS : s.alive;
      if (!g || g.key !== s.key || o.seen - g.seen > 0.24) { if (g) this.drop(g.buf); const h = this.keep(this.take(n * 8)), a = new ArrayBuffer(16); new Uint32Array(a).set([s.index * GRAINS, n]); new Float32Array(a)[2] = s.index < SETS ? s.outer : 4e5; this.run(p, 'ringIn', Math.ceil(n / 256), a, rings.gx, rings.gv, h.buf); g = this.lastGrains[s.index] = { index: s.index, key: s.key, buf: h, time: o.time, seen: o.seen }; } this.keep(g.buf); grains[s.index] = g;
    }
    p.end(); return { base: Uint32Array.from({ length: 64 }, (_, i) => m.relics[i]?.base ?? 0), time: o.time, seen: o.seen, layout: m.layout, total, ranges: o.ranges, buf, still, kin: kin.held, marks, grains };
  }
  release(i: Instant) { this.drop(i.buf); this.drop(i.still.ref); this.drop(i.still.mat); this.drop(i.kin); for (const m of i.marks) this.drop(m.marks); for (const g of i.grains) if (g) this.drop(g.buf); }
  forget() { if (this.lastStill) { this.drop(this.lastStill.ref); this.drop(this.lastStill.mat); } if (this.lastKin) this.drop(this.lastKin.held); for (const g of this.lastGrains) if (g) this.drop(g.buf); this.lastStill = null; this.lastKin = null; this.lastGrains = []; this.shown = null; for (const h of this.settled.values()) this.drop(h); this.settled.clear(); }

  // ---------------------------------------------------------------- showing it again
  /** Lays out the particles as they were `f` of the way from instant b to instant c; a and d lie before and after. */
  show(enc: GPUCommandEncoder, a: Instant | null, b: Instant, c: Instant | null, d: Instant | null, f: number, rests: { start: number; count: number; id: number }[], shells: ShownShell[]) {
    const { m } = this; if (this.shown?.still !== b.still) { if (b.total) { enc.copyBufferToBuffer(b.still.ref.buf, 0, this.ref, 0, b.total * 16); } this.shown = { still: b.still, kin: null as never, rests: '' }; }
    if (this.shown.kin !== b.kin) { if (b.total) enc.copyBufferToBuffer(b.kin.buf, 0, this.kin, 0, b.total * 16); this.shown.kin = b.kin; }
    enc.clearBuffer(this.veil); const p = enc.beginComputePass({ label: 'replay' }), where = (i: Instant | null, r: Range) => i?.ranges.find((x) => x.id === r.id && x.count === r.count && (r.id >= 0 || (i.still === b.still && x.at === r.at)))?.at, none = this.ghost;
    for (const r of b.ranges) { const oa = where(a, r), oc = where(c, r), od = oc === undefined ? undefined : where(d, r), A = new ArrayBuffer(64), U = new Uint32Array(A), F = new Float32Array(A), t0 = b.time; U.set([r.count, r.at, (oa !== undefined ? 1 : 0) | (oc !== undefined ? 2 : 0) | (od !== undefined ? 4 : 0)]); F[3] = f; U.set([oa ?? 0, r.at, oc ?? 0, od ?? 0], 4); F.set([(a?.time ?? t0) - t0, 0, (c?.time ?? t0) - t0, (d?.time ?? t0) - t0, r.scale], 8); this.run(p, 'expand', Math.ceil(r.count / 256), A, a?.buf.buf ?? none, b.buf.buf, c?.buf.buf ?? none, d?.buf.buf ?? none, b.still.mat.buf, this.pos, this.vel, this.mat, this.surf); }
    // which particle carries which name, now and in the bodies at rest
    const map = (lo: number, hi: number, bank: boolean) => { const u = new Uint32Array(68); u.set([lo, hi, bank ? FLAG : 0, 0]); u.set(b.base, 4); const K = m.k.map, at = this.uni2(u); p.setPipeline(K.pipeline); p.setBindGroup(0, K.bind(at, bank ? m.bPos : this.pos, bank ? m.bRef : this.ref, this.names)); p.dispatchWorkgroups(Math.ceil((hi - lo) / 256)); };
    if (b.total) map(0, b.total, false); const rk = rests.map((r) => r.id).join(); if (this.shown.rests !== rk) { this.shown.rests = rk; for (const r of rests) map(r.start, r.start + r.count, true); }
    for (const s of shells) {
      const t = s.relic.tpl!.skin as SkinTable, next = c?.marks.find((x) => x.shell === s.mark.shell), A = new ArrayBuffer(16); new Uint32Array(A).set([t.verts, 0]); new Float32Array(A)[2] = next ? f : 0; this.run(p, 'unmark', Math.ceil(t.verts / 64), A, s.mark.marks.buf, (next ?? s.mark).marks.buf, s.out);
      const K = m.k.skin, at = this.uni2(new Uint8Array(m.skinUni(s.relic, s.side | 512, s.lo, s.hi, s.live, false, undefined))); p.setPipeline(K.pipeline); p.setBindGroup(0, K.bind(at, s.relic.tpl!.near, this.names, s.live ? this.pos : m.bPos, s.live ? this.mat : m.bMat, s.live ? this.ref : m.bRef, s.out, s.live ? this.veil : this.bVeil)); p.dispatchWorkgroups(Math.ceil(t.verts / 64));
    }
    p.end();
  }
  /** Uniform buffers of whole kernels borrowed from the simulation; a handful, used in turn. */
  private spare: GPUBuffer[] = []; private spareNext = 0;
  private uni2(a: Uint32Array | Uint8Array): GPUBuffer { const i = this.spareNext++ % 48, b = (this.spare[i] ??= this.gpu.device.createBuffer({ size: 512, usage: BU.UNIFORM | BU.COPY_DST })); this.gpu.device.queue.writeBuffer(b, 0, a as Uint8Array<ArrayBuffer>); return b; }

  /** Rings and belt at the same moment. `sets` tells where each ring's rows stood. */
  showRings(enc: GPUCommandEncoder, b: Instant, c: Instant | null, now: { time: number; seen: number }, sets: { index: number; normal: [number, number, number]; gm: number; inner: number; outer: number; rows: Float64Array | null; count: number }[], find: (index: number, after: number) => RingMark | null) {
    if (!sets.length) return; const q = this.gpu.device.queue, ph = new Float32Array(ROWS * SETS * 2); for (const s of sets) if (s.rows) for (let i = 0; i < ROWS; i++) ph[(s.index * ROWS + i) * 2] = ph[(s.index * ROWS + i) * 2 + 1] = s.rows[i] % (2 * Math.PI); q.writeBuffer(this.phase, 0, ph); q.writeBuffer(this.count, 0, new Uint32Array(20)); q.writeBuffer(this.count, 0, new Uint32Array([4]));
    const p = enc.beginComputePass({ label: 'replay-rings' }); for (const s of sets) {
      const g = b.grains[s.index] ?? null, h = g ? find(s.index, g.seen) : null, same = !!h && h.key === g!.key, A = new ArrayBuffer(64), F = new Float32Array(A), U = new Uint32Array(A), f = g && same ? Math.min(1, Math.max(0, (now.seen - g.seen) / Math.max(h!.seen - g.seen, 1e-6))) : 0;
      F.set([...s.normal, s.gm, s.inner, s.outer, s.index < SETS ? s.outer : 4e5, f]); U.set([s.index * GRAINS, s.count, (g ? 1 : 0) | (same ? 2 : 0) | (s.index < SETS ? 0 : 4), s.index], 8); F[12] = same ? h!.time - g!.time : 0; F[13] = g ? now.time - g.time : 0; this.run(p, 'ringOut', Math.ceil(s.count / 256), A, g?.buf.buf ?? this.ghost, same ? h!.buf.buf : this.ghost, this.phase, this.gx, this.gv, this.list, this.count);
    } p.end(); enc.copyBufferToBuffer(this.count, 0, this.args, 0, 16); void c;
  }
}
