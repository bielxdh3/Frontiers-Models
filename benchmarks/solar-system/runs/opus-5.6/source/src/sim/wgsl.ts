// WGSL for the matter solver. Written for this project; see docs/ARCHITECTURE.md.

export const LEAF = 8; // particles per leaf
export const ROOT = 2048; // particles per root node (leaf * 4^4)
export const NBR_CAP = 128; // slot 0 holds the count
export const MAX_DOMAINS = 8;
export const MAX_EXT = 192;
export const MAX_SLOTS = 64; // bodies that currently own particles
export const MAX_ROOTS = 128;
const HS_WGSL = '2.25'; // kernel support / particle spacing, as in build.ts

/** Materials. Index order is shared with the CPU side (materials.ts). */
export const MAT_WGSL = /* wgsl */ `
const M_ROCK = 0u; const M_IRON = 1u; const M_ICE = 2u; const M_GAS = 3u; const M_LAVA = 4u;
// Grueneisen coefficient, cohesion energy (MJ/kg), heat capacity (MJ/kg per 1000 K), melting point (1000 K)
const MAT_G  = array<f32, 5>(1.0, 1.5, 0.9, 0.5, 1.0);
const MAT_EV = array<f32, 5>(11.0, 8.0, 2.8, 0.0, 11.0);
const MAT_CV = array<f32, 5>(1.1, 0.6, 2.4, 11.0, 1.1);
const MAT_TM = array<f32, 5>(1.65, 1.85, 0.273, 0.0, 1.35);
const MAT_K  = array<f32, 5>(0.135, 0.165, 0.0095, 0.01, 0.12);
// Elastic modulus of intact matter, TPa: negligible for planets, enough to hold a small irregular body
const MAT_E  = array<f32, 5>(0.0050, 0.0070, 0.0005, 0.0, 0.0);
fn matId(bits: u32) -> u32 { return bits & 7u; }
fn slotOf(bits: u32) -> u32 { return (bits >> 4u) & 63u; }
// Melting point in 1000 K. It climbs with compression, so a deep hot mantle is solid until something opens it.
/** Far above boiling, light carries heat away with the third power of temperature: plasma does not stay plasma for long. */
fn glare(T: f32) -> f32 { let x = clamp(T / 9.0, 1.0, 12.0); return x * x * x; }
fn meltT(mat: u32, eta: f32) -> f32 { return MAT_TM[mat] * (1.0 + 4.5 * max(0.0, eta - 1.0)); }
`;

export const COMMON = /* wgsl */ `
struct Params {
  n: u32, nLeaf: u32, nRoot: u32, nExt: u32,
  dt: f32, tSub: f32, G: f32, openInv: f32,
  alpha: f32, beta: f32, solidVisc: f32, bond: f32,
  cool: f32, damp: f32, frame: u32, skin: f32,
};
struct Domain { leaf0: u32, leaf1: u32, ext0: u32, ext1: u32, center: vec3f, scale: f32, acc: vec3f, pad: f32 };
struct Ext { pos: vec3f, gm: f32, vel: vec3f, radius: f32, acc: vec3f, kind: f32 };
struct Slot { center: vec3f, fresh: f32, vel: vec3f, radius: f32, omega: vec3f, base: u32, qHold: vec4f };
struct World {
  dom: array<Domain, ${MAX_DOMAINS}>,
  rootDom: array<vec4u, ${MAX_ROOTS / 4}>,
  ext: array<Ext, ${MAX_EXT}>,
  slots: array<Slot, ${MAX_SLOTS}>,
};
const LMAX: u32 = 4u;
const CAP: u32 = ${NBR_CAP}u;
override LEAVES: u32 = 16384u; // capacity, fixes node level offsets
fn levelBase(l: u32) -> u32 { return ((LEAVES - (LEAVES >> (2u * l))) * 4u) / 3u; } // level offsets in the node array
fn qrot(q: vec4f, v: vec3f) -> vec3f { let t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
const WN: f32 = 3.34225380; // 21 / (2 pi), Wendland C2 normalisation
`;

/** The simulation clock sits behind the reaction data (same buffer, to stay within ten bindings). */
export const CLOCK_FN = /* wgsl */ `
const CK_DT = 0u; const CK_T = 1u; const CK_WALK = 2u; const CK_STEPS = 3u; const CK_LAST = 4u; const CK_LIMIT = 5u; const CK_RATE = 6u;
fn ck(k: u32) -> f32 { return bitcast<f32>(atomicLoad(&react[LEAVES * 32u + k])); }
fn ckSet(k: u32, v: f32) { atomicStore(&react[LEAVES * 32u + k], bitcast<i32>(v)); }
`;

export const EOS = /* wgsl */ `
struct Eos { p: f32, pth: f32, c: f32 };
// Cold Murnaghan curve + thermal pressure; above the cohesion energy, expanded matter behaves as vapour.
fn eos(mat: u32, eta: f32, u: f32, K: f32, rho0: f32) -> Eos {
  var o: Eos;
  if (mat == M_GAS) {
    let th = 0.5 * rho0 * eta * u;
    o.p = 0.5 * K * eta * eta + th;
    o.pth = th;
    o.c = sqrt(K * eta / rho0 + 0.75 * u);
    return o;
  }
  let e2 = eta * eta;
  let cold = 0.25 * K * (e2 * e2 - 1.0);
  // small worlds are computed softer than they are (their sound is far faster than anything they do); heat pushes in proportion
  let th = MAT_G[mat] * rho0 * eta * u * min(1.0, K / MAT_K[mat]);
  let vap = 0.55 * rho0 * eta * max(0.0, u - MAT_EV[mat]);
  let dense = cold + th;
  if (dense >= vap) { o.p = max(dense, 0.0); o.pth = select(0.0, th, dense > 0.0); }
  else { o.p = vap; o.pth = vap; }
  o.c = sqrt(K * e2 * eta / rho0 + 1.2 * MAT_G[mat] * u + 0.01);
  return o;
}
`;

export const HILBERT = /* wgsl */ `
fn spread10(v: u32) -> u32 {
  var x = v & 1023u;
  x = (x | (x << 16u)) & 0x030000FFu;
  x = (x | (x << 8u)) & 0x0300F00Fu;
  x = (x | (x << 4u)) & 0x030C30C3u;
  x = (x | (x << 2u)) & 0x09249249u;
  return x;
}
// Skilling's transposed-axes construction, 10 bits per axis.
fn hilbert30(p: vec3u) -> u32 {
  var x = p;
  var q = 512u;
  loop {
    if (q <= 1u) { break; }
    let m = q - 1u;
    if ((x.x & q) != 0u) { x.x ^= m; }
    if ((x.y & q) != 0u) { x.x ^= m; } else { let t = (x.x ^ x.y) & m; x.x ^= t; x.y ^= t; }
    if ((x.z & q) != 0u) { x.x ^= m; } else { let t = (x.x ^ x.z) & m; x.x ^= t; x.z ^= t; }
    q = q >> 1u;
  }
  x.y ^= x.x; x.z ^= x.y;
  var t = 0u;
  q = 512u;
  loop { if (q <= 1u) { break; } if ((x.z & q) != 0u) { t ^= q - 1u; } q = q >> 1u; }
  x = x ^ vec3u(t);
  return (spread10(x.x) << 2u) | (spread10(x.y) << 1u) | spread10(x.z);
}
const ASINH_MAX: f32 = 9.9034876; // asinh(1e4)
fn axisCoord(p: vec3f, dom: Domain) -> vec3f {
  let q = (p - dom.center) / dom.scale;
  return clamp(asinh(q) / ASINH_MAX * 0.5 + 0.5, vec3f(0.0), vec3f(0.99999)) * 256.0;
}
`;

// ---------------------------------------------------------------- ordering

export const HIST = COMMON + HILBERT + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> idPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> W: World;
@group(0) @binding(3) var<storage, read_write> hist: array<atomic<u32>>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x;
  if (i >= P.n) { return; }
  let p = idPos[i];
  if (p.w <= 0.0) { return; }
  let r = i / ${ROOT}u;
  let d = W.rootDom[r / 4u][r % 4u];
  let b = vec3u(axisCoord(p.xyz, W.dom[d]));
  let o = d * 768u;
  atomicAdd(&hist[o + b.x], 1u);
  atomicAdd(&hist[o + 256u + b.y], 1u);
  atomicAdd(&hist[o + 512u + b.z], 1u);
}
`;

export const CDF = /* wgsl */ `
@group(0) @binding(0) var<storage, read_write> hist: array<atomic<u32>>;
@group(0) @binding(1) var<storage, read_write> cdf: array<f32>;
var<workgroup> h: array<u32, 256>;
var<workgroup> c: array<f32, 257>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  let o = w.x * 256u;
  h[l] = atomicExchange(&hist[o + l], 0u);
  workgroupBarrier();
  if (l == 0u) {
    var s = 0u;
    for (var i = 0u; i < 256u; i++) { c[i] = f32(s); s += h[i]; }
    c[256] = f32(s);
  }
  workgroupBarrier();
  let total = max(1.0, c[256]);
  // Mostly equalised, with a uniform share so empty stretches still order correctly.
  let oc = w.x * 257u;
  cdf[oc + l] = 0.92 * c[l] / total + 0.08 * f32(l) / 256.0;
  if (l == 255u) { cdf[oc + 256u] = 1.0; }
}
`;

export const KEYS = COMMON + HILBERT + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> idPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> W: World;
@group(0) @binding(3) var<storage, read> cdf: array<f32>;
@group(0) @binding(4) var<storage, read_write> keys: array<u32>;
@group(0) @binding(5) var<storage, read_write> vals: array<u32>;
fn eq(o: u32, s: f32) -> u32 {
  let b = u32(s);
  let a = cdf[o + b];
  let e = cdf[o + b + 1u];
  return u32(clamp(mix(a, e, s - f32(b)), 0.0, 0.99999) * 1024.0);
}
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x;
  if (i >= P.n) { return; }
  let p = idPos[i];
  let r = i / ${ROOT}u;
  let d = W.rootDom[r / 4u][r % 4u];
  vals[i] = i;
  if (p.w <= 0.0) { keys[i] = (d << 29u) | 0x1FFFFFFFu; return; }
  let s = axisCoord(p.xyz, W.dom[d]);
  let o = d * 771u;
  let c = vec3u(eq(o, s.x), eq(o + 257u, s.y), eq(o + 514u, s.z));
  keys[i] = (d << 29u) | min(hilbert30(c) >> 1u, 0x1FFFFFFEu);
}
`;

// 8-bit LSD radix sort, tiles of 256 keys. Ranks inside a tile are counted directly (SWAR), which keeps it stable.
export const RADIX_HIST = /* wgsl */ `
struct S { n: u32, tiles: u32, shift: u32, pad: u32 };
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read> keys: array<u32>;
@group(0) @binding(2) var<storage, read_write> hist: array<u32>;
var<workgroup> bins: array<atomic<u32>, 256>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  let i = w.x * 256u + l;
  atomicStore(&bins[l], 0u);
  workgroupBarrier();
  if (i < U.n) { atomicAdd(&bins[(keys[i] >> U.shift) & 255u], 1u); }
  workgroupBarrier();
  hist[l * U.tiles + w.x] = atomicLoad(&bins[l]);
}
`;

export const SCAN_BLOCK = /* wgsl */ `
struct S { n: u32, tiles: u32, shift: u32, pad: u32 };
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read> hist: array<u32>;
@group(0) @binding(2) var<storage, read_write> sums: array<u32>;
var<workgroup> v: array<u32, 256>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  let i = w.x * 256u + l;
  v[l] = select(0u, hist[i], i < U.tiles * 256u);
  workgroupBarrier();
  if (l == 0u) { var s = 0u; for (var k = 0u; k < 256u; k++) { s += v[k]; } sums[w.x] = s; }
}
`;

export const SCAN_TOP = /* wgsl */ `
struct S { n: u32, tiles: u32, shift: u32, pad: u32 };
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read_write> sums: array<u32>;
var<workgroup> v: array<u32, 1024>;
@compute @workgroup_size(256)
fn main(@builtin(local_invocation_index) l: u32) {
  let blocks = U.tiles;
  for (var k = l; k < min(blocks, 1024u); k += 256u) { v[k] = sums[k]; }
  workgroupBarrier();
  if (l == 0u) { var s = 0u; for (var k = 0u; k < min(blocks, 1024u); k++) { let t = v[k]; v[k] = s; s += t; } }
  workgroupBarrier();
  for (var k = l; k < min(blocks, 1024u); k += 256u) { sums[k] = v[k]; }
}
`;

export const SCAN_DOWN = /* wgsl */ `
struct S { n: u32, tiles: u32, shift: u32, pad: u32 };
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read_write> hist: array<u32>;
@group(0) @binding(2) var<storage, read> sums: array<u32>;
var<workgroup> v: array<u32, 256>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  let i = w.x * 256u + l;
  v[l] = hist[i];
  workgroupBarrier();
  if (l == 0u) { var s = sums[w.x]; for (var k = 0u; k < 256u; k++) { let t = v[k]; v[k] = s; s += t; } }
  workgroupBarrier();
  hist[i] = v[l];
}
`;

export const RADIX_SCATTER = /* wgsl */ `
struct S { n: u32, tiles: u32, shift: u32, pad: u32 };
@group(0) @binding(0) var<uniform> U: S;
@group(0) @binding(1) var<storage, read> keysIn: array<u32>;
@group(0) @binding(2) var<storage, read> valsIn: array<u32>;
@group(0) @binding(3) var<storage, read> hist: array<u32>;
@group(0) @binding(4) var<storage, read_write> keysOut: array<u32>;
@group(0) @binding(5) var<storage, read_write> valsOut: array<u32>;
var<workgroup> packed: array<atomic<u32>, 64>;
fn countEq(w: u32, pat: u32) -> u32 {
  let x = w ^ pat;
  let t = ((x & 0x7f7f7f7fu) + 0x7f7f7f7fu) | x;
  return countOneBits(~t & 0x80808080u);
}
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  let i = w.x * 256u + l;
  if (l < 64u) { atomicStore(&packed[l], 0u); }
  workgroupBarrier();
  let live = i < U.n;
  var k = 0u;
  if (live) { k = keysIn[i]; }
  let d = select(255u, (k >> U.shift) & 255u, live);
  atomicOr(&packed[l >> 2u], d << ((l & 3u) * 8u));
  workgroupBarrier();
  if (!live) { return; }
  let pat = d * 0x01010101u;
  var rank = 0u;
  let full = l >> 2u;
  for (var t = 0u; t < full; t++) { rank += countEq(atomicLoad(&packed[t]), pat); }
  let rem = l & 3u;
  if (rem > 0u) {
    let part = atomicLoad(&packed[full]);
    for (var t = 0u; t < rem; t++) { if (((part >> (t * 8u)) & 255u) == d) { rank += 1u; } }
  }
  let o = hist[d * U.tiles + w.x] + rank;
  keysOut[o] = k;
  valsOut[o] = valsIn[i];
}
`;

export const GATHER = COMMON + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> order: array<u32>;
@group(0) @binding(2) var<storage, read> idPos: array<vec4f>;
@group(0) @binding(3) var<storage, read> idVel: array<vec4f>;
@group(0) @binding(4) var<storage, read> idMat: array<vec4u>;
@group(0) @binding(5) var<storage, read> idHold: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> sPos: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> sVel: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> sMat: array<vec4u>;
@group(0) @binding(9) var<storage, read_write> sHold: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let s = g.x;
  if (s >= P.n) { return; }
  let i = order[s];
  sPos[s] = idPos[i];
  sVel[s] = idVel[i];
  sMat[s] = idMat[i];
  sHold[s] = idHold[i];
}
`;

export const GATHER2 = COMMON + MAT_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> order: array<u32>;
@group(0) @binding(2) var<storage, read> idSurf: array<vec4f>;
@group(0) @binding(3) var<storage, read> idRef: array<vec4u>;
@group(0) @binding(4) var<storage, read> sMat: array<vec4u>;
@group(0) @binding(5) var<storage, read> sHold: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> sFar: array<vec4u>;
@group(0) @binding(7) var<storage, read_write> sRef: array<vec4u>;
@group(0) @binding(8) var<storage, read_write> sVel: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let s = g.x;
  if (s >= P.n) { return; }
  let i = order[s];
  let eta = idSurf[i].w;
  sRef[s] = idRef[i];
  sFar[s * 2u] = vec4u(0u, 0u, 0u, 0u);
  // Kernels shrink with compression so the neighbour count stays put (hold.z is the size in the calm body).
  let H0 = sHold[s].z;
  if (H0 > 0.0 && eta > 0.0 && matId(sMat[s].w) != M_GAS) {
    sVel[s].w = clamp(${HS_WGSL} * pow(bitcast<f32>(sMat[s].x) / eta, 1.0 / 3.0), 0.55 * H0, H0);
  }
}
`;

export const SCATTER = COMMON + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> order: array<u32>;
@group(0) @binding(2) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(3) var<storage, read> sVel: array<vec4f>;
@group(0) @binding(4) var<storage, read> sMat: array<vec4u>;
@group(0) @binding(5) var<storage, read> sHold: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> idPos: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> idVel: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> idMat: array<vec4u>;
@group(0) @binding(9) var<storage, read_write> idHold: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let s = g.x;
  if (s >= P.n) { return; }
  let i = order[s];
  idPos[i] = sPos[s];
  idVel[i] = sVel[s];
  idMat[i] = sMat[s];
  idHold[i] = sHold[s];
}
`;

/** Second scatter: quantities only the renderer and the CPU care about (surface normal, relative density). */
export const SCATTER2 = COMMON + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> order: array<u32>;
@group(0) @binding(2) var<storage, read> sNrm: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> idSurf: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let s = g.x;
  if (s >= P.n) { return; }
  // xyz: outward colour-field gradient (length ~1 at a free surface), w: relative density
  let prev = idSurf[order[s]];
  let now = sNrm[s];
  idSurf[order[s]] = select(mix(prev, now, 0.35), now, P.frame < 2u || prev.w == 0.0);
}
`;

/** Companions of loose particles, chosen by name so that the choice is steady; spray is drawn in the room between them. */
export const KIN = COMMON + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> order: array<u32>;
@group(0) @binding(2) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(3) var<storage, read> sNrm: array<vec4f>;
@group(0) @binding(4) var<storage, read> sRef: array<vec4u>;
@group(0) @binding(5) var<storage, read> nbr: array<u32>;
@group(0) @binding(6) var<storage, read> W: World;
@group(0) @binding(7) var<storage, read_write> idKin: array<vec4u>;
fn score(a: u32, b: u32) -> u32 { var x = (a ^ (b * 2654435769u)) * 747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u; return ((x >> 22u) ^ x) | 1u; }
fn nameOf(w: u32) -> u32 { return W.slots[(w >> 4u) & 63u].base + (w >> 10u); }
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let s = g.x; if (s >= P.n) { return; } let i = order[s]; if (sPos[s].w <= 0.0 || sNrm[s].w > 0.66) { idKin[i] = vec4u(0xFFFFFFFFu); return; }
  let me = nameOf(sRef[s].w); let base = s * CAP; let n = nbr[base]; var best = vec3u(0u); var who = vec3u(0xFFFFFFFFu);
  for (var k = 1u; k <= n; k++) {
    let j = nbr[base + k] & 0x7FFFFFFFu; if (j == s || sPos[j].w <= 0.0) { continue; } let o = nameOf(sRef[j].w); let c = score(me, o);
    if (c > best.x) { best = vec3u(c, best.xy); who = vec3u(o, who.xy); } else if (c > best.y) { best = vec3u(best.x, c, best.y); who = vec3u(who.x, o, who.y); } else if (c > best.z) { best.z = c; who.z = o; }
  }
  idKin[i] = vec4u(who, n);
}
`;

// ---------------------------------------------------------------- tree

export const REFIT = COMMON + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> sVel: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> nodes: array<vec4u>;
// node = (centre of mass, m) (box extents below/above it as half floats per axis, H_max) (Qxx, Qyy, Qxy, Qxz) (Qyz, mean velocity)
struct Node { a: vec4f, lo: vec3f, hi: vec3f, H: f32, q: vec4f, qv: vec4f };
var<workgroup> cur: array<Node, 64>;
var<workgroup> leaf4: array<Node, 256>;
fn put(level: u32, k: u32, n: Node) {
  let o = (levelBase(level) + k) * 4u;
  let lo = min(n.lo * 1.002 + 1e-6, vec3f(60000.0)); let hi = min(n.hi * 1.002 + 1e-6, vec3f(60000.0));
  nodes[o] = bitcast<vec4u>(n.a);
  nodes[o + 1u] = vec4u(pack2x16float(vec2f(lo.x, hi.x)), pack2x16float(vec2f(lo.y, hi.y)), pack2x16float(vec2f(lo.z, hi.z)), bitcast<u32>(n.H));
  nodes[o + 2u] = bitcast<vec4u>(n.q);
  nodes[o + 3u] = bitcast<vec4u>(n.qv);
}
fn quad(n: ptr<function, Node>, m: f32, d: vec3f) {
  let r2 = dot(d, d);
  (*n).q += m * vec4f(3.0 * d.x * d.x - r2, 3.0 * d.y * d.y - r2, 3.0 * d.x * d.y, 3.0 * d.x * d.z);
  (*n).qv.x += m * 3.0 * d.y * d.z;
}
fn merge(c: array<Node, 4>) -> Node {
  var n: Node;
  var m = 0.0; var ref0 = vec3f(0.0); var got = false;
  for (var k = 0u; k < 4u; k++) { if (c[k].a.w > 0.0) { if (!got) { ref0 = c[k].a.xyz; got = true; } m += c[k].a.w; } }
  if (!got) { n.a = vec4f(vec3f(1e15), 0.0); return n; }
  var s = vec3f(0.0); var v = vec3f(0.0);
  for (var k = 0u; k < 4u; k++) { if (c[k].a.w > 0.0) { s += c[k].a.w * (c[k].a.xyz - ref0); v += c[k].a.w * c[k].qv.yzw; n.H = max(n.H, c[k].H); } }
  let com = ref0 + s / m;
  n.a = vec4f(com, m);
  n.qv = vec4f(0.0, v / m);
  for (var k = 0u; k < 4u; k++) {
    if (c[k].a.w > 0.0) {
      let d = c[k].a.xyz - com;
      n.lo = max(n.lo, c[k].lo - d); n.hi = max(n.hi, c[k].hi + d);
      n.q += c[k].q; n.qv.x += c[k].qv.x;
      quad(&n, c[k].a.w, d);
    }
  }
  return n;
}
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  {
    let base = (w.x * 256u + l) * ${LEAF}u;
    var n: Node;
    var m = 0.0; var s = vec3f(0.0); var v = vec3f(0.0);
    let ref0 = sPos[base].xyz;
    for (var k = 0u; k < ${LEAF}u; k++) {
      let p = sPos[base + k];
      if (p.w > 0.0) { let q = sVel[base + k]; m += p.w; s += p.w * (p.xyz - ref0); v += p.w * q.xyz; n.H = max(n.H, q.w); }
    }
    if (m > 0.0) {
      let com = ref0 + s / m;
      n.a = vec4f(com, m); n.qv = vec4f(0.0, v / m);
      for (var k = 0u; k < ${LEAF}u; k++) {
        let p = sPos[base + k];
        if (p.w > 0.0) { let d = p.xyz - com; n.lo = max(n.lo, -d); n.hi = max(n.hi, d); quad(&n, p.w, d); }
      }
    } else { n.a = vec4f(vec3f(1e15), 0.0); }
    put(0u, w.x * 256u + l, n);
    leaf4[l] = n;
  }
  workgroupBarrier();
  if (l < 64u) { let n = merge(array<Node, 4>(leaf4[l * 4u], leaf4[l * 4u + 1u], leaf4[l * 4u + 2u], leaf4[l * 4u + 3u])); put(1u, w.x * 64u + l, n); cur[l] = n; }
  // three more reductions; reads and writes of the shared array are kept apart by barriers
  var count = 16u;
  for (var level = 2u; level <= 4u; level++) {
    workgroupBarrier();
    var n: Node;
    if (l < count) { n = merge(array<Node, 4>(cur[l * 4u], cur[l * 4u + 1u], cur[l * 4u + 2u], cur[l * 4u + 3u])); }
    workgroupBarrier();
    if (l < count) { put(level, (w.x << (2u * (4u - level))) + l, n); cur[l] = n; }
    count = count / 4u;
  }
}
`;

// The tree walk runs once every few substeps. It computes all gravity and its rate of change, which stay valid
// until the next walk, and lists every particle that could come into contact before then.
export const WALK = COMMON + MAT_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> sVel: array<vec4f>;
@group(0) @binding(3) var<storage, read> sMat: array<vec4u>;
@group(0) @binding(4) var<storage, read> nodes: array<vec4u>;
@group(0) @binding(5) var<storage, read> W: World;
@group(0) @binding(6) var<storage, read_write> nbr: array<u32>;
// two entries per particle: gravity + density from much smaller neighbours; its rate of change + closing speed / H
@group(0) @binding(7) var<storage, read_write> sFar: array<vec4u>;
const LIST = 48u;
var<workgroup> leaves: array<u32, 3072>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u, @builtin(local_invocation_index) lane: u32) {
  let i = gid.x;
  if (i >= P.n) { return; }
  let pi = sPos[i];
  let base = i * CAP;
  if (pi.w <= 0.0) { nbr[base] = 0u; sFar[i * 2u] = vec4u(0u); sFar[i * 2u + 1u] = vec4u(0u); return; }
  let vi = sVel[i];
  let Hi = vi.w;
  let gasI = matId(sMat[i].w) == M_GAS;
  let grow = 1.0 + P.skin;
  let root = i / ${ROOT}u;
  let dom = W.rootDom[root / 4u][root % 4u];
  let end = W.dom[dom].leaf1;
  var c = W.dom[dom].leaf0;
  var l = LMAX;
  var g = vec3f(0.0);
  var jk = vec3f(0.0);
  var closing = 0.0;
  var small = vec2f(0.0); // own phase, other phase
  var cnt = 0u;
  let lo = lane * LIST;
  loop {
    var nl = 0u;
    loop {
      if (c >= end || nl >= LIST) { break; }
      let o = (levelBase(l) + (c >> (2u * l))) * 4u;
      let a = bitcast<vec4f>(nodes[o]);
      let b = nodes[o + 1u];
      let d = a.xyz - pi.xyz;
      let d2 = dot(d, d);
      // distance to the node's box decides whether it can hold neighbours; its size decides whether an expansion will do
      let bx = unpack2x16float(b.x); let by = unpack2x16float(b.y); let bz = unpack2x16float(b.z);
      let lo3 = vec3f(bx.x, by.x, bz.x); let hi3 = vec3f(bx.y, by.y, bz.y);
      let gap = max(vec3f(0.0), max(-d - hi3, d - lo3));
      let reach = max(Hi, bitcast<f32>(b.w)) * grow;
      let half = 0.5 * (lo3 + hi3);
      let far = dot(half, half) * P.openInv < d2 && dot(gap, gap) > reach * reach;
      if (far) {
        let q = bitcast<vec4f>(nodes[o + 2u]);
        let r = bitcast<vec4f>(nodes[o + 3u]);
        let inv2 = 1.0 / d2;
        let inv = sqrt(inv2);
        let inv3 = inv * inv2;
        let inv5 = inv3 * inv2;
        let Qd = vec3f(q.x * d.x + q.z * d.y + q.w * d.z,
                       q.z * d.x + q.y * d.y + r.x * d.z,
                       q.w * d.x + r.x * d.y - (q.x + q.y) * d.z);
        g += d * (a.w * inv3 + 2.5 * dot(d, Qd) * inv5 * inv2) - Qd * inv5;
        let dv = r.yzw - vi.xyz;
        jk += (dv - d * (3.0 * dot(d, dv) * inv2)) * (a.w * inv3);
      } else if (l == 0u) {
        leaves[lo + nl] = c;
        nl += 1u;
      }
      if (far || l == 0u) { c += 1u << (2u * l); l = min(LMAX, countTrailingZeros(c) >> 1u); } else { l -= 1u; }
    }
    if (nl == 0u) { break; }
    for (var t = 0u; t < nl; t++) {
      let leaf = leaves[lo + t];
      let a = bitcast<vec4f>(nodes[leaf * 4u]);
      let lb = nodes[leaf * 4u + 1u];
      let Hl = max(Hi, bitcast<f32>(lb.w)) * grow;
      let Hl2 = Hl * Hl;
      {
        let d = a.xyz - pi.xyz;
        let dv = bitcast<vec3f>(nodes[leaf * 4u + 3u].yzw) - vi.xyz;
        let r2 = dot(d, d) + 0.25 * Hi * Hi;
        let inv2 = 1.0 / r2;
        jk += (dv - d * (3.0 * dot(d, dv) * inv2)) * (a.w * inv2 * sqrt(inv2));
        // a leaf that straddles two bodies must not fake a closing speed
        let wx = unpack2x16float(lb.x); let wy = unpack2x16float(lb.y); let wz = unpack2x16float(lb.z);
        if (max(wx.x + wx.y, max(wy.x + wy.y, wz.x + wz.y)) < 1.6 * Hl) { closing = max(closing, -dot(d, dv) * sqrt(inv2)); }
      }
      for (var k = 0u; k < ${LEAF}u; k++) {
        let j = leaf * ${LEAF}u + k;
        let pj = sPos[j];
        if (pj.w <= 0.0) { continue; }
        let e = pj.xyz - pi.xyz;
        let r2 = dot(e, e);
        if (r2 >= Hl2) { let inv = inverseSqrt(r2); g += e * (pj.w * inv * inv * inv); continue; }
        let Hj = sVel[j].w;
        let H = max(Hi, Hj);
        if (r2 >= H * H) { let inv = inverseSqrt(r2); g += e * (pj.w * inv * inv * inv); }
        else {
          // gravity of the smoothed mass (closed form for the Wendland C2 kernel)
          let iH = 1.0 / H; let q = sqrt(r2) * iH;
          g += e * (pj.w * iH * iH * iH * (14.0 + q * q * (-84.0 + q * (140.0 + q * (-90.0 + q * 21.0)))));
        }
        if (Hj * 1.5 < Hi) {
          // much smaller neighbour: its density counts here, and it pushes back through the reaction buffer
          if (r2 < H * H) {
            let iH = 1.0 / H; let q = sqrt(r2) * iH; let om = 1.0 - q;
            let mj = sMat[j];
            let w = bitcast<f32>(mj.x) * WN * iH * iH * iH * om * om * om * om * (1.0 + 4.0 * q);
            if ((matId(mj.w) == M_GAS) == gasI) { small.x += w; } else if (gasI) { small.y += w; }
          }
        } else if (cnt < CAP - 1u && r2 < H * H * grow * grow) {
          cnt += 1u;
          // top bit: the pair uses the neighbour's larger kernel
          nbr[base + cnt] = j | select(0u, 0x80000000u, Hj > Hi);
        }
      }
    }
    if (c >= end) { break; }
  }
  nbr[base] = cnt;
  sFar[i * 2u] = vec4u(bitcast<vec3u>(g * P.G), pack2x16float(small));
  sFar[i * 2u + 1u] = bitcast<vec4u>(vec4f(jk * P.G, closing / Hi));
}
`;

export const DENSITY = COMMON + MAT_WGSL + EOS + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> sVel: array<vec4f>;
@group(0) @binding(3) var<storage, read> sMat: array<vec4u>;
@group(0) @binding(4) var<storage, read> sHold: array<vec4f>;
@group(0) @binding(5) var<storage, read> nbr: array<u32>;
@group(0) @binding(6) var<storage, read> sFar: array<vec4u>;
@group(0) @binding(7) var<storage, read_write> sRho: array<vec4u>; // V0, P/eta^2, (eta, strain rate), packed c/limiter/integrity/phase
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.n) { return; }
  let pi = sPos[i];
  if (pi.w <= 0.0) { sRho[i] = vec4u(0u); return; }
  let vi = sVel[i];
  let mi = sMat[i];
  let Hi = vi.w;
  let gasI = matId(mi.w) == M_GAS;
  let sm = unpack2x16float(sFar[i * 2u].w);
  var eta = sm.x;
  var phi = sm.y;
  var gx = vec3f(0.0); var gy = vec3f(0.0); var gz = vec3f(0.0);
  let base = i * CAP;
  let cnt = nbr[base];
  for (var k = 1u; k <= cnt; k++) {
    let nj = nbr[base + k];
    let j = nj & 0x7FFFFFFFu;
    if (sPos[j].w <= 0.0) { continue; }
    let e = sPos[j].xyz - pi.xyz;
    let r2 = dot(e, e);
    var H = Hi;
    if (nj != j) { H = sVel[j].w; }
    if (r2 >= H * H) { continue; }
    let iH = 1.0 / H;
    let q = sqrt(r2) * iH;
    let om = 1.0 - q;
    let iH3 = iH * iH * iH;
    let mj = sMat[j];
    let V0 = bitcast<f32>(mj.x);
    let om2 = om * om;
    let w = V0 * WN * iH3 * om2 * om2 * (1.0 + 4.0 * q);
    let gasJ = matId(mj.w) == M_GAS;
    if (gasI == gasJ) { eta += w; } else if (gasI) { phi += w; }
    let dv = (sVel[j].xyz - vi.xyz) * ((20.0 * WN * V0) * om2 * om * iH3 * iH * iH);
    gx += dv.x * e; gy += dv.y * e; gz += dv.z * e;
  }
  let V0i = bitcast<f32>(mi.x);
  if (gasI) { eta *= 1.0 + phi; }
  let rho0 = pi.w / V0i;
  var s = eos(matId(mi.w), eta, max(0.0, bitcast<f32>(mi.z)), bitcast<f32>(mi.y), rho0);
  // hold.x: hydrostatic pressure of the calm body, hold.y: correction measured when it became particles
  let h = sHold[i];
  let k = P.G / 66.743 - 1.0;
  s.p = max(0.0, s.p + smoothstep(0.3, 0.95, h.w) * (h.y + k * h.x));
  // velocity gradient -> viscosity limiter and strain rate
  let ie = 1.0 / max(eta, 0.05);
  gx *= ie; gy *= ie; gz *= ie;
  let div = gx.x + gy.y + gz.z;
  let curl = vec3f(gz.y - gy.z, gx.z - gz.x, gy.x - gx.y);
  let ad = abs(div); let ac = length(curl);
  let bal = clamp(ad / (ad + ac + 0.0005 * s.c / Hi), 0.0, 1.0);
  let third = div / 3.0;
  let sh = vec3f(gx.x - third, gy.y - third, gz.z - third);
  let so = 0.5 * vec3f(gx.y + gy.x, gx.z + gz.x, gy.z + gz.y);
  let strain = sqrt(dot(sh, sh) + 2.0 * dot(so, so));
  let packed = (pack2x16float(vec2f(min(s.c, 60000.0), 0.0)) & 0xFFFFu)
             | (u32(bal * 255.0) << 16u) | (u32(clamp(sHold[i].w, 0.0, 1.0) * 127.0) << 24u)
             | (select(0u, 1u, gasI) << 31u);
  sRho[i] = vec4u(mi.x, bitcast<u32>(s.p / max(eta * eta, 1e-6)), pack2x16float(vec2f(eta, min(strain, 60000.0))), packed);
}
`;

export const FORCE = COMMON + MAT_WGSL + EOS + CLOCK_FN + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> sVel: array<vec4f>;
@group(0) @binding(3) var<storage, read> sMat: array<vec4u>;
@group(0) @binding(4) var<storage, read> sRho: array<vec4u>;
@group(0) @binding(5) var<storage, read> nbr: array<u32>;
@group(0) @binding(6) var<storage, read> W: World;
@group(0) @binding(7) var<storage, read_write> sNrm: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> sAcc: array<vec4f>;
@group(0) @binding(9) var<storage, read_write> react: array<atomic<i32>>;
@group(0) @binding(10) var<storage, read> sRef: array<vec4u>;
var<workgroup> wgRate: atomic<i32>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u, @builtin(local_invocation_index) lane: u32) {
  let r = force(gid.x);
  atomicMax(&wgRate, i32(clamp(r, 0.0, 1e6) * 256.0));
  workgroupBarrier();
  if (lane == 0u) { atomicMax(&react[LEAVES * 32u + CK_RATE], atomicLoad(&wgRate)); }
}
// returns the signal rate of particle i: how many kernel radii the fastest wave or closing neighbour covers per ks
fn force(i: u32) -> f32 {
  if (i >= P.n) { return 0.0; }
  let pi = sPos[i];
  if (pi.w <= 0.0) { sAcc[i] = vec4f(0.0); return 0.0; }
  let vi = sVel[i];
  let mi = sMat[i];
  let ri = sRho[i];
  let V0i = bitcast<f32>(ri.x);
  let Pi = bitcast<f32>(ri.y);
  let etai = unpack2x16float(ri.z).x;
  let rhoi = pi.w * etai / V0i;
  let ci = unpack2x16float(ri.w).x;
  let fi = f32((ri.w >> 16u) & 255u) / 255.0;
  let Ii = f32((ri.w >> 24u) & 127u) / 127.0;
  let midI = matId(mi.w);
  let gasI = midI == M_GAS;
  let es = eos(midI, etai, max(0.0, bitcast<f32>(mi.z)), bitcast<f32>(mi.y), pi.w / V0i);
  let Pth = es.pth / max(etai * etai, 1e-6);
  var F = vec3f(0.0);
  var du = 0.0;
  var nrm = vec3f(0.0);
  let spin = W.slots[slotOf(mi.w)].omega;
  let refi = sRef[i];
  let base = i * CAP;
  let cnt = nbr[base];
  var sig = 2.0 * ci; var room = 0.29342; // how full the neighbourhood is, 1 inside: for gas, whose density says nothing about where it ends
  for (var k = 1u; k <= cnt; k++) {
    let nj = nbr[base + k];
    let j = nj & 0x7FFFFFFFu;
    if (j == i) { continue; }
    let pj = sPos[j];
    if (pj.w <= 0.0) { continue; } // swallowed since the list was made
    let d = pi.xyz - pj.xyz;
    let r2 = dot(d, d);
    var H = vi.w;
    if (nj != j) { H = sVel[j].w; }
    if (r2 >= H * H) { continue; }
    let vj = sVel[j];
    let rj = sRho[j];
    let q = sqrt(r2) / H;
    let om = 1.0 - q;
    let iH = 1.0 / H;
    let iH2 = iH * iH;
    let gw = -20.0 * WN * om * om * om * iH2 * iH2 * iH; // grad W = gw * d
    let V0j = bitcast<f32>(rj.x);
    let Pj = bitcast<f32>(rj.y);
    let etaj = unpack2x16float(rj.z).x;
    let rhoj = pj.w * etaj / V0j;
    let cj = unpack2x16float(rj.w).x;
    let fj = f32((rj.w >> 16u) & 255u) / 255.0;
    let Ij = f32((rj.w >> 24u) & 127u) / 127.0;
    let gasJ = (rj.w >> 31u) == 1u;
    var xi = 1.0; var xj = 1.0;
    if (gasI != gasJ) { if (gasI) { xi = etai; xj = 0.0; } else { xi = 0.0; xj = etaj; } }
    let dv = vi.xyz - vj.xyz;
    let vr = dot(dv, d);
    let rhob = 0.5 * (rhoi + rhoj);
    let cb = 0.5 * (ci + cj);
    let mu = 0.5 * H * vr / (r2 + 0.0025 * H * H);
    var av = 0.0;
    if (vr < 0.0) { sig = max(sig, ci + cj - 3.0 * vr * inverseSqrt(r2)); av = (-P.alpha * cb * mu + P.beta * mu * mu) * 0.5 * (fi + fj) / rhob; }
    let VV = V0i * V0j;
    let mm = pi.w * pj.w;
    var f = (VV * (Pi * xi + Pj * xj) + mm * av) * gw * d;
    // intact rock also resists shear: relative motion beyond the body's own spin is damped
    let solid = min(Ii, Ij);
    if (solid > 0.02) {
      let sv = dv - cross(spin, d);
      f += sv * (P.solidVisc * solid * solid * mm * cb * 0.5 * H * (-gw) / rhob);
      // bonds: pairs that were neighbours in the calm body keep their distance until strain breaks them
      let refj = sRef[j];
      if ((((refi.w ^ refj.w) >> 4u) & 63u) == 0u) {
        let d0 = bitcast<vec3f>(refi.xyz) - bitcast<vec3f>(refj.xyz);
        let r0 = length(d0);
        if (r0 < H && r0 > 0.0) {
          let r = max(sqrt(r2), 1e-9);
          let e = (r - r0) / r0;
          let hold = 1.0 - smoothstep(0.045, 0.09, abs(e));
          let w = 1.0 - r0 * iH;
          let E = min(MAT_E[refi.w & 7u], MAT_E[refj.w & 7u]) * P.bond;
          f += d * (E * e * hold * solid * w * w * 0.5 * H * 1.6 * r0 / r);
        }
      }
    }
    F -= f;
    let hv = 0.5 * mm * av * gw * vr;
    du += VV * Pth * xi * gw * vr + hv;
    if (vi.w * 1.5 < vj.w) {
      // the larger particle does not list this one, so it receives the reaction here (fixed point)
      let sc = 1024.0 / pj.w;
      let o = j * 4u;
      let fr = clamp(f * sc, vec3f(-1e8), vec3f(1e8));
      atomicAdd(&react[o], i32(fr.x)); atomicAdd(&react[o + 1u], i32(fr.y)); atomicAdd(&react[o + 2u], i32(fr.z));
      atomicAdd(&react[o + 3u], i32(clamp(hv * sc, -1e8, 1e8)));
    }
    if (gasI) { let vj3 = vj.w * vj.w * vj.w * 0.0877915; nrm -= vj3 * gw * d * H; room += vj3 * WN * iH2 * iH * om * om * om * om * (1.0 + 4.0 * q); } else { nrm -= (V0j / max(etaj, 0.3)) * gw * d * H; }
  }
  // an open surface radiates: the outer layer of a melt crusts over within hours while the inside stays hot
  let ui = bitcast<f32>(mi.z); let Ti = ui / MAT_CV[midI]; let bare = smoothstep(0.35, 0.9, length(nrm)) * smoothstep(1.0, 1.5, Ti) * select(1.0, 0.6, gasI);
  sAcc[i] = vec4f(F / pi.w, du / pi.w - ui * P.cool * 2.2 * bare * min(Ti, 9.0) * glare(Ti));
  sNrm[i] = vec4f(nrm, select(etai, clamp((room - 0.33) / 0.37, 0.02, 1.0), gasI));
  return max(sig, 2.0 * sqrt(length(F) / pi.w * vi.w)) / vi.w;
}
`;

export const INTEGRATE = COMMON + MAT_WGSL + CLOCK_FN + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> sPos: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> sVel: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> sMat: array<vec4u>;
@group(0) @binding(4) var<storage, read_write> sHold: array<vec4f>;
@group(0) @binding(5) var<storage, read> sAcc: array<vec4f>;
@group(0) @binding(6) var<storage, read> sFar: array<vec4u>;
@group(0) @binding(7) var<storage, read> sRho: array<vec4u>;
@group(0) @binding(8) var<storage, read> W: World;
@group(0) @binding(9) var<storage, read_write> absorb: array<atomic<i32>>;
@group(0) @binding(10) var<storage, read_write> react: array<atomic<i32>>;
/** Infinite or not a number; read from the bits, because compilers may assume that such values never occur. */
fn wild(v: vec4f) -> bool { let b = bitcast<vec4u>(v) & vec4u(0x7F800000u); return any(b == vec4u(0x7F800000u)); }
fn note(e: u32, k: u32, v: f32) { atomicAdd(&absorb[e * 8u + k], i32(v)); }
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.n) { return; }
  var p = sPos[i];
  if (p.w <= 0.0) { return; }
  var v = sVel[i];
  var m = sMat[i];
  var h = sHold[i];
  let dt = ck(CK_DT);
  let now = ck(CK_T);
  let ro = i * 4u;
  let acc = sAcc[i] + vec4f(f32(atomicExchange(&react[ro], 0)), f32(atomicExchange(&react[ro + 1u], 0)),
                            f32(atomicExchange(&react[ro + 2u], 0)), f32(atomicExchange(&react[ro + 3u], 0))) / 1024.0;
  if (dt <= 0.0) { return; }
  let id = matId(m.w);
  let root = i / ${ROOT}u;
  let D = W.dom[W.rootDom[root / 4u][root % 4u]];
  var a = acc.xyz + bitcast<vec3f>(sFar[i * 2u].xyz) + bitcast<vec3f>(sFar[i * 2u + 1u].xyz) * (now - ck(CK_WALK)) - D.acc;
  // whole bodies outside the particle set, in the free-falling frame of the domain
  let gs = P.G / 66.743;
  for (var e = D.ext0; e < D.ext1; e++) {
    let E = W.ext[e];
    let x = E.pos + (E.vel + 0.5 * E.acc * now) * now - p.xyz;
    let r2 = dot(x, x);
    let inv = inverseSqrt(max(r2, E.radius * E.radius * 0.25));
    a += x * (E.gm * gs * inv * inv * inv);
  }
  if (P.damp > 0.0) {
    let sl = W.slots[slotOf(m.w)];
    let calm = sl.vel + cross(sl.omega, p.xyz - sl.center);
    a -= (v.xyz - calm) * P.damp;
  }
  v = vec4f(v.xyz + a * dt, v.w);
  p = vec4f(p.xyz + v.xyz * dt, p.w);

  var u = bitcast<f32>(m.z);
  u = max(u + clamp(acc.w * dt, -0.5 * u, 400.0), 0.0);
  // radiation: spray is fine droplets and cools in hours, a deep melt keeps its heat
  let es = unpack2x16float(sRho[i].z);
  let eta = es.x;
  let T = u / MAT_CV[id];
  let open = 1.0 - smoothstep(0.35, 0.95, eta);
  if (id != M_GAS) {
    let rate = P.cool * (0.012 + open * glare(T)) * min(T, 9.0);
    u = u / (1.0 + rate * dt);
  }
  m.z = bitcast<u32>(u);

  // integrity: lost to melting and to large strain
  if (id != M_GAS) {
    let melt = smoothstep(0.78, 1.0, T / meltT(id, eta));
    h.w = max(0.0, h.w - dt * (melt * 40.0 + max(0.0, es.y - 0.25) * 1.2));
  }

  // swallowed by a whole body
  let t1 = now + dt;
  for (var e = D.ext0; e < D.ext1; e++) {
    let E = W.ext[e];
    if (E.kind <= 0.0) { continue; }
    let x = p.xyz - (E.pos + (E.vel + 0.5 * E.acc * t1) * t1);
    if (dot(x, x) < E.radius * E.radius) {
      let s = E.kind; // fixed-point scale chosen by the CPU for the mass at hand
      let rel = (v.xyz - E.vel) * p.w * s * 0.01;
      note(e, 0u, p.w * s);
      note(e, 1u, rel.x);
      note(e, 2u, rel.y);
      note(e, 3u, rel.z);
      note(e, 4u, 1.0);
      note(e, 5u, p.w * s * 0.001 * min(0.5 * dot(v.xyz - E.vel, v.xyz - E.vel), 5000.0));
      p.w = 0.0;
      break;
    }
  }
  // a value that is no longer a number would poison every neighbour within a few steps: such a particle is taken out
  if (wild(p) || wild(v) || wild(vec4f(u, h.w, dot(v.xyz, v.xyz), dot(p.xyz, p.xyz)))) { p = vec4f(0.0); v = vec4f(0.0, 0.0, 0.0, max(sVel[i].w, 1e-3)); m.z = 0u; h = vec4f(0.0); }
  sPos[i] = p;
  sVel[i] = v;
  sMat[i] = m;
  sHold[i] = h;
}
`;

/** Decides each substep on the GPU: never longer than what the fastest signal allows, never past the requested time. */
export const CLOCK = COMMON + CLOCK_FN + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> react: array<atomic<i32>>;
@compute @workgroup_size(1)
fn main() {
  let r = f32(atomicExchange(&react[LEAVES * 32u + CK_RATE], 0)) / 256.0; // max of v_signal / H, 1/ks
  let lim = 0.33 / max(r, 1e-3);
  let t = ck(CK_T) + ck(CK_LAST);                    // the step the previous integrate took
  let dt = max(0.0, min(min(P.dt, lim), P.tSub - t)); // tSub: time requested for this frame
  ckSet(CK_T, t); ckSet(CK_LAST, dt); ckSet(CK_DT, dt); ckSet(CK_LIMIT, lim);
  if (dt > 0.0) { ckSet(CK_STEPS, ck(CK_STEPS) + 1.0); }
}
`;
/** Marks the start of a frame (flag 1) or of a tree walk. */
export const CLOCK_MARK = COMMON + CLOCK_FN + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> react: array<atomic<i32>>;
@compute @workgroup_size(1)
fn main() {
  if (P.nExt == 1u) { // a new frame starts its own time at zero; the last walk may lie before it
    let w = ck(CK_WALK) - ck(CK_T) - ck(CK_LAST); for (var k = 0u; k < 7u; k++) { atomicStore(&react[LEAVES * 32u + k], 0); } ckSet(CK_WALK, w); return;
  }
  let t = ck(CK_T) + ck(CK_LAST);
  ckSet(CK_T, t); ckSet(CK_LAST, 0.0); ckSet(CK_WALK, t);
}
`;

/** Closes a frame: folds the last step into the total, and leaves the time of the last walk alone. */
export const CLOCK_END = COMMON + CLOCK_FN + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> react: array<atomic<i32>>;
@compute @workgroup_size(1)
fn main() { ckSet(CK_T, ck(CK_T) + ck(CK_LAST)); ckSet(CK_LAST, 0.0); }
`;

/** Freshly made bodies: record how far the discrete pressure is from the hydrostatic one, so that they start in balance.
 *  The bias cancels a small systematic weakness of the discrete pressure force. */
export const CALIBRATE = COMMON + MAT_WGSL + EOS + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> sMat: array<vec4u>;
@group(0) @binding(3) var<storage, read> sRho: array<vec4u>;
@group(0) @binding(4) var<storage, read> W: World;
@group(0) @binding(5) var<storage, read_write> sHold: array<vec4f>;
@group(0) @binding(6) var<storage, read> sVel: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.n) { return; }
  let m = sMat[i];
  if (W.slots[slotOf(m.w)].fresh < 0.5 || sPos[i].w <= 0.0) { return; }
  let eta = unpack2x16float(sRho[i].z).x; let e = eos(matId(m.w), eta, bitcast<f32>(m.z), bitcast<f32>(m.y), sPos[i].w / bitcast<f32>(m.x));
  // a gas giant comes from an arrangement that has settled under its own cold pressure; what warmth adds is taken off again
  sHold[i].y = select(sHold[i].x, 0.5 * bitcast<f32>(m.y) * eta * eta, matId(m.w) == M_GAS) * (-sHold[i].z) - e.p; // hold.z arrives as -(1 + bias), which also marks a body as not yet measured
  sHold[i].z = sVel[i].w;
}
`;

/** Per-root sums, read back by the CPU: momentum, energy, the fastest signal, and clump data for far gravity. */
export const DIAG = COMMON + MAT_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> sPos: array<vec4f>;
@group(0) @binding(2) var<storage, read> sVel: array<vec4f>;
@group(0) @binding(3) var<storage, read> sMat: array<vec4u>;
@group(0) @binding(4) var<storage, read> sRho: array<vec4u>;
@group(0) @binding(5) var<storage, read> sFar: array<vec4u>;
@group(0) @binding(6) var<storage, read_write> outp: array<vec4f>;
var<workgroup> a0: array<vec4f, 256>;
var<workgroup> a1: array<vec4f, 256>;
var<workgroup> a2: array<vec4f, 256>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) l: u32) {
  var mx = vec4f(0.0); // sum m x, m
  var mv = vec4f(0.0); // sum m v, max signal rate
  var en = vec4f(0.0); // kinetic, thermal, count, max closing rate
  for (var k = 0u; k < 8u; k++) {
    let i = (w.x * 256u + l) * 8u + k;
    if (i >= P.n) { break; }
    let p = sPos[i];
    if (p.w <= 0.0) { continue; }
    let v = sVel[i];
    mx += vec4f(p.xyz * p.w, p.w);
    let c = unpack2x16float(sRho[i].w).x;
    mv = vec4f(mv.xyz + p.w * v.xyz, max(mv.w, c / v.w));
    en += vec4f(0.5 * p.w * dot(v.xyz, v.xyz), p.w * bitcast<f32>(sMat[i].z), 1.0, 0.0);
    en.w = max(en.w, bitcast<f32>(sFar[i * 2u + 1u].w) * mix(0.3, 1.0, smoothstep(0.25, 0.6, unpack2x16float(sRho[i].z).x))); // spray that crosses other spray touches nothing: it need not hurry everybody else
  }
  a0[l] = mx; a1[l] = mv; a2[l] = en;
  workgroupBarrier();
  if (l == 0u) {
    var s0 = vec4f(0.0); var s1 = vec4f(0.0); var s2 = vec4f(0.0);
    for (var k = 0u; k < 256u; k++) {
      s0 += a0[k];
      s1 = vec4f(s1.xyz + a1[k].xyz, max(s1.w, a1[k].w));
      s2 = vec4f(s2.xyz + a2[k].xyz, max(s2.w, a2[k].w));
    }
    outp[w.x * 3u] = s0; outp[w.x * 3u + 1u] = s1; outp[w.x * 3u + 2u] = s2;
  }
}
`;
