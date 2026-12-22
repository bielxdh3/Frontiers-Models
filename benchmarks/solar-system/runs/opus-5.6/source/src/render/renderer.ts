// Owns pipelines, targets and the order of drawing. It draws what it is given and knows nothing about physics.
import { BU, type Gpu, storage } from '../gpu/kit.ts';
import type { Q4, V3 } from '../math.ts';
import { AIR, ARCS, GLARE, LINES, RINGS, SKY, STARS, SUN } from './wgsl/air.ts';
import { BLOOM_DOWN, BLOOM_UP, FINAL } from './wgsl/post.ts';
import { PLANET } from './wgsl/surface.ts';

export const HDR: GPUTextureFormat = 'rgba16float';
export const DEPTH: GPUTextureFormat = 'depth32float';
export const SAMPLES = 4;
export const MAX_BODIES = 96;
const BODY_FLOATS = 76, FRAME_BYTES = 176;

export interface LightDef { dir: V3; ang: number; color: V3 }
export interface RingDef { normal: V3; inner: number; outer: number; kind: number; strength: number; open: number }
export interface DrawBody {
  type: 'planet' | 'star';
  textures: string;
  center: V3; R: number; q: Q4;
  look: number; material: number; flag: number;
  lights: LightDef[];
  bounce?: { dir: V3; strength: number; color: V3 };
  occluders: { rel: V3; r: number }[];
  ring?: RingDef;
  /** table of grains the ring is made of, counted from 1, and the share of them that has left the sheet */
  ringSet?: number; ringLost?: number;
  /** a second record for the skin of a body: only its surface is drawn */
  skin?: boolean;
  polar: number; relief: number; blur: number; lump: number;
  air: number; airScale: number; night: number;
  tint: [number, number, number, number];
  temperature: number; frost: number; heat: number;
  /** apparent radius in pixels, picks the mesh */
  px: number;
  hidden?: boolean;
  /** 0..1: how much of its star reaches the body past its neighbours */
  sunlit: number;
}
export interface Glare { center: V3; color: V3; core: number; reach: number }
export interface Arc { foot: V3; body: number; plane: V3; seed: number; height: number; width: number; bright: number }
export interface Line { points: Float32Array; color: [number, number, number, number]; width: number; dash: number }
export interface View {
  right: V3; up: V3; fwd: V3; fov: number;
  time: number; exposure: number; warp: number; starGain: number;
  flow: number; swirl: number; bloom: number; ambient: number;
}
export interface Scene { view: View; bodies: DrawBody[]; glares: Glare[]; arcs: Arc[]; lines: Line[]; /** when set, this is all that is drawn */ only?: (pass: GPURenderPassEncoder) => void }

/** Extra draw code (particles, rocks, plumes...) hooks into the main pass at one of these moments. */
export type Hook = (pass: GPURenderPassEncoder, r: Renderer) => void;

export class Renderer {
  readonly dev: GPUDevice;
  readonly format: GPUTextureFormat;
  width = 0; height = 0;
  frameBuf: GPUBuffer; bodyBuf: GPUBuffer;
  frameLayout!: GPUBindGroupLayout; frameGroup!: GPUBindGroup;
  /** group 0 with only the frame uniform, for passes that need nothing else */
  soloLayout!: GPUBindGroupLayout; soloGroup!: GPUBindGroup;
  texLayout!: GPUBindGroupLayout;
  private ringLayout!: GPUBindGroupLayout; private oneBuf!: GPUBindGroupLayout; private twoBuf!: GPUBindGroupLayout; private skyLayout!: GPUBindGroupLayout;
  private pipes: Record<string, GPURenderPipeline> = {};
  private grids = new Map<number, { buf: GPUBuffer; n: number }>();
  aniso: GPUSampler; linear: GPUSampler; private clampS: GPUSampler; get linearClamp() { return this.clampS; }
  private msColor?: GPUTexture; hdr?: GPUTexture; private msDepth?: GPUTexture;
  private bloom: GPUTexture[] = []; private bloomGroups: { down: GPUBindGroup[]; up: GPUBindGroup[] } = { down: [], up: [] }; private finalGroup?: GPUBindGroup;
  private upU: GPUBuffer[] = [];
  private texGroups = new Map<string, GPUBindGroup>(); private ringGroup!: GPUBindGroup; private skyGroup!: GPUBindGroup; private starGroup!: GPUBindGroup; private starCount = 0;
  private arcBuf: GPUBuffer; private glareBuf: GPUBuffer; private linePts: GPUBuffer; private lineBuf: GPUBuffer; private arcGroup!: GPUBindGroup; private glareGroup!: GPUBindGroup; private lineGroup!: GPUBindGroup;
  private bodyData = new Float32Array(MAX_BODIES * BODY_FLOATS); private frameData = new Float32Array(FRAME_BYTES / 4);
  private hooks: { opaque: { at: number; f: Hook }[]; blended: { at: number; f: Hook }[]; post: ((enc: GPUCommandEncoder) => void)[] } = { opaque: [], blended: [], post: [] };
  /** Joins the main pass. `at` fixes the order, whatever the order in which shaders happen to finish compiling. */
  hook(when: 'opaque' | 'blended', at: number, f: Hook) { this.hooks[when].push({ at, f }); this.hooks[when].sort((a, b) => a.at - b.at); }
  /** Works on the finished linear picture, before bloom. */
  hookPost(f: (enc: GPUCommandEncoder) => void) { this.hooks.post.push(f); }
  viewProj = new Float32Array(16);
  /** plane that opens a star for a look inside */
  clip: [number, number, number, number] | null = null;
  ringTexture?: GPUTexture;

  constructor(readonly gpu: Gpu, private ctx: GPUCanvasContext) {
    const d = (this.dev = gpu.device);
    this.format = navigator.gpu.getPreferredCanvasFormat();
    ctx.configure({ device: d, format: this.format, alphaMode: 'opaque' });
    this.frameBuf = d.createBuffer({ label: 'frame', size: FRAME_BYTES, usage: BU.UNIFORM | BU.COPY_DST });
    this.bodyBuf = storage(d, 'bodies', MAX_BODIES * BODY_FLOATS * 4);
    this.aniso = d.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: 16, addressModeU: 'repeat', addressModeV: 'clamp-to-edge' });
    this.linear = d.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', addressModeU: 'repeat', addressModeV: 'clamp-to-edge' });
    this.clampS = d.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' });
    this.arcBuf = storage(d, 'arcs', 64 * 48); this.glareBuf = storage(d, 'glares', 16 * 48);
    this.linePts = storage(d, 'linePts', 65536 * 16); this.lineBuf = storage(d, 'lines', 256 * 32);
  }

  async compile(progress?: () => void) {
    const d = this.dev, VF = 3;
    const buf = (binding: number, type: GPUBufferBindingType, visibility = VF): GPUBindGroupLayoutEntry => ({ binding, visibility, buffer: { type } });
    const tex = (binding: number, visibility = VF): GPUBindGroupLayoutEntry => ({ binding, visibility, texture: { sampleType: 'float' } });
    const sam = (binding: number): GPUBindGroupLayoutEntry => ({ binding, visibility: VF, sampler: { type: 'filtering' } });
    this.frameLayout = d.createBindGroupLayout({ entries: [buf(0, 'uniform'), buf(1, 'read-only-storage'), sam(2), sam(3)] });
    this.soloLayout = d.createBindGroupLayout({ entries: [buf(0, 'uniform')] });
    this.texLayout = d.createBindGroupLayout({ entries: [0, 1, 2, 3, 4, 5].map((i) => tex(i)) });
    this.ringLayout = d.createBindGroupLayout({ entries: [tex(0), buf(1, 'read-only-storage'), buf(2, 'read-only-storage')] });
    this.oneBuf = d.createBindGroupLayout({ entries: [buf(0, 'read-only-storage')] });
    this.twoBuf = d.createBindGroupLayout({ entries: [buf(0, 'read-only-storage'), buf(1, 'read-only-storage')] });
    this.skyLayout = d.createBindGroupLayout({ entries: [tex(0), sam(1)] });
    this.frameGroup = d.createBindGroup({ layout: this.frameLayout, entries: [{ binding: 0, resource: { buffer: this.frameBuf } }, { binding: 1, resource: { buffer: this.bodyBuf } }, { binding: 2, resource: this.aniso }, { binding: 3, resource: this.clampS }] });
    this.soloGroup = d.createBindGroup({ layout: this.soloLayout, entries: [{ binding: 0, resource: { buffer: this.frameBuf } }] });
    this.arcGroup = d.createBindGroup({ layout: this.oneBuf, entries: [{ binding: 0, resource: { buffer: this.arcBuf } }] });
    this.glareGroup = d.createBindGroup({ layout: this.oneBuf, entries: [{ binding: 0, resource: { buffer: this.glareBuf } }] });
    this.lineGroup = d.createBindGroup({ layout: this.twoBuf, entries: [{ binding: 0, resource: { buffer: this.linePts } }, { binding: 1, resource: { buffer: this.lineBuf } }] });

    this.joinRing();
    const over: GPUBlendState = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } };
    const air: GPUBlendState = { color: { srcFactor: 'one', dstFactor: 'src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } };
    const add: GPUBlendState = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } };
    const jobs: Promise<void>[] = [];
    const mk = (name: string, code: string, layouts: GPUBindGroupLayout[], o: { blend?: GPUBlendState; write?: boolean; compare?: GPUCompareFunction; topology?: GPUPrimitiveTopology; cull?: GPUCullMode }) => {
      jobs.push(this.pipeline(name, code, layouts, o).then((p) => { this.pipes[name] = p; progress?.(); }));
    };
    mk('sky', SKY, [this.soloLayout, this.skyLayout], { compare: 'always' });
    mk('stars', STARS, [this.soloLayout, this.oneBuf], { blend: add, compare: 'greater-equal', topology: 'triangle-strip' });
    mk('planet', PLANET, [this.frameLayout, this.texLayout], { write: true, cull: 'back' });
    mk('sun', SUN, [this.frameLayout], { write: true, cull: 'back' });
    mk('air', AIR, [this.frameLayout], { blend: air, cull: 'front' });
    mk('rings', RINGS, [this.frameLayout, this.ringLayout], { blend: over, topology: 'triangle-strip' });
    mk('arcs', ARCS, [this.frameLayout, this.oneBuf], { blend: add, topology: 'triangle-strip' });
    mk('glare', GLARE, [this.frameLayout, this.oneBuf], { blend: add, topology: 'triangle-strip', compare: 'always' });
    mk('lines', LINES, [this.soloLayout, this.twoBuf], { blend: add });
    const post = async (name: string, code: string, format: GPUTextureFormat, blend?: GPUBlendState) => {
      const module = d.createShaderModule({ label: name, code });
      this.pipes[name] = await d.createRenderPipelineAsync({ label: name, layout: 'auto', vertex: { module }, fragment: { module, targets: [{ format, blend }] } }); progress?.();
    };
    jobs.push(post('down', BLOOM_DOWN, HDR), post('up', BLOOM_UP, HDR, { color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } }), post('final', FINAL, this.format));
    await Promise.all(jobs);
  }
  static readonly pipelineCount = 12;

  /** A pipeline for the main pass; also used by modules that hook into it. */
  async pipeline(label: string, code: string, layouts: GPUBindGroupLayout[], o: { blend?: GPUBlendState; write?: boolean; compare?: GPUCompareFunction; topology?: GPUPrimitiveTopology; cull?: GPUCullMode; constants?: Record<string, number>; samples?: number; alphaToCoverage?: boolean; vs?: string; fs?: string }): Promise<GPURenderPipeline> {
    const module = this.dev.createShaderModule({ label, code });
    return this.dev.createRenderPipelineAsync({
      label, layout: this.dev.createPipelineLayout({ bindGroupLayouts: layouts }),
      vertex: { module, entryPoint: o.vs ?? 'vs', constants: o.constants }, fragment: { module, entryPoint: o.fs ?? 'fs', targets: [{ format: HDR, blend: o.blend }], constants: o.constants },
      primitive: { topology: o.topology ?? 'triangle-list', cullMode: o.cull ?? 'none' },
      depthStencil: { format: DEPTH, depthWriteEnabled: !!o.write, depthCompare: o.compare ?? 'greater' },
      multisample: { count: o.samples ?? SAMPLES, alphaToCoverageEnabled: o.alphaToCoverage },
    });
  }

  addTextures(name: string, t: (GPUTexture)[]) { this.texGroups.set(name, this.dev.createBindGroup({ label: name, layout: this.texLayout, entries: t.map((x, binding) => ({ binding, resource: x.createView() })) })); }
  textureGroup(name: string) { return this.texGroups.get(name) ?? this.texGroups.get('none')!; }
  setRing(t: GPUTexture) { this.ringTexture = t; this.joinRing(); }
  private grains: GPUBuffer[] = [];
  /** Where the grains of the rings are kept. */
  setGrains(x: GPUBuffer, phase: GPUBuffer) { this.grains = [x, phase]; this.joinRing(); }
  private joinRing() { if (this.ringTexture && this.grains.length && this.ringLayout) this.ringGroup = this.dev.createBindGroup({ layout: this.ringLayout, entries: [{ binding: 0, resource: this.ringTexture.createView() }, ...this.grains.map((buffer, i) => ({ binding: i + 1, resource: { buffer } }))] }); }
  setSky(milky: GPUTexture, stars: Float32Array) {
    this.skyGroup = this.dev.createBindGroup({ layout: this.skyLayout, entries: [{ binding: 0, resource: milky.createView() }, { binding: 1, resource: this.linear }] });
    const b = storage(this.dev, 'stars', stars.byteLength); this.dev.queue.writeBuffer(b, 0, stars as Float32Array<ArrayBuffer>); this.starCount = stars.length / 4;
    this.starGroup = this.dev.createBindGroup({ layout: this.oneBuf, entries: [{ binding: 0, resource: { buffer: b } }] });
  }

  /** Index buffer for a cube-sphere with n cells per face edge. */
  grid(n: number): { buf: GPUBuffer; n: number } {
    let g = this.grids.get(n);
    if (!g) {
      const w = n + 1, idx = new Uint32Array(6 * n * n * 6); let k = 0;
      for (let f = 0; f < 6; f++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = f * w * w + j * w + i, b = a + 1, c = a + w, e = c + 1; if ((i + j) & 1) { idx[k++] = a; idx[k++] = b; idx[k++] = e; idx[k++] = a; idx[k++] = e; idx[k++] = c; } else { idx[k++] = a; idx[k++] = b; idx[k++] = c; idx[k++] = b; idx[k++] = e; idx[k++] = c; } }
      const buf = this.dev.createBuffer({ label: `grid${n}`, size: idx.byteLength, usage: BU.INDEX | BU.COPY_DST }); this.dev.queue.writeBuffer(buf, 0, idx);
      g = { buf, n: idx.length }; this.grids.set(n, g);
    }
    return g;
  }

  resize(w: number, h: number) {
    if (w === this.width && h === this.height) return;
    this.width = w; this.height = h;
    const d = this.dev, RA = 0x10, TB = 0x04;
    [this.msColor, this.msDepth, this.hdr, ...this.bloom].forEach((t) => t?.destroy());
    this.msColor = d.createTexture({ label: 'ms', size: [w, h], format: HDR, sampleCount: SAMPLES, usage: RA });
    this.msDepth = d.createTexture({ label: 'depth', size: [w, h], format: DEPTH, sampleCount: SAMPLES, usage: RA | TB });
    this.hdr = d.createTexture({ label: 'hdr', size: [w, h], format: HDR, usage: RA | TB | 0x01 });
    this.bloom = []; let bw = w, bh = h;
    for (let i = 0; i < 7; i++) { bw = Math.max(4, bw >> 1); bh = Math.max(4, bh >> 1); this.bloom.push(d.createTexture({ label: `bloom${i}`, size: [bw, bh], format: HDR, usage: RA | TB })); }
    const down = this.pipes.down.getBindGroupLayout(0), up = this.pipes.up.getBindGroupLayout(0);
    this.bloomGroups.down = this.bloom.map((_, i) => d.createBindGroup({ layout: down, entries: [{ binding: 0, resource: this.clampS }, { binding: 1, resource: (i ? this.bloom[i - 1] : this.hdr!).createView() }] }));
    this.upU.forEach((b) => b.destroy());
    this.upU = this.bloom.slice(1).map((_, i) => { const b = d.createBuffer({ size: 16, usage: BU.UNIFORM | BU.COPY_DST }); d.queue.writeBuffer(b, 0, new Float32Array([[0.52, 0.56, 0.60, 0.62, 0.62, 0.58][i], 1, 0, 0])); return b; });
    this.bloomGroups.up = this.bloom.slice(1).map((t, i) => d.createBindGroup({ layout: up, entries: [{ binding: 0, resource: this.clampS }, { binding: 1, resource: t.createView() }, { binding: 2, resource: { buffer: this.upU[i] } }] }));
    this.finalGroup = d.createBindGroup({ layout: this.pipes.final.getBindGroupLayout(0), entries: [{ binding: 0, resource: this.clampS }, { binding: 1, resource: this.hdr.createView() }, { binding: 2, resource: this.bloom[0].createView() }, { binding: 3, resource: { buffer: this.frameBuf } }] });
  }
  /** Projection with reversed, infinite depth: metres and billions of kilometres share one frame. */
  private writeFrame(v: View) {
    const f = this.frameData, t = Math.tan(v.fov / 2), a = this.width / this.height, near = 1e-5, sx = 1 / (t * a), sy = 1 / t, { right: r, up: u, fwd: w } = v, m = this.viewProj;
    for (let c = 0; c < 3; c++) { m[c * 4] = r[c] * sx; m[c * 4 + 1] = u[c] * sy; m[c * 4 + 2] = 0; m[c * 4 + 3] = w[c]; }
    m[12] = 0; m[13] = 0; m[14] = near; m[15] = 0;
    f.set(m, 0); f.set([...r, t * a, ...u, t, ...w, (2 * t) / this.height, this.width, this.height, 1 / this.width, 1 / this.height], 16);
    f.set(this.clip ?? [0, 0, 0, -1e30], 36); f[32] = v.time; f[33] = v.exposure; f[34] = v.warp; f[35] = v.starGain; f[40] = v.flow; f[41] = v.swirl; f[42] = v.bloom; f[43] = v.ambient;
    this.dev.queue.writeBuffer(this.frameBuf, 0, f);
  }

  private writeBodies(list: DrawBody[]) {
    const f = this.bodyData, u = new Uint32Array(f.buffer); f.fill(0, 0, list.length * BODY_FLOATS);
    list.forEach((b, i) => {
      const o = i * BODY_FLOATS; f.set(b.center, o); f[o + 3] = b.R; f.set(b.q, o + 4);
      b.lights.slice(0, 2).forEach((l, k) => { const q = o + 8 + k * 8; f.set(l.dir, q); f[q + 3] = l.ang; f.set(l.color, q + 4); });
      if (b.bounce) { f.set(b.bounce.dir, o + 24); f[o + 27] = b.bounce.strength; f.set(b.bounce.color, o + 28); }
      f[o + 31] = gridFor(b.px);
      b.occluders.slice(0, 4).forEach((c, k) => { f.set(c.rel, o + 32 + k * 4); f[o + 35 + k * 4] = c.r; });
      if (b.ring) { f.set(b.ring.normal, o + 48); f[o + 51] = b.ring.strength; f[o + 52] = b.ring.inner; f[o + 53] = b.ring.outer; f[o + 54] = b.ring.kind; f[o + 55] = b.ring.open; }
      f[o + 56] = b.polar; f[o + 57] = b.relief; f[o + 58] = b.blur; f[o + 59] = b.lump; f[o + 60] = b.air; f[o + 61] = b.airScale; f[o + 62] = b.night;
      u[o + 64] = b.look; u[o + 65] = b.material; u[o + 66] = b.ringSet ?? 0; u[o + 67] = b.flag; f.set(b.tint, o + 68); f[o + 72] = b.temperature; f[o + 73] = b.frost; f[o + 74] = b.heat; f[o + 75] = b.ringLost ?? 0;
    });
    this.dev.queue.writeBuffer(this.bodyBuf, 0, f, 0, Math.max(1, list.length) * BODY_FLOATS);
  }

  render(enc: GPUCommandEncoder, s: Scene, target: GPUTextureView = this.ctx.getCurrentTexture().createView()) {
    const d = this.dev, bodies = s.bodies.slice(0, MAX_BODIES);
    this.writeFrame(s.view); this.writeBodies(bodies);
    if (s.arcs.length) { const a = new Float32Array(s.arcs.length * 12); s.arcs.forEach((x, i) => a.set([...x.foot, x.body, ...x.plane, x.seed, x.height, x.width, x.bright, 0], i * 12)); d.queue.writeBuffer(this.arcBuf, 0, a, 0, Math.min(a.length, 64 * 12)); }
    if (s.glares.length) { const a = new Float32Array(s.glares.length * 12); s.glares.forEach((x, i) => a.set([...x.center, 0, ...x.color, 0, x.core, x.reach, 0, 0], i * 12)); d.queue.writeBuffer(this.glareBuf, 0, a, 0, Math.min(a.length, 16 * 12)); }
    let np = 0; const ld = new Float32Array(s.lines.length * 8);
    s.lines.forEach((l, i) => { const n = l.points.length / 4; if (np + n > 65536) return; d.queue.writeBuffer(this.linePts, np * 16, l.points as Float32Array<ArrayBuffer>); ld.set([...l.color, l.width, np, n, l.dash], i * 8); np += n; });
    if (s.lines.length) d.queue.writeBuffer(this.lineBuf, 0, ld, 0, Math.min(ld.length, 256 * 8));

    const p = enc.beginRenderPass({ label: 'main', colorAttachments: [{ view: this.msColor!.createView(), resolveTarget: this.hdr!.createView(), loadOp: 'clear', storeOp: 'discard', clearValue: [0, 0, 0, 1] }], depthStencilAttachment: { view: this.msDepth!.createView(), depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'discard' } });
    if (s.only) { s.only(p); p.end(); this.finish(enc, target); return; }
    p.setBindGroup(0, this.soloGroup);
    if (this.skyGroup) { p.setPipeline(this.pipes.sky); p.setBindGroup(1, this.skyGroup); p.draw(3); p.setPipeline(this.pipes.stars); p.setBindGroup(1, this.starGroup); p.draw(4, this.starCount); }
    p.setBindGroup(0, this.frameGroup);
    const order = bodies.map((b, i) => ({ b, i, d: Math.hypot(...b.center) - b.R })).filter((x) => !x.b.hidden).sort((a, b) => a.d - b.d);
    for (const { b, i } of order) {
      const g = this.grid(gridFor(b.px)); p.setIndexBuffer(g.buf, 'uint32');
      if (b.type === 'star') p.setPipeline(this.pipes.sun); else { p.setPipeline(this.pipes.planet); p.setBindGroup(1, this.textureGroup(b.textures)); }
      p.drawIndexed(g.n, 1, 0, 0, i);
    }
    for (const h of this.hooks.opaque) h.f(p, this);
    p.setBindGroup(0, this.frameGroup);
    // a scarred planet is drawn as matter, but its ring and what flies in it are still here
    const through = bodies.map((b, i) => ({ b, i, d: Math.hypot(...b.center) - b.R })).filter((x) => !x.b.skin && (!x.b.hidden || (x.b.ring && x.b.type === 'planet'))).sort((a, b) => b.d - a.d);
    for (const { b, i } of through) {
      if (b.ring && b.ring.strength > 0) { p.setPipeline(this.pipes.rings); p.setBindGroup(1, this.ringGroup); p.draw(514, 1, 0, i * 2); }
      if (b.air > 0 && !b.hidden) { const g = this.grid(48); p.setPipeline(this.pipes.air); p.setIndexBuffer(g.buf, 'uint32'); p.drawIndexed(g.n, 1, 0, 0, i); }
      if (b.ring && b.ring.strength > 0) { p.setPipeline(this.pipes.rings); p.setBindGroup(1, this.ringGroup); p.draw(514, 1, 0, i * 2 + 1); }
    }
    if (s.arcs.length) { p.setPipeline(this.pipes.arcs); p.setBindGroup(1, this.arcGroup); p.draw(98, Math.min(64, s.arcs.length) * 7); }
    for (const h of this.hooks.blended) h.f(p, this);
    p.setBindGroup(0, this.soloGroup);
    if (s.lines.length) { p.setPipeline(this.pipes.lines); p.setBindGroup(1, this.lineGroup); s.lines.forEach((l, i) => p.draw(Math.max(0, l.points.length / 4 - 1) * 6, 1, 0, i)); }
    p.setBindGroup(0, this.frameGroup);
    if (s.glares.length) { p.setPipeline(this.pipes.glare); p.setBindGroup(1, this.glareGroup); p.draw(4, Math.min(16, s.glares.length)); }
    p.end();
    for (const h of this.hooks.post) h(enc);
    this.finish(enc, target);
  }
  /** Bloom and the film curve. */
  private finish(enc: GPUCommandEncoder, target: GPUTextureView) {
    const quad = (view: GPUTextureView, pipe: string, g: GPUBindGroup, load: GPULoadOp) => { const q = enc.beginRenderPass({ label: pipe, colorAttachments: [{ view, loadOp: load, storeOp: 'store', clearValue: [0, 0, 0, 1] }] }); q.setPipeline(this.pipes[pipe]); q.setBindGroup(0, g); q.draw(3); q.end(); };
    this.bloom.forEach((t, i) => quad(t.createView(), 'down', this.bloomGroups.down[i], 'clear'));
    for (let i = this.bloom.length - 2; i >= 0; i--) quad(this.bloom[i].createView(), 'up', this.bloomGroups.up[i], 'load');
    quad(target, 'final', this.finalGroup!, 'clear');
  }
}

export function gridFor(px: number) { return px < 14 ? 12 : px < 70 ? 32 : px < 420 ? 80 : 144; }
