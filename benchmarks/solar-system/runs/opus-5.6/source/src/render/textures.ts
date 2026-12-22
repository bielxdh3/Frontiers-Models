// Texture loading: images are decoded by the browser, mip-mapped in linear light and compressed on the GPU
// (BC7 mode 6 for colour, BC4 for single channels), so dozens of 8K maps fit in video memory at once.
import { BU, type Gpu } from '../gpu/kit.ts';

export type TexKind = 'srgb' | 'mask';

const ENCODE = /* wgsl */ `
struct U { size: vec2u, base: vec2u, level: u32, kind: u32, stride: u32, pad: u32 };
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var<uniform> u: U;
@group(0) @binding(2) var<storage, read_write> outp: array<u32>;
const W4 = array<f32, 16>(0., 4., 9., 13., 17., 21., 26., 30., 34., 38., 43., 47., 51., 55., 60., 64.);
fn px(b: vec2u, k: u32) -> vec4f { return textureLoad(src, min(u.base * 4u + b * 4u + vec2u(k & 3u, k >> 2u), u.size - 1u), 0); }
struct Bits { w: vec4u, pos: u32 };
fn put(b: ptr<function, Bits>, v: u32, n: u32) {
  let i = (*b).pos >> 5u; let s = (*b).pos & 31u;
  (*b).w[i] |= v << s;
  if (s + n > 32u) { (*b).w[i + 1u] |= v >> (32u - s); }
  (*b).pos += n;
}
fn bc7(b: vec2u) -> vec4u {
  var c: array<vec3f, 16>;
  var mean = vec3f(0.0);
  for (var k = 0u; k < 16u; k++) { c[k] = px(b, k).rgb * 255.0; mean += c[k]; }
  mean /= 16.0;
  // principal axis by power iteration
  var cov = mat3x3f();
  for (var k = 0u; k < 16u; k++) { let d = c[k] - mean; cov[0] += d * d.x; cov[1] += d * d.y; cov[2] += d * d.z; }
  var ax = vec3f(0.9, 1.0, 0.7);
  for (var it = 0u; it < 5u; it++) { let v = cov * ax; let m = max(abs(v.x), max(abs(v.y), abs(v.z))); if (m < 1e-4) { break; } ax = v / m; }
  ax = normalize(ax);
  var lo = 1e9; var hi = -1e9;
  for (var k = 0u; k < 16u; k++) { let t = dot(c[k] - mean, ax); lo = min(lo, t); hi = max(hi, t); }
  var e0 = clamp(mean + ax * lo, vec3f(0.0), vec3f(255.0));
  var e1 = clamp(mean + ax * hi, vec3f(0.0), vec3f(255.0));
  // alpha stays opaque: both p-bits are 1, so every endpoint is odd
  var q0 = vec3u(clamp(round((e0 - 1.0) * 0.5), vec3f(0.0), vec3f(127.0)));
  var q1 = vec3u(clamp(round((e1 - 1.0) * 0.5), vec3f(0.0), vec3f(127.0)));
  let f0 = vec3f(q0) * 2.0 + 1.0; let f1 = vec3f(q1) * 2.0 + 1.0;
  let d = f1 - f0; let l2 = max(dot(d, d), 1e-3);
  var idx: array<u32, 16>;
  for (var k = 0u; k < 16u; k++) {
    let t = clamp(dot(c[k] - f0, d) / l2, 0.0, 1.0) * 64.0;
    var g = u32(clamp(round(t / 4.267), 0.0, 15.0));
    if (g > 0u && abs(W4[g - 1u] - t) < abs(W4[g] - t)) { g -= 1u; }
    if (g < 15u && abs(W4[g + 1u] - t) < abs(W4[g] - t)) { g += 1u; }
    idx[k] = g;
  }
  if (idx[0] >= 8u) { let t = q0; q0 = q1; q1 = t; for (var k = 0u; k < 16u; k++) { idx[k] = 15u - idx[k]; } }
  var o: Bits;
  put(&o, 64u, 7u);
  put(&o, q0.x, 7u); put(&o, q1.x, 7u); put(&o, q0.y, 7u); put(&o, q1.y, 7u); put(&o, q0.z, 7u); put(&o, q1.z, 7u);
  put(&o, 127u, 7u); put(&o, 127u, 7u);
  put(&o, 1u, 1u); put(&o, 1u, 1u);
  put(&o, idx[0], 3u);
  for (var k = 1u; k < 16u; k++) { put(&o, idx[k], 4u); }
  return o.w;
}
fn bc4(b: vec2u) -> vec2u {
  var c: array<f32, 16>; var lo = 255.0; var hi = 0.0;
  for (var k = 0u; k < 16u; k++) { c[k] = px(b, k).r * 255.0; lo = min(lo, c[k]); hi = max(hi, c[k]); }
  let r0 = u32(round(hi)); let r1 = u32(round(lo));
  var o: Bits; put(&o, r0, 8u); put(&o, r1, 8u);
  if (r0 == r1) { return o.w.xy; }
  let map = array<u32, 8>(1u, 7u, 6u, 5u, 4u, 3u, 2u, 0u);
  for (var k = 0u; k < 16u; k++) { let t = clamp(round((c[k] - f32(r1)) / f32(r0 - r1) * 7.0), 0.0, 7.0); put(&o, map[u32(t)], 3u); }
  return o.w.xy;
}
@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) g: vec3u) {
  let blocks = (u.size + 3u) / 4u;
  if (any(u.base + g.xy >= blocks) || g.y >= 256u) { return; }
  if (u.kind == 0u) { let r = bc7(g.xy); let o = g.y * u.stride + g.x * 4u; outp[o] = r.x; outp[o + 1u] = r.y; outp[o + 2u] = r.z; outp[o + 3u] = r.w; }
  else { let r = bc4(g.xy); let o = g.y * u.stride + g.x * 2u; outp[o] = r.x; outp[o + 1u] = r.y; }
}`;

const BLIT = /* wgsl */ `
@group(0) @binding(0) var s: sampler;
@group(0) @binding(1) var t: texture_2d<f32>;
struct V { @builtin(position) p: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> V { var o: V; let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); o.p = vec4f(q * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0), 0.0, 1.0); o.uv = q; return o; }
@fragment fn fs(v: V) -> @location(0) vec4f { return textureSampleLevel(t, s, v.uv, 0.0); }`;
const HEIGHT = /* wgsl */ `
@group(0) @binding(0) var t: texture_2d<u32>;
@group(0) @binding(1) var<uniform> k: vec4f;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return vec4f(q * 2.0 - 1.0, 0.0, 1.0); }
@fragment fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f { return vec4f((f32(textureLoad(t, vec2u(p.xy), 0).r) * k.y + k.x) * k.z, 0.0, 0.0, 1.0); }`;

const mipCount = (w: number, h: number) => 1 + Math.floor(Math.log2(Math.max(w, h)));

export interface ManifestEntry { file: string; w: number; h: number; lo?: number; step?: number }

export class TextureLoader {
  private dev: GPUDevice;
  private enc!: GPUComputePipeline; private encLayout!: GPUBindGroupLayout;
  private blits = new Map<string, GPURenderPipeline>();
  private hpipe!: GPURenderPipeline;
  private linear: GPUSampler;
  private blockBuf: GPUBuffer;
  private worker?: Worker; private wait = new Map<number, (m: any) => void>(); private nextId = 1;
  manifest: Record<string, ManifestEntry> = {};
  /** serialises GPU-side work so that only one large temporary exists at a time */
  private chain: Promise<unknown> = Promise.resolve();
  bytes = 0;

  constructor(private gpu: Gpu, private base = './tex/') {
    this.dev = gpu.device;
    this.linear = this.dev.createSampler({ magFilter: 'linear', minFilter: 'linear' });
    this.blockBuf = this.dev.createBuffer({ label: 'bc-blocks', size: 4096 * 16 * 256, usage: BU.STORAGE | BU.COPY_SRC });
  }

  async init() {
    this.manifest = await (await fetch(this.base + 'manifest.json')).json();
    this.encLayout = this.dev.createBindGroupLayout({ entries: [
      { binding: 0, visibility: 4, texture: { sampleType: 'float' } }, { binding: 1, visibility: 4, buffer: { type: 'uniform' } }, { binding: 2, visibility: 4, buffer: { type: 'storage' } }] });
    this.enc = await this.dev.createComputePipelineAsync({ label: 'bc-encode', layout: this.dev.createPipelineLayout({ bindGroupLayouts: [this.encLayout] }), compute: { module: this.dev.createShaderModule({ code: ENCODE }), entryPoint: 'main' } });
    const hm = this.dev.createShaderModule({ code: HEIGHT });
    this.hpipe = await this.dev.createRenderPipelineAsync({ layout: 'auto', vertex: { module: hm }, fragment: { module: hm, targets: [{ format: 'r16float' }] } });
  }

  private blit(format: GPUTextureFormat): GPURenderPipeline {
    let p = this.blits.get(format);
    if (!p) { const m = this.dev.createShaderModule({ code: BLIT }); p = this.dev.createRenderPipeline({ layout: 'auto', vertex: { module: m }, fragment: { module: m, targets: [{ format }] } }); this.blits.set(format, p); }
    return p;
  }
  /** Fills mips 1.. of a renderable texture; `view` lets sRGB data be averaged in linear light. */
  mips(tex: GPUTexture, view: GPUTextureFormat = tex.format) {
    const enc = this.dev.createCommandEncoder(), p = this.blit(view);
    for (let l = 1; l < tex.mipLevelCount; l++) {
      const bg = this.dev.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: this.linear }, { binding: 1, resource: tex.createView({ format: view, baseMipLevel: l - 1, mipLevelCount: 1 }) }] });
      const pass = enc.beginRenderPass({ colorAttachments: [{ view: tex.createView({ format: view, baseMipLevel: l, mipLevelCount: 1 }), loadOp: 'clear', storeOp: 'store' }] });
      pass.setPipeline(p); pass.setBindGroup(0, bg); pass.draw(3); pass.end();
    }
    this.dev.queue.submit([enc.finish()]);
  }

  async image(name: string, kind: TexKind): Promise<GPUTexture> {
    const m = this.manifest[name];
    if (!m) throw new Error(`unknown texture ${name}`);
    const blob = await (await fetch(this.base + m.file)).blob();
    const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    return this.serial(async () => {
      const out = this.fromBitmap(bmp, name, kind);
      bmp.close();
      await this.dev.queue.onSubmittedWorkDone();
      return out;
    });
  }
  private serial<T>(f: () => Promise<T>): Promise<T> { const r = this.chain.then(f); this.chain = r.catch(() => {}); return r; }

  private fromBitmap(bmp: ImageBitmap, name: string, kind: TexKind): GPUTexture {
    const d = this.dev, w = bmp.width, h = bmp.height, levels = mipCount(w, h);
    const tmp = d.createTexture({ label: name + '-src', size: [w, h], format: 'rgba8unorm', viewFormats: ['rgba8unorm-srgb'], mipLevelCount: levels, usage: 0x04 | 0x10 | 0x02 | 0x01 });
    d.queue.copyExternalImageToTexture({ source: bmp }, { texture: tmp }, [w, h]);
    this.mips(tmp, kind === 'srgb' ? 'rgba8unorm-srgb' : 'rgba8unorm');
    if (!this.gpu.hasBC || w % 4 || h % 4) {
      if (kind !== 'srgb') return tmp;
      const t = d.createTexture({ label: name, size: [w, h], format: 'rgba8unorm-srgb', mipLevelCount: levels, usage: 0x04 | 0x02 }), enc = d.createCommandEncoder();
      for (let l = 0; l < levels; l++) enc.copyTextureToTexture({ texture: tmp, mipLevel: l }, { texture: t, mipLevel: l }, [Math.max(1, w >> l), Math.max(1, h >> l)]);
      d.queue.submit([enc.finish()]); d.queue.onSubmittedWorkDone().then(() => tmp.destroy());
      return t;
    }
    const usable = levels - 2, perBlock = kind === 'srgb' ? 16 : 8;
    const tex = d.createTexture({ label: name, size: [w, h], format: kind === 'srgb' ? 'bc7-rgba-unorm-srgb' : 'bc4-r-unorm', mipLevelCount: usable, usage: 0x04 | 0x02 });
    const uniforms: GPUBuffer[] = [];
    for (let l = 0; l < usable; l++) {
      const mw = Math.max(1, w >> l), mh = Math.max(1, h >> l), bw = Math.ceil(mw / 4), bh = Math.ceil(mh / 4), row = Math.ceil((bw * perBlock) / 256) * 256;
      const view = tmp.createView({ baseMipLevel: l, mipLevelCount: 1 });
      for (let y = 0; y < bh; y += 256) {
        const n = Math.min(256, bh - y), ub = d.createBuffer({ size: 32, usage: BU.UNIFORM | BU.COPY_DST });
        uniforms.push(ub);
        d.queue.writeBuffer(ub, 0, new Uint32Array([mw, mh, 0, y, l, kind === 'srgb' ? 0 : 1, row / 4, 0]));
        const enc = d.createCommandEncoder(), p = enc.beginComputePass();
        p.setPipeline(this.enc);
        p.setBindGroup(0, d.createBindGroup({ layout: this.encLayout, entries: [{ binding: 0, resource: view }, { binding: 1, resource: { buffer: ub } }, { binding: 2, resource: { buffer: this.blockBuf } }] }));
        p.dispatchWorkgroups(Math.ceil(bw / 8), Math.ceil(n / 8)); p.end();
        enc.copyBufferToTexture({ buffer: this.blockBuf, bytesPerRow: row, rowsPerImage: n }, { texture: tex, mipLevel: l, origin: [0, y * 4] }, [bw * 4, n * 4]);
        d.queue.submit([enc.finish()]);
      }
      this.bytes += bw * bh * perBlock;
    }
    d.queue.onSubmittedWorkDone().then(() => { tmp.destroy(); uniforms.forEach((b) => b.destroy()); });
    return tex;
  }

  /** Relief in units of the body radius, as a filterable half-float texture with mips. */
  async height(name: string, radiusMetres: number, zeroMetres = 0): Promise<GPUTexture> {
    const m = this.manifest[name];
    if (!this.worker) {
      this.worker = new Worker(new URL('./png16.worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e) => { this.wait.get(e.data.id)?.(e.data); this.wait.delete(e.data.id); };
    }
    const id = this.nextId++, url = new URL(this.base + m.file, document.baseURI).href;
    const r = await new Promise<{ w: number; h: number; data: Uint16Array<ArrayBuffer>; error?: string }>((res) => { this.wait.set(id, res); this.worker!.postMessage({ id, url }); });
    if (r.error) throw new Error(r.error);
    const d = this.dev, src = d.createTexture({ size: [r.w, r.h], format: 'r16uint', usage: 0x04 | 0x02 });
    d.queue.writeTexture({ texture: src }, r.data, { bytesPerRow: r.w * 2 }, [r.w, r.h]);
    const tex = d.createTexture({ label: name, size: [r.w, r.h], format: 'r16float', mipLevelCount: mipCount(r.w, r.h) - 2, usage: 0x04 | 0x10 });
    const ub = d.createBuffer({ size: 16, usage: BU.UNIFORM | BU.COPY_DST });
    d.queue.writeBuffer(ub, 0, new Float32Array([(m.lo ?? 0) - zeroMetres, m.step ?? 1, 1000 / radiusMetres, 0])); // stored in thousandths of the radius
    const enc = d.createCommandEncoder(), p = enc.beginRenderPass({ colorAttachments: [{ view: tex.createView({ mipLevelCount: 1 }), loadOp: 'clear', storeOp: 'store' }] });
    p.setPipeline(this.hpipe); p.setBindGroup(0, d.createBindGroup({ layout: this.hpipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: src.createView() }, { binding: 1, resource: { buffer: ub } }] })); p.draw(3); p.end();
    d.queue.submit([enc.finish()]);
    this.mips(tex);
    d.queue.onSubmittedWorkDone().then(() => { src.destroy(); ub.destroy(); });
    this.bytes += r.w * r.h * 2.6;
    return tex;
  }

  /** Small uncompressed strip with straight alpha (the ring profile). */
  async strip(name: string): Promise<GPUTexture> {
    const m = this.manifest[name], bmp = await createImageBitmap(await (await fetch(this.base + m.file)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const t = this.dev.createTexture({ label: name, size: [bmp.width, 1], format: 'rgba8unorm', mipLevelCount: mipCount(bmp.width, 1), usage: 0x04 | 0x10 | 0x02 });
    this.dev.queue.copyExternalImageToTexture({ source: bmp }, { texture: t }, [bmp.width, 1]);
    this.mips(t); return t;
  }
  flat(rgba: [number, number, number, number], format: GPUTextureFormat = 'rgba8unorm'): GPUTexture {
    const t = this.dev.createTexture({ size: [1, 1], format, usage: 0x04 | 0x02 });
    if (format === 'r16float') this.dev.queue.writeTexture({ texture: t }, new Uint16Array([0]), { bytesPerRow: 2 }, [1, 1]);
    else this.dev.queue.writeTexture({ texture: t }, new Uint8Array(rgba.map((v) => Math.round(v * 255))), { bytesPerRow: 4 }, [1, 1]);
    return t;
  }
  dispose() { this.worker?.terminate(); this.blockBuf.destroy(); }
}
