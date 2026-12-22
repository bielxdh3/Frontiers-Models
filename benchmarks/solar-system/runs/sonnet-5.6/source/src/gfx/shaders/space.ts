// Background sky: a faint Milky Way and the real bright-star catalogue,
// plus thin anti-aliased lines for orbits and guides.

import { COMMON } from './common';

export const SKY_WGSL = /* wgsl */ `
${COMMON}
@group(0) @binding(0) var<uniform> C: Camera;
@group(0) @binding(1) var samp: sampler;
@group(1) @binding(0) var texSky: texture_2d<f32>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) ndc: vec2f,
};

@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0;
  return V(vec4f(p, 0.0, 1.0), p);
}

// J2000 ecliptic to galactic coordinates
fn galactic(d: vec3f) -> vec3f {
  let ce = 0.9174820621;
  let se = 0.3977771559;
  let eq = vec3f(d.x, ce * d.y - se * d.z, se * d.y + ce * d.z);
  return vec3f(
    dot(eq, vec3f(-0.0548755604, -0.8734370902, -0.4838350155)),
    dot(eq, vec3f(0.4941094279, -0.4448296300, 0.7469822445)),
    dot(eq, vec3f(-0.8676661490, -0.1980763734, 0.4559837762)));
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let dir = normalize(C.fwd.xyz + C.right.xyz * in.ndc.x * C.right.w + C.up.xyz * in.ndc.y * C.up.w);
  let g = galactic(dir);
  let uv = vec2f(0.5 - atan2(g.y, g.x) / TAU, 0.5 - asin(clamp(g.z, -1.0, 1.0)) / PI);
  let level = max(0.0, log2(C.misc.z * f32(textureDimensions(texSky).x) / TAU));
  let c = textureSampleLevel(texSky, samp, uv, level).rgb;
  let lum = dot(c, vec3f(0.3, 0.55, 0.15));
  // quiet: faint, slightly desaturated
  let color = mix(vec3f(lum), c, 0.6) * 0.045 * C.glow.z;
  return vec4f(color, 1.0);
}
`;

export const STARS_WGSL = /* wgsl */ `
${COMMON}
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<storage, read> stars: array<f32>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) offset: vec2f,
  @location(1) color: vec3f,
};

// colour from the B-V index
fn starColor(bv: f32) -> vec3f {
  let t = clamp((bv + 0.3) / 2.0, 0.0, 1.0);
  let blue = vec3f(0.68, 0.78, 1.0);
  let white = vec3f(1.0, 0.98, 0.96);
  let yellow = vec3f(1.0, 0.86, 0.66);
  let red = vec3f(1.0, 0.68, 0.48);
  if (t < 0.3) { return mix(blue, white, t / 0.3); }
  if (t < 0.6) { return mix(white, yellow, (t - 0.3) / 0.3); }
  return mix(yellow, red, (t - 0.6) / 0.4);
}

@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) s: u32) -> V {
  let k = s * 5u;
  let dir = vec3f(stars[k], stars[k + 1u], stars[k + 2u]);
  let mag = stars[k + 3u];
  let bv = stars[k + 4u];
  let corner = vec2f(f32(i & 1u), f32((i >> 1u) & 1u)) * 2.0 - 1.0;
  var o: V;
  let clip = C.viewProj * vec4f(dir * 1e9, 1.0);
  if (clip.w <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  // brightness compressed so faint stars stay visible without glaring bright ones
  let flux = pow(10.0, -0.4 * (mag - 1.0));
  let intensity = min(pow(flux, 0.62) * 0.55, 3.0);
  let scale = C.viewport.y / 1080.0;
  let size = clamp(0.95 + intensity * 0.55, 0.95, 2.2) * max(scale, 0.8);
  o.pos = vec4f(clip.xy + corner * (size + 1.0) * C.viewport.zw * 2.0 * clip.w, 0.0, clip.w);
  o.offset = corner * (size + 1.0) / size;
  o.color = starColor(bv) * intensity * 0.5 * C.glow.z;
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let r2 = dot(in.offset, in.offset);
  let a = exp(-r2 * 2.2);
  return vec4f(in.color * a, 0.0);
}
`;

export const LINES_WGSL = /* wgsl */ `
${COMMON}
@group(0) @binding(0) var<uniform> C: Camera;
struct Style { color: vec4f, width: vec4f };
@group(1) @binding(0) var<uniform> S: Style;
@group(1) @binding(1) var<storage, read> points: array<vec4f>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) side: f32,
  @location(1) alpha: f32,
  @location(2) along: f32,
};

@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) s: u32) -> V {
  let a = points[s];
  let b = points[s + 1u];
  var o: V;
  if (a.w < 0.0 || b.w < 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  var ca = C.viewProj * vec4f(a.xyz, 1.0);
  var cb = C.viewProj * vec4f(b.xyz, 1.0);
  // clip segments that cross behind the camera
  let near = C.fwd.w * 2.0;
  if (ca.w < near && cb.w < near) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  if (ca.w < near) { ca = mix(cb, ca, (cb.w - near) / (cb.w - ca.w)); }
  if (cb.w < near) { cb = mix(ca, cb, (ca.w - near) / (ca.w - cb.w)); }
  let halfVp = C.viewport.xy * 0.5;
  let pa = ca.xy / ca.w * halfVp;
  let pb = cb.xy / cb.w * halfVp;
  var dir = pb - pa;
  let len = length(dir);
  dir = select(vec2f(1.0, 0.0), dir / len, len > 1e-3);
  let normal = vec2f(-dir.y, dir.x);
  let width = S.width.x * (C.viewport.y / 1080.0) + 1.0;
  let end = select(0.0, 1.0, (i & 2u) != 0u);
  let side = select(-1.0, 1.0, (i & 1u) != 0u);
  var clip = mix(ca, cb, end);
  clip = vec4f(clip.xy + normal * side * width * 0.5 / halfVp * clip.w, clip.zw);
  o.pos = clip;
  o.side = side * width * 0.5;
  o.alpha = mix(a.w, b.w, end);
  o.along = end;
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let width = S.width.x * (C.viewport.y / 1080.0);
  let cover = clamp(width * 0.5 - abs(in.side) + 0.5, 0.0, 1.0);
  let a = S.color.a * in.alpha * cover;
  return vec4f(S.color.rgb * a, a);
}
`;
