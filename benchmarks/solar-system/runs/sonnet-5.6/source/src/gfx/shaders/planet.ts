// Surface shader of every solid or cloud-topped body, its atmosphere shell, and
// Saturn's ring disc. All lighting happens in the body's own frame in units of
// its radius, so shadows use true geometry whatever the display scale is.

import { COMMON } from './common';

export const BODY_STRUCT = /* wgsl */ `
struct BodyU {
  model: mat4x4f,
  axisX: vec4f,
  axisY: vec4f,
  axisZ: vec4f,      // ring axis, lighting frame
  sunDir: vec4f,     // to the sun, body frame; w: light intensity
  camObj: vec4f,     // camera position, body frame, radii
  shape: vec4f,      // style, flattening, height scale (radii), height zero
  anim: vec4f,       // time, cloud drift, sun angular radius, spin blur (rad)
  ring: vec4f,       // inner, outer (radii), unused, has ring
  info: vec4f,       // caster count, highlight, airless, seed
  casters: array<vec4f, 6>,
  rayleigh: vec4f,   // scattering per radius, scale height (radii)
  mie: vec4f,        // scattering per radius, scale height (radii)
  atmo: vec4f,       // top (radii), asymmetry g, airglow, has atmosphere
  shineDir: vec4f,   // toward the parent planet, body frame
  shine: vec4f,      // its reflected light (rgb) and strength
  extra: vec4f,      // molten surface (K), frost 0..1, unused, unused
  tint: vec4f,       // rgb multiplier (colour of a star, or of a changed material), w: how much
};
`;

export const PLANET_COMMON = /* wgsl */ `
${COMMON}
${BODY_STRUCT}
@group(0) @binding(0) var<uniform> C: Camera;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var clampSamp: sampler;
@group(1) @binding(0) var<uniform> B: BodyU;
@group(1) @binding(1) var texAlbedo: texture_2d<f32>;
@group(1) @binding(2) var texNormal: texture_2d<f32>;
@group(1) @binding(3) var texAux: texture_2d<f32>;    // height or night lights
@group(1) @binding(4) var texCloud: texture_2d<f32>;
@group(1) @binding(5) var texWater: texture_2d<f32>;
@group(1) @binding(6) var texRing: texture_2d<f32>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) obj: vec3f,     // surface point in the lighting frame, radii
  @location(1) dir: vec3f,     // rest direction: where the maps are read
  @location(2) rot: vec4f,     // rest frame to lighting frame
  @location(3) heat: f32,      // surface temperature of struck matter, K
  @location(4) tear: f32,      // above 1 the skin has torn apart here
  @location(5) cut: f32,       // above 0: removed by the X-ray plane
};

fn uvOf(d: vec3f) -> vec2f {
  return vec2f(atan2(d.y, d.x) / TAU + 0.5, acos(clamp(d.z, -1.0, 1.0)) / PI);
}

// The surface at rest, relief and flattening included, in body radii.
fn restPoint(dir: vec3f) -> vec3f {
  var p = dir;
  if (B.shape.z > 0.0) {
    let h = textureSampleLevel(texAux, samp, uvOf(dir), 0.0).r;
    p = dir * (1.0 + (h - B.shape.w) * B.shape.z);
  }
  p.z *= 1.0 - B.shape.y;
  return p;
}

struct UV { uv: vec2f, dx: vec2f, dy: vec2f };

fn surfaceUV(d: vec3f) -> UV {
  let ddx = dpdx(d);
  let ddy = dpdy(d);
  let c2 = max(d.x * d.x + d.y * d.y, 1e-6);
  let c = sqrt(c2);
  var u: UV;
  u.uv = uvOf(d);
  u.dx = vec2f((d.x * ddx.y - d.y * ddx.x) / c2 / TAU, -ddx.z / c / PI);
  u.dy = vec2f((d.x * ddy.y - d.y * ddy.x) / c2 / TAU, -ddy.z / c / PI);
  return u;
}

// Samples a map, averaging along longitude when the body turns a visible angle per frame.
fn spun(t: texture_2d<f32>, u: UV, offset: vec2f, grad: f32) -> vec4f {
  let blur = B.anim.w;
  if (blur < 0.012) {
    return textureSampleGrad(t, samp, u.uv + offset, u.dx * grad, u.dy * grad);
  }
  let n = i32(clamp(ceil(blur / 0.012), 4.0, 24.0));
  let span = min(blur, TAU) / TAU;
  let g = vec2f(max(length(u.dx), span / f32(n)), 0.0) * grad;
  var sum = vec4f(0.0);
  for (var i = 0; i < n; i++) {
    let s = (f32(i) + 0.5) / f32(n) - 0.5;
    sum += textureSampleGrad(t, samp, u.uv + offset + vec2f(s * span, 0.0), g, u.dy * grad);
  }
  return sum / f32(n);
}

// Fraction of the solar disc left visible behind a caster of angular radius rc.
fn discVisible(sep: f32, rs: f32, rc: f32) -> f32 {
  if (sep >= rs + rc) { return 1.0; }
  let cover = min(1.0, (rc * rc) / max(rs * rs, 1e-12));
  let inner = abs(rc - rs);
  if (sep <= inner) { return 1.0 - cover; }
  return mix(1.0 - cover, 1.0, smoothstep(inner, rs + rc, sep));
}

fn eclipse(p: vec3f, l: vec3f) -> f32 {
  var s = 1.0;
  let n = u32(B.info.x);
  for (var i = 0u; i < n; i++) {
    let c = B.casters[i];
    let rel = c.xyz - p;
    let d = length(rel);
    if (d <= c.w || dot(rel, l) <= 0.0) { continue; }
    let sep = acos(clamp(dot(rel / d, l), -1.0, 1.0));
    s *= discVisible(sep, B.anim.z, asin(min(c.w / d, 1.0)));
  }
  return s;
}

// Where the ray toward the Sun crosses the ring plane: radius and distance.
fn ringCrossing(p: vec3f, l: vec3f) -> vec2f {
  let n = B.axisZ.xyz;
  let ln = dot(l, n);
  let t = -dot(p, n) / select(ln, 1e-4, abs(ln) < 1e-4);
  return vec2f(length(p + l * t), t);
}

fn ringShadow(crossing: vec2f, footprint: f32, lz: f32) -> f32 {
  if (B.ring.w < 0.5 || crossing.y <= 0.0) { return 1.0; }
  let r = crossing.x;
  if (r <= B.ring.x || r >= B.ring.y) { return 1.0; }
  let span = B.ring.y - B.ring.x;
  // the penumbra widens with distance from the ring
  let width = max(footprint, crossing.y * B.anim.z * 2.0) / span;
  let tau = textureSampleGrad(texRing, clampSamp, vec2f((r - B.ring.x) / span, 0.5), vec2f(width, 0.0), vec2f(0.0, 0.0)).a * 3.0;
  return exp(-tau / max(abs(lz), 0.08));
}

// Long shadows cast by relief when the sun is low (height map only).
fn reliefShadow(d: vec3f, l: vec3f, h0: f32) -> f32 {
  let elev = dot(d, l);
  if (B.shape.z <= 0.0 || elev > 0.5 || elev < -0.05) { return 1.0; }
  var tang = l - d * elev;
  let tl = length(tang);
  if (tl < 1e-4) { return 1.0; }
  tang /= tl;
  let slope = elev / tl;
  var vis = 1.0;
  var s = 0.0015;
  for (var i = 0; i < 14; i++) {
    let q = normalize(d + tang * s);
    let h = (textureSampleLevel(texAux, samp, uvOf(q), 1.0).r - B.shape.w) * B.shape.z;
    let ray = h0 + s * slope + 0.5 * s * s;
    vis = min(vis, 1.0 - smoothstep(0.0, 0.0006 + s * 0.02, h - ray));
    s *= 1.33;
  }
  return vis;
}

fn ggx(n: vec3f, v: vec3f, l: vec3f, rough: f32, f0: f32) -> f32 {
  let h = normalize(v + l);
  let nh = max(dot(n, h), 0.0);
  let nv = max(dot(n, v), 1e-3);
  let nl = max(dot(n, l), 0.0);
  let a = rough * rough;
  let a2 = a * a;
  let d = a2 / (PI * pow(nh * nh * (a2 - 1.0) + 1.0, 2.0));
  let k = a * 0.5;
  let g = (nl / (nl * (1.0 - k) + k)) * (nv / (nv * (1.0 - k) + k));
  let f = f0 + (1.0 - f0) * pow(1.0 - max(dot(v, h), 0.0), 5.0);
  return d * g * f / (4.0 * nv * max(nl, 1e-3)) * nl;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  if (in.tear > 1.0 || in.cut > 0.0) { discard; }
  let d = normalize(in.dir);
  let frost = B.extra.y;
  let squashZ = 1.0 - B.shape.y;
  let turn = normalize(in.rot);
  var n = qrot(turn, normalize(vec3f(d.x, d.y, d.z / max(squashZ, 0.5))));
  if (u32(B.shape.x) == 2u) {
    // a gas giant stays a smooth spheroid: light it by where the surface is, not
    // by how each particle's neighbourhood happens to have turned
    let axis = qrot(turn, vec3f(0.0, 0.0, 1.0));
    n = normalize(in.obj + axis * dot(in.obj, axis) * (1.0 / max(squashZ * squashZ, 0.25) - 1.0));
  }
  let l = B.sunDir.xyz;
  // the Sun seen from the rest frame, where the maps live
  let lr = qrot(vec4f(-turn.xyz, turn.w), l);
  let v = normalize(B.camObj.xyz - in.obj);
  // struck ground loses its clouds and city lights
  let calm = (1.0 - smoothstep(380.0, 750.0, in.heat)) * (1.0 - B.info.w);
  let style = u32(B.shape.x);
  let u = surfaceUV(d);
  let footprint = length(fwidth(d));
  let crossing = ringCrossing(in.obj, l);
  let ringBlur = fwidth(crossing.x);

  let elevation = dot(n, l);
  var light = C.sunColor.rgb * B.sunDir.w;
  if (elevation > -0.12) {
    var vis = eclipse(in.obj, l) * ringShadow(crossing, ringBlur, dot(l, B.axisZ.xyz));
    if (B.shape.z > 0.0) {
      let h0 = (textureSampleLevel(texAux, samp, u.uv, 0.0).r - B.shape.w) * B.shape.z;
      vis *= reliefShadow(d, lr, h0);
    }
    light *= vis;
  }

  var east = vec3f(-d.y, d.x, 0.0);
  let el = length(east);
  east = select(vec3f(0.0, 1.0, 0.0), east / max(el, 1e-6), el > 1e-5);
  let north = cross(d, east);
  let eastW = qrot(turn, east);
  let northW = qrot(turn, north);

  var color = vec3f(0.0);
  let ambient = 0.0045;

  if (style == 2u) {
    // gas giant: banded, slowly flowing clouds with limb darkening
    let lat = asin(clamp(d.z, -1.0, 1.0));
    let drift = 0.0000009 * B.anim.x * (sin(lat * 11.0) + 0.6 * sin(lat * 23.0));
    let t = B.anim.x * 0.00002;
    let w1 = noise3(d * vec3f(9.0, 9.0, 24.0) + vec3f(t, -t, t)) - 0.5;
    let w2 = noise3(d * vec3f(23.0, 23.0, 61.0) - vec3f(t * 2.0, t, -t)) - 0.5;
    let flow = vec2f(fract(drift) + w1 * 0.0035 + w2 * 0.0012, w2 * 0.0016);
    var albedo = spun(texAlbedo, u, flow, 1.0).rgb;
    // fine turbulence revealed as the camera closes in
    let px = length(u.dx) * 6.0 * 4096.0;
    let near = clamp(1.6 - px, 0.0, 1.0) * step(B.anim.w, 0.012);
    if (near > 0.0) {
      let q = d * vec3f(70.0, 70.0, 260.0);
      let warp = vec3f(noise3(q * 0.35), noise3(q * 0.35 + 7.0), noise3(q * 0.35 + 13.0)) * 3.0;
      let turb = fbm3(q + warp, 4) - 0.47;
      albedo *= 1.0 + turb * 0.22 * near;
    }
    let mu = max(dot(n, v), 0.0);
    let mu0 = max(elevation, 0.0);
    let limb = pow(mu + 0.02, 0.22);
    let day = smoothstep(-0.08, 0.22, elevation);
    color = albedo * light * (pow(mu0 + 0.0001, 0.82) * 0.92 + 0.04 * day) * limb + albedo * ambient;
  } else if (style == 4u) {
    // haze-covered worlds: soft wrap lighting, no surface
    let albedo = spun(texAlbedo, u, vec2f(B.anim.y * 2.0, 0.0), 1.6).rgb;
    let wrap = clamp((elevation + 0.22) / 1.22, 0.0, 1.0);
    let mu = max(dot(n, v), 0.0);
    color = albedo * light * pow(wrap, 1.25) * mix(0.72, 1.0, mu) + albedo * ambient;
    color += albedo * B.shine.rgb * B.shine.w * max(dot(n, B.shineDir.xyz) * 0.9 + 0.1, 0.0);
  } else if (style == 1u) {
    // Earth: land, glinting ocean, a cloud layer with soft shadows, city lights
    var albedo = spun(texAlbedo, u, vec2f(0.0), 1.0).rgb;
    let nm = spun(texNormal, u, vec2f(0.0), 1.0).xyz * 2.0 - 1.0;
    var water = spun(texWater, u, vec2f(0.0), 1.0).r;
    if (frost > 0.0) {
      // the oceans freeze first, then ice creeps from the poles over the land
      let cap = smoothstep(1.0 - 1.1 * frost, 1.15 - frost, abs(d.z) + 0.25 * (noise3(d * 9.0) - 0.5));
      let ice = clamp(max(water * smoothstep(0.0, 0.7, frost + 0.25 * (noise3(d * 23.0) - 0.5)), cap), 0.0, 1.0);
      albedo = mix(albedo, vec3f(0.72, 0.79, 0.87) * (0.9 + 0.2 * noise3(d * 120.0)), ice);
      water *= 1.0 - ice;
    }
    // on struck ground the seas boil away and leave the bare floor
    let dry = smoothstep(380.0, 640.0, max(in.heat, B.extra.x));
    albedo = mix(albedo, vec3f(0.11, 0.085, 0.07) * (0.65 + 0.7 * noise3(d * 40.0)), water * dry);
    water *= 1.0 - dry;
    let drift = vec2f(B.anim.y, 0.0);
    var cloud = spun(texCloud, u, drift, 1.0).r;
    cloud = smoothstep(0.02, 0.96, cloud) * calm;
    // shadow of the clouds: look up toward the sun
    let tang = lr - d * dot(lr, d);
    let cdir = normalize(d + tang * (0.0022 / max(dot(d, lr), 0.18)));
    var cs = uvOf(cdir) - u.uv;
    cs.x -= round(cs.x);
    let shade = smoothstep(0.05, 0.9, spun(texCloud, u, drift + cs, 2.4).r);
    let land = 1.0 - water;
    let tn = normalize(nm.x * eastW * land * 1.6 + nm.y * northW * land * 1.6 + n * max(nm.z, 0.2));
    let mu0 = max(dot(tn, l), 0.0) * smoothstep(-0.05, 0.12, elevation);
    // sunlight reddens where it grazes the atmosphere
    let tint = exp(-vec3f(0.012, 0.035, 0.085) / (max(elevation, 0.0) + 0.045));
    var surface = albedo * light * tint * mu0 * (1.0 - 0.62 * shade * (1.0 - cloud));
    let spec = ggx(n, v, l, 0.3, 0.025) * water * (1.0 - cloud) * (1.0 - 0.8 * shade);
    surface += light * tint * spec * smoothstep(-0.02, 0.1, elevation) * 0.9;
    let cloudLit = max(elevation * 0.9 + 0.1, 0.0) * smoothstep(-0.1, 0.16, elevation);
    let cloudColor = vec3f(0.86, 0.87, 0.89) * light * tint * cloudLit + vec3f(0.006, 0.008, 0.012);
    color = mix(surface + albedo * ambient, cloudColor, cloud * 0.97);
    let night = 1.0 - smoothstep(-0.16, 0.04, elevation);
    if (night > 0.0) {
      // the map is stored as sRGB greys: decode before use
      let lum = max(pow(spun(texAux, u, vec2f(0.0), 1.0).r, 2.2) - 0.012, 0.0);
      // below the map's resolution the light breaks into towns and streets
      let fine = 0.6 * noise3(d * 1400.0) + 0.4 * noise3(d * 4100.0);
      let grain = mix(1.0, 0.3 + 2.6 * smoothstep(0.44, 0.78, fine), smoothstep(1.4, 0.35, footprint * 1400.0) * step(B.anim.w, 0.012));
      color += vec3f(1.0, 0.72, 0.4) * pow(lum, 1.05) * 2.8 * grain * night * (1.0 - 0.75 * cloud) * calm;
      // moonlight keeps the night side readable
      color += albedo * vec3f(0.006, 0.009, 0.016) * night * (1.0 - cloud * 0.5) + vec3f(0.0016, 0.0022, 0.0034) * cloud * night;
    }
  } else {
    // rock and ice
    var albedo = spun(texAlbedo, u, vec2f(0.0), 1.0).rgb;
    if (frost > 0.0) {
      let cap = smoothstep(1.0 - 1.1 * frost, 1.2 - frost, abs(d.z) + 0.3 * (noise3(d * 11.0) - 0.5));
      albedo = mix(albedo, vec3f(0.72, 0.77, 0.83), cap);
    }
    let nm = spun(texNormal, u, vec2f(0.0), 1.0).xyz * 2.0 - 1.0;
    var tn = normalize(nm.x * eastW + nm.y * northW + max(nm.z, 0.15) * n);
    if (B.shape.z > 0.0 && style == 5u) {
      // irregular bodies: blend in the true faceted slope
      let g = normalize(cross(dpdx(in.obj), dpdy(in.obj)));
      let gn = select(-g, g, dot(g, v) > 0.0);
      tn = normalize(tn + (gn - n) * 0.85);
    }
    let mu0 = max(dot(tn, l), 0.0);
    let mu = max(dot(tn, v), 0.05);
    // airless regolith darkens less toward the limb than a matte ball
    let airless = B.info.z;
    let ls = 2.0 * mu0 / (mu0 + mu + 1e-4);
    var diff = mix(mu0, mu0 * 0.45 + ls * 0.5, airless);
    diff *= smoothstep(-0.03, 0.1, elevation);
    color = albedo * light * diff + albedo * ambient;
    // planetshine lights the side turned to the parent world
    color += albedo * B.shine.rgb * B.shine.w * max(dot(tn, B.shineDir.xyz), 0.0);
    if (style == 3u) {
      color += light * ggx(tn, v, l, 0.5, 0.02) * 0.35 * smoothstep(-0.02, 0.1, elevation);
    }
  }
  color *= mix(vec3f(1.0), B.tint.rgb, B.tint.a);
  let heat = max(in.heat, B.extra.x);
  // scorched before it glows
  let scorch = smoothstep(560.0, 1050.0, heat) * 0.7;
  color = mix(color, vec3f(1.0, 0.82, 0.68) * dot(color, vec3f(0.3, 0.5, 0.2)) * 0.6, scorch);
  if (heat > 650.0) {
    // a dark crust over glowing rock, brightest along the cracks
    let molten = smoothstep(1100.0, 2400.0, heat);
    let veins = 1.0 - abs(noise3(d * 34.0) * 2.0 - 1.0);
    let fine = noise3(d * 160.0);
    color *= 1.0 - 0.75 * molten;
    color += heatColor(min(heat, 2900.0) * (0.62 + 0.45 * smoothstep(0.55, 0.97, veins) + 0.16 * fine)) * 0.85;
  }
  if (B.info.y > 0.0) {
    color += vec3f(0.25, 0.8, 0.72) * pow(1.0 - max(dot(n, v), 0.0), 3.0) * B.info.y;
  }
  return vec4f(color, 1.0);
}
`;

export const PLANET_WGSL = /* wgsl */ `
${PLANET_COMMON}
@vertex fn vs(@location(0) dir: vec3f) -> V {
  let p = restPoint(dir);
  var o: V;
  o.pos = C.viewProj * vec4f((B.model * vec4f(p, 1.0)).xyz, 1.0);
  o.obj = p;
  o.dir = dir;
  o.rot = vec4f(0.0, 0.0, 0.0, 1.0);
  o.heat = 0.0;
  o.tear = 0.0;
  o.cut = -1.0;
  return o;
}
`;

export const ATMOSPHERE_WGSL = /* wgsl */ `
${COMMON}
${BODY_STRUCT}
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<uniform> B: BodyU;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) obj: vec3f,
};

@vertex fn vs(@location(0) dir: vec3f) -> V {
  var p = dir * (1.0 + B.atmo.x * 1.02);
  p.z *= 1.0 - B.shape.y;
  var o: V;
  o.pos = C.viewProj * vec4f((B.model * vec4f(p, 1.0)).xyz, 1.0);
  o.obj = p;
  return o;
}

// Chapman function: optical depth factor of an exponential atmosphere.
fn chapman(x: f32, cosChi: f32) -> f32 {
  let c = sqrt(1.5707963 * x);
  if (cosChi >= 0.0) {
    return c / ((c - 1.0) * cosChi + 1.0);
  }
  let sinChi = sqrt(max(0.0, 1.0 - cosChi * cosChi));
  let x0 = x * sinChi;
  let c0 = sqrt(1.5707963 * x0);
  return 2.0 * c0 * exp(min(x - x0, 60.0)) - c / ((c - 1.0) * (-cosChi) + 1.0);
}

// Optical depth toward the sun from a point at radius r (planet radius 1).
fn sunDepth(r: f32, cosChi: f32, H: f32) -> f32 {
  if (cosChi < 0.0 && r * sqrt(max(0.0, 1.0 - cosChi * cosChi)) < 1.0) { return 1e6; }
  return H * exp(-(r - 1.0) / H) * chapman(r / H, cosChi);
}

fn sphereHit(o: vec3f, d: vec3f, r: f32) -> vec2f {
  let b = dot(o, d);
  let c = dot(o, o) - r * r;
  let h = b * b - c;
  if (h < 0.0) { return vec2f(1e9, -1e9); }
  let s = sqrt(h);
  return vec2f(-b - s, -b + s);
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  // work in a frame where an oblate planet is a unit sphere again
  let squash = vec3f(1.0, 1.0, 1.0 / (1.0 - B.shape.y));
  let ro = B.camObj.xyz * squash;
  let rd = normalize(in.obj * squash - ro);
  let l = normalize(B.sunDir.xyz * squash);
  let top = 1.0 + B.atmo.x;
  let t = sphereHit(ro, rd, top);
  if (t.y <= 0.0 || t.x > t.y) { discard; }
  var t0 = max(t.x, 0.0);
  var t1 = t.y;
  let ground = sphereHit(ro, rd, 1.0);
  var hitsGround = false;
  if (ground.x > 0.0 && ground.x < t1) {
    t1 = ground.x;
    hitsGround = true;
  }
  if (t1 <= t0) { discard; }

  let betaR = B.rayleigh.xyz;
  let betaM = B.mie.xyz;
  let Hr = B.rayleigh.w;
  let Hm = B.mie.w;
  let steps = 20;
  let dt = (t1 - t0) / f32(steps);
  var odR = 0.0;
  var odM = 0.0;
  var sumR = vec3f(0.0);
  var sumM = vec3f(0.0);
  var glow = 0.0;
  for (var i = 0; i < steps; i++) {
    // jitter-free midpoint samples keep the thin layers stable
    let p = ro + rd * (t0 + (f32(i) + 0.5) * dt);
    let r = length(p);
    let h = max(r - 1.0, 0.0);
    let dR = exp(-h / Hr) * dt;
    let dM = exp(-h / Hm) * dt;
    odR += dR;
    odM += dM;
    let mu = dot(p / r, l);
    let sR = sunDepth(r, mu, Hr);
    let sM = sunDepth(r, mu, Hm);
    let trans = exp(-(betaR * (odR - dR * 0.5 + sR) + betaM * 1.1 * (odM - dM * 0.5 + sM)));
    // light that has skimmed the limb is faint; keeps the terminator clean
    let dusk = smoothstep(-0.1, 0.12, mu);
    sumR += dR * trans * dusk;
    sumM += dM * trans * dusk;
    if (B.atmo.z > 0.0) {
      let a = (h / B.atmo.x - 0.9) / 0.06;
      glow += exp(-a * a) * dt * smoothstep(0.05, -0.25, mu);
    }
  }
  let cosT = dot(rd, l);
  let phaseR = 3.0 / (16.0 * PI) * (1.0 + cosT * cosT);
  let g = B.atmo.y;
  let phaseM = 3.0 / (8.0 * PI) * (1.0 - g * g) * (1.0 + cosT * cosT) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * cosT, 1.5));
  let sun = C.sunColor.rgb * B.sunDir.w * 9.0;
  var color = sun * (sumR * betaR * phaseR + sumM * betaM * phaseM);
  color += vec3f(0.12, 0.42, 0.2) * glow * B.atmo.z * 0.38;
  let ext = betaR * odR + betaM * 1.1 * odM;
  var alpha = 1.0 - exp(-dot(ext, vec3f(0.2126, 0.7152, 0.0722)));
  if (!hitsGround) { alpha = min(alpha, 0.9); }
  return vec4f(color, alpha) * B.atmo.w;
}
`;

export const RING_WGSL = /* wgsl */ `
${COMMON}
${BODY_STRUCT}
@group(0) @binding(0) var<uniform> C: Camera;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var clampSamp: sampler;
@group(1) @binding(0) var<uniform> B: BodyU;
@group(1) @binding(6) var texRing: texture_2d<f32>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) obj: vec3f,
};

@vertex fn vs(@location(0) a: vec2f) -> V {
  let r = mix(B.ring.x, B.ring.y, a.y);
  let p = vec3f(cos(a.x) * r, sin(a.x) * r, 0.0);
  var o: V;
  o.pos = C.viewProj * vec4f((B.model * vec4f(p, 1.0)).xyz, 1.0);
  o.obj = p;
  return o;
}

fn cellHash(a: vec2i) -> f32 {
  var x = (bitcast<u32>(a.x) * 0x8da6b343u) ^ (bitcast<u32>(a.y) * 0xd8163841u);
  x = (x ^ (x >> 15u)) * 0x2c1b3c6du;
  x = (x ^ (x >> 12u)) * 0x297a2d39u;
  return f32(x >> 8u) / 16777215.0;
}

// value noise that stays exact at very large coordinates
fn ringNoise(p: vec2f) -> f32 {
  let i = vec2i(floor(p));
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(cellHash(i), cellHash(i + vec2i(1, 0)), u.x), mix(cellHash(i + vec2i(0, 1)), cellHash(i + vec2i(1, 1)), u.x), u.y);
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let r = length(in.obj.xy);
  let span = B.ring.y - B.ring.x;
  let uv = vec2f((r - B.ring.x) / span, 0.5);
  let gx = vec2f(dpdx(r) / span, 0.0);
  let gy = vec2f(dpdy(r) / span, 0.0);
  let px = max(abs(dpdx(r)), abs(dpdy(r)));
  if (uv.x <= 0.0 || uv.x >= 1.0) { discard; }
  let s = textureSampleGrad(texRing, clampSamp, uv, gx, gy);
  var tau = s.a * 3.0;
  if (tau <= 0.0005) { discard; }
  // ringlets finer than the map appear as the camera comes closer
  var freq = 420.0;
  for (var i = 0; i < 5; i++) {
    let w = smoothstep(1.2, 0.35, px * freq);
    if (w > 0.0) {
      tau *= 1.0 + (noise3(vec3f(r * freq, f32(i) * 7.31, 0.5)) - 0.5) * 0.75 * w;
    }
    freq *= 3.7;
  }
  // clumps drawn out along the orbit, down to tens of metres when close
  var grain = 1.0;
  var gf = 58000.0;
  let phi = atan2(in.obj.y, in.obj.x);
  for (var i = 0; i < 3; i++) {
    let w = smoothstep(1.0, 0.3, px * gf);
    if (w > 0.0) {
      let n = ringNoise(vec2f(r * gf, phi * r * gf * 0.3));
      grain *= 1.0 + (n - 0.5) * 0.5 * w;
      tau *= 1.0 + (n - 0.5) * 0.6 * w;
    }
    gf *= 4.0;
  }
  let l = B.sunDir.xyz;
  let v = normalize(B.camObj.xyz - in.obj);
  let mu = max(abs(v.z), 0.02);
  let mu0 = max(abs(l.z), 0.02);
  // shadow of the planet
  let squashZ = 1.0 - B.shape.y;
  let po = vec3f(in.obj.xy, in.obj.z / squashZ);
  let ld = normalize(vec3f(l.xy, l.z / squashZ));
  let tca = -dot(po, ld);
  var shadow = 1.0;
  if (tca > 0.0) {
    let closest = length(po + ld * tca);
    shadow = smoothstep(0.995, 1.006, closest);
  }
  let albedo = s.rgb;
  var color: vec3f;
  let light = C.sunColor.rgb * B.sunDir.w;
  let cosT = -dot(v, l);
  // ice scatters strongly forward, which is why backlit rings glow
  let forward = 0.6 * pow(max(cosT, 0.0), 6.0);
  if (l.z * v.z > 0.0) {
    let refl = mu0 / (mu0 + mu) * (1.0 - exp(-tau * (1.0 / mu + 1.0 / mu0)));
    color = albedo * light * (refl * 1.5 + 0.06 * (1.0 - exp(-tau)));
  } else {
    var trans: f32;
    if (abs(mu - mu0) < 0.005) {
      trans = tau / mu0 * exp(-tau / mu0);
    } else {
      trans = mu0 / (mu0 - mu) * (exp(-tau / mu0) - exp(-tau / mu));
    }
    color = albedo * light * (max(trans, 0.0) * (0.9 + forward * 2.0) + 0.03 * (1.0 - exp(-tau)));
  }
  color *= shadow * grain;
  // ringshine from the planet on the night part
  color += albedo * 0.012;
  var alpha = 1.0 - exp(-tau / mu);
  // close by, the flat sheet gives way to separate pieces of ice
  if (B.ring.z > 0.0) {
    let k = smoothstep(B.ring.z * 0.3, B.ring.z, length(B.camObj.xyz - in.obj));
    alpha *= k;
    color *= k;
  }
  return vec4f(color, alpha);
}
`;
