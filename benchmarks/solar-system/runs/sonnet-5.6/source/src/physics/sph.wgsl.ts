// GPU particle physics: smoothed particle hydrodynamics with self-gravity.
//
// Each particle carries its uncompressed volume V0. The "compression" c = Σ V0_j W_ij
// is 1 in relaxed, unpressurised matter whatever the material, so iron cores, rock
// mantles and particles of different sizes can touch without artificial gaps
// (the number-density idea of density-contrast SPH). Pressure forces are written in
// pairwise-antisymmetric form, so momentum and energy are conserved by construction.
//
// Canonical particle buffers are never reordered; each step builds a sorted copy
// keyed by a wrapped Morton cell, used for neighbours and for gravity groups.

export const TABLE_SIZE = 1 << 18;
export const GROUP = 32;
export const SUPER = 8;
export const MAX_FRAMES = 4;
export const MAX_ATTRACTORS = 8;
export const MAX_FIELDS = 16;
// [0] max signal speed, [1] compaction cursor, [2] annihilated, [3..18] momentum per frame, [24..] absorption
export const STATS_WORDS = 24 + MAX_FRAMES * MAX_ATTRACTORS * 8;

/** Bit of info.x marking particles held still (a calm remnant kept for drawing). */
export const ASLEEP = 0x1000000;

export const FIELD = {
  attract: 1,
  repel: 2,
  heat: 3,
  cool: 4,
  laser: 5,
  spin: 6,
  impulse: 7,
  annihilate: 8,
  cut: 9,
  shell: 10,
  grab: 11,
  rebase: 12,
  join: 13,
  twirl: 14,
} as const;

const COMMON = /* wgsl */ `
const TABLE: u32 = ${TABLE_SIZE}u;
const TMASK: u32 = ${TABLE_SIZE - 1}u;
const GROUP: u32 = ${GROUP}u;
const SUPER: u32 = ${SUPER}u;
const ETA: f32 = 1.05;

struct Params {
  count: u32,
  dt: f32,
  invCell: f32,
  G: f32,
  gDial: f32,
  cellCap: u32,             // most particles examined in one cell
  nFields: u32,
  damping: f32,
  massUnit: f32,
  superOffset: u32,
  cooling: f32,
  maxGroups: u32,
}

struct Material {
  b0: f32,
  rho0: f32,
  n: f32,
  gamma: f32,
  uMelt: f32,
  uVap: f32,
  pad0: f32,
  pad1: f32,
}

struct Frame {
  head: vec4u,              // x: number of attractors
  att: array<vec4f, ${MAX_ATTRACTORS * 2}>,
}

struct Field {
  pos: vec4f,               // xyz (frame-local), radius
  dir: vec4f,               // xyz, strength
  kind: u32,
  frame: u32,
  extra: f32,
  extra2: f32,
}

fn part1by2(v: u32) -> u32 {
  var x = v & 63u;
  x = (x | (x << 8u)) & 0x0300F00Fu;
  x = (x | (x << 4u)) & 0x030C30C3u;
  x = (x | (x << 2u)) & 0x09249249u;
  return x;
}
fn keyOfCell(c: vec3i, frame: u32) -> u32 {
  let u = vec3u(c & vec3i(63));
  let m = part1by2(u.x) | (part1by2(u.y) << 1u) | (part1by2(u.z) << 2u);
  return (m ^ (frame * 0x9000u)) & TMASK;
}
fn frameOf(info: u32) -> u32 { return (info >> 16u) & 3u; }
fn matOf(info: u32) -> u32 { return info & 255u; }
fn hOfVolume(v0: f32) -> f32 { return ETA * pow(v0, 0.33333333); }
fn kernelW(r: f32, h: f32) -> f32 {
  let q = r / h;
  let s = 0.31830989 / (h * h * h);
  if (q < 1.0) { return s * (1.0 - q * q * (1.5 - 0.75 * q)); }
  if (q < 2.0) { let t = 2.0 - q; return s * 0.25 * t * t * t; }
  return 0.0;
}
fn kernelDW(r: f32, h: f32) -> f32 {
  let q = r / h;
  let s = 0.31830989 / (h * h * h * h);
  if (q < 1.0) { return s * q * (-3.0 + 2.25 * q); }
  if (q < 2.0) { let t = 2.0 - q; return -s * 0.75 * t * t; }
  return 0.0;
}
`;

export const GRID_WGSL = COMMON + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> posm: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> velu: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> info: array<vec4u>;
@group(0) @binding(4) var<storage, read_write> sPos: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> sVel: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> sAux: array<vec4u>;
@group(0) @binding(8) var<storage, read_write> cellCount: array<atomic<u32>>;
@group(0) @binding(9) var<storage, read_write> cellKey: array<u32>;
@group(0) @binding(17) var<storage, read_write> blockSum: array<u32>;

@compute @workgroup_size(64)
fn countKeys(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.count) { return; }
  let p = posm[i];
  if (p.w <= 0.0 || (info[i].x & ${ASLEEP}u) != 0u) { cellKey[i] = 0xffffffffu; return; }
  let k = keyOfCell(vec3i(floor(p.xyz * P.invCell)), frameOf(info[i].x));
  cellKey[i] = k;
  atomicAdd(&cellCount[k], 1u);
}

var<workgroup> scratch: array<u32, 256>;

// Inclusive prefix sum of one block of 256 cell counts.
@compute @workgroup_size(256)
fn scanCells(@builtin(local_invocation_index) li: u32, @builtin(workgroup_id) wg: vec3u) {
  let base = wg.x * 256u;
  scratch[li] = atomicLoad(&cellCount[base + li]);
  workgroupBarrier();
  if (li == 0u) {
    var s = 0u;
    for (var i = 0u; i < 256u; i++) { s += scratch[i]; scratch[i] = s; }
    blockSum[wg.x] = s;
  }
  workgroupBarrier();
  atomicStore(&cellCount[base + li], scratch[li]);
}

// Second level over the 1024 block totals, third level over 4 totals.
@compute @workgroup_size(256)
fn scanBlocks(@builtin(local_invocation_index) li: u32, @builtin(workgroup_id) wg: vec3u) {
  let base = wg.x * 256u;
  scratch[li] = blockSum[base + li];
  workgroupBarrier();
  if (li == 0u) {
    var s = 0u;
    for (var i = 0u; i < 256u; i++) { s += scratch[i]; scratch[i] = s; }
    blockSum[1024u + wg.x] = s;
  }
  workgroupBarrier();
  blockSum[base + li] = scratch[li];
}

@compute @workgroup_size(1)
fn scanTop() {
  var s = 0u;
  for (var i = 0u; i < 4u; i++) { s += blockSum[1024u + i]; blockSum[1024u + i] = s; }
}

@compute @workgroup_size(256)
fn addBlocks(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= 1024u) { return; }
  let b = i / 256u;
  if (b > 0u) { blockSum[i] += blockSum[1024u + b - 1u]; }
}

@compute @workgroup_size(256)
fn addCells(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= TABLE) { return; }
  let b = i / 256u;
  var add = 0u;
  if (b > 0u) { add = blockSum[b - 1u]; }
  let old = atomicAdd(&cellCount[i], add);
  if (i == TABLE - 1u) { atomicStore(&cellCount[TABLE], old + add); }
}

@compute @workgroup_size(64)
fn scatter(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.count) { return; }
  let k = cellKey[i];
  if (k == 0xffffffffu) { return; }
  let dst = atomicSub(&cellCount[k], 1u) - 1u;
  let p = posm[i];
  let f = info[i];
  sPos[dst] = vec4f(p.xyz, hOfVolume(bitcast<f32>(f.z)));
  sVel[dst] = velu[i];
  sAux[dst] = vec4u(i, f.x, f.z, bitcast<u32>(p.w));
}
`;

export const SPH_WGSL = COMMON + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> posm: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> velu: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> info: array<vec4u>;
@group(0) @binding(4) var<storage, read_write> sPos: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> sVel: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> sAux: array<vec4u>;
@group(0) @binding(7) var<storage, read_write> thermo: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> cellCount: array<atomic<u32>>;
@group(0) @binding(11) var<storage, read_write> grav: array<vec4f>;
@group(0) @binding(13) var<storage, read> materials: array<Material>;
@group(0) @binding(14) var<uniform> frames: array<Frame, ${MAX_FRAMES}>;
@group(0) @binding(15) var<storage, read_write> stats: array<atomic<u32>>;
@group(0) @binding(16) var<uniform> fields: array<Field, ${MAX_FIELDS}>;
@group(0) @binding(18) var<storage, read_write> dens: array<vec4f>; // compression, surface normal

fn liveCount() -> u32 { return atomicLoad(&cellCount[TABLE]); }

@compute @workgroup_size(64)
fn density(@builtin(global_invocation_id) gid: vec3u) {
  let s = gid.x;
  if (s >= liveCount()) { return; }
  let pi = sPos[s];
  let vi = sVel[s];
  let ai = sAux[s];
  let hi = pi.w;
  let fi = frameOf(ai.y);
  let cell = vec3i(floor(pi.xyz * P.invCell));
  var comp = bitcast<f32>(ai.z) * kernelW(0.0, hi);
  var div = 0.0;
  var curl = vec3f(0.0);
  var colour = vec3f(0.0);
  for (var dz = -1; dz <= 1; dz++) {
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        let k = keyOfCell(cell + vec3i(dx, dy, dz), fi);
        let a = atomicLoad(&cellCount[k]);
        // the cap bounds the cost where streams pile up
        let b = min(atomicLoad(&cellCount[k + 1u]), a + P.cellCap);
        for (var j = a; j < b; j++) {
          if (j == s) { continue; }
          let pj = sPos[j];
          let d = pi.xyz - pj.xyz;
          let r2 = dot(d, d);
          let h = 0.5 * (hi + pj.w);
          if (r2 >= 4.0 * h * h) { continue; }
          let aj = sAux[j];
          if (frameOf(aj.y) != fi) { continue; }
          let r = sqrt(r2);
          let vj0 = bitcast<f32>(aj.z);
          comp += vj0 * kernelW(r, h);
          if (r > 0.0) {
            let grad = d * (kernelDW(r, h) / r);
            colour += vj0 * grad;
            let dv = vi.xyz - sVel[j].xyz;
            div -= vj0 * dot(dv, grad);
            curl += vj0 * cross(dv, grad);
          }
        }
      }
    }
  }
  let m = materials[matOf(ai.y)];
  let u = max(vi.w, 0.0);
  let c = comp;
  var cold = 0.0;
  if (c > 1.0) { cold = m.b0 / m.n * (pow(c, m.n) - 1.0); }
  let thermal = m.gamma * m.rho0 * c * u;
  let p = cold + thermal;
  let cs2 = m.b0 / m.rho0 * pow(max(c, 1.0), m.n - 1.0) + m.gamma * (m.gamma + 1.0) * u;
  let cs = sqrt(cs2);
  let adiv = abs(div / max(c, 0.2));
  let acurl = length(curl / max(c, 0.2));
  let balsara = adiv / (adiv + acurl + 1e-4 * cs / hi + 1e-12);
  thermo[s] = vec4f(c, p / max(c * c, 0.04), cs, balsara);
  // outward surface normal, about 1 in length on the surface and 0 deep inside
  dens[ai.x] = vec4f(c, -colour * hi);
}

fn attractorAccel(x: vec3f, f: u32) -> vec3f {
  var a = vec3f(0.0);
  let n = frames[f].head.x;
  for (var k = 0u; k < n; k++) {
    let pr = frames[f].att[k * 2u];
    let gk = frames[f].att[k * 2u + 1u];
    let d = pr.xyz - x;
    let r = max(length(d), pr.w * 0.5);
    a += d * (gk.x / (r * r * r));
    // subtract what the frame origin itself feels (the frame is in free fall)
    let r0 = max(length(pr.xyz), pr.w * 0.5);
    a -= pr.xyz * (gk.x / (r0 * r0 * r0));
  }
  return a;
}

@compute @workgroup_size(64)
fn force(@builtin(global_invocation_id) gid: vec3u) {
  let s = gid.x;
  if (s >= liveCount()) { return; }
  let pi = sPos[s];
  let vi = sVel[s];
  let ai = sAux[s];
  let ti = thermo[s];
  let idx = ai.x;
  let hi = pi.w;
  let v0i = bitcast<f32>(ai.z);
  let mi = bitcast<f32>(ai.w);
  let mat = materials[matOf(ai.y)];
  let rhoi = mat.rho0 * ti.x;
  var acc = vec3f(0.0);
  var du = 0.0;
  var vsig = ti.z * 1.6;
  var smoothing = vec3f(0.0);
  // a fresh grid search keeps every pair symmetric, so momentum is conserved
  let fi = frameOf(ai.y);
  let cell = vec3i(floor(pi.xyz * P.invCell));
  for (var cz = -1; cz <= 1; cz++) {
  for (var cy = -1; cy <= 1; cy++) {
  for (var cx = -1; cx <= 1; cx++) {
  let key = keyOfCell(cell + vec3i(cx, cy, cz), fi);
  let first = atomicLoad(&cellCount[key]);
  let last = min(atomicLoad(&cellCount[key + 1u]), first + P.cellCap);
  for (var j = first; j < last; j++) {
    if (j == s) { continue; }
    let pj = sPos[j];
    let d = pi.xyz - pj.xyz;
    let r2 = dot(d, d);
    let h = 0.5 * (hi + pj.w);
    if (r2 >= 4.0 * h * h || r2 <= 0.0) { continue; }
    let aj = sAux[j];
    if (frameOf(aj.y) != fi) { continue; }
    let r = sqrt(r2);
    let tj = thermo[j];
    let grad = d * (kernelDW(r, h) / r);
    let v0j = bitcast<f32>(aj.z);
    let mj = bitcast<f32>(aj.w);
    let dv = vi.xyz - sVel[j].xyz;
    let vdg = dot(dv, grad);
    // grouped so no intermediate product leaves float32 range (volumes reach 1e18 m^3)
    let pv = v0j * (ti.y + tj.y);
    acc -= grad * (pv * (v0i / mi));
    du += (ti.y * (v0i / mi)) * (v0j * vdg);
    // short-range anti-clumping push when particles get closer than their spacing
    let share = 2.0 * mj / (mi + mj);
    let near = 1.0 - r / (0.72 * h);
    if (near > 0.0) {
      let matj = materials[matOf(aj.y)];
      let stiff = 0.5 * (mat.b0 / mat.rho0 + matj.b0 / matj.rho0);
      acc += d * (stiff * near * near / (r * h) * 0.6 * share);
    }
    let vr = dot(dv, d);
    let rhoj = materials[matOf(aj.y)].rho0 * tj.x;
    let rhoBar = 0.5 * (rhoi + rhoj);
    smoothing -= dv * (min(v0i, v0j) * kernelW(r, h) * share);
    if (vr < 0.0) {
      let mu = h * vr / (r2 + 0.01 * h * h);
      let cbar = 0.5 * (ti.z + tj.z);
      let limiter = max(0.5 * (ti.w + tj.w), 0.15);
      let piij = (-1.0 * cbar * mu + 2.0 * mu * mu) / rhoBar * limiter;
      acc -= grad * (mj * piij);
      du += 0.5 * mj * piij * vdg;
      vsig = max(vsig, ti.z + tj.z - 3.0 * vr / r);
    }
  }
  }}}
  atomicMax(&stats[0], u32(min(vsig, 4.0e9)));

  let x = pi.xyz;
  let f = frameOf(ai.y);
  var u = max(vi.w, 0.0);
  let loose = max(smoothstep(0.15, 0.6, u / max(mat.uMelt, 1.0)), 1.0 - smoothstep(0.55, 0.85, ti.x));
  let mo = 3u + f * 4u;
  let units = f32(max(atomicLoad(&stats[mo + 3u]), 1u));
  let drift = vec3f(
    f32(bitcast<i32>(atomicLoad(&stats[mo]))),
    f32(bitcast<i32>(atomicLoad(&stats[mo + 1u]))),
    f32(bitcast<i32>(atomicLoad(&stats[mo + 2u])))) / (units * 10.0);
  acc += (grav[idx].xyz - drift) * mix(1.0, P.gDial, loose);
  acc += attractorAccel(x, f);

  var v = vi.xyz;
  var dead = false;
  for (var k = 0u; k < P.nFields; k++) {
    let fl = fields[k];
    if (fl.frame != f) { continue; }
    let rel = x - fl.pos.xyz;
    let dl = length(rel);
    let radius = fl.pos.w;
    switch fl.kind {
      case 1u, 2u: { // attract / repel (tractor beam)
        if (dl < radius) {
          let w = 1.0 - smoothstep(0.35, 1.0, dl / radius);
          let dir = select(1.0, -1.0, fl.kind == 1u) * rel / max(dl, 1.0);
          acc += dir * fl.dir.w * w;
          v *= 1.0 - 0.02 * w;
        }
      }
      case 3u: { if (dl < radius) { u += fl.dir.w * P.dt * (1.0 - smoothstep(0.5, 1.0, dl / radius)); } }
      case 4u: { if (dl < radius) { u = max(0.0, u - fl.dir.w * P.dt * (1.0 - smoothstep(0.5, 1.0, dl / radius))); } }
      case 5u: { // laser: a beam from pos along dir
        let t = dot(rel, fl.dir.xyz);
        let lateral = rel - fl.dir.xyz * t;
        let q = length(lateral);
        // only the first stretch of matter the beam reaches is strongly heated
        if (q < radius && t > 0.0 && t < fl.extra) {
          let w = 1.0 - smoothstep(0.3, 1.0, q / radius);
          u += fl.dir.w * P.dt * w;
          if (u > mat.uMelt) {
            let outward = lateral / max(q, 1.0);
            acc += (outward * 0.6 - fl.dir.xyz) * fl.extra2 * w * min(u / mat.uVap, 1.5);
          }
        }
      }
      case 6u: { // spin up around axis dir through pos
        if (dl < radius) { acc += cross(fl.dir.xyz, rel) * fl.dir.w; }
      }
      case 9u: { // cut slab (continuous while the cut is being made)
        let sd = dot(rel, fl.dir.xyz);
        if (abs(sd) < radius && dl < fl.extra) {
          u += fl.dir.w * P.dt;
          v += fl.dir.xyz * sign(sd + 0.001) * fl.extra2 * P.dt;
        }
      }
      case 10u: { // supernova shell
        let inner = radius - fl.extra;
        if (dl < radius && dl > inner) {
          let w = (dl - inner) / fl.extra;
          let dir = rel / max(dl, 1.0);
          acc += dir * fl.dir.w * w;
          u += fl.extra2 * P.dt * w;
        }
      }
      case 11u: { // grab: matter near the cursor follows it
        if (dl < radius) {
          let w = 1.0 - smoothstep(0.4, 1.0, dl / radius);
          v = mix(v, fl.dir.xyz, clamp(w * fl.dir.w * P.dt, 0.0, 1.0));
        }
      }
      default: {}
    }
  }

  // XSPH smoothing keeps quiet matter from buzzing
  v += smoothing * 0.04;
  v += acc * P.dt;
  v *= P.damping;
  var xn = x + v * P.dt;
  u = max(0.0, u + du * P.dt);
  // radiative cooling of exposed matter, much faster when hotter
  let exposed = 1.0 - smoothstep(0.62, 0.95, ti.x);
  if (exposed > 0.0 && P.cooling > 0.0) {
    let r = u / 3.0e6;
    let loss = 200.0 * pow(r, 2.3) * exposed * P.cooling * P.dt;
    u = max(0.0, u - min(loss, u * 0.2));
  }

  // absorption by solid bodies and black holes that are not particles
  let na = frames[f].head.x;
  for (var k = 0u; k < na; k++) {
    let pr = frames[f].att[k * 2u];
    let gk = frames[f].att[k * 2u + 1u];
    if (gk.y > 1.5) { continue; }
    let rel = xn - pr.xyz;
    if (dot(rel, rel) < pr.w * pr.w) {
      let base = 24u + (f * ${MAX_ATTRACTORS}u + k) * 8u;
      let units = max(1u, u32(mi / P.massUnit));
      atomicAdd(&stats[base], units);
      let mom = v * (f32(units) / 100.0);
      atomicAdd(&stats[base + 1u], bitcast<u32>(i32(mom.x)));
      atomicAdd(&stats[base + 2u], bitcast<u32>(i32(mom.y)));
      atomicAdd(&stats[base + 3u], bitcast<u32>(i32(mom.z)));
      let dir = normalize(rel) * f32(units);
      atomicAdd(&stats[base + 4u], bitcast<u32>(i32(dir.x)));
      atomicAdd(&stats[base + 5u], bitcast<u32>(i32(dir.y)));
      atomicAdd(&stats[base + 6u], bitcast<u32>(i32(dir.z)));
      dead = true;
    }
  }

  let speed = length(v);
  if (speed > 3.0e6) { v *= 3.0e6 / speed; }
  posm[idx] = vec4f(xn, select(mi, 0.0, dead));
  velu[idx] = vec4f(v, u);
}

// One-shot fields: blasts, annihilation, cut pushes and frame re-basing.
@compute @workgroup_size(64)
fn impulse(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.count) { return; }
  var p = posm[i];
  if (p.w <= 0.0 || (info[i].x & ${ASLEEP}u) != 0u) { return; }
  var vu = velu[i];
  let f = frameOf(info[i].x);
  for (var k = 0u; k < P.nFields; k++) {
    let fl = fields[k];
    if (fl.frame != f) { continue; }
    let rel = p.xyz - fl.pos.xyz;
    let dl = length(rel);
    switch fl.kind {
      case 7u: { // explosion
        if (dl < fl.pos.w) {
          let w = 1.0 - dl / fl.pos.w;
          vu = vec4f(vu.xyz + rel / max(dl, 1.0) * fl.dir.w * sqrt(w), vu.w + fl.extra * w);
        }
      }
      case 8u: { // annihilation
        if (dl < fl.pos.w) {
          atomicAdd(&stats[2], max(1u, u32(p.w / P.massUnit)));
          p.w = 0.0;
        } else if (dl < fl.pos.w * 1.7) {
          let w = 1.0 - (dl / fl.pos.w - 1.0) / 0.7;
          vu = vec4f(vu.xyz + rel / dl * fl.dir.w * w, vu.w + fl.extra * w);
        }
      }
      case 9u: { // slice: push the two halves apart and char the faces
        let sd = dot(rel, fl.dir.xyz);
        if (dl < fl.extra) {
          let side = sign(sd + 0.001);
          vu = vec4f(vu.xyz + fl.dir.xyz * side * fl.dir.w, vu.w);
          if (abs(sd) < fl.pos.w) {
            vu.w += fl.extra2;
          }
        }
      }
      case 12u: { // re-base the frame origin
        p = vec4f(p.xyz - fl.pos.xyz, p.w);
        vu = vec4f(vu.xyz - fl.dir.xyz, vu.w);
      }
      case 14u: { // add rotation about an axis through pos
        if (dl < fl.pos.w) { vu = vec4f(vu.xyz + cross(fl.dir.xyz, rel), vu.w); }
      }
      case 13u: { // join another frame
        p = vec4f(p.xyz - fl.pos.xyz, p.w);
        vu = vec4f(vu.xyz - fl.dir.xyz, vu.w);
        info[i].x = (info[i].x & ~0x30000u) | (u32(fl.extra) << 16u);
      }
      default: {}
    }
  }
  posm[i] = p;
  velu[i] = vu;
}
`;

export const GRAVITY_WGSL = COMMON + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(4) var<storage, read_write> sPos: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> sAux: array<vec4u>;
@group(0) @binding(8) var<storage, read_write> cellCount: array<atomic<u32>>;
@group(0) @binding(11) var<storage, read_write> grav: array<vec4f>;
@group(0) @binding(12) var<storage, read_write> nodes: array<vec4f>;
@group(0) @binding(15) var<storage, read_write> stats: array<atomic<u32>>;

fn liveCount() -> u32 { return atomicLoad(&cellCount[TABLE]); }

// Monopole summaries of runs of consecutive sorted particles (spatially compact).
@compute @workgroup_size(64)
fn buildGroups(@builtin(global_invocation_id) gid: vec3u) {
  let g = gid.x;
  let live = liveCount();
  let first = g * GROUP;
  if (g >= P.maxGroups) { return; }
  var com = vec3f(0.0);
  var mass = 0.0;
  let last = min(first + GROUP, live);
  var frame = 99u;
  for (var s = first; s < last; s++) {
    let m = bitcast<f32>(sAux[s].w);
    let f = frameOf(sAux[s].y);
    if (frame == 99u) { frame = f; } else if (frame != f) { frame = 98u; }
    com += sPos[s].xyz * m;
    mass += m;
  }
  if (mass > 0.0) { com /= mass; }
  var rad = 0.0;
  for (var s = first; s < last; s++) { rad = max(rad, distance(sPos[s].xyz, com)); }
  nodes[g * 2u] = vec4f(com, mass);
  nodes[g * 2u + 1u] = vec4f(rad, f32(frame), 0.0, 0.0);
}

@compute @workgroup_size(64)
fn buildSupers(@builtin(global_invocation_id) gid: vec3u) {
  let k = gid.x;
  let groups = (liveCount() + GROUP - 1u) / GROUP;
  let first = k * SUPER;
  if (first >= P.maxGroups) { return; }
  var com = vec3f(0.0);
  var mass = 0.0;
  let last = min(first + SUPER, groups);
  var frame = 99u;
  for (var g = first; g < last; g++) {
    let n = nodes[g * 2u];
    let f = u32(nodes[g * 2u + 1u].y);
    if (frame == 99u) { frame = f; } else if (frame != f) { frame = 98u; }
    com += n.xyz * n.w;
    mass += n.w;
  }
  if (mass > 0.0) { com /= mass; }
  var rad = 0.0;
  for (var g = first; g < last; g++) { rad = max(rad, distance(nodes[g * 2u].xyz, com) + nodes[g * 2u + 1u].x); }
  let o = P.superOffset + k * 2u;
  nodes[o] = vec4f(com, mass);
  nodes[o + 1u] = vec4f(rad, f32(frame), 0.0, 0.0);
}

@compute @workgroup_size(64)
fn gravity(@builtin(global_invocation_id) gid: vec3u) {
  let s = gid.x;
  let live = liveCount();
  if (s >= live) { return; }
  let x = sPos[s].xyz;
  let h = sPos[s].w;
  let f = frameOf(sAux[s].y);
  let eps2 = 0.3 * h * h;
  let groups = (live + GROUP - 1u) / GROUP;
  let supers = (groups + SUPER - 1u) / SUPER;
  var a = vec3f(0.0);
  for (var k = 0u; k < supers; k++) {
    let o = P.superOffset + k * 2u;
    let n = nodes[o];
    let ext = nodes[o + 1u];
    let nf = u32(ext.y);
    if (nf != 98u && nf != f) { continue; }
    let d = n.xyz - x;
    let r2 = dot(d, d);
    if (nf == f && r2 > 3.2 * ext.x * ext.x && r2 > 0.0) {
      let inv = inverseSqrt(r2 + eps2);
      a += d * (n.w * inv * inv * inv);
      continue;
    }
    let g1 = min((k + 1u) * SUPER, groups);
    for (var g = k * SUPER; g < g1; g++) {
      let gn = nodes[g * 2u];
      let ge = nodes[g * 2u + 1u];
      let gf = u32(ge.y);
      if (gf != 98u && gf != f) { continue; }
      let gd = gn.xyz - x;
      let gr2 = dot(gd, gd);
      if (gf == f && gr2 > 3.2 * ge.x * ge.x && gr2 > 0.0) {
        let inv = inverseSqrt(gr2 + eps2);
        a += gd * (gn.w * inv * inv * inv);
        continue;
      }
      let e = min((g + 1u) * GROUP, live);
      for (var j = g * GROUP; j < e; j++) {
        if (frameOf(sAux[j].y) != f) { continue; }
        let dj = sPos[j].xyz - x;
        let inv = inverseSqrt(dot(dj, dj) + eps2);
        a += dj * (bitcast<f32>(sAux[j].w) * inv * inv * inv);
      }
    }
  }
  let g = a * P.G;
  grav[sAux[s].x] = vec4f(g, 0.0);
  // fixed-point sums so the net internal force (a tree artefact) can be removed
  let units = max(1u, u32(bitcast<f32>(sAux[s].w) / P.massUnit * 64.0 + 0.5));
  let mo = 3u + f * 4u;
  // sums wrap modulo 2^32, which is harmless because the true net force is small
  let q = clamp(round(g * (10.0 * f32(units))), vec3f(-2.0e8), vec3f(2.0e8));
  atomicAdd(&stats[mo], bitcast<u32>(i32(q.x)));
  atomicAdd(&stats[mo + 1u], bitcast<u32>(i32(q.y)));
  atomicAdd(&stats[mo + 2u], bitcast<u32>(i32(q.z)));
  atomicAdd(&stats[mo + 3u], units);
}

@compute @workgroup_size(1)
fn resetMomentum() {
  for (var k = 3u; k < 19u; k++) { atomicStore(&stats[k], 0u); }
}
`;

export const UTIL_WGSL = COMMON + /* wgsl */ `
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read_write> posm: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> velu: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> info: array<vec4u>;
@group(0) @binding(15) var<storage, read_write> stats: array<atomic<u32>>;
@group(0) @binding(19) var<storage, read_write> tmpPos: array<vec4f>;
@group(0) @binding(20) var<storage, read_write> tmpVel: array<vec4f>;
@group(0) @binding(21) var<storage, read_write> tmpInfo: array<vec4u>;
@group(0) @binding(22) var<storage, read_write> lookup: array<u32>;
@group(0) @binding(23) var<uniform> slotBase: array<vec4u, 16>;

@compute @workgroup_size(64)
fn compact(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.count || posm[i].w <= 0.0) { return; }
  let d = atomicAdd(&stats[1], 1u);
  tmpPos[d] = posm[i];
  tmpVel[d] = velu[i];
  tmpInfo[d] = info[i];
}

struct Rigid {
  q: vec4f,
  before: vec4f, // centre when put to sleep, w: first index
  to: vec4f,     // centre now, w: count
  vel: vec4f,    // w: frame
  omega: vec4f,
}
@group(0) @binding(24) var<uniform> wake: Rigid;

fn qrot(q: vec4f, v: vec3f) -> vec3f {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

// Puts a sleeping range back into the simulation where its remnant is now.
@compute @workgroup_size(64)
fn rigid(@builtin(global_invocation_id) gid: vec3u) {
  if (gid.x >= u32(wake.to.w)) { return; }
  let i = u32(wake.before.w) + gid.x;
  let p = posm[i];
  if (p.w <= 0.0 || (info[i].x & ${ASLEEP}u) == 0u) { return; }
  if (((info[i].x >> 25u) & 63u) != u32(wake.omega.w)) { return; }
  let r = qrot(wake.q, p.xyz - wake.before.xyz);
  posm[i] = vec4f(wake.to.xyz + r, p.w);
  velu[i] = vec4f(wake.vel.xyz + cross(wake.omega.xyz, r), velu[i].w);
  info[i].x = (info[i].x & ~(${ASLEEP}u | 0xfe000000u | 0x30000u)) | (u32(wake.vel.w) << 16u);
}

// template index -> current particle index (+1), per appearance slot
@compute @workgroup_size(64)
fn buildLookup(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= P.count || posm[i].w <= 0.0) { return; }
  let slot = (info[i].x >> 8u) & 255u;
  if (slot >= 64u) { return; }
  let base = slotBase[slot / 4u][slot % 4u];
  if (base == 0xffffffffu) { return; }
  lookup[base + info[i].y] = i + 1u;
}
`;
