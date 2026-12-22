// Draws ring grains that have left the smooth sheet, and the belt once something has upset it. Light on them is computed
// with the same formula as for the sheet, so that a grain neither brightens nor fades when it goes its own way.
import type { V3 } from '../math.ts';
import { BELT, GRAINS, GRID, type Rings, SETS } from '../sim/rings.ts';
import type { Renderer } from './renderer.ts';
import { FRAME, NOISE, RINGFN } from './wgsl/common.ts';

const HEAD = FRAME + NOISE + GRID + /* wgsl */ `
struct D { c: vec4f, n: vec4f, ring: vec4f, L: vec4f, Lc: vec4f, o: vec4f }; // centre from the camera, scale; normal, kind; inner, outer, planet radius, opacity; light; colour in the P view, on
@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(3) var ringSmp: sampler;
@group(1) @binding(0) var ringTex: texture_2d<f32>;
@group(1) @binding(1) var<storage, read> gx: array<vec4f>;
@group(1) @binding(2) var<storage, read> gv: array<vec4f>;
@group(1) @binding(3) var<storage, read> list: array<u32>;
@group(1) @binding(4) var<uniform> ds: array<D, ${SETS + 1}>;
fn corner(vi: u32) -> vec2f { return vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0); }
fn facing(P: vec3f, q: vec2f, r: f32) -> vec4f { return F.viewProj * vec4f(P + (F.right.xyz * q.x + F.up.xyz * q.y) * r, 1.0); }
const NONE = vec4f(2.0, 2.0, 2.0, 1.0);
`;
const LOOSE = HEAD + RINGFN + /* wgsl */ `
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec4f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let id = list[ii / SUB]; let k = ii % SUB; let i = id % NG; let d = ds[id / NG]; let x = gx[id]; var o: V; o.pos = NONE; if (d.o.w < 0.5 || x.w >= 0.996) { return o; }
  // the discs of a grain fill the grain's own cell of the ring and, along the orbit, those of its neighbours: evenly, and no hole opens where one grain has moved on
  let h = id * 7u + k * 131071u; let cu = (f32(k % 3u) + 0.5 + (gh(h + 11u) - 0.5) * 0.8) / 3.0 - gh(i * 3u + 1u); let cv = f32(k / 3u) - 0.5 + (gh(h + 12u) - 0.5) * 0.9 - gh(i * 3u + 2u); let r0 = slotR(i, d.ring.x, d.ring.y); let N = d.n.xyz; let flat = x.xyz - N * dot(x.xyz, N); let er = flat / max(length(flat), 1e-6); let et = cross(N, er); let span = d.ring.y * d.ring.y - d.ring.x * d.ring.x;
  let du = cu * span / (2.0 * r0 * f32(ROWS)); let off = er * du + et * (cv * TURN * r0 / f32(COLS)); let P = d.c.xyz + (x.xyz + off) * d.c.w; let zl = dot(P, F.fwd.xyz); if (zl < 1e-4) { return o; }
  let p = ringProfile(r0 + du, d.ring.x, d.ring.y, d.n.w, 2.0); if (p.a < 0.004) { return o; } let V = normalize(-P); let L = d.L.xyz; let s = ringLight(p, d.ring.w, dot(N, V), dot(N, L), dot(-V, L));
  let t = dot(x.xyz, L); let l = length(x.xyz - L * t); let vis = select(smoothstep(d.ring.z * 0.985, d.ring.z * 1.015, l), 1.0, t > 0.0); let foot = zl * F.fwd.w; 
  // Each disc is drawn out along its orbit, so that what follows on the same path closes up while the bands stay sharp; whoever has been thrown out
  // of the ring is a round speck again. The ring is seen at a slant: layers are counted per area on the screen, and all together are as opaque as the sheet.
  let w0 = cross(et, V); let st = length(w0); let W = select(F.up.xyz, w0 / max(st, 1e-4), st > 0.02); let A = normalize(cross(V, W)); let across = clamp(abs(dot(er, W)), 0.15, 1.0); let rb = sqrt(span / f32(NG * SUB)) * d.c.w;
  let wild = max(smoothstep(0.02, 0.15, abs(length(x.xyz) / r0 - 1.0) + abs(dot(x.xyz, N)) / r0), smoothstep(2.0, 6.0, rb / foot)); var rx = min(rb * mix(5.0, 1.7, wild), 8.0 * foot); var ry = min(rb * across * (1.45 + 0.30 * gh(h + 15u)), 5.0 * foot);
  let cover = 1.0 - pow(1.0 - min(s.a, 0.995), 1.0 / max(0.765 * rx * ry / (rb * rb * across), 1.0)); rx *= max(st, 0.02); let least = 0.80 * foot; var a = (1.0 - x.w) * max(min(rx / least, 1.0) * min(ry / least, 1.0), 0.02); rx = max(rx, least); ry = max(ry, least);
  a *= d.L.w * (1.0 - smoothstep(12.0, 40.0, length(x.xyz) / d.ring.y)); let q = corner(vi) * 1.25; o.pos = F.viewProj * vec4f(P + A * q.x * rx + W * q.y * ry, 1.0); o.q = q; o.c = vec4f(d.Lc.rgb * vis * s.rgb * F.exposure / max(s.a, 1e-3), 1.0) * a * cover; return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { return v.c * smoothstep(1.2, 0.55, length(v.q)); }
`;
/** Belt rocks at the places where the simulation has them. */
const ROCKS = HEAD + /* wgsl */ `
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec3f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let id = SETS * NG + i; let d = ds[SETS]; var o: V; o.pos = NONE; if (d.o.w < 0.5 || gv[id].w > 1.5) { return o; } let rel = gx[id].xyz; let p = d.n.xyz + rel; let l = length(p); let AU = 149597.87; let c = AU * (sqrt(l / AU + 0.02) - 0.14142136); let f = exp(d.n.w * log(max(c, 1e-3) / max(l, 1e-3)));
  let w = p * f - d.c.xyz; let D = length(w); let h = hash11(i * 3u + 1u); let size = (0.42 + 0.62 * h * h * h * h) * d.c.w; var clip = F.viewProj * vec4f(w, 1.0); let q = corner(vi); clip = vec4f(clip.xy + q * (size + 0.7) * 2.0 * F.viewport.zw * clip.w, clip.z, clip.w);
  let L = normalize(d.L.xyz - rel); let phase = 0.35 + 0.65 * max(0.5 - 0.5 * dot(normalize(w), L), 0.0); o.pos = clip; o.q = q * (size + 0.7) / size; o.c = mix(vec3f(0.62, 0.55, 0.47), vec3f(0.80, 0.76, 0.70), h) * phase * d.Lc.w * smoothstep(2.0, 60.0, D) * (0.25 + 0.9 * h * h); return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { let a = smoothstep(1.35, 0.35, length(v.q)); return vec4f(v.c * a * F.exposure, 0.0); }
`;
/** P view: one dot for each grain. */
const DOTS = HEAD + /* wgsl */ `
struct V { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec3f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) id: u32) -> V {
  let tab = min(id / NG, SETS); let d = ds[tab]; var o: V; o.pos = NONE; if (d.o.w < 0.5 || gv[id].w > 1.5) { return o; } var P = d.c.xyz + gx[id].xyz * d.c.w; if (tab == SETS) { let p = d.n.xyz + gx[id].xyz; let l = length(p); let AU = 149597.87; let c = AU * (sqrt(l / AU + 0.02) - 0.14142136); P = p * exp(d.n.w * log(max(c, 1e-3) / max(l, 1e-3))) - d.c.xyz; }
  let zl = dot(P, F.fwd.xyz); if (zl < 1e-4) { return o; } let q = corner(vi); o.pos = facing(P, q, 0.85 * zl * F.fwd.w); o.q = q; o.c = d.o.rgb; return o;
}
@fragment fn fs(v: V) -> @location(0) vec4f { let r = dot(v.q, v.q); if (r > 1.0) { discard; } return vec4f(v.c * (1.0 - 0.5 * r), 1.0); }
`;

export interface SetView { at: V3; k: number; light: V3; color: V3; strength: number }
export class RingRenderer {
  static readonly pipelineCount = 4; private p: Record<string, GPURenderPipeline> = {}; private lay!: GPUBindGroupLayout; private group?: GPUBindGroup; private u: GPUBuffer; private on = false; private belt = false;
  constructor(private r: Renderer, private rings: Rings) { this.u = r.dev.createBuffer({ size: (SETS + 1) * 96, usage: 0x48 }); r.setGrains(rings.gx, rings.phase); }
  async compile(step: () => void) {
    const r = this.r, d = r.dev, buf = (binding: number, type: GPUBufferBindingType): GPUBindGroupLayoutEntry => ({ binding, visibility: 3, buffer: { type } }), S = 'read-only-storage' as const; this.lay = d.createBindGroupLayout({ entries: [{ binding: 0, visibility: 3, texture: {} }, buf(1, S), buf(2, S), buf(3, S), buf(4, 'uniform')] });
    const over: GPUBlendState = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } }, add: GPUBlendState = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } }, l = [r.frameLayout, this.lay], T = 'triangle-strip' as const;
    const mk = async (n: string, code: string, o: Parameters<Renderer['pipeline']>[3]) => { this.p[n] = await r.pipeline(`ring-${n}`, code, l, o); step(); }; await Promise.all([mk('loose', LOOSE, { blend: over, topology: T }), mk('rocks', ROCKS, { blend: add, topology: T }), mk('dots', DOTS, { write: true, topology: T }), this.rings.compile().then(step)]);
    r.hook('blended', 30, (p) => { if (!this.on || !this.bind(p)) return; if (this.rings.sets.length) { p.setPipeline(this.p.loose); p.drawIndirect((this.src ?? this.rings).args, 0); } if (this.belt) { p.setPipeline(this.p.rocks); p.draw(4, BELT); } });
  }
  private src: { gx: GPUBuffer; gv: GPUBuffer; list: GPUBuffer; args: GPUBuffer; phase: GPUBuffer } | null = null;
  /** Shows recorded grains in place of the living ones, or the living ones again. */
  use(src: { gx: GPUBuffer; gv: GPUBuffer; list: GPUBuffer; args: GPUBuffer; phase: GPUBuffer } | null) { this.src = src; this.group = undefined; const s = src ?? this.rings; this.r.setGrains(s.gx, s.phase); }
  private bind(p: GPURenderPassEncoder): boolean { const t = this.r.ringTexture; if (!t) return false; this.group ??= this.r.dev.createBindGroup({ layout: this.lay, entries: [{ binding: 0, resource: t.createView() }, ...[(this.src ?? this.rings).gx, (this.src ?? this.rings).gv, (this.src ?? this.rings).list, this.u].map((buffer, i) => ({ binding: i + 1, resource: { buffer } }))] }); p.setBindGroup(0, this.r.frameGroup); p.setBindGroup(1, this.group); return true; }
  /** `view` tells where and how a ring is drawn; `belt` the camera and host in the compressed frame. */
  prepare(view: (s: Rings['sets'][number]) => SetView | null, belt: { cam: V3; host: V3; w: number; sun: V3; bright: number; px: number } | null) {
    const f = new Float32Array((SETS + 1) * 24); this.on = this.rings.sets.length > 0 || !!belt; this.belt = !!belt;
    for (const s of this.rings.sets) { const v = view(s); if (!v) continue; f.set([...v.at, v.k, ...s.normal, s.kind, s.inner, s.outer, s.host ? s.host.radius * (0.5 + 0.5 * s.host.polar) : 0, v.strength, ...v.light, s.fade, ...v.color, 0, ...(s.kind === 2 ? [0.78, 0.60, 0.46] : s.kind === 1 ? [0.72, 0.86, 0.98] : [0.95, 0.88, 0.70]), 1], s.index * 24); }
    if (belt) f.set([...belt.cam, belt.px, ...belt.host, belt.w, 0, 0, 0, 0, ...belt.sun, 1, 0, 0, 0, belt.bright, 0.80, 0.70, 0.58, 1], SETS * 24); this.r.dev.queue.writeBuffer(this.u, 0, f);
  }
  drawDots(p: GPURenderPassEncoder) { if (!this.on || !this.bind(p)) return; p.setPipeline(this.p.dots); if (this.rings.sets.length) p.draw(4, SETS * GRAINS); if (this.belt) p.draw(4, BELT, 0, SETS * GRAINS); }
}
