// CPU side of the living details: chooses what is near enough to draw, fills the
// GPU buffers and records the draws inside the main render pass.

import { type V3, add, sub, mul, len, norm, cross, dot, clamp, smoothstep, qRotate, qConj } from '../core/math';
import { AU, DAY, VENTS } from '../world/catalog';
import { G, keplerState, ENCKE_ORBIT, ephemerisStates } from '../world/ephemeris';
import type { Body } from '../world/world';
import { HELIO, type ScaleSystem } from '../view/scale';
import { HDR, DEPTH, SAMPLES } from './renderer';
import { BELT_WGSL, PLUME_WGSL, TAIL_WGSL, COMA_WGSL, CHUNK_WGSL } from './shaders/effects';

const D2R = Math.PI / 180;
const BELT_COUNT = 7200;
const PLUME_PARTICLES = 16000;
const SPINE = 48;
const ION_PARTICLES = 2600;
const DUST_PARTICLES = 3400;
const RING_CELLS = [1.6, 9, 48, 230];
const RING_GRID = 72;
const RING_INNER = 66900e3;
const RING_OUTER = 141000e3;

export interface EffectFrame {
  camPos: V3;
  camRight: V3;
  camForward: V3;
  time: number;
  realTime: number;
  bodies: Body[];
  sun: Body | null;
  scale: ScaleSystem;
  pixelAngle: number;
  /** 1 in wide views, 0 when the camera is close to a world. */
  wideFade: number;
  /** The belt belongs to the catalogue system; hidden in other scenes. */
  belt: boolean;
}

export class Effects {
  private beltPipe!: GPURenderPipeline;
  private plumePipe!: GPURenderPipeline;
  private tailPipe!: GPURenderPipeline;
  private comaPipe!: GPURenderPipeline;
  private chunkPipe!: GPURenderPipeline;
  private pebblePipe!: GPURenderPipeline;

  private beltUniform: GPUBuffer;
  private beltRocks: GPUBuffer;
  private vents: GPUBuffer;
  private ventData = new Float32Array(VENTS.length * 32);
  private ventCount = 0;
  private tails: { uniform: GPUBuffer; spine: GPUBuffer; data: Float32Array; particles: number; bind?: GPUBindGroup }[] = [];
  private comaUniform: GPUBuffer;
  private ringUniform: GPUBuffer;
  private ringRows: GPUBuffer;
  private rowData = new ArrayBuffer(RING_CELLS.length * RING_GRID * 16);
  private tau = new Float32Array(4096);
  private globals = new Map<GPURenderPipeline, GPUBindGroup>();
  private beltBind!: GPUBindGroup;
  private plumeBind!: GPUBindGroup;
  private comaBind!: GPUBindGroup;
  private chunkBind!: GPUBindGroup;
  private pebbleBind!: GPUBindGroup;
  private show = { belt: false, comet: false, chunks: false };
  private cometDust: { t: number; pts: V3[] } | null = null;

  constructor(private device: GPUDevice, private cameraBuf: GPUBuffer, private sampler: GPUSampler) {
    const buf = (size: number, usage: number) => device.createBuffer({ size, usage: usage | GPUBufferUsage.COPY_DST });
    this.beltUniform = buf(48, GPUBufferUsage.UNIFORM);
    this.beltRocks = buf(BELT_COUNT * 48, GPUBufferUsage.STORAGE);
    this.vents = buf(VENTS.length * 128, GPUBufferUsage.STORAGE);
    this.comaUniform = buf(32, GPUBufferUsage.UNIFORM);
    this.ringUniform = buf(112, GPUBufferUsage.UNIFORM);
    this.ringRows = buf(this.rowData.byteLength, GPUBufferUsage.STORAGE);
    for (const particles of [ION_PARTICLES, DUST_PARTICLES]) {
      this.tails.push({ uniform: buf(32, GPUBufferUsage.UNIFORM), spine: buf(SPINE * 16, GPUBufferUsage.STORAGE), data: new Float32Array(SPINE * 4), particles });
    }
    this.fillBelt();
  }

  async init(ringTexture: GPUTextureView, ringUrl: string): Promise<void> {
    const d = this.device;
    const additive: GPUBlendState = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } };
    const premultiplied: GPUBlendState = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } };
    const test: GPUDepthStencilState = { format: DEPTH, depthWriteEnabled: false, depthCompare: 'greater-equal' };
    const write: GPUDepthStencilState = { format: DEPTH, depthWriteEnabled: true, depthCompare: 'greater' };
    const make = (code: string, blend: GPUBlendState | undefined, depth: GPUDepthStencilState, topology: GPUPrimitiveTopology = 'triangle-strip', vs = 'vs', fs = 'fs') => {
      const module = d.createShaderModule({ code });
      return d.createRenderPipelineAsync({
        layout: 'auto',
        vertex: { module, entryPoint: vs },
        fragment: { module, entryPoint: fs, targets: [{ format: HDR, blend }] },
        primitive: { topology, cullMode: 'none' },
        depthStencil: depth,
        multisample: { count: SAMPLES },
      });
    };
    [this.beltPipe, this.plumePipe, this.tailPipe, this.comaPipe, this.chunkPipe, this.pebblePipe] = await Promise.all([
      make(BELT_WGSL, premultiplied, test),
      make(PLUME_WGSL, additive, test),
      make(TAIL_WGSL, additive, test),
      make(COMA_WGSL, additive, test),
      make(CHUNK_WGSL, undefined, write, 'triangle-list'),
      make(CHUNK_WGSL, undefined, write, 'triangle-strip', 'vsPebble', 'fsPebble'),
    ]);
    const bind = (pipe: GPURenderPipeline, entries: GPUBindingResource[]) =>
      d.createBindGroup({ layout: pipe.getBindGroupLayout(1), entries: entries.map((resource, binding) => ({ binding, resource })) });
    this.beltBind = bind(this.beltPipe, [{ buffer: this.beltUniform }, { buffer: this.beltRocks }]);
    this.plumeBind = bind(this.plumePipe, [{ buffer: this.vents }]);
    this.comaBind = bind(this.comaPipe, [{ buffer: this.comaUniform }]);
    for (const t of this.tails) t.bind = bind(this.tailPipe, [{ buffer: t.uniform }, { buffer: t.spine }]);
    this.chunkBind = bind(this.chunkPipe, [{ buffer: this.ringUniform }, { buffer: this.ringRows }, ringTexture]);
    this.pebbleBind = bind(this.pebblePipe, [{ buffer: this.ringUniform }, { buffer: this.ringRows }, ringTexture]);

    // optical depth across the rings, read back from the profile image
    const image = await createImageBitmap(await (await fetch(ringUrl)).blob(), { premultiplyAlpha: 'none' });
    const canvas = new OffscreenCanvas(image.width, 1);
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(image, 0, 0, image.width, 1, 0, 0, image.width, 1);
    const pixels = ctx.getImageData(0, 0, image.width, 1).data;
    for (let i = 0; i < 4096; i++) this.tau[i] = (pixels[Math.min(image.width - 1, Math.floor((i * image.width) / 4096)) * 4 + 3] / 255) * 3;
  }

  private global(pipe: GPURenderPipeline, withSampler = false): GPUBindGroup {
    let b = this.globals.get(pipe);
    if (!b) {
      const entries: GPUBindGroupEntry[] = [{ binding: 0, resource: { buffer: this.cameraBuf } }];
      if (withSampler) entries.push({ binding: 1, resource: this.sampler });
      b = this.device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries });
      this.globals.set(pipe, b);
    }
    return b;
  }

  /** Main belt with its Kirkwood gaps, Hildas and Jupiter's two trojan swarms. */
  private fillBelt(): void {
    const data = new Float32Array(BELT_COUNT * 12);
    let seed = 9127;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      return (seed >>> 0) / 4294967296;
    };
    const gauss = () => Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-9))) * Math.cos(2 * Math.PI * rand());
    const gaps: [number, number][] = [[2.065, 0.025], [2.502, 0.035], [2.825, 0.022], [2.958, 0.018], [3.279, 0.04]];
    const jupiter = ephemerisStates(0).get('jupiter')!;
    const jupiterLongitude = Math.atan2(jupiter.pos[1], jupiter.pos[0]);
    const mu = G * 1.98892e30;
    for (let k = 0; k < BELT_COUNT; k++) {
      const group = k < 6000 ? 0 : k < 6350 ? 1 : 2;
      let a = 0, e = 0, inc = 0, node = rand() * 2 * Math.PI, peri = rand() * 2 * Math.PI, M0 = rand() * 2 * Math.PI;
      if (group === 0) {
        for (;;) {
          a = 2.1 + rand() * 1.22 + gauss() * 0.04;
          if (a > 2.05 && a < 3.4 && !gaps.some(([c, w]) => Math.abs(a - c) < w * (0.6 + rand()))) break;
        }
        e = Math.min(0.28, Math.abs(gauss()) * 0.085);
        inc = Math.abs(gauss()) * 6.5 * D2R;
      } else if (group === 1) {
        a = 3.97 + gauss() * 0.02;
        e = 0.12 + Math.abs(gauss()) * 0.05;
        inc = Math.abs(gauss()) * 5 * D2R;
      } else {
        a = 5.2 + gauss() * 0.05;
        e = Math.abs(gauss()) * 0.05;
        inc = Math.abs(gauss()) * 11 * D2R;
        const lead = k % 2 ? 1 : -1;
        const longitude = jupiterLongitude + lead * (60 * D2R) + gauss() * 11 * D2R;
        M0 = longitude - node - peri;
      }
      const P = keplerState(a * AU, 0, inc, node, peri, 0, mu).pos;
      const Q = keplerState(a * AU, 0, inc, node, peri, Math.PI / 2, mu).pos;
      const s = Math.sqrt(1 - e * e);
      const n = Math.sqrt(mu / (a * AU) ** 3);
      const big = rand() ** 6;
      data.set([P[0], P[1], P[2], e, Q[0] * s, Q[1] * s, Q[2] * s, 0, M0, n, 0.55 + big * 1.1, 0.2 + rand() * 0.35 + big * 0.3], k * 12);
    }
    this.device.queue.writeBuffer(this.beltRocks, 0, data);
  }

  prepare(f: EffectFrame): void {
    const byId = new Map<string, Body>();
    for (const b of f.bodies) if (!b.hidden) byId.set(b.id, b);
    const sunPos = f.sun ? f.sun.dpos : ([0, 0, 0] as V3);

    this.show.belt = f.belt && !!f.sun && f.wideFade > 0.01;
    if (this.show.belt) {
      this.device.queue.writeBuffer(
        this.beltUniform,
        0,
        new Float32Array([...f.camPos, f.time, HELIO.k, HELIO.r1, f.scale.proportional, f.wideFade, ...sunPos, 0]),
      );
    }
    this.prepareVents(f, byId);
    this.prepareComet(f, byId.get('encke'));
    this.prepareRings(f, byId.get('saturn'));
  }

  private prepareVents(f: EffectFrame, byId: Map<string, Body>): void {
    let n = 0;
    for (const v of VENTS) {
      const b = byId.get(v.body);
      if (!b) continue;
      const rel = sub(b.dpos, f.camPos);
      // too small to matter
      if (b.drawn / Math.max(len(rel), 1) / f.pixelAngle < 6) continue;
      const R = b.def.radius;
      const la = v.lat * D2R, lo = v.lon * D2R;
      const local: V3 = [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
      const up = qRotate(b.orientation, local);
      const eastLocal = norm(cross([0, 0, 1], local));
      const east = qRotate(b.orientation, eastLocal);
      const north = cross(up, east);
      const toSun = f.sun ? norm(sub(f.sun.pos, b.pos)) : norm(mul(rel, -1));
      let brightness = v.brightness;
      let fall: V3 = mul(up, -1);
      let radius = 0.998;
      if (v.sunlit) {
        // an active area erupts only while the Sun is on it
        brightness *= smoothstep(-0.05, 0.55, dot(up, toSun));
        if (brightness <= 0) continue;
        fall = mul(toSun, -1);
        radius = 0.8;
      }
      const pos = add(rel, mul(up, b.drawn * radius));
      this.ventData.set(
        [
          pos[0], pos[1], pos[2], b.drawn,
          up[0], up[1], up[2], v.speed / R,
          east[0], east[1], east[2], v.gravity / R,
          north[0], north[1], north[2], v.spread,
          v.color[0], v.color[1], v.color[2], v.size / R,
          rel[0], rel[1], rel[2], brightness,
          toSun[0], toSun[1], toSun[2], f.time % 200000,
          fall[0], fall[1], fall[2], v.jitter ?? 0.2,
        ],
        n * 32,
      );
      n++;
    }
    this.ventCount = n;
    if (n) this.device.queue.writeBuffer(this.vents, 0, this.ventData, 0, n * 32);
  }

  private prepareComet(f: EffectFrame, comet: Body | undefined): void {
    this.show.comet = false;
    const sun = f.sun;
    if (!comet || !sun) return;
    const helio = sub(comet.pos, sun.pos);
    const r = len(helio);
    const activity = smoothstep(3 * AU, 0.6 * AU, r);
    if (activity <= 0.01) return;
    this.show.comet = true;
    const away = norm(helio);
    const rel = sub(comet.dpos, f.camPos);
    const camDist = len(rel);
    // where a point offset from the nucleus is drawn: true nearby, compressed far out
    const place = (offset: V3): V3 => {
      const truth = add(comet.dpos, offset);
      const mapped = add(sun.dpos, f.scale.mapPoint(add(helio, offset)));
      const w = smoothstep(Math.log(2e7), Math.log(2e9), Math.log(Math.max(len(offset), 1)));
      const p: V3 = [truth[0] + (mapped[0] - truth[0]) * w, truth[1] + (mapped[1] - truth[1]) * w, truth[2] + (mapped[2] - truth[2]) * w];
      return sub(p, f.camPos);
    };

    // dust left behind over the last weeks, pushed outward by sunlight
    if (!this.cometDust || Math.abs(this.cometDust.t - f.time) > DAY * 0.05) {
      const mu = G * sun.mass;
      const now = keplerState(...ENCKE_ORBIT(f.time)).pos;
      const pts: V3[] = [];
      for (let i = 0; i < SPINE; i++) {
        const age = (i / (SPINE - 1)) ** 1.3 * 34 * DAY;
        const then = keplerState(...ENCKE_ORBIT(f.time - age));
        const d = len(then.pos);
        const pull = (-mu * 0.45 * age * age) / (2 * d * d * d);
        const x: V3 = [then.pos[0] + then.vel[0] * age + then.pos[0] * pull, then.pos[1] + then.vel[1] * age + then.pos[1] * pull, then.pos[2] + then.vel[2] * age + then.pos[2] * pull];
        pts.push(sub(x, now));
      }
      this.cometDust = { t: f.time, pts };
    }

    const ionLength = 0.42 * AU * (0.4 + 0.6 * activity);
    const lengths = [ionLength, 0];
    for (let k = 0; k < 2; k++) {
      const tail = this.tails[k];
      for (let i = 0; i < SPINE; i++) {
        const s = i / (SPINE - 1);
        let offset: V3;
        let width: number;
        if (k === 0) {
          offset = mul(away, s * s * lengths[0] + s * 1.5e8);
          width = 4.0e6 + s * s * lengths[0] * 0.022;
        } else {
          offset = this.cometDust!.pts[i];
          width = 5.0e6 + len(offset) * 0.11;
        }
        const p = place(offset);
        const far = place(add(offset, mul(f.camRight, width)));
        tail.data.set([p[0], p[1], p[2], Math.max(len(sub(far, p)), camDist * 0.0012 * (1 + s * 4))], i * 4);
      }
      this.device.queue.writeBuffer(tail.spine, 0, tail.data.buffer as ArrayBuffer);
      const color = k === 0 ? [0.3, 0.52, 1.0, 0.2 * activity] : [1.0, 0.86, 0.66, 0.16 * activity];
      this.device.queue.writeBuffer(tail.uniform, 0, new Float32Array([...color, SPINE, tail.particles, k === 0 ? 0.11 : 0.025, f.realTime % 1000]));
    }
    // a soft ball from afar; up close only a faint haze, so the nucleus and its jets show
    const coma = comet.drawn * 2.2 + camDist * 0.0045;
    const haze = 0.07 + 0.43 * smoothstep(Math.log(30), Math.log(3000), Math.log(camDist / comet.drawn));
    this.device.queue.writeBuffer(this.comaUniform, 0, new Float32Array([rel[0], rel[1], rel[2], coma, 0.55, 0.85, 0.78, haze * activity]));
  }

  private prepareRings(f: EffectFrame, saturn: Body | undefined): void {
    this.show.chunks = false;
    if (!saturn) return;
    const q = qConj(saturn.orientation);
    const c = mul(qRotate(q, sub(f.camPos, saturn.dpos)), 1 / saturn.factor);
    const rc = Math.hypot(c[0], c[1]);
    const z = c[2];
    if (rc < RING_INNER - 8e3 || rc > RING_OUTER + 8e3 || Math.abs(z) > 14e3) return;
    this.show.chunks = true;
    const phi = Math.atan2(c[1], c[0]);
    const er: V3 = qRotate(saturn.orientation, [Math.cos(phi), Math.sin(phi), 0]);
    const et: V3 = qRotate(saturn.orientation, [-Math.sin(phi), Math.cos(phi), 0]);
    const ez: V3 = qRotate(saturn.orientation, [0, 0, 1]);
    const toSun = f.sun ? norm(sub(f.sun.pos, saturn.pos)) : ([0, 0, 1] as V3);
    const sunLocal: V3 = [dot(toSun, er), dot(toSun, et), dot(toSun, ez)];

    const mu = G * saturn.mass;
    const ints = new Int32Array(this.rowData);
    const floats = new Float32Array(this.rowData);
    const firstRow = [0, 0, 0, 0];
    const TAU = Math.PI * 2;
    for (let level = 0; level < RING_CELLS.length; level++) {
      const cell = RING_CELLS[level];
      const row0 = Math.floor(rc / cell) - RING_GRID / 2;
      firstRow[level] = row0;
      for (let j = 0; j < RING_GRID; j++) {
        const r = (row0 + j + 0.5) * cell;
        // each band turns at its own orbital rate
        const omega = Math.sqrt(mu / (r * r * r));
        let turned = (phi - ((omega * f.time) % TAU)) % TAU;
        if (turned < 0) turned += TAU;
        const along = turned * r;
        const col = Math.floor(along / cell);
        const u = (r - RING_INNER) / (RING_OUTER - RING_INNER);
        const tau = u > 0 && u < 1 ? this.tau[Math.floor(u * 4095)] : 0;
        const o = (level * RING_GRID + j) * 4;
        ints[o] = col;
        floats[o + 1] = col * cell - along;
        floats[o + 2] = r - rc;
        floats[o + 3] = tau;
      }
    }
    this.device.queue.writeBuffer(this.ringRows, 0, this.rowData);
    const light = 1.55 * clamp((AU / (f.sun ? len(sub(f.sun.pos, saturn.pos)) : AU)) ** 0.22, 0.55, 1.5);
    const u = new ArrayBuffer(112);
    new Float32Array(u, 0, 24).set([
      er[0], er[1], er[2], rc,
      et[0], et[1], et[2], z,
      ez[0], ez[1], ez[2], saturn.factor,
      sunLocal[0], sunLocal[1], sunLocal[2], light,
      saturn.def.radius, RING_INNER, RING_OUTER, smoothstep(14e3, 8e3, Math.abs(z)),
      ...RING_CELLS,
    ]);
    new Int32Array(u, 96, 4).set(firstRow);
    this.device.queue.writeBuffer(this.ringUniform, 0, u);
  }

  /** Solid pieces, drawn with the opaque bodies. */
  drawOpaque(pass: GPURenderPassEncoder): void {
    if (this.show.chunks) {
      pass.setPipeline(this.chunkPipe);
      pass.setBindGroup(0, this.global(this.chunkPipe, true));
      pass.setBindGroup(1, this.chunkBind);
      // the three nearest levels use finer shapes
      const near = 3 * RING_GRID * RING_GRID;
      pass.draw(240, near, 0, 0);
      pass.draw(60, RING_GRID * RING_GRID, 0, near);
      pass.setPipeline(this.pebblePipe);
      pass.setBindGroup(0, this.global(this.pebblePipe, true));
      pass.setBindGroup(1, this.pebbleBind);
      pass.draw(4, RING_CELLS.length * RING_GRID * RING_GRID * 3);
    }
  }

  /** Points and glowing gas, drawn after the bodies. */
  drawTransparent(pass: GPURenderPassEncoder): void {
    if (this.show.belt) {
      pass.setPipeline(this.beltPipe);
      pass.setBindGroup(0, this.global(this.beltPipe));
      pass.setBindGroup(1, this.beltBind);
      pass.draw(4, BELT_COUNT);
    }
    if (this.ventCount) {
      pass.setPipeline(this.plumePipe);
      pass.setBindGroup(0, this.global(this.plumePipe));
      pass.setBindGroup(1, this.plumeBind);
      pass.draw(4, this.ventCount * PLUME_PARTICLES);
    }
    if (this.show.comet) {
      pass.setPipeline(this.comaPipe);
      pass.setBindGroup(0, this.global(this.comaPipe));
      pass.setBindGroup(1, this.comaBind);
      pass.draw(4);
      pass.setPipeline(this.tailPipe);
      pass.setBindGroup(0, this.global(this.tailPipe));
      for (const t of this.tails) {
        pass.setBindGroup(1, t.bind!);
        pass.draw(4, t.particles);
      }
    }
  }
}
