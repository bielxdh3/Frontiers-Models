// Rings and belts as grains in real orbits.
//
// Each ring is a table of grains, laid out in rows that circle together. A calm grain follows the orbit formula. As soon
// as something pulls at it noticeably, or its planet changes, it leaves the table and is integrated under the gravity of
// everything around it: exact motion about the planet, with kicks from all the others in between. Grains that meet
// lose their random motion, so a wake closes again after some orbits.
import { BU, type Gpu, Kernel, Readback, storage } from '../gpu/kit.ts';
import { type V3, add, clamp, cross, dist, dot, len, mad, mul, norm, sub } from '../math.ts';
import type { Body, World } from '../app/world.ts';
import { G } from './materials.ts';
import type { Domain, Matter } from './matter.ts';

export const ROWS = 192, COLS = 768, GRAINS = ROWS * COLS, SETS = 4, BELT = 18000, TOTAL = SETS * GRAINS + BELT;
const SRC = 40, FRESH = 1, WAKE = 2, LOOSE = 4, NOSLOT = 8, ALIVE = 16;

export const GRID = /* wgsl */ `
const ROWS = ${ROWS}u; const COLS = ${COLS}u; const NG = ${GRAINS}u; const SETS = ${SETS}u; const SUB = 9u; const TURN = 6.283185307179586;
fn gh(a: u32) -> f32 { var x = a * 747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u; x = (x >> 22u) ^ x; return f32(x & 0xFFFFFFu) / 16777216.0; }
fn ringBase(n: vec3f) -> mat3x3f { let a = normalize(cross(n, vec3f(0.31, 0.77, 0.55))); return mat3x3f(a, cross(n, a), n); }
fn slotR(i: u32, a: f32, c: f32) -> f32 { return sqrt(mix(a * a, c * c, (f32(i / COLS) + gh(i * 3u + 1u)) / f32(ROWS))); }
`;

const STEP = GRID + /* wgsl */ `
struct S { n: vec4f, ring: vec4f, shift: vec4f, shiftV: vec4f, acc: vec4f, k: vec4u, m: vec4u, src: array<vec4f, ${SRC * 2}> };
// n: normal, mass (G M) the slots were laid out for; ring: inner, outer, G M now, radius of the host; shift, shiftV: change of frame, real time; acc: -, dt
// k: first grain, grains, substeps, flags; m: sources, set, -, -; src: position, G m (negative: feels no recoil, soft) / velocity, radius
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read_write> gx: array<vec4f>; // position in the frame of the host, share that is still part of the sheet
@group(0) @binding(2) var<storage, read_write> gv: array<vec4f>; // velocity; 0 calm, 1 on its own, 2 gone
@group(0) @binding(3) var<storage, read> phase: array<vec2f>;    // of every row, at the beginning and the end of the frame
@group(0) @binding(4) var<storage, read_write> list: array<u32>;
@group(0) @binding(5) var<storage, read_write> count: array<atomic<u32>>;
fn cs(z: f32) -> vec2f { // Stumpff functions
  if (abs(z) < 1.0) { return vec2f(0.5 - z * (1.0 / 24.0 - z * (1.0 / 720.0 - z * (1.0 / 40320.0 - z / 3628800.0))), 1.0 / 6.0 - z * (1.0 / 120.0 - z * (1.0 / 5040.0 - z * (1.0 / 362880.0 - z / 39916800.0)))); }
  if (z > 0.0) { let s = sqrt(z); return vec2f((1.0 - cos(s)) / z, (s - sin(s)) / (z * s)); }
  let s = min(sqrt(-z), 40.0); return vec2f((cosh(s) - 1.0) / -z, (sinh(s) - s) / (-z * s));
}
struct PV { x: vec3f, v: vec3f };
/** Motion about the host alone, exact for any time. */
fn orbit(q: PV, dt0: f32, mu: f32) -> PV {
  if (mu <= 0.0) { return PV(q.x + q.v * dt0, q.v); }
  let r = length(q.x); let vr = dot(q.x, q.v) / r; let al = 2.0 / r - dot(q.v, q.v) / mu; let w = sqrt(mu); var dt = dt0; if (al > 1e-7) { let P = TURN / (w * al * sqrt(al)); dt -= round(dt / P) * P; }
  var c = select(w * dt / r, w * al * dt, al > 1e-7); for (var k = 0; k < 7; k++) { let z = al * c * c; let f = cs(z); let F = (r * vr / w) * c * c * f.x + (1.0 - al * r) * c * c * c * f.y + r * c - w * dt; let D = (r * vr / w) * c * (1.0 - z * f.y) + (1.0 - al * r) * c * c * f.x + r; let h = F / max(abs(D), 1e-6) * sign(D); c -= h; if (abs(h) < 1e-6 * abs(c)) { break; } }
  let z = al * c * c; let f = cs(z); let a = 1.0 - c * c * f.x / r; let g = dt - c * c * c * f.y / w; let x = q.x * a + q.v * g; let r2 = max(length(x), 1e-6); return PV(x, q.x * ((w / (r * r2)) * (z * f.y - 1.0) * c) + q.v * (1.0 - c * c * f.x / r2));
}
/** Pull of everything but the host; the host itself falls along, so only the difference counts. w: 1 if inside something. */
fn pull(x: vec3f, t: f32) -> vec4f {
  var a = vec4f(0.0); for (var j = 0u; j < U.m.x; j++) {
    let s = U.src[j * 2u]; let u = U.src[j * 2u + 1u]; let p = s.xyz + u.xyz * t; let d = p - x; let r2 = dot(d, d);
    if (s.w < 0.0) { let q = r2 + u.w * u.w; a += vec4f(d * (-s.w / (q * sqrt(q))), 0.0); continue; } // a clump of simulated matter
    if (r2 < u.w * u.w) { a.w = 1.0; } let m = max(r2, u.w * u.w); let l = dot(p, p); a += vec4f(d * (s.w / (m * sqrt(m))) - p * (s.w / max(l * sqrt(l), 1e-9)), 0.0);
  } return a;
}
fn slotAt(i: u32, end: u32, gm: f32) -> PV { let B = ringBase(U.n.xyz); let row = i / COLS; let r = slotR(i, U.ring.x, U.ring.y); let ph = phase[U.m.y * ROWS + row]; let f = select(ph.x, ph.y, end == 1u) + (f32(i % COLS) + gh(i * 3u + 2u)) * TURN / f32(COLS); let e = B[0] * cos(f) + B[1] * sin(f); return PV(e * r, cross(U.n.xyz, e) * sqrt(max(gm, 0.0) / r)); }
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= U.k.y) { return; } let id = U.k.x + i; let F = U.k.w; let dt = U.acc.w; let real = U.shiftV.w; let slots = (F & ${NOSLOT}u) == 0u; let mu = U.ring.z;
  var X = gx[id]; var V = gv[id]; if ((F & ${FRESH}u) != 0u && slots) { let s = slotAt(i, 0u, U.n.w); X = vec4f(s.x, U.shift.w); V = vec4f(s.v, 0.0); }
  var st = V.w; var c = X.w; var q = PV(X.xyz, V.xyz); var r0 = 0.0; if (slots) { r0 = slotR(i, U.ring.x, U.ring.y); } else { r0 = length(q.x); }
  if (st < 0.5 && slots) {
    q = slotAt(i, 0u, U.n.w); let a = pull(q.x, 0.0); let own = mu / (r0 * r0);
    if (a.w > 0.5) { st = 2.0; } else if ((F & ${WAKE}u) != 0u || length(a.xyz) > 3.5e-3 * own) { st = 1.0; } else { q = slotAt(i, 1u, U.n.w); c = min(1.0, c + real * 1.6); }
  }
  q.x += U.shift.xyz * select(0.0, 1.0, (F & ${FRESH}u) == 0u); q.v += U.shiftV.xyz;
  if (st > 0.5 && st < 1.5) {
    let n = max(U.k.z, 1u); let h = dt / f32(n); var tide = 0.0; var hit = false;
    for (var s = 0u; s < n; s++) { let t = f32(s) * h; let a = pull(q.x, t); q.v += a.xyz * h * 0.5; q = orbit(q, h, mu); let b = pull(q.x, t + h); q.v += b.xyz * h * 0.5; tide = max(tide, length(b.xyz)); if (b.w > 0.5 || length(q.x) < U.ring.w) { hit = true; break; } }
    let r = length(q.x); if (hit || any(abs(q.x) > vec3f(1e9)) || q.x.x != q.x.x) { st = 2.0; c = 0.0; }
    else if (slots) {
      var settle = false;
      if ((F & ${ALIVE}u) != 0u && mu > 0.0) { // collisions between neighbours: round and flat orbits, slowly spread out evenly again
        let N = U.n.xyz; let vc = sqrt(mu / r); let w = vc / r; let z = dot(q.x, N); let flat = q.x - N * z; let er = flat / max(length(flat), 1e-9); let et = cross(N, er); let vr = dot(q.v, er); let vt = dot(q.v, et); let vz = dot(q.v, N);
        let e = sqrt(vr * vr + 4.0 * (vt - vc) * (vt - vc) + vz * vz) / vc; let turns = dt * w / TURN; let D = (1.0 - exp(-turns / 5.0)) * (1.0 - smoothstep(0.10, 0.32, e)) * step(r, U.ring.y * 2.5); let back = (1.0 - exp(-turns / 30.0)) * step(1e-6, D);
        q.v += er * (-vr * D) + et * ((vc - vt) * D) + N * (-vz * D); q.x += N * (-z * D) + er * ((r0 - r) * back); settle = tide < 1.2e-3 * mu / (r * r) && e < 0.02 && abs(r / r0 - 1.0) < 0.02;
        if (settle) { c += turns / 3.0; }
      }
      if (!settle) { c = max(0.0, c - real * 4.0); } if (c >= 1.0) { st = 0.0; c = 1.0; q = slotAt(i, 1u, mu); }
    }
  } else if (st > 1.5) { // swept away: the neighbours close the gap in time
    if (slots && (F & ${ALIVE}u) != 0u && mu > 0.0) { let s = slotAt(i, 1u, mu); let a = pull(s.x, dt); if (length(a.xyz) < 1.2e-3 * mu / (r0 * r0)) { c += dt * sqrt(mu / (r0 * r0 * r0)) / TURN / 26.0; } if (c >= 1.0) { st = 0.0; q = s; } } else { c = max(0.0, c - real * 4.0); }
  }
  if (st > 0.5 && st < 1.5 && slots) { list[atomicAdd(&count[1], SUB) / SUB] = id; if (abs(length(q.x) / r0 - 1.0) < 0.14 && abs(dot(q.x, U.n.xyz)) < 0.05 * r0) { atomicAdd(&count[20u + U.m.y], 1u); } }
  if (st < 1.5) { atomicAdd(&count[4u + U.m.y], 1u); if (st < 0.5) { atomicAdd(&count[12u + U.m.y], 1u); } }
  gx[id] = vec4f(q.x, clamp(c, 0.0, 1.0)); gv[id] = vec4f(q.v, st);
}
`;

interface Frame { pos: V3; vel: V3 }
export interface RingSet { index: number; host: Body | null; frame: Frame; was: { pos: V3; vel: V3 }; domain: Domain | null; inner: number; outer: number; kind: number; normal: V3; gm: number; phase: Float64Array; fresh: boolean; rise: boolean; wake: boolean; /** share of the grains that are still part of the smooth sheet, and still exist */ calm: number; alive: number; /** share of those that fly on their own but still keep to the ring */ tidy: number; /** what the frame hangs on */ key: object | null; /** 1, falling to 0 once there is nothing left to circle */ fade: number }

export class Rings {
  readonly gx: GPUBuffer; readonly gv: GPUBuffer; readonly phase: GPUBuffer; readonly list: GPUBuffer; readonly args: GPUBuffer; private count: GPUBuffer; private k: Kernel; private uni: GPUBuffer[]; private groups: GPUBindGroup[] = []; private read: Readback; private after_: (() => void)[] = [];
  sets: RingSet[] = []; /** the asteroid belt, once something has upset it */ belt: RingSet | null = null; beltAlive = 0; private pd = new Float32Array(ROWS * SETS * 2); private version = 0;
  constructor(private gpu: Gpu) {
    const d = gpu.device; this.gx = storage(d, 'grainX', TOTAL * 16); this.gv = storage(d, 'grainV', TOTAL * 16); this.phase = storage(d, 'grainPhase', ROWS * SETS * 8); this.list = storage(d, 'grainList', TOTAL * 4); this.count = storage(d, 'grainCount', 96); this.args = d.createBuffer({ size: 16, usage: BU.INDIRECT | BU.COPY_DST });
    this.uni = Array.from({ length: SETS + 1 }, () => d.createBuffer({ size: 112 + SRC * 32, usage: BU.UNIFORM | BU.COPY_DST })); this.k = new Kernel(d, 'grains', STEP, 'main', ['u', 'w', 'w', 'r', 'w', 'w']); this.read = new Readback(d, 'grains', 96, 3);
  }
  async compile() { await this.k.compile(); this.groups = this.uni.map((u) => this.k.bind(u, this.gx, this.gv, this.phase, this.list, this.count)); }
  clear() { this.sets = []; this.belt = null; this.beltAlive = 0; this.version++; }
  of(b: Body) { return this.sets.find((s) => s.host === b); }
  /** grains that exist and are simulated right now */
  get total() { return this.sets.reduce((a, s) => a + s.alive, 0) + (this.belt ? this.beltAlive : 0); }

  /** Every ringed body has its grains; `rise` lets a new ring appear softly. */
  sync(world: World, rise = false) {
    for (const b of world.bodies) {
      if (!b.ring || !b.alive || b.leaving) continue; const r = b.ring, s = this.of(b);
      if (s) { if (Math.abs(s.inner / r.inner - 1) + Math.abs(s.outer / r.outer - 1) > 1e-6 || s.kind !== r.kind) { const redo = s.kind !== r.kind || Math.abs(s.inner / s.outer - r.inner / r.outer) > 1e-4; s.inner = r.inner; s.outer = r.outer; s.kind = r.kind; s.normal = r.normal; if (redo) { s.fresh = true; s.rise = true; } } continue; }
      let index = 0; while (this.sets.some((x) => x.index === index)) index++; if (index >= SETS) { const old = this.sets.shift()!; if (old.host?.ring) old.host.ring.strength = 0; index = old.index; }
      const phase = new Float64Array(ROWS); for (let i = 0; i < ROWS; i++) phase[i] = Math.random() * 2 * Math.PI; this.sets.push({ index, host: b, frame: b, was: { pos: [...b.pos] as V3, vel: [...b.vel] as V3 }, domain: null, inner: r.inner, outer: r.outer, kind: r.kind, normal: r.normal, gm: -1, phase, fresh: true, rise, wake: false, calm: 1, alive: GRAINS, tidy: 0, key: b, fade: 1 });
    }
    this.sets = this.sets.filter((s) => s.host === null || s.host.matter !== null || world.bodies.includes(s.host) || (s.host = null) === null).filter((s) => s.fade > 0);
  }
  /** The planet of a ring has become part of something else. */
  rehost(from: Body, to: Body | null) { for (const s of this.sets) if (s.host === from) { s.host = to; s.wake = true; from.ring = undefined; } }
  /** The belt leaves its rails: positions and velocities continue exactly where the orbit formula had brought them. */
  wakeBelt(sun: Frame, rocks: Float32Array, time: number) {
    if (this.belt) return; const n = rocks.length / 8, x = new Float32Array(n * 4), v = new Float32Array(n * 4), oct = (a: number, b: number): V3 => { let z = 1 - Math.abs(a) - Math.abs(b), p = a, q = b; if (z < 0) { p = (1 - Math.abs(b)) * (a >= 0 ? 1 : -1); q = (1 - Math.abs(a)) * (b >= 0 ? 1 : -1); } return norm([p, q, z]); };
    for (let i = 0; i < n; i++) { const a = rocks[i * 8], e = rocks[i * 8 + 1], M = rocks[i * 8 + 2] + rocks[i * 8 + 3] * time; let E = M + e * Math.sin(M); for (let k = 0; k < 6; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); const P = oct(rocks[i * 8 + 4], rocks[i * 8 + 5]), N = oct(rocks[i * 8 + 6], rocks[i * 8 + 7]), Q = cross(N, P), b = Math.sqrt(1 - e * e), w = (rocks[i * 8 + 3] * a) / (1 - e * Math.cos(E)); x.set(add(mul(P, a * (Math.cos(E) - e)), mul(Q, a * b * Math.sin(E))), i * 4); v.set(add(mul(P, -w * Math.sin(E)), mul(Q, w * b * Math.cos(E))), i * 4); v[i * 4 + 3] = 1; }
    const q = this.gpu.device.queue; q.writeBuffer(this.gx, SETS * GRAINS * 16, x); q.writeBuffer(this.gv, SETS * GRAINS * 16, v); this.beltAlive = n;
    this.belt = { index: SETS, host: null, frame: { pos: [...sun.pos] as V3, vel: [...sun.vel] as V3 }, was: { pos: [...sun.pos] as V3, vel: [...sun.vel] as V3 }, domain: null, inner: 1, outer: 1, kind: 2, normal: [0, 0, 1], gm: -1, phase: new Float64Array(0), fresh: false, rise: false, wake: true, calm: 0, alive: n, tidy: 0, key: null, fade: 1 };
  }

  /** Advances all grains by dt. `was` holds where bodies and groups of matter stood at the beginning of the frame. */
  encode(enc: GPUCommandEncoder, world: World, matter: Matter, was: Map<object, Frame>, dt: number, real: number, gravity: number) {
    if (!this.sets.length && !this.belt) return; const q = this.gpu.device.queue, all = this.belt ? [...this.sets, this.belt] : this.sets, at = (o: object, now: Frame): Frame => was.get(o) ?? now; q.writeBuffer(this.count, 0, new Uint32Array(24).fill(0)); q.writeBuffer(this.count, 0, new Uint32Array([4]));
    const p = enc.beginComputePass({ label: 'grains' }); p.setPipeline(this.k.pipeline);
    for (const s of all) {
      const isBelt = s === this.belt; if (isBelt) { const sun = world.bodies.filter((b) => b.alive && !b.leaving && (b.kind === 'star' || b.kind === 'blackhole')).sort((a, b) => b.mass / dist(b.pos, s.frame.pos) ** 2 - a.mass / dist(a.pos, s.frame.pos) ** 2)[0]; s.host = sun ?? null; }
      // the frame: the planet itself, the group of matter it is made of, or, if all is gone, a point that drifts on
      const D = s.host && s.host.matter !== null ? (matter.domainOf(s.host) ?? null) : null, F: Frame = D ? { pos: D.org, vel: D.vel } : (s.host ?? { pos: mad(s.was.pos, s.was.vel, dt), vel: s.was.vel }), F0 = D ? at(D, F) : s.host ? at(s.host, F) : s.was, gm = D || !s.host ? 0 : G * gravity * s.host.mass, changed = s.gm >= 0 && !D && s.domain === null && Math.abs(gm / Math.max(s.gm, 1e-12) - 1) > 0.02;
      // moving a planet by hand takes its ring along; only a change of what the frame hangs on shifts the grains
      const key = D ?? s.host, moved = key !== s.key && key !== null, shift: V3 = moved ? sub(s.was.pos, F0.pos) : [0, 0, 0], shiftV: V3 = moved ? sub(s.was.vel, F0.vel) : [0, 0, 0]; s.key = key; if (!s.host && !isBelt) s.fade -= real / 3; s.was = { pos: [...F.pos] as V3, vel: [...F.vel] as V3 }; s.frame = F; const old = s.gm < 0 ? gm : s.gm;
      // everybody whose pull can be felt, seen from the frame at the beginning of the step
      const src: number[] = []; let feel = 0, near = Infinity; const outer = isBelt ? 4e5 : s.outer, M = Math.max(gm, D ? G * gravity * D.bodies.reduce((a, t) => a + t.mass, 0) : 0, 1e-9);
      const list = world.bodies.filter((b) => b !== s.host && b.alive && !b.leaving && !b.grabbed && b.matter === null).map((b) => { const o = at(b, b), d = dist(o.pos, F0.pos), m = G * gravity * b.mass; return { b, o, d, m, t: (m * 2) / Math.max(d - outer, 0.25 * outer) ** 3 }; }).sort((a, b) => b.t - a.t).slice(0, D ? 8 : 14);
      for (const x of list) { if (x.t < 3e-7 * (M / outer ** 3) && !D) continue; const r = sub(x.o.pos, F0.pos), v = dt > 0 ? mul(sub(sub(x.b.pos, x.o.pos), sub(F.pos, F0.pos)), 1 / dt) : sub(x.b.vel, F.vel); src.push(...r, x.m, ...v, x.b.radius); feel = Math.max(feel, x.t / (M / outer ** 3)); near = Math.min(near, Math.max(x.d - outer, x.b.radius) / Math.max(len(v), 1e-6), Math.sqrt(Math.max(x.d - outer, x.b.radius * 2) ** 3 / (x.m + 1e-9))); }
      for (const O of matter.domains) { for (const c of [...O.clumps].sort((a, b) => b.m - a.m).slice(0, O === D ? 24 : 6)) { if (src.length >= SRC * 8 - 24) break; const o = at(O, { pos: O.org, vel: O.vel }), rel = sub(o.pos, O.org); src.push(...sub(add([c.x, c.y, c.z], rel), F0.pos), -G * gravity * c.m, ...sub([c.vx, c.vy, c.vz], F.vel), 0.22 * O.scale); feel = 1; near = Math.min(near, O.tau); } for (const t of O.bodies) if (src.length < SRC * 8 - 8) src.push(...sub(t.body.pos, F.pos), 0, 0, 0, 0, t.R * 0.94); }
      const inner = Math.max(isBelt ? 3e5 : s.inner, 1), T = 2 * Math.PI * Math.sqrt(inner ** 3 / M), steps = feel > 1e-4 || D ? clamp(Math.ceil(dt / Math.max(Math.min(D ? T / 60 : T / 9, near * 0.12), 1e-9)), 1, 14) : 1;
      if (!isBelt) for (let i = 0; i < ROWS; i++) { const f = (i + 0.5) / ROWS, r = Math.sqrt(s.inner * s.inner * (1 - f) + s.outer * s.outer * f), w = Math.sqrt(Math.max(s.gm < 0 ? gm : s.gm, 0) / r ** 3), a = s.phase[i], b = (a + w * dt) % (2 * Math.PI); this.pd[(s.index * ROWS + i) * 2] = a; this.pd[(s.index * ROWS + i) * 2 + 1] = b; s.phase[i] = b; }
      const wake = s.wake || changed || !!D || (!s.host && !isBelt), flags = (s.fresh ? FRESH : 0) | (wake ? WAKE : 0) | (D ? LOOSE : 0) | (isBelt ? NOSLOT : 0) | (!D && s.host && gravity > 0 ? ALIVE : 0), a = new ArrayBuffer(112 + SRC * 32), f = new Float32Array(a), u = new Uint32Array(a);
      f.set([...norm(s.normal), old, s.inner, s.outer, gm, D ? 0 : (s.host?.radius ?? 0) * 0.99, ...(s.fresh ? [0, 0, 0] : shift), s.fresh ? (s.rise ? 0 : 1) : 0, ...(s.fresh ? [0, 0, 0] : shiftV), real, 0, 0, 0, dt]); u.set([s.index * GRAINS, isBelt ? s.alive : GRAINS, steps, flags, src.length / 8, s.index, 0, 0], 20); f.set(src.slice(0, SRC * 8), 28); q.writeBuffer(this.uni[s.index], 0, a);
      s.gm = D ? s.gm : gm; s.domain = D; s.fresh = false; s.wake = false; p.setBindGroup(0, this.groups[s.index]); p.dispatchWorkgroups(Math.ceil((isBelt ? s.alive : GRAINS) / 256));
    }
    p.end(); q.writeBuffer(this.phase, 0, this.pd); enc.copyBufferToBuffer(this.count, 0, this.args, 0, 16);
    const v = this.version, got = this.read.copy(enc, this.count); if (got) this.after_.push(() => got((x) => { if (v !== this.version) return; const n = new Uint32Array(x); for (const s of this.sets) { s.alive = n[4 + s.index]; s.calm = n[12 + s.index] / GRAINS; s.tidy = n[20 + s.index] / GRAINS; } this.beltAlive = n[4 + SETS]; }));
  }
  after() { for (const f of this.after_) f(); this.after_ = []; }
}
void dot;
