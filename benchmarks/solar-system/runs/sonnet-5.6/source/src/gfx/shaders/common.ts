// WGSL shared by the scene shaders.

export const COMMON = /* wgsl */ `
const PI: f32 = 3.14159265358979;
const TAU: f32 = 6.28318530717959;

struct Camera {
  viewProj: mat4x4f,
  right: vec4f,      // w: tan(fovX/2)
  up: vec4f,         // w: tan(fovY/2)
  fwd: vec4f,        // w: near plane
  viewport: vec4f,   // width, height, 1/width, 1/height
  sun: vec4f,        // sun position relative to the camera, drawn radius
  misc: vec4f,       // time (s), exposure, radians per pixel, proportional blend
  sunColor: vec4f,   // rgb light colour, w: disc radiance
  glow: vec4f,       // visible fraction of the sun disc, glare strength, star dimming, has star
};

// quaternions as (xyz, w)
fn qrot(q: vec4f, v: vec3f) -> vec3f {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn qmul(a: vec4f, b: vec4f) -> vec4f {
  return vec4f(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz));
}

fn hash31(p: vec3f) -> f32 {
  var q = fract(p * 0.1031);
  q += dot(q, q.zyx + 31.32);
  return fract((q.x + q.y) * q.z);
}

fn noise3(p: vec3f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash31(i), hash31(i + vec3f(1.0, 0.0, 0.0)), u.x),
                 mix(hash31(i + vec3f(0.0, 1.0, 0.0)), hash31(i + vec3f(1.0, 1.0, 0.0)), u.x), u.y),
             mix(mix(hash31(i + vec3f(0.0, 0.0, 1.0)), hash31(i + vec3f(1.0, 0.0, 1.0)), u.x),
                 mix(hash31(i + vec3f(0.0, 1.0, 1.0)), hash31(i + vec3f(1.0, 1.0, 1.0)), u.x), u.y), u.z);
}

fn fbm3(p: vec3f, octaves: i32) -> f32 {
  var a = 0.5;
  var s = 0.0;
  var q = p;
  for (var i = 0; i < octaves; i++) {
    s += a * noise3(q);
    q = q * 2.03 + vec3f(19.1, 7.7, 3.3);
    a *= 0.5;
  }
  return s;
}

// blackbody-ish colour of glowing rock for a temperature in kelvin
fn heatColor(t: f32) -> vec3f {
  if (t < 600.0) { return vec3f(0.0); }
  let r = smoothstep(600.0, 1100.0, t);
  // molten rock reads orange, turning yellow-white only where hottest
  let g = smoothstep(1100.0, 4200.0, t);
  let b = smoothstep(3000.0, 7500.0, t);
  let base = vec3f(1.0, 0.07 + 0.72 * g, 0.01 + 0.8 * b);
  let power = pow(clamp((t - 600.0) / 2400.0, 0.0, 4.0), 1.6);
  return base * r * (0.06 + power * 3.2);
}
`;
