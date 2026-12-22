// Living details: the asteroid belt, volcanic plumes and ice jets, the comet's
// tails and the ice pieces of Saturn's rings.

import { COMMON } from './common';

/** Display mapping shared with view/scale.ts: log-compressed distances from the Sun. */
const MAPPING = /* wgsl */ `
fn helioMap(x: vec3f, K: f32, R1: f32, prop: f32) -> vec3f {
  let r = max(length(x), 1.0);
  let h = K * log(1.0 + r / R1);
  return x * (exp(mix(log(h), log(r), prop)) / r);
}
`;

export const BELT_WGSL = /* wgsl */ `
${COMMON}
${MAPPING}
struct Belt {
  cam: vec4f,    // camera display position, time since epoch (s)
  map: vec4f,    // K, R1, proportional blend, fade
  sun: vec4f,    // sun display position, unused
};
struct Rock { p: vec4f, q: vec4f, m: vec4f };
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<uniform> B: Belt;
@group(1) @binding(1) var<storage, read> rocks: array<Rock>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) offset: vec2f,
  @location(1) color: vec4f,
};

@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) n: u32) -> V {
  let k = rocks[n];
  let e = k.p.w;
  let M = k.m.x + k.m.y * B.cam.w;
  var E = M + e * sin(M);
  for (var j = 0; j < 3; j++) { E -= (E - e * sin(E) - M) / (1.0 - e * cos(E)); }
  let x = k.p.xyz * (cos(E) - e) + k.q.xyz * sin(E);
  let rel = helioMap(x, B.map.x, B.map.y, B.map.z) + B.sun.xyz - B.cam.xyz;
  var o: V;
  var clip = C.viewProj * vec4f(rel, 1.0);
  if (clip.w <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  let corner = vec2f(f32(i & 1u), f32((i >> 1u) & 1u)) * 2.0 - 1.0;
  let size = k.m.z * max(C.viewport.y / 1080.0, 0.7);
  o.pos = vec4f(clip.xy + corner * (size + 1.0) * C.viewport.zw * clip.w, clip.zw);
  o.offset = corner * (size + 1.0) / size;
  // lit from the sun: rocks on the near side of the system show their night side
  let view = normalize(-rel);
  let toSun = normalize(B.sun.xyz - B.cam.xyz - rel);
  let phase = 0.45 + 0.55 * max(dot(view, toSun), -0.2);
  let dist = length(rel);
  let near = smoothstep(2.0e8, 2.0e9, dist);
  o.color = vec4f(vec3f(0.66, 0.6, 0.53) * phase, k.m.w * B.map.w * near);
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let a = smoothstep(1.0, 0.35, length(in.offset)) * in.color.a;
  return vec4f(in.color.rgb * a, a);
}
`;

export const PLUME_WGSL = /* wgsl */ `
${COMMON}
struct Vent {
  pos: vec4f,     // vent relative to camera, drawn body radius
  up: vec4f,      // speed (radii/s)
  east: vec4f,    // gravity (radii/s^2)
  north: vec4f,   // spread from vertical (rad)
  color: vec4f,   // rgb, particle size (radii)
  body: vec4f,    // body centre relative to camera, brightness
  sun: vec4f,     // direction to the sun, time (s)
  fall: vec4f,    // direction the grains are accelerated in
};
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<storage, read> vents: array<Vent>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) offset: vec2f,
  @location(1) color: vec3f,
};

const PER_VENT: u32 = 16000u;

@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) n: u32) -> V {
  let vent = vents[n / PER_VENT];
  let k = n % PER_VENT;
  let seed = f32(n) * 0.7137;
  let h1 = hash31(vec3f(seed, 1.3, 2.1));
  let h2 = hash31(vec3f(seed, 7.7, 0.4));
  let h3 = hash31(vec3f(seed, 3.1, 9.2));
  let h4 = f32(k) / f32(PER_VENT) + hash31(vec3f(seed, 5.5, 4.4)) / f32(PER_VENT);
  let az = h1 * TAU;
  let el = vent.north.w * sqrt(h2);
  let speed = vent.up.w * (1.02 - vent.fall.w * (1.0 - h3));
  let g = vent.east.w;
  let T = 2.0 * speed * cos(el) / g;
  let age = fract(vent.sun.w / T + h4);
  let t = age * T;
  let dir = vent.up.xyz * cos(el) + (vent.east.xyz * cos(az) + vent.north.xyz * sin(az)) * sin(el);
  let R = vent.pos.w;
  let p = vent.pos.xyz + (dir * speed * t + vent.fall.xyz * (0.5 * g * t * t)) * R;

  var o: V;
  let clip = C.viewProj * vec4f(p, 1.0);
  if (clip.w <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  let pixel = C.misc.z;
  let truePx = vent.color.w * R / clip.w / pixel;
  // many faint, overlapping puffs read as a veil rather than as grains
  let size = max(truePx * 1.6, 1.2);
  let corner = vec2f(f32(i & 1u), f32((i >> 1u) & 1u)) * 2.0 - 1.0;
  o.pos = vec4f(clip.xy + corner * (size * 2.0) * C.viewport.zw * clip.w, clip.zw);
  o.offset = corner * 2.0;

  // in the body's shadow?
  let rel = (p - vent.body.xyz) / R;
  let l = vent.sun.xyz;
  let along = dot(rel, l);
  let lit = select(1.0, 0.04, along < 0.0 && length(rel - l * along) < 1.0);
  // fine dust scatters strongly forward: backlit plumes glow
  let view = normalize(-p);
  let c = dot(-l, view);
  let gg = 0.62;
  let forward = (1.0 - gg * gg) / pow(1.0 + gg * gg - 2.0 * gg * c, 1.5);
  let fade = smoothstep(0.0, 0.05, age) * smoothstep(1.0, 0.75, age);
  let energy = min(1.0, truePx * truePx);
  o.color = vent.color.rgb * (0.16 + 0.55 * forward) * lit * fade * vent.body.w * (0.35 + 0.65 * energy) * 0.2;
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let a = exp(-dot(in.offset, in.offset) * 1.4);
  return vec4f(in.color * a, 0.0);
}
`;

/** Comet: particles scattered around a spine of points computed on the CPU. */
export const TAIL_WGSL = /* wgsl */ `
${COMMON}
struct Tail {
  color: vec4f,  // rgb, brightness
  info: vec4f,   // spine points, particles, drift rate, time (s)
};
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<uniform> T: Tail;
// xyz relative to camera, w: width
@group(1) @binding(1) var<storage, read> spine: array<vec4f>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) offset: vec2f,
  @location(1) color: vec3f,
};

@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) n: u32) -> V {
  let seed = f32(n) * 0.531;
  let h1 = hash31(vec3f(seed, 2.0, 3.0));
  let h2 = hash31(vec3f(seed, 4.0, 5.0));
  let h3 = hash31(vec3f(seed, 6.0, 7.0));
  let h4 = hash31(vec3f(seed, 8.0, 9.0));
  // denser near the head
  let s = pow(fract(h1 + T.info.w * T.info.z), 1.5);
  let count = u32(T.info.x);
  let f = s * f32(count - 1u);
  let j = min(u32(f), count - 2u);
  let a = spine[j];
  let b = spine[j + 1u];
  let p = mix(a.xyz, b.xyz, f - f32(j));
  let width = mix(a.w, b.w, f - f32(j));
  let axis = normalize(b.xyz - a.xyz + vec3f(1e-3, 0.0, 0.0));
  var u = normalize(cross(axis, vec3f(0.37, 0.11, 0.92)));
  let w = cross(axis, u);
  let r = sqrt(-2.0 * log(max(h2, 1e-4))) * 0.45;
  let q = p + (u * cos(h3 * TAU) + w * sin(h3 * TAU)) * r * width;

  var o: V;
  let clip = C.viewProj * vec4f(q, 1.0);
  if (clip.w <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  let px = width * 0.42 / clip.w / C.misc.z;
  let size = clamp(px, 1.0, 60.0);
  let corner = vec2f(f32(i & 1u), f32((i >> 1u) & 1u)) * 2.0 - 1.0;
  o.pos = vec4f(clip.xy + corner * size * 2.0 * C.viewport.zw * clip.w, clip.zw);
  o.offset = corner * 2.0;
  let fade = (1.0 - s) * (1.0 - s) * smoothstep(0.0, 0.02, s);
  // spread the same light over larger sprites
  let area = 1.0 / (1.0 + size * size * 0.12);
  // nothing right in front of the lens
  let close = smoothstep(0.02, 0.2, clip.w / max(length(a.xyz - spine[count - 1u].xyz), 1.0));
  o.color = T.color.rgb * T.color.w * fade * area * (0.5 + h4) * close;
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let a = exp(-dot(in.offset, in.offset) * 1.6);
  return vec4f(in.color * a, 0.0);
}
`;

export const COMA_WGSL = /* wgsl */ `
${COMMON}
struct Coma { pos: vec4f, color: vec4f };
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<uniform> M: Coma;

struct V { @builtin(position) pos: vec4f, @location(0) offset: vec2f };

@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let corner = vec2f(f32(i & 1u), f32((i >> 1u) & 1u)) * 2.0 - 1.0;
  var o: V;
  let clip = C.viewProj * vec4f(M.pos.xyz, 1.0);
  if (clip.w <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  let px = min(M.pos.w / clip.w / C.misc.z, C.viewport.y * 0.6);
  o.pos = vec4f(clip.xy + corner * px * 3.0 * C.viewport.zw * clip.w, clip.zw);
  o.offset = corner * 3.0;
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let r = length(in.offset);
  let a = (exp(-r * 2.4) * 0.8 + 0.3 / (1.0 + r * r * 6.0)) * smoothstep(3.0, 1.6, r);
  return vec4f(M.color.rgb * a * M.color.w, 0.0);
}
`;

/** Ice pieces of Saturn's rings, on grids that co-rotate band by band. */
export const CHUNK_WGSL = /* wgsl */ `
${COMMON}
struct Ring {
  er: vec4f,       // radial axis at the camera (world), camera radius (m)
  et: vec4f,       // along-orbit axis, camera height over the plane (m)
  ez: vec4f,       // ring normal, scale applied to offsets
  sun: vec4f,      // direction to the sun in (radial, along, normal), sun light
  planet: vec4f,   // planet radius (m), inner radius, outer radius, visibility
  cells: vec4f,    // cell sizes of the four levels (m)
  rows: vec4i,     // first row index of each level
};
struct Row { col: i32, offset: f32, dr: f32, tau: f32 };
@group(0) @binding(0) var<uniform> C: Camera;
@group(0) @binding(1) var samp: sampler;
@group(1) @binding(0) var<uniform> R: Ring;
@group(1) @binding(1) var<storage, read> rows: array<Row>;
@group(1) @binding(2) var texRing: texture_2d<f32>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) albedo: vec3f,
  @location(2) frame: vec3f,   // position in (radial, along, normal) relative to the camera
  @location(3) smooth_: vec3f,
  @location(4) obj: vec3f,
};

const GRID: i32 = 72;

fn ihash(a: i32, b: i32, c: i32) -> u32 {
  var x = (bitcast<u32>(a) * 0x8da6b343u) ^ (bitcast<u32>(b) * 0xd8163841u) ^ (bitcast<u32>(c) * 0xcb1ab31fu);
  x ^= x >> 15u;
  x *= 0x2c1b3c6du;
  x ^= x >> 12u;
  x *= 0x297a2d39u;
  x ^= x >> 15u;
  return x;
}
fn rnd(h: ptr<function, u32>) -> f32 {
  *h = *h * 747796405u + 2891336453u;
  let w = ((*h >> ((*h >> 28u) + 4u)) ^ *h) * 277803737u;
  return f32((w >> 22u) ^ w) / 4294967295.0;
}

// icosahedron, optionally split once into 80 faces
const PHI: f32 = 1.618034;
const VERT = array<vec3f, 12>(
  vec3f(-1.0, PHI, 0.0), vec3f(1.0, PHI, 0.0), vec3f(-1.0, -PHI, 0.0), vec3f(1.0, -PHI, 0.0),
  vec3f(0.0, -1.0, PHI), vec3f(0.0, 1.0, PHI), vec3f(0.0, -1.0, -PHI), vec3f(0.0, 1.0, -PHI),
  vec3f(PHI, 0.0, -1.0), vec3f(PHI, 0.0, 1.0), vec3f(-PHI, 0.0, -1.0), vec3f(-PHI, 0.0, 1.0));
const TRI = array<u32, 60>(
  0u, 11u, 5u, 0u, 5u, 1u, 0u, 1u, 7u, 0u, 7u, 10u, 0u, 10u, 11u,
  1u, 5u, 9u, 5u, 11u, 4u, 11u, 10u, 2u, 10u, 7u, 6u, 7u, 1u, 8u,
  3u, 9u, 4u, 3u, 4u, 2u, 3u, 2u, 6u, 3u, 6u, 8u, 3u, 8u, 9u,
  4u, 9u, 5u, 2u, 4u, 11u, 6u, 2u, 10u, 8u, 6u, 7u, 9u, 8u, 1u);
const SUB = array<vec2u, 12>(
  vec2u(0u, 0u), vec2u(0u, 1u), vec2u(2u, 0u), vec2u(0u, 1u), vec2u(1u, 1u), vec2u(1u, 2u),
  vec2u(2u, 0u), vec2u(1u, 2u), vec2u(2u, 2u), vec2u(0u, 1u), vec2u(1u, 2u), vec2u(2u, 0u));

@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) n: u32) -> V {
  let level = i32(n) / (GRID * GRID);
  let inner = i32(n) % (GRID * GRID);
  let j = inner / GRID;
  let i = inner % GRID - GRID / 2;
  let row = rows[level * GRID + j];
  let cell = R.cells[level];
  var h = ihash(R.rows[level] + j, row.col + i, level + 17);
  let exists = rnd(&h);
  let jr = rnd(&h) - 0.5;
  let ja = rnd(&h) - 0.5;
  let hz = rnd(&h) - 0.5;
  let sz = rnd(&h);
  let tint = rnd(&h);
  let density = array<f32, 4>(1.5, 1.1, 0.55, 0.3);

  let along = row.offset + (f32(i) + 0.5 + ja * 0.9) * cell;
  let radial = row.dr + jr * 0.9 * cell;
  // a layer about ten metres thick
  let up = hz * min(9.0 + cell * 0.08, 26.0) - R.et.w;
  let centre = vec3f(radial, along, up);
  let dist = length(centre);
  let reach = 34.0 * cell;
  // a coarser level only starts where its big pieces stay small on screen
  let nearer = select(0.0, 20.0 * R.cells[max(level - 1, 0)], level > 0);
  var radius = cell * (0.035 + 0.2 * sz * sz * sz);
  radius *= (1.0 - smoothstep(reach * 0.62, reach, dist)) * smoothstep(nearer * 0.6, nearer, dist);
  radius *= smoothstep(radius * 1.5, radius * 5.0, dist);
  radius *= select(0.0, 1.0, exists < 1.0 - exp(-row.tau * density[level]));
  radius *= R.planet.w;

  var o: V;
  if (radius <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  var i0: u32;
  var i1: u32;
  if (level < 3) {
    let face = vi / 12u;
    let pick = SUB[vi % 12u];
    i0 = TRI[face * 3u + pick.x];
    i1 = TRI[face * 3u + pick.y];
  } else {
    i0 = TRI[vi];
    i1 = i0;
  }
  let dir = normalize(VERT[i0] + VERT[i1]);
  var hv = ihash(i32(min(i0, i1) * 12u + max(i0, i1)), R.rows[level] + j, row.col + i);
  let bumpy = select(0.62 + 0.76 * rnd(&hv), 0.78 + 0.44 * rnd(&hv), i0 != i1);
  // lumpy, elongated, randomly turned
  let stretch = vec3f(1.0 + 0.35 * jr, 0.85 + 0.3 * ja, 0.72 + 0.2 * hz);
  let a = sz * 37.0 + tint * 11.0;
  let ca = cos(a);
  let sa = sin(a);
  let b = ja * 23.0;
  let cb = cos(b);
  let sb = sin(b);
  let s = dir * stretch;
  var q = vec3f(s.x * ca - s.y * sa, s.x * sa + s.y * ca, s.z);
  q = vec3f(q.x, q.y * cb - q.z * sb, q.y * sb + q.z * cb);
  var smoothDir = vec3f(dir.x * ca - dir.y * sa, dir.x * sa + dir.y * ca, dir.z) / stretch;
  smoothDir = vec3f(smoothDir.x, smoothDir.y * cb - smoothDir.z * sb, smoothDir.y * sb + smoothDir.z * cb);
  let local = centre + q * radius * bumpy;
  let world = (R.er.xyz * local.x + R.et.xyz * local.y + R.ez.xyz * local.z) * R.ez.w;

  o.pos = C.viewProj * vec4f(world, 1.0);
  o.world = world;
  o.frame = local;
  o.smooth_ = R.er.xyz * smoothDir.x + R.et.xyz * smoothDir.y + R.ez.xyz * smoothDir.z;
  o.obj = dir + vec3f(tint, sz, exists) * 31.0;
  let u = (R.er.w + radial - R.planet.y) / (R.planet.z - R.planet.y);
  let base = textureSampleLevel(texRing, samp, vec2f(u, 0.5), 2.0).rgb;
  o.albedo = mix(base, vec3f(0.82, 0.86, 0.92), 0.34) * (0.62 + 0.42 * tint);
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  var face = normalize(cross(dpdx(in.world), dpdy(in.world)));
  let view = normalize(-in.world);
  if (dot(face, view) < 0.0) { face = -face; }
  let bump = vec3f(noise3(in.obj * 3.7), noise3(in.obj * 3.7 + 11.3), noise3(in.obj * 3.7 + 23.7)) - 0.5;
  let nrm = normalize(mix(face, normalize(in.smooth_), 0.45) + bump * 0.85);
  let sun = R.er.xyz * R.sun.x + R.et.xyz * R.sun.y + R.ez.xyz * R.sun.z;
  // is this piece in the planet's shadow?
  let p = vec3f(R.er.w + in.frame.x, in.frame.y, in.frame.z + R.et.w);
  let l = R.sun.xyz;
  let along = dot(p, l);
  let miss = length(p - l * along);
  let shadow = select(1.0, smoothstep(R.planet.x * 0.985, R.planet.x * 1.005, miss), along < 0.0);
  // pieces deeper in the layer are shaded by those above them
  let depth = clamp(0.55 + (in.frame.z + R.et.w) * sign(R.sun.z) / 22.0, 0.0, 1.0);
  let light = C.sunColor.rgb * R.sun.w * shadow * (0.4 + 0.6 * depth);
  let diffuse = max(dot(nrm, sun), 0.0);
  // ice passes light through: pieces seen against the sun glow at their edges
  let back = pow(max(dot(-view, sun), 0.0), 3.0);
  let spec = pow(max(dot(nrm, normalize(sun + view)), 0.0), 36.0) * 0.2 * step(0.0, dot(face, sun));
  let dirt = 0.72 + 0.5 * noise3(in.obj * 2.1);
  let shine = max(-nrm.x, 0.0) * 0.12;
  let color = in.albedo * dirt * (light * (diffuse * 0.8 + 0.09 + back * 0.55) + shine * vec3f(1.0, 0.92, 0.75) + 0.03) + light * spec;
  return vec4f(color, 1.0);
}

// ---- the many small pieces, drawn as lit billboards
struct P {
  @builtin(position) pos: vec4f,
  @location(0) offset: vec2f,
  @location(1) world: vec3f,
  @location(2) albedo: vec3f,
  @location(3) lit: f32,
  @location(4) seed: f32,
};

const PER_CELL: i32 = 3;

@vertex fn vsPebble(@builtin(vertex_index) vi: u32, @builtin(instance_index) n: u32) -> P {
  let level = i32(n) / (GRID * GRID * PER_CELL);
  let rest = i32(n) % (GRID * GRID * PER_CELL);
  let k = rest / (GRID * GRID);
  let inner = rest % (GRID * GRID);
  let j = inner / GRID;
  let i = inner % GRID - GRID / 2;
  let row = rows[level * GRID + j];
  let cell = R.cells[level];
  var h = ihash(R.rows[level] + j, row.col + i, level + 41 + 7 * k);
  let exists = rnd(&h);
  let jr = rnd(&h) - 0.5;
  let ja = rnd(&h) - 0.5;
  let hz = rnd(&h) - 0.5;
  let sz = rnd(&h);
  let tint = rnd(&h);
  let density = array<f32, 4>(1.6, 1.2, 0.8, 0.5);
  let centre = vec3f(row.dr + jr * cell, row.offset + (f32(i) + 0.5 + ja) * cell, hz * min(10.0 + cell * 0.08, 26.0) - R.et.w);
  let dist = length(centre);
  let reach = 34.0 * cell;
  let nearer = select(0.0, 20.0 * R.cells[max(level - 1, 0)], level > 0);
  var radius = cell * (0.016 + 0.05 * sz * sz);
  radius *= (1.0 - smoothstep(reach * 0.62, reach, dist)) * smoothstep(nearer * 0.6, nearer, dist);
  radius *= smoothstep(radius * 2.0, radius * 8.0, dist);
  radius *= select(0.0, 1.0, exists < 1.0 - exp(-row.tau * density[level])) * R.planet.w;
  var o: P;
  let world = (R.er.xyz * centre.x + R.et.xyz * centre.y + R.ez.xyz * centre.z) * R.ez.w;
  let clip = C.viewProj * vec4f(world, 1.0);
  if (radius <= 0.0 || clip.w <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  let corner = vec2f(f32(vi & 1u), f32((vi >> 1u) & 1u)) * 2.0 - 1.0;
  let at = world + (C.right.xyz * corner.x + C.up.xyz * corner.y) * radius * R.ez.w;
  o.pos = C.viewProj * vec4f(at, 1.0);
  o.offset = corner;
  o.world = world;
  let u = (R.er.w + centre.x - R.planet.y) / (R.planet.z - R.planet.y);
  let base = textureSampleLevel(texRing, samp, vec2f(u, 0.5), 2.0).rgb;
  o.albedo = mix(base, vec3f(0.82, 0.86, 0.92), 0.3) * (0.6 + 0.45 * tint);
  let depth = clamp(0.55 + (centre.z + R.et.w) * sign(R.sun.z) / 22.0, 0.0, 1.0);
  let p = vec3f(R.er.w + centre.x, centre.y, centre.z + R.et.w);
  let along = dot(p, R.sun.xyz);
  let shadow = select(1.0, smoothstep(R.planet.x * 0.985, R.planet.x * 1.005, length(p - R.sun.xyz * along)), along < 0.0);
  o.lit = shadow * (0.4 + 0.6 * depth);
  o.seed = tint * 91.0;
  return o;
}

@fragment fn fsPebble(in: P) -> @location(0) vec4f {
  // a slightly irregular outline
  let a = atan2(in.offset.y, in.offset.x);
  let edge = 0.82 + 0.1 * sin(a * 3.0 + in.seed) + 0.08 * sin(a * 5.0 + in.seed * 2.3);
  let q = in.offset / edge;
  let r2 = dot(q, q);
  if (r2 > 1.0) { discard; }
  let view = normalize(-in.world);
  let nrm = normalize(C.right.xyz * q.x + C.up.xyz * q.y + view * sqrt(1.0 - r2));
  let sun = R.er.xyz * R.sun.x + R.et.xyz * R.sun.y + R.ez.xyz * R.sun.z;
  let light = C.sunColor.rgb * R.sun.w * in.lit;
  let back = pow(max(dot(-view, sun), 0.0), 3.0);
  let color = in.albedo * (light * (max(dot(nrm, sun), 0.0) * 0.8 + 0.12 + back * 0.55) + 0.03);
  return vec4f(color, 1.0);
}
`;
