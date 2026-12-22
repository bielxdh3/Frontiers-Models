// Kernels around the solver: filling bodies with matter, moving matter between states, tools, tracking, skins.
import { SKIN_K } from './skin.ts';
import { COMMON, MAT_WGSL, MAX_ROOTS } from './wgsl.ts';

export const MAX_TRACK = 16;
export const MAX_OPS = 16;

export const TAG = /* wgsl */ `
// identity of a particle: original material (4 bits), relic slot (6), index inside the relic's template (22)
fn tagSlot(w: u32) -> u32 { return (w >> 4u) & 63u; }
fn tagIndex(w: u32) -> u32 { return w >> 10u; }
fn rnd(n: u32) -> f32 { var x = n * 747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u; return f32((x >> 22u) ^ x) / 4294967296.0; }
fn qturn(q: vec4f, v: vec3f) -> vec3f { let t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
`;

/** A calm body becomes matter: every particle gets its place, mass, temperature and pressure from the interior profile. */
export const FILL = MAT_WGSL + TAG + /* wgsl */ `
struct Fill {
  dst: u32, count: u32, slot: u32, gas: u32,
  center: vec3f, R: f32, vel: vec3f, H: f32, omega: vec3f, polar: f32, q: vec4f,
  mscale: f32, bias: f32, Kscale: f32, V: f32,
  rhoc: f32, warm: f32, frost: f32, pad: f32,
  to: vec4f, mats: vec4u,
  prof: array<vec4f, 202>,
};
@group(0) @binding(0) var<uniform> U: Fill;
@group(0) @binding(1) var<storage, read> tpl: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> pos: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> vel: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> mat: array<vec4u>;
@group(0) @binding(5) var<storage, read_write> hold: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> refp: array<vec4u>;
@group(0) @binding(7) var<storage, read_write> surf: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let k = g.x; if (k >= U.count) { return; }
  let i = U.dst + k; let t = tpl[k]; let f = min(1.0, length(t.xyz));
  let x = f * 200.0; let c = min(u32(x), 199u); let pr = mix(U.prof[c], U.prof[c + 1u], x - f32(c)); // rho, eta, P, T
  var id = U.mats.x; if (f > U.to.x) { id = U.mats.y; } if (f > U.to.y) { id = U.mats.z; } if (f > U.to.z) { id = U.mats.w; }
  let m = select(pr.x * U.V, t.w, U.gas == 1u) * U.mscale; let x0 = t.xyz * U.R * vec3f(1.0, 1.0, U.polar); let r = qturn(U.q, x0);
  pos[i] = vec4f(U.center + r, m);
  vel[i] = vec4f(U.vel + cross(U.omega, r), U.H);
  var V0 = t.w * U.V * pr.y; var K = MAT_K[id] * U.Kscale; if (U.gas == 1u) { V0 = m / U.rhoc; K = U.Kscale; }
  // a body warmed from outside is hottest at the skin; the freezer only reaches the crust
  let T = max(0.03, pr.w + U.warm * smoothstep(0.55, 1.0, f) - U.frost * pr.w * 0.7 * smoothstep(0.85, 1.0, f));
  mat[i] = vec4u(bitcast<u32>(V0), bitcast<u32>(K), bitcast<u32>(MAT_CV[id] * T), id | (U.slot << 4u));
  hold[i] = vec4f(pr.z, 0.0, -(1.0 + U.bias), 1.0);
  refp[i] = vec4u(bitcast<vec3u>(x0), id | (U.slot << 4u) | (k << 10u));
  surf[i] = vec4f(0.0);
}
`;

const MOVE = /* wgsl */ `
struct Move { src: u32, dst: u32, count: u32, flags: u32, pivot: vec3f, warm: f32, q: vec4f, offset: vec3f, pad0: f32, vel: vec3f, pad1: f32, omega: vec3f, pad2: f32 };
@group(0) @binding(0) var<uniform> U: Move;
@group(0) @binding(1) var<storage, read> list: array<u32>;
fn srcOf(k: u32) -> u32 { if ((U.flags & 1u) != 0u) { return list[U.src + k]; } return U.src + k; }
`;
/** Copies particles between the working arrays and the resting ones, turning and shifting them into the new frame. */
export const MOVE_A = TAG + MOVE + /* wgsl */ `
@group(0) @binding(2) var<storage, read> sp: array<vec4f>;
@group(0) @binding(3) var<storage, read> sv: array<vec4f>;
@group(0) @binding(4) var<storage, read> ss: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> dp: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> dv: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> ds: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= U.count) { return; }
  var j = srcOf(g.x); let i = U.dst + g.x; var p = sp[j]; var v = sv[j]; var n = ss[j];
  if ((U.flags & 4u) != 0u) { // two particles become one: the list holds pairs
    j = list[U.src + 2u * g.x]; let k = list[U.src + 2u * g.x + 1u]; let a = sp[j]; let b = sp[k]; let m = a.w + b.w; let w = b.w / max(m, 1e-30); p = vec4f(mix(a.xyz, b.xyz, w), m); let va = sv[j]; let vb = sv[k]; v = vec4f(mix(va.xyz, vb.xyz, w), pow(va.w * va.w * va.w + vb.w * vb.w * vb.w, 1.0 / 3.0)); n = mix(ss[j], ss[k], w);
  }
  let r = qturn(U.q, p.xyz - U.pivot);
  dp[i] = vec4f(U.offset + r, p.w);
  var w = qturn(U.q, v.xyz); if ((U.flags & 2u) != 0u) { w = vec3f(0.0); } // 2: the source was a rigid body at rest in its own frame
  dv[i] = vec4f(U.vel + w + cross(U.omega, r), v.w);
  ds[i] = vec4f(qturn(U.q, n.xyz), n.w);
}
`;
export const MOVE_B = MAT_WGSL + TAG + MOVE + /* wgsl */ `
@group(0) @binding(2) var<storage, read> sm: array<vec4u>;
@group(0) @binding(3) var<storage, read> sh: array<vec4f>;
@group(0) @binding(4) var<storage, read> sr: array<vec4u>;
@group(0) @binding(5) var<storage, read_write> dm: array<vec4u>;
@group(0) @binding(6) var<storage, read_write> dh: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> dr: array<vec4u>;
@group(0) @binding(8) var<storage, read> sp: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= U.count) { return; }
  var j = srcOf(g.x); let i = U.dst + g.x; var m = sm[j]; var h = sh[j];
  if ((U.flags & 4u) != 0u) {
    j = list[U.src + 2u * g.x]; let k = list[U.src + 2u * g.x + 1u]; let ma = sp[j].w; let mb = sp[k].w; let w = mb / max(ma + mb, 1e-30); let a = sm[j]; let b = sm[k]; let f = bitcast<vec3f>(a.xyz); let e = bitcast<vec3f>(b.xyz);
    m = vec4u(bitcast<vec3u>(vec3f(f.x + e.x, mix(f.yz, e.yz, w))), a.w); let ha = sh[j]; let hb = sh[k]; h = vec4f(mix(ha.xy, hb.xy, w), pow(max(ha.z, 0.0) * ha.z * ha.z + max(hb.z, 0.0) * hb.z * hb.z, 1.0 / 3.0), min(ha.w, hb.w));
  }
  if (U.warm != 1.0) { m.z = bitcast<u32>(bitcast<f32>(m.z) * U.warm); }
  dm[i] = m; dh[i] = h; dr[i] = sr[j];
}
`;
export const MOVE_C = MOVE + /* wgsl */ `
@group(0) @binding(2) var<storage, read> sk: array<vec4u>;
@group(0) @binding(3) var<storage, read_write> dk: array<vec4u>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) { if (g.x < U.count) { dk[U.dst + g.x] = sk[srcOf(g.x)]; } }
`;
export const KILL = /* wgsl */ `
@group(0) @binding(0) var<uniform> U: vec4u;
@group(0) @binding(1) var<storage, read_write> pos: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) { let i = U.x + g.x; if (i < U.y) { pos[i] = vec4f(0.0); } }
`;

/** A body made heavier or larger as a whole: everything that holds it in balance grows in the same proportion. */
export const SCALE = /* wgsl */ `
struct S { lo: u32, hi: u32, km: f32, kr: f32 };
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read_write> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> mat: array<vec4u>;
@group(0) @binding(4) var<storage, read_write> hold: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> refp: array<vec4u>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = U.lo + g.x; if (i >= U.hi) { return; } let r = U.kr; let p = U.km * U.km / (r * r * r * r);
  pos[i] *= vec4f(r, r, r, U.km); vel[i].w *= r; let m = bitcast<vec3f>(mat[i].xyz) * vec3f(r * r * r, p, U.km / r); mat[i] = vec4u(bitcast<vec3u>(m), mat[i].w); hold[i] *= vec4f(p, p, r, 1.0); refp[i] = vec4u(bitcast<vec3u>(bitcast<vec3f>(refp[i].xyz) * r), refp[i].w);
}
`;
/** Gives copied particles names of their own. */
export const RETAG = /* wgsl */ `
struct S { lo: u32, hi: u32, a: u32, b: u32, to: array<vec4u, 16> };
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read_write> refp: array<vec4u>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) { let i = U.lo + g.x; if (i >= U.hi) { return; } let w = refp[i].w; let s = (w >> 4u) & 63u; let t = U.to[s / 4u][s % 4u]; if (t < 64u) { refp[i].w = (w & ~(63u << 4u)) | (t << 4u); } }
`;

/** Where each particle now lives, by name. Names never change, so skins and grains survive any rearrangement. */
export const MAP = TAG + /* wgsl */ `
struct M { lo: u32, hi: u32, flag: u32, pad: u32, base: array<vec4u, 16> };
@group(0) @binding(0) var<uniform> U: M;
@group(0) @binding(1) var<storage, read> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read> refp: array<vec4u>;
@group(0) @binding(3) var<storage, read_write> names: array<u32>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = U.lo + g.x; if (i >= U.hi || pos[i].w <= 0.0) { return; }
  let w = refp[i].w; let s = tagSlot(w); names[U.base[s / 4u][s % 4u] + tagIndex(w)] = i | U.flag;
}
`;

/** What tools do to matter: speed, heat, pull and removal inside a region. Every tool is a few of these. */
export const BRUSH = COMMON + MAT_WGSL + TAG + /* wgsl */ `
struct Op { p: vec4f, n: vec4f, v: vec4f, h: vec4f, k: vec4u, d: vec4f };
struct Ops { n: u32, count: u32, seed: u32, pad: u32, dom: array<vec4u, ${MAX_ROOTS / 4}>, op: array<Op, ${MAX_OPS}> };
@group(0) @binding(0) var<uniform> U: Ops;
@group(0) @binding(1) var<storage, read_write> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> mat: array<vec4u>;
@group(0) @binding(4) var<storage, read_write> hold: array<vec4f>;
@group(0) @binding(5) var<storage, read> refp: array<vec4u>;
@group(0) @binding(6) var<storage, read_write> eaten: array<atomic<u32>>; // mass removed by each op, fixed point
@group(0) @binding(7) var<storage, read> surf: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= U.n) { return; }
  var p = pos[i]; if (p.w <= 0.0) { return; }
  var v = vel[i]; var m = mat[i]; var h = hold[i]; let root = i / 2048u; let dom = U.dom[root / 4u][root % 4u]; let id = matId(m.w); var u = bitcast<f32>(m.z); let cv = MAT_CV[id];
  for (var o = 0u; o < U.count; o++) {
    let O = U.op[o]; if (O.k.y != dom || (O.k.z != 255u && O.k.z != slotOf(m.w))) { continue; }
    let d = p.xyz - O.p.xyz; var w = 0.0; var out = vec3f(0.0); let axis = O.n.xyz; let shape = O.k.x & 15u; let soft = f32((O.k.x >> 4u) & 15u) / 15.0;
    if (shape == 0u) { let l = length(d); w = 1.0 - smoothstep(O.p.w * (1.0 - soft), O.p.w, l); out = d / max(l, 1e-6); }
    else if (shape == 1u) { let t = clamp(dot(d, axis), 0.0, O.n.w); let e = d - axis * t; let l = length(e); w = 1.0 - smoothstep(O.p.w * (1.0 - soft), O.p.w, l); out = e / max(l, 1e-6); }
    else if (shape == 2u) { let s = dot(d, axis); w = 1.0; if (O.p.w > 0.0) { w = 1.0 - smoothstep(0.0, O.p.w, abs(s)); } out = axis * sign(s); }
    else if (shape == 4u) { let r = length(d); w = smoothstep(O.p.w - O.n.w, O.p.w, r) * (1.0 - smoothstep(O.p.w, O.p.w + O.n.w, r)); out = d / max(r, 1e-6); } // spherical front
    else { w = 1.0; out = d / max(length(d), 1e-6); }
    if (w <= 0.0) { continue; }
    if ((O.k.w & 4u) != 0u) { w *= smoothstep(0.12, 0.55, length(surf[i].xyz)); } // only what lies open to the outside
    if ((O.k.w & 16u) != 0u) { w *= smoothstep(1.6, 3.2, u / (cv * max(MAT_TM[id], 0.4))); } // only what is hot enough to boil
    if (O.v.w == 0.0) { v = vec4f(v.xyz + w * (axis * O.v.x + out * O.v.y + cross(axis, d) * O.v.z), v.w); }
    if (O.d.w > 0.0) { let q = refp[i].w * 3u; let j = vec3f(rnd(q + 1u), rnd(q + 2u), rnd(q + 5u)) - 0.5; let s = length(O.d.xyz); v = vec4f(mix(v.xyz, O.d.xyz * (0.70 + 0.9 * rnd(q + 7u)) + j * s * 0.75, clamp(w * O.d.w, 0.0, 1.0)), v.w); } // carried off at a given velocity
    if (O.v.w != 0.0) { // pull towards the point, with some drag so that matter gathers instead of slingshotting
      let l = length(d); let t = -d / max(l, 1e-6); v = vec4f(v.xyz + w * (t * O.v.w * min(1.0, l / (0.25 * O.p.w))), v.w); v = vec4f(mix(v.xyz, O.n.xyz, O.n.w * (1.0 - smoothstep(0.20, 0.75, l / O.p.w))), v.w);
    }
    if (O.h.x != 0.0) { u = max(0.02, u + w * O.h.x * (0.75 + 0.5 * rnd(refp[i].w + U.seed))); }
    if (O.h.y > 0.0) { u = max(u, mix(u, O.h.y * cv, w)); }
    if (O.h.z > 0.0) { u = u * (1.0 - w * O.h.z) + w * O.h.z * 0.09 * cv; if (id != M_GAS) { h.w = min(1.0, max(h.w, w * 1.2 * O.h.z * f32(u / cv < MAT_TM[id]))); } }
    if ((O.k.w & 1u) != 0u) { h.w = min(h.w, 1.0 - w); }
    if (O.h.w > 0.0 && rnd(refp[i].w * 7u + U.seed) < w * O.h.w) { atomicAdd(&eaten[o], u32(clamp(p.w * O.n.w, 0.0, 4e9))); p.w = 0.0; break; }
  }
  m.z = bitcast<u32>(u); pos[i] = p; vel[i] = v; mat[i] = m; hold[i] = h;
}
`;

/** Follows the bodies inside the matter: sums over what lies within a radius of where each one was last seen. */
export const TRACK = COMMON + MAT_WGSL + /* wgsl */ `
struct T { n: u32, count: u32, pad: vec2u, dom: array<vec4u, ${MAX_ROOTS / 4}>, c: array<vec4f, ${MAX_TRACK}>, v: array<vec4f, ${MAX_TRACK}>, own: array<vec4u, ${MAX_TRACK}> }; // centre, radius; velocity, domain; which relic slots count
@group(0) @binding(0) var<uniform> U: T;
@group(0) @binding(1) var<storage, read> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read> mat: array<vec4u>;
@group(0) @binding(4) var<storage, read> hold: array<vec4f>;
@group(0) @binding(5) var<storage, read> surf: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> part: array<vec4f>;
struct S { a: vec4f, b: vec4f, c: vec4f, d: vec4f, e: vec4f, f: vec4f };
var<workgroup> acc: array<S, 128>;
@compute @workgroup_size(128)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  let root = w.x / ${MAX_TRACK}u; let b = w.x % ${MAX_TRACK}u; var s: S;
  let dom = U.dom[root / 4u][root % 4u]; let on = b < U.count && root * 2048u < U.n && u32(U.v[b].w) == dom;
  if (on) {
    let C = U.c[b]; let V = U.v[b];
    for (var k = 0u; k < 16u; k++) {
      let i = root * 2048u + l * 16u + k; let p = pos[i]; if (p.w <= 0.0) { continue; }
      let r = p.xyz - C.xyz; let r2 = dot(r, r); if (r2 > C.w * C.w) { continue; } let sl = slotOf(mat[i].w); if ((U.own[b][sl >> 5u] & (1u << (sl & 31u))) == 0u) { continue; }
      let v = vel[i].xyz - V.xyz; let id = matId(mat[i].w); let T = bitcast<f32>(mat[i].z) / MAT_CV[id]; let open = smoothstep(0.2, 0.7, length(surf[i].xyz));
      s.a += vec4f(r, 1.0) * p.w; s.b += vec4f(v, bitcast<f32>(mat[i].z)) * p.w; s.c += vec4f(cross(r, v), r2) * p.w;
      s.d += vec4f(r.x * r.x, r.y * r.y, r.z * r.z, 0.0) * p.w; s.d.w += p.w * dot(v, v); s.e += vec4f(r.x * r.y, r.x * r.z, r.y * r.z, 1.0 - hold[i].w) * p.w;
      let glow = open * max(T - 1.3, 0.0) * max(T - 1.3, 0.0); s.f += vec4f(r, 1.0) * glow;
    }
  }
  acc[l] = s; workgroupBarrier();
  if (l == 0u) {
    var t: S; if (on) { for (var k = 0u; k < 128u; k++) { let q = acc[k]; t.a += q.a; t.b += q.b; t.c += q.c; t.d += q.d; t.e += q.e; t.f += q.f; } }
    let o = w.x * 6u; part[o] = t.a; part[o + 1u] = t.b; part[o + 2u] = t.c; part[o + 3u] = t.d; part[o + 4u] = t.e; part[o + 5u] = t.f;
  }
}
`;
export const TRACK_SUM = /* wgsl */ `
@group(0) @binding(0) var<uniform> U: vec4u; // roots
@group(0) @binding(1) var<storage, read> part: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> sums: array<vec4f>;
@compute @workgroup_size(${MAX_TRACK})
fn main(@builtin(local_invocation_index) b: u32) {
  for (var k = 0u; k < 6u; k++) { var s = vec4f(0.0); for (var r = 0u; r < U.x; r++) { s += part[(r * ${MAX_TRACK}u + b) * 6u + k]; } sums[b * 6u + k] = s; }
}
`;

/** Matter that no longer presses on anything flies on alone: gravity of whole bodies only, with long steps. */
export const DRIFT = COMMON + MAT_WGSL + /* wgsl */ `
struct D { lo: u32, hi: u32, steps: u32, ext: u32, dt: f32, cool: f32, pad: vec2f, acc: vec4f, e: array<Ext, 24> };
@group(0) @binding(0) var<uniform> U: D;
@group(0) @binding(1) var<storage, read_write> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> mat: array<vec4u>;
@group(0) @binding(4) var<storage, read_write> landed: array<atomic<u32>>;
fn pull(p: vec3f, t: f32) -> vec3f { var a = -U.acc.xyz; for (var k = 0u; k < U.ext; k++) { let E = U.e[k]; let x = E.pos + (E.vel + 0.5 * E.acc * t) * t - p; let r2 = max(dot(x, x), E.radius * E.radius * 0.5); a += x * (E.gm / (r2 * sqrt(r2))); } return a; }
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = U.lo + g.x; if (i >= U.hi) { return; } var p = pos[i]; if (p.w <= 0.0) { return; } var v = vel[i]; let h = U.dt / f32(U.steps); var t = 0.0;
  for (var s = 0u; s < U.steps; s++) {
    p = vec4f(p.xyz + v.xyz * h * 0.5, p.w); v = vec4f(v.xyz + pull(p.xyz, t + h * 0.5) * h, v.w); p = vec4f(p.xyz + v.xyz * h * 0.5, p.w); t += h;
    for (var k = 0u; k < U.ext; k++) { let E = U.e[k]; let x = p.xyz - (E.pos + (E.vel + 0.5 * E.acc * t) * t); if (dot(x, x) < E.radius * E.radius) { atomicAdd(&landed[k], u32(min(p.w * E.kind, 1e8))); p.w = 0.0; break; } }
    if (p.w <= 0.0) { break; }
  }
  let id = matId(mat[i].w); let u = bitcast<f32>(mat[i].z); mat[i].z = bitcast<u32>(u / (1.0 + U.cool * min(u / MAT_CV[id], 9.0) * U.dt));
  pos[i] = p; vel[i] = v;
}
`;

/**
 * The skin: a surface mesh fitted to the particles by moving least squares. The fit is exact for any rotation, stretch
 * or shear, so an untouched side keeps its outline and its map. Where neighbours stop moving together it tears.
 * Output per vertex: position + tear, normal + temperature, eastward tangent + scorch, radial vector + share of its own matter.
 */
export const SKIN = MAT_WGSL + TAG + /* wgsl */ `
struct K { verts: u32, grid: u32, base: u32, slot: u32, lo: u32, hi: u32, flag: u32, cuts: u32, R: f32, spacing: f32, polar: f32, surfT: f32, first: u32, side: u32, heal: f32, burn: f32, cut: array<vec4f, 2>, rest: array<vec4f, 5>, hot: vec4f };
const PI = 3.14159265358979;
const FACES = array<mat3x3f, 6>(mat3x3f(0., 1., 0., 0., 0., 1., 1., 0., 0.), mat3x3f(0., -1., 0., 0., 0., 1., -1., 0., 0.), mat3x3f(-1., 0., 0., 0., 0., 1., 0., 1., 0.), mat3x3f(1., 0., 0., 0., 0., 1., 0., -1., 0.), mat3x3f(0., 1., 0., -1., 0., 0., 0., 0., 1.), mat3x3f(0., 1., 0., 1., 0., 0., 0., 0., -1.));
@group(0) @binding(0) var<uniform> U: K;
@group(0) @binding(1) var<storage, read> near: array<u32>;
@group(0) @binding(2) var<storage, read> names: array<u32>;
@group(0) @binding(3) var<storage, read> pos: array<vec4f>;
@group(0) @binding(4) var<storage, read> mat: array<vec4u>;
@group(0) @binding(5) var<storage, read> refp: array<vec4u>;
@group(0) @binding(6) var<storage, read_write> out: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> veil: array<atomic<u32>>; // how many whole (low half) and torn (high half) skin vertices rest on each particle
fn restT(f: f32) -> f32 { let x = clamp((f - 0.75) * 76.0, 0.0, 18.99); let i = u32(x); let a = U.rest[i / 4u][i % 4u]; let j = i + 1u; let b = U.rest[j / 4u][j % 4u]; return mix(a, b, fract(x)); }
fn inv3(m: mat3x3f) -> mat3x3f { let a = cross(m[1], m[2]); let b = cross(m[2], m[0]); let c = cross(m[0], m[1]); let d = dot(m[0], a); return transpose(mat3x3f(a, b, c)) * (1.0 / d); }
fn norm(v: vec3f, e: vec3f) -> vec3f { let l = length(v); return select(e, v / l, l > 1e-9); }
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let v = g.x; if (v >= U.verts) { return; }
  let w = U.grid + 1u; let r = v % (w * w); let t2 = tan((vec2f(f32(r % w), f32(r / w)) / f32(U.grid) * 2.0 - 1.0) * (PI / 4.0)); let X = normalize(FACES[v / (w * w)] * vec3f(t2, 1.0));
  let old0 = out[v * 4u]; let old2 = out[v * 4u + 2u]; var tear = select(old0.w, 0.0, U.first == 1u); var scorch = select(old2.w, 0.0, U.first == 1u);
  let gone = tear >= 1.0; let gas = (U.side & 256u) != 0u; let given = (U.side & 512u) != 0u;
  let inv = 1.0 / (U.R * vec3f(1.0, 1.0, U.polar)); let ih = 1.0 / (2.6 * U.spacing);
  var P: array<vec3f, ${SKIN_K}>; var I: array<u32, ${SKIN_K}>; var Q: array<vec4f, ${SKIN_K}>; var n = 0u; var sw = 0.0; var m0 = vec3f(0.0); var m1 = vec3f(0.0); var heat = 0.0; var asked = 0u;
  for (var k = 0u; k < ${SKIN_K}u; k++) {
    let t = near[v * ${SKIN_K}u + k]; if (t == 0xFFFFFFFFu) { break; }
    let e = names[U.base + t]; let i = e & 0x7FFFFFFFu;
    if ((e & 0x80000000u) != U.flag || i < U.lo || i >= U.hi) { asked += 1u; continue; }
    let rf = refp[i]; let p = pos[i]; if (p.w <= 0.0 || tagSlot(rf.w) != U.slot || tagIndex(rf.w) != t) { asked += 1u; continue; }
    let x0 = bitcast<vec3f>(rf.xyz) * inv; var same = true;
    for (var c = 0u; c < U.cuts; c++) { let s = dot(x0, U.cut[c].xyz) - U.cut[c].w; if ((s > 0.0) != (((U.side >> c) & 1u) == 1u)) { same = false; } }
    if (!same) { continue; } if (gone) { atomicAdd(&veil[i], 65536u); continue; }
    asked += 1u; let q = min(length(x0 - X) * ih, 0.999); let o = 1.0 - q; let wt = select(o * o * o * o * (1.0 + 4.0 * q) + 0.0004, o * o + 0.002, gas);
    P[n] = p.xyz; I[n] = i; Q[n] = vec4f(x0, wt); n += 1u; sw += wt; m0 += x0 * wt; m1 += p.xyz * wt;
    let T = bitcast<f32>(mat[i].z) / MAT_CV[matId(mat[i].w)]; heat += wt * (T - restT(length(x0)));
  }
  if (gone) { // a torn vertex follows its living neighbours, so that no triangle is dragged across the gap
    let c = vec2i(i32(r % w), i32(r / w)); let face = v - r; var s = vec4f(0.0);
    for (var k = 0; k < 8; k++) { let d = array<vec2i, 8>(vec2i(1, 0), vec2i(-1, 0), vec2i(0, 1), vec2i(0, -1), vec2i(1, 1), vec2i(-1, -1), vec2i(1, -1), vec2i(-1, 1))[k]; let q = c + d; if (q.x < 0 || q.y < 0 || q.x >= i32(w) || q.y >= i32(w)) { continue; } let e = out[(face + u32(q.y) * w + u32(q.x)) * 4u]; if (e.w < 1.0) { s += vec4f(e.xyz, 1.0); } }
    if (s.w > 0.0) { out[v * 4u] = vec4f(s.xyz / s.w, 1.0); } return;
  }
  if (n < 6u || f32(n) < 0.45 * f32(asked)) { out[v * 4u] = vec4f(old0.xyz, 1.0); for (var k = 0u; k < n; k++) { atomicAdd(&veil[I[k]], 65536u); } return; }
  heat /= sw; let lam = 2e-4 * U.spacing * U.spacing; var F = mat3x3f(); var rough = 0.0;
  for (var turn = 0u; turn < 2u; turn++) {
  m0 /= sw; m1 /= sw; var M = mat3x3f(vec3f(lam, 0., 0.), vec3f(0., lam, 0.), vec3f(0., 0., lam)); var A = mat3x3f();
  for (var k = 0u; k < n; k++) { let a = Q[k].xyz - m0; let b = P[k] - m1; let wt = Q[k].w / sw; M[0] += a * (a.x * wt); M[1] += a * (a.y * wt); M[2] += a * (a.z * wt); A[0] += b * (a.x * wt); A[1] += b * (a.y * wt); A[2] += b * (a.z * wt); }
  F = A * inv3(M); var res = 0.0; var kept = 0.0; let was = sw; var s0 = vec3f(0.0); var s1 = vec3f(0.0); var s = 0.0;
  for (var k = 0u; k < n; k++) { let e = P[k] - m1 - F * (Q[k].xyz - m0); let d = length(e) / (U.R * U.spacing); res += min(d * d, 9.0) * Q[k].w / was; if (turn == 0u) { let r2 = d * d * 1.8; let q = Q[k].w / (1.0 + r2 * r2); Q[k].w = q; s += q; s0 += Q[k].xyz * q; s1 += P[k] * q; } }
  rough = sqrt(res); if (turn == 0u) { sw = s; m0 = s0; m1 = s1; }
  }
  let x = m1 + F * (X - m0);
  let N = cross(F[0], F[1]) * X.z + cross(F[1], F[2]) * X.x + cross(F[2], F[0]) * X.y; let area = length(N) / (U.R * U.R); let ta = normalize(cross(X, vec3f(0.31, 0.77, 0.55))); let f1 = F * ta; let f2 = F * cross(X, ta); let drawn = 0.5 * (dot(f1, f1) + dot(f2, f2)) / (U.R * U.R); // mean squared stretch along the surface
  let nn = norm(N, X);
  let east = normalize(vec3f(-X.y, X.x, 0.0) + vec3f(1e-5, 0.0, 0.0)); let e0 = F * east; let ee = norm(e0 - nn * dot(e0, nn), east);
  let T = select(max(0.02, U.surfT + heat), U.surfT + max(heat - 0.25, 0.0) * 0.8, gas);
  let soft = smoothstep(1.3, 2.2, T); // molten skin gives way sooner
  var now = max(smoothstep(mix(1.0, 0.45, soft), mix(1.55, 0.85, soft), rough), max(smoothstep(mix(2.6, 1.7, soft), mix(4.6, 3.0, soft), drawn), 1.0 - smoothstep(0.02, 0.12, area)));
  if (gas) { now = max(smoothstep(1.35, 2.2, rough), max(smoothstep(7.0, 13.0, drawn), 1.0 - smoothstep(0.004, 0.03, area))); } // clouds smear and swirl where a crust would crack
  if (!given) { tear = max(tear * (1.0 - U.heal * step(tear, 0.35)), now); scorch = max(scorch, select(max(smoothstep(0.95, 1.6, T), smoothstep(0.40, 0.85, rough)), max(smoothstep(1.1, 3.0, T), smoothstep(0.55, 1.5, rough)), gas)); }
  if (U.burn > 0.0) { let far = 0.5 - 0.5 * dot(X, U.hot.xyz); let ash = smoothstep(0.0, 0.35, U.burn * 1.75 - 1.05 * far - rnd(v * 7u + 3u) * 0.10 - 0.30 * (0.5 + 0.5 * sin(X.x * 5.0 + 1.3) * sin(X.y * 6.0 + 0.4) * sin(X.z * 5.5 + 2.1))); scorch = max(scorch, min(ash, scorch + U.hot.w)); } // ash and rock vapour spread around the world from the wound; the far side is the last to go dark
  let mark = select(1u, 65536u, tear > 0.08); for (var k = 0u; k < n; k++) { atomicAdd(&veil[I[k]], mark); }
  out[v * 4u] = vec4f(x, tear); out[v * 4u + 1u] = vec4f(nn, T); out[v * 4u + 2u] = vec4f(ee, scorch); out[v * 4u + 3u] = vec4f(F * X, rough);
}
`;
