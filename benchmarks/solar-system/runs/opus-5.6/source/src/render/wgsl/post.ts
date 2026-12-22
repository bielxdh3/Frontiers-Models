// From linear light to the screen: bloom, a filmic tone curve, dither.
import { FRAME } from './common.ts';

const TRI = /* wgsl */ `
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> V { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); var o: V; o.pos = vec4f(q * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0), 0.0, 1.0); o.uv = q; return o; }
@group(0) @binding(0) var s: sampler;
@group(0) @binding(1) var t: texture_2d<f32>;
`;

/** Thirteen-tap downsample; single hot pixels are tamed so that small glints do not shimmer. */
export const BLOOM_DOWN = TRI + /* wgsl */ `
fn tap(uv: vec2f, w: f32) -> vec4f { let c = clamp(textureSampleLevel(t, s, uv, 0.0).rgb, vec3f(0.0), vec3f(6e4)); return vec4f(c, 1.0) * w / (1.0 + max(c.r, max(c.g, c.b)) * 0.08); }
@fragment fn fs(v: V) -> @location(0) vec4f {
  let p = 1.0 / vec2f(textureDimensions(t)); var c = tap(v.uv, 4.0);
  for (var i = 0; i < 4; i++) { let o = vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1) * 2.0 - 1.0) * p; c += tap(v.uv + o, 4.0) + tap(v.uv + o * 2.0, 1.0); }
  let x = vec2f(2.0 * p.x, 0.0); let y = vec2f(0.0, 2.0 * p.y); c += tap(v.uv + x, 2.0) + tap(v.uv - x, 2.0) + tap(v.uv + y, 2.0) + tap(v.uv - y, 2.0);
  return vec4f(c.rgb / c.w, 1.0);
}`;

export const BLOOM_UP = TRI + /* wgsl */ `
@group(0) @binding(2) var<uniform> k: vec4f; // x: share of this level, y: filter radius
fn at(uv: vec2f) -> vec3f { return textureSampleLevel(t, s, uv, 0.0).rgb; }
@fragment fn fs(v: V) -> @location(0) vec4f {
  let p = k.y / vec2f(textureDimensions(t)); var c = at(v.uv) * 4.0;
  for (var i = 0; i < 4; i++) { c += at(v.uv + vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1) * 2.0 - 1.0) * p); }
  let x = vec2f(p.x, 0.0); let y = vec2f(0.0, p.y); c += (at(v.uv + x) + at(v.uv - x) + at(v.uv + y) + at(v.uv - y)) * 2.0;
  return vec4f(c / 16.0, k.x);
}`;

export const FINAL = FRAME + TRI + /* wgsl */ `
@group(0) @binding(2) var b: texture_2d<f32>;
@group(0) @binding(3) var<uniform> F: Frame;
// Filmic curve: a gentle toe, a long shoulder, and highlights that lose colour gradually instead of clipping.
fn curve(x: vec3f) -> vec3f { return clamp((x * (2.28 * x + 0.030)) / (x * (2.24 * x + 0.60) + 0.125), vec3f(0.0), vec3f(1.0)); }
fn film(c0: vec3f) -> vec3f {
  let c = c0 * 0.92; let m = max(c.r, max(c.g, c.b)); let l = dot(c, vec3f(0.2627, 0.678, 0.0593));
  return curve(mix(c, vec3f(m * 0.4 + l * 0.6), smoothstep(1.1, 16.0, m) * 0.72));
}
fn srgb(c: vec3f) -> vec3f { return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3f(0.0031308)); }
@fragment fn fs(v: V) -> @location(0) vec4f {
  let hdr = textureSampleLevel(t, s, v.uv, 0.0).rgb; let bl = textureSampleLevel(b, s, v.uv, 0.0).rgb;
  var c = srgb(film(mix(hdr, bl, F.misc.z)));
  c += (fract(52.9829189 * fract(dot(floor(v.pos.xy), vec2f(0.06711056, 0.00583715)))) - 0.5) / 255.0; // hides banding in the dark
  return vec4f(c, 1.0);
}`;
