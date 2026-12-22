// Light and small things that tools bring into the scene: glows, beams, flying rocks, marks on a surface, a star's last shell.
import { BU, storage } from '../gpu/kit.ts';
import type { V3 } from '../math.ts';
import type { Renderer } from './renderer.ts';
import { FRAME, GLOW, NOISE } from './wgsl/common.ts';

const HEAD = FRAME + NOISE + GLOW + /* wgsl */ `
@group(0) @binding(0) var<uniform> F: Frame;
struct I { a: vec4f, b: vec4f, c: vec4f };
@group(1) @binding(0) var<storage, read> items: array<I>;
fn corner(vi: u32) -> vec2f { return vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0); }
`;
/** Soft light: centre + radius; colour + sharpness. */
const GLOWS = HEAD + /* wgsl */ `
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) i: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V { let g = items[i]; let q = corner(vi); var o: V; o.q = q; o.i = i; let f = normalize(g.a.xyz); let x = normalize(cross(f, F.up.xyz)); let y = cross(x, f); o.pos = F.viewProj * vec4f(g.a.xyz - f * g.a.w * 0.6 + (x * q.x + y * q.y) * g.a.w, 1.0); return o; }
@fragment fn fs(v: V) -> @location(0) vec4f { let r = length(v.q); if (r >= 1.0) { discard; } let g = items[v.i]; let e = (1.0 - r * r) * (1.0 - r * r); return vec4f(g.b.rgb * e / (1.0 + pow(r * g.b.w, 1.8)) * F.exposure, 0.0); }
`;
/** A straight ray of light between two points: a white core in a coloured sleeve. */
const BEAMS = HEAD + /* wgsl */ `
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) i: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V { let g = items[i]; let s = f32(vi >> 1u); let side = f32(vi & 1u) * 2.0 - 1.0; let p = mix(g.a.xyz, g.b.xyz, s); let n = normalize(cross(g.b.xyz - g.a.xyz, p)); let w = max(g.a.w, length(p) * F.fwd.w * 5.0); var o: V; o.pos = F.viewProj * vec4f(p + n * w * side, 1.0); o.uv = vec2f(s, side); o.i = i; return o; }
@fragment fn fs(v: V) -> @location(0) vec4f { let g = items[v.i]; let x = abs(v.uv.y); let k = 0.92 + 0.16 * gnoise(vec3f(v.uv.x * 40.0 - F.time * 9.0, 0.0, 1.0)).w; let core = exp(-x * x * 90.0); let halo = exp(-x * x * 7.0) * (1.0 - x) ; return vec4f((vec3f(1.6) * core + g.c.rgb * halo * 0.55) * k * g.b.w * F.exposure, 0.0); }
`;
/** Tumbling rocks with an outline and a lit side; hot ones glow. a: centre, radius; b: light direction, light; c: tint, temperature (negative: antimatter). */
const ROCKS = HEAD + /* wgsl */ `
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) i: u32, @location(2) @interpolate(flat) L: vec4f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V { let g = items[i]; let q = corner(vi); let foot = max(dot(g.a.xyz, F.fwd.xyz), 1e-5) * F.fwd.w; let r = max(g.a.w, 0.8 * foot); var o: V; o.q = q * (r + 0.7 * foot) / r; o.i = i; o.L = vec4f(dot(g.b.xyz, F.right.xyz), dot(g.b.xyz, F.up.xyz), -dot(g.b.xyz, F.fwd.xyz), clamp(g.a.w / (0.8 * foot), 0.25, 1.0)); o.pos = F.viewProj * vec4f(g.a.xyz + (F.right.xyz * q.x + F.up.xyz * q.y) * (r + 0.7 * foot), 1.0); return o; }
struct O { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
@fragment fn fs(v: V) -> O {
  let g = items[v.i]; let s = f32(v.i) * 3.7 + 1.0; let spin = F.time * (0.15 + 0.5 * hash11(v.i)); let c = cos(spin); let n = sin(spin); let q = vec2f(v.q.x * c - v.q.y * n, v.q.x * n + v.q.y * c); let r2 = dot(q, q); var o: O; o.z = v.pos.z;
  let z = sqrt(max(1.0 - r2, 0.0)); let X = vec3f(q, z); let h = gnoise(X * 1.7 + s); let h2 = gnoise(X * 4.6 + s * 2.0); let edge = 0.84 + 0.22 * gnoise(vec3f(normalize(q + 1e-4) * 1.6, s)).w + 0.07 * gnoise(vec3f(normalize(q + 1e-4) * 5.0, s)).w; let a = smoothstep(edge, edge - 0.08, sqrt(r2)) * v.L.w; if (a <= 0.01) { discard; }
  let Lr = vec3f(v.L.x * c - v.L.y * n, v.L.x * n + v.L.y * c, v.L.z); let N = normalize(X + h.xyz * 0.55 + h2.xyz * 0.22); let nl = max(dot(N, Lr), 0.0);
  if (g.c.w < 0.0) { let rim = pow(1.0 - max(z, 0.0), 1.5); o.c = vec4f((vec3f(0.55, 0.75, 1.0) * (0.25 + 2.6 * rim) + vec3f(1.0) * pow(max(h.w, 0.0), 2.0) * 4.0) * F.exposure, 1.0) * a; return o; }
  let tone = 0.75 + 0.45 * h2.w; let col = g.c.rgb * tone * (nl * g.b.w + 0.012) + blackbody(g.c.w * (0.85 + 0.35 * h.w)); o.c = vec4f(col * F.exposure, 1.0) * a; return o;
}
`;
/** Scorched spots on a body that is still whole. a: centre, radius; b: normal, heat; c: age share, seed. */
const DECALS = HEAD + /* wgsl */ `
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) i: u32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V { let g = items[i]; let q = corner(vi); let n = g.b.xyz; let x = normalize(cross(n, select(vec3f(0., 0., 1.), vec3f(1., 0., 0.), abs(n.z) > 0.8))); let y = cross(n, x); var o: V; o.q = q; o.i = i; o.pos = F.viewProj * vec4f(g.a.xyz + (x * q.x + y * q.y) * g.a.w, 1.0); o.pos.z *= 1.00002; return o; }
@fragment fn fs(v: V) -> @location(0) vec4f { let g = items[v.i]; let n = gnoise(vec3f(v.q * 3.0, g.c.y)).w * 0.18 + gnoise(vec3f(v.q * 9.0, g.c.y)).w * 0.10; let r = length(v.q) + n; if (r > 1.0) { discard; } let pit = smoothstep(0.62, 0.30, r); let ash = smoothstep(1.0, 0.35, r) * 0.82; let T = g.b.w * (0.45 + 0.75 * pit + n); return vec4f(blackbody(T) * smoothstep(0.85, 0.25, r) * F.exposure, ash * g.c.x); }
`;
/** The shell of a supernova: torn curtains of glowing gas, seen from outside or from within. a: centre, radius; b: colour, strength; c: thickness, seed. */
const SHELL = HEAD + /* wgsl */ `
struct V { @builtin(position) pos: vec4f, @location(0) d: vec3f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> V { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0; var o: V; o.pos = vec4f(q, 0.0, 1.0); o.d = F.fwd.xyz + F.right.xyz * q.x * F.right.w + F.up.xyz * q.y * F.up.w; return o; }
fn curtain(p: vec3f, seed: f32) -> vec2f { let w = gnoise(p * 1.7 + seed).xyz * 0.30; let a = max(1.0 - abs(gnoise(p * 2.6 + w + seed).w) * 3.0, 0.0); let b = max(1.0 - abs(gnoise(p * 6.1 + w * 2.0 + seed * 1.7).w) * 3.0, 0.0); let c = max(1.0 - abs(gnoise(p * 14.0 + w * 3.0).w) * 2.8, 0.0); let big = smoothstep(-0.35, 0.45, gnoise(p * 1.3 + seed * 3.1).w); return vec2f((a * a * a * 1.1 + b * b * b * 0.60 + c * c * c * 0.32) * (0.10 + 1.15 * big * big), big); }
struct O { @location(0) c: vec4f, @builtin(frag_depth) z: f32 };
@fragment fn fs(v: V) -> O {
  let g = items[0]; let d = normalize(v.d); let C = g.a.xyz; let b = dot(d, C); var o: O; o.z = 0.0; var L = vec3f(0.0);
  // three layers: slow red gas behind, white-hot in the middle, fast blue haze in front
  for (var m = 0; m < 3; m++) {
    let f = array<f32, 3>(0.86, 0.955, 1.03)[m]; let R = g.a.w * f; let q = b * b - dot(C, C) + R * R; if (q <= 0.0) { continue; } let s = sqrt(q);
    for (var k = 0; k < 2; k++) { let t = select(b + s, b - s, k == 0); if (t <= 0.0) { continue; } let p = (d * t - C) / R; let cosi = max(abs(dot(p, d)), 0.10); let n = curtain(p, g.c.y + f32(m) * 5.3); let edge = min(1.0 / cosi, 7.0);
      let hue = array<vec3f, 3>(vec3f(1.0, 0.24, 0.07), vec3f(1.0, 0.74, 0.44), vec3f(0.30, 0.56, 1.0))[m]; let amount = array<f32, 3>(1.0, 0.85, 0.30)[m]; L += hue * amount * (n.x * (0.42 + 0.20 * edge) + 0.006 * edge); }
  }
  let near = length(cross(d, C)) / g.a.w; if (near < 1.0 && b > 0.0) { L += g.b.rgb * 0.10 * pow(1.0 - near, 3.0); } // hot, thin gas around the remnant
  o.c = vec4f(L * g.b.w * F.exposure, 0.0); return o;
}
`;
/** A star opened along a plane. It has no particles, so its layers are drawn: burning core, slow light in the radiative zone, boiling gas above. a: centre, radius; b: plane; c: light, strength. */
const STAR = HEAD + /* wgsl */ `
struct V { @builtin(position) pos: vec4f, @location(0) p: vec3f };
@vertex fn vs(@builtin(vertex_index) vi: u32) -> V { let g = items[0]; let n = g.b.xyz; let d = g.b.w - dot(g.a.xyz, n); let r = sqrt(max(g.a.w * g.a.w - d * d, 0.0)); let a = normalize(cross(n, vec3f(0.31, 0.77, 0.55))); let b = cross(n, a); let q = corner(vi) * r; let w = g.a.xyz + n * d + a * q.x + b * q.y; var o: V; o.p = (w - g.a.xyz) / g.a.w; o.pos = F.viewProj * vec4f(w, 1.0); return o; }
@fragment fn fs(v: V) -> @location(0) vec4f {
  let g = items[0]; let r = length(v.p); if (r > 0.998) { discard; } let t = F.time; let p = v.p;
  let core = 1.0 - smoothstep(0.17, 0.27, r + 0.01 * gnoise(p * 14.0 + vec3f(0.0, 0.0, t * 0.25)).w); let conv = smoothstep(0.700, 0.712, r + 0.012 * gnoise(p * 9.0 + t * 0.05).w);
  // energy takes a hundred thousand years to wander out through here
  let walk = gnoise(p * 34.0 + vec3f(t * 0.10, 0.0, 0.0)).w * 0.6 + gnoise(p * 71.0 - vec3f(0.0, t * 0.16, 0.0)).w * 0.4; var col = mix(vec3f(1.0, 0.80, 0.42), vec3f(0.88, 0.36, 0.09), smoothstep(0.20, 0.72, r)) * (0.70 + 0.13 * walk);
  col = mix(col, vec3f(1.25, 1.18, 1.0) * (1.05 + 0.10 * gnoise(p * 26.0 + vec3f(0.0, t * 0.4, 0.0)).w), core);
  let e = normalize(p + 1e-5); let w = gnoise(p * 6.0 + vec3f(0.0, 0.0, t * 0.10)).xyz * 0.10; let c = cells(vec3f((e + w) * (7.5 + 5.0 * r)) + vec3f(0.0, 0.0, r * 3.5 - t * 0.10)); let cell = smoothstep(0.02, 0.34, c.y - c.x); let boil = mix(vec3f(0.40, 0.085, 0.015), vec3f(0.98, 0.42, 0.10), cell) * (0.62 + 0.34 * gnoise(p * 21.0 + w * 9.0 - vec3f(0.0, 0.0, t * 0.22)).w + 0.25 * smoothstep(0.96, 1.0, r)); col = mix(col, boil, conv);
  let seam = exp(-pow((r - 0.706) / 0.006, 2.0)) * 0.25; let skin = smoothstep(0.975, 0.995, r); col += vec3f(1.0, 0.70, 0.36) * (seam + skin * 0.55); return vec4f(col * g.c.w * F.exposure, 1.0);
}
`;

export interface GlowDef { at: V3; r: number; color: V3; sharp: number }
export interface BeamDef { from: V3; to: V3; width: number; color: V3; power: number }
export interface RockDef { at: V3; r: number; L: V3; light: number; tint: V3; T: number }
export interface DecalDef { at: V3; r: number; n: V3; T: number; ash: number; seed: number }
export interface ShellDef { at: V3; r: number; color: V3; power: number; thick: number; seed: number }

/** a star opened for a look inside */
export interface StarCut { at: V3; R: number; plane: [number, number, number, number]; tint: V3; power: number }

export class Effects {
  glows: GlowDef[] = []; beams: BeamDef[] = []; rocks: RockDef[] = []; decals: DecalDef[] = []; shell: ShellDef | null = null; star: StarCut | null = null;
  private p: Record<string, GPURenderPipeline> = {}; private b: Record<string, { buf: GPUBuffer; g: GPUBindGroup; max: number }> = {};
  static readonly pipelineCount = 6;
  constructor(private r: Renderer) {}
  async compile(step: () => void) {
    const r = this.r, d = r.dev, lay = d.createBindGroupLayout({ entries: [{ binding: 0, visibility: 3, buffer: { type: 'read-only-storage' } }] }), add: GPUBlendState = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } }, over: GPUBlendState = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } };
    const mk = async (n: string, code: string, max: number, o: Parameters<Renderer['pipeline']>[3]) => { this.p[n] = await r.pipeline(`fx-${n}`, code, [r.soloLayout, lay], o); const buf = storage(d, `fx-${n}`, max * 48, BU.COPY_DST); this.b[n] = { buf, max, g: d.createBindGroup({ layout: lay, entries: [{ binding: 0, resource: { buffer: buf } }] }) }; step(); };
    await Promise.all([mk('glow', GLOWS, 256, { blend: add, topology: 'triangle-strip' }), mk('beam', BEAMS, 16, { blend: add, topology: 'triangle-strip' }), mk('rock', ROCKS, 1200, { blend: over, write: true, topology: 'triangle-strip' }), mk('decal', DECALS, 512, { blend: over, topology: 'triangle-strip', compare: 'greater-equal' }), mk('shell', SHELL, 1, { blend: add, compare: 'always' }), mk('star', STAR, 1, { write: true, topology: 'triangle-strip' })]);
    r.hook('opaque', 20, (p) => { if (this.star) { const c = this.star; this.draw(p, 'star', [[...c.at, c.R, ...c.plane, ...c.tint, c.power]], 4); } this.draw(p, 'decal', this.decals.map((x) => [...x.at, x.r, ...x.n, x.T, x.ash, x.seed, 0, 0]), 4); this.draw(p, 'rock', this.rocks.map((x) => [...x.at, x.r, ...x.L, x.light, ...x.tint, x.T]), 4); });
    r.hook('blended', 40, (p) => { if (this.shell) { const s = this.shell; this.draw(p, 'shell', [[...s.at, s.r, ...s.color, s.power, s.thick, s.seed, 0, 0]], 3); } this.draw(p, 'glow', this.glows.map((x) => [...x.at, x.r, ...x.color, x.sharp, 0, 0, 0, 0]), 4); this.draw(p, 'beam', this.beams.map((x) => [...x.from, x.width, ...x.to, x.power, ...x.color, 0]), 4); });
  }
  private draw(p: GPURenderPassEncoder, n: string, rows: number[][], verts: number) {
    if (!rows.length) return; const b = this.b[n], k = Math.min(rows.length, b.max), f = new Float32Array(k * 12); for (let i = 0; i < k; i++) f.set(rows[i], i * 12); this.r.dev.queue.writeBuffer(b.buf, 0, f); p.setPipeline(this.p[n]); p.setBindGroup(0, this.r.soloGroup); p.setBindGroup(1, b.g); if (n === 'shell') p.draw(3); else p.draw(verts, k);
  }
  clear() { this.glows = []; this.beams = []; this.rocks = []; this.decals = []; this.shell = null; }
}
