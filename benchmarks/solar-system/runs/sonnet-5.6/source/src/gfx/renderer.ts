// Frame graph of the scene: sky, bodies, guide lines, rings, atmospheres and
// glare into a multisampled HDR target, then bloom and filmic tone mapping.

import { type V3, sub, len, norm, dot, cross, qRotate, qConj, clamp, smoothstep, viewRotation, perspectiveReverseZ, mat4Multiply } from '../core/math';
import type { Body } from '../world/world';
import { AU } from '../world/catalog';
import type { Gpu } from './device';
import { Textures } from './textures';
import { cubeSphere, annulus, type Mesh } from './mesh';
import { PLANET_WGSL, ATMOSPHERE_WGSL, RING_WGSL } from './shaders/planet';
import { SUN_WGSL, PROMINENCE_WGSL, GLARE_WGSL } from './shaders/sun';
import { SKY_WGSL, STARS_WGSL, LINES_WGSL } from './shaders/space';
import { BLOOM_WGSL, TONEMAP_WGSL } from './shaders/post';
import { Effects } from './effects';
import { SpriteRenderer, type SpriteBatch } from './sprites';
import { MatterRenderer } from './matter';
import type { MatterView, Piece } from '../sandbox/pieces';
import type { ScaleSystem } from '../view/scale';

export const HDR: GPUTextureFormat = 'rgba16float';
export const DEPTH: GPUTextureFormat = 'depth32float';
export const SAMPLES = 4;

const BODY_FLOATS = 16 + 4 * 9 + 4 * 6 + 4 * 3 + 4 * 2 + 4 * 2;
/** Black holes that can bend light at once. */
const LENSES = 4;

export interface View {
  pos: V3;
  forward: V3;
  up: V3;
  fovY: number;
}

export interface Line {
  key: string;
  /** Camera-relative points (x,y,z,alpha); alpha < 0 breaks the strip. */
  points: Float32Array;
  count: number;
  color: [number, number, number, number];
  width: number;
}

export interface Frame {
  view: View;
  bodies: Body[];
  sun: Body | null;
  time: number;
  realTime: number;
  simPerFrame: number;
  lines: Line[];
  selected: Body | null;
  proportional: number;
  fade: number;
  /** Distance (planet radii) inside which the flat ring gives way to ice pieces. */
  ringFade: number;
  /** 1 in wide views, 0 when the camera is close to a world. */
  wideFade: number;
  /** Draw the asteroid belt (catalogue system only). */
  belt: boolean;
  scale: ScaleSystem;
  /** Simulated matter: `encode` adds this frame's particle steps. */
  matter?: { view: MatterView; encode: (enc: GPUCommandEncoder) => void };
  /** Rocks, glows, marks and shells of this frame (camera relative). */
  sprites?: SpriteBatch;
  /** Black holes: camera-relative position and drawn radius of the shadow. */
  lenses?: { rel: V3; radius: number }[];
  /** A brief wash of light over the whole view (a supernova sweeping past). */
  flash?: number;
}

interface BodyGpu {
  uniform: GPUBuffer;
  bind: GPUBindGroup;
  data: Float32Array;
  mapsKey: string;
}

interface Maps {
  albedo: GPUTextureView;
  normal: GPUTextureView;
  aux: GPUTextureView;
  cloud: GPUTextureView;
  water: GPUTextureView;
  ring: GPUTextureView;
}

const STYLE: Record<string, number> = { rock: 0, earth: 1, gas: 2, ice: 3, cloud: 4 };

export class Renderer {
  private device: GPUDevice;
  private context: GPUCanvasContext;
  private format: GPUTextureFormat;
  textures: Textures;
  private lods: Mesh[] = [];
  private ringMesh!: Mesh;

  private cameraBuf: GPUBuffer;
  private cameraData = new Float32Array(16 + 4 * 8);
  private sampler: GPUSampler;
  private clampSampler: GPUSampler;
  private globalLayout!: GPUBindGroupLayout;
  private bodyLayout!: GPUBindGroupLayout;
  private globalBind!: GPUBindGroup;

  private planetPipe!: GPURenderPipeline;
  private atmoPipe!: GPURenderPipeline;
  private ringPipe!: GPURenderPipeline;
  private atmoInsidePipe!: GPURenderPipeline;
  private sunPipe!: GPURenderPipeline;
  private promPipe!: GPURenderPipeline;
  private glarePipe!: GPURenderPipeline;
  private skyPipe!: GPURenderPipeline;
  private starsPipe!: GPURenderPipeline;
  private linesPipe!: GPURenderPipeline;
  private downPipe!: GPURenderPipeline;
  private upPipe!: GPURenderPipeline;
  private tonePipe!: GPURenderPipeline;

  private skyBind!: GPUBindGroup;
  private starsBind!: GPUBindGroup;
  private starCount = 0;
  private lineBuffers = new Map<string, { points: GPUBuffer; style: GPUBuffer; bind: GPUBindGroup; size: number }>();

  private maps = new Map<string, Maps>();
  private blank!: Maps;
  private bodyGpu = new Map<Body, BodyGpu>();
  private veils = new WeakMap<Body, number>();
  private thinned = new WeakMap<Body, number>();

  // render targets
  private width = 0;
  private height = 0;
  private colorMs!: GPUTexture;
  private hdr!: GPUTexture;
  private depth!: GPUTexture;
  private bloom: GPUTexture[] = [];
  private bloomViews: GPUTextureView[] = [];
  private downBinds: GPUBindGroup[] = [];
  private upBinds: GPUBindGroup[] = [];
  private toneBind!: GPUBindGroup;
  private postBuf: GPUBuffer;
  exposure = 1;
  private effects!: Effects;
  private sprites!: SpriteRenderer;
  private postData = new Float32Array(8 + LENSES * 4);
  matter!: MatterRenderer;

  constructor(gpu: Gpu, private canvas: HTMLCanvasElement) {
    this.device = gpu.device;
    this.context = canvas.getContext('webgpu')!;
    this.format = navigator.gpu.getPreferredCanvasFormat();
    this.context.configure({ device: this.device, format: this.format, alphaMode: 'opaque' });
    this.textures = new Textures(this.device);
    this.cameraBuf = this.device.createBuffer({ size: this.cameraData.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.postBuf = this.device.createBuffer({ size: (8 + LENSES * 4) * 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.sampler = this.device.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', addressModeU: 'repeat', addressModeV: 'clamp-to-edge', maxAnisotropy: 16 });
    this.clampSampler = this.device.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: 16 });
  }

  /** Loads every map and builds the pipelines; `progress` receives 0..1. */
  async init(progress: (f: number, label: 'maps' | 'shaders' | 'stars') => void): Promise<void> {
    const names = [
      'earth_day', 'earth_night', 'earth_clouds', 'earth_water', 'earth_normal', 'moon', 'moon_normal', 'mars', 'mars_normal', 'mars_height',
      'mercury', 'mercury_normal', 'venus', 'jupiter', 'saturn', 'uranus', 'neptune', 'io', 'io_normal', 'europa', 'europa_normal', 'ganymede', 'ganymede_normal',
      'callisto', 'callisto_normal', 'titan', 'enceladus', 'enceladus_normal', 'triton', 'triton_normal', 'pluto', 'pluto_normal', 'charon', 'charon_normal',
      'vesta', 'vesta_normal', 'vesta_height', 'ceres', 'ceres_normal', 'ceres_height', 'pallas', 'pallas_normal', 'pallas_height', 'hygiea', 'hygiea_normal', 'hygiea_height', 'encke', 'encke_normal', 'encke_height',
    ];
    const gray = /(_height|_clouds|_water|_night)$/;
    const data = /_normal$/;
    let done = 0;
    const total = names.length + 3;
    const tex = new Map<string, GPUTextureView>();
    const queue = names.slice();
    const worker = async () => {
      for (;;) {
        const name = queue.shift();
        if (!name) return;
        const kind = gray.test(name) ? 'gray' : data.test(name) ? 'data' : 'color';
        tex.set(name, await this.textures.load(`assets/tex/${name}.jpg`, kind));
        progress(++done / total, 'maps');
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    const ring = await this.textures.load('assets/tex/ring.png', 'color');
    const sky = await this.textures.load('assets/tex/milkyway.jpg', 'color');
    progress(++done / total, 'stars');
    const stars = new Float32Array(await (await fetch('assets/stars.bin')).arrayBuffer());
    progress(++done / total, 'shaders');

    const flatNormal = this.textures.solid([128, 128, 255, 255]);
    const black = this.textures.solid([0, 0, 0, 255]);
    const blackGray = this.textures.solid([0, 0, 0, 0], 'r8unorm');
    const white = this.textures.solid([180, 180, 180, 255]);
    this.blank = { albedo: white, normal: flatNormal, aux: black, cloud: blackGray, water: blackGray, ring: black };
    const get = (n: string | undefined, fallback: GPUTextureView) => (n && tex.get(n)) || fallback;
    for (const n of names) {
      if (gray.test(n) || data.test(n)) continue;
      const base = n === 'earth_day' ? 'earth' : n === 'earth_night' ? '' : n;
      if (!base) continue;
      if (base === 'earth') {
        this.maps.set('earth_day', { albedo: get('earth_day', white), normal: get('earth_normal', flatNormal), aux: get('earth_night', black), cloud: get('earth_clouds', blackGray), water: get('earth_water', blackGray), ring: black });
      } else {
        this.maps.set(base, { albedo: get(base, white), normal: get(`${base}_normal`, flatNormal), aux: get(`${base}_height`, blackGray), cloud: blackGray, water: blackGray, ring: base === 'saturn' ? ring : black });
      }
    }

    this.effects = new Effects(this.device, this.cameraBuf, this.sampler);
    await this.effects.init(ring, 'assets/tex/ring.png');
    this.lods = [12, 24, 48, 96, 160, 280].map((n) => cubeSphere(this.device, n));
    this.ringMesh = annulus(this.device, 720, 1);
    await this.createPipelines();
    this.sprites = new SpriteRenderer(this.device, this.cameraBuf);
    await this.sprites.init();
    this.matter = new MatterRenderer(this.device);
    await this.matter.init(this.globalLayout, this.bodyLayout, this.cameraBuf, HDR, DEPTH, SAMPLES);
    if (this.width) this.matter.resize(this.width, this.height);

    this.skyBind = this.device.createBindGroup({ layout: this.skyPipe.getBindGroupLayout(1), entries: [{ binding: 0, resource: sky }] });
    const starBuf = this.device.createBuffer({ size: stars.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    this.device.queue.writeBuffer(starBuf, 0, stars.buffer as ArrayBuffer);
    this.starCount = stars.length / 5;
    this.starsBind = this.device.createBindGroup({ layout: this.starsPipe.getBindGroupLayout(1), entries: [{ binding: 0, resource: { buffer: starBuf } }] });
    progress(1, 'shaders');
  }

  private async createPipelines(): Promise<void> {
    const d = this.device;
    const VF = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT;
    this.globalLayout = d.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: VF, buffer: {} },
        { binding: 1, visibility: VF, sampler: {} },
        { binding: 2, visibility: VF, sampler: {} },
      ],
    });
    const t = (binding: number, visibility = VF): GPUBindGroupLayoutEntry => ({ binding, visibility, texture: {} });
    this.bodyLayout = d.createBindGroupLayout({
      entries: [{ binding: 0, visibility: VF, buffer: {} }, t(1), t(2), t(3), t(4), t(5), t(6)],
    });
    this.globalBind = d.createBindGroup({
      layout: this.globalLayout,
      entries: [
        { binding: 0, resource: { buffer: this.cameraBuf } },
        { binding: 1, resource: this.sampler },
        { binding: 2, resource: this.clampSampler },
      ],
    });
    const bodyPL = d.createPipelineLayout({ bindGroupLayouts: [this.globalLayout, this.bodyLayout] });
    const multisample = { count: SAMPLES };
    const sphereBuffers: GPUVertexBufferLayout[] = [{ arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] }];
    const ringBuffers: GPUVertexBufferLayout[] = [{ arrayStride: 8, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x2' }] }];
    const premultiplied: GPUBlendState = {
      color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
      alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
    };
    const opaqueDepth: GPUDepthStencilState = { format: DEPTH, depthWriteEnabled: true, depthCompare: 'greater' };
    const testDepth: GPUDepthStencilState = { format: DEPTH, depthWriteEnabled: false, depthCompare: 'greater-equal' };
    const noDepth: GPUDepthStencilState = { format: DEPTH, depthWriteEnabled: false, depthCompare: 'always' };

    const make = (
      code: string,
      layout: GPUPipelineLayout | 'auto',
      opts: { buffers?: GPUVertexBufferLayout[]; blend?: GPUBlendState; depth: GPUDepthStencilState; cull?: GPUCullMode; topology?: GPUPrimitiveTopology; constants?: Record<string, number> },
    ) => {
      const module = d.createShaderModule({ code });
      return d.createRenderPipelineAsync({
        layout,
        vertex: { module, entryPoint: 'vs', buffers: opts.buffers },
        fragment: { module, entryPoint: 'fs', targets: [{ format: HDR, blend: opts.blend }], constants: opts.constants },
        primitive: { topology: opts.topology ?? 'triangle-list', cullMode: opts.cull ?? 'none' },
        depthStencil: opts.depth,
        multisample,
      });
    };

    [this.planetPipe, this.atmoPipe, this.atmoInsidePipe, this.ringPipe, this.sunPipe, this.promPipe, this.glarePipe] = await Promise.all([
      make(PLANET_WGSL, bodyPL, { buffers: sphereBuffers, depth: opaqueDepth, cull: 'back' }),
      make(ATMOSPHERE_WGSL, bodyPL, { buffers: sphereBuffers, blend: premultiplied, depth: testDepth, cull: 'back' }),
      // used when the camera is inside the shell: draw its far side over everything
      make(ATMOSPHERE_WGSL, bodyPL, { buffers: sphereBuffers, blend: premultiplied, depth: noDepth, cull: 'front' }),
      make(RING_WGSL, bodyPL, { buffers: ringBuffers, blend: premultiplied, depth: testDepth }),
      make(SUN_WGSL, bodyPL, { buffers: sphereBuffers, depth: opaqueDepth, cull: 'back' }),
      make(PROMINENCE_WGSL, bodyPL, { buffers: sphereBuffers, blend: premultiplied, depth: noDepth, cull: 'back' }),
      make(GLARE_WGSL, d.createPipelineLayout({ bindGroupLayouts: [this.globalLayout] }), { blend: premultiplied, depth: noDepth, topology: 'triangle-strip' }),
    ]);
    [this.skyPipe, this.starsPipe, this.linesPipe] = await Promise.all([
      make(SKY_WGSL, 'auto', { depth: noDepth }),
      make(STARS_WGSL, 'auto', { blend: premultiplied, depth: noDepth, topology: 'triangle-strip' }),
      make(LINES_WGSL, 'auto', { blend: premultiplied, depth: testDepth, topology: 'triangle-strip' }),
    ]);

    const post = (code: string, fs: string, format: GPUTextureFormat, blend?: GPUBlendState) => {
      const module = d.createShaderModule({ code });
      return d.createRenderPipelineAsync({
        layout: 'auto',
        vertex: { module, entryPoint: 'vs' },
        fragment: { module, entryPoint: fs, targets: [{ format, blend }] },
      });
    };
    const additive: GPUBlendState = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } };
    [this.downPipe, this.upPipe, this.tonePipe] = await Promise.all([
      post(BLOOM_WGSL, 'down', HDR),
      post(BLOOM_WGSL, 'up', HDR, additive),
      post(TONEMAP_WGSL, 'fs', this.format),
    ]);
    this.device.queue.writeBuffer(this.cameraBuf, 0, this.cameraData);
  }

  resize(width: number, height: number): void {
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    this.canvas.width = width;
    this.canvas.height = height;
    const d = this.device;
    for (const t of [this.colorMs, this.hdr, this.depth, ...this.bloom]) t?.destroy();
    const target = (format: GPUTextureFormat, w: number, h: number, usage: number, sampleCount = 1) => d.createTexture({ size: [w, h], format, usage, sampleCount });
    this.colorMs = target(HDR, width, height, GPUTextureUsage.RENDER_ATTACHMENT, SAMPLES);
    this.hdr = target(HDR, width, height, GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING);
    this.depth = target(DEPTH, width, height, GPUTextureUsage.RENDER_ATTACHMENT, SAMPLES);
    this.bloom = [];
    let w = width, h = height;
    for (let i = 0; i < 6; i++) {
      w = Math.max(1, w >> 1);
      h = Math.max(1, h >> 1);
      this.bloom.push(target(HDR, w, h, GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING));
    }
    this.bloomViews = this.bloom.map((t) => t.createView());
    this.matter?.resize(width, height);
    const bind = (pipe: GPURenderPipeline, view: GPUTextureView) => d.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: view }, { binding: 1, resource: this.clampSampler }] });
    const hdrView = this.hdr.createView();
    this.downBinds = this.bloomViews.map((_, i) => bind(this.downPipe, i === 0 ? hdrView : this.bloomViews[i - 1]));
    this.upBinds = this.bloomViews.slice(1).map((v) => bind(this.upPipe, v));
    this.toneBind = d.createBindGroup({
      layout: this.tonePipe.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: hdrView },
        { binding: 1, resource: this.bloomViews[0] },
        { binding: 2, resource: this.clampSampler },
        { binding: 3, resource: { buffer: this.postBuf } },
      ],
    });
  }

  private mapsFor(body: Body): { key: string; maps: Maps } {
    const name = body.def.appearance.map;
    const key = name ?? '';
    return { key, maps: (name && this.maps.get(name)) || this.blank };
  }

  private gpuFor(body: Body): BodyGpu {
    let g = this.bodyGpu.get(body);
    const { key, maps } = this.mapsFor(body);
    if (g && g.mapsKey === key) return g;
    const uniform = g?.uniform ?? this.device.createBuffer({ size: BODY_FLOATS * 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const bind = this.device.createBindGroup({
      layout: this.bodyLayout,
      entries: [
        { binding: 0, resource: { buffer: uniform } },
        { binding: 1, resource: maps.albedo },
        { binding: 2, resource: maps.normal },
        { binding: 3, resource: maps.aux },
        { binding: 4, resource: maps.cloud },
        { binding: 5, resource: maps.water },
        { binding: 6, resource: maps.ring },
      ],
    });
    g = { uniform, bind, data: new Float32Array(BODY_FLOATS), mapsKey: key };
    this.bodyGpu.set(body, g);
    return g;
  }

  /** Drops GPU resources of bodies that no longer exist. */
  collect(bodies: Body[]): void {
    const live = new Set(bodies);
    for (const [b, g] of this.bodyGpu) {
      if (!live.has(b)) {
        g.uniform.destroy();
        this.bodyGpu.delete(b);
      }
    }
  }

  /** A value that follows its goal at a simulated pace (and holds while paused). */
  private ease(of: WeakMap<Body, number>, body: Body, goal: number, step: number): number {
    const now = of.get(body);
    const next = now === undefined ? goal : now + clamp(goal - now, -step, step);
    of.set(body, next);
    return next;
  }

  private writeBody(body: Body, f: Frame, rel: V3): BodyGpu {
    const g = this.gpuFor(body);
    const u = g.data;
    const q = body.orientation;
    const qi = qConj(q);
    const X = qRotate(q, [1, 0, 0]), Y = qRotate(q, [0, 1, 0]), Z = qRotate(q, [0, 0, 1]);
    const R = body.drawn;
    u.set([X[0] * R, X[1] * R, X[2] * R, 0, Y[0] * R, Y[1] * R, Y[2] * R, 0, Z[0] * R, Z[1] * R, Z[2] * R, 0, rel[0], rel[1], rel[2], 1], 0);
    const pole = body.ringPole ?? [0, 0, 1];
    u.set([X[0], X[1], X[2], 0, Y[0], Y[1], Y[2], 0, pole[0], pole[1], pole[2], 0], 16);

    const sun = f.sun;
    let toSun: V3 = [0, 0, 1];
    let intensity = 1;
    let sunAngle = 0.0047;
    if (sun && sun !== body) {
      const v = sub(sun.pos, body.pos);
      const d = len(v) || 1;
      toSun = [v[0] / d, v[1] / d, v[2] / d];
      // the camera's exposure follows the subject, so distant worlds stay readable
      intensity = 1.55 * clamp((AU / d) ** 0.22, 0.55, 1.5);
      sunAngle = Math.asin(Math.min(0.9, sun.radius / d));
    } else if (!sun) {
      // soft neutral light over the viewer's shoulder when there is no star
      toSun = norm(sub(f.view.pos, body.dpos));
      toSun = norm([toSun[0] + 0.45, toSun[1] + 0.2, toSun[2] + 0.55]);
      intensity = 1.0;
    }
    const sd = qRotate(qi, toSun);
    u.set([sd[0], sd[1], sd[2], intensity], 28);
    const cam = qRotate(qi, sub(f.view.pos, body.dpos));
    u.set([cam[0] / R, cam[1] / R, cam[2] / R, len(cam) / R], 32);
    const a = body.def.appearance;
    const style = body.def.kind === 'asteroid' || body.def.kind === 'comet' || (body.def.kind === 'dwarf' && a.height) ? 5 : (STYLE[a.style] ?? 0);
    let heightScale = 0, heightZero = 0;
    if (a.height === 'mars_height') {
      heightScale = 29400 / body.def.radius;
      heightZero = 8200 / 29400;
    } else if (a.height) {
      // height maps span +/-12 % of the radius, +/-35 % for the comet's lobes
      heightScale = body.def.kind === 'comet' ? 0.7025 : 0.2409;
      heightZero = 128 / 255;
    }
    u.set([style, a.flattening ?? 0, heightScale, heightZero], 36);
    const spinBlur = Math.abs(body.spinRate) * f.simPerFrame;
    const cloudDrift = style === 1 ? (f.time / (86400 * 14)) % 1 : style === 4 ? (f.time / (86400 * 4)) % 1 : 0;
    u.set([f.realTime, cloudDrift, sunAngle, spinBlur], 40);
    const ringed = !!a.rings;
    u.set([66900e3 / 58232e3, 141000e3 / 58232e3, f.ringFade, ringed ? 1 : 0], 44);

    // shadow casters: nearby bodies on the sunward side, in this body's frame
    let count = 0;
    if (sun && body !== sun && !body.matter) {
      const near: { d: number; c: Body }[] = [];
      for (const c of f.bodies) {
        if (c === body || c === sun || c.def.kind === 'star' || c.hidden) continue;
        const v = sub(c.pos, body.pos);
        const d = len(v);
        const along = dot(v, toSun);
        if (along < -c.radius) continue;
        // the penumbra cone must be able to reach this body
        const off = Math.sqrt(Math.max(0, d * d - along * along));
        if (off > c.radius + body.radius + along * Math.tan(sunAngle) * 1.2) continue;
        near.push({ d, c });
      }
      near.sort((x, y) => x.d - y.d);
      for (const { c } of near.slice(0, 6)) {
        const p = qRotate(qi, sub(c.pos, body.pos));
        u.set([p[0] / body.radius, p[1] / body.radius, p[2] / body.radius, c.radius / body.radius], 52 + count * 4);
        count++;
      }
    }
    const airless = a.atmosphere ? 0 : 1;
    // struck ground loses its clouds at once through its heat; the rest of the
    // sky follows over an hour or so
    const veil = this.ease(this.veils, body, clamp(body.hurt * 2 - 0.15, 0, 1), Math.abs(f.simPerFrame) / 3000);
    u.set([count, 0, airless, veil], 48);

    const at = a.atmosphere;
    const Rm = body.def.radius;
    if (at) {
      u.set([at.rayleigh[0] * Rm, at.rayleigh[1] * Rm, at.rayleigh[2] * Rm, at.rayleighH / Rm], 76);
      u.set([at.mie * at.mieColor[0] * Rm, at.mie * at.mieColor[1] * Rm, at.mie * at.mieColor[2] * Rm, at.mieH / Rm], 80);
      // a torn surface loses its air
      // the air shell is a sphere: it goes soon after the ground under it changes shape,
      // within a second however slowly the clock runs (but not while time is held)
      const step = f.simPerFrame ? Math.max(Math.abs(f.simPerFrame) / 500, 0.02) : 0;
      const thin = this.ease(this.thinned, body, smoothstep(0.01, 0.12, body.hurt), step);
      u.set([at.height / Rm, at.g, a.style === 'earth' ? 1 : 0, 1 - thin], 84);
    } else {
      u.fill(0, 76, 88);
    }
    u.fill(0, 88, BODY_FLOATS);
    u.set([Math.max(a.molten ?? 0, body.glow), body.frost, 0, 0], 96);
    u.set(a.tint ?? [1, 1, 1, 0], 100);
    const parent = body.parentBody;
    if (sun && parent && parent.def.kind === 'planet') {
      const v = sub(parent.pos, body.pos);
      const d = len(v) || 1;
      const toParent: V3 = [v[0] / d, v[1] / d, v[2] / d];
      const dir = qRotate(qi, toParent);
      // lit fraction of the planet as seen from here, times its albedo and size in the sky
      const phase = 0.5 * (1 - dot(norm(sub(sun.pos, parent.pos)), toParent));
      const c = parent.def.appearance.color;
      u.set([dir[0], dir[1], dir[2], 0, c[0], c[1], c[2], 0.48 * (parent.radius / d) ** 2 * phase * intensity], 88);
    }
    this.device.queue.writeBuffer(g.uniform, 0, u);
    return g;
  }

  render(f: Frame): void {
    if (!this.width) return;
    const d = this.device;
    const forward = norm(f.view.forward);
    const right = norm(cross(forward, f.view.up));
    const up = cross(right, forward);
    const tanY = Math.tan(f.view.fovY / 2);
    const tanX = tanY * (this.width / this.height);

    // ---- what is visible, and how large
    const pixel = (2 * tanY) / this.height;
    interface Item { b: Body; rel: V3; dist: number; px: number }
    const items: Item[] = [];
    let nearest = Infinity;
    for (const b of f.bodies) {
      if (b.hidden) continue;
      const rel = sub(b.dpos, f.view.pos);
      const dist = len(rel);
      const ringFactor = b.def.appearance.rings ? 2.45 : 1.2;
      const reach = b.drawn * ringFactor;
      nearest = Math.min(nearest, Math.max(dist - b.drawn * 1.01, b.drawn * 0.002));
      if (b.def.appearance.rings) {
        // ice right next to the lens must not be clipped
        const pole = qRotate(b.orientation, [0, 0, 1]);
        const z = dot(rel, pole);
        const radial = Math.sqrt(Math.max(0, dist * dist - z * z)) / b.drawn;
        const off = Math.max(0, 66900 / 58232 - radial, radial - 141000 / 58232) * b.drawn;
        nearest = Math.min(nearest, Math.max(Math.hypot(z, off), 3));
      }
      // frustum test against the bounding sphere
      const z = dot(rel, forward), x = dot(rel, right), y = dot(rel, up);
      if (z < -reach) continue;
      if (Math.abs(x) > z * tanX + reach * Math.hypot(1, tanX)) continue;
      if (Math.abs(y) > z * tanY + reach * Math.hypot(1, tanY)) continue;
      const px = b.drawn / Math.max(dist, b.drawn) / pixel;
      items.push({ b, rel, dist, px });
    }
    items.sort((a, b) => b.dist - a.dist);
    // reverse-Z float depth keeps precision with a very close near plane; it is
    // capped because rocks and paint can float in empty space, far from any body
    const nearPlane = clamp(nearest * 0.2, 0.5, 1e4);

    // ---- camera uniforms
    const proj = perspectiveReverseZ(f.view.fovY, this.width / this.height, nearPlane);
    const vp = mat4Multiply(proj, viewRotation(right, up, forward));
    const c = this.cameraData;
    c.set(vp, 0);
    c.set([right[0], right[1], right[2], tanX, up[0], up[1], up[2], tanY, forward[0], forward[1], forward[2], nearPlane], 16);
    c.set([this.width, this.height, 1 / this.width, 1 / this.height], 28);
    const sun = f.sun;
    let sunRel: V3 = [0, 0, 0];
    let sunRadius = 0;
    let radiance = 8;
    let glare = 0;
    let visible = 0;
    if (sun) {
      sunRel = sub(sun.dpos, f.view.pos);
      sunRadius = sun.drawn;
      const ang = Math.asin(Math.min(0.99, sun.drawn / len(sunRel)));
      const k = smoothstep(Math.log(0.008), Math.log(0.28), Math.log(ang));
      // exposure adapts on approach, so the surface keeps its texture and depth
      radiance = Math.exp(Math.log(3.6) * (1 - k) + Math.log(1.15) * k);
      glare = 1.5 * (1 - k) + 0.22 * k;
      visible = this.sunVisibility(f, sunRel, ang);
    }
    c.set([sunRel[0], sunRel[1], sunRel[2], sunRadius], 32);
    c.set([f.realTime, this.exposure, pixel, f.proportional], 36);
    // light takes the colour of the star that gives it
    const tint = sun?.def.appearance.tint;
    const light: V3 = tint ? [1 - tint[3] * 0.5 + tint[0] * tint[3] * 0.5, 0.955 * (1 - tint[3] * 0.5) + tint[1] * tint[3] * 0.5, 0.9 * (1 - tint[3] * 0.5) + tint[2] * tint[3] * 0.5] : [1.0, 0.955, 0.9];
    c.set([light[0], light[1], light[2], radiance], 40);
    c.set([visible, glare, 1, sun ? 1 : 0], 44);
    d.queue.writeBuffer(this.cameraBuf, 0, c);

    const gpu = new Map<Body, BodyGpu>();
    for (const it of items) gpu.set(it.b, this.writeBody(it.b, f, it.rel));
    const pieces = f.matter?.view.pieces ?? [];
    // worlds the X-ray has opened: their air would veil the cut
    const cut = new Set(pieces.filter((p) => p.clip).map((p) => p.uid));
    const pieceBinds = new Map<Piece, GPUBindGroup>();
    for (const p of pieces) pieceBinds.set(p, this.writeBody(p.proxy, f, sub(p.proxy.dpos, f.view.pos)).bind);

    // ---- lines
    const lineDraws: { bind: GPUBindGroup; segments: number }[] = [];
    const used = new Set<string>();
    for (const line of f.lines) {
      if (line.count < 2) continue;
      let lb = this.lineBuffers.get(line.key);
      const bytes = line.count * 16;
      if (!lb || lb.size < bytes) {
        lb?.points.destroy();
        lb?.style.destroy();
        const points = d.createBuffer({ size: bytes, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
        const style = d.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
        const bind = d.createBindGroup({ layout: this.linesPipe.getBindGroupLayout(1), entries: [{ binding: 0, resource: { buffer: style } }, { binding: 1, resource: { buffer: points } }] });
        lb = { points, style, bind, size: bytes };
        this.lineBuffers.set(line.key, lb);
      }
      d.queue.writeBuffer(lb.points, 0, line.points.buffer as ArrayBuffer, line.points.byteOffset, bytes);
      used.add(line.key);
      d.queue.writeBuffer(lb.style, 0, new Float32Array([...line.color, line.width, 0, 0, 0]));
      lineDraws.push({ bind: lb.bind, segments: line.count - 1 });
    }
    if (this.bodyGpu.size > f.bodies.length + pieces.length + 24) this.collect([...f.bodies, ...pieces.map((p) => p.proxy)]);
    // guide lines of bodies long gone give their memory back
    if (this.lineBuffers.size > used.size * 2 + 16) {
      for (const [key, lb] of this.lineBuffers) {
        if (used.has(key)) continue;
        lb.points.destroy();
        lb.style.destroy();
        this.lineBuffers.delete(key);
      }
    }

    this.effects.prepare({
      camPos: f.view.pos,
      camRight: right,
      camForward: forward,
      time: f.time,
      realTime: f.realTime,
      bodies: f.bodies.filter((b) => b.hurt < 0.2),
      sun: f.sun,
      scale: f.scale,
      pixelAngle: pixel,
      wideFade: f.wideFade,
      belt: f.belt,
    });

    if (f.sprites) this.sprites.upload(f.sprites);

    const enc = d.createCommandEncoder();
    if (f.matter) {
      f.matter.encode(enc);
      this.matter.prepare(enc, f.matter.view, f.view.pos);
      this.matter.fluid(enc, f.matter.view, this.globalBind, (p) => pieceBinds.get(p)!);
    }
    const pass = enc.beginRenderPass({
      colorAttachments: [{ view: this.colorMs.createView(), resolveTarget: this.hdr.createView(), loadOp: 'clear', storeOp: 'discard', clearValue: [0, 0, 0, 1] }],
      depthStencilAttachment: { view: this.depth.createView(), depthLoadOp: 'clear', depthStoreOp: 'discard', depthClearValue: 0 },
    });

    // the particle view shows the simulated particles and nothing else
    const dots = !!f.matter?.view.particlesOnly;
    if (!dots) {
      pass.setPipeline(this.skyPipe);
      pass.setBindGroup(0, this.globalBindFor(this.skyPipe, true));
      pass.setBindGroup(1, this.skyBind);
      pass.draw(3);
      pass.setPipeline(this.starsPipe);
      pass.setBindGroup(0, this.globalBindFor(this.starsPipe, false));
      pass.setBindGroup(1, this.starsBind);
      pass.draw(4, this.starCount);
    }

    const lodFor = (px: number, b: Body) => {
      let lod = px > 500 ? 4 : px > 150 ? 3 : px > 45 ? 2 : px > 12 ? 1 : 0;
      if (b.def.appearance.height && px > 20) lod = Math.max(lod, px > 700 ? 5 : px > 250 ? 4 : 3);
      return this.lods[lod];
    };
    const drawMesh = (mesh: Mesh) => {
      pass.setVertexBuffer(0, mesh.vertex);
      pass.setIndexBuffer(mesh.index, 'uint32');
      pass.drawIndexed(mesh.count);
    };

    // opaque bodies, front to back
    pass.setBindGroup(0, this.globalBind);
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      // a black hole is not drawn as a surface: the post pass bends light around it
      if (dots || it.px < 0.3 || it.b.matter || it.b.def.kind === 'blackhole') continue;
      pass.setPipeline(it.b.def.appearance.style === 'star' ? this.sunPipe : this.planetPipe);
      pass.setBindGroup(0, this.globalBind);
      pass.setBindGroup(1, gpu.get(it.b)!.bind);
      drawMesh(lodFor(it.px, it.b));
    }

    if (f.matter && pieces.length) {
      pass.setBindGroup(0, this.globalBind);
      this.matter.draw(pass, f.matter.view, (p) => pieceBinds.get(p)!);
    }

    if (!dots) this.effects.drawOpaque(pass);
    if (f.sprites) this.sprites.drawOpaque(pass);

    // guide lines
    if (!dots && lineDraws.length) {
      pass.setPipeline(this.linesPipe);
      pass.setBindGroup(0, this.globalBindFor(this.linesPipe, false));
      for (const l of lineDraws) {
        pass.setBindGroup(1, l.bind);
        pass.draw(4, l.segments);
      }
    }

    // transparent layers, far to near
    const air = (it: (typeof items)[number]) => {
      const a = it.b.def.appearance;
      if (dots || it.px < 1 || !a.atmosphere || cut.has(it.b.uid)) return;
      const inside = it.dist < it.b.drawn * (1 + (a.atmosphere.height / it.b.def.radius) * 1.06);
      pass.setPipeline(inside ? this.atmoInsidePipe : this.atmoPipe);
      pass.setBindGroup(0, this.globalBind);
      pass.setBindGroup(1, gpu.get(it.b)!.bind);
      drawMesh(lodFor(it.px, it.b));
    };
    const around = (it: (typeof items)[number]) => {
      const a = it.b.def.appearance;
      if (dots || it.px < 1) return;
      if (a.rings) {
        pass.setPipeline(this.ringPipe);
        pass.setBindGroup(0, this.globalBind);
        pass.setBindGroup(1, gpu.get(it.b)!.bind);
        drawMesh(this.ringMesh);
      }
      if (a.style === 'star' && it.dist < it.b.drawn * 16) {
        pass.setPipeline(this.promPipe);
        pass.setBindGroup(0, this.globalBind);
        pass.setBindGroup(1, gpu.get(it.b)!.bind);
        drawMesh(this.lods[1]);
      }
    };
    if (f.matter && pieces.length) {
      // broken matter goes between the air shells and the rings: a planet's blue
      // haze drawn over red-hot rock would turn it pink
      items.forEach(air);
      pass.setBindGroup(0, this.globalBind);
      this.matter.drawLoose(pass, f.matter.view, (p) => pieceBinds.get(p)!);
      items.forEach(around);
    } else for (const it of items) {
      air(it);
      around(it);
    }

    if (!dots) this.effects.drawTransparent(pass);
    if (f.sprites) this.sprites.drawTransparent(pass);
    if (f.matter && pieces.length) {
      pass.setBindGroup(0, this.globalBind);
      this.matter.drawVapour(pass, f.matter.view, (p) => pieceBinds.get(p)!);
    }

    if (!dots && sun && glare * visible > 0.001) {
      pass.setPipeline(this.glarePipe);
      pass.setBindGroup(0, this.globalBind);
      pass.draw(4);
    }
    pass.end();

    // ---- bloom
    for (let i = 0; i < this.bloom.length; i++) {
      const p = enc.beginRenderPass({ colorAttachments: [{ view: this.bloomViews[i], loadOp: 'clear', storeOp: 'store' }] });
      p.setPipeline(this.downPipe);
      p.setBindGroup(0, this.downBinds[i]);
      p.draw(3);
      p.end();
    }
    for (let i = this.bloom.length - 2; i >= 0; i--) {
      const p = enc.beginRenderPass({ colorAttachments: [{ view: this.bloomViews[i], loadOp: 'load', storeOp: 'store' }] });
      p.setPipeline(this.upPipe);
      p.setBindGroup(0, this.upBinds[i]);
      p.draw(3);
      p.end();
    }
    const post = this.postData;
    post.fill(0);
    post.set([this.exposure, 0.011, f.realTime % 100, f.fade, dots ? 0 : f.flash ?? 0, this.width / this.height, 0, 0]);
    let lensCount = 0;
    for (const lens of dots ? [] : f.lenses ?? []) {
      if (lensCount >= LENSES) break;
      const z = dot(lens.rel, forward);
      if (z <= lens.radius) continue;
      // centre and shadow radius in screen heights
      const x = 0.5 + dot(lens.rel, right) / (z * tanX * 2);
      const y = 0.5 - dot(lens.rel, up) / (z * tanY * 2);
      post.set([x, y, lens.radius / (z * tanY * 2), 1], 8 + lensCount * 4);
      lensCount++;
    }
    d.queue.writeBuffer(this.postBuf, 0, post);
    const out = enc.beginRenderPass({ colorAttachments: [{ view: this.context.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }] });
    out.setPipeline(this.tonePipe);
    out.setBindGroup(0, this.toneBind);
    out.draw(3);
    out.end();
    d.queue.submit([enc.finish()]);
  }

  private autoBinds = new Map<GPURenderPipeline, GPUBindGroup>();
  /** Camera bind group for pipelines whose layout was derived from the shader. */
  private globalBindFor(pipe: GPURenderPipeline, withSampler: boolean): GPUBindGroup {
    let b = this.autoBinds.get(pipe);
    if (!b) {
      const entries: GPUBindGroupEntry[] = [{ binding: 0, resource: { buffer: this.cameraBuf } }];
      if (withSampler) entries.push({ binding: 1, resource: this.sampler });
      b = this.device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries });
      this.autoBinds.set(pipe, b);
    }
    return b;
  }

  /** Fraction of the sun's disc not hidden behind bodies, seen from the camera. */
  private sunVisibility(f: Frame, sunRel: V3, sunAngle: number): number {
    const ds = len(sunRel);
    const s = norm(sunRel);
    let vis = 1;
    for (const b of f.bodies) {
      if (b === f.sun || b.hidden) continue;
      const rel = sub(b.dpos, f.view.pos);
      const d = len(rel);
      if (d > ds) continue;
      const rc = Math.asin(Math.min(1, b.drawn / d));
      const sep = Math.acos(clamp(dot(rel, s) / d, -1, 1));
      if (sep >= sunAngle + rc) continue;
      const cover = Math.min(1, (rc * rc) / (sunAngle * sunAngle));
      const inner = Math.abs(rc - sunAngle);
      const part = sep <= inner ? 1 - cover : 1 - cover + cover * smoothstep(inner, sunAngle + rc, sep);
      vis *= part;
    }
    return vis;
  }
}
