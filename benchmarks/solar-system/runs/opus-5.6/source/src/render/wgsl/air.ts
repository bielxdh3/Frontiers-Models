// Atmosphere shells, rings, stars (the shining kind) and their glow, the night sky, and lines.
import { GRID } from '../../sim/rings.ts';
import { ATMO, BODY, FRAME, GLOW, NOISE, RINGFN } from './common.ts';

const HEAD = FRAME + NOISE + BODY + /* wgsl */ `
@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(1) var<storage, read> bodies: array<Body>;
@group(0) @binding(2) var smp: sampler;
@group(0) @binding(3) var ringSmp: sampler;
`;

/** Air is drawn once per body over the finished surface: what it adds, and how much of what lies behind survives. */
export const AIR = HEAD + ATMO + /* wgsl */ `
struct V { @builtin(position) pos: vec4f, @location(0) P: vec3f, @location(1) @interpolate(flat) id: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) id: u32) -> V {
  let B = bodies[id]; let grid = 48u; let w = grid + 1u; let f = vi / (w * w); let r = vi % (w * w); let a = atmoOf(u32(B.atmo.x));
  let X = gridDir(f, r % w, r / w, grid); let P = qrot(B.q, X * vec3f(1.0, 1.0, B.shape.x)) * (1.0 + (a.top - 1.0) * B.atmo.y) * 1.0035;
  var o: V; o.P = P; o.id = id; o.pos = F.viewProj * vec4f(B.center + P * B.R, 1.0); return o;
}
struct Out { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
@fragment fn fs(v: V) -> Out {
  let B = bodies[v.id]; var a = atmoOf(u32(B.atmo.x)); let st = B.atmo.y;
  a.Hr *= st; a.Hm *= st; a.top = 1.0 + (a.top - 1.0) * st; a.ray /= st; a.mie /= st; a.absorb /= st;
  // work in a frame where an oblate globe is a unit sphere
  let k = vec3f(1.0, 1.0, 1.0 / B.shape.x);
  let o = qinv(B.q, -B.center / B.R) * k; let ray = normalize(B.center + v.P * B.R); let dk = qinv(B.q, ray) * k; let d = normalize(dk);
  let b = dot(o, d); let q = b * b - dot(o, o) + 1.0; var tg = -1.0;
  if (q > 0.0) { let t = -b - sqrt(q); if (t > 0.0) { tg = t; } }
  // depth of the shell's near side: bodies in front of the air hide it, the planet inside it does not
  let bt = b * b - dot(o, o) + a.top * a.top; let entry = max(0.0, -b - sqrt(max(bt, 0.0))) / length(dk) * B.R;
  var out: Out; out.z = clamp(1e-5 / max(entry * dot(ray, F.fwd.xyz), 1e-5), 0.0, 1.0);
  var L = vec3f(0.0); var T = vec3f(1.0);
  for (var i = 0u; i < 2u; i++) {
    let Li = B.light[i];
    if (i == 1u && dot(Li.color, vec3f(1.0)) <= 0.0) { continue; }
    let Lm = normalize(qinv(B.q, Li.dir) * k);
    var vis = 1.0;
    if (B.occ[0].w > 0.0) { let p = qrot(B.q, select(normalize(o + d * max(-b, 0.0)), o + d * tg, tg > 0.0) / k); vis = sphereShadow(B.occ[0].xyz - p, B.occ[0].w, Li.dir, Li.ang); }
    let r = scatter(a, o, d, tg, Lm, vis, 18, 0.5); L += r.L * Li.color; T = r.T;
  }
  if (a.night > 0.0 && B.atmo.z > 0.0 && tg < 0.0) { // airglow: two faint emissive layers seen edge-on
    let p = o + d * max(-b, 0.0); let h = length(p) - 1.0; let sun = dot(normalize(p), normalize(qinv(B.q, B.light[0].dir) * k));
    L += (vec3f(0.10, 0.22, 0.07) * exp(-pow((h - 0.0145) / 0.0016, 2.0)) + vec3f(0.10, 0.035, 0.03) * exp(-pow((h - 0.021) / 0.005, 2.0)) * 0.7) * 0.030 * smoothstep(0.05, -0.25, sun);
  }
  out.c = vec4f(L * F.exposure, clamp(dot(T, vec3f(0.33, 0.34, 0.33)), 0.0, 1.0)); return out;
}
`;

export const RINGS = HEAD + GRID + /* wgsl */ `
@group(1) @binding(0) var ringTex: texture_2d<f32>;
@group(1) @binding(1) var<storage, read> gx: array<vec4f>;
@group(1) @binding(2) var<storage, read> phase: array<vec2f>;
` + RINGFN + /* wgsl */ `
struct V { @builtin(position) pos: vec4f, @location(0) P: vec3f, @location(1) @interpolate(flat) id: u32 };
override SEG: u32 = 256u;
// instance = body * 2 + half (0: the half beyond the planet, 1: the near half), so that air can be drawn between them
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) inst: u32) -> V {
  let id = inst >> 1u; let half = inst & 1u; let B = bodies[id]; let n = B.ringN.xyz;
  var e = B.center - n * dot(B.center, n); let l = length(e);
  if (l < 1e-9) { e = cross(n, vec3f(0.3, 0.5, 0.8)); }
  e = normalize(e); let u = cross(n, e);
  let a = (f32(vi >> 1u) / f32(SEG) - 0.5 + f32(half)) * PI; let r = select(B.ringR.x, B.ringR.y * 1.0002, (vi & 1u) == 1u);
  let P = (e * cos(a) + u * sin(a)) * r; var o: V; o.P = P; o.id = id; o.pos = F.viewProj * vec4f(B.center + P * B.R, 1.0); return o;
}
/** Share of the ring's grains that are still in their places here: where some have left, the sheet has a hole. */
fn calmAt(tab: u32, P: vec3f, B: Body) -> f32 {
  let M = ringBase(B.ringN.xyz); let f = atan2(dot(P, M[1]), dot(P, M[0])); let r = length(P); let a = B.ringR.x * B.ringR.x; let y = clamp((r * r - a) / (B.ringR.y * B.ringR.y - a), 0.0, 1.0) * f32(ROWS) - 0.5; let y0 = floor(y); var s = 0.0;
  for (var i = 0; i < 2; i++) { let row = u32(clamp(i32(y0) + i, 0, i32(ROWS) - 1)); let x = fract((f - phase[tab * ROWS + row].y) / TURN) * f32(COLS) - 0.5; let x0 = floor(x); let j = u32(i32(x0) + i32(COLS)) % COLS; let b = tab * NG + row * COLS; s += mix(gx[b + j].w, gx[b + (j + 1u) % COLS].w, x - x0) * select(1.0 - (y - y0), y - y0, i == 1); }
  return s;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let B = bodies[v.id]; let r = length(v.P); let dr = fwidth(r); let span = B.ringR.y - B.ringR.x;
  var p = ringProfile(r, B.ringR.x, B.ringR.y, B.ringR.z, max(0.0, log2(max(dr / span * 8192.0, 1e-3))));
  // structure finer than the profile, which only appears close up
  let fine = 1.0 - smoothstep(0.0002, 0.0012, dr);
  if (fine > 0.0) { let n = gnoise(vec3f(r * 900.0, 1.3, 2.0)).w * 0.6 + gnoise(vec3f(r * 3100.0, 4.3, 7.0)).w * 0.4; p = vec4f(p.rgb * (1.0 + 0.18 * n * fine), clamp(p.a * (1.0 + 0.35 * n * fine), 0.0, 0.995)); }
  let n = B.ringN.xyz; let V = normalize(-(B.center + v.P * B.R)); let L = B.light[0].dir; let s = ringLight(p, B.ringN.w, dot(n, V), dot(n, L), dot(-V, L));
  var vis = sphereShadow(-v.P, 1.0 - 0.5 * (1.0 - B.shape.x), L, B.light[0].ang + 0.0012);
  for (var k = 0u; k < 4u; k++) { vis = min(vis, sphereShadow(B.occ[k].xyz - v.P, B.occ[k].w, L, B.light[0].ang)); }
  let hue = p.rgb / max(max(p.r, max(p.g, p.b)), 0.02); let col = B.light[0].color * vis * s.rgb + hue * s.a * 0.0008 * F.misc.w + B.light[1].color * s.rgb * 0.35;
  // while flying through (ringR.w > 0) the sheet gives way to single pieces of ice around the camera, 3.6 Mm deep
  var keep = 1.0 - B.ringR.w * (1.0 - smoothstep(1.5, 3.7, length(B.center + v.P * B.R))); if (B.ids.z > 0u) { keep *= calmAt(B.ids.z - 1u, v.P, B); }
  return vec4f(col * F.exposure * keep, s.a * keep);
}
`;

export const SUN = HEAD + GLOW + /* wgsl */ `
struct V { @builtin(position) pos: vec4f, @location(0) P: vec3f, @location(1) X: vec3f, @location(2) @interpolate(flat) id: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) id: u32) -> V {
  let B = bodies[id]; let grid = u32(B.bounceColor.w); let w = grid + 1u; let f = vi / (w * w); let r = vi % (w * w); let X = gridDir(f, r % w, r / w, grid);
  let P = qrot(B.q, X * vec3f(1.0, 1.0, B.shape.x)); var o: V; o.P = P; o.X = X; o.id = id; o.pos = F.viewProj * vec4f(B.center + P * B.R, 1.0); return o;
}
fn ridge(n: f32) -> f32 { return 1.0 - 2.1 * abs(n); }
fn warp3(p: vec3f) -> vec3f { return vec3f(gnoise(p).w, gnoise(p + vec3f(31.4, 7.7, 1.9)).w, gnoise(p + vec3f(5.2, 53.1, 17.3)).w); }
// active regions live in two belts either side of the equator
fn activity(X: vec3f, seed: f32) -> f32 {
  let belt = exp(-pow((abs(X.z) - 0.30) / 0.17, 2.0)); let n = gnoise(X * 2.6 + seed).w + 0.45 * gnoise(X * 6.1 + seed).w; return belt * smoothstep(0.30, 0.78, n);
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let B = bodies[v.id]; if (B.ids.w == 1u && dot(B.center + v.P * B.R, F.clip.xyz) > F.clip.w) { discard; } let X = normalize(v.X); let V = normalize(-(B.center + v.P * B.R)); let mu = max(dot(normalize(v.P), V), 0.0); let px = max(length(dpdx(v.X)), length(dpdy(v.X)));
  let t = F.time; let act = activity(X, B.tint.w * 3.0);
  // plasma follows magnetic field lines: a slow broad flow, a finer one inside it, and threads combed along both
  let w1 = warp3(X * 3.4 + vec3f(0.0, 0.0, t * 0.006)); let Y = X + w1 * 0.085;
  let w2 = warp3(Y * 12.0 + vec3f(t * 0.014, 0.0, 0.0)); let Z = Y + w2 * mix(0.030, 0.050, act);
  var fil = 0.0; var amp = 0.0; var f = 19.0; var a = 1.0;
  for (var i = 0; i < 6; i++) {
    let k = 1.0 - smoothstep(0.15, 0.42, px * f); if (k <= 0.0) { break; }
    let n = gnoise(Z * f + vec3f(f32(i) * 7.1, t * 0.010 * sqrt(f), 3.0)).w; fil += a * k * select(ridge(n), n * 1.3, i >= 3); amp += a; f *= 2.17; a *= 0.80;
  }
  fil = fil / max(amp, 0.6);
  let broad = w1.x * 0.55 + w1.y * w2.x * 0.5 + 0.35 * w2.z;
  var heat = 0.30 + 1.05 * fil + 0.42 * broad + act * (0.85 + 0.9 * fil);
  for (var k = 0u; k < 4u; k++) { let o = B.occ[k]; if (o.w > 0.0) { let far = acos(clamp(dot(X, normalize(o.xyz)), -1.0, 1.0)) - o.w; heat += length(o.xyz) * exp(-pow(far / 0.10, 2.0)) * (1.1 * cos(far * 34.0) + 0.55); } } // a wave running around the star
  let spark = pow(clamp(fil * 1.15 + 0.35 * w2.y + act * 0.6 - 0.10, 0.0, 1.0), 3.0); // small bright points between the threads
  let spot = smoothstep(0.86, 0.99, act + 0.16 * w2.x) * 0.75;
  var c = mix(vec3f(0.40, 0.125, 0.022), vec3f(0.90, 0.430, 0.120), smoothstep(-0.24, 0.26, heat));
  c = mix(c, vec3f(1.18, 0.780, 0.390), smoothstep(0.18, 0.80, heat)); c = mix(c, vec3f(2.05, 1.76, 1.36), smoothstep(0.72, 1.55, heat));
  c += vec3f(1.0, 0.90, 0.72) * spark * 0.95; c *= 1.0 - spot;
  // limb darkening, stronger in blue, as measured in visible light; the very edge keeps a warm skin of gas
  let e = 1.0 - mu; let e2 = 1.0 - mu * mu;
  c *= vec3f(1.0 - 0.30 * e - 0.08 * e2, 1.0 - 0.47 * e - 0.12 * e2, 1.0 - 0.68 * e - 0.16 * e2) * 1.10;
  c += vec3f(0.62, 0.22, 0.06) * pow(e, 5.0) * (0.35 + 0.8 * fil);
  // the Sun's own colours suit its temperature; hotter stars lose the orange, cooler ones deepen it
  let hotter = smoothstep(0.97, 0.62, B.tint.r); let cooler = smoothstep(0.97, 0.45, B.tint.b); let grey = dot(c, vec3f(0.35, 0.45, 0.20)); c = mix(c, vec3f(grey) * vec3f(1.18, 1.20, 1.16), hotter * 0.92); c = mix(c, c * vec3f(1.05, 0.80, 0.55), cooler);
  return vec4f(c * B.tint.rgb * B.state.x * F.exposure, 1.0);
}
`;

/** Arcs of gas standing on the limb, and flares raised by tools: bundles of strands along magnetic loops. */
export const ARCS = HEAD + /* wgsl */ `
struct Arc { foot: vec4f, axis: vec4f, size: vec4f }; // foot direction + body index; loop plane + seed; height, width, brightness, age
@group(1) @binding(0) var<storage, read> arcs: array<Arc>;
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) k: vec4f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let A = arcs[ii / 7u]; let sd = f32(ii % 7u) - 3.0; let B = bodies[u32(A.foot.w)]; let s = f32(vi >> 1u) / 48.0; let side = f32(vi & 1u) * 2.0 - 1.0; let h = hash11(ii * 7u + 3u);
  let up = normalize(A.foot.xyz); let al = normalize(cross(up, A.axis.xyz)); let across = cross(al, up);
  let h2 = hash11(ii * 13u + 5u); let ht = A.size.x * (0.45 + 0.75 * h2); let w = A.size.x * (0.95 + 0.9 * fract(A.axis.w * 1.37)) * (0.55 + 0.6 * h);
  let wob = across * (sd * A.size.y * 1.1 + gnoise(vec3f(s * 3.0 + f32(ii) * 1.7, F.time * 0.04, A.axis.w)).w * A.size.x * 0.22) + al * gnoise(vec3f(s * 2.0 + A.axis.w, F.time * 0.03, f32(ii))).w * A.size.x * 0.16;
  let a = s * PI; let a2 = a + 0.01;
  let p0 = normalize(up + al * cos(a) * w + wob) * (0.996 + ht * max(sin(a), 0.0));
  let p1 = normalize(up + al * cos(a2) * w + wob) * (0.996 + ht * max(sin(a2), 0.0));
  let P = B.center + qrot(B.q, p0) * B.R; let Q = B.center + qrot(B.q, p1) * B.R; let t = normalize(cross(Q - P, P)); let wd = max(A.size.y * B.R * (0.45 + 0.6 * h), length(P) * F.fwd.w * 1.5);
  var o: V; o.pos = F.viewProj * vec4f(P + t * wd * side, 1.0); o.uv = vec2f(s, side); o.k = vec4f(A.size.z * (0.4 + h), A.size.w, h, 0.0); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let y2 = min(v.uv.y * v.uv.y, 1.0); let foot = abs(v.uv.x * 2.0 - 1.0); let soft = exp(-y2 * 3.0) * (1.0 - y2) * mix(1.0, 0.25 + 0.95 * foot * foot, v.k.z);
  let n = 0.62 + 0.42 * gnoise(vec3f(v.uv.x * 5.0 - F.time * 0.09, 0.0, v.k.z * 40.0)).w;
  return vec4f(mix(vec3f(1.0, 0.30, 0.10), vec3f(1.0, 0.72, 0.42), clamp(n, 0.0, 1.0)) * soft * max(n, 0.0) * v.k.x * F.exposure, 0.0);
}
`;

/** Light spread by the eye and the lens around a star: smooth, without rays, rings or an edge. */
export const GLARE = HEAD + /* wgsl */ `
struct G { center: vec4f, color: vec4f, k: vec4f }; // camera-relative centre; colour times visible fraction; core angle, reach angle
@group(1) @binding(0) var<storage, read> glares: array<G>;
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) i: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let g = glares[i]; let c = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0); let r = length(g.center.xyz) * g.k.y;
  let f = normalize(g.center.xyz); let x = normalize(cross(f, F.up.xyz)); let y = cross(x, f);
  var p = F.viewProj * vec4f(g.center.xyz + (x * c.x + y * c.y) * r, 1.0); p.z = p.w * 0.999999; var o: V; o.pos = p; o.q = c; o.i = i; return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let g = glares[v.i]; let r = length(v.q);
  if (r >= 1.0) { discard; }
  let a = r * g.k.y; let c = g.k.x; let x = a / c; let halo = pow(1.0 + x * x * 0.55, -1.9); let wide = pow(1.0 + x * x / 30.0, -1.6); let edge = (1.0 - r * r) * (1.0 - r * r) * (1.0 - r * r);
  let near = exp(-5.0 * max(x - 0.92, 0.0)) * vec3f(1.9, 1.15, 0.62); // the bright skin of light hugging the disc
  return vec4f(g.color.rgb * (near + halo * vec3f(0.95, 0.76, 0.55) * 0.8 + wide * vec3f(0.034, 0.026, 0.020)) * edge, 0.0);
}
`;

export const SKY = FRAME + /* wgsl */ `
@group(0) @binding(0) var<uniform> F: Frame;
@group(1) @binding(0) var mw: texture_2d<f32>;
@group(1) @binding(1) var sm: sampler;
struct V { @builtin(position) pos: vec4f, @location(0) d: vec3f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0; var o: V; o.pos = vec4f(q, 0.0, 1.0);
  o.d = F.fwd.xyz + F.right.xyz * q.x * F.right.w + F.up.xyz * q.y * F.up.w; return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let e = normalize(v.d); let c = 0.91748206; let s = 0.39777716; let d = vec3f(e.x, e.y * c - e.z * s, e.y * s + e.z * c); // ecliptic -> equatorial
  let uv = vec2f(0.5 - atan2(d.y, d.x) / (2.0 * PI), acos(clamp(d.z, -1.0, 1.0)) / PI);
  let t = textureSampleLevel(mw, sm, uv, 0.0).rgb; var l = max(t * t * 0.6 - 0.010, vec3f(0.0)); l = mix(vec3f(dot(l, vec3f(0.3, 0.5, 0.2))), l, 0.28);
  return vec4f(l * vec3f(0.95, 0.97, 1.06) * 0.020 * F.starGain, 1.0);
}
`;

export const STARS = FRAME + /* wgsl */ `
@group(0) @binding(0) var<uniform> F: Frame;
@group(1) @binding(0) var<storage, read> stars: array<vec4f>; // direction (ecliptic); flux in the integer part, colour index in the fraction
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) c: vec3f, @location(2) s: f32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let s = stars[i]; let bv = fract(s.w) * 2.6 - 0.45; var o: V; let corner = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0);
  if (dot(s.xyz, F.fwd.xyz) < 0.05) { o.pos = vec4f(2.0, 2.0, 0.0, 1.0); return o; }
  let p = F.viewProj * vec4f(s.xyz * 1e6, 1.0); let b = floor(s.w) / 1024.0 * F.starGain;
  let scale = max(1.0, F.viewport.y / 1080.0); let sig = (0.62 + 0.55 * smoothstep(0.25, 6.0, b)) * scale; let rad = sig * 3.0; // pixels
  o.pos = vec4f(p.xy / p.w + corner * rad * 2.0 * F.viewport.zw, 0.0, 1.0); o.q = corner * rad; o.s = sig;
  let t = clamp(bv, -0.4, 2.0); let col = vec3f(1.0, clamp(1.02 - 0.24 * t - 0.03 * t * t, 0.5, 1.0), clamp(1.16 - 0.52 * t, 0.22, 1.35));
  o.c = mix(vec3f(1.0), col, 0.8) * min(b, 14.0) * scale * scale / (sig * sig * 2.6); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { let g = exp(-dot(v.q, v.q) / (2.0 * v.s * v.s)); return vec4f(v.c * max(g - 0.0111, 0.0), 0.0); }
`;

/** Lines of constant width on screen: orbits, predicted paths, tool outlines. */
export const LINES = FRAME + /* wgsl */ `
@group(0) @binding(0) var<uniform> F: Frame;
struct L { color: vec4f, k: vec4f }; // k: width in pixels, first point, number of points, dash density
@group(1) @binding(0) var<storage, read> pts: array<vec4f>;
@group(1) @binding(1) var<storage, read> lines: array<L>;
struct V { @builtin(position) pos: vec4f, @location(0) c: vec4f, @location(1) e: f32, @location(2) s: f32, @location(3) @interpolate(flat) w: vec2f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let seg = vi / 6u; let l = lines[ii]; var o: V;
  if (seg + 1u >= u32(l.k.z)) { o.pos = vec4f(2.0, 2.0, 0.0, 1.0); return o; }
  let corner = array<vec2u, 6>(vec2u(0, 0), vec2u(1, 0), vec2u(0, 1), vec2u(0, 1), vec2u(1, 0), vec2u(1, 1))[vi % 6u]; let base = u32(l.k.y);
  let A = pts[base + seg]; let B = pts[base + seg + 1u]; var a = F.viewProj * vec4f(A.xyz, 1.0); var b = F.viewProj * vec4f(B.xyz, 1.0); let near = 1e-5;
  if (a.w < near && b.w < near) { o.pos = vec4f(2.0, 2.0, 0.0, 1.0); return o; }
  if (a.w < near) { a = mix(a, b, (near - a.w) / (b.w - a.w)); }
  if (b.w < near) { b = mix(b, a, (near - b.w) / (a.w - b.w)); }
  let pa = a.xy / a.w * F.viewport.xy * 0.5; let pb = b.xy / b.w * F.viewport.xy * 0.5; var d = pb - pa; let len = length(d); d = select(vec2f(1.0, 0.0), d / len, len > 1e-4);
  let hw = l.k.x * 0.5 + 1.0; let side = f32(corner.y) * 2.0 - 1.0; let c = select(a, b, corner.x == 1u); let off = vec2f(-d.y, d.x) * side * hw;
  o.pos = vec4f(c.xy + off * 2.0 * F.viewport.zw * c.w, c.z, c.w); o.c = vec4f(l.color.rgb, l.color.a * select(A.w, B.w, corner.x == 1u));
  o.e = side * hw; o.s = f32(seg) + f32(corner.x); o.w = vec2f(l.k.x * 0.5, l.k.w); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  var a = v.c.a * clamp(v.w.x + 0.5 - abs(v.e), 0.0, 1.0);
  if (v.w.y > 0.0) { a *= smoothstep(0.30, 0.38, abs(fract(v.s * v.w.y - F.time * 0.6) - 0.5)); }
  return vec4f(v.c.rgb * a, 0.0);
}
`;
