// Draws matter. Where a body's surface still holds together its skin shows the old map; where it is open, the particles
// themselves are blended into one smooth surface; loose spray becomes many small grains that ride on the particles.
import { BU, Kernel, storage } from '../gpu/kit.ts';
import { type V3, add, len, mul, sub } from '../math.ts';
import { BANK, BLOCK, type Domain, type Matter, type Resting, type Shell } from '../sim/matter.ts';
import type { Recorder } from '../sim/record.ts';
import { MAX_ROOTS } from '../sim/wgsl.ts';
import { TAG } from '../sim/wgsl-matter.ts';
import type { DrawBody, Renderer } from './renderer.ts';
import { ATMO, BODY, FRAME, GLOW, NOISE, RINGFN } from './wgsl/common.ts';
import { LOOKS, MATTER, SURFACE_BINDINGS, SURFACE_FS } from './wgsl/surface.ts';

const RESTS = BANK / BLOCK, ACC = 4;
const SHARED = /* wgsl */ `
struct PF { q: vec4f, off: vec3f, k: f32, v: vec3f, warm: f32, on: vec4f };
struct Info { tint: vec3f, seed: f32, dye: vec3f, R: f32 };
struct MU { L: vec4f, Lc: vec4f, glow: vec4f, glowC: vec4f, base: u32, per: u32, n: u32, shades: u32, grain: f32, sink: f32, dots: f32, pad: f32, plane: vec4f, sh: array<vec4f, 12>, home: vec4f };
fn qrot_(q: vec4f, v: vec3f) -> vec3f { let t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
// What the eye sees is the outermost skin of the melt, which is always cooler than the bulk a particle stands for.
// Boiling rock takes up most of the energy of an impact, so the visible temperature levels off.
fn shown(T: f32) -> f32 { return min(T, 1.25) + 1.95 * (1.0 - exp(-max(T - 1.25, 0.0) / 3.8)) + log(max(T, 6.0) / 6.0); }
`;
const PARTICLE_BINDINGS = /* wgsl */ `
@group(1) @binding(0) var<uniform> U: MU;
@group(1) @binding(1) var<storage, read> roots: array<PF>;
@group(1) @binding(2) var<storage, read> info: array<Info>;
@group(1) @binding(3) var<storage, read> pos: array<vec4f>;
@group(1) @binding(4) var<storage, read> vel: array<vec4f>;
@group(1) @binding(5) var<storage, read> mat: array<vec4u>;
@group(1) @binding(6) var<storage, read> surf: array<vec4f>;
@group(1) @binding(7) var<storage, read> refp: array<vec4u>;
@group(1) @binding(8) var<storage, read> list: array<u32>;
@group(1) @binding(9) var<storage, read> kin: array<vec4u>;
@group(1) @binding(10) var<storage, read> names: array<u32>;
const CV = array<f32, 5>(1.1, 0.6, 2.4, 11.0, 1.1);
`;

const CLASSIFY = SHARED + /* wgsl */ `
struct C { lo: u32, hi: u32, cap: u32, base: u32, per: vec4u, plane: vec4f };
@group(0) @binding(0) var<uniform> U: C;
@group(0) @binding(1) var<storage, read> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read> surf: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> list: array<u32>;
@group(0) @binding(4) var<storage, read_write> count: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read> roots: array<PF>;
@group(0) @binding(6) var<storage, read> veil: array<u32>;
@group(0) @binding(7) var<storage, read> kin: array<vec4u>;
@group(0) @binding(8) var<storage, read> vel: array<vec4f>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let i = U.lo + g.x; if (i >= U.hi || pos[i].w <= 0.0 || roots[U.base + (i >> 11u)].on.x < 0.5) { return; }
  // opened for a look inside: what lies beyond the plane is left out, and what the plane passes through shows its cross-section
  let f = roots[U.base + (i >> 11u)]; if (f.on.z > 0.5) {
    let d = dot(f.off + qrot_(f.q, pos[i].xyz) * f.k, U.plane.xyz) - U.plane.w; let s = vel[i].w / 2.25 * f.k;
    if (abs(d) < s * 1.15 && surf[i].w > 0.10) { let k = atomicAdd(&count[1], 1u); if (k < U.cap) { list[k] = i | 0x80000000u; } }
    if (d > -s * 0.35) { return; }
  }
  let c = veil[i]; if ((c & 0xFFFFu) > 0u && c < 65536u) { return; } // nothing but whole skin above it
  let s = surf[i]; let n = length(s.xyz); let many = kin[i].x == 0xFFFFFFFFu || kin[i].w > 11u; // a handful of particles is rubble, not a surface
  if (s.w > 0.40 && n > 0.17 && many) { let k = atomicAdd(&count[1], 1u); if (k < U.cap) { list[k] = i; } }
  if (s.w < 0.60 || !many) { let k = atomicAdd(&count[5], U.per.x) / U.per.x; if (k < U.cap) { list[U.cap + k] = i; } }
}
`;

const SPLAT = FRAME + SHARED + TAG + PARTICLE_BINDINGS + /* wgsl */ `
@group(0) @binding(0) var<uniform> F: Frame;
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) n: vec3f, @location(2) x: vec3f, @location(3) @interpolate(flat) a: vec4f, @location(4) @interpolate(flat) t: vec4f, @location(5) @interpolate(flat) z: vec4f };
// Every open particle paints a soft disc that faces the viewer; many of them overlap in each pixel and average out into a surface.
fn vert(vi: u32, ii: u32, size: f32) -> V {
  let entry = list[ii]; let i = entry & 0x7FFFFFFFu; let f = roots[U.base + (i >> 11u)]; let p = pos[i]; let s = vel[i].w / 2.25 * f.k; let sf = surf[i]; var c = f.off + qrot_(f.q, p.xyz) * f.k; let view = normalize(c);
  var n = qrot_(f.q, sf.xyz); let nl = length(n); n = n / max(nl, 1e-6); let m = mat[i]; let id = m.w & 7u; let tag = refp[i]; let inf = info[tagSlot(tag.w)]; c += n * (s * 0.30 * smoothstep(0.1, 0.5, nl));
  let u = normalize(cross(view, F.up.xyz)); let v = cross(u, view); let q = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0); let near = length(c) * F.fwd.w; let r = s * size * smoothstep(0.36, 0.55, sf.w) * select(1.0, smoothstep(0.52, 0.92, sf.w), size < 1.0) * f.on.y * smoothstep(420.0, 240.0, s / near); let w = c + (u * q.x + v * q.y) * r;
  var o: V; o.q = q; o.n = n * min(nl * 2.0, 1.0); o.x = bitcast<vec3f>(tag.xyz) / inf.R; o.a = vec4f(shown(bitcast<f32>(m.z) / CV[id] * f.warm), select(0.0, 1.0, id == 1u || id == 3u), select(0.0, 1.0, id == 2u || id == 3u), 0.0); o.t = vec4f(inf.tint, inf.seed);
  // how the depth changes across the disc if the surface lies along the normal, held in bounds near the silhouette
  if (entry > 0x7FFFFFFFu) { // the disc in which the plane cuts this particle
    let N = U.plane.xyz; let d = dot(c, N) - U.plane.w; let R0 = s * select(1.95, 1.25, size < 1.0); let a = normalize(cross(N, vec3f(0.31, 0.77, 0.55))); let b = cross(N, a); let rr = sqrt(max(R0 * R0 - d * d, 0.0)); let P = c - N * d + (a * q.x + b * q.y) * rr; let far = d / R0;
    o.n = N; o.a.w = 1.0; o.z = vec4f(0.0, 0.0, 0.0, s * 1.6 / max(1.0 - far * far, 0.08)); o.pos = F.viewProj * vec4f(P, 1.0); return o;
  }
  let nv = max(-dot(n, view), 0.35); let g = vec2f(dot(n, u), dot(n, v)) / nv; o.z = vec4f(clamp(g, vec2f(-1.6), vec2f(1.6)) * r, dot(view, F.fwd.xyz), r); o.pos = F.viewProj * vec4f(w, 1.0); return o;
}
@vertex fn vsDepth(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V { return vert(vi, ii, 0.92); }
@fragment fn fsDepth(v: V) { if (dot(v.q, v.q) > 1.0) { discard; } }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V { return vert(vi, ii, 1.95); }
struct O { @location(0) a: vec4f, @location(1) b: vec4f, @location(2) c: vec4f, @location(3) d: vec4f };
@group(2) @binding(0) var front: texture_depth_2d;
@fragment fn fs(v: V) -> O {
  let r = dot(v.q, v.q); let f0 = textureLoad(front, vec2i(v.pos.xy), 0); if (r > 1.0 || f0 <= 0.0) { discard; } let z0 = 1e-5 / f0; let z = 1e-5 / v.pos.z + dot(v.q, v.z.xy) * v.z.z; let rel = (z - z0) / v.z.w; // in disc radii behind the nearest particle
  // the share of a disc falls exponentially with depth: normalised, the result does not depend on z0, so it has no seams
  if (rel > 1.6) { discard; } let g = exp(-4.2 * r) - 0.015; let w = g * exp(-4.0 * max(rel, -0.7)); if (w <= 0.0) { discard; }
  var o: O; o.a = vec4f(v.n, 1.0) * w; o.b = vec4f(v.x, (z / z0 - 1.0) * 64.0) * w; o.c = vec4f(v.a.xyz * w, g); o.d = vec4f(v.t.rgb, dot(v.x, v.x)) * w; return o;
}
`;

const SHADE = FRAME + NOISE + GLOW + SHARED + MATTER + /* wgsl */ `
@group(0) @binding(0) var<uniform> F: Frame;
@group(1) @binding(0) var<uniform> U: MU;
@group(1) @binding(1) var tA: texture_2d<f32>;
@group(1) @binding(2) var tB: texture_2d<f32>;
@group(1) @binding(3) var tC: texture_2d<f32>;
@group(1) @binding(4) var tD: texture_2d<f32>;
@group(1) @binding(5) var front: texture_depth_2d;
struct V { @builtin(position) pos: vec4f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> V { var o: V; o.pos = vec4f(vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.5, 1.0); return o; }
struct O { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
fn blocked(P: vec3f, L: vec3f, ang: f32) -> f32 { var v = 1.0; for (var k = 0u; k < U.shades; k++) { let s = U.sh[k]; let d = s.xyz - P; let t = dot(d, L); if (t <= 0.0) { continue; } let l = length(d - L * t); let w = max(t * ang, s.w * 0.02); v = min(v, smoothstep(s.w - w, s.w + w, l)); } return v; }
fn ramp(t: f32, a: vec3f, b: vec3f, c: vec3f, d: vec3f, e: vec3f) -> vec3f { return mix(mix(mix(mix(a, b, smoothstep(0.25, 1.1, t)), c, smoothstep(1.0, 1.75, t)), d, smoothstep(1.7, 2.35, t)), e, smoothstep(2.3, 3.1, t)); }
/** The inside, legible at a glance: material by hue, temperature by how brightly it glows. m: temperature, iron or gas, ice or gas. */
fn section(m: vec3f, X: vec3f) -> vec3f {
  let iron = smoothstep(0.38, 0.62, m.y) * (1.0 - smoothstep(0.38, 0.62, m.z)); let gas = smoothstep(0.38, 0.62, min(m.y, m.z)); let ice = smoothstep(0.38, 0.62, m.z) * (1.0 - smoothstep(0.38, 0.62, m.y)); let g = 1.0 + 0.16 * gnoise(X * 17.0).w + 0.10 * gnoise(X * 43.0).w; let t = m.x * (1.0 + 0.05 * gnoise(X * 9.0).w);
  var col = ramp(t, vec3f(0.055, 0.045, 0.040), vec3f(0.17, 0.055, 0.025), vec3f(0.42, 0.095, 0.022), vec3f(0.70, 0.215, 0.040), vec3f(0.92, 0.42, 0.11));
  col = mix(col, ramp(t, vec3f(0.10, 0.105, 0.115), vec3f(0.34, 0.19, 0.12), vec3f(0.72, 0.40, 0.17), vec3f(1.0, 0.66, 0.30), vec3f(1.15, 0.92, 0.62)), iron); col = mix(col, ramp(t, vec3f(0.36, 0.47, 0.56), vec3f(0.30, 0.55, 0.72), vec3f(0.62, 0.62, 0.60), vec3f(0.80, 0.50, 0.28), vec3f(0.95, 0.55, 0.22)), ice); col = mix(col, ramp((t - 0.85) * 1.15, vec3f(0.30, 0.23, 0.17), vec3f(0.42, 0.27, 0.16), vec3f(0.62, 0.32, 0.12), vec3f(0.85, 0.45, 0.13), vec3f(1.0, 0.68, 0.30)), gas);
  let seam = 1.0 - smoothstep(0.0, 0.42, abs(m.y - 0.5)) ; return col * g * (1.0 + 0.35 * seam * (1.0 - gas)) * 0.85;
}
@fragment fn fs(v: V) -> O {
  let p = vec2i(v.pos.xy); let a = textureLoad(tA, p, 0); let c0 = textureLoad(tC, p, 0); if (c0.w < 0.36 || a.w <= 1e-4) { discard; } let iw = 1.0 / a.w; let b = textureLoad(tB, p, 0) * iw; let c = c0 * iw; let d = textureLoad(tD, p, 0) * iw;
  var o: O; let z0 = 1e-5 / max(textureLoad(front, p, 0), 1e-20); let zl = max(z0 * (1.0 + b.w / 64.0), 1e-5); o.z = 1e-5 / (zl + U.sink); // a little behind, so that whole skin always wins
  let ndc = (v.pos.xy * F.viewport.zw * 2.0 - 1.0) * vec2f(1.0, -1.0); let ray = F.fwd.xyz + F.right.xyz * ndc.x * F.right.w + F.up.xyz * ndc.y * F.up.w; let P = ray * zl; let V = normalize(-P);
  var N = a.xyz * iw; let nl0 = length(N); N = normalize(N + V * (0.02 + 0.5 * smoothstep(0.35, 0.05, nl0)));
  // the coordinate the matter had in its old body: texture sticks to the rock as it flows. Its screen derivatives give the bump.
  let X = b.xyz; let R = textureLoad(tB, p + vec2i(1, 0), 0); let Rw = textureLoad(tA, p + vec2i(1, 0), 0).w; let D = textureLoad(tB, p + vec2i(0, 1), 0); let Dw = textureLoad(tA, p + vec2i(0, 1), 0).w;
  var dx = R.xyz / max(Rw, 1e-4) - X; var dy = D.xyz / max(Dw, 1e-4) - X; let px = clamp(max(length(dx), length(dy)), 1e-4, 0.05); let ok = step(1e-3, Rw) * step(1e-3, Dw) * step(length(dx) + length(dy), 0.12);
  let id = select(0u, 1u, c.y > 0.5) + select(0u, 2u, c.z > 0.5); // rock, iron, ice, gas
  if (U.plane.w > -1e29 && abs(dot(P, U.plane.xyz) - U.plane.w) < U.home.w * 0.004) { o.z = 1e-5 / zl; o.c = vec4f(section(c.xyz, X), 1.0) * smoothstep(0.36, 0.55, c0.w); return o; }
  let mess = smoothstep(0.055, 0.14, sqrt(max(d.w - dot(X, X), 0.0)));
  // stirred-up melt has lost its old pattern; it boils in cells of its own instead of glowing evenly
  var T = max(c.x, 0.0); if (T > 1.9 && id != 3u) { // what is white-hot rolls and churns: bright cells, darker seams of vapour between them
    let q = seethe((P - U.home.xyz) / max(U.home.w, 1e-6) * 0.62 + X * 0.10, 0.006, F.time * 0.8); T *= 1.0 + smoothstep(1.9, 3.0, T) * (0.36 * q.x - 0.20 * q.y); }
  if (T > 1.1) { let q = (P - U.home.xyz) / max(U.home.w, 1e-6); let b = gnoise(q * 6.5 + vec3f(0.0, 0.0, F.time * 0.06)); let boil = gnoise(q * 15.0 + b.xyz * 0.25 - vec3f(F.time * 0.09, 0.0, 0.0)).w * 0.6 + b.w * 0.55; T *= 1.0 + boil * smoothstep(1.1, 2.0, T) * (0.10 + 0.24 * mess); } let m = matterLook(id, T, X * 1.6, mix(px * 1.6, 0.09, mess), 0.0); let foot = zl * F.fwd.w;
  var glow = m.emit; var soot = 1.0; if (id == 3u) { let q = seethe(X * (1.0 + 0.15 * mess), mix(px, 0.02, mess), F.time); let f = smoothstep(0.7, 2.0, T * (1.0 + 0.30 * q.x)); let veil = q.y * (1.0 - 0.75 * smoothstep(1.8, 4.0, T)); glow = blackbody(min(T, 6.0) * 0.60 * (1.0 + 0.30 * q.x)) * f * (1.0 - 0.86 * veil); soot = (0.80 + 0.55 * q.x) * mix(1.0, 0.55, veil); }
  let g = vec2f(dot(m.grad, dx), dot(m.grad, dy)) * 1.6 * ok / foot; let bump = F.right.xyz * g.x - F.up.xyz * g.y; N = normalize(N - (bump - N * dot(bump, N)) * 0.9 / (1.0 + 0.7 * length(bump)));
  var alb = m.albedo * mix(vec3f(1.0), d.rgb, 0.75); if (id == 3u) { alb = vec3f(0.40, 0.31, 0.25) * min(d.rgb, vec3f(1.3)) * max(soot, 0.1); } let L = U.L.xyz; let nl = max(dot(N, L), 0.0); let vis = blocked(P, L, U.L.w); let nv = max(dot(N, V), 0.0);
  let H = normalize(V + L); let sp = m.f0 * pow(max(dot(N, H), 0.0), 2.0 / max(m.rough * m.rough * m.rough * m.rough, 0.004)) * (1.0 - m.rough) * 6.0;
  if (id == 3u && d.g > 4.0) { let q = seethe((P - U.home.xyz) / max(U.home.w, 1e-6) * 0.35 + X * 0.2, 0.012, F.time * 2.0); let h = clamp((0.46 + (T - 2.6) * 0.24) * (1.0 + 0.55 * q.x), 0.0, 1.25); let tone = d.rgb / d.g; glow = mix(vec3f(0.62, 0.13, 0.02), vec3f(1.0, 0.50, 0.17), smoothstep(0.05, 0.55, h)); glow = mix(glow, vec3f(1.18, 0.98, 0.74), smoothstep(0.55, 1.15, h)) * tone * tone * (0.12 + 1.0 * h * h) * 24.0 * (1.0 - 0.60 * q.y) * mix(0.35, 1.0, nv); } // gas of a star shines as the star does
  var col = glow + U.Lc.rgb * vis * (alb * nl + sp * step(0.0, dot(N, L)));
  let G = U.glow.xyz - P; let gd = max(dot(G, G), U.glow.w * U.glow.w * 0.05); col += alb * U.glowC.rgb * max(dot(N, normalize(G)) * 0.8 + 0.2, 0.0) * U.glow.w * U.glow.w / gd;
  col += alb * (0.0035 + 0.008 * pow(1.0 - nv, 2.0)) * vec3f(0.80, 0.92, 1.18) * F.misc.w + alb * U.Lc.w * 0.35;
  let cover = smoothstep(0.36, 0.72, c0.w); o.c = vec4f(col * F.exposure, 1.0) * cover; return o;
}
`;

const GRAINS = FRAME + NOISE + GLOW + SHARED + TAG + PARTICLE_BINDINGS + /* wgsl */ `
@group(0) @binding(0) var<uniform> F: Frame;
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec4f, @location(2) @interpolate(flat) e: vec4f, @location(3) @interpolate(flat) L: vec4f };
fn blocked(P: vec3f, L: vec3f) -> f32 { var v = 1.0; for (var k = 0u; k < U.shades; k++) { let s = U.sh[k]; let d = s.xyz - P; let t = dot(d, L); if (t <= 0.0) { continue; } let l = length(d - L * t); v = min(v, smoothstep(s.w * 0.94, s.w * 1.03, l)); } return v; }
fn ball(a: u32) -> vec3f { let z = rnd(a) * 2.0 - 1.0; let t = rnd(a + 1u) * 6.2831853; let r = sqrt(1.0 - z * z); return vec3f(r * cos(t), r * sin(t), z) * pow(rnd(a + 2u), 0.42); }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let i = list[LISTCAPu + ii / U.per]; let g = ii % U.per; let f = roots[U.base + (i >> 11u)]; let p = pos[i]; let vl = vel[i]; let sf = surf[i]; let s = vl.w / 2.25; let tag = refp[i].w; let h = tag * 31u + g * 977u; let id = mat[i].w & 7u; let k = kin[i];
  let few = k.x != 0xFFFFFFFFu && k.w <= 11u; let open = select(1.0 - smoothstep(0.46, 0.60, sf.w), 1.0, few); let T0 = shown(bitcast<f32>(mat[i].z) / CV[id] * f.warm); var o: V; var off = vec3f(0.0); var got = 0u; var far = 0.0;
  // grains lie in the room between a particle and its companions, so spray reads as streams and sheets instead of puffs
  for (var c = 0u; c < 3u; c++) { if (k[c] == 0xFFFFFFFFu) { continue; } let e = names[k[c]]; if ((e >> 31u) != select(0u, 1u, U.base > 0u)) { continue; } let j = e & 0x7FFFFFFFu; if (pos[j].w <= 0.0) { continue; } let d = pos[j].xyz - p.xyz; let l = length(d); if (l > 3.2 * s) { continue; } off += d * rnd(h + 11u + c) * 0.62; got += 1u; far = max(far, l); }
  let dv = vl.xyz - f.v; let speed = length(dv); let along = dv / max(speed, 1e-6); let lone = 1.0 - f32(got) / 3.0;
  off += ball(h) * s * mix(0.42, 2.1, lone * lone) + along * (rnd(h + 5u) - 0.5) * s * mix(0.4, 5.0, lone * lone);
  let a = rnd(h + 3u);
  let block = g == 0u && few; if (block) { off = vec3f(0.0); }
  var r = s * U.grain * (0.014 + 0.11 * pow(a, 10.0)) * f.k; if (block) { r = s * (0.20 + 0.26 * a) * smoothstep(0.30, 0.40, sf.w) * f.k; } var alpha = open * mix(1.0, step(rnd(h + 13u), 0.45), select(lone, 0.0, block)); let P = f.off + qrot_(f.q, p.xyz + off) * f.k; let zl = max(dot(P, F.fwd.xyz), 1e-5); let foot = zl * F.fwd.w; alpha *= f.on.y * smoothstep(260.0, 120.0, r / foot); let least = 0.62 * foot; if (r < least) { alpha *= clamp(r / least, 0.12, 1.0); r = least; }
  let q = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0); let sq = 1.0 + 0.5 * (rnd(h + 8u) - 0.5); let an = rnd(h + 9u) * 6.28; let qq = vec2f(q.x * cos(an) * sq - q.y * sin(an), q.x * sin(an) * sq + q.y * cos(an));
  o.pos = F.viewProj * vec4f(P + (F.right.xyz * qq.x + F.up.xyz * qq.y) * (r + 0.6 * foot), 1.0); if (alpha <= 0.004) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  o.q = q * (r + 0.6 * foot) / r; let T = T0 * (0.62 + 0.55 * rnd(h + 4u)) * (1.0 - 0.35 * smoothstep(0.75, 1.0, a)); let inf = info[tagSlot(tag)];
  let rock = select(select(vec3f(0.24, 0.205, 0.175), vec3f(0.80, 0.86, 0.90), id == 2u), vec3f(0.34, 0.31, 0.29), id == 1u) * mix(vec3f(1.0), min(inf.tint, vec3f(1.7)), 0.75) * (0.6 + 0.8 * rnd(h + 6u));
  let vis = blocked(P, U.L.xyz); o.L = vec4f(dot(U.L.xyz, F.right.xyz), dot(U.L.xyz, F.up.xyz), -dot(U.L.xyz, F.fwd.xyz), select(0.0, 1.0 + rnd(h + 21u) * 40.0, block && r > 1.5 * foot)); let G = U.glow.xyz - P; let lit = U.glowC.rgb * U.glow.w * U.glow.w / max(dot(G, G), U.glow.w * U.glow.w * 0.1);
  o.c = vec4f(rock, vis); var fire = blackbody(min(T, 7.0)) * 1.25; if (id == 3u && inf.tint.g > 4.0) { fire = mix(vec3f(1.0, 0.36, 0.09), vec3f(1.1, 0.80, 0.52), smoothstep(1.2, 4.2, T)) * inf.tint / inf.tint.g * 13.0; }
  o.e = vec4f(fire + rock * lit * 0.6 + rock * U.Lc.w * 0.3, alpha); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  var r2 = dot(v.q, v.q); var n = vec3f(v.q, sqrt(max(1.0 - r2, 0.0))); var a = smoothstep(1.35, 0.60, sqrt(r2)) * v.e.a; var e = v.e.rgb;
  if (v.L.w > 0.5) { // a block large enough to have a shape
    let an = atan2(v.q.y, v.q.x); let edge = 0.86 + 0.10 * sin(an * 3.0 + v.L.w) + 0.07 * sin(an * 5.0 + v.L.w * 2.3) + 0.04 * sin(an * 9.0 + v.L.w * 5.1); a = smoothstep(edge, edge - 0.16, sqrt(r2)) * v.e.a;
    let g = gnoise(vec3f(v.q * 1.5, v.L.w)) + 0.5 * gnoise(vec3f(v.q * 3.7, v.L.w * 1.9)); n += vec3f(g.xy * 0.45, 0.0); e *= 0.45 + 0.9 * smoothstep(-0.15, 0.45, g.w);
  }
  let nl = max(dot(normalize(n), v.L.xyz), 0.0); let c = e + v.c.rgb * U.Lc.rgb * v.c.w * (nl * 0.9 + 0.05); return vec4f(c * F.exposure, 1.0) * a;
}
`;

/** One dot is one simulated particle, read from the solver's own data, coloured by the body it came from. */
const DOTS = FRAME + SHARED + TAG + PARTICLE_BINDINGS + /* wgsl */ `
@group(0) @binding(0) var<uniform> F: Frame;
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec3f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let f = roots[U.base + (i >> 11u)]; let p = pos[i]; var o: V; if (p.w <= 0.0 || f.on.x < 0.5) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); return o; }
  let P = f.off + qrot_(f.q, p.xyz) * f.k; let s = vel[i].w / 2.25 * f.k; let zl = max(dot(P, F.fwd.xyz), 1e-5); let r = clamp(s * 0.30, 0.9 * zl * F.fwd.w, 5.0 * zl * F.fwd.w); let q = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0);
  o.pos = F.viewProj * vec4f(P + (F.right.xyz * q.x + F.up.xyz * q.y) * r, 1.0); o.q = q;
  // shaded with the outward direction the solver itself has for this particle, so that holes, trenches and halves can be told apart
  let sn = qrot_(f.q, surf[i].xyz); let sl = length(sn); let L = normalize(F.up.xyz * 0.5 - F.right.xyz * 0.55 - F.fwd.xyz * 0.8); let lit = mix(0.60, 0.26 + 0.80 * max(dot(sn / max(sl, 1e-4), L), 0.0), smoothstep(0.2, 0.7, sl)); o.c = info[tagSlot(refp[i].w)].dye * mix(1.0, lit, smoothstep(0.25, 0.6, surf[i].w)); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { let r = dot(v.q, v.q); if (r > 1.0) { discard; } return vec4f(v.c * (1.0 - 0.45 * r), 1.0); }
`;

/** Same surface shader as a whole body, on a mesh that follows the particles. */
const SKINDRAW = FRAME + NOISE + BODY + GLOW + ATMO + SURFACE_BINDINGS + RINGFN + MATTER + LOOKS + SURFACE_FS + /* wgsl */ `
struct Sh { q: vec4f, off: vec3f, k: f32, grid: u32, body: u32, cuts: u32, side: u32, warm: f32, glow: f32, lumpy: f32, seed: f32, cut: array<vec4f, 2>, plane: vec4f };
@group(2) @binding(0) var<uniform> S: Sh;
@group(2) @binding(1) var<storage, read> sv: array<vec4f>;
struct V { @builtin(position) pos: vec4f, @location(0) P: vec3f, @location(1) X: vec3f, @location(2) N: vec3f, @location(3) E: vec3f, @location(4) k: vec3f };
fn lump(X: vec3f, seed: f32, amount: f32) -> f32 {
  let p = X * 1.35 + seed * 5.7; let a = gnoise(p).w * 0.62 + gnoise(p * 2.3 + 4.0).w * 0.30 + gnoise(p * 5.1 + 9.0).w * 0.11; let c = cells(X * 1.9 + seed * 3.1); return amount * (a * 0.55 - 0.32 * pow(max(0.0, 1.0 - c.x * 1.5), 2.0));
}
fn high(X: vec3f, B: Body) -> f32 { if (B.ids.w >= 2u) { return textureSampleLevel(tH, smp, uvOf(X), 1.0).r * 0.001 * B.shape.w; } return lump(X, B.tint.w, B.shape.w); }
@vertex fn vs(@builtin(vertex_index) vi: u32) -> V {
  let B = bodies[S.body]; let w = S.grid + 1u; let r = vi % (w * w); let X = gridDir(vi / (w * w), r % w, r / w, S.grid); let a = sv[vi * 4u]; let b = sv[vi * 4u + 1u]; let c = sv[vi * 4u + 2u]; let d = sv[vi * 4u + 3u];
  var p = a.xyz; var N = b.xyz; let E = normalize(c.xyz - N * dot(c.xyz, N));
  if (B.shape.w > 0.0) { // small bodies keep their irregular outline: relief stands on the fitted surface
    let h = high(X, B); p += d.xyz * h; let t = normalize(vec3f(-X.y, X.x, 0.0) + vec3f(1e-5, 0.0, 0.0)); let u = cross(X, t); let e = 0.014; let gx = (high(normalize(X + t * e), B) - h) / e; let gy = (high(normalize(X + u * e), B) - h) / e; N = normalize(N - (E * gx + cross(N, E) * gy) / (1.0 + h));
  }
  var o: V; let W = S.off + qrot(S.q, p) * S.k; o.P = (W - B.center) / B.R; o.X = X; o.N = qrot(S.q, N); o.E = qrot(S.q, E); let T = b.w * S.warm; o.k = vec3f(a.w, min(T, 1.25) + 1.95 * (1.0 - exp(-max(T - 1.25, 0.0) / 3.8)) + log(max(T, 6.0) / 6.0), c.w); o.pos = F.viewProj * vec4f(W, 1.0); if (a.w >= 1.0) { o.k.x = 1.2; } return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  var B = bodies[S.body]; let X = normalize(v.X); let dx = dpdx(v.X); let dy = dpdy(v.X); for (var c = 0u; c < S.cuts; c++) { let s = dot(X, S.cut[c].xyz) - S.cut[c].w; if ((s > 0.0) != (((S.side >> c) & 1u) == 1u)) { discard; } }
  let W = B.center + v.P * B.R; if (S.plane.w > -1e29 && dot(W, S.plane.xyz) > S.plane.w) { discard; }
  if (max(length(dpdx(v.P)) / max(length(dx), 1e-7), length(dpdy(v.P)) / max(length(dy), 1e-7)) > 5.0 * S.lumpy) { discard; } // a scrap drawn out between pieces that part
  let n = 0.5 + 0.42 * gnoise(X * 31.0).w + 0.20 * gnoise(X * 83.0).w; let edge = 0.12 + 0.76 * clamp(n, 0.0, 1.0) - v.k.x; if (edge < 0.0) { discard; }
  let N0 = normalize(v.N); let Ew = normalize(v.E - N0 * dot(v.E, N0)); let g = geoOf(X, dx, dy, 0.0); let M = mat3x3f(Ew, cross(N0, Ew), N0) * transpose(mat3x3f(g.E, g.Nn, X));
  B.state.x = v.k.y; B.state.z = max(B.state.z, v.k.y); B.atmo.w = v.k.z; var col = shadeBody(B, v.P, X, N0, normalize(-W), g, M);
  let hot = smoothstep(0.16, 0.0, edge) * step(0.02, v.k.x); col += blackbody(max(v.k.y, 1.2) * 1.15) * hot * 0.8; return vec4f(col * F.exposure, 1.0);
}
`;

/** Air over a skin: the same thin shell as over a whole body, bent to follow the surface as it stretches. */
const AIRSKIN = FRAME + NOISE + BODY + ATMO + /* wgsl */ `
@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(1) var<storage, read> bodies: array<Body>;
struct Sh { q: vec4f, off: vec3f, k: f32, grid: u32, body: u32, cuts: u32, side: u32, warm: f32, R: f32, lumpy: f32, seed: f32, cut: array<vec4f, 2>, plane: vec4f };
@group(1) @binding(0) var<uniform> S: Sh;
@group(1) @binding(1) var<storage, read> sv: array<vec4f>;
struct V { @builtin(position) pos: vec4f, @location(0) W: vec3f, @location(1) C: vec3f, @location(2) X: vec3f, @location(3) k: vec2f };
@vertex fn vs(@builtin(vertex_index) vi: u32) -> V {
  let B = bodies[S.body]; let a = atmoOf(u32(B.atmo.x)); let p = sv[vi * 4u]; let n = sv[vi * 4u + 1u]; let R = S.R * S.k; let N = qrot(S.q, n.xyz); let G = S.off + qrot(S.q, p.xyz) * S.k; let w = S.grid + 1u; let r = vi % (w * w);
  var o: V; o.X = gridDir(vi / (w * w), r % w, r / w, S.grid); o.C = G - N * R; o.W = G + N * (R * ((a.top - 1.0) * B.atmo.y + 0.0015)); o.k = vec2f(p.w, max(sv[vi * 4u + 2u].w, smoothstep(0.6, 1.2, n.w))); o.pos = F.viewProj * vec4f(o.W, 1.0); return o;
}
struct Out { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
@fragment fn fs(v: V) -> Out {
  let B = bodies[S.body]; var a = atmoOf(u32(B.atmo.x)); let st = B.atmo.y; a.Hr *= st; a.Hm *= st; a.top = 1.0 + (a.top - 1.0) * st; a.ray /= st; a.mie /= st; a.absorb /= st;
  let X = normalize(v.X); for (var c = 0u; c < S.cuts; c++) { let s = dot(X, S.cut[c].xyz) - S.cut[c].w; if ((s > 0.0) != (((S.side >> c) & 1u) == 1u)) { discard; } } if (S.plane.w > -1e29 && dot(v.W, S.plane.xyz) > S.plane.w) { discard; }
  let R = S.R * S.k; let o = -v.C / R; let d = normalize(v.W); let b = dot(o, d); let q = b * b - dot(o, o) + 1.0; var tg = -1.0; if (q > 0.0) { let t = -b - sqrt(q); if (t > 0.0) { tg = t; } }
  let bt = b * b - dot(o, o) + a.top * a.top; let entry = max(0.0, -b - sqrt(max(bt, 0.0))) * R; var out: Out; out.z = clamp(1e-5 / max(entry * dot(d, F.fwd.xyz), 1e-5), 0.0, 1.0); var L = vec3f(0.0); var T = vec3f(1.0);
  for (var i = 0u; i < 2u; i++) { let Li = B.light[i]; if (i == 1u && dot(Li.color, vec3f(1.0)) <= 0.0) { continue; } var vis = 1.0; if (B.occ[0].w > 0.0) { vis = sphereShadow(B.occ[0].xyz - select(normalize(o + d * max(-b, 0.0)), o + d * tg, tg > 0.0), B.occ[0].w, Li.dir, Li.ang); } let r = scatter(a, o, d, tg, Li.dir, vis, 18, 0.5); L += r.L * Li.color; T = r.T; }
  if (a.night > 0.0 && B.atmo.z > 0.0 && tg < 0.0) { let p = o + d * max(-b, 0.0); let h = length(p) - 1.0; let sun = dot(normalize(p), B.light[0].dir); L += (vec3f(0.10, 0.22, 0.07) * exp(-pow((h - 0.0145) / 0.0016, 2.0)) + vec3f(0.10, 0.035, 0.03) * exp(-pow((h - 0.021) / 0.005, 2.0)) * 0.7) * 0.030 * smoothstep(0.05, -0.25, sun); }
  let keep = (1.0 - smoothstep(0.0, 0.35, v.k.x)) * (1.0 - 0.85 * smoothstep(0.1, 0.7, v.k.y)); out.c = vec4f(L * F.exposure * keep, mix(1.0, clamp(dot(T, vec3f(0.33, 0.34, 0.33)), 0.0, 1.0), keep)); return out;
}
`;

export interface MatterView { cam: V3; bodies: DrawBody[]; place: (o: Domain | Resting | { org: V3; near: unknown; fade: number }) => { off: V3; k: number; q: [number, number, number, number]; v: V3; warm: number; body: number; fade?: number }; dots: boolean; light: { dir: V3; ang: number; color: V3 }; ambient: number; glow: { at: V3; r: number; color: V3 }; shades: { c: V3; r: number }[]; /** the body the view is about: its melt boils in a pattern of that size */ home: { at: V3; r: number }; /** how far exposed matter is set back behind skin, in drawn units */ sink: number; plane: [number, number, number, number] | null; /** which groups of matter the plane opens */ cut?: (o: Domain | Resting | { org: V3 }) => boolean }

export class MatterRenderer {
  private p: Record<string, GPURenderPipeline> = {}; private k!: Kernel; private lay: Record<string, GPUBindGroupLayout> = {};
  private roots: GPUBuffer; private info: GPUBuffer; private lists: GPUBuffer[]; private counts: GPUBuffer[]; private args: GPUBuffer[]; private mu: GPUBuffer[]; private cu: GPUBuffer[]; private groups: GPUBindGroup[] = []; private cgroups: GPUBindGroup[] = []; private own: { groups: GPUBindGroup[]; cgroups: GPUBindGroup[] } | null = null; private past: { groups: GPUBindGroup[]; cgroups: GPUBindGroup[] } | null = null; /** set while other particles than the living ones are shown: how many */ alt: { n: number } | null = null;
  private acc: GPUTexture[] = []; private front?: GPUTexture; private shade?: GPUBindGroup; private frontG?: GPUBindGroup; private w = 0; private h = 0; private cap: number;
  private shells: { s: Shell; group: GPUBindGroup; body: number; tex: string; n: number; grid: number; air: number }[] = []; private shellU = new Map<Shell, { u: GPUBuffer; g: GPUBindGroup }>(); private on = [false, false]; private dots = false; count = 0;
  static readonly pipelineCount = 8;

  constructor(private r: Renderer, private m: Matter) {
    const d = r.dev; this.cap = Math.max(m.solver.capacity, MAX_ROOTS * BLOCK); this.roots = storage(d, 'frames', (MAX_ROOTS + RESTS) * 64); this.info = storage(d, 'relicInfo', 64 * 32);
    this.lists = [0, 1].map((i) => storage(d, `list${i}`, this.cap * 8)); this.counts = [0, 1].map((i) => storage(d, `count${i}`, 32)); this.args = [0, 1].map(() => d.createBuffer({ size: 32, usage: BU.INDIRECT | BU.COPY_DST })); this.mu = [0, 1].map(() => d.createBuffer({ size: 512, usage: BU.UNIFORM | BU.COPY_DST })); this.cu = [0, 1].map(() => d.createBuffer({ size: 48, usage: BU.UNIFORM | BU.COPY_DST }));
  }
  async compile(step: () => void) {
    const r = this.r, d = r.dev, S = 'read-only-storage' as const, buf = (type: GPUBufferBindingType, binding: number): GPUBindGroupLayoutEntry => ({ binding, visibility: 3, buffer: { type } }), cap = String(this.cap);
    this.lay.part = d.createBindGroupLayout({ entries: [buf('uniform', 0), ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((b) => buf(S, b))] }); this.lay.front = d.createBindGroupLayout({ entries: [{ binding: 0, visibility: 2, texture: { sampleType: 'depth' } }] });
    this.lay.shade = d.createBindGroupLayout({ entries: [buf('uniform', 0), ...[1, 2, 3, 4].map((binding) => ({ binding, visibility: 2, texture: { sampleType: 'unfilterable-float' as const } })), { binding: 5, visibility: 2, texture: { sampleType: 'depth' } }] }); this.lay.skin = d.createBindGroupLayout({ entries: [buf('uniform', 0), buf(S, 1)] });
    this.k = new Kernel(d, 'classify', CLASSIFY, 'main', ['u', 'r', 'r', 'w', 'w', 'r', 'r', 'r', 'r']);
    const splat = d.createShaderModule({ label: 'splat', code: SPLAT }), add_: GPUBlendState = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } }, over: GPUBlendState = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } }, prim: GPUPrimitiveState = { topology: 'triangle-strip' };
    const jobs: Promise<void>[] = [this.k.compile().then(step), d.createRenderPipelineAsync({ label: 'splat-depth', layout: d.createPipelineLayout({ bindGroupLayouts: [r.soloLayout, this.lay.part] }), vertex: { module: splat, entryPoint: 'vsDepth' }, fragment: { module: splat, entryPoint: 'fsDepth', targets: [] }, primitive: prim, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' } }).then((x) => { this.p.depth = x; step(); }),
      d.createRenderPipelineAsync({ label: 'splat-acc', layout: d.createPipelineLayout({ bindGroupLayouts: [r.soloLayout, this.lay.part, this.lay.front] }), vertex: { module: splat, entryPoint: 'vs' }, fragment: { module: splat, entryPoint: 'fs', targets: Array.from({ length: ACC }, () => ({ format: 'rgba16float' as const, blend: add_ })) }, primitive: prim }).then((x) => { this.p.acc = x; step(); })];
    const mk = (n: string, code: string, l: GPUBindGroupLayout[], o: Parameters<Renderer['pipeline']>[3]) => jobs.push(r.pipeline(n, code, l, o).then((x) => { this.p[n] = x; step(); }));
    mk('shade', SHADE, [r.soloLayout, this.lay.shade], { write: true, blend: over }); mk('grains', GRAINS.replace('LISTCAP', cap), [r.soloLayout, this.lay.part], { blend: over, topology: 'triangle-strip' }); mk('dots', DOTS, [r.soloLayout, this.lay.part], { write: true, topology: 'triangle-strip' }); mk('skindraw', SKINDRAW, [r.frameLayout, r.texLayout, this.lay.skin], { write: true, cull: 'back' });
    mk('airskin', AIRSKIN, [r.frameLayout, this.lay.skin], { cull: 'back', blend: { color: { srcFactor: 'one', dstFactor: 'src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } } });
    await Promise.all(jobs); this.own = this.bindTo(this.m.solver.idPos, this.m.solver.idVel, this.m.solver.idMat, this.m.solver.idSurf, this.m.solver.idRef, this.m.solver.idKin, this.m.names, this.m.veil, this.m.bVeil); this.groups = this.own.groups; this.cgroups = this.own.cgroups;
    r.hook('opaque', 10, (p) => this.opaque(p)); r.hook('blended', 20, (p) => this.blended(p));
  }
  /** Shows recorded particles in place of the living ones, or the living ones again. */
  other(rec: Recorder | null) { if (rec) this.past ??= this.bindTo(rec.pos, rec.vel, rec.mat, rec.surf, rec.ref, rec.kin, rec.names, rec.veil, rec.bVeil); const g = rec ? this.past! : this.own!; this.groups = g.groups; this.cgroups = g.cgroups; this.alt = rec ? { n: 0 } : null; }
  private bindTo(p0: GPUBuffer, v0: GPUBuffer, m0: GPUBuffer, s0: GPUBuffer, r0: GPUBuffer, k0: GPUBuffer, names: GPUBuffer, veil: GPUBuffer, bVeil: GPUBuffer) {
    const d = this.r.dev, M = this.m, groups: GPUBindGroup[] = [], cgroups: GPUBindGroup[] = []; for (const i of [0, 1]) {
      const [pos, vel, mat, surf, ref, kin] = i ? [M.bPos, M.bVel, M.bMat, M.bSurf, M.bRef, M.bKin] : [p0, v0, m0, s0, r0, k0];
      groups[i] = d.createBindGroup({ layout: this.lay.part, entries: [this.mu[i], this.roots, this.info, pos, vel, mat, surf, ref, this.lists[i], kin, names].map((buffer, binding) => ({ binding, resource: { buffer } })) }); cgroups[i] = this.k.bind(this.cu[i], pos, surf, this.lists[i], this.counts[i], this.roots, i ? bVeil : veil, kin, vel);
    } return { groups, cgroups };
  }
  private resize() {
    const r = this.r, d = r.dev; if (this.w === r.width && this.h === r.height) return; this.w = r.width; this.h = r.height; this.acc.forEach((t) => t.destroy()); this.front?.destroy(); const RA = 0x10, TB = 0x04;
    this.acc = Array.from({ length: ACC }, (_, i) => d.createTexture({ label: `splat${i}`, size: [this.w, this.h], format: 'rgba16float', usage: RA | TB })); this.front = d.createTexture({ label: 'splatFront', size: [this.w, this.h], format: 'depth32float', usage: RA | TB });
    this.frontG = d.createBindGroup({ layout: this.lay.front, entries: [{ binding: 0, resource: this.front.createView() }] }); this.shade = d.createBindGroup({ layout: this.lay.shade, entries: [{ binding: 0, resource: { buffer: this.mu[0] } }, ...this.acc.map((t, i) => ({ binding: i + 1, resource: t.createView() })), { binding: 5, resource: this.front.createView() }] });
  }

  /** Before the main pass: sorts particles into surface and spray, and blends the surface into its own targets. */
  prepare(enc: GPUCommandEncoder, v: MatterView) {
    this.resize(); const M = this.m, q = this.r.dev.queue, count = this.alt ? this.alt.n : M.solver.n, live = count > 0, rest = M.resting.length + (this.alt ? 0 : M.adrift.length) > 0; this.on = [live, rest]; this.dots = v.dots; this.shells = []; if (!live && !rest) { this.sweep(); return; }
    const f = new Float32Array((MAX_ROOTS + RESTS) * 16); const put = (o: Parameters<MatterView['place']>[0], a: number, b: number, base: number) => { const x = v.place(o); for (let r = Math.floor(a / BLOCK); r < Math.ceil(b / BLOCK); r++) f.set([...x.q, ...x.off, x.k, ...x.v, x.warm, 1, x.fade ?? 1, v.plane && v.cut?.(o) ? 1 : 0, 0], (base + r) * 16); return x; };
    for (const D of M.domains) put(D, D.start, D.end, 0); for (const R of M.resting) put(R, R.start, R.start + R.count, MAX_ROOTS); for (const A of M.adrift) put(A, A.start, A.start + A.count, A.moved ? 0 : MAX_ROOTS); q.writeBuffer(this.roots, 0, f);
    const inf = new Float32Array(64 * 8); M.relics.forEach((r, i) => { if (r) inf.set([...tintOf(r.id), r.seed % 13, ...dyeOf(r.id, i), r.R], i * 8); }); q.writeBuffer(this.info, 0, inf);
    let hi = 0; for (const R of M.resting) hi = Math.max(hi, R.start + R.count); for (const A of M.adrift) if (!A.moved) hi = Math.max(hi, A.start + A.count); const top = [count, hi], per = v.dots ? 1 : Math.round(24 * Math.min(1, Math.max(0.34, 56000 / (count + hi * 0.5))));
    for (const i of [0, 1]) {
      const a = new ArrayBuffer(512), F = new Float32Array(a), U = new Uint32Array(a); F.set([...v.light.dir, v.light.ang, ...v.light.color, v.ambient, ...v.glow.at, v.glow.r, ...v.glow.color, 0]); U.set([i ? MAX_ROOTS : 0, per, top[i], Math.min(12, v.shades.length)], 16); F.set([1, v.sink, 0, 0], 20); F.set(v.plane ?? [0, 0, 0, -1e30], 24); v.shades.slice(0, 12).forEach((s, k) => F.set([...s.c, s.r], 28 + k * 4)); F.set([...v.home.at, v.home.r], 76); q.writeBuffer(this.mu[i], 0, a); q.writeBuffer(this.cu[i], 0, new Uint32Array([0, top[i], this.cap, i ? MAX_ROOTS : 0, per, 0, 0, 0])); q.writeBuffer(this.cu[i], 32, new Float32Array(v.plane ?? [0, 0, 0, -1e30])); q.writeBuffer(this.counts[i], 0, new Uint32Array([4, 0, 0, 0, 4, 0, 0, 0]));
    }
    const c = enc.beginComputePass({ label: 'classify' }); for (const i of [0, 1]) if (top[i]) { c.setPipeline(this.k.pipeline); c.setBindGroup(0, this.cgroups[i]); c.dispatchWorkgroups(Math.ceil(top[i] / 256)); } c.end();
    for (const i of [0, 1]) if (top[i]) enc.copyBufferToBuffer(this.counts[i], 0, this.args[i], 0, 32); this.per = per; this.top = top;
    if (!v.dots) {
      const d = enc.beginRenderPass({ label: 'splat-depth', colorAttachments: [], depthStencilAttachment: { view: this.front!.createView(), depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'store' } }); d.setPipeline(this.p.depth); d.setBindGroup(0, this.r.soloGroup); for (const i of [0, 1]) if (top[i]) { d.setBindGroup(1, this.groups[i]); d.drawIndirect(this.args[i], 0); } d.end();
      const s = enc.beginRenderPass({ label: 'splat', colorAttachments: this.acc.map((t) => ({ view: t.createView(), loadOp: 'clear' as const, storeOp: 'store' as const, clearValue: [0, 0, 0, 0] })) }); s.setPipeline(this.p.acc); s.setBindGroup(0, this.r.soloGroup); s.setBindGroup(2, this.frontG!); for (const i of [0, 1]) if (top[i]) { s.setBindGroup(1, this.groups[i]); s.drawIndirect(this.args[i], 0); } s.end();
      for (const s of M.shells) {
        const o = 'pieces' in s.owner ? (s.owner as Domain) : (s.owner as Resting), x = v.place(o), t = s.relic.tpl!, L = s.relic.look!, r0 = s.relic; if (x.body < 0 || v.bodies.length >= 95) continue; let e = this.shellU.get(s);
        if (!e) { const u = this.r.dev.createBuffer({ size: 256, usage: BU.UNIFORM | BU.COPY_DST }); e = { u, g: this.r.dev.createBindGroup({ layout: this.lay.skin, entries: [{ binding: 0, resource: { buffer: u } }, { binding: 1, resource: { buffer: s.buf } }] }) }; this.shellU.set(s, e); }
        // a skin keeps the look of the body it came from, whoever owns it now
        const bi = v.bodies.push({ ...v.bodies[x.body], type: 'planet', hidden: true, skin: true, textures: L.tex, look: L.look, flag: L.flag, relief: L.relief, lump: L.lump, air: L.air, airScale: L.airScale, night: L.night, tint: L.tint, material: r0.material ?? 0, temperature: r0.surfT, polar: r0.polar, frost: 0, heat: 0, blur: 0 }) - 1;
        const a = new ArrayBuffer(256), F = new Float32Array(a), U = new Uint32Array(a); F.set([...x.q, ...x.off, x.k]); U.set([t.skin.grid, bi, s.relic.cuts.length, s.side], 8); F.set([x.warm, s.relic.R, (s.relic.R * x.k) / Math.max(v.bodies[x.body].R, 1e-9), s.relic.seed], 12); s.relic.cuts.forEach((c, i) => F.set([...c.n, c.d], 16 + i * 4)); F.set((v.cut?.(o) && v.plane) || [0, 0, 0, -1e30], 24); q.writeBuffer(e.u, 0, a); this.shells.push({ s, group: e.g, body: bi, tex: L.tex, n: t.skin.verts, grid: t.skin.grid, air: L.air });
      }
    }
    this.sweep();
  }
  private per = 12; private top = [0, 0]; skip: string | null = null;
  private sweep() { for (const [s, e] of this.shellU) if (!this.m.shells.includes(s)) { this.shellU.delete(s); const u = e.u; setTimeout(() => u.destroy(), 500); } }
  /** One dot for each simulated particle, and nothing else. */
  drawDots(p: GPURenderPassEncoder) { if (!this.on[0] && !this.on[1]) return; p.setPipeline(this.p.dots); p.setBindGroup(0, this.r.soloGroup); for (const i of [0, 1]) if (this.top[i]) { p.setBindGroup(1, this.groups[i]); p.draw(4, this.top[i]); } }
  private opaque(p: GPURenderPassEncoder) {
    if (this.dots || (!this.on[0] && !this.on[1])) return;
    if (this.skip !== 'skindraw') { p.setPipeline(this.p.skindraw); p.setBindGroup(0, this.r.frameGroup); for (const s of this.shells) { const g = this.r.grid(s.grid); p.setBindGroup(1, this.r.textureGroup(s.tex)); p.setBindGroup(2, s.group); p.setIndexBuffer(g.buf, 'uint32'); p.drawIndexed(g.n); } }
    if (this.skip === 'shade') return; p.setPipeline(this.p.shade); p.setBindGroup(0, this.r.soloGroup); p.setBindGroup(1, this.shade!); p.draw(3);
  }
  private blended(p: GPURenderPassEncoder) {
    if (this.dots || (!this.on[0] && !this.on[1])) return;
    if (this.skip !== 'airskin' && this.shells.some((s) => s.air > 0)) { p.setPipeline(this.p.airskin); p.setBindGroup(0, this.r.frameGroup); for (const s of this.shells) if (s.air > 0) { const g = this.r.grid(s.grid); p.setBindGroup(1, s.group); p.setIndexBuffer(g.buf, 'uint32'); p.drawIndexed(g.n); } }
    if (this.skip === 'grains') return; p.setPipeline(this.p.grains); p.setBindGroup(0, this.r.soloGroup);
    // the list length sits in the indirect arguments; every entry stands for several grains
    for (const i of [0, 1]) if (this.top[i]) { p.setBindGroup(1, this.groups[i]); p.drawIndirect(this.args[i], 16); }
  }
}

const TINT: Record<string, V3> = { mercury: [0.95, 0.90, 0.86], venus: [1.25, 1.05, 0.78], earth: [1.02, 0.96, 0.90], moon: [1.0, 0.98, 0.95], mars: [1.62, 0.92, 0.60], theia: [1.35, 0.95, 0.74], io: [1.6, 1.35, 0.72], vesta: [1.1, 1.05, 0.98], ceres: [0.6, 0.6, 0.6], jupiter: [1.02, 0.86, 0.70], saturn: [1.08, 0.94, 0.70], uranus: [0.70, 0.96, 1.02], neptune: [0.38, 0.62, 0.92], titan: [1.3, 0.95, 0.5], sun: [36, 29, 22], star: [36, 29, 22], reddwarf: [32, 22, 15], bluestar: [34, 36, 40], whitedwarf: [36, 36, 36], remnant: [36, 36, 38] };
const tintOf = (id: string): V3 => TINT[id] ?? [1, 1, 1];
const DYES: V3[] = [[0.95, 0.72, 0.36], [0.33, 0.66, 0.98], [0.98, 0.42, 0.34], [0.46, 0.86, 0.52], [0.80, 0.56, 0.98], [0.98, 0.90, 0.50], [0.40, 0.88, 0.86], [0.96, 0.60, 0.80]];
const DYE: Record<string, V3> = { earth: [0.33, 0.66, 0.98], theia: [0.98, 0.52, 0.30], mars: [0.98, 0.42, 0.30], moon: [0.85, 0.85, 0.85], jupiter: [0.95, 0.72, 0.46], saturn: [0.95, 0.85, 0.55] };
export const dyeOf = (id: string, slot: number): V3 => DYE[id] ?? DYES[slot % DYES.length];
void add; void len; void mul; void sub;
