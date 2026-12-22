// GPU matter solver: owns the particle buffers and records the simulation passes.
import { BU, type Gpu, GpuTimer, Kernel, Readback, storage, uniform } from '../gpu/kit.ts';
import * as S from './wgsl.ts';
import { G } from './materials.ts';

export interface DomainDef {
  /** particle slot range, multiples of ROOT */
  start: number;
  end: number;
  center: [number, number, number];
  scale: number;
  acc: [number, number, number];
  ext: ExtDef[];
}
export interface ExtDef {
  pos: ArrayLike<number>;
  vel: ArrayLike<number>;
  acc: ArrayLike<number>;
  gm: number;
  radius: number;
  /** fixed-point scale for swallowed mass; 0 = never swallows */
  kind: number;
}
export interface SlotDef {
  center: ArrayLike<number>;
  vel: ArrayLike<number>;
  omega: ArrayLike<number>;
  qHold: ArrayLike<number>;
  radius: number;
  fresh: boolean;
  /** first name of the particles that belong to this slot */
  base: number;
}

export interface StepParams {
  /** time to advance this frame, ks */
  advance: number;
  /** longest substep to try; the GPU shortens it whenever the fastest signal demands it */
  dt: number;
  steps: number;
  gravity: number; // 1 = normal
  /** strength of the elastic bonds of intact matter, 1 = nominal */
  bond: number;
  damp: number;
  cool: number;
  alpha: number;
  beta: number;
  solidVisc: number;
  /** opening parameter against the rms radius of a node */
  theta: number;
  /** substeps per tree walk, and the neighbour-list margin that makes this safe */
  walkEvery: number;
  skin: number;
}

export const DEFAULT_STEP: StepParams = {
  advance: 0, dt: 0.012, steps: 4, gravity: 1, bond: 1, damp: 0, cool: 0.02, alpha: 1.0, beta: 2.0, solidVisc: 0.35, theta: 0.78, walkEvery: 4, skin: 0.22,
};

export interface RootDiag {
  mass: number; x: number; y: number; z: number;
  px: number; py: number; pz: number;
  rate: number; // sound crossing rate of a kernel, 1/ks
  ke: number; heat: number; count: number;
  closing: number; // fastest approach between nearby particles, kernels per ks
}

const WORLD_BYTES = S.MAX_DOMAINS * 48 + S.MAX_ROOTS * 4 + S.MAX_EXT * 48 + S.MAX_SLOTS * 64;
const MAX_STEPS = 64;

export class MatterSolver {
  readonly capacity: number;
  readonly device: GPUDevice;
  n = 0;
  frame = 0;
  // stable-id state
  idPos: GPUBuffer; idVel: GPUBuffer; idMat: GPUBuffer; idHold: GPUBuffer; idSurf: GPUBuffer;
  // sorted working set
  sPos: GPUBuffer; sVel: GPUBuffer; sMat: GPUBuffer; sHold: GPUBuffer; sRho: GPUBuffer; sNrm: GPUBuffer; sAcc: GPUBuffer; sFar: GPUBuffer; sRef: GPUBuffer; /** reference position in the calm body + identity */ idRef: GPUBuffer; /** names of three companions, for loose particles */ idKin: GPUBuffer;
  nbr: GPUBuffer; react: GPUBuffer; nodes: GPUBuffer; world: GPUBuffer; absorb: GPUBuffer; diag: GPUBuffer;
  order: GPUBuffer; // sorted slot -> id
  private keysA: GPUBuffer; private keysB: GPUBuffer; private valsB: GPUBuffer;
  private hist: GPUBuffer; private sums: GPUBuffer; private axisHist: GPUBuffer; private cdf: GPUBuffer;
  private params: GPUBuffer; private radixU: GPUBuffer[] = [];
  k: Record<string, Kernel> = {};
  g: Record<string, GPUBindGroup> = {};
  private paramData = new ArrayBuffer(512);
  private worldData = new ArrayBuffer(WORLD_BYTES);
  private diagRead: Readback;
  private absorbRead: Readback;
  private clockRead: Readback;
  private domains = 1;
  /** substeps taken since the last tree walk; the order of the particles stays as it is until the next one */
  private sinceWalk = 1e9;
  timer: GpuTimer;

  constructor(readonly gpu: Gpu, capacity = 131072) {
    const d = (this.device = gpu.device);
    this.capacity = Math.min(262144, Math.ceil(capacity / S.ROOT) * S.ROOT);
    const N = this.capacity;
    const v4 = (name: string) => storage(d, name, N * 16);
    this.idPos = v4('idPos'); this.idVel = v4('idVel'); this.idMat = v4('idMat'); this.idHold = v4('idHold'); this.idSurf = v4('idSurf');
    this.sPos = v4('sPos'); this.sVel = v4('sVel'); this.sMat = v4('sMat'); this.sHold = v4('sHold');
    this.sRho = v4('sRho'); this.sNrm = v4('sNrm'); this.sAcc = v4('sAcc'); this.sFar = storage(d, 'sFar', N * 32); this.sRef = v4('sRef'); this.idRef = v4('idRef'); this.idKin = v4('idKin');
    this.nbr = storage(d, 'nbr', N * S.NBR_CAP * 4);
    this.react = storage(d, 'react', N * 16 + 64);
    this.nodes = storage(d, 'nodes', (N / S.LEAF) * 1.34 * 64 + 256);
    this.world = storage(d, 'world', WORLD_BYTES);
    this.absorb = storage(d, 'absorb', S.MAX_EXT * 32);
    this.diag = storage(d, 'diag', S.MAX_ROOTS * 48);
    this.keysA = storage(d, 'keysA', N * 4); this.keysB = storage(d, 'keysB', N * 4);
    this.order = storage(d, 'order', N * 4); this.valsB = storage(d, 'valsB', N * 4);
    this.hist = storage(d, 'hist', N * 4); this.sums = storage(d, 'sums', 4096);
    this.axisHist = storage(d, 'axisHist', S.MAX_DOMAINS * 768 * 4);
    this.cdf = storage(d, 'cdf', S.MAX_DOMAINS * 771 * 4);
    this.params = uniform(d, 'params', this.paramData.byteLength);
    for (let i = 0; i < 4; i++) this.radixU.push(uniform(d, `radix${i}`, 16));
    this.diagRead = new Readback(d, 'diag', S.MAX_ROOTS * 48, 4);
    this.absorbRead = new Readback(d, 'absorb', S.MAX_EXT * 32, 4);
    this.clockRead = new Readback(d, 'clock', 32, 4);
    this.timer = new GpuTimer(d, gpu.hasTimestamps, 128);
  }

  async compile(progress?: (done: number, total: number) => void) {
    const d = this.device, c = { LEAVES: this.capacity / S.LEAF };
    const mk = (name: string, code: string, binds: any[], constants?: Record<string, number>) => {
      this.k[name] = new Kernel(d, name, code, 'main', binds, constants);
    };
    mk('hist', S.HIST, ['ud', 'r', 'r', 'w'], undefined);
    mk('cdf', S.CDF, ['w', 'w']);
    mk('keys', S.KEYS, ['ud', 'r', 'r', 'r', 'w', 'w']);
    mk('rhist', S.RADIX_HIST, ['u', 'r', 'w']);
    mk('sblock', S.SCAN_BLOCK, ['u', 'r', 'w']);
    mk('stop', S.SCAN_TOP, ['u', 'w']);
    mk('sdown', S.SCAN_DOWN, ['u', 'w', 'r']);
    mk('rscat', S.RADIX_SCATTER, ['u', 'r', 'r', 'r', 'w', 'w']);
    mk('gather', S.GATHER, ['ud', 'r', 'r', 'r', 'r', 'r', 'w', 'w', 'w', 'w']);
    mk('scatter', S.SCATTER, ['ud', 'r', 'r', 'r', 'r', 'r', 'w', 'w', 'w', 'w']);
    mk('scatter2', S.SCATTER2, ['ud', 'r', 'r', 'w']);
    mk('kin', S.KIN, ['ud', 'r', 'r', 'r', 'r', 'r', 'r', 'w']);
    mk('refit', S.REFIT, ['ud', 'r', 'r', 'w'], c);
    mk('gather2', S.GATHER2, ['ud', 'r', 'r', 'r', 'r', 'r', 'w', 'w', 'w']);
    mk('walk', S.WALK, ['ud', 'r', 'r', 'r', 'r', 'r', 'w', 'w'], c);
    mk('density', S.DENSITY, ['ud', 'r', 'r', 'r', 'r', 'r', 'r', 'w']);
    mk('force', S.FORCE, ['ud', 'r', 'r', 'r', 'r', 'r', 'r', 'w', 'w', 'w', 'r'], c);
    mk('clock', S.CLOCK, ['ud', 'w'], c);
    mk('mark', S.CLOCK_MARK, ['ud', 'w'], c);
    mk('finish', S.CLOCK_END, ['ud', 'w'], c);
    mk('integrate', S.INTEGRATE, ['ud', 'w', 'w', 'w', 'w', 'r', 'r', 'r', 'r', 'w', 'w'], c);
    mk('calib', S.CALIBRATE, ['ud', 'r', 'r', 'r', 'r', 'w', 'r']);
    mk('diag', S.DIAG, ['ud', 'r', 'r', 'r', 'r', 'r', 'w']);
    const all = Object.values(this.k);
    let done = 0;
    await Promise.all(all.map((k) => k.compile().then(() => progress?.(++done, all.length))));
    this.makeBindGroups();
  }

  private makeBindGroups() {
    const p = { buffer: this.params, size: 256 };
    const k = this.k, g = this.g;
    g.hist = k.hist.bind(p, this.idPos, this.world, this.axisHist);
    g.cdf = k.cdf.bind(this.axisHist, this.cdf);
    g.keys = k.keys.bind(p, this.idPos, this.world, this.cdf, this.keysA, this.order);
    for (let i = 0; i < 4; i++) {
      const u = this.radixU[i];
      const [ki, vi, ko, vo] = i % 2 === 0 ? [this.keysA, this.order, this.keysB, this.valsB] : [this.keysB, this.valsB, this.keysA, this.order];
      g[`rhist${i}`] = k.rhist.bind(u, ki, this.hist);
      g[`sblock${i}`] = k.sblock.bind(u, this.hist, this.sums);
      g[`stop${i}`] = k.stop.bind(u, this.sums);
      g[`sdown${i}`] = k.sdown.bind(u, this.hist, this.sums);
      g[`rscat${i}`] = k.rscat.bind(u, ki, vi, this.hist, ko, vo);
    }
    g.gather = k.gather.bind(p, this.order, this.idPos, this.idVel, this.idMat, this.idHold, this.sPos, this.sVel, this.sMat, this.sHold);
    g.scatter = k.scatter.bind(p, this.order, this.sPos, this.sVel, this.sMat, this.sHold, this.idPos, this.idVel, this.idMat, this.idHold);
    g.scatter2 = k.scatter2.bind(p, this.order, this.sNrm, this.idSurf);
    g.kin = k.kin.bind(p, this.order, this.sPos, this.sNrm, this.sRef, this.nbr, this.world, this.idKin);
    g.refit = k.refit.bind(p, this.sPos, this.sVel, this.nodes);
    g.gather2 = k.gather2.bind(p, this.order, this.idSurf, this.idRef, this.sMat, this.sHold, this.sFar, this.sRef, this.sVel);
    g.walk = k.walk.bind(p, this.sPos, this.sVel, this.sMat, this.nodes, this.world, this.nbr, this.sFar);
    g.density = k.density.bind(p, this.sPos, this.sVel, this.sMat, this.sHold, this.nbr, this.sFar, this.sRho);
    g.force = k.force.bind(p, this.sPos, this.sVel, this.sMat, this.sRho, this.nbr, this.world, this.sNrm, this.sAcc, this.react, this.sRef);
    g.clock = k.clock.bind(p, this.react);
    g.mark = k.mark.bind(p, this.react);
    g.integrate = k.integrate.bind(p, this.sPos, this.sVel, this.sMat, this.sHold, this.sAcc, this.sFar, this.sRho, this.world, this.absorb, this.react);
    g.calib = k.calib.bind(p, this.sPos, this.sMat, this.sRho, this.world, this.sHold, this.sVel);
    g.diag = k.diag.bind(p, this.sPos, this.sVel, this.sMat, this.sRho, this.sFar, this.diag);
  }

  setWorld(domains: DomainDef[], slots: (SlotDef | undefined)[]) {
    const f = new Float32Array(this.worldData), u = new Uint32Array(this.worldData);
    f.fill(0);
    this.domains = Math.max(1, domains.length);
    const oRoot = (S.MAX_DOMAINS * 48) / 4, oExt = oRoot + S.MAX_ROOTS, oSlot = oExt + S.MAX_EXT * 12;
    let ext = 0;
    domains.forEach((d, di) => {
      const o = di * 12;
      u[o] = d.start / S.LEAF; u[o + 1] = d.end / S.LEAF; u[o + 2] = ext;
      for (const e of d.ext) {
        if (ext >= S.MAX_EXT) break;
        const q = oExt + ext * 12;
        f[q] = e.pos[0]; f[q + 1] = e.pos[1]; f[q + 2] = e.pos[2]; f[q + 3] = e.gm;
        f[q + 4] = e.vel[0]; f[q + 5] = e.vel[1]; f[q + 6] = e.vel[2]; f[q + 7] = e.radius;
        f[q + 8] = e.acc[0]; f[q + 9] = e.acc[1]; f[q + 10] = e.acc[2]; f[q + 11] = e.kind;
        ext++;
      }
      u[o + 3] = ext;
      f.set(d.center, o + 4); f[o + 7] = d.scale; f.set(d.acc, o + 8);
      for (let r = d.start / S.ROOT; r < d.end / S.ROOT; r++) u[oRoot + r] = di;
    });
    slots.forEach((s, si) => {
      if (!s) return;
      const o = oSlot + si * 16;
      f[o] = s.center[0]; f[o + 1] = s.center[1]; f[o + 2] = s.center[2]; f[o + 3] = s.fresh ? 1 : 0;
      f[o + 4] = s.vel[0]; f[o + 5] = s.vel[1]; f[o + 6] = s.vel[2]; f[o + 7] = s.radius;
      f[o + 8] = s.omega[0]; f[o + 9] = s.omega[1]; f[o + 10] = s.omega[2]; u[o + 11] = s.base;
      f[o + 12] = s.qHold[0]; f[o + 13] = s.qHold[1]; f[o + 14] = s.qHold[2]; f[o + 15] = s.qHold[3];
    });
    this.device.queue.writeBuffer(this.world, 0, this.worldData);
  }

  /** Records one frame of simulation. `calibrate` measures the hold of fresh bodies before the first substep. */
  encode(enc: GPUCommandEncoder, sp: StepParams, calibrate = false, resort = true) {
    if (this.n === 0) return; if (resort || calibrate) this.sinceWalk = 1e9;
    const n = this.n, q = this.device.queue;
    const steps = Math.min(sp.steps, MAX_STEPS);
    const roots = n / S.ROOT;
    for (let s = 0; s < 2; s++) {
      const f = new Float32Array(this.paramData, s * 256, 16), u = new Uint32Array(this.paramData, s * 256, 16);
      u[0] = n; u[1] = n / S.LEAF; u[2] = roots; u[3] = s === 0 ? 1 : 0;
      f[4] = sp.dt; f[5] = sp.advance; f[6] = G * sp.gravity; f[7] = 1 / (sp.theta * sp.theta);
      f[8] = sp.alpha; f[9] = sp.beta; f[10] = sp.solidVisc; f[11] = sp.bond;
      f[12] = sp.cool; f[13] = sp.damp; u[14] = this.frame; f[15] = sp.skin;
    }
    q.writeBuffer(this.params, 0, this.paramData, 0, 512);
    const tiles = Math.ceil(n / 256);
    for (let i = 0; i < 4; i++) q.writeBuffer(this.radixU[i], 0, new Uint32Array([n, tiles, i * 8, 0]));

    const run = (pass: GPUComputePassEncoder, name: string, x: number, group = name, offset?: number) => {
      pass.setPipeline(this.k[name].pipeline);
      pass.setBindGroup(0, this.g[group], offset === undefined ? undefined : [offset]);
      pass.dispatchWorkgroups(x);
    };
    const pass = (name: string) => enc.beginComputePass({ label: name, timestampWrites: this.timer.scope(name) });

    const sort = () => { p = pass('sort');
    run(p, 'hist', tiles, 'hist', 0);
    run(p, 'cdf', this.domains * 3);
    run(p, 'keys', tiles, 'keys', 0);
    for (let i = 0; i < 4; i++) {
      run(p, 'rhist', tiles, `rhist${i}`);
      run(p, 'sblock', tiles, `sblock${i}`);
      run(p, 'stop', 1, `stop${i}`);
      run(p, 'sdown', tiles, `sdown${i}`);
      run(p, 'rscat', tiles, `rscat${i}`);
    }
    run(p, 'gather', tiles, 'gather', 0);
    run(p, 'gather2', tiles, 'gather2', 0);
    p.end(); };
    let p: GPUComputePassEncoder;

    const wg64 = Math.ceil(n / 64);
    // params block 0 marks the frame start, block 1 is used by everything that follows
    const every = Math.max(1, Math.floor(sp.walkEvery)), U = 256;
    const evaluate = (walk: boolean) => {
      if (walk) {
        p = pass('walk'); run(p, 'mark', 1, 'mark', U); run(p, 'refit', roots, 'refit', U); run(p, 'walk', wg64, 'walk', U); p.end();
      }
      p = pass('density'); run(p, 'density', wg64, 'density', U); p.end();
      p = pass('forces'); run(p, 'force', wg64, 'force', U); p.end();
    };
    p = pass('integrate'); run(p, 'mark', 1, 'mark', 0); p.end();
    if (this.sinceWalk >= every) sort();
    if (calibrate) {
      evaluate(true);
      p = pass('calibrate'); run(p, 'calib', tiles, 'calib', U); p.end();
    }
    for (let s = 0; s < steps; s++) {
      const walk = this.sinceWalk >= every; if (walk) this.sinceWalk = 0; this.sinceWalk++;
      evaluate(walk);
      p = pass('integrate'); run(p, 'clock', 1, 'clock', U); run(p, 'integrate', tiles, 'integrate', U); p.end();
    }
    p = pass('integrate'); run(p, 'finish', 1, 'mark', U); p.end();
    p = pass('output');
    run(p, 'diag', roots, 'diag', 0);
    run(p, 'scatter', tiles, 'scatter', 0);
    run(p, 'scatter2', tiles, 'scatter2', 0);
    if (steps > 0 || calibrate) run(p, 'kin', tiles, 'kin', 0);
    p.end();
    this.frame++;
  }

  /** Queue diagnostics; returns callbacks to run after submit. */
  readDiag(enc: GPUCommandEncoder, cb: (roots: RootDiag[]) => void): () => void {
    const roots = this.n / S.ROOT;
    if (!roots) return () => {};
    const get = this.diagRead.copy(enc, this.diag, 0, roots * 48);
    if (!get) return () => {};
    return () => get((data) => {
      const f = new Float32Array(data), out: RootDiag[] = [];
      for (let i = 0; i < roots; i++) {
        const o = i * 12;
        out.push({ x: f[o], y: f[o + 1], z: f[o + 2], mass: f[o + 3], px: f[o + 4], py: f[o + 5], pz: f[o + 6], rate: f[o + 7], ke: f[o + 8], heat: f[o + 9], count: f[o + 10], closing: f[o + 11] });
      }
      cb(out);
    });
  }

  /** What the clock really did in the frame just recorded: time advanced and substeps taken. */
  readClock(enc: GPUCommandEncoder, cb: (c: { time: number; steps: number; limit: number }) => void): (() => void) | null {
    const get = this.clockRead.copy(enc, this.react, this.capacity * 16, 32);
    if (!get) return null;
    return () => get((data) => { const f = new Float32Array(data); cb({ time: f[1], steps: f[3], limit: f[5] }); });
  }

  /** What stars and black holes swallowed since the last read: eight numbers per whole body, in the order of setWorld. */
  readAbsorb(enc: GPUCommandEncoder, cb: (a: Int32Array) => void): (() => void) | null {
    const get = this.absorbRead.copy(enc, this.absorb); if (!get) return null; enc.clearBuffer(this.absorb); return () => get((d) => cb(new Int32Array(d)));
  }

  /** One-off full read of the particle state (tests, body recognition). */
  async snapshot(): Promise<{ pos: Float32Array; vel: Float32Array; mat: Uint32Array; hold: Float32Array; surf: Float32Array }> {
    const bytes = this.n * 16;
    const srcs = [this.idPos, this.idVel, this.idMat, this.idHold, this.idSurf];
    const rb = this.device.createBuffer({ size: Math.max(16, bytes * srcs.length), usage: BU.MAP_READ | BU.COPY_DST });
    const enc = this.device.createCommandEncoder();
    srcs.forEach((s, i) => enc.copyBufferToBuffer(s, 0, rb, i * bytes, bytes));
    this.device.queue.submit([enc.finish()]);
    await rb.mapAsync(GPUMapMode.READ);
    const all = rb.getMappedRange().slice(0);
    rb.destroy();
    return {
      pos: new Float32Array(all, 0, this.n * 4), vel: new Float32Array(all, bytes, this.n * 4),
      mat: new Uint32Array(all, bytes * 2, this.n * 4), hold: new Float32Array(all, bytes * 3, this.n * 4),
      surf: new Float32Array(all, bytes * 4, this.n * 4),
    };
  }
}
