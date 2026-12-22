// The places worth the trip: volcanic plumes, ice jets, comet tails, the asteroid belt, and rings that turn into ice.
import { BELT as BELT_ROCKS } from '../sim/rings.ts';
import { storage } from '../gpu/kit.ts';
import type { V3 } from '../math.ts';
import type { Renderer } from './renderer.ts';
import { FRAME, NOISE } from './wgsl/common.ts';

const HEAD = FRAME + NOISE + /* wgsl */ `
@group(0) @binding(0) var<uniform> F: Frame;
fn zOf(p: vec3f) -> f32 { return clamp(1e-5 / max(dot(p, F.fwd.xyz), 1e-5), 0.0, 1.0); }
`;

const PLUME = HEAD + /* wgsl */ `
struct P { base: vec4f, axis: vec4f, body: vec4f, light: vec4f, color: vec4f }; // base + height; axis + width; planet centre + radius; light + kind; colour + seed
@group(1) @binding(0) var<storage, read> ps: array<P>;
struct V { @builtin(position) pos: vec4f, @location(0) w: vec3f, @location(1) @interpolate(flat) i: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let p = ps[i]; let c = p.base.xyz + p.axis.xyz * p.base.w * 0.55; let f = normalize(c); let x = normalize(cross(f, F.up.xyz)); let y = cross(x, f);
  let q = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0) * p.base.w * select(1.35, 1.05, p.light.w > 0.5); let w = c + x * q.x + y * q.y;
  var o: V; o.w = w; o.i = i; o.pos = F.viewProj * vec4f(w, 1.0); return o;
}
struct O { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
// density of a fountain in still vacuum: a narrow column, a canopy along the envelope of all trajectories, thin fill between
fn fountain(q: vec3f, seed: f32) -> f32 {
  let z = q.z; let r = length(q.xy); if (z < 0.0 || z > 1.15) { return 0.0; }
  let env = 1.0 - r * r * 1.45; let ang = atan2(q.y, q.x); let t = F.time * 0.10;
  let ray = 0.55 + 0.75 * gnoise(vec3f(cos(ang) * 3.1, sin(ang) * 3.1, seed + r * 1.6 - t)).w + 0.35 * gnoise(vec3f(cos(ang) * 8.0, sin(ang) * 8.0, seed * 2.0 + r * 3.0 - t * 1.6)).w;
  let column = (3.4 * exp(-pow(r / (0.030 + 0.13 * z), 2.0)) * exp(-2.2 * z) + 1.6 * exp(-(r * r + z * z) / 0.012));
  let canopy = 0.50 * exp(-pow((z - env * 0.84) / (0.13 + 0.22 * r), 2.0)) * exp(-r * r * 3.2) * smoothstep(0.88, 0.40, r);
  let fill = 0.34 * smoothstep(-0.18, 0.55, env - z) * exp(-r * 2.8) * (1.0 - 0.45 * z);
  return (column + (canopy + fill) * max(ray, 0.0)) * smoothstep(0.0, 0.03, z);
}
@fragment fn fs(v: V) -> O {
  let p = ps[v.i]; let d = normalize(v.w); let H = p.base.w; var o: O; o.c = vec4f(0.0); o.z = 0.0;
  let L = p.light.xyz; let cosT = dot(d, L); // forward scattering: ice and dust shine when the light is behind them
  if (p.light.w < 0.5) {
    let ax = p.axis.xyz; let ex = normalize(cross(ax, vec3f(0.31, 0.77, 0.55))); let ey = cross(ax, ex);
    let c = p.base.xyz + ax * H * 0.5; let b = dot(d, c); let q = b * b - dot(c, c) + H * H * 1.35; if (q <= 0.0) { discard; }
    let s = sqrt(q); let t0 = max(b - s, 0.0); let t1 = b + s; let n = 26; let dt = (t1 - t0) / f32(n); let j = fract(52.98 * fract(dot(v.pos.xy, vec2f(0.0671, 0.00584))));
    // stop at the ground
    let g = dot(d, p.body.xyz); let gq = g * g - dot(p.body.xyz, p.body.xyz) + p.body.w * p.body.w; var tg = 1e30; if (gq > 0.0 && g > 0.0) { tg = g - sqrt(gq); }
    var sum = 0.0; for (var i = 0; i < n; i++) { let t = t0 + (f32(i) + j) * dt; if (t > tg) { break; } let w = d * t - p.base.xyz; let u = vec3f(dot(w, ex), dot(w, ey), dot(w, ax)) / H;
      let wp = d * t - p.body.xyz; let k = dot(wp, L); let lat = length(wp - L * k); let lit = select(smoothstep(p.body.w * 0.985, p.body.w * 1.01, lat), 1.0, k > 0.0); sum += fountain(u, p.color.w) * lit; }
    let phase = 0.75 + 1.6 * pow(max(cosT, 0.0), 3.0); let a = 1.0 - exp(-sum * dt / H * 1.15);
    o.c = vec4f(p.color.rgb * a * phase * F.exposure, 0.0); o.z = zOf(d * max(b, 1e-6)); return o;
  }
  // a thin jet: the column of a widening Gaussian cone along the line of sight, in closed form
  let ax = p.axis.xyz; let w0 = -p.base.xyz; let b = dot(d, ax); let dd = dot(d, w0); let e = dot(ax, w0); let den = max(1.0 - b * b, 1e-4); let t = (b * e - dd) / den; let z = clamp((e - b * dd) / den, 0.0, H * 1.6);
  let near = p.base.xyz + ax * z; let tt = max(dot(near, d), 1e-6); let dist = length(near - d * tt); let u = z / H; let wd = H * (p.axis.w + 0.105 * u + 0.085 * u * u); let sig = wd;
  let g = exp(-dist * dist / (sig * sig)); let wob = 0.82 + 0.4 * gnoise(vec3f(u * 5.0 - F.time * 0.35, p.color.w * 7.0, dist / sig)).w;
  let col = g * (exp(-u * 2.6) + 1.5 * exp(-u * 22.0)) * pow(p.axis.w * H / wd, 0.85) / sqrt(den) * wob * smoothstep(1.55, 0.7, u);
  let wp = d * tt - p.body.xyz; let k = dot(wp, L); let lat = length(wp - L * k); let lit = select(smoothstep(p.body.w * 0.99, p.body.w * 1.01, lat), 1.0, k > 0.0);
  let phase = 0.10 + 0.55 * pow(max(0.5 + 0.5 * cosT, 0.0), 2.0) + 4.2 * pow(max(cosT, 0.0), 7.0);
  o.c = vec4f(p.color.rgb * col * phase * lit * F.exposure, 0.0); o.z = zOf(d * tt); return o;
}
`;

/** Soft ribbons through a list of points: comet tails. */
const RIBBON = HEAD + /* wgsl */ `
struct R { color: vec4f, k: vec4f }; // k: first point, count, texture seed, streakiness
@group(1) @binding(0) var<storage, read> pts: array<vec4f>; // position, half width
@group(1) @binding(1) var<storage, read> rs: array<R>;
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) i: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let r = rs[i]; let n = u32(r.k.y); let k = min(vi >> 1u, n - 1u); let b = u32(r.k.x); let P = pts[b + k]; let A = pts[b + select(0u, k - 1u, k > 0u)]; let B = pts[b + min(k + 1u, n - 1u)];
  let t = normalize(cross(B.xyz - A.xyz, P.xyz)); let s = f32(vi & 1u) * 2.0 - 1.0; let w = max(P.w, length(P.xyz) * F.fwd.w * 1.2);
  var o: V; o.pos = F.viewProj * vec4f(P.xyz + t * w * s, 1.0); o.uv = vec2f(f32(k) / f32(n - 1u), s); o.i = i; return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let r = rs[v.i]; let x = clamp(v.uv.y, -1.0, 1.0); let u = clamp(v.uv.x, 0.0, 1.0); let e = 1.0 - x * x; let soft = exp(-x * x * 3.6) * e * e;
  var n = 1.0; if (r.k.w > 0.0) { n = 0.45 + 1.1 * pow(clamp(0.5 + 0.8 * gnoise(vec3f(x * 5.5 + r.k.z, u * 1.7 - F.time * 0.05, r.k.z)).w + 0.3 * gnoise(vec3f(x * 14.0, u * 3.0 - F.time * 0.08, r.k.z)).w, 0.0, 1.5), 2.0); n = mix(1.0, n, r.k.w); }
  let fade = pow(clamp(1.0 - u, 0.0, 1.0), 1.7) * smoothstep(0.0, 0.10, u); return vec4f(r.color.rgb * max(soft, 0.0) * fade * n * F.exposure, 0.0);
}
`;

const COMA = HEAD + /* wgsl */ `
struct C { center: vec4f, color: vec4f }; // camera-relative, radius; colour, core sharpness
@group(1) @binding(0) var<storage, read> cs: array<C>;
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) i: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let c = cs[i]; let f = normalize(c.center.xyz); let x = normalize(cross(f, F.up.xyz)); let y = cross(x, f); let q = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0);
  var o: V; o.pos = F.viewProj * vec4f(c.center.xyz + (x * q.x + y * q.y) * c.center.w, 1.0); o.q = q; o.i = i; return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { let c = cs[v.i]; let r = length(v.q); if (r > 1.0) { discard; } let g = (1.0 / (1.0 + pow(r * c.color.w, 1.6)) - 1.0 / (1.0 + pow(c.color.w, 1.6))) * (1.0 - r * r); return vec4f(c.color.rgb * g * F.exposure, 0.0); }
`;

/** A population of rocks on real Kepler orbits, solved in the vertex shader. */
const BELT = HEAD + /* wgsl */ `
struct U { cam: vec4f, sun: vec4f, k: vec4f, dir: vec4f }; // camera from the compression origin + openness; host position from it + time; mu, brightness, pixel size, mode
struct R { a: vec4f, b: vec4f }; // a, e, mean anomaly, n; P axis (octahedral), Q axis, tone
@group(1) @binding(0) var<uniform> u: U;
@group(1) @binding(1) var<storage, read> rocks: array<R>;
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) c: vec3f };
fn oct(e: vec2f) -> vec3f { var v = vec3f(e, 1.0 - abs(e.x) - abs(e.y)); if (v.z < 0.0) { v = vec3f((1.0 - abs(v.yx)) * select(vec2f(-1.0), vec2f(1.0), v.xy >= vec2f(0.0)), v.z); } return normalize(v); }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let r = rocks[i]; let M = r.a.z + r.a.w * u.sun.w; let e = r.a.y; var E = M + e * sin(M); for (var k = 0; k < 4; k++) { E -= (E - e * sin(E) - M) / (1.0 - e * cos(E)); }
  let P = oct(r.b.xy); let n = oct(r.b.zw); let Q = cross(n, P); let x = r.a.x * (cos(E) - e); let y = r.a.x * sqrt(1.0 - e * e) * sin(E);
  let rel = P * x + Q * y; let p = u.sun.xyz + rel; let d = length(p); let AU = 149597.87; let c = AU * (sqrt(d / AU + 0.02) - 0.14142136); let f = exp(u.cam.w * log(max(c, 1e-3) / max(d, 1e-3)));
  let w = p * f - u.cam.xyz; let D = length(w); var o: V; let h = hash11(i * 3u + 1u); let size = (0.42 + 0.62 * h * h * h * h) * u.k.z;
  var clip = F.viewProj * vec4f(w, 1.0); let q = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0); clip = vec4f(clip.xy + q * (size + 0.7) * 2.0 * F.viewport.zw * clip.w, clip.z, clip.w);
  let L = normalize(-rel); let phase = 0.35 + 0.65 * max(0.5 - 0.5 * dot(normalize(w), L), 0.0); let near = smoothstep(2.0, 60.0, D);
  o.pos = clip; o.q = q * (size + 0.7) / size; o.c = mix(vec3f(0.62, 0.55, 0.47), vec3f(0.80, 0.76, 0.70), h) * phase * u.k.y * near * (0.25 + 0.9 * h * h); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { let a = smoothstep(1.35, 0.35, length(v.q)); return vec4f(v.c * a * F.exposure, a * 0.0); }
`;

/** Ring ice. The sheet near the camera is replaced by separate blocks on a hashed lattice, three sizes of cell deep. */
const ICE = HEAD + /* wgsl */ `
struct U { center: vec4f, n: vec4f, x: vec4f, y: vec4f, light: vec4f, cell: vec4f, frac: vec4f, prof: vec4f }; // see Extras.ice()
@group(1) @binding(0) var<uniform> u: U;
@group(1) @binding(1) var ringTex: texture_2d<f32>;
@group(1) @binding(2) var ringSmp: sampler;
override RAD: i32 = 9; override GRID: u32 = 7u; override LEVEL: f32 = 0.0; override INNER: f32 = 0.0;
const FACES = array<mat3x3f, 6>(mat3x3f(0.,1.,0., 0.,0.,1., 1.,0.,0.), mat3x3f(0.,-1.,0., 0.,0.,1., -1.,0.,0.), mat3x3f(-1.,0.,0., 0.,0.,1., 0.,1.,0.), mat3x3f(1.,0.,0., 0.,0.,1., 0.,-1.,0.), mat3x3f(0.,1.,0., -1.,0.,0., 0.,0.,1.), mat3x3f(0.,1.,0., 1.,0.,0., 0.,0.,-1.));
struct V { @builtin(position) pos: vec4f, @location(0) w: vec3f, @location(1) n: vec3f, @location(2) m: vec3f, @location(3) @interpolate(flat) h: vec4f };
fn shape(X: vec3f, h: vec3f) -> f32 { return 1.0 + 0.42 * gnoise(X * 1.15 + h * 19.0).w + 0.20 * gnoise(X * 2.6 + h * 7.0).w; }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  var o: V; o.pos = vec4f(2.0, 2.0, 2.0, 1.0); let side = u32(RAD * 2); let layers = 4u; let scale = pow(2.7, LEVEL); let s = u.cell.x * scale;
  let cx = i32(ii % side) - RAD; let cy = i32((ii / side) % side) - RAD; let cz = i32(ii / (side * side)) - 2;
  // integer cell of the camera at this level, handed over in halves that 32-bit floats keep exact
  let base = vec2i(floor(vec2f(u.frac.xy) / scale)); let fr = fract(vec2f(u.frac.xy) / scale); let id = vec3i(base + vec2i(cx, cy), cz); let h = rnd3(id * 3 + vec3i(i32(LEVEL) * 977, 11, 5)); let g = rnd3(id * 5 + vec3i(7, i32(LEVEL) * 131, 3));
  let local = (vec2f(f32(cx), f32(cy)) + h.xy - fr) * s; let zz = (f32(cz) + 0.5 + (h.z - 0.5) * 0.9) * u.cell.y * 0.5;
  let P = u.x.xyz * local.x + u.y.xyz * local.y + u.n.xyz * (zz - u.cell.z); let D = length(vec3f(local, zz - u.cell.z)); let far = f32(RAD) * s;
  if (length(local) > far * 0.98 || length(local) < INNER * s) { return o; }
  let rr = length(P - u.center.xyz) / u.center.w; let uu = (rr - u.prof.x) / (u.prof.y - u.prof.x); let pr = textureSampleLevel(ringTex, ringSmp, vec2f(uu, 0.5), 2.0); let al = select(pr.a, 0.8 * step(0.0, uu) * step(uu, 1.0), u.prof.z > 0.5) * step(0.0, uu) * step(uu, 1.0);
  if (g.x > al * 0.95) { return o; }
  let size = s * (0.055 + 0.21 * g.y * g.y * g.y) * select(1.0, 0.72, LEVEL > 1.5) * u.cell.w * smoothstep(far, far * 0.80, length(local)) * mix(1.0, smoothstep(INNER * s, INNER * s * 1.25, length(local)), step(0.5, LEVEL)); if (size <= 0.0) { return o; }
  let w = GRID + 1u; let f = vi / (w * w); let r = vi % (w * w); let t = tan((vec2f(f32(r % w), f32(r / w)) / f32(GRID) * 2.0 - 1.0) * (PI / 4.0)); let X = normalize(FACES[f] * vec3f(t, 1.0));
  let sq = 0.75 + 0.5 * g; let k = shape(X, g); let e = 0.16; let T = normalize(cross(X, vec3f(0.3, 0.9, 0.2))); let B = cross(X, T);
  let q0 = X * k * sq; let q1 = normalize(X + T * e); let q2 = normalize(X + B * e); let N = normalize(cross(q1 * shape(q1, g) * sq - q0, q2 * shape(q2, g) * sq - q0));
  let an = F.time * (0.05 + 0.25 * h.x) * select(-1.0, 1.0, g.z > 0.5) + h.y * 6.28; let ax = normalize(g - 0.5); let c = cos(an); let sn = sin(an);
  let W = q0 * c + cross(ax, q0) * sn + ax * dot(ax, q0) * (1.0 - c); let NN = N * c + cross(ax, N) * sn + ax * dot(ax, N) * (1.0 - c);
  let wp = P + (u.x.xyz * W.x + u.y.xyz * W.y + u.n.xyz * W.z) * size; o.w = wp; o.n = u.x.xyz * NN.x + u.y.xyz * NN.y + u.n.xyz * NN.z; o.m = X * 2.0 + g * 13.0; o.h = vec4f(h.x, pr.r, size, al); o.pos = F.viewProj * vec4f(wp, 1.0); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  var N = normalize(v.n); let V = normalize(-v.w); let D = length(v.w); let px = D * F.fwd.w / v.h.z; let fine = 1.0 - smoothstep(0.05, 0.4, px * 3.0);
  if (fine > 0.0) { let a = gnoise(v.m * 2.2); let b = gnoise(v.m * 6.3); let c = gnoise(v.m * 17.0); N = normalize(N - (a.xyz * 0.30 + b.xyz * 0.17 + c.xyz * 0.08 * (1.0 - smoothstep(0.05, 0.3, px * 17.0))) * fine); }
  let L = u.light.xyz; let nl = dot(N, L); let back = pow(max(dot(-V, L), 0.0), 4.0);
  let cc = v.w - u.center.xyz; let k = dot(cc, L); let lat = length(cc - L * k) / u.center.w; let day = select(smoothstep(0.93, 1.01, lat), 1.0, k > 0.0);
  let deep = exp(-0.5 * v.h.w * max(0.0, 1.0 - dot(cc, u.n.xyz) * sign(dot(L, u.n.xyz)) / (u.cell.y) - 0.2)); // blocks on the far side sit in the shade of the others
  let tone = mix(vec3f(0.86, 0.81, 0.73), vec3f(0.96, 0.98, 1.0), 0.25 + 0.75 * v.h.x) * (0.80 + 0.28 * v.h.x);
  // ice lets light through: thin edges glow when lit from behind, and the shaded side is never quite dark
  let rim = pow(1.0 - max(dot(N, V), 0.0), 2.5); let through = max(0.35 - nl, 0.0) * vec3f(0.10, 0.145, 0.19); let H = normalize(L + V); let sp = pow(max(dot(N, H), 0.0), 60.0) * 0.5 * step(0.0, nl);
  let col = (tone * (max(nl, 0.0) * 1.15 * mix(0.55, 1.0, deep) + 0.10 * (0.5 + 0.5 * nl) + back * rim * 1.9 + 0.045) + through + sp) * day + tone * 0.006;
  let fog = smoothstep(u.light.w * 0.62, u.light.w, D); return vec4f(col * F.exposure * (1.0 - fog * 0.35), 1.0);
}
`;

export interface PlumeDef { base: V3; height: number; axis: V3; width: number; planet: V3; R: number; light: V3; jet: boolean; color: V3; seed: number }
export interface RibbonDef { points: Float32Array; color: V3; seed: number; streak: number }
export interface ComaDef { center: V3; radius: number; color: V3; sharp: number }
export interface BeltDef { cam: V3; w: number; host: V3; time: number; bright: number }
export interface IceDef { center: V3; R: number; normal: V3; light: V3; ix: number; iy: number; height: number; strength: number; inner: number; outer: number; kind: number }

const ROCKS = BELT_ROCKS, CELL = 0.0075, THICK = 0.115, LEVELS: { rad: number; grid: number; inner: number }[] = [{ rad: 9, grid: 9, inner: 0 }, { rad: 13, grid: 5, inner: 3.0 }, { rad: 17, grid: 3, inner: 4.6 }, { rad: 26, grid: 2, inner: 6.0 }];

export class Extras {
  /** orbits of the belt: size, shape, place on it, pace, directions */
  readonly rocks = makeBelt();
  plumes: PlumeDef[] = []; ribbons: RibbonDef[] = []; comas: ComaDef[] = []; belt: BeltDef | null = null; ice: IceDef | null = null;
  private p: Record<string, GPURenderPipeline> = {}; private ices: GPURenderPipeline[] = [];
  private plumeBuf: GPUBuffer; private ptsBuf: GPUBuffer; private ribBuf: GPUBuffer; private comaBuf: GPUBuffer; private beltU: GPUBuffer; private iceU: GPUBuffer; private rockBuf: GPUBuffer;
  private g: Record<string, GPUBindGroup> = {}; private iceLayout!: GPUBindGroupLayout;
  static readonly pipelineCount = 8;

  constructor(private r: Renderer) {
    const d = r.dev; this.plumeBuf = storage(d, 'plumes', 40 * 80); this.ptsBuf = storage(d, 'ribbon-pts', 16 * 64 * 16); this.ribBuf = storage(d, 'ribbons', 16 * 32); this.comaBuf = storage(d, 'comas', 8 * 32);
    this.beltU = d.createBuffer({ size: 64, usage: 0x48 }); this.iceU = d.createBuffer({ size: 128, usage: 0x48 }); this.rockBuf = storage(d, 'belt', ROCKS * 32); d.queue.writeBuffer(this.rockBuf, 0, this.rocks);
  }
  async compile(step?: () => void) {
    const r = this.r, d = r.dev, S = 'read-only-storage' as const, add: GPUBlendState = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } };
    const lay = (...t: GPUBufferBindingType[]) => d.createBindGroupLayout({ entries: t.map((type, binding) => ({ binding, visibility: 3, buffer: { type } })) });
    const one = lay(S), two = lay(S, S), belt = lay('uniform', S); this.iceLayout = d.createBindGroupLayout({ entries: [{ binding: 0, visibility: 3, buffer: { type: 'uniform' } }, { binding: 1, visibility: 3, texture: {} }, { binding: 2, visibility: 3, sampler: {} }] });
    const mk = async (name: string, code: string, l: GPUBindGroupLayout, o: Parameters<Renderer['pipeline']>[3]) => { const p = await r.pipeline(name, code, [r.soloLayout, l], o); step?.(); return p; };
    const [a, b, c, e] = await Promise.all([mk('plume', PLUME, one, { blend: add, topology: 'triangle-strip' }), mk('ribbon', RIBBON, two, { blend: add, topology: 'triangle-strip' }), mk('coma', COMA, one, { blend: add, topology: 'triangle-strip' }), mk('belt', BELT, belt, { blend: add, topology: 'triangle-strip' })]);
    this.p = { plume: a, ribbon: b, coma: c, belt: e };
    // blocks of ice share one shader; constants pick the level. RAD and INNER are fixed per level.
    this.ices = await Promise.all(LEVELS.map((l, i) => mk(`ice${i}`, ICE, this.iceLayout, { write: true, cull: 'back', constants: { RAD: l.rad, GRID: l.grid, LEVEL: i, INNER: l.inner } })));
    const bg = (l: GPUBindGroupLayout, ...bufs: GPUBuffer[]) => d.createBindGroup({ layout: l, entries: bufs.map((buffer, binding) => ({ binding, resource: { buffer } })) });
    this.g = { plume: bg(one, this.plumeBuf), ribbon: bg(two, this.ptsBuf, this.ribBuf), coma: bg(one, this.comaBuf), belt: bg(belt, this.beltU, this.rockBuf) };
    r.hook('opaque', 30, (p) => this.opaque(p)); r.hook('blended', 10, (p) => this.blended(p));
  }
  private bindRing() { const t = this.r.ringTexture; if (!t || this.g.ice) return; this.g.ice = this.r.dev.createBindGroup({ layout: this.iceLayout, entries: [{ binding: 0, resource: { buffer: this.iceU } }, { binding: 1, resource: t.createView() }, { binding: 2, resource: this.r.linear }] }); }

  private opaque(p: GPURenderPassEncoder) {
    const q = this.r.dev.queue; p.setBindGroup(0, this.r.soloGroup);
    this.bindRing();
    if (this.ice && this.g.ice) {
      const i = this.ice, n = i.normal, seed: V3 = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], x = unit(cross(seed, n)), y = cross(n, x);
      q.writeBuffer(this.iceU, 0, new Float32Array([...i.center, i.R, ...n, 0, ...x, 0, ...y, 0, ...i.light, CELL * Math.pow(2.7, 3) * 26, CELL, THICK, i.height, i.strength, i.ix, i.iy, 0, 0, i.inner, i.outer, i.kind, 0]));
      p.setBindGroup(1, this.g.ice); LEVELS.forEach((l, k) => { const g = this.r.grid(l.grid); p.setPipeline(this.ices[k]); p.setIndexBuffer(g.buf, 'uint32'); p.drawIndexed(g.n, (l.rad * 2) ** 2 * 4); });
    }
  }
  private blended(p: GPURenderPassEncoder) {
    const q = this.r.dev.queue; p.setBindGroup(0, this.r.soloGroup);
    if (this.belt) { const b = this.belt; q.writeBuffer(this.beltU, 0, new Float32Array([...b.cam, b.w, ...b.host, b.time, 0, b.bright * Math.min(1, Math.pow(this.r.height / 1080, 1.6)), Math.max(0.8, this.r.height / 1080), 0, 0, 0, 0, 0])); p.setPipeline(this.p.belt); p.setBindGroup(1, this.g.belt); p.draw(4, ROCKS); }
    if (this.ribbons.length) {
      let n = 0; const rs = new Float32Array(this.ribbons.length * 8); this.ribbons.slice(0, 16).forEach((r, i) => { q.writeBuffer(this.ptsBuf, n * 16, r.points as Float32Array<ArrayBuffer>); rs.set([...r.color, 0, n, r.points.length / 4, r.seed, r.streak], i * 8); n += r.points.length / 4; });
      q.writeBuffer(this.ribBuf, 0, rs); p.setPipeline(this.p.ribbon); p.setBindGroup(1, this.g.ribbon); this.ribbons.slice(0, 16).forEach((r, i) => p.draw(r.points.length / 2, 1, 0, i));
    }
    if (this.comas.length) { q.writeBuffer(this.comaBuf, 0, new Float32Array(this.comas.slice(0, 8).flatMap((c) => [...c.center, c.radius, ...c.color, c.sharp]))); p.setPipeline(this.p.coma); p.setBindGroup(1, this.g.coma); p.draw(4, Math.min(8, this.comas.length)); }
    if (this.plumes.length) { q.writeBuffer(this.plumeBuf, 0, new Float32Array(this.plumes.slice(0, 40).flatMap((s) => [...s.base, s.height, ...s.axis, s.width, ...s.planet, s.R, ...s.light, s.jet ? 1 : 0, ...s.color, s.seed]))); p.setPipeline(this.p.plume); p.setBindGroup(1, this.g.plume); p.draw(4, Math.min(40, this.plumes.length)); }
  }
}
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
export const ICE_CELL = CELL;

/** Orbits like those of the real main belt: between Mars and Jupiter, with the gaps Jupiter's resonances have swept clean. */
function makeBelt(): Float32Array<ArrayBuffer> {
  let s = 20261222; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, AU = 149597.8707, f = new Float32Array(ROCKS * 8), GM = 132712440041.9e-3;
  const gaps: [number, number][] = [[2.065, 0.03], [2.502, 0.028], [2.825, 0.022], [2.958, 0.018], [3.279, 0.05]];
  const oct = (v: V3): [number, number] => { const l = Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]); let x = v[0] / l, y = v[1] / l; if (v[2] < 0) { const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), b = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = a; y = b; } return [x, y]; };
  for (let i = 0; i < ROCKS;) {
    const a = 2.12 + 1.2 * Math.pow(rnd(), 0.85); if (gaps.some(([g, w]) => Math.abs(a - g) < w * (0.6 + rnd() * 0.8))) continue;
    const e = Math.min(0.3, 0.02 + 0.09 * Math.sqrt(-2 * Math.log(1 - rnd() * 0.98))), inc = 0.10 * Math.sqrt(-2 * Math.log(1 - rnd() * 0.98)), O = rnd() * 6.2832, w = rnd() * 6.2832, A = a * AU;
    const cO = Math.cos(O), sO = Math.sin(O), cw = Math.cos(w), sw = Math.sin(w), ci = Math.cos(inc), si = Math.sin(inc), P: V3 = [cO * cw - sO * sw * ci, sO * cw + cO * sw * ci, sw * si], N: V3 = [sO * si, -cO * si, ci];
    f.set([A, e, rnd() * 6.2832, Math.sqrt(GM / (A * A * A)), ...oct(P), ...oct(N)], i * 8); i++;
  }
  return f;
}
