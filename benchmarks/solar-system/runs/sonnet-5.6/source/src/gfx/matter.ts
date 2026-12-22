// GPU side of drawing simulated matter: per-particle rest shape and rotation,
// the skinned surfaces, the loose grains and the particle view.

import type { ParticleSim } from '../physics/sim';
import { NEIGHBOURS, SKIN_VERTEX } from '../physics/binding';
import { SKIN_WGSL, SKIN_DRAW_WGSL, FLUID_WGSL, SMOOTH_WGSL, SURFACE_WGSL, GRAINS_WGSL, VAPOUR_WGSL, DOTS_WGSL, SECTION_WGSL, GRAINS, POSES, POSE_FLOATS, PIECE_BYTES } from './shaders/matter';
import { upload } from './mesh';
import type { Piece, MatterView } from '../sandbox/pieces';
import { COMPOSITIONS } from '../physics/compositions';

const LAYER_COLOURS: Record<string, [number, number, number]> = {
  rock: [0.23, 0.17, 0.14],
  iron: [0.3, 0.27, 0.25],
  ice: [0.68, 0.76, 0.84],
  gas: [0.55, 0.45, 0.33],
  lava: [0.16, 0.1, 0.08],
};

/**
 * A typical core temperature for a world of this mass (Earth about 5500 K), for
 * the X-ray and for deep matter laid bare. Negative marks a gas world.
 */
function coreKelvin(piece: Piece, gas: boolean): number {
  if (piece.skinned === false) return 290;
  const t = Math.min(20000, Math.max(290, 5500 * (piece.mass / 5.972e24) ** 0.35));
  return gas ? -t : t;
}

interface PieceGpu {
  uniform: GPUBuffer;
  data: Float32Array<ArrayBuffer>;
  skinBind: GPUBindGroup;
  drawBind: GPUBindGroup;
  grainBind: GPUBindGroup;
}

/** Screen-sized buffers in which broken matter is smoothed into a surface. */
interface Surface {
  width: number;
  height: number;
  textures: GPUTexture[];
  targets: GPUTextureView[];
  depth: GPUTextureView;
  smooth: { pipe: GPUComputePipeline; bind: GPUBindGroup }[];
  read: GPUBindGroup;
}

/** Particle data drawn instead of the simulation's: a moment being replayed. */
export interface MatterSource {
  posm: GPUBuffer;
  velu: GPUBuffer;
  info: GPUBuffer;
  dens: GPUBuffer;
}

interface SkinMeshGpu {
  vertex: GPUBuffer;
  index: GPUBuffer;
  count: number;
}

export class MatterRenderer {
  private rest: GPUBuffer;
  private skin: GPUBuffer;
  private nbr: GPUBuffer;
  private dust: GPUBuffer;
  private poses: GPUBuffer;
  private pieces = new Map<Piece, PieceGpu>();
  private replay: { source: MatterSource; pieces: Map<Piece, PieceGpu> } | null = null;
  private replaySkin: GPUBuffer | null = null;
  /** Counts registrations, so recorded history knows which ranges were reused. */
  stamp = 0;
  private writes: { piece: Piece; start: number; end: number; stamp: number }[] = [];
  private meshes = new Map<string, SkinMeshGpu>();
  private follow!: GPUComputePipeline;
  private skinPipe!: GPURenderPipeline;
  private grainPipe!: GPURenderPipeline;
  private vapourPipe!: GPURenderPipeline;
  private dotsPipe!: GPURenderPipeline;
  private sectionPipe!: GPURenderPipeline;
  private fluidPipe!: GPURenderPipeline;
  private surfacePipe!: GPURenderPipeline;
  private smoothPipes!: GPUComputePipeline[];
  private surface: Surface | null = null;
  private surfaceLayout!: GPUBindGroupLayout;
  private camera!: GPUBuffer;
  private filled = false;
  private drawLayout!: GPUBindGroupLayout;
  private grainLayout!: GPUBindGroupLayout;
  private sim: ParticleSim | null = null;

  constructor(private device: GPUDevice) {
    const n = 131072;
    const S = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC;
    this.rest = device.createBuffer({ size: n * 16, usage: S, label: 'rest' });
    this.skin = device.createBuffer({ size: n * 32, usage: S, label: 'skin' });
    this.nbr = device.createBuffer({ size: n * NEIGHBOURS * 4, usage: S, label: 'nbr' });
    this.dust = device.createBuffer({ size: n * 32, usage: S, label: 'dust' });
    this.poses = device.createBuffer({ size: POSES * POSE_FLOATS * 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST, label: 'poses' });
  }

  attach(sim: ParticleSim): void {
    this.sim = sim;
  }

  async init(globalLayout: GPUBindGroupLayout, bodyLayout: GPUBindGroupLayout, camera: GPUBuffer, hdr: GPUTextureFormat, depth: GPUTextureFormat, samples: number): Promise<void> {
    const d = this.device;
    this.camera = camera;
    const flat = (binding: number): GPUBindGroupLayoutEntry => ({ binding, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'unfilterable-float' } });
    this.surfaceLayout = d.createBindGroupLayout({ entries: [flat(0), flat(1)] });
    const storage = (binding: number): GPUBindGroupLayoutEntry => ({ binding, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } });
    const uniform = (binding: number): GPUBindGroupLayoutEntry => ({ binding, visibility: GPUShaderStage.VERTEX, buffer: { type: 'uniform' } });
    this.drawLayout = d.createBindGroupLayout({ entries: [storage(0), storage(1), storage(2), storage(3), storage(4), uniform(5), uniform(6)] });
    this.grainLayout = d.createBindGroupLayout({ entries: [storage(0), storage(1), storage(2), storage(3), storage(4), uniform(5), uniform(6), storage(7), storage(8)] });
    const compile = async (code: string, label: string) => {
      const module = d.createShaderModule({ code, label });
      const info = await module.getCompilationInfo();
      for (const m of info.messages) if (m.type === 'error') throw new Error(`${label}: ${m.lineNum}:${m.linePos} ${m.message}`);
      return module;
    };
    const [skin, draw, grains, dots, fluid, smooth, surface, section] = await Promise.all([
      compile(SKIN_WGSL, 'skin'), compile(SKIN_DRAW_WGSL, 'skinDraw'), compile(GRAINS_WGSL, 'grains'), compile(DOTS_WGSL, 'dots'),
      compile(FLUID_WGSL, 'fluid'), compile(SMOOTH_WGSL, 'smooth'), compile(SURFACE_WGSL, 'surface'), compile(SECTION_WGSL, 'section'),
    ]);
    const layout = (third: GPUBindGroupLayout) => d.createPipelineLayout({ bindGroupLayouts: [globalLayout, bodyLayout, third] });
    const depthWrite: GPUDepthStencilState = { format: depth, depthWriteEnabled: true, depthCompare: 'greater' };
    const premultiplied: GPUBlendState = {
      color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
      alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
    };
    [this.follow, this.skinPipe, this.grainPipe, this.dotsPipe] = await Promise.all([
      d.createComputePipelineAsync({ layout: 'auto', compute: { module: skin, entryPoint: 'follow' } }),
      d.createRenderPipelineAsync({
        layout: layout(this.drawLayout),
        vertex: {
          module: draw,
          entryPoint: 'vs',
          buffers: [{
            arrayStride: SKIN_VERTEX,
            attributes: [
              { shaderLocation: 0, offset: 0, format: 'float32x3' },
              { shaderLocation: 1, offset: 12, format: 'uint32x4' },
              { shaderLocation: 2, offset: 28, format: 'float32x4' },
            ],
          }],
        },
        fragment: { module: draw, entryPoint: 'fs', targets: [{ format: hdr }] },
        primitive: { topology: 'triangle-list', cullMode: 'back' },
        depthStencil: depthWrite,
        multisample: { count: samples },
      }),
      d.createRenderPipelineAsync({
        layout: layout(this.grainLayout),
        vertex: { module: grains, entryPoint: 'vs' },
        fragment: { module: grains, entryPoint: 'fs', targets: [{ format: hdr }] },
        primitive: { topology: 'triangle-strip' },
        depthStencil: depthWrite,
        multisample: { count: samples },
      }),
      d.createRenderPipelineAsync({
        layout: layout(this.grainLayout),
        vertex: { module: dots, entryPoint: 'vs' },
        fragment: { module: dots, entryPoint: 'fs', targets: [{ format: hdr, blend: premultiplied }] },
        primitive: { topology: 'triangle-strip' },
        depthStencil: { format: depth, depthWriteEnabled: false, depthCompare: 'always' },
        multisample: { count: samples },
      }),
    ]);
    const vapour = await compile(VAPOUR_WGSL, 'vapour');
    this.vapourPipe = await d.createRenderPipelineAsync({
      layout: layout(this.grainLayout),
      vertex: { module: vapour, entryPoint: 'vs' },
      fragment: { module: vapour, entryPoint: 'fs', targets: [{ format: hdr, blend: premultiplied }] },
      primitive: { topology: 'triangle-strip' },
      depthStencil: { format: depth, depthWriteEnabled: false, depthCompare: 'greater' },
      multisample: { count: samples },
    });
    this.sectionPipe = await d.createRenderPipelineAsync({
      layout: layout(this.grainLayout),
      vertex: { module: section, entryPoint: 'vs' },
      fragment: { module: section, entryPoint: 'fs', targets: [{ format: hdr }] },
      primitive: { topology: 'triangle-strip' },
      depthStencil: depthWrite,
      multisample: { count: samples },
    });
    [this.fluidPipe, this.surfacePipe] = await Promise.all([

      d.createRenderPipelineAsync({
        layout: layout(this.grainLayout),
        vertex: { module: fluid, entryPoint: 'vs' },
        fragment: { module: fluid, entryPoint: 'fs', targets: [{ format: 'rgba32float' }, { format: 'rgba16float' }] },
        primitive: { topology: 'triangle-strip' },
        depthStencil: depthWrite,
      }),
      d.createRenderPipelineAsync({
        layout: d.createPipelineLayout({ bindGroupLayouts: [globalLayout, this.surfaceLayout] }),
        vertex: { module: surface, entryPoint: 'vs' },
        fragment: { module: surface, entryPoint: 'fs', targets: [{ format: hdr }] },
        depthStencil: depthWrite,
        multisample: { count: samples },
      }),
    ]);
    this.smoothPipes = await Promise.all([0, 1].map((axis) => d.createComputePipelineAsync({ layout: 'auto', compute: { module: smooth, entryPoint: 'smooth_', constants: { AXIS: axis } } })));
  }

  resize(width: number, height: number): void {
    const d = this.device;
    for (const t of this.surface?.textures ?? []) t.destroy();
    const textures: GPUTexture[] = [];
    const make = (format: GPUTextureFormat, usage: number) => {
      const t = d.createTexture({ size: [width, height], format, usage });
      textures.push(t);
      return t.createView();
    };
    const drawn = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING;
    const stored = GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING;
    const g = [make('rgba32float', drawn), make('rgba16float', drawn)];
    const a = [make('rgba32float', stored), make('rgba16float', stored)];
    const b = [make('rgba32float', stored), make('rgba16float', stored)];
    const step = (axis: number, from: GPUTextureView[], to: GPUTextureView[]) => {
      const pipe = this.smoothPipes[axis];
      const bind = d.createBindGroup({
        layout: pipe.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: this.camera } }, { binding: 1, resource: from[0] }, { binding: 2, resource: from[1] }, { binding: 3, resource: to[0] }, { binding: 4, resource: to[1] }],
      });
      return { pipe, bind };
    };
    this.surface = {
      width,
      height,
      textures,
      targets: g,
      depth: make('depth32float', GPUTextureUsage.RENDER_ATTACHMENT),
      smooth: [step(0, g, a), step(1, a, b), step(0, b, a), step(1, a, b)],
      read: d.createBindGroup({ layout: this.surfaceLayout, entries: [{ binding: 0, resource: b[0] }, { binding: 1, resource: b[1] }] }),
    };
  }

  /** Before the scene pass: broken matter's depth and colour, then smoothed. */
  fluid(enc: GPUCommandEncoder, view: MatterView, global: GPUBindGroup, bodyBind: (piece: Piece) => GPUBindGroup): void {
    const s = this.surface;
    this.filled = false;
    if (!s || view.particlesOnly || !view.pieces.length) return;
    const pass = enc.beginRenderPass({
      colorAttachments: s.targets.map((target) => ({ view: target, loadOp: 'clear' as const, storeOp: 'store' as const, clearValue: [0, 0, 0, 0] })),
      depthStencilAttachment: { view: s.depth, depthLoadOp: 'clear', depthStoreOp: 'discard', depthClearValue: 0 },
    });
    pass.setPipeline(this.fluidPipe);
    pass.setBindGroup(0, global);
    for (const piece of view.pieces) {
      pass.setBindGroup(1, bodyBind(piece));
      pass.setBindGroup(2, this.gpu(piece).grainBind);
      pass.draw(4, piece.count);
    }
    pass.end();
    const smooth = enc.beginComputePass();
    for (const step of s.smooth) {
      smooth.setPipeline(step.pipe);
      smooth.setBindGroup(0, step.bind);
      smooth.dispatchWorkgroups(Math.ceil(s.width / 8), Math.ceil(s.height / 8));
    }
    smooth.end();
    this.filled = true;
  }

  private meshFor(piece: Piece): SkinMeshGpu {
    let m = this.meshes.get(piece.key);
    if (!m) {
      const { vertices, indices } = piece.binding.mesh;
      const vertex = upload(this.device, new Float32Array(vertices), GPUBufferUsage.VERTEX);
      const index = upload(this.device, indices, GPUBufferUsage.INDEX);
      m = { vertex, index, count: indices.length };
      this.meshes.set(piece.key, m);
    }
    return m;
  }

  /**
   * Records the rest shape and neighbours of a new piece. `rest` holds xyz
   * (radii) and flags per particle, `q` the body's orientation at this instant.
   */
  register(piece: Piece, rest: Float32Array<ArrayBuffer>, q: number[]): void {
    const d = this.device;
    const n = piece.count;
    this.writes.push({ piece, start: piece.start, end: piece.start + n, stamp: ++this.stamp });
    if (this.writes.length > 512) this.writes.shift();
    d.queue.writeBuffer(this.rest, piece.start * 16, rest);
    const nbr = new Uint32Array(n * NEIGHBOURS);
    const template = piece.binding.neighbours;
    for (let i = 0; i < nbr.length; i++) nbr[i] = piece.start + template[i];
    d.queue.writeBuffer(this.nbr, piece.start * NEIGHBOURS * 4, nbr);
    const skin = new Float32Array(n * 8);
    for (let i = 0; i < n; i++) skin.set(q, i * 8);
    d.queue.writeBuffer(this.skin, piece.start * 32, skin);
    if (piece.skinned !== false) this.meshFor(piece);
    this.gpu(piece);
  }

  /** Carries the surface rotations and tears of one particle range to another. */
  copySkin(from: number, to: number, count: number): void {
    const d = this.device;
    const temp = d.createBuffer({ size: count * 32, usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST });
    const enc = d.createCommandEncoder();
    enc.copyBufferToBuffer(this.skin, from * 32, temp, 0, count * 32);
    enc.copyBufferToBuffer(temp, 0, this.skin, to * 32, count * 32);
    d.queue.submit([enc.finish()]);
    temp.destroy();
  }

  /** Orbits of loose debris; two vec4 per particle. */
  writeDust(index: number, data: Float32Array<ArrayBuffer>): void {
    this.device.queue.writeBuffer(this.dust, index * 32, data);
  }

  release(piece: Piece): void {
    this.pieces.get(piece)?.uniform.destroy();
    this.pieces.delete(piece);
  }

  /** True when the rest shapes of these pieces were overwritten after `since`. */
  overwritten(pieces: Piece[], since: number): boolean {
    return this.writes.some((w) => w.stamp > since && pieces.some((p) => p !== w.piece && p.start < w.end && w.start < p.start + p.count));
  }

  /** Draws from `source` until endReplay; the skins start as they are now. */
  beginReplay(source: MatterSource): void {
    const d = this.device;
    this.replaySkin ??= d.createBuffer({ size: this.skin.size, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST, label: 'replay skin' });
    const enc = d.createCommandEncoder();
    enc.copyBufferToBuffer(this.skin, 0, this.replaySkin, 0, this.skin.size);
    d.queue.submit([enc.finish()]);
    this.replay = { source, pieces: new Map() };
  }

  endReplay(): void {
    for (const g of this.replay?.pieces.values() ?? []) g.uniform.destroy();
    this.replay = null;
  }

  private gpu(piece: Piece): PieceGpu {
    const cache = this.replay?.pieces ?? this.pieces;
    let g = cache.get(piece);
    if (g) return g;
    const d = this.device;
    const sim: MatterSource = this.replay?.source ?? this.sim!;
    const skin = this.replay ? this.replaySkin! : this.skin;
    const uniform = d.createBuffer({ size: PIECE_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const buf = (binding: number, buffer: GPUBuffer): GPUBindGroupEntry => ({ binding, resource: { buffer } });
    const skinBind = d.createBindGroup({
      layout: this.follow.getBindGroupLayout(0),
      entries: [buf(0, sim.posm), buf(1, sim.info), buf(2, this.rest), buf(3, this.nbr), buf(4, skin), buf(5, uniform)],
    });
    const common = [buf(0, sim.posm), buf(1, sim.velu), buf(2, sim.info), buf(3, this.rest), buf(4, skin), buf(5, this.poses), buf(6, uniform)];
    const drawBind = d.createBindGroup({ layout: this.drawLayout, entries: common });
    const grainBind = d.createBindGroup({ layout: this.grainLayout, entries: [...common, buf(7, sim.dens), buf(8, this.dust)] });
    g = { uniform, data: new Float32Array(PIECE_BYTES / 4), skinBind, drawBind, grainBind };
    cache.set(piece, g);
    return g;
  }

  /** Uploads poses and per-piece constants, then updates rotations and tears. */
  prepare(enc: GPUCommandEncoder, view: MatterView, camera: number[], timestamps?: GPUComputePassTimestampWrites): void {
    const d = this.device;
    d.queue.writeBuffer(this.poses, 0, view.poses);
    for (const piece of view.pieces) {
      const g = this.gpu(piece);
      const u = new Uint32Array(g.data.buffer);
      u[0] = piece.start;
      u[1] = piece.count;
      u[2] = (piece.skinned === false ? 0 : 1) | (view.followFrozen ? 2 : 0);
      u[3] = piece.colour;
      g.data[4] = piece.radius;
      g.data[5] = piece.template.spacing;
      const p = piece.proxy;
      g.data.set([p.dpos[0] - camera[0], p.dpos[1] - camera[1], p.dpos[2] - camera[2], p.drawn], 8);
      const comp = COMPOSITIONS[piece.composition ?? piece.template.composition];
      // hydrogen takes about ten times the heat of rock to warm as much
      g.data[6] = 1 / (comp.mantle === 'gas' ? 13000 : comp.mantle === 'ice' ? 2500 : 1100);
      g.data[7] = coreKelvin(piece, comp.mantle === 'gas');
      g.data.set([...LAYER_COLOURS[comp.core], 1], 12);
      g.data.set([...LAYER_COLOURS[comp.mantle], 1], 16);
      const clip = piece.clip;
      g.data.set(clip ? [clip.normal[0], clip.normal[1], clip.normal[2], clip.mode] : [0, 0, 0, 0], 20);
      d.queue.writeBuffer(g.uniform, 0, g.data);
    }
    if (!view.live || !view.pieces.length) return;
    const pass = enc.beginComputePass(timestamps ? { timestampWrites: timestamps } : undefined);
    pass.setPipeline(this.follow);
    for (let k = 0; k < (view.followPasses ?? 1); k++) {
      for (const piece of view.pieces) {
        pass.setBindGroup(0, this.gpu(piece).skinBind);
        pass.dispatchWorkgroups(Math.ceil(piece.count / 64));
      }
    }
    pass.end();
  }

  /** Surface skins (or, in the particle view, the particles); `bodyBind` carries the piece's maps and lighting. */
  draw(pass: GPURenderPassEncoder, view: MatterView, bodyBind: (piece: Piece) => GPUBindGroup): void {
    if (view.particlesOnly) {
      pass.setPipeline(this.dotsPipe);
      for (const piece of view.pieces) {
        pass.setBindGroup(1, bodyBind(piece));
        pass.setBindGroup(2, this.gpu(piece).grainBind);
        pass.draw(4, piece.count);
      }
      return;
    }
    pass.setPipeline(this.skinPipe);
    for (const piece of view.pieces) {
      if (piece.skinned === false) continue;
      const mesh = this.meshFor(piece);
      pass.setBindGroup(1, bodyBind(piece));
      pass.setBindGroup(2, this.gpu(piece).drawBind);
      pass.setVertexBuffer(0, mesh.vertex);
      pass.setIndexBuffer(mesh.index, 'uint32');
      pass.drawIndexed(mesh.count);
    }
  }

  /**
   * Broken matter, drawn after the air shells: a planet's blue haze over red-hot
   * rock would turn it pink, and debris flung above the air has none anyway.
   */
  drawLoose(pass: GPURenderPassEncoder, view: MatterView, bodyBind: (piece: Piece) => GPUBindGroup): void {
    if (view.particlesOnly || !view.pieces.length) return;
    if (this.filled) {
      pass.setPipeline(this.surfacePipe);
      pass.setBindGroup(1, this.surface!.read);
      pass.draw(3);
    }
    pass.setPipeline(this.grainPipe);
    for (const piece of view.pieces) {
      pass.setBindGroup(1, bodyBind(piece));
      pass.setBindGroup(2, this.gpu(piece).grainBind);
      pass.draw(4, piece.count * GRAINS);
    }
    for (const piece of view.pieces) {
      if (!piece.clip) continue;
      pass.setPipeline(this.sectionPipe);
      pass.setBindGroup(1, bodyBind(piece));
      pass.setBindGroup(2, this.gpu(piece).grainBind);
      pass.draw(4, piece.count);
    }
  }

  /** After everything solid: the glow of vaporised rock. */
  drawVapour(pass: GPURenderPassEncoder, view: MatterView, bodyBind: (piece: Piece) => GPUBindGroup): void {
    if (view.particlesOnly || !view.pieces.length) return;
    pass.setPipeline(this.vapourPipe);
    for (const piece of view.pieces) {
      pass.setBindGroup(1, bodyBind(piece));
      pass.setBindGroup(2, this.gpu(piece).grainBind);
      pass.draw(4, piece.count);
    }
  }
}
