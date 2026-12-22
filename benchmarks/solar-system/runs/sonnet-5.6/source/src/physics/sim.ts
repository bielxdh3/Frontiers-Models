// Owns the GPU particle buffers and encodes simulation steps.

import { GRID_WGSL, SPH_WGSL, GRAVITY_WGSL, UTIL_WGSL, TABLE_SIZE, GROUP, SUPER, MAX_FRAMES, MAX_ATTRACTORS, MAX_FIELDS, STATS_WORDS, FIELD } from './sph.wgsl';

export const G = 6.6743e-11;

export interface Material {
  b0: number; // Pa
  rho0: number; // kg/m^3
  n: number;
  gamma: number;
  uMelt: number;
  uVap: number;
}

export interface Attractor {
  pos: [number, number, number]; // frame-local metres
  radius: number;
  gm: number;
  kind: 0 | 1 | 2; // solid absorbing body, black hole, gravity only
}

export interface SimField {
  kind: number;
  frame: number;
  pos: [number, number, number];
  radius: number;
  dir?: [number, number, number];
  strength?: number;
  extra?: number;
  extra2?: number;
}

export interface StepOptions {
  dt: number;
  substeps: number;
  gDial?: number;
  cooling?: number;
  damping?: number;
  gravityEvery?: number;
}

export interface ParticleSnapshot {
  count: number;
  posm: Float32Array;
  velu: Float32Array;
  info: Uint32Array;
}

export interface FrameStats {
  maxSignalSpeed: number;
  annihilatedUnits: number;
  absorbed: { frame: number; slot: number; mass: number; momentum: [number, number, number]; direction: [number, number, number] }[];
}

type BindingMap = Record<number, GPUBuffer>;

export class ParticleSim {
  readonly max: number;
  count = 0;
  /** Largest and smallest uncompressed particle volumes currently in use (m^3). */
  maxV0 = 1;
  minV0 = 1;
  massUnit = 1e18;
  dirtyGravity = true;
  private stepCounter = 0;

  readonly posm: GPUBuffer;
  readonly velu: GPUBuffer;
  readonly info: GPUBuffer;
  readonly lookup: GPUBuffer;
  readonly sPos: GPUBuffer;
  private sVel: GPUBuffer;
  private sAux: GPUBuffer;
  readonly thermo: GPUBuffer;
  readonly cellCount: GPUBuffer;
  private cellKey: GPUBuffer;
  readonly grav: GPUBuffer;
  /** Compression of every particle (1 = relaxed interior), for drawing. */
  readonly dens: GPUBuffer;
  private nodes: GPUBuffer;
  private blockSum: GPUBuffer;
  private materialsBuf: GPUBuffer;
  private framesBuf: GPUBuffer;
  private fieldsBuf: GPUBuffer;
  private impulseBuf: GPUBuffer;
  private paramsBuf: GPUBuffer;
  private impulseParamsBuf: GPUBuffer;
  private statsBuf: GPUBuffer;
  private slotBaseBuf: GPUBuffer;
  private tmpPos: GPUBuffer;
  private tmpVel: GPUBuffer;
  private tmpInfo: GPUBuffer;
  private statsRing: { buf: GPUBuffer; busy: boolean }[] = [];
  private wakeBuf: GPUBuffer;

  private materials = new Float32Array(128 * 8);
  private frames = new ArrayBuffer(MAX_FRAMES * (16 + MAX_ATTRACTORS * 32));
  private fieldData = new ArrayBuffer(MAX_FIELDS * 48);
  private nFields = 0;
  private attractorSlots: number[][] = [];

  private pipelines!: Record<string, GPUComputePipeline>;
  private groups = new Map<string, GPUBindGroup>();

  constructor(readonly device: GPUDevice, max = 131072) {
    this.max = max;
    const d = device;
    const S = GPUBufferUsage.STORAGE, CD = GPUBufferUsage.COPY_DST, CS = GPUBufferUsage.COPY_SRC, U = GPUBufferUsage.UNIFORM;
    const buf = (size: number, usage: number, label: string) => d.createBuffer({ size, usage, label });
    this.posm = buf(max * 16, S | CD | CS | GPUBufferUsage.VERTEX, 'posm');
    this.velu = buf(max * 16, S | CD | CS, 'velu');
    this.info = buf(max * 16, S | CD | CS, 'info');
    this.lookup = buf(max * 4 * 2, S | CD, 'lookup');
    this.sPos = buf(max * 16, S | CS, 'sPos');
    this.sVel = buf(max * 16, S, 'sVel');
    this.sAux = buf(max * 16, S, 'sAux');
    this.thermo = buf(max * 16, S | CS, 'thermo');
    this.cellCount = buf((TABLE_SIZE + 1) * 4, S | CD | CS, 'cellCount');
    this.cellKey = buf(max * 4, S, 'cellKey');
    this.grav = buf(max * 16, S | CD | CS, 'grav');
    this.dens = buf(max * 16, S | CD | CS, 'dens');
    this.nodes = buf((Math.ceil(max / GROUP) + Math.ceil(max / GROUP / SUPER)) * 32 + 64, S, 'nodes');
    this.blockSum = buf(1032 * 4, S, 'blockSum');
    this.materialsBuf = buf(this.materials.byteLength, S | CD, 'materials');
    this.framesBuf = buf(this.frames.byteLength, U | CD, 'frames');
    this.fieldsBuf = buf(this.fieldData.byteLength, U | CD, 'fields');
    this.impulseBuf = buf(this.fieldData.byteLength, U | CD, 'impulses');
    this.paramsBuf = buf(48, U | CD, 'params');
    this.impulseParamsBuf = buf(48, U | CD, 'impulseParams');
    this.statsBuf = buf(STATS_WORDS * 4, S | CD | CS, 'stats');
    this.slotBaseBuf = buf(16 * 16, U | CD, 'slotBase');
    this.tmpPos = buf(max * 16, S | CS | CD, 'tmpPos');
    this.tmpVel = buf(max * 16, S | CS | CD, 'tmpVel');
    this.tmpInfo = buf(max * 16, S | CS | CD, 'tmpInfo');
    for (let i = 0; i < 4; i++) this.statsRing.push({ buf: buf(STATS_WORDS * 4, GPUBufferUsage.MAP_READ | CD, 'statsRead'), busy: false });
    this.wakeBuf = buf(80, U | CD, 'wake');
    d.queue.writeBuffer(this.slotBaseBuf, 0, new Uint32Array(64).fill(0xffffffff));
  }

  async init(): Promise<void> {
    const d = this.device;
    const modules = {
      grid: d.createShaderModule({ code: GRID_WGSL, label: 'grid' }),
      sph: d.createShaderModule({ code: SPH_WGSL, label: 'sph' }),
      gravity: d.createShaderModule({ code: GRAVITY_WGSL, label: 'gravity' }),
      util: d.createShaderModule({ code: UTIL_WGSL, label: 'util' }),
    };
    for (const m of Object.values(modules)) {
      const info = await m.getCompilationInfo();
      for (const msg of info.messages) if (msg.type === 'error') throw new Error(`${m.label}: ${msg.lineNum}:${msg.linePos} ${msg.message}`);
    }
    const entries: [string, GPUShaderModule][] = [
      ['countKeys', modules.grid], ['scanCells', modules.grid], ['scanBlocks', modules.grid], ['scanTop', modules.grid],
      ['addBlocks', modules.grid], ['addCells', modules.grid], ['scatter', modules.grid],
      ['density', modules.sph], ['force', modules.sph], ['impulse', modules.sph],
      ['buildGroups', modules.gravity], ['buildSupers', modules.gravity], ['gravity', modules.gravity], ['resetMomentum', modules.gravity],
      ['compact', modules.util], ['buildLookup', modules.util], ['rigid', modules.util],
    ];
    const made = await Promise.all(
      entries.map(([name, module]) => d.createComputePipelineAsync({ label: name, layout: 'auto', compute: { module, entryPoint: name } })),
    );
    this.pipelines = Object.fromEntries(entries.map(([name], i) => [name, made[i]]));
    const bind = (name: string, map: BindingMap) => {
      this.groups.set(name, d.createBindGroup({
        label: name,
        layout: this.pipelines[name].getBindGroupLayout(0),
        entries: Object.entries(map).map(([b, buffer]) => ({ binding: Number(b), resource: { buffer } })),
      }));
    };
    const P = this.paramsBuf;
    bind('countKeys', { 0: P, 1: this.posm, 3: this.info, 8: this.cellCount, 9: this.cellKey });
    bind('scanCells', { 8: this.cellCount, 17: this.blockSum });
    bind('scanBlocks', { 17: this.blockSum });
    bind('scanTop', { 17: this.blockSum });
    bind('addBlocks', { 17: this.blockSum });
    bind('addCells', { 8: this.cellCount, 17: this.blockSum });
    bind('scatter', { 0: P, 1: this.posm, 2: this.velu, 3: this.info, 4: this.sPos, 5: this.sVel, 6: this.sAux, 8: this.cellCount, 9: this.cellKey });
    bind('density', { 0: P, 4: this.sPos, 5: this.sVel, 6: this.sAux, 7: this.thermo, 8: this.cellCount, 13: this.materialsBuf, 18: this.dens });
    bind('force', { 0: P, 1: this.posm, 2: this.velu, 4: this.sPos, 5: this.sVel, 6: this.sAux, 7: this.thermo, 8: this.cellCount, 11: this.grav, 13: this.materialsBuf, 14: this.framesBuf, 15: this.statsBuf, 16: this.fieldsBuf });
    bind('impulse', { 0: this.impulseParamsBuf, 1: this.posm, 2: this.velu, 3: this.info, 15: this.statsBuf, 16: this.impulseBuf });
    bind('buildGroups', { 0: P, 4: this.sPos, 6: this.sAux, 8: this.cellCount, 12: this.nodes });
    bind('buildSupers', { 0: P, 8: this.cellCount, 12: this.nodes });
    bind('gravity', { 0: P, 4: this.sPos, 6: this.sAux, 8: this.cellCount, 11: this.grav, 12: this.nodes, 15: this.statsBuf });
    bind('resetMomentum', { 15: this.statsBuf });
    bind('compact', { 0: P, 1: this.posm, 2: this.velu, 3: this.info, 15: this.statsBuf, 19: this.tmpPos, 20: this.tmpVel, 21: this.tmpInfo });
    bind('buildLookup', { 0: P, 1: this.posm, 3: this.info, 22: this.lookup, 23: this.slotBaseBuf });
    bind('rigid', { 1: this.posm, 2: this.velu, 3: this.info, 24: this.wakeBuf });
  }

  // ------------------------------------------------------------ setup

  setMaterial(id: number, m: Material): void {
    this.materials.set([m.b0, m.rho0, m.n, m.gamma, m.uMelt, m.uVap, 0, 0], id * 8);
    this.device.queue.writeBuffer(this.materialsBuf, id * 32, this.materials.buffer, id * 32, 32);
  }

  material(id: number): Material {
    const o = id * 8, v = this.materials;
    return { b0: v[o], rho0: v[o + 1], n: v[o + 2], gamma: v[o + 3], uMelt: v[o + 4], uVap: v[o + 5] };
  }

  /** Writes particles after the current ones; returns their first index. */
  append(posm: Float32Array, velu: Float32Array, info: Uint32Array): number {
    const n = posm.length / 4;
    if (this.count + n > this.max) throw new Error('particle capacity exceeded');
    const start = this.count;
    this.device.queue.writeBuffer(this.posm, start * 16, posm as Float32Array<ArrayBuffer>);
    this.device.queue.writeBuffer(this.velu, start * 16, velu as Float32Array<ArrayBuffer>);
    this.device.queue.writeBuffer(this.info, start * 16, info as Uint32Array<ArrayBuffer>);
    this.device.queue.writeBuffer(this.grav, start * 16, new Float32Array(n * 4));
    this.count += n;
    this.dirtyGravity = true;
    return start;
  }

  /** Writes particles at a given index (a free range owned by the caller). */
  put(start: number, posm: Float32Array, velu: Float32Array, info: Uint32Array): void {
    const n = posm.length / 4;
    if (start + n > this.max) throw new Error('particle capacity exceeded');
    this.device.queue.writeBuffer(this.posm, start * 16, posm as Float32Array<ArrayBuffer>);
    this.device.queue.writeBuffer(this.velu, start * 16, velu as Float32Array<ArrayBuffer>);
    this.device.queue.writeBuffer(this.info, start * 16, info as Uint32Array<ArrayBuffer>);
    this.device.queue.writeBuffer(this.grav, start * 16, new Float32Array(n * 4));
    const rest = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) rest[i * 4] = 1;
    this.device.queue.writeBuffer(this.dens, start * 16, rest);
    this.count = Math.max(this.count, start + n);
    this.dirtyGravity = true;
  }

  /** Marks a range as empty (dead particles are skipped by every pass). */
  erase(start: number, n: number): void {
    this.device.queue.writeBuffer(this.posm, start * 16, new Float32Array(n * 4));
    if (start + n >= this.count) this.count = start;
    this.dirtyGravity = true;
  }

  /** Returns a sleeping range to the simulation, moved rigidly (see the shader). */
  wake(start: number, count: number, group: number, q: number[], from: number[], to: number[], vel: number[], omega: number[], frame: number): void {
    this.device.queue.writeBuffer(this.wakeBuf, 0, new Float32Array([...q, from[0], from[1], from[2], start, to[0], to[1], to[2], count, vel[0], vel[1], vel[2], frame, omega[0], omega[1], omega[2], group]));
    const enc = this.device.createCommandEncoder();
    const pass = enc.beginComputePass();
    this.run(pass, 'rigid', Math.ceil(count / 64));
    pass.end();
    this.device.queue.submit([enc.finish()]);
    this.dirtyGravity = true;
  }

  clear(): void {
    const enc = this.device.createCommandEncoder();
    enc.clearBuffer(this.posm);
    enc.clearBuffer(this.velu);
    enc.clearBuffer(this.lookup);
    enc.clearBuffer(this.statsBuf);
    this.device.queue.submit([enc.finish()]);
    this.count = 0;
    this.maxV0 = 1;
    this.minV0 = 1;
  }

  setFrameAttractors(frame: number, list: Attractor[], slots: number[] = []): void {
    const stride = 16 + MAX_ATTRACTORS * 32;
    const u = new Uint32Array(this.frames, frame * stride, 4);
    const f = new Float32Array(this.frames, frame * stride + 16, MAX_ATTRACTORS * 8);
    u[0] = Math.min(list.length, MAX_ATTRACTORS);
    f.fill(0);
    list.slice(0, MAX_ATTRACTORS).forEach((a, i) => f.set([a.pos[0], a.pos[1], a.pos[2], a.radius, a.gm, a.kind, 0, 0], i * 8));
    this.attractorSlots[frame] = slots;
    this.device.queue.writeBuffer(this.framesBuf, frame * stride, this.frames, frame * stride, stride);
  }

  private packFields(list: SimField[]): number {
    const f = new Float32Array(this.fieldData);
    const u = new Uint32Array(this.fieldData);
    f.fill(0);
    const n = Math.min(list.length, MAX_FIELDS);
    for (let i = 0; i < n; i++) {
      const fl = list[i], o = i * 12;
      f.set([fl.pos[0], fl.pos[1], fl.pos[2], fl.radius], o);
      f.set([fl.dir?.[0] ?? 0, fl.dir?.[1] ?? 0, fl.dir?.[2] ?? 0, fl.strength ?? 0], o + 4);
      u[o + 8] = fl.kind;
      u[o + 9] = fl.frame;
      f[o + 10] = fl.extra ?? 0;
      f[o + 11] = fl.extra2 ?? 0;
    }
    return n;
  }

  /** Continuous fields applied during every following substep. */
  setFields(list: SimField[]): void {
    this.nFields = this.packFields(list);
    this.device.queue.writeBuffer(this.fieldsBuf, 0, this.fieldData);
  }

  private writeParams(target: GPUBuffer, o: StepOptions, nFields: number): void {
    const data = new ArrayBuffer(48);
    const u = new Uint32Array(data), f = new Float32Array(data);
    const h = 1.05 * Math.cbrt(this.maxV0);
    u[0] = this.count;
    f[1] = o.dt;
    f[2] = 1 / (2 * h * 1.001);
    f[3] = G;
    f[4] = o.gDial ?? 1;
    // Cells are sized for the largest particles, so where much finer matter
    // shares the grid (a small world meeting a giant) a cell holds far more of
    // it. A cut-off neighbour list would push unevenly and boil the small body.
    u[5] = Math.min(2048, Math.max(96, Math.round((48 * this.maxV0) / Math.max(this.minV0, 1))));
    u[6] = nFields;
    f[7] = o.damping ?? 1;
    f[8] = this.massUnit;
    u[9] = Math.ceil(this.count / GROUP) * 2;
    f[10] = o.cooling ?? 1;
    u[11] = Math.ceil(this.count / GROUP);
    this.device.queue.writeBuffer(target, 0, data);
  }

  /** One-shot fields (blasts, cuts, annihilation, re-basing), applied immediately. */
  applyImpulses(list: SimField[]): void {
    if (!this.count || !list.length) return;
    const n = this.packFields(list);
    this.device.queue.writeBuffer(this.impulseBuf, 0, this.fieldData);
    this.writeParams(this.impulseParamsBuf, { dt: 0, substeps: 1 }, n);
    const enc = this.device.createCommandEncoder();
    const pass = enc.beginComputePass();
    this.run(pass, 'impulse', Math.ceil(this.count / 64));
    pass.end();
    this.device.queue.submit([enc.finish()]);
  }

  private run(pass: GPUComputePassEncoder, name: string, x: number): void {
    if (x <= 0) return;
    pass.setPipeline(this.pipelines[name]);
    pass.setBindGroup(0, this.groups.get(name)!);
    pass.dispatchWorkgroups(x);
  }

  private encodeGrid(enc: GPUCommandEncoder, desc?: GPUComputePassDescriptor): GPUComputePassEncoder {
    enc.clearBuffer(this.cellCount);
    const pass = enc.beginComputePass(desc);
    const n = Math.ceil(this.count / 64);
    this.run(pass, 'countKeys', n);
    this.run(pass, 'scanCells', TABLE_SIZE / 256);
    this.run(pass, 'scanBlocks', 4);
    this.run(pass, 'scanTop', 1);
    this.run(pass, 'addBlocks', 4);
    this.run(pass, 'addCells', TABLE_SIZE / 256);
    this.run(pass, 'scatter', n);
    return pass;
  }

  /** Encode `substeps` steps of length dt; `timer` receives start and end times. */
  step(enc: GPUCommandEncoder, o: StepOptions, timer?: GPUQuerySet): void {
    if (!this.count) return;
    this.writeParams(this.paramsBuf, o, this.nFields);
    const n = Math.ceil(this.count / 64);
    const groups = Math.ceil(this.count / GROUP);
    const every = o.gravityEvery ?? 2;
    for (let s = 0; s < o.substeps; s++) {
      const first = s === 0, last = s === o.substeps - 1;
      const writes: GPUComputePassTimestampWrites | undefined = timer && (first || last)
        ? { querySet: timer, ...(first ? { beginningOfPassWriteIndex: 0 } : {}), ...(last ? { endOfPassWriteIndex: 1 } : {}) }
        : undefined;
      const pass = this.encodeGrid(enc, writes ? { timestampWrites: writes } : undefined);
      if (this.dirtyGravity || this.stepCounter % every === 0) {
        this.run(pass, 'buildGroups', Math.ceil(groups / 64));
        this.run(pass, 'buildSupers', Math.ceil(Math.ceil(groups / SUPER) / 64));
        this.run(pass, 'resetMomentum', 1);
        this.run(pass, 'gravity', n);
        this.dirtyGravity = false;
      }
      this.run(pass, 'density', n);
      this.run(pass, 'force', n);
      pass.end();
      this.stepCounter++;
    }
  }

  /** Rebuild template-index -> particle-index tables for the slots in `bases`. */
  encodeLookup(enc: GPUCommandEncoder): void {
    if (!this.count) return;
    enc.clearBuffer(this.lookup);
    this.writeParams(this.paramsBuf, { dt: 0, substeps: 1 }, 0);
    const pass = enc.beginComputePass();
    this.run(pass, 'buildLookup', Math.ceil(this.count / 64));
    pass.end();
  }

  setSlotBases(bases: Uint32Array): void {
    this.device.queue.writeBuffer(this.slotBaseBuf, 0, bases as Uint32Array<ArrayBuffer>);
  }

  /** Move living particles to the front of the buffers. `live` is the expected count. */
  compact(): void {
    if (!this.count) return;
    this.writeParams(this.paramsBuf, { dt: 0, substeps: 1 }, 0);
    const enc = this.device.createCommandEncoder();
    enc.clearBuffer(this.statsBuf, 4, 4);
    enc.clearBuffer(this.tmpPos, 0, this.count * 16);
    enc.clearBuffer(this.tmpVel, 0, this.count * 16);
    enc.clearBuffer(this.tmpInfo, 0, this.count * 16);
    const pass = enc.beginComputePass();
    this.run(pass, 'compact', Math.ceil(this.count / 64));
    pass.end();
    enc.copyBufferToBuffer(this.tmpPos, 0, this.posm, 0, this.count * 16);
    enc.copyBufferToBuffer(this.tmpVel, 0, this.velu, 0, this.count * 16);
    enc.copyBufferToBuffer(this.tmpInfo, 0, this.info, 0, this.count * 16);
    this.device.queue.submit([enc.finish()]);
    this.dirtyGravity = true;
  }

  // ------------------------------------------------------------ readback

  /** Copy per-frame statistics out; resolves a few frames later (or null if busy). */
  readStats(): Promise<FrameStats | null> {
    const slot = this.statsRing.find((s) => !s.busy);
    if (!slot) return Promise.resolve(null);
    slot.busy = true;
    const enc = this.device.createCommandEncoder();
    enc.copyBufferToBuffer(this.statsBuf, 0, slot.buf, 0, STATS_WORDS * 4);
    // clear the per-frame records but keep the momentum sums used by the next steps
    enc.clearBuffer(this.statsBuf, 0, 12);
    enc.clearBuffer(this.statsBuf, 24 * 4);
    this.device.queue.submit([enc.finish()]);
    const massUnit = this.massUnit;
    const slots = this.attractorSlots.map((s) => s.slice());
    return slot.buf.mapAsync(GPUMapMode.READ).then(
      () => {
        const u = new Uint32Array(slot.buf.getMappedRange().slice(0));
        slot.buf.unmap();
        slot.busy = false;
        const i = new Int32Array(u.buffer);
        const stats: FrameStats = { maxSignalSpeed: u[0], annihilatedUnits: u[2] * massUnit, absorbed: [] };
        for (let f = 0; f < MAX_FRAMES; f++) {
          for (let k = 0; k < MAX_ATTRACTORS; k++) {
            const o = 24 + (f * MAX_ATTRACTORS + k) * 8;
            if (!u[o]) continue;
            const units = u[o];
            stats.absorbed.push({
              frame: f,
              slot: slots[f]?.[k] ?? -1,
              mass: units * massUnit,
              momentum: [i[o + 1] * 100 * massUnit, i[o + 2] * 100 * massUnit, i[o + 3] * 100 * massUnit],
              direction: [i[o + 4] / units, i[o + 5] / units, i[o + 6] / units],
            });
          }
        }
        return stats;
      },
      () => {
        slot.busy = false;
        return null;
      },
    );
  }

  /** Read particle state back to the CPU. */
  async readParticles(): Promise<ParticleSnapshot> {
    const count = this.count;
    const size = Math.max(16, count * 16);
    const staging = this.device.createBuffer({ size: size * 3, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
    const enc = this.device.createCommandEncoder();
    enc.copyBufferToBuffer(this.posm, 0, staging, 0, size);
    enc.copyBufferToBuffer(this.velu, 0, staging, size, size);
    enc.copyBufferToBuffer(this.info, 0, staging, size * 2, size);
    this.device.queue.submit([enc.finish()]);
    await staging.mapAsync(GPUMapMode.READ);
    const data = staging.getMappedRange().slice(0);
    staging.destroy();
    return {
      count,
      posm: new Float32Array(data, 0, count * 4),
      velu: new Float32Array(data, size, count * 4),
      info: new Uint32Array(data, size * 2, count * 4),
    };
  }

  /** Overwrite particle state (used after CPU-side edits such as removal). */
  writeRange(start: number, posm?: Float32Array, velu?: Float32Array, info?: Uint32Array): void {
    if (posm) this.device.queue.writeBuffer(this.posm, start * 16, posm as Float32Array<ArrayBuffer>);
    if (velu) this.device.queue.writeBuffer(this.velu, start * 16, velu as Float32Array<ArrayBuffer>);
    if (info) this.device.queue.writeBuffer(this.info, start * 16, info as Uint32Array<ArrayBuffer>);
    this.dirtyGravity = true;
  }

  destroy(): void {
    for (const v of Object.values(this)) if (v instanceof GPUBuffer) v.destroy();
    for (const s of this.statsRing) s.buf.destroy();
  }
}

export { FIELD };
