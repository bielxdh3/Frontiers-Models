// The surface shader: one light model, many looks. Used for calm bodies, for skins that follow particles, and
// (through matterLook) for exposed matter itself, so that a body looks the same whichever way it is drawn.
import { ATMO, BODY, FRAME, GLOW, NOISE, RINGFN } from './common.ts';

/** How bare matter looks: rock, iron, ice, gas, lava at any temperature. Shared by bodies and particles. */
export const MATTER = /* wgsl */ `
/** Hot gas welling up through cloud: x brightens and darkens in rolling cells, y is the soot drifting in front. */
fn seethe(X: vec3f, px: f32, t: f32) -> vec2f {
  let a = gnoise(X * 7.0 + vec3f(0.0, 0.0, t * 0.03)); let b = gnoise(X * 7.0 + vec3f(31.0, t * 0.025, 5.0)); let q = X + (a.xyz * 0.022 + b.xyz * vec3f(0.020, -0.020, 0.014)); var n = a.w * 0.55; var k = 0.75; var f = 19.0;
  for (var i = 0; i < 4; i++) { let e = k * (1.0 - smoothstep(0.2, 0.6, px * f)); if (e > 0.01) { let g = gnoise(q * f + vec3f(t * 0.05, f, -t * 0.04)).w; n += e * (0.5 - abs(g) * 1.9); } k *= 0.62; f *= 2.17; }
  let s = gnoise(q * 5.0 + vec3f(9.0, 2.0, t * 0.02)).w + 0.6 * gnoise(q * 13.0 - vec3f(t * 0.03, 4.0, 0.0)).w + 0.35 * gnoise(q * 34.0 + 2.0).w; return vec2f(n, smoothstep(0.02, 0.62, s));
}
struct Surf { albedo: vec3f, rough: f32, emit: vec3f, f0: f32, grad: vec3f, lunar: f32 };
// x: position in the material (unit-radius scale), T in 1000 K, px: pixel footprint in the same units
fn matterLook(mat: u32, T0: f32, x: vec3f, px: f32, seed: f32) -> Surf {
  var s: Surf; var T = T0; if (mat == 4u) { let q = x * 1.7 + seed * 3.7; T += clamp(0.80 * gnoise(q).w + 0.42 * gnoise(q * 2.6 + 9.0).w, -0.45, 0.70) * (1.0 - smoothstep(2.4, 3.6, T0)); } // a molten world has seas and colder shores
  s.lunar = 0.4; s.rough = 0.9; s.f0 = 0.04; s.emit = vec3f(0.0); s.grad = vec3f(0.0);
  let p = x + seed * 7.31;
  // relief and tone from a few octaves, each faded out before it gets finer than a pixel
  var h = 0.0; var g = vec3f(0.0); var a = 1.0; var f = 5.0;
  for (var i = 0; i < 7; i++) {
    let k = a * (1.0 - smoothstep(0.22, 0.5, px * f));
    if (k > 0.001) { let n = gnoise(p * f + f32(i) * 11.7); h += k * n.w; g += k * n.xyz * 0.16; }
    a *= 0.6; f *= 2.13;
  }
  s.grad = g;
  let tone = clamp(0.5 + 0.42 * h, 0.0, 1.0);
  switch (mat) {
    case 1u: { s.albedo = mix(vec3f(0.20, 0.185, 0.175), vec3f(0.46, 0.43, 0.40), tone); s.f0 = 0.5; s.rough = 0.42; s.lunar = 0.0; }
    case 2u: { let c = cells(p * 6.0); let crack = 1.0 - smoothstep(0.0, 0.09, c.y - c.x); s.albedo = mix(vec3f(0.70, 0.78, 0.84), vec3f(0.95, 0.97, 0.98), tone) * (1.0 - 0.35 * crack * (1.0 - smoothstep(0.02, 0.09, px * 6.0))); s.rough = 0.38; s.f0 = 0.05; s.lunar = 0.2; }
    case 3u: { let b = 0.5 + 0.5 * sin(p.z * 17.0 + h * 1.5 + sin(p.z * 41.0) * 0.6); s.albedo = mix(vec3f(0.62, 0.47, 0.34), vec3f(0.90, 0.83, 0.72), b); s.grad = vec3f(0.0); s.lunar = 0.0; s.rough = 1.0; }
    default: { s.albedo = mix(vec3f(0.12, 0.105, 0.095), vec3f(0.36, 0.315, 0.275), tone); }
  }
  if (mat == 3u) { s.emit = blackbody(T * 0.55) * 0.8; return s; }
  // Hot matter: crust plates float on melt. Cooler regions show more crust; the seams between plates glow longest.
  let hot = smoothstep(0.75, 1.15, T);
  if (hot > 0.0) {
    let warp = vec3f(gnoise(p * 9.0).w, gnoise(p * 9.0 + 31.0).w, gnoise(p * 9.0 + 57.0).w) * 0.045;
    var c = cells((p + warp) * 15.0);
    var seam = c.y - c.x;
    let fine = 1.0 - smoothstep(0.12, 0.4, px * 47.0);
    if (fine > 0.01) { let c2 = cells((p + warp * 0.6) * 47.0); seam = mix(seam, min(seam, (c2.y - c2.x) * 0.75 + 0.05), fine * 0.75); }
    let crusted = 1.0 - smoothstep(1.5, 2.5, T + 0.35 * h); // share of the surface under crust
    let plate = smoothstep(0.02, 0.26, seam) * crusted;
    let blurFade = 1.0 - smoothstep(0.15, 0.5, px * 15.0);
    let cover = mix(crusted * 0.72, plate, blurFade);
    let crustT = T * (0.52 + 0.16 * tone); let meltT = T * (1.02 + 0.10 * h);
    s.emit = mix(blackbody(meltT), blackbody(crustT), cover) * hot;
    s.albedo = mix(s.albedo, mix(vec3f(0.10, 0.045, 0.03), vec3f(0.055, 0.048, 0.045), cover), hot);
    s.grad = mix(g, g * 0.5, hot);
  }
  return s;
}
`;

export const SURFACE_BINDINGS = /* wgsl */ `
@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(1) var<storage, read> bodies: array<Body>;
@group(0) @binding(2) var smp: sampler;
@group(0) @binding(3) var ringSmp: sampler;
@group(1) @binding(0) var tA: texture_2d<f32>;
@group(1) @binding(1) var tH: texture_2d<f32>;
@group(1) @binding(2) var tB: texture_2d<f32>;
@group(1) @binding(3) var tC: texture_2d<f32>;
@group(1) @binding(4) var tD: texture_2d<f32>;
@group(1) @binding(5) var ringTex: texture_2d<f32>;
`;

export const LOOKS = /* wgsl */ `
struct Geo { X: vec3f, uv: vec2f, gx: vec2f, gy: vec2f, E: vec3f, Nn: vec3f, px: f32, blur: f32 };
fn uvOf(X: vec3f) -> vec2f { return vec2f(atan2(X.y, X.x) / (2.0 * PI) + 0.5, acos(clamp(X.z, -1.0, 1.0)) / PI); }
fn uvGrad(X: vec3f, d: vec3f) -> vec2f {
  let r2 = max(X.x * X.x + X.y * X.y, 1e-6);
  return vec2f((X.x * d.y - X.y * d.x) / r2 / (2.0 * PI), -d.z / sqrt(r2) / PI);
}
fn geoOf(X: vec3f, dx: vec3f, dy: vec3f, blur: f32) -> Geo {
  var g: Geo; g.X = X; g.uv = uvOf(X); g.gx = uvGrad(X, dx); g.gy = uvGrad(X, dy); g.blur = blur;
  let h = max(sqrt(X.x * X.x + X.y * X.y), 1e-4);
  g.E = vec3f(-X.y, X.x, 0.0) / h; g.Nn = cross(X, g.E); g.px = max(length(dx), length(dy));
  return g;
}
/** Map lookup. A body that turns far within one frame is averaged along its rotation instead of flickering. */
fn look(t: texture_2d<f32>, g: Geo) -> vec4f {
  if (g.blur < 0.004) { return textureSampleGrad(t, smp, g.uv, g.gx, g.gy); }
  let n = clamp(i32(g.blur / 0.05) + 2, 2, 14); var s = vec4f(0.0); let w = g.blur / (2.0 * PI);
  let gx = vec2f(abs(g.gx.x) + w / f32(n) * 0.7, g.gx.y);
  for (var i = 0; i < n; i++) { s += textureSampleGrad(t, smp, g.uv + vec2f(((f32(i) + 0.5) / f32(n) - 0.5) * w, 0.0), gx, g.gy); }
  return s / f32(n);
}
fn hAt(uv: vec2f, lod: f32) -> f32 { return textureSampleLevel(tH, smp, uv, lod).r * 0.001; }
/** Slope of the relief map in the tangent plane; heights are in body radii. */
fn slope(g: Geo, uv: vec2f, span: vec2f) -> vec3f {
  let size = vec2f(textureDimensions(tH)); let foot = max(length(vec2f(g.gx.x, g.gy.x)) * size.x, length(vec2f(g.gx.y, g.gy.y)) * size.y);
  let lod = clamp(log2(max(foot * 0.8, 1e-6)), 0.0, 9.0);
  let e = max(1.0, exp2(lod)) * 0.8 / size;
  let cl = max(sqrt(g.X.x * g.X.x + g.X.y * g.X.y), 0.03);
  let dE = (hAt(uv + vec2f(e.x, 0.0), lod) - hAt(uv - vec2f(e.x, 0.0), lod)) / (2.0 * e.x * span.x * cl);
  let dN = (hAt(uv - vec2f(0.0, e.y), lod) - hAt(uv + vec2f(0.0, e.y), lod)) / (2.0 * e.y * span.y);
  return g.E * dE + g.Nn * dN;
}
/** Fine relief below the resolution of the maps, so a surface stays crisp when seen from low altitude. */
fn detail(g: Geo, f0: f32, amp: f32) -> vec4f {
  var f = f0; var a = amp; var r = vec4f(0.0);
  for (var i = 0; i < 6; i++) {
    let k = 1.0 - smoothstep(0.18, 0.45, g.px * f);
    if (k <= 0.0) { break; }
    let n = gnoise(g.X * f); r += vec4f(n.xyz, n.w) * a * k; f *= 2.07; a *= 0.62;
  }
  return r;
}
/** Small bowl craters with raised rims, three sizes. Returns gradient and height. */
fn craters(g: Geo, f0: f32, amp: f32) -> vec4f {
  var r = vec4f(0.0); var f = f0; var a = amp;
  for (var o = 0; o < 3; o++) {
    let k = 1.0 - smoothstep(0.10, 0.28, g.px * f);
    if (k <= 0.0) { break; }
    let p = g.X * f; let i = vec3i(floor(p)); let q = fract(p);
    for (var z = -1; z <= 1; z++) { for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) {
      let c = vec3i(x, y, z); let h = rnd3(i + c); let d = q - vec3f(c) - 0.2 - 0.6 * h; let rad = 0.10 + 0.30 * h.x * h.x; let l = length(d);
      if (l < rad * 1.6 && h.z > 0.35) {
        let t = l / rad; let dir = d / max(l, 1e-4);
        // profile h(t): a parabolic bowl that rolls over a soft rim into an apron
        let age = 0.35 + 0.65 * h.y; let rim = exp(-pow((t - 1.0) / 0.28, 2.0)); let inside = 1.0 - smoothstep(0.80, 1.12, t);
        r += vec4f(dir * (1.9 * t * inside - 1.5 * rim * (t - 1.0) / 0.28), -0.35 * inside + 0.12 * rim) * a * k * age;
      }
    } } }
    f *= 2.6; a *= 0.75;
  }
  return r;
}
/** Shadow cast by relief: marches the height map towards the light. */
fn reliefShadow(g: Geo, uv: vec2f, span: vec2f, L: vec3f, relief: f32) -> f32 {
  let mu = dot(g.X, L);
  if (mu > 0.55 || mu < -0.05) { return 1.0; }
  let Lt = L - g.X * mu; let cl = max(sqrt(g.X.x * g.X.x + g.X.y * g.X.y), 0.05); let lt = max(length(Lt), 1e-3);
  let dir = vec2f(dot(Lt, g.E) / cl / span.x, -dot(Lt, g.Nn) / span.y) / lt;
  let h0 = hAt(uv, 0.0); var occ = 0.0; let tanL = max(mu, 0.0) / lt;
  var s = max(g.px * 1.5, 0.0006);
  for (var i = 0; i < 18; i++) {
    let h = hAt(uv + dir * s, clamp(log2(s * 160.0), 0.0, 4.0));
    let over = ((h - h0) * relief - 0.5 * s * s - s * tanL) / (s * 0.05 + 2e-4);
    occ = max(occ, clamp(over, 0.0, 1.0)); s *= 1.32;
  }
  return 1.0 - occ;
}
`;

export const SURFACE_FS = /* wgsl */ `
fn brdf(N: vec3f, V: vec3f, L: vec3f, rough: f32, f0: f32, lunar: f32, wrap: f32) -> vec2f {
  let c = dot(N, L); let nl = softCos(c, wrap); let nv = max(dot(N, V), 0.02);
  // Lunar-Lambert (McEwen): regolith is brighter at the limb than a matt ball
  let diff = mix(nl, 1.32 * nl / (nl + nv + 1e-3) * smoothstep(0.0, 0.10, nl + 0.02), lunar);
  let H = normalize(V + L); let nh = max(dot(N, H), 0.0); let vh = max(dot(V, H), 0.0);
  let a = rough * rough; let a2 = a * a; let d = nh * nh * (a2 - 1.0) + 1.0; let D = a2 / (PI * d * d);
  let k = a * 0.5; let G = 1.0 / ((nv * (1.0 - k) + k) * (max(nl, 0.0) * (1.0 - k) + k) * 4.0);
  let Fr = f0 + (1.0 - f0) * pow(1.0 - vh, 5.0);
  return vec2f(diff, D * G * Fr * nl * PI);
}
fn bandWind(lat: f32) -> f32 { return sin(lat * 13.5) * 0.7 + sin(lat * 27.0 + 0.6) * 0.35 + 1.1 * exp(-lat * lat * 60.0); }

/** P: point relative to the body centre in drawn radii; X: material direction (unit); N0w: smooth normal; M: material -> world. */
fn shadeBody(B: Body, P: vec3f, X: vec3f, N0w: vec3f, V: vec3f, g0: Geo, M: mat3x3f) -> vec3f {
  var g = g0;
  let kind = B.ids.x;
  var s: Surf; s.rough = 0.95; s.f0 = 0.035; s.lunar = 0.45; s.emit = vec3f(0.0); s.grad = vec3f(0.0); s.albedo = vec3f(0.4);
  var wrap = 0.012; var night = vec3f(0.0); var selfSh = 1.0; var cloud = 0.0; var glint = 0.0; var haze = 0.0;
  let L0 = B.light[0].dir; let Lm = normalize(L0 * M); // light in the material frame
  let relief = B.shape.y;
  switch (kind) {
    case 0u: { // rock with a measured relief map
      s.albedo = look(tA, g).rgb;
      let span = vec2f(2.0 * PI, PI);
      var sl = slope(g, g.uv, span);
      let fade = 1.0 - smoothstep(0.02, 0.3, g.blur);
      if (B.ids.w == 1u) {
        // Mars: Valles Marineris, 52 x 18 degrees from longitude 270 E and latitude 0 southwards, under 1 km per texel
        let c = vec2f((g.uv.x - 0.25) * 360.0 / 52.0, (g.uv.y - 0.5) * 180.0 / 18.0);
        let e = smoothstep(0.0, 0.035, c.x) * smoothstep(1.0, 0.965, c.x) * smoothstep(0.0, 0.08, c.y) * smoothstep(1.0, 0.92, c.y);
        if (e > 0.0) {
          let k = vec2f(360.0 / 52.0, 10.0);
          s.albedo = mix(s.albedo, textureSampleGrad(tB, smp, c, g.gx * k, g.gy * k).rgb, e);
          let size = vec2f(textureDimensions(tC)); let lod = clamp(log2(max(max(length(g.gx * k * size), length(g.gy * k * size)) * 0.8, 1e-6)), 0.0, 8.0);
          let o = max(1.0, exp2(lod)) * 0.8 / size; let cl = max(length(X.xy), 0.05); let sp = vec2f(52.0, 18.0) * PI / 180.0;
          let dE = (textureSampleLevel(tC, smp, c + vec2f(o.x, 0.), lod).r - textureSampleLevel(tC, smp, c - vec2f(o.x, 0.), lod).r) * 0.001 / (2.0 * o.x * sp.x * cl);
          let dN = (textureSampleLevel(tC, smp, c - vec2f(0., o.y), lod).r - textureSampleLevel(tC, smp, c + vec2f(0., o.y), lod).r) * 0.001 / (2.0 * o.y * sp.y);
          sl = mix(sl, g.E * dE + g.Nn * dN, e);
          // shadows of the canyon walls from the fine relief
          let mu = dot(X, Lm); let Lt = Lm - X * mu; let lt = max(length(Lt), 1e-3); let dir = vec2f(dot(Lt, g.E) / cl / sp.x, -dot(Lt, g.Nn) / sp.y) / lt;
          let h0 = textureSampleLevel(tC, smp, c, 0.0).r; var occ = 0.0; var st = max(g.px * 1.3, 0.00035); let ta = max(mu, 0.0) / lt;
          for (var i = 0; i < 24; i++) {
            let h = textureSampleLevel(tC, smp, c + dir * st, clamp(log2(st * 900.0), 0.0, 4.0)).r;
            occ = max(occ, clamp(((h - h0) * 0.001 * relief - st * ta - 0.5 * st * st) / (st * 0.045 + 1.2e-4), 0.0, 1.0)); st *= 1.24;
          }
          selfSh = mix(1.0, 1.0 - occ, e);
        }
      }
      if (selfSh > 0.999) { selfSh = mix(1.0, reliefShadow(g, g.uv, span, Lm, relief), fade); }
      s.grad = sl * relief * fade;
      let d = detail(g, 420.0, 0.11 * B.tint.x) + craters(g, 260.0, 0.085 * B.tint.y);
      s.grad += d.xyz - X * dot(d.xyz, X); s.albedo *= 1.0 + d.w * 0.55;
      s.lunar = B.tint.z;
    }
    case 1u: { // Earth
      let day = look(tA, g).rgb; let sea = look(tD, g).r;
      let cl = max(length(X.xy), 0.03);
      let sl = slope(g, g.uv, vec2f(2.0 * PI, PI));
      let c = look(tB, g).r; cloud = smoothstep(0.06, 0.92, c);
      // clouds sit above the ground: their shadow falls away from the Sun
      let muL = dot(X, Lm); let Lt = Lm - X * muL; let sh = Lt * (0.0021 / max(muL, 0.16));
      var gs = g; gs.uv += vec2f(dot(sh, g.E) / cl / (2.0 * PI), -dot(sh, g.Nn) / PI); gs.gx *= 1.6; gs.gy *= 1.6;
      let cs = smoothstep(0.05, 0.95, look(tB, gs).r);
      let ocean = mix(vec3f(0.0035, 0.0115, 0.034), day * 0.24, 0.14 + 0.45 * smoothstep(0.05, 0.4, day.g));
      let land = pow(day, vec3f(1.06)) * 0.92;
      let ground = mix(land, ocean, sea) * (1.0 - 0.62 * cs * smoothstep(0.0, 0.2, muL));
      s.albedo = mix(ground, vec3f(0.93, 0.94, 0.95) * (0.66 + 0.40 * c), cloud);
      // a little relief for the cloud tops, from their own brightness
      let e = max(g.px * 0.22, 0.00012);
      let c1 = textureSampleGrad(tB, smp, g.uv + vec2f(e / cl, 0.0), g.gx, g.gy).r; let c2 = textureSampleGrad(tB, smp, g.uv - vec2f(0.0, e * 2.0), g.gx, g.gy).r;
      let cg = (g.E * (c1 - c) + g.Nn * (c2 - c)) / (e * 2.0 * PI) * 0.0021;
      let still = 1.0 - smoothstep(0.02, 0.3, g.blur);
      s.grad = mix(sl * relief * (1.0 - sea), cg, cloud) * still;
      s.lunar = 0.10; wrap = 0.05;
      glint = sea * (1.0 - cloud) * (1.0 - 0.8 * cs); s.rough = 0.26; s.f0 = 0.02;
      // city lights, broken into a fine web below the resolution of the map
      let n0 = look(tC, g).r; let near = 1.0 - smoothstep(0.0002, 0.0009, g.px);
      let web = 0.55 + 0.9 * pow(clamp(0.5 + 0.8 * gnoise(X * 1900.0).w, 0.0, 1.0), 2.0);
      night = vec3f(1.0, 0.66, 0.34) * (pow(n0, 1.35) * 2.0 + 0.45 * n0 * n0 * n0) * mix(1.0, web, near * 0.7) * smoothstep(0.10, -0.13, muL) * (1.0 - 0.86 * cloud) * B.atmo.z;
    }
    case 2u, 3u, 7u: { // banded giants: the map drifts with the winds of each latitude, in two overlapping phases
      let lat = asin(clamp(X.z, -1.0, 1.0)); let w = bandWind(lat); let amp = select(0.030, 0.018, kind == 3u) * F.warp;
      let t0 = fract(F.misc.x); let t1 = fract(F.misc.x + 0.5); let k = abs(t0 * 2.0 - 1.0);
      // swirls: a slowly turning warp that also adds detail below the map's resolution
      let sw = vec3f(X.xy * 9.0, X.z * 34.0); let n1 = gnoise(sw + vec3f(0.0, 0.0, F.misc.y)); let n2 = gnoise(sw * 2.7 + 7.0);
      let fineK = 1.0 - smoothstep(0.0004, 0.0024, g.px); var n3 = 0.0; var n4 = 0.0;
      if (fineK > 0.01) { n3 = gnoise(vec3f(X.xy * 95.0, X.z * 330.0) + n2.w * 1.7).w * fineK; n4 = gnoise(vec3f(X.xy * 260.0, X.z * 760.0) + n3 * 2.0 + n2.w).w * fineK; }
      let wa = vec2f(n1.w * 0.0011 + n2.w * 0.0007 + n3 * 0.0009, n2.w * 0.0009 + n3 * 0.0010 + n4 * 0.0005) * smoothstep(1.35, 1.0, abs(lat)) * select(1.0, 0.5, kind == 3u);
      var a = g; a.uv += vec2f((t0 - 0.5) * w * amp, 0.0) + wa; var b = g; b.uv += vec2f((t1 - 0.5) * w * amp, 0.0) + wa;
      var c = mix(look(tA, a).rgb, look(tA, b).rgb, k) * (1.0 + 0.10 * n3 + 0.07 * n4);
      if (kind == 7u) { // Neptune, paler than the famous enhanced pictures
        let l = dot(c, vec3f(0.2, 0.6, 0.2));
        let streak = pow(clamp(gnoise(vec3f(X.xy * 2.1, X.z * 19.0) + n1.w * 0.5).w - 0.34, 0.0, 1.0), 1.7) * smoothstep(0.42, 0.12, abs(abs(lat) - 0.50)) * (0.6 + 0.8 * n2.w);
        c = mix(vec3f(0.155, 0.330, 0.545), vec3f(0.275, 0.485, 0.680), clamp(l * 3.2, 0.0, 1.0)) * (0.92 + 0.10 * sin(lat * 9.0)) + vec3f(0.55, 0.60, 0.62) * streak + clamp(c - vec3f(0.17, 0.30, 0.62), vec3f(0.0), vec3f(1.0)) * 1.2;
      }
      if (kind == 3u) { // Saturn: butterscotch in the middle, cooler and greener towards the poles
        let l = dot(c, vec3f(0.3, 0.5, 0.2)); let p = smoothstep(0.35, 1.25, abs(lat)); c = mix(vec3f(l), c, 1.25) * mix(vec3f(1.03, 0.915, 0.70), vec3f(0.86, 0.915, 0.84), p) * (0.93 + 0.09 * sin(lat * 23.0 + 0.4) + 0.05 * sin(lat * 61.0));
      } else { c *= 0.98; }
      s.albedo = max(c, vec3f(0.0)); s.lunar = 0.0; wrap = 0.07; haze = 1.0;
    }
    case 4u: { // Venus: cloud first, surface never
      let c = look(tA, g).rgb; let l = dot(c, vec3f(0.3, 0.6, 0.1)); let soft = gnoise(vec3f(X.xy * 2.0, X.z * 7.0) + 3.0).w;
      s.albedo = mix(vec3f(0.70, 0.545, 0.375), vec3f(0.93, 0.885, 0.80), smoothstep(0.16, 0.66, l + 0.05 * soft)); s.lunar = 0.0; wrap = 0.16; haze = 1.0;
    }
    case 5u: { // Titan: a globe that is all haze
      let lat = X.z; let b = 0.5 + 0.5 * sin(lat * 7.0 + 0.5);
      s.albedo = mix(vec3f(0.74, 0.40, 0.085), vec3f(0.86, 0.52, 0.135), 0.45 + 0.35 * lat + 0.12 * b + 0.03 * gnoise(vec3f(X.xy * 2.0, lat * 9.0)).w); s.lunar = 0.0; wrap = 0.24; haze = 1.0;
    }
    case 6u: { // Uranus: calm, pale, a brighter pole
      let pole = smoothstep(0.35, 0.95, X.z * sign(Lm.z + 1e-4)); let b = 0.5 + 0.5 * sin(X.z * 21.0 + 1.3); let n = gnoise(vec3f(X.xy * 3.0, X.z * 24.0)).w;
      s.albedo = mix(vec3f(0.47, 0.70, 0.745), vec3f(0.66, 0.83, 0.845), 0.35 + 0.45 * pole + 0.05 * b + 0.035 * n); s.lunar = 0.0; wrap = 0.10; haze = 1.0;
    }
    case 8u: { // icy and volcanic moons: a photographed map whose tones also give relief
      let c = look(tA, g); s.albedo = c.rgb; let lw = vec3f(0.3, 0.6, 0.1); let l = dot(c.rgb, lw);
      let e = max(g.px * 0.30, 0.0004); let cl = max(length(X.xy), 0.03);
      let lE = dot(textureSampleGrad(tA, smp, g.uv + vec2f(e / cl / (2.0 * PI), 0.0), g.gx, g.gy).rgb, lw); let lN = dot(textureSampleGrad(tA, smp, g.uv - vec2f(0.0, e / PI), g.gx, g.gy).rgb, lw);
      let bump = (g.E * (lE - l) + g.Nn * (lN - l)) * (B.tint.x * 0.0045 / e); s.grad = bump / (1.0 + 1.6 * length(bump)) * (1.0 - smoothstep(0.02, 0.3, g.blur));
      let d = detail(g, 300.0, 0.10 * B.tint.y) + craters(g, 190.0, 0.07 * B.tint.z); s.grad += d.xyz - X * dot(d.xyz, X); s.albedo *= 1.0 + d.w * 0.30;
      s.lunar = 0.35; s.rough = 0.62; s.f0 = 0.03;
    }
    case 9u: { // small irregular bodies
      let d = detail(g, 5.0, 0.16) + craters(g, 3.1, 0.30); let t = clamp(0.5 + 0.35 * gnoise(X * 3.0 + B.tint.w * 9.0).w + d.w * 0.2, 0.0, 1.0);
      s.albedo = B.tint.rgb * mix(0.72, 1.25, t); s.grad = d.xyz - X * dot(d.xyz, X);
      if (B.ids.w == 2u) { // Ceres: measured relief and the bright salts of Occator crater
        s.grad = slope(g, g.uv, vec2f(2.0 * PI, PI)) * relief + s.grad * 0.35;
        let o = max(0.0, 1.0 - acos(clamp(dot(X, vec3f(0.470, -0.811, 0.342)), -1.0, 1.0)) / 0.055); s.albedo += vec3f(0.55, 0.56, 0.58) * o * o;
      }
      s.lunar = 0.55;
    }
    default: {
      s = matterLook(B.ids.y, B.state.x, X, g.px, B.tint.w); let st = s.grad; s.grad = st - X * dot(st, X);
      if (B.ids.y == 3u) { haze = 1.0; wrap = 0.08; }
    }
  }
  // frost from the freezer, warmth from the torch
  let frost = B.state.y;
  if (frost > 0.0) {
    let n = 0.62 + 0.30 * gnoise(X * 4.3).w + 0.17 * gnoise(X * 15.0).w + 0.08 * gnoise(X * 60.0).w - 0.42 * abs(X.z); let f = smoothstep(n - 0.10, n + 0.14, frost * 1.32 - 0.12); // it creeps in from the poles
    s.albedo = mix(s.albedo, vec3f(0.84, 0.89, 0.93), f * 0.9); s.rough = mix(s.rough, 0.45, f); glint *= 1.0 - f; night *= 1.0 - f; cloud *= 1.0 - f;
  }
  var hotT = B.state.z; if (hotT > 1.9 && haze < 0.5) { let q = seethe(X * 0.7 + B.tint.w, g.px, F.time * 0.8); hotT *= 1.0 + smoothstep(1.9, 3.0, hotT) * (0.36 * q.x - 0.20 * q.y); }
  if (hotT > 0.45 && haze > 0.5 && kind != 10u) { // clouds lit from within by the hot gas beneath, in rolling cells
    let q = seethe(X, g.px, F.time); let f = smoothstep(0.7, 2.0, hotT * (1.0 + 0.30 * q.x)); let soot = q.y * (1.0 - 0.75 * smoothstep(1.8, 4.0, hotT)); s.emit += blackbody(min(hotT, 6.0) * 0.60 * (1.0 + 0.30 * q.x)) * f * (1.0 - 0.86 * soot); s.albedo *= 1.0 - f * mix(0.55, 0.8, soot);
  } else if (hotT > 0.45 && kind != 10u) {
    let m = matterLook(select(0u, 3u, haze > 0.5), hotT, X, g.px, B.tint.w); let f = smoothstep(0.62, 1.25, hotT);
    s.albedo = mix(s.albedo, m.albedo, f); s.emit += m.emit; night *= 1.0 - f; glint *= 1.0 - f;
  }

  let scorch = B.atmo.w;
  if (scorch > 0.0 && haze > 0.5 && kind != 10u) { // a dark bruise of dust and soot in the clouds
    let n = 0.5 + 0.4 * gnoise(vec3f(X.xy * 8.0, X.z * 21.0)).w + 0.25 * gnoise(vec3f(X.xy * 25.0, X.z * 60.0)).w; let f = smoothstep(0.04, 0.75, scorch * (0.6 + 0.8 * n)); s.albedo *= mix(vec3f(1.0), vec3f(0.33, 0.26, 0.22) * (0.65 + 0.7 * n), f);
  } else if (scorch > 0.0 && kind != 10u) {
    let m = matterLook(select(0u, 3u, haze > 0.5), max(hotT, 0.0), X, g.px, B.tint.w); let f = smoothstep(0.08, 0.6, scorch);
    s.albedo = mix(s.albedo, m.albedo * vec3f(0.62, 0.56, 0.53), f); s.grad = mix(s.grad, m.grad - X * dot(m.grad, X), f); night *= 1.0 - f; glint *= 1.0 - f; cloud *= 1.0 - f; s.lunar = mix(s.lunar, 0.4, f); selfSh = mix(selfSh, 1.0, f);
  }
  let Nm = normalize(X - s.grad); let N = normalize(N0w + M * (Nm - X));
  let at = atmoOf(u32(B.atmo.x)); let hasAir = B.atmo.x > 0.5;
  var col = s.emit + night;
  for (var i = 0u; i < 2u; i++) {
    let Li = B.light[i];
    if (Li.color.x + Li.color.y + Li.color.z <= 0.0) { continue; }
    let L = Li.dir; let c0 = dot(N0w, L);
    if (c0 < -0.28) { continue; }
    var vis = 1.0;
    for (var k = 0u; k < 4u; k++) { vis = min(vis, sphereShadow(B.occ[k].xyz - P, B.occ[k].w, L, Li.ang)); }
    if (B.ringN.w > 0.0) { // the ring's shadow
      let dn = dot(L, B.ringN.xyz); let t = -dot(P, B.ringN.xyz) / select(dn, 1e-4, abs(dn) < 1e-4);
      if (t > 0.0) { let a = ringProfile(length(P + L * t), B.ringR.x, B.ringR.y, B.ringR.z, max(3.5, log2(max(g.px / max(abs(dn), 0.03) / (B.ringR.y - B.ringR.x) * 8192.0, 1.0)) + 1.0)); vis *= mix(1.0, pow(1.0 - min(a.a, 0.985), 0.75 / max(abs(dn), 0.25)), min(B.ringN.w, 1.0) * (1.0 - B.state.w)); }
    }
    var tint = vec3f(1.0);
    if (hasAir) { tint = sunThrough(at, 1.0004, max(c0, -0.12)); if (haze > 0.5) { tint = mix(vec3f(1.0), tint / max(tint.g, 0.35), 0.35); } }
    let e = brdf(N, V, L, s.rough, s.f0, s.lunar, wrap + Li.ang);
    let horizon = smoothstep(-wrap - 0.02, wrap + 0.05, c0); let ss = select(1.0, selfSh, i == 0u);
    var d = e.x; var sp = e.y;
    if (haze > 0.5) { d = softCos(c0, wrap) * mix(1.0, 0.80 + 0.32 * max(dot(N0w, V), 0.0), 0.8); sp = 0.0; }
    if (kind == 1u) { sp *= glint * 0.55 * (0.75 + 0.5 * gnoise(X * 700.0).w); } else if (kind == 0u || kind == 8u || kind == 9u) { sp *= 0.35; }
    col += Li.color * vis * tint * (s.albedo * d + sp) * horizon * ss;
    if (kind == 1u) { col += Li.color * vis * s.albedo * vec3f(0.030, 0.046, 0.075) * smoothstep(-0.16, 0.35, c0); } // light from the sky
  }
  let bn = max(dot(N0w, B.bounce.xyz) * 0.6 + 0.4 * max(dot(N, B.bounce.xyz), 0.0), 0.0); col += s.albedo * B.bounceColor.rgb * B.bounce.w * bn;
  if (B.ringN.w > 0.0) { let k = dot(N0w, B.ringN.xyz) * sign(dot(L0, B.ringN.xyz)); col += s.albedo * vec3f(1.0, 0.90, 0.74) * abs(dot(L0, B.ringN.xyz)) * 0.075 * B.ringN.w * (1.0 - B.state.w) * B.light[0].color * (smoothstep(-0.05, 0.7, k) + 0.30 * smoothstep(-0.05, 0.7, -k)); } // light thrown back by the rings
  // the night side stays readable as a sphere
  let rim = pow(1.0 - max(dot(N0w, V), 0.0), 2.0); col += (s.albedo + 0.03) * (0.0030 + 0.0075 * rim) * vec3f(0.80, 0.92, 1.18) * F.misc.w;
  return col;
}
`;

export const PLANET = FRAME + NOISE + BODY + GLOW + ATMO + SURFACE_BINDINGS + RINGFN + MATTER + LOOKS + SURFACE_FS + /* wgsl */ `
struct V { @builtin(position) pos: vec4f, @location(0) P: vec3f, @location(1) X: vec3f, @location(2) N: vec3f, @location(3) @interpolate(flat) id: u32 };
/** Outline of bodies too small to be round: low-frequency lobes and a few big dents. */
fn lump(X: vec3f, seed: f32, amount: f32) -> f32 {
  let p = X * 1.35 + seed * 5.7; let a = gnoise(p).w * 0.62 + gnoise(p * 2.3 + 4.0).w * 0.30 + gnoise(p * 5.1 + 9.0).w * 0.11;
  let c = cells(X * 1.9 + seed * 3.1); return amount * (a * 0.55 - 0.32 * pow(max(0.0, 1.0 - c.x * 1.5), 2.0));
}
fn bodyPoint(B: Body, X: vec3f) -> vec3f {
  var h = 0.0;
  if (B.shape.w > 0.0) { if (B.ids.w >= 2u) { h = textureSampleLevel(tH, smp, uvOf(X), 1.0).r * 0.001 * B.shape.w; } else { h = lump(X, B.tint.w, B.shape.w); } }
  return X * vec3f(1.0, 1.0, B.shape.x) * (1.0 + h);
}
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) id: u32) -> V {
  let B = bodies[id]; let grid = u32(B.bounceColor.w); let w = grid + 1u; let f = vi / (w * w); let r = vi % (w * w);
  let X = gridDir(f, r % w, r / w, grid); let L = bodyPoint(B, X); let P = qrot(B.q, L);
  var N = X / vec3f(1.0, 1.0, B.shape.x);
  if (B.shape.w > 0.0) { // normal of the irregular outline, from its own slope
    let t = normalize(cross(X, select(vec3f(0., 0., 1.), vec3f(1., 0., 0.), abs(X.z) > 0.9))); let b = cross(X, t); let e = 0.014;
    N = cross(bodyPoint(B, normalize(X + t * e)) - L, bodyPoint(B, normalize(X + b * e)) - L);
  }
  var o: V; o.P = P; o.X = X; o.N = qrot(B.q, normalize(N)); o.id = id; o.pos = F.viewProj * vec4f(B.center + P * B.R, 1.0); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let B = bodies[v.id]; let X = normalize(v.X); let dx = dpdx(v.X); let dy = dpdy(v.X);
  let M = mat3x3f(qrot(B.q, vec3f(1., 0., 0.)), qrot(B.q, vec3f(0., 1., 0.)), qrot(B.q, vec3f(0., 0., 1.)));
  let V = normalize(-(B.center + v.P * B.R));
  return vec4f(shadeBody(B, v.P, X, normalize(v.N), V, geoOf(X, dx, dy, B.shape.z), M) * F.exposure, 1.0);
}
`;
