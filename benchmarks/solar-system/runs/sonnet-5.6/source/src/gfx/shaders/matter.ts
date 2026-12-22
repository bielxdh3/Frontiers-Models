// Drawing simulated matter. A compute pass finds how each particle's
// neighbourhood has rotated and whether it has torn; the surface skin rides on the
// particles, and whatever the skin cannot cover is drawn as the particles
// themselves. One particle of the solver is one dot of the particle view.

import { COMMON } from './common';
import { PLANET_COMMON } from './planet';
import { ASLEEP } from '../../physics/sph.wgsl';
import { NEIGHBOURS } from '../../physics/binding';

export const POSES = 68;
/** Poses 0..63 belong to sleeping groups, 64.. to the live frames. */
export const FRAME_POSE = 64;
export const PIECE_BYTES = 96;
export const POSE_FLOATS = 16;
/** Bit of info.x: loose debris on an orbit of its own around a frozen body. */
export const DUST = 0x80000000;

const SHARED = /* wgsl */ `
const ASLEEP: u32 = ${ASLEEP}u;
const FRAME_POSE: u32 = ${FRAME_POSE}u;
const NEIGHBOURS: u32 = ${NEIGHBOURS}u;
const DUST: u32 = ${DUST}u;

struct Skin { q: vec4f, s: vec4f }   // rotation of the neighbourhood; s.x: strain

struct Piece {
  start: u32,
  count: u32,
  flags: u32,        // 1: has a surface skin; 2: follow frozen matter too
  colour: u32,       // body of origin, for the particle view
  radius: f32,       // metres at build time
  spacing: f32,      // particle spacing in radii
  warm: f32,         // kelvin per J/kg of heating: one over the heat capacity
  inner: f32,        // core temperature it started with, K; negative: a gas world
  centre: vec4f,     // lighting reference, camera relative; w: its drawn radius
  core: vec4f,
  mantle: vec4f,
  clip: vec4f,       // X-ray plane normal; w: 0 off, 1 layers, 2 temperature
}

fn poseIndex(x: u32) -> u32 {
  if ((x & ASLEEP) != 0u) { return (x >> 25u) & 63u; }
  return FRAME_POSE + ((x >> 16u) & 3u);
}
`;

export const SKIN_WGSL = COMMON + SHARED + /* wgsl */ `
@group(0) @binding(0) var<storage, read> posm: array<vec4f>;
@group(0) @binding(1) var<storage, read> pinfo: array<vec4u>;
@group(0) @binding(2) var<storage, read> rest: array<vec4f>;
@group(0) @binding(3) var<storage, read> nbr: array<u32>;
@group(0) @binding(4) var<storage, read_write> skin: array<Skin>;
@group(0) @binding(5) var<uniform> piece: Piece;

@compute @workgroup_size(64)
fn follow(@builtin(global_invocation_id) gid: vec3u) {
  if (gid.x >= piece.count) { return; }
  let i = piece.start + gid.x;
  let pi = posm[i];
  if (pi.w <= 0.0) { skin[i].s = vec4f(9.0, 0.0, 0.0, 0.0); return; }
  let frame = poseIndex(pinfo[i].x);
  // frozen matter keeps the shape it was frozen with (a replay works it out again)
  if (frame < FRAME_POSE && (piece.flags & 2u) == 0u) { return; }
  let R = piece.radius;
  let Xi = rest[i].xyz * R;
  var A = mat3x3f();
  var strain = 0.0;
  for (var k = 0u; k < NEIGHBOURS; k++) {
    let j = nbr[i * NEIGHBOURS + k];
    let pj = posm[j];
    if (pj.w <= 0.0 || poseIndex(pinfo[j].x) != frame) { strain += 2.0; continue; }
    let dx = pj.xyz - pi.xyz;
    let dX = rest[j].xyz * R - Xi;
    A[0] += dx * dX.x;
    A[1] += dx * dX.y;
    A[2] += dx * dX.z;
    strain += min(abs(length(dx) - length(dX)) / (piece.spacing * R), 2.0);
  }
  strain /= f32(NEIGHBOURS);
  // the rotation part of the deformation, refined from last frame's answer
  var q = skin[i].q;
  if (dot(q, q) < 0.5) { q = vec4f(0.0, 0.0, 0.0, 1.0); }
  for (var it = 0; it < 4; it++) {
    let c0 = qrot(q, vec3f(1.0, 0.0, 0.0));
    let c1 = qrot(q, vec3f(0.0, 1.0, 0.0));
    let c2 = qrot(q, vec3f(0.0, 0.0, 1.0));
    let den = abs(dot(c0, A[0]) + dot(c1, A[1]) + dot(c2, A[2])) + 1.0;
    let w = (cross(c0, A[0]) + cross(c1, A[1]) + cross(c2, A[2])) / den;
    let angle = min(length(w), 1.0);
    if (angle < 1e-6) { break; }
    q = normalize(qmul(vec4f(w / length(w) * sin(angle * 0.5), cos(angle * 0.5)), q));
  }
  skin[i] = Skin(q, vec4f(strain, 0.0, 0.0, 0.0));
}
`;

const DRAW_BINDINGS = /* wgsl */ `
// t.w: display scale; pivot.w: share of heat left; extra: seconds since freeze, GM of the body
struct Pose { q: vec4f, t: vec4f, pivot: vec4f, extra: vec4f }
@group(2) @binding(0) var<storage, read> posm: array<vec4f>;
@group(2) @binding(1) var<storage, read> velu: array<vec4f>;
@group(2) @binding(2) var<storage, read> pinfo: array<vec4u>;
@group(2) @binding(3) var<storage, read> rest: array<vec4f>;     // xyz: rest position in radii; w: 1 surface, 2 core
@group(2) @binding(4) var<storage, read> skin: array<Skin>;
@group(2) @binding(5) var<uniform> poses: array<Pose, ${POSES}>;
@group(2) @binding(6) var<uniform> piece: Piece;

fn kelvin(u: f32, left: f32) -> f32 { return 290.0 + u * piece.warm * left; }

// The warmth a particle started with, from the depth it sits at rest (a textbook
// geotherm). The solver only tracks heating on top of it, so it exerts no pressure.
fn geotherm(i: u32) -> f32 {
  let d = clamp(1.0 - length(rest[i].xyz), 0.0, 1.0);
  let share = 0.3 * smoothstep(0.0, 0.07, d) + 0.4 * smoothstep(0.07, 0.45, d) + 0.3 * smoothstep(0.45, 1.0, d);
  return 290.0 + (abs(piece.inner) - 290.0) * share;
}
// what deep matter glows with once it is laid bare; it cools like the rest
fn bared(i: u32) -> f32 {
  if (piece.inner < 0.0) { return 0.0; }
  return max(geotherm(i) - 1300.0, 0.0) * 0.42;
}
`;

/** The surface skin of a struck body, lit and textured by the planet shader. */
export const SKIN_DRAW_WGSL = PLANET_COMMON + SHARED + DRAW_BINDINGS + /* wgsl */ `
@vertex fn vs(@location(0) dir: vec3f, @location(1) ids: vec4u, @location(2) w: vec4f) -> V {
  let p = restPoint(dir);
  var ys: array<vec3f, 4>;
  var pos = vec3f(0.0);
  var turn = vec4f(0.0);
  var first = vec4f(0.0, 0.0, 0.0, 1.0);
  var heat = 0.0;
  var strain = 0.0;
  var scale = 1.0;
  var dead = false;
  for (var k = 0u; k < 4u; k++) {
    let i = piece.start + ids[k];
    let m = posm[i];
    let info = pinfo[i].x;
    let pose = poses[poseIndex(info)];
    let s = pose.t.w;
    let centre = pose.t.xyz + s * qrot(pose.q, m.xyz - pose.pivot.xyz);
    let q = qmul(pose.q, skin[i].q);
    ys[k] = centre + s * piece.radius * qrot(q, p - rest[i].xyz);
    if ((m.w <= 0.0 || (info & DUST) != 0u) && w[k] > 0.05) { dead = true; }
    pos += w[k] * ys[k];
    if (k == 0u) { first = q; }
    turn += w[k] * select(q, -q, dot(q, first) < 0.0);
    heat += w[k] * (kelvin(velu[i].w, pose.pivot.w) + bared(i) * pose.pivot.w);
    strain += w[k] * skin[i].s.x;
    if (k == 0u) { scale = s; }
  }
  // the skin tears where the matter under it has moved apart
  var spread = 0.0;
  for (var k = 0u; k < 4u; k++) {
    if (w[k] > 0.04) { spread = max(spread, distance(ys[k], pos)); }
  }
  var o: V;
  o.pos = C.viewProj * vec4f(pos, 1.0);
  o.obj = (pos - piece.centre.xyz) / piece.centre.w;
  o.cut = select(-1.0, dot(o.obj, piece.clip.xyz), piece.clip.w > 0.5);
  o.dir = dir;
  o.rot = normalize(turn);
  o.heat = heat;
  // broken matter is drawn by what lies under the skin instead
  // gas has no crust to crack: it only opens where the matter has truly parted
  let gas = piece.inner < 0.0;
  let torn = max(spread / (scale * piece.radius * piece.spacing * select(0.9, 3.2, gas)), strain / select(0.42, 2.0, gas));
  o.tear = select(torn, 9.0, dead);
  return o;
}
`;

/** Grains drawn around each loose particle. */
export const GRAINS = 8;

const GRAIN_COMMON = COMMON + SHARED + /* wgsl */ `
const GRAINS: u32 = ${GRAINS}u;
struct BodyU {
  model: mat4x4f,
  axisX: vec4f,
  axisY: vec4f,
  axisZ: vec4f,
  sunDir: vec4f,
}
@group(0) @binding(0) var<uniform> C: Camera;
@group(0) @binding(1) var samp: sampler;
@group(1) @binding(0) var<uniform> B: BodyU;
@group(1) @binding(1) var texAlbedo: texture_2d<f32>;
` + DRAW_BINDINGS + /* wgsl */ `
@group(2) @binding(7) var<storage, read> dens: array<vec4f>;
@group(2) @binding(8) var<storage, read> dust: array<vec4f>;    // two per particle: orbit of loose debris

// matter flung thin has expanded, and expanding cools it: applied to the
// temperature it is drawn with, after the cap on how hot it may look
fn thinned(heat: f32, cap: f32, dense: f32) -> f32 {
  return min(heat, cap) * mix(0.52, 1.0, smoothstep(0.01, 0.55, dense));
}

fn uvOf(d: vec3f) -> vec2f {
  return vec2f(atan2(d.y, d.x) / TAU + 0.5, acos(clamp(d.z, -1.0, 1.0)) / PI);
}

// Position of an elliptical orbit: a*(cos E - e) along P, b*sin E along Q.
fn orbit(i: u32, time: f32, gm: f32) -> vec3f {
  let A = dust[2u * i];        // P * a, eccentricity
  let Bq = dust[2u * i + 1u];  // Q * b, mean anomaly at freeze
  if (A.w < 0.0) { return A.xyz + Bq.xyz * time; }   // gone for good
  let a = length(A.xyz);
  let n = sqrt(gm / a) / a;
  let e = A.w;
  let M = fract((Bq.w + n * time) / TAU) * TAU;
  var E = M + e * sin(M);
  for (var k = 0; k < 6; k++) { E -= (E - e * sin(E) - M) / (1.0 - e * cos(E)); }
  return A.xyz * (cos(E) - e) + Bq.xyz * sin(E);
}

struct State {
  ok: bool,
  at: vec3f,         // drawn position, camera relative
  unit: f32,         // drawn particle spacing
  strain: f32,
  dense: f32,        // density over rest density
  surface: bool,
  dust: bool,
  heat: f32,
  colour: vec3f,
}

fn state(i: u32) -> State {
  var st: State;
  let m = posm[i];
  if (m.w <= 0.0) { return st; }
  let info = pinfo[i].x;
  let pose = poses[poseIndex(info)];
  let r = rest[i];
  let flags = u32(r.w + 0.5);
  let s = pose.t.w;
  st.dust = (info & DUST) != 0u;
  if (st.dust) {
    let x = orbit(i, pose.extra.x, pose.extra.y);
    // orbits that dive into the body have landed
    if (length(x) < pose.extra.z) { return st; }
    st.at = pose.t.xyz + s * x;
  } else {
    st.at = pose.t.xyz + s * qrot(pose.q, m.xyz - pose.pivot.xyz);
  }
  st.ok = true;
  st.unit = piece.spacing * piece.radius * s;
  st.strain = skin[i].s.x;
  st.dense = dens[i].x;
  // gas flows: shearing against its first neighbours as it turns breaks nothing,
  // and its open surface always reads thin. Only matter truly flung counts.
  if (piece.inner < 0.0) {
    st.strain *= 0.4;
    st.dense = mix(st.dense, 1.0, smoothstep(0.35, 0.55, st.dense));
  }
  st.surface = (flags & 1u) != 0u;
  let h = hash31(vec3f(f32(i) * 0.37, 1.7, 4.1));
  st.heat = (kelvin(velu[i].w, pose.pivot.w) + bared(i) * pose.pivot.w) * (0.95 + 0.1 * hash31(vec3f(f32(i), 3.1, 0.7)));
  var colour: vec3f;
  let deep = select(piece.mantle.rgb, piece.core.rgb, (flags & 2u) != 0u);
  // a gas world is the same stuff all the way down: its torn insides keep its colours
  let gas = piece.inner < 0.0;
  if (st.surface || gas) {
    colour = textureSampleLevel(texAlbedo, samp, uvOf(normalize(r.xyz)), 2.0).rgb;
    // the oceans and soils are a thin veneer: broken crust shows the rock under it
    colour = mix(colour, piece.mantle.rgb, smoothstep(0.25, 0.8, st.strain));
  } else {
    colour = deep;
  }
  // struck rock is scorched: water and soil colours are gone before it glows
  let scorch = select(smoothstep(500.0, 950.0, st.heat), 0.0, gas);
  colour = mix(colour, vec3f(0.16, 0.12, 0.1) * (0.5 + 1.2 * dot(colour, vec3f(0.3, 0.5, 0.2))), scorch * 0.85);
  // each grain a slightly different shade of rock
  st.colour = colour * (0.88 + 0.24 * h);
  return st;
}
`;

/** Dense, broken matter: spheres whose depth is smoothed into one surface. */
export const FLUID_WGSL = GRAIN_COMMON + /* wgsl */ `
struct V {
  @builtin(position) pos: vec4f,
  @location(0) at: vec3f,
  @location(1) @interpolate(flat) centre: vec3f,
  @location(2) @interpolate(flat) radius: f32,
  @location(3) @interpolate(flat) colour: vec3f,
  @location(4) @interpolate(flat) heat: f32,
  @location(5) @interpolate(flat) restAt: vec3f,   // rest position in particle spacings
  @location(6) @interpolate(flat) unturn: vec4f,
  @location(7) @interpolate(flat) smoothness: f32,   // gas has no grit
  @location(8) @interpolate(flat) sink: f32,         // pushed back along the ray
};

@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let i = piece.start + ii;
  let st = state(i);
  var o: V;
  o.pos = vec4f(0.0, 0.0, -1.0, 1.0);
  if (!st.ok || st.dust || st.dense < 0.52) { return o; }
  if (piece.clip.w > 0.5 && dot(st.at - piece.centre.xyz, piece.clip.xyz) > -0.7 * st.unit) { return o; }
  var radius = st.unit * 0.95;
  // the layer right under the crust: hidden by it while it is whole, and the
  // floor seen through it where it has torn
  let floorLayer = !st.surface && (piece.flags & 1u) != 0u && st.strain < 0.35 && 1.0 - length(rest[i].xyz) < 2.8 * piece.spacing;
  if (st.surface && (piece.flags & 1u) != 0u) {
    // the skin tears at 0.42: below that the particle stays under it
    if (st.strain < 0.4) { return o; }
    radius = st.unit * mix(0.55, 1.02, smoothstep(0.4, 0.8, st.strain));
  } else if (floorLayer) {
    // no wider than the particle's own depth, and set back a little: it must
    // never poke through while the skin above it is whole
    let below = (1.0 - length(rest[i].xyz)) / piece.spacing * st.unit;
    radius = clamp(below - 0.15 * st.unit, 0.25 * st.unit, 0.95 * st.unit);
    o.sink = 0.5 * st.unit;
  } else if ((piece.flags & 1u) != 0u) {
    if (st.strain < 0.35 && st.dense > 0.86) { return o; }
    // matter just under an intact skin stays small enough not to poke through
    radius = st.unit * mix(0.55, 0.95, smoothstep(0.35, 0.65, max(st.strain, (0.86 - st.dense) * 2.0)));
  }
  // thin streams stay thin, and a handful of strays does not swell into beads
  if (!floorLayer) { radius *= mix(0.5, 1.0, smoothstep(0.55, 0.95, st.dense)); }
  let corner = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  let at = st.at + (C.right.xyz * corner.x + C.up.xyz * corner.y) * radius * 1.15;
  o.pos = C.viewProj * vec4f(at, 1.0);
  o.at = at;
  o.centre = st.at;
  o.radius = radius;
  o.colour = st.colour;
  if (floorLayer) {
    // fresh rock from below is dark, and darker still where the Sun is below the
    // horizon: a small patch has no reliable surface normal of its own
    let day = dot(normalize(st.at - piece.centre.xyz), normalize(C.sun.xyz - piece.centre.xyz));
    o.colour *= 0.45 * mix(select(1.0, 0.04, C.glow.w > 0.5), 1.0, smoothstep(-0.05, 0.3, day));
  }
  o.heat = st.heat;
  o.restAt = rest[i].xyz / piece.spacing;
  o.smoothness = select(0.0, 0.85, piece.inner < 0.0);
  let q = qmul(poses[poseIndex(pinfo[i].x)].q, skin[i].q);
  o.unturn = vec4f(-q.xyz, q.w);
  return o;
}

struct Out {
  @location(0) depth: vec4f,     // distance along the ray, sphere radius, mottling
  @location(1) colour: vec4f,    // rock colour, kelvin
  @builtin(frag_depth) z: f32,
};

@fragment fn fs(in: V) -> Out {
  let ray = normalize(in.at);
  let b = dot(ray, in.centre);
  let h = b * b - dot(in.centre, in.centre) + in.radius * in.radius;
  if (h < 0.0) { discard; }
  let t = b - sqrt(h);
  // mottling that moves and turns with the matter, finer than the particles
  let at = in.restAt + qrot(in.unturn, (ray * t - in.centre) / in.radius) * 0.9;
  // broad rafts of crust and melt over a few particles, with finer grit on top
  let broad = smoothstep(0.3, 0.7, noise3(in.restAt * 0.23 + vec3f(3.1)));
  let grit = noise3(at * 2.1) * 0.62 + noise3(at * 4.9) * 0.38;
  let k = mix(clamp(0.45 * broad + 0.55 * grit + (grit - 0.5) * 0.3, 0.0, 1.0), 0.5, in.smoothness);
  var o: Out;
  o.depth = vec4f(t + in.sink, in.radius, k, 0.0);
  o.colour = vec4f(in.colour, in.heat);
  let clip = C.viewProj * vec4f(ray * (t + in.sink), 1.0);
  o.z = clip.z / clip.w;
  return o;
}
`;

/** Loose matter: fine grains riding on each particle. */
export const GRAINS_WGSL = GRAIN_COMMON + /* wgsl */ `
struct V {
  @builtin(position) pos: vec4f,
  @location(0) at: vec3f,
  @location(1) @interpolate(flat) centre: vec3f,
  @location(2) @interpolate(flat) radius: f32,
  @location(3) @interpolate(flat) colour: vec3f,
  @location(4) @interpolate(flat) heat: f32,
  @location(5) @interpolate(flat) seed: f32,
};

@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let i = piece.start + ii / GRAINS;
  let sub = ii % GRAINS;
  let st = state(i);
  var o: V;
  o.pos = vec4f(0.0, 0.0, -1.0, 1.0);
  if (!st.ok) { return o; }
  // the X-ray takes away what lies this side of its plane, stones reaching past it too
  if (piece.clip.w > 0.5 && dot(st.at - piece.centre.xyz, piece.clip.xyz) > -st.unit) { return o; }
  // an undisturbed crust, and what lies right under it, looks thin to the solver
  // but is whole under the skin: no stones there
  // (a settled body still jitters: strain below these is noise, not damage)
  let calm = select(0.35, 0.4, st.surface);
  if (!st.dust && (piece.flags & 1u) != 0u && st.strain < calm && st.dense > 0.3) { return o; }
  let loose = st.dense < 0.64 || st.dust;
  // glowing broken matter throws sparks even while it holds together
  let sparks = !loose && st.heat > 2600.0 && st.strain > 0.45 && sub == 1u;
  if (!loose && !sparks) { return o; }
  let h = vec3f(hash31(vec3f(f32(i), f32(sub), 1.0)), hash31(vec3f(f32(i), f32(sub), 2.0)), hash31(vec3f(f32(i), f32(sub), 3.0)));
  let r = hash31(vec3f(f32(sub), f32(i), 7.0));
  // many small stones and a few boulders
  var radius = st.unit * select(0.05 + 0.1 * r * r, 0.15 + 0.2 * r * r * r, sub == 0u);
  // the boulder strays too: particles hardly moved would read as a grid of beads
  var centre = st.at + (h - 0.5) * st.unit * select(2.3, 1.1, sub == 0u);
  if (sparks) {
    radius = st.unit * (0.05 + 0.06 * r);
    centre = st.at + (h - 0.5) * st.unit * 2.6;
  }
  // a grain never shrinks below a pixel, so distant debris stays visible, and
  // one passing close to the camera does not swell into a disc
  let pixel = length(centre) * C.misc.z;
  radius = clamp(radius, pixel * select(0.42, 0.75, sub == 0u), pixel * select(3.5, 8.0, sub == 0u));
  let corner = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  let at = centre + (C.right.xyz * corner.x + C.up.xyz * corner.y) * radius * 1.45;
  o.pos = C.viewProj * vec4f(at, 1.0);
  o.at = at;
  o.centre = centre;
  o.radius = radius;
  o.colour = st.colour * (0.65 + 0.6 * h.x);
  // fragments cool unevenly: some are still bright, others have crusted over
  o.heat = thinned(st.heat, 2600.0, st.dense) * (0.45 + 0.65 * h.y);
  o.seed = h.z * 40.0;
  return o;
}

struct Out {
  @location(0) colour: vec4f,
  @builtin(frag_depth) depth: f32,
};

@fragment fn fs(in: V) -> Out {
  let ray = normalize(in.at);
  let b = dot(ray, in.centre);
  let off = ray * b - in.centre;
  let q = length(off) / in.radius;
  // a ragged outline: broken rock, not beads
  let side = off / max(length(off), 1e-3);
  let outline = 0.6 + 0.8 * noise3(side * 2.2 + vec3f(in.seed));
  if (q > outline) { discard; }
  let size = in.radius * outline;
  let hit = ray * (b - sqrt(max(size * size - dot(off, off), 0.0)));
  var n = (hit - in.centre) / size;
  let face = floor(n * 2.1 + vec3f(in.seed));
  let tilt = vec3f(hash31(face), hash31(face + 3.1), hash31(face + 7.7));
  n = normalize(n + (tilt - 0.5) * 1.1);
  var colour: vec3f;
  if (C.glow.w > 0.5) {
    colour = in.colour * C.sunColor.rgb * max(dot(n, normalize(C.sun.xyz - hit)), 0.0);
  } else {
    colour = in.colour * 0.35 * (0.6 + 0.4 * dot(n, -ray));
  }
  colour += in.colour * (0.012 + 0.05 * max(dot(n, -ray), 0.0));
  if (in.heat > 650.0) {
    colour *= 1.0 - 0.7 * smoothstep(1100.0, 2400.0, in.heat);
    // dark crust on some faces, incandescent cracks on others
    colour += heatColor(min(in.heat, 2600.0)) * (0.16 + 0.62 * tilt.x * tilt.x + 0.16 * max(dot(n, -ray), 0.0));
  }
  var o: Out;
  o.colour = vec4f(colour, 1.0);
  let clip = C.viewProj * vec4f(hit, 1.0);
  o.depth = clip.z / clip.w;
  return o;
}
`;

/**
 * Rock hot and thin enough to have turned to vapour: one glowing puff per
 * particle, its light spread over the puff so none is made up. Vapour is partly
 * opaque, so it dims what lies behind it (added light alone turns pink over the
 * blue day side).
 */
export const VAPOUR_WGSL = GRAIN_COMMON + /* wgsl */ `
struct V {
  @builtin(position) pos: vec4f,
  @location(0) q: vec2f,
  @location(1) @interpolate(flat) light: vec3f,
  @location(2) @interpolate(flat) opacity: f32,
};

@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let i = piece.start + ii;
  let st = state(i);
  var o: V;
  o.pos = vec4f(0.0, 0.0, -1.0, 1.0);
  if (!st.ok || st.heat < 1600.0 || (!st.dust && st.dense > 0.6)) { return o; }
  // an intact skin covers what lies under it
  if (!st.dust && (piece.flags & 1u) != 0u && st.strain < 0.4 && st.dense > 0.3) { return o; }
  if (piece.clip.w > 0.5 && dot(st.at - piece.centre.xyz, piece.clip.xyz) > -st.unit) { return o; }
  let vapour = smoothstep(1600.0, 3000.0, st.heat) * smoothstep(0.6, 0.35, st.dense);
  if (vapour < 0.02) { return o; }
  let grow = clamp(pow(0.6 / max(st.dense, 0.003), 1.0 / 2.0), 1.0, 3.0);
  let far = length(st.at);
  // flung parcels and small clumps glow as their own grains: only a real cloud
  // of vapour shines, or every clump would be a soft ball of light
  let company = smoothstep(0.22, 0.48, st.dense);
  // a puff never fills the screen when the camera is inside the cloud
  let size = max(min(st.unit * 1.7 * grow * mix(0.45, 1.0, company), far * 0.05), far * C.misc.z * 1.5);
  let jitter = 0.88 + 0.24 * hash31(vec3f(f32(i), 5.3, 2.9));
  // vapour is see-through, so its whole volume shines, not only a skin
  let spread = min(st.unit * st.unit / (size * size), 1.0);
  o.light = heatColor(max(thinned(st.heat, 2500.0, st.dense), 1750.0) * jitter) * (0.42 * vapour * company * spread);
  o.opacity = 0.4 * vapour * company * spread;
  let corner = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  o.pos = C.viewProj * vec4f(st.at + (C.right.xyz * corner.x + C.up.xyz * corner.y) * size, 1.0);
  o.q = corner;
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let r2 = dot(in.q, in.q);
  if (r2 > 1.0) { discard; }
  let f = exp(-4.0 * r2) - 0.0183;
  return vec4f(in.light * f, in.opacity * f);
}
`;

/** Smooths the dense matter's depth and colour, keeping separate layers apart. */
export const SMOOTH_WGSL = COMMON + /* wgsl */ `
override AXIS: u32 = 0u;
@group(0) @binding(0) var<uniform> C: Camera;
@group(0) @binding(1) var depthIn: texture_2d<f32>;
@group(0) @binding(2) var colourIn: texture_2d<f32>;
@group(0) @binding(3) var depthOut: texture_storage_2d<rgba32float, write>;
@group(0) @binding(4) var colourOut: texture_storage_2d<rgba16float, write>;

@compute @workgroup_size(8, 8)
fn smooth_(@builtin(global_invocation_id) id: vec3u) {
  let size = vec2i(textureDimensions(depthIn));
  let p = vec2i(id.xy);
  if (p.x >= size.x || p.y >= size.y) { return; }
  let c = textureLoad(depthIn, p, 0);
  if (c.x <= 0.0) {
    textureStore(depthOut, p, vec4f(0.0));
    textureStore(colourOut, p, vec4f(0.0));
    return;
  }
  let pixels = clamp(c.y / (c.x * C.misc.z), 1.0, 16.0);
  let reach = i32(pixels * 1.1 + 1.0);
  let dir = select(vec2i(1, 0), vec2i(0, 1), AXIS == 1u);
  let range = c.y * 1.6;
  var sumD = c.x;
  var weight = 1.0;
  var sumC = textureLoad(colourIn, p, 0);
  var near = 1.0;
  let tint = max(2, (reach * 2) / 3);
  for (var k = 1; k <= reach; k++) {
    let g = exp(-2.5 * f32(k * k) / f32(reach * reach));
    for (var side = -1; side <= 1; side += 2) {
      let q = p + dir * (k * side);
      if (q.x < 0 || q.y < 0 || q.x >= size.x || q.y >= size.y) { continue; }
      let n = textureLoad(depthIn, q, 0);
      if (n.x <= 0.0) { continue; }
      let dz = (n.x - c.x) / range;
      if (abs(dz) > 1.0) { continue; }
      let w = g * (1.0 - dz * dz);
      sumD += n.x * w;
      weight += w;
      if (k <= tint) {
        sumC += textureLoad(colourIn, q, 0) * w;
        near += w;
      }
    }
  }
  // the mottling stays sharp
  textureStore(depthOut, p, vec4f(sumD / weight, c.y, c.z, 0.0));
  textureStore(colourOut, p, sumC / near);
}
`;

/** Lights the smoothed surface and places it into the scene at its true depth. */
export const SURFACE_WGSL = COMMON + /* wgsl */ `
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var depthIn: texture_2d<f32>;
@group(1) @binding(1) var colourIn: texture_2d<f32>;

@vertex fn vs(@builtin(vertex_index) vi: u32) -> @builtin(position) vec4f {
  return vec4f(f32((vi << 1u) & 2u) * 2.0 - 1.0, f32(vi & 2u) * 2.0 - 1.0, 0.0, 1.0);
}

fn rayOf(p: vec2i) -> vec3f {
  let uv = (vec2f(p) + 0.5) * C.viewport.zw;
  let ndc = vec2f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
  return normalize(C.fwd.xyz + C.right.xyz * ndc.x * C.right.w + C.up.xyz * ndc.y * C.up.w);
}

// the neighbour on whichever side continues the same surface
fn slope(p: vec2i, step_: vec2i, at: vec3f, t: f32) -> vec3f {
  let a = textureLoad(depthIn, p + step_, 0).x;
  let b = textureLoad(depthIn, p - step_, 0).x;
  let useA = a > 0.0 && (b <= 0.0 || abs(a - t) < abs(b - t));
  if (useA) { return rayOf(p + step_) * a - at; }
  if (b > 0.0) { return at - rayOf(p - step_) * b; }
  return vec3f(0.0);
}

struct Out {
  @location(0) colour: vec4f,
  @builtin(frag_depth) z: f32,
};

@fragment fn fs(@builtin(position) pos: vec4f) -> Out {
  let p = vec2i(pos.xy);
  let d = textureLoad(depthIn, p, 0);
  if (d.x <= 0.0) { discard; }
  let ray = rayOf(p);
  let at = ray * d.x;
  var n = cross(slope(p, vec2i(1, 0), at, d.x), slope(p, vec2i(0, 1), at, d.x));
  if (dot(n, n) > 0.0) { n = normalize(n); } else { n = -ray; }
  if (dot(n, ray) > 0.0) { n = -n; }
  var c = textureLoad(colourIn, p, 0);
  // hot rock is mottled: capped first so that the crust and its cracks stay apart
  c = vec4f(c.rgb * (0.5 + d.z), min(c.a, 2100.0) * (0.55 + 0.75 * d.z));
  let facing = max(dot(n, -ray), 0.0);
  var colour: vec3f;
  if (C.glow.w > 0.5) {
    let l = normalize(C.sun.xyz - at);
    colour = c.rgb * C.sunColor.rgb * (max(dot(n, l), 0.0) * 0.95 + 0.012);
  } else {
    colour = c.rgb * 0.35 * (0.45 + 0.55 * facing);
  }
  if (c.a > 650.0) {
    let molten = smoothstep(1100.0, 2400.0, c.a);
    colour *= 1.0 - 0.75 * molten;
    colour += heatColor(min(c.a, 2150.0)) * (0.22 + 0.3 * facing);
  }
  var o: Out;
  o.colour = vec4f(colour, 1.0);
  let clip = C.viewProj * vec4f(at, 1.0);
  o.z = clip.z / clip.w;
  return o;
}
`;

/** The X-ray's cut face: the particles the plane passes through, by layer or temperature. */
export const SECTION_WGSL = GRAIN_COMMON + /* wgsl */ `
struct V {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(1) at: vec3f,
  @location(2) @interpolate(flat) colour: vec3f,
  @location(3) @interpolate(flat) rank: f32,
};

// a scale that reads at a glance: cold blue, then red, orange, yellow, white
fn thermal(t: f32) -> vec3f {
  let x = clamp((t - 280.0) / 4200.0, 0.0, 1.0);
  var c = mix(vec3f(0.03, 0.06, 0.16), vec3f(0.12, 0.2, 0.62), smoothstep(0.0, 0.08, x));
  c = mix(c, vec3f(0.62, 0.08, 0.32), smoothstep(0.08, 0.22, x));
  c = mix(c, vec3f(1.0, 0.22, 0.03), smoothstep(0.22, 0.42, x));
  c = mix(c, vec3f(1.6, 0.85, 0.1), smoothstep(0.42, 0.66, x));
  return mix(c, vec3f(2.2, 2.0, 1.6), smoothstep(0.66, 1.0, x));
}

@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let i = piece.start + ii;
  var o: V;
  o.pos = vec4f(0.0, 0.0, -1.0, 1.0);
  if (piece.clip.w < 0.5) { return o; }
  let st = state(i);
  if (!st.ok || st.dust) { return o; }
  let n = normalize(piece.clip.xyz);
  let sd = dot(st.at - piece.centre.xyz, n);
  let reach = st.unit * 1.25;
  if (abs(sd) > reach) { return o; }
  let flags = u32(rest[i].w + 0.5);
  let core = (flags & 2u) != 0u;
  // heating in the solver, on top of the warmth it started with
  let pose = poses[poseIndex(pinfo[i].x)];
  let heated = kelvin(velu[i].w, pose.pivot.w);
  var colour: vec3f;
  if (piece.clip.w > 1.5) {
    colour = thermal(geotherm(i) + heated - 290.0);
  } else {
    // layers: metal core, rocky or icy mantle, thin crust on top
    // rocky mantles in deep red, icy ones pale blue, metal cores gold
    let icy = smoothstep(0.02, 0.12, piece.mantle.b - piece.mantle.r);
    let mantle = mix(mix(piece.mantle.rgb, vec3f(0.42, 0.075, 0.035), 0.72), piece.mantle.rgb * 1.4, icy);
    colour = select(mantle, vec3f(1.25, 0.6, 0.11), core);
    if (st.surface) { colour = st.colour * 1.25; }
    if (heated > 1400.0) { colour += heatColor(min(heated, 3200.0)) * 0.45; }
    colour *= 0.86 + 0.28 * hash31(vec3f(f32(i), 2.0, 5.0));
  }
  let a = normalize(cross(n, select(vec3f(0.0, 0.0, 1.0), vec3f(1.0, 0.0, 0.0), abs(n.z) > 0.9)));
  let b = cross(n, a);
  let corner = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  let at = st.at - n * sd + (a * corner.x + b * corner.y) * st.unit * 0.92;
  o.pos = C.viewProj * vec4f(at, 1.0);
  o.uv = corner;
  o.at = at;
  o.colour = colour;
  o.rank = 1.0 - abs(sd) / reach;
  return o;
}

struct Out { @location(0) colour: vec4f, @builtin(frag_depth) depth: f32 };

@fragment fn fs(in: V) -> Out {
  if (dot(in.uv, in.uv) > 1.0) { discard; }
  var o: Out;
  o.colour = vec4f(in.colour, 1.0);
  let clip = C.viewProj * vec4f(in.at, 1.0);
  // the particle nearest the plane wins where discs overlap
  o.depth = clip.z / clip.w * (1.0 + 0.0004 * in.rank);
  return o;
}
`;

/** The particle view: one dot per solver particle, coloured by the body it came from. */
export const DOTS_WGSL = GRAIN_COMMON + /* wgsl */ `
struct V {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(1) @interpolate(flat) colour: vec3f,
};

fn palette(uid: u32) -> vec3f {
  var hues = array<vec3f, 8>(
    vec3f(0.33, 0.72, 1.0), vec3f(1.0, 0.55, 0.22), vec3f(0.45, 0.92, 0.6), vec3f(0.96, 0.4, 0.62),
    vec3f(0.99, 0.84, 0.35), vec3f(0.68, 0.55, 1.0), vec3f(0.35, 0.93, 0.93), vec3f(0.92, 0.92, 0.92));
  return hues[uid % 8u];
}

@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let i = piece.start + ii;
  var o: V;
  let m = posm[i];
  if (m.w <= 0.0) {
    o.pos = vec4f(0.0, 0.0, -1.0, 1.0);
    return o;
  }
  let info = pinfo[i];
  let pose = poses[poseIndex(info.x)];
  var centre = pose.t.xyz + pose.t.w * qrot(pose.q, m.xyz - pose.pivot.xyz);
  if ((info.x & DUST) != 0u) { centre = pose.t.xyz + pose.t.w * orbit(i, pose.extra.x, pose.extra.y); }
  let corner = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  let clip = C.viewProj * vec4f(centre, 1.0);
  o.pos = clip + vec4f(corner * C.viewport.zw * 2.4 * clip.w, 0.0, 0.0);
  o.uv = corner;
  o.colour = palette(piece.colour) * select(0.55, 1.0, (u32(rest[i].w + 0.5) & 1u) != 0u);
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let a = 1.0 - smoothstep(0.7, 1.0, length(in.uv));
  if (a <= 0.0) { discard; }
  return vec4f(in.colour * a * 0.85, a);
}
`;
