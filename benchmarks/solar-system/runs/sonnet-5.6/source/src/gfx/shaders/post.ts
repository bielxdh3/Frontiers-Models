// Bloom (physically based blur of the whole HDR image, no threshold) and the
// final filmic tone mapping.

export const BLOOM_WGSL = /* wgsl */ `
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;

struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f };

@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return V(vec4f(p * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0), 0.0, 1.0), p);
}

fn tap(uv: vec2f) -> vec3f {
  return textureSampleLevel(src, samp, uv, 0.0).rgb;
}

@fragment fn down(v: V) -> @location(0) vec4f {
  let t = 1.0 / vec2f(textureDimensions(src));
  let a = tap(v.uv + t * vec2f(-2.0, -2.0));
  let b = tap(v.uv + t * vec2f(0.0, -2.0));
  let c = tap(v.uv + t * vec2f(2.0, -2.0));
  let d = tap(v.uv + t * vec2f(-2.0, 0.0));
  let e = tap(v.uv);
  let f = tap(v.uv + t * vec2f(2.0, 0.0));
  let g = tap(v.uv + t * vec2f(-2.0, 2.0));
  let h = tap(v.uv + t * vec2f(0.0, 2.0));
  let i = tap(v.uv + t * vec2f(2.0, 2.0));
  let j = tap(v.uv + t * vec2f(-1.0, -1.0));
  let k = tap(v.uv + t * vec2f(1.0, -1.0));
  let l = tap(v.uv + t * vec2f(-1.0, 1.0));
  let m = tap(v.uv + t * vec2f(1.0, 1.0));
  var col = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  // tame fireflies from very bright sparks
  let peak = max(col.r, max(col.g, col.b));
  if (peak > 40.0) { col *= 40.0 / peak; }
  return vec4f(col, 1.0);
}

@fragment fn up(v: V) -> @location(0) vec4f {
  let t = 1.0 / vec2f(textureDimensions(src));
  var col = tap(v.uv) * 4.0;
  col += (tap(v.uv + vec2f(-t.x, 0.0)) + tap(v.uv + vec2f(t.x, 0.0)) + tap(v.uv + vec2f(0.0, -t.y)) + tap(v.uv + vec2f(0.0, t.y))) * 2.0;
  col += tap(v.uv + vec2f(-t.x, -t.y)) + tap(v.uv + vec2f(t.x, -t.y)) + tap(v.uv + vec2f(-t.x, t.y)) + tap(v.uv + vec2f(t.x, t.y));
  return vec4f(col / 16.0, 1.0);
}
`;

export const TONEMAP_WGSL = /* wgsl */ `
struct Post { exposure: f32, bloom: f32, time: f32, fade: f32, flash: f32, aspect: f32, pad0: f32, pad1: f32, lens: array<vec4f, 4> };
@group(0) @binding(0) var hdr: texture_2d<f32>;
@group(0) @binding(1) var bloomTex: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;
@group(0) @binding(3) var<uniform> P: Post;

struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f };

@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return V(vec4f(p * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0), 0.0, 1.0), p);
}

fn curve(x: vec3f) -> vec3f {
  // filmic shoulder and toe (after J. Hable's published curve)
  let A = 0.22; let B = 0.30; let C = 0.10; let D = 0.20; let E = 0.01; let F = 0.30;
  return ((x * (A * x + C * B) + D * E) / (x * (A * x + B) + D * F)) - E / F;
}

fn toSrgb(c: vec3f) -> vec3f {
  return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3f(0.0031308));
}

@fragment fn fs(v: V) -> @location(0) vec4f {
  let size = vec2f(textureDimensions(hdr));
  // black holes bend the light that passes them, and swallow what comes too close
  var uv = v.uv;
  var shade = 1.0;
  var ring = vec3f(0.0);
  for (var k = 0; k < 4; k++) {
    let l = P.lens[k];
    if (l.w < 0.5) { continue; }
    var d = (v.uv - l.xy) * vec2f(P.aspect, 1.0);
    let r = max(length(d), 1e-5);
    let s = l.z;
    let bend = s * s * 3.2 / r;
    let fall = smoothstep(14.0 * s, 4.0 * s, r);
    uv -= d / r * bend * fall / vec2f(P.aspect, 1.0);
    shade *= smoothstep(s * 0.97, s * 1.05, r);
    let q = (r - s * 1.16) / (s * 0.07 + 0.0006);
    let q2 = (r - s * 1.55) / (s * 0.3 + 0.001);
    ring += vec3f(1.6, 1.05, 0.6) * exp(-q * q) * 0.55 + vec3f(0.9, 0.45, 0.2) * exp(-q2 * q2) * 0.06;
  }
  uv = clamp(uv, vec2f(0.0), vec2f(1.0));
  let scene = textureLoad(hdr, vec2i(min(uv * size, size - 1.0)), 0).rgb;
  let glow = textureSampleLevel(bloomTex, samp, uv, 0.0).rgb;
  var x = (scene + glow * P.bloom) * P.exposure * shade + ring + vec3f(P.flash) * vec3f(1.0, 0.93, 0.85);
  // very bright light desaturates toward white, like film
  let peak = max(x.r, max(x.g, x.b));
  if (peak > 1.0) {
    x = mix(x, vec3f(peak), smoothstep(1.0, 8.0, peak) * 0.7);
  }
  let white = curve(vec3f(11.2));
  var c = curve(x * 2.6) / white;
  // gentle contrast and saturation in display space
  var s = toSrgb(clamp(c, vec3f(0.0), vec3f(1.0)));
  let lum = dot(s, vec3f(0.2126, 0.7152, 0.0722));
  s = mix(vec3f(lum), s, 1.06);
  // triangular dither against banding in the dark gradients
  let n1 = fract(sin(dot(v.pos.xy + P.time, vec2f(12.9898, 78.233))) * 43758.5453);
  let n2 = fract(sin(dot(v.pos.xy - P.time, vec2f(39.3468, 11.135))) * 24634.6345);
  s += vec3f((n1 + n2 - 1.0) / 255.0);
  return vec4f(s * P.fade, 1.0);
}
`;
