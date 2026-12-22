// Shared WGSL: frame data, noise, and the light model every surface uses.
export const FRAME = /* wgsl */ `
struct Frame {
  viewProj: mat4x4f,
  right: vec4f,  // w: tan(fov/2) * aspect
  up: vec4f,     // w: tan(fov/2)
  fwd: vec4f,    // w: radians per pixel at the centre
  viewport: vec4f,
  time: f32, exposure: f32, warp: f32, starGain: f32,
  clip: vec4f,   // plane that opens a star; w below -1e29: none
  misc: vec4f,
};
const PI = 3.14159265358979;
`;

export const NOISE = /* wgsl */ `
fn hash33(p: vec3u) -> vec3u {
  var v = p * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> vec3u(16u);
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
fn rnd3(c: vec3i) -> vec3f { return vec3f(hash33(vec3u(c + 32768))) * (1.0 / 4294967296.0); }
fn hash11(n: u32) -> f32 { var x = n * 747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u; return f32((x >> 22u) ^ x) / 4294967296.0; }
// gradient noise with analytic derivative: xyz = gradient, w = value (about -1..1)
fn gnoise(p: vec3f) -> vec4f {
  let i = vec3i(floor(p)); let f = fract(p);
  let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); let du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  let ga = rnd3(i) * 2.0 - 1.0; let gb = rnd3(i + vec3i(1, 0, 0)) * 2.0 - 1.0; let gc = rnd3(i + vec3i(0, 1, 0)) * 2.0 - 1.0; let gd = rnd3(i + vec3i(1, 1, 0)) * 2.0 - 1.0;
  let ge = rnd3(i + vec3i(0, 0, 1)) * 2.0 - 1.0; let gf = rnd3(i + vec3i(1, 0, 1)) * 2.0 - 1.0; let gg = rnd3(i + vec3i(0, 1, 1)) * 2.0 - 1.0; let gh = rnd3(i + vec3i(1, 1, 1)) * 2.0 - 1.0;
  let va = dot(ga, f); let vb = dot(gb, f - vec3f(1., 0., 0.)); let vc = dot(gc, f - vec3f(0., 1., 0.)); let vd = dot(gd, f - vec3f(1., 1., 0.));
  let ve = dot(ge, f - vec3f(0., 0., 1.)); let vf = dot(gf, f - vec3f(1., 0., 1.)); let vg = dot(gg, f - vec3f(0., 1., 1.)); let vh = dot(gh, f - vec3f(1., 1., 1.));
  let v = va + u.x * (vb - va) + u.y * (vc - va) + u.z * (ve - va) + u.x * u.y * (va - vb - vc + vd) + u.y * u.z * (va - vc - ve + vg) + u.z * u.x * (va - vb - ve + vf) + (-va + vb + vc - vd + ve - vf - vg + vh) * u.x * u.y * u.z;
  let g = ga + u.x * (gb - ga) + u.y * (gc - ga) + u.z * (ge - ga) + u.x * u.y * (ga - gb - gc + gd) + u.y * u.z * (ga - gc - ge + gg) + u.z * u.x * (ga - gb - ge + gf) + (-ga + gb + gc - gd + ge - gf - gg + gh) * u.x * u.y * u.z
    + du * (vec3f(vb, vc, ve) - va + u.yzx * vec3f(va - vb - vc + vd, va - vc - ve + vg, va - vb - ve + vf) + u.zxy * vec3f(va - vb - ve + vf, va - vb - vc + vd, va - vc - ve + vg) + u.yzx * u.zxy * (-va + vb + vc - vd + ve - vf - vg + vh));
  return vec4f(g, v) * 1.25;
}
fn fbm(p0: vec3f, oct: i32) -> f32 { var p = p0; var a = 0.5; var s = 0.0; for (var i = 0; i < oct; i++) { s += a * gnoise(p).w; p = p * 2.03 + 17.1; a *= 0.5; } return s; }
// distance to the nearest and second nearest feature point, and an id for the nearest
fn cells(p: vec3f) -> vec4f {
  let i = vec3i(floor(p)); let f = fract(p);
  var a = 9.0; var b = 9.0; var id = 0.0;
  for (var z = -1; z <= 1; z++) { for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) {
    let o = vec3i(x, y, z); let r = rnd3(i + o); let d = vec3f(o) + r - f; let q = dot(d, d);
    if (q < a) { b = a; a = q; id = r.x; } else if (q < b) { b = q; }
  } } }
  return vec4f(sqrt(a), sqrt(b), id, 0.0);
}
`;

/** One record per drawn body. Directions are in world axes, lengths in units of the drawn radius unless noted. */
export const BODY = /* wgsl */ `
struct Light { dir: vec3f, ang: f32, color: vec3f, pad: f32 };
struct Body {
  center: vec3f, R: f32,        // relative to the camera, draw units
  q: vec4f,
  light: array<Light, 2>,
  bounce: vec4f, bounceColor: vec4f, // light reflected by a large neighbour: direction, strength / colour, mesh resolution
  occ: array<vec4f, 4>,         // shadow casters: centre, radius
  ringN: vec4f,                 // ring normal, optical depth scale (0 = no ring)
  ringR: vec4f,                 // inner, outer, tint index, shadow softness
  shape: vec4f,                 // polar ratio, relief scale, blur angle, irregular-shape amount
  atmo: vec4f,                  // atmosphere type, thickness scale, night glow, -
  ids: vec4u,                   // look, texture set, scar slot, flags
  tint: vec4f,                  // material tint, strength
  state: vec4f,                 // surface temperature (1000 K), frost, heat glow, selection
};
fn qrot(q: vec4f, v: vec3f) -> vec3f { let t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
fn qinv(q: vec4f, v: vec3f) -> vec3f { return qrot(vec4f(-q.xyz, q.w), v); }
const FACES = array<mat3x3f, 6>(
  mat3x3f(0., 1., 0., 0., 0., 1., 1., 0., 0.), mat3x3f(0., -1., 0., 0., 0., 1., -1., 0., 0.),
  mat3x3f(-1., 0., 0., 0., 0., 1., 0., 1., 0.), mat3x3f(1., 0., 0., 0., 0., 1., 0., -1., 0.),
  mat3x3f(0., 1., 0., -1., 0., 0., 0., 0., 1.), mat3x3f(0., 1., 0., 1., 0., 0., 0., 0., -1.));
/** Direction of grid vertex (i, j) of a cube-sphere face with n cells per side; equal angles, so cells are even. */
fn gridDir(face: u32, i: u32, j: u32, n: u32) -> vec3f {
  let t = tan((vec2f(f32(i), f32(j)) / f32(n) * 2.0 - 1.0) * (PI / 4.0));
  return normalize(FACES[face] * vec3f(t, 1.0));
}
// How much of the light's disc is visible past a sphere: v = caster centre - point, r = its radius
fn sphereShadow(v: vec3f, r: f32, L: vec3f, ang: f32) -> f32 {
  let t = dot(v, L);
  if (r <= 0.0 || t <= 0.0) { return 1.0; }
  let d = length(v - L * t); let w = max(t * ang, 1e-4);
  let deep = min(1.0, (r * r) / (w * w)); // a small caster in front of a large disc only dims it
  return 1.0 - deep * (1.0 - smoothstep(r - w, r + w, d));
}
fn softCos(c: f32, w: f32) -> f32 { return select(select((c + w) * (c + w) / (4.0 * w), c, c > w), 0.0, c < -w); }
`;

/** Thermal glow, in linear light with 1 = sunlit white. T in 1000 K. */
export const GLOW = /* wgsl */ `
fn blackbody(T: f32) -> vec3f {
  let t = clamp(T, 0.0, 14.0);
  // glowing rock as a camera exposed for it sees it: red fills up first, then green, blue last, so deep red turns orange, yellow and white; brightness is compressed so that detail survives
  let hue = vec3f(1.0, clamp(min(0.2 * t - 0.155, 0.155 * t - 0.086), 0.012, 1.0), pow(clamp((t - 2.9) * 0.2, 0.0, 1.0), 1.35));
  let r = smoothstep(0.72, 1.35, t); let x = max(t - 1.05, 0.0); return hue * (0.50 * r * r + 0.52 * x / (1.0 + 0.24 * x)) * smoothstep(0.62, 0.95, t);
}
`;

export const ATMO = /* wgsl */ `
struct Atmo {
  ray: vec3f, Hr: f32,     // Rayleigh optical depth per unit length at the ground (1/R), scale height (R)
  mie: vec3f, Hm: f32,
  absorb: vec3f, g: f32,
  top: f32, sun: f32, ms: f32, night: f32,
};
// Types: 0 none, 1 Earth, 2 Mars, 3 Venus, 4 Titan, 5 Pluto, 6 gas giant limb, 7 ice giant limb, 8 Triton
fn atmoOf(k: u32) -> Atmo {
  var a: Atmo;
  a.g = 0.76; a.sun = 1.0; a.ms = 0.05; a.absorb = vec3f(0.0);
  switch (k) {
    case 1u: { a.ray = vec3f(0.0370, 0.0865, 0.2115) * 1000.0 * 1.0; a.Hr = 0.00145; a.mie = vec3f(12.0); a.Hm = 0.00036; a.top = 1.0170; a.sun = 0.86; a.ms = 0.06; a.night = 1.0; }
    case 2u: { a.ray = vec3f(2.4, 1.7, 1.1); a.Hr = 0.0036; a.mie = vec3f(16.0, 11.0, 6.4); a.Hm = 0.0030; a.top = 1.026; a.g = 0.62; a.sun = 0.85; }
    case 3u: { a.ray = vec3f(6.0, 6.0, 5.4); a.Hr = 0.0022; a.mie = vec3f(26.0, 24.0, 19.5); a.Hm = 0.0019; a.top = 1.019; a.g = 0.55; a.ms = 0.12; }
    case 4u: { a.ray = vec3f(0.10, 0.32, 1.15); a.Hr = 0.026; a.mie = vec3f(17.0, 9.6, 2.5); a.Hm = 0.0150; a.absorb = vec3f(0.4, 4.4, 11.0); a.top = 1.150; a.g = 0.40; a.ms = 0.20; }
    case 5u: { a.ray = vec3f(0.55, 0.95, 1.9); a.Hr = 0.018; a.mie = vec3f(0.35, 0.42, 0.55); a.Hm = 0.02; a.top = 1.10; a.g = 0.6; a.sun = 0.9; }
    case 6u: { a.ray = vec3f(26.0, 34.0, 52.0); a.Hr = 0.00115; a.mie = vec3f(40.0, 36.0, 30.0); a.Hm = 0.0009; a.top = 1.0085; a.g = 0.5; a.ms = 0.12; }
    case 7u: { a.ray = vec3f(20.0, 44.0, 62.0); a.Hr = 0.0016; a.mie = vec3f(22.0, 28.0, 30.0); a.Hm = 0.0012; a.top = 1.011; a.g = 0.5; a.ms = 0.12; }
    case 8u: { a.ray = vec3f(0.12, 0.17, 0.28); a.Hr = 0.011; a.mie = vec3f(0.10); a.Hm = 0.01; a.top = 1.05; }
    default: {}
  }
  return a;
}
// Optical path of a slanted ray through an exponential atmosphere, in scale heights (Chapman function,
// after the approximation published by C. Schueler). X = r0/H, h = altitude/H.
fn chapman(X: f32, h: f32, c0: f32) -> f32 {
  let c = sqrt(X + h);
  if (c0 >= 0.0) { return c / (c * c0 + 1.0) * exp(-h); }
  let x0 = sqrt(max(0.0, 1.0 - c0 * c0)) * (X + h); let s = sqrt(x0);
  return 2.0 * s * exp(min(X - x0, 60.0)) - c / (1.0 - c * c0) * exp(-h);
}
fn sunThrough(a: Atmo, r: f32, mu: f32) -> vec3f {
  let h = max(r - 1.0, 0.0);
  let od = (a.ray) * a.Hr * chapman(1.0 / a.Hr, h / a.Hr, mu) + (a.mie + a.absorb) * a.Hm * chapman(1.0 / a.Hm, h / a.Hm, mu);
  return exp(-min(od, vec3f(60.0)));
}
struct Air { L: vec3f, T: vec3f };
fn hg(c: f32, g: f32) -> f32 { let k = 1.0 + g * g - 2.0 * g * c; return (1.0 - g * g) / (4.0 * PI * k * sqrt(k)); }
/** Light scattered along a ray, all lengths in planet radii; o is relative to the centre. tMax < 0: no ground. */
fn scatter(a: Atmo, o: vec3f, d: vec3f, tGround: f32, L: vec3f, vis: f32, steps: i32, jitter: f32) -> Air {
  var out: Air; out.L = vec3f(0.0); out.T = vec3f(1.0);
  let b = dot(o, d); let q = b * b - dot(o, o) + a.top * a.top;
  if (q <= 0.0) { return out; }
  let s = sqrt(q); var t0 = max(0.0, -b - s); var t1 = -b + s;
  if (t1 <= 0.0) { return out; }
  if (tGround > 0.0) { t1 = min(t1, tGround); }
  // samples crowd around the lowest point of the ray, where the air is
  let tm = clamp(-b, t0, t1);
  let c = dot(d, L); let pr = 3.0 / (16.0 * PI) * (1.0 + c * c); let pm = hg(c, a.g);
  var od = vec3f(0.0);
  var tp = t0;
  for (var i = 0; i < steps; i++) {
    let u = (f32(i) + 1.0) / f32(steps); let x = u * 2.0 - 1.0;
    let e = select(tm + (t1 - tm) * pow(max(x, 0.0), 1.7), tm - (tm - t0) * pow(max(-x, 0.0), 1.7), x < 0.0);
    let te = select(e, t1, i == steps - 1);
    let dt = te - tp; let tc = tp + dt * jitter; tp = te;
    if (dt <= 0.0) { continue; }
    let p = o + d * tc; let r = length(p); let h = max(r - 1.0, 0.0);
    let dr = exp(-h / a.Hr); let dm = exp(-h / a.Hm);
    let ext = a.ray * dr + (a.mie + a.absorb) * dm;
    let mid = exp(-(od + ext * dt * 0.5));
    let mu = dot(p, L) / r;
    let sunT = sunThrough(a, r, mu);
    let day = smoothstep(-0.16, 0.25, mu);
    out.L += mid * dt * ((a.ray * dr * pr + a.mie * dm * pm) * sunT * vis + (a.ray * dr + a.mie * dm) * (a.ms * 0.25 * day) * pow(sunT, vec3f(0.35)) * vis);
    od += ext * dt;
  }
  out.L *= a.sun * PI; // surfaces use E = 1 -> white = 1, i.e. irradiance pi
  out.T = exp(-od);
  return out;
}
`;

export const RINGFN = /* wgsl */ `
/** Optical depth of a ring at radius r (planet radii). kind 0: Saturn from its measured profile; 1 ice, 2 rock: procedural bands. */
fn ringProfile(r: f32, inner: f32, outer: f32, kind: f32, lod: f32) -> vec4f {
  let u = (r - inner) / (outer - inner);
  if (u <= 0.0 || u >= 1.0) { return vec4f(0.0); }
  if (kind < 0.5) {
    // the measured profile, with its false-colour cast removed; beyond the A ring only the thin F ring remains
    var c = textureSampleLevel(ringTex, ringSmp, vec2f(u, 0.5), lod); let l = dot(c.rgb, vec3f(0.35, 0.45, 0.20));
    c = vec4f(mix(vec3f(l), c.rgb, 0.45 * smoothstep(0.10, 0.45, c.a)) * mix(vec3f(1.05, 0.97, 0.86), vec3f(1.08, 0.955, 0.79), smoothstep(0.15, 0.6, c.a)), c.a * mix(1.0, 0.25, smoothstep(0.938, 0.946, u)) * smoothstep(0.050, 0.075, u)); return c;
  }
  let a = gnoise(vec3f(u * 9.0, 3.7, 1.0)).w; let b = gnoise(vec3f(u * 41.0, 9.1, 2.0)).w; let c = gnoise(vec3f(u * 170.0, 5.5, 3.0)).w;
  let edge = smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.94, u); let gap = 1.0 - 0.92 * exp(-pow((u - 0.63) / 0.018, 2.0));
  let k = clamp(0.56 + 0.50 * a + 0.20 * b + 0.12 * c * exp(-lod), 0.05, 0.93) * edge * gap;
  let ice = vec3f(0.545, 0.535, 0.515); let rock = vec3f(0.46, 0.38, 0.31);
  return vec4f(mix(ice, rock, step(1.5, kind)) * clamp(0.80 + 0.26 * a + 0.24 * b + 0.10 * c * exp(-lod), 0.42, 1.0), k);
}
/** Light coming off a slab of ring matter towards the viewer (colour, without that of the light itself) and its opacity.
 *  nv, nl: cosines of view and light against the normal; cp: cosine of the angle between the view ray and the light. */
fn ringLight(p: vec4f, depth: f32, nv: f32, nl: f32, cp: f32) -> vec4f {
  let mu = max(abs(nv), 0.02); let mu0 = max(abs(nl), 0.012); let tau = -log(1.0 - min(p.a, 0.985)) * min(depth, 1.6) * 1.25; let same = nv * nl > 0.0;
  let phase = 0.62 + 0.55 * pow(max(-cp, 0.0), 3.0) + 2.4 * pow(max(cp, 0.0), 6.0); // forward scattering makes backlit ice glow
  var S: f32; // single scattering in a slab: reflected on the lit face, transmitted on the other
  if (same) { S = mu0 / (mu + mu0) * (1.0 - exp(-tau * (1.0 / mu + 1.0 / mu0))); }
  else { let d = mu - mu0; if (abs(d) < 0.004) { S = tau / mu * exp(-tau / mu); } else { S = mu0 / d * (exp(-tau / mu) - exp(-tau / mu0)); } S = max(S, 0.0) * 1.35; }
  let many = 0.10 * (1.0 - exp(-tau * 1.5)) * select(exp(-tau * 0.9), 1.0, same); // light bounced between grains
  let hue = p.rgb / max(max(p.r, max(p.g, p.b)), 0.02); let lum = dot(p.rgb, vec3f(0.34)); let base = clamp(lum * lum * 3.0 + lum * 0.10, 0.015, 0.86); return vec4f(hue * base * (S * phase * 1.45 + many), 1.0 - exp(-tau / max(mu, 0.09)));
}
`;
