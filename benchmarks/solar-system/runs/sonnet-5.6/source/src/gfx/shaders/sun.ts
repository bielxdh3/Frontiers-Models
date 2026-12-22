// The Sun: granulated photosphere with limb darkening and active regions,
// small prominences seen only close up, and a soft glare that belongs to the light.

import { COMMON } from './common';
import { BODY_STRUCT } from './planet';

export const SUN_WGSL = /* wgsl */ `
${COMMON}
${BODY_STRUCT}
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<uniform> B: BodyU;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) obj: vec3f,
};

@vertex fn vs(@location(0) dir: vec3f) -> V {
  var o: V;
  // a fast spin flattens a star at the poles
  let p = vec3f(dir.xy, dir.z * (1.0 - B.shape.y));
  o.pos = C.viewProj * vec4f((B.model * vec4f(p, 1.0)).xyz, 1.0);
  o.obj = p;
  return o;
}

// Cellular distance for granulation: bright cell centres, dark lanes.
fn cells(p: vec3f) -> vec2f {
  let i = floor(p);
  let f = fract(p);
  var f1 = 8.0;
  var f2 = 8.0;
  for (var z = -1; z <= 1; z++) {
    for (var y = -1; y <= 1; y++) {
      for (var x = -1; x <= 1; x++) {
        let g = vec3f(f32(x), f32(y), f32(z));
        let c = i + g;
        let h = vec3f(hash31(c), hash31(c + 31.7), hash31(c + 67.3));
        let r = g + h - f;
        let d = dot(r, r);
        if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
      }
    }
  }
  return vec2f(sqrt(f1), sqrt(f2));
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let p = normalize(in.obj);
  let v = normalize(B.camObj.xyz - in.obj);
  let mu = clamp(dot(p, v), 0.0, 1.0);
  let t = B.anim.x * 0.06;
  let px = max(length(dpdx(p)), length(dpdy(p)));

  // supergranular mottling and granules, fading in with resolution
  let flow = vec3f(noise3(p * 5.0 + t * 0.3), noise3(p * 5.0 - t * 0.3 + 9.0), noise3(p * 5.0 + 17.0)) - 0.5;
  var tex = (fbm3(p * 9.0 + flow * 1.6 + vec3f(t * 0.2), 5) - 0.48) * 0.55;
  let mid = fbm3(p * 34.0 + flow * 3.0 - vec3f(t * 0.6), 4) - 0.47;
  tex += mid * 0.42 * smoothstep(0.03, 0.008, px);
  let fine = smoothstep(0.009, 0.002, px);
  if (fine > 0.0) {
    let c = cells(p * 190.0 + flow * 6.0 + vec3f(t * 1.7, -t, t * 1.3));
    let lane = smoothstep(0.02, 0.22, c.y - c.x);
    tex += (lane * 0.34 - 0.2 + (noise3(p * 420.0 + t * 3.0) - 0.5) * 0.18) * fine;
  }

  // active regions: dark spot cores ringed by bright faculae near the limb
  let act = fbm3(p * 2.3 + vec3f(3.1, t * 0.03, 1.7), 4);
  let belt = exp(-pow((abs(p.z) - 0.28) / 0.2, 2.0));
  let region = smoothstep(0.54, 0.68, act) * belt;
  let spot = smoothstep(0.635, 0.7, act + (noise3(p * 40.0) - 0.5) * 0.06) * belt;
  let faculae = region * smoothstep(0.35, 0.75, fbm3(p * 60.0 + flow * 8.0, 3)) * (1.0 - spot);

  // limb darkening, warmer toward the edge
  let limb = 0.16 + 0.84 * pow(mu, 0.6);
  let center = vec3f(1.0, 0.68, 0.21);
  let edge = vec3f(1.0, 0.33, 0.02);
  var color = mix(edge, center, pow(mu, 0.6)) * limb;
  color *= max(1.0 + tex * (1.6 + 0.6 * mu), 0.3);
  color += vec3f(1.0, 0.86, 0.66) * faculae * (0.35 + 1.0 * (1.0 - mu));
  color = mix(color, vec3f(0.42, 0.2, 0.08) * limb, spot * 0.85);
  // other kinds of star: the same granulation in their own colour
  if (B.tint.a > 0.0) {
    let lum = dot(color, vec3f(0.3, 0.55, 0.15));
    color = mix(color, B.tint.rgb * lum * 1.6, B.tint.a);
  }
  return vec4f(color * C.sunColor.w, 1.0);
}
`;

export const PROMINENCE_WGSL = /* wgsl */ `
${COMMON}
${BODY_STRUCT}
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<uniform> B: BodyU;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) obj: vec3f,
};

@vertex fn vs(@location(0) dir: vec3f) -> V {
  let p = dir * 1.14;
  var o: V;
  o.pos = C.viewProj * vec4f((B.model * vec4f(p, 1.0)).xyz, 1.0);
  o.obj = p;
  return o;
}

// Distance to a loop rising from the surface between two footpoints.
fn loopDensity(q: vec3f, c: vec3f, axis: vec3f, span: f32, height: f32, t: f32) -> f32 {
  let rel = q - c;
  let n = normalize(cross(c, axis));
  let off = dot(rel, n);
  let up = dot(rel, c) ;
  let along = dot(rel, axis);
  let e = vec2f(along / span, (up + 0.004) / height);
  let ring = (length(e) - 1.0) * min(span, height);
  let w = 0.0035 + 0.003 * noise3(q * 90.0 + t);
  let d2 = ring * ring + off * off * 0.6;
  return exp(-d2 / (w * w)) * smoothstep(-0.006, 0.004, up) * (0.35 + 1.3 * noise3(q * 160.0 - t * 4.0));
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let ro = B.camObj.xyz;
  let rd = normalize(in.obj - ro);
  let b = dot(ro, rd);
  let closest = ro - rd * b;
  let r = length(closest);
  // only visible around the limb, and only when close
  if (r < 0.97 || r > 1.14) { discard; }
  let camDist = length(ro);
  let near = smoothstep(14.0, 5.0, camDist);
  if (near <= 0.0) { discard; }
  let t = B.anim.x;
  var glow = 0.0;
  let surfaceHit = r < 1.0;
  for (var i = 0; i < 7; i++) {
    let fi = f32(i);
    let z = hash31(vec3f(fi, 1.0, 2.0)) * 1.6 - 0.8;
    let a = hash31(vec3f(fi, 3.0, 4.0)) * TAU + t * 0.002;
    let c = vec3f(sqrt(1.0 - z * z) * cos(a), sqrt(1.0 - z * z) * sin(a), z);
    var ax = normalize(cross(c, vec3f(0.2, 0.7, 0.4)));
    let span = 0.03 + 0.06 * hash31(vec3f(fi, 5.0, 6.0));
    let height = span * (0.6 + 0.8 * hash31(vec3f(fi, 7.0, 8.0))) * (0.9 + 0.1 * sin(t * 0.3 + fi));
    // sample the view ray around the loop
    let tc = dot(c - ro, rd);
    for (var k = -6; k <= 6; k++) {
      let s = tc + f32(k) * 0.022;
      let q = ro + rd * s;
      if (surfaceHit && s > -b - sqrt(max(0.0, 1.0 - r * r))) { continue; }
      glow += loopDensity(q, c, ax, span, height, t) * 0.022;
    }
  }
  // a thin, ragged chromosphere just above the limb
  let chrom = exp(-max(r - 1.0, 0.0) / 0.0035) * step(1.0, r) * (0.5 + noise3(closest * 300.0 + t));
  let color = vec3f(1.0, 0.38, 0.16) * (glow * 70.0 + chrom * 0.12) * near * min(C.sunColor.w, 2.0);
  return vec4f(color, 0.0);
}
`;

export const GLARE_WGSL = /* wgsl */ `
${COMMON}
@group(0) @binding(0) var<uniform> C: Camera;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) offset: vec2f,
  @location(1) radius: f32,
};

@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let corner = vec2f(f32(i & 1u), f32((i >> 1u) & 1u)) * 2.0 - 1.0;
  let clip = C.viewProj * vec4f(C.sun.xyz, 1.0);
  var o: V;
  if (clip.w <= 0.0) {
    o.pos = vec4f(2.0, 2.0, 0.0, 1.0);
    return o;
  }
  let center = clip.xy / clip.w;
  // radius of the solar disc in pixels
  let dist = length(C.sun.xyz);
  let discPx = tan(asin(min(C.sun.w / dist, 0.99))) / C.misc.z * 1.0;
  let size = min(discPx * 9.0 + 180.0, C.viewport.y * 0.9);
  o.pos = vec4f(center + corner * size * 2.0 * C.viewport.zw, 0.0, 1.0);
  o.offset = corner * size;
  o.radius = discPx;
  return o;
}

@fragment fn fs(in: V) -> @location(0) vec4f {
  let r = length(in.offset);
  let size = min(in.radius * 9.0 + 180.0, C.viewport.y * 0.9);
  let disc = max(in.radius, 2.0);
  // smooth falloff without rings or rays, reaching zero well inside the quad
  // flat across the disc (which may be partly hidden), then only falls off: no ring, no gap
  let out = max(r - disc, 0.0);
  let core = 1.0 / (1.0 + pow(out / (disc * 0.3 + 3.0), 1.5));
  let halo = exp(-out / (disc * 0.55 + 30.0));
  let window = 1.0 - smoothstep(size * 0.5, size, r);
  let strength = C.glow.y * C.glow.x;
  let color = vec3f(1.0, 0.78, 0.5) * (core * 0.34 + halo * 0.1) * window * strength;
  return vec4f(color, 0.0);
}
`;
