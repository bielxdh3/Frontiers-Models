// Thin, explicit layer over WebGPU: device creation, buffers, compute kernels, timing.

export class GpuUnavailable extends Error {}

export interface Gpu {
  adapter: GPUAdapter;
  device: GPUDevice;
  info: GPUAdapterInfo;
  hasBC: boolean;
  hasTimestamps: boolean;
  hasF32Filter: boolean;
}

export async function openGpu(): Promise<Gpu> {
  if (!('gpu' in navigator) || !navigator.gpu) throw new GpuUnavailable('no-api');
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new GpuUnavailable('no-adapter');

  const wanted: GPUFeatureName[] = ['timestamp-query', 'texture-compression-bc', 'float32-filterable'];
  const requiredFeatures = wanted.filter((f) => adapter.features.has(f));
  const L = adapter.limits;
  if (L.maxStorageBuffersPerShaderStage < 10) throw new GpuUnavailable('limits');

  const device = await adapter.requestDevice({
    label: 'orbitarium',
    requiredFeatures,
    requiredLimits: {
      maxStorageBuffersPerShaderStage: Math.min(L.maxStorageBuffersPerShaderStage, 16),
      maxStorageBufferBindingSize: Math.min(L.maxStorageBufferBindingSize, 1 << 30),
      maxBufferSize: Math.min(L.maxBufferSize, 1 << 30),
      maxTextureDimension2D: Math.min(L.maxTextureDimension2D, 16384),
      maxColorAttachmentBytesPerSample: Math.min(L.maxColorAttachmentBytesPerSample, 64),
      maxComputeWorkgroupStorageSize: Math.min(L.maxComputeWorkgroupStorageSize, 32768),
      maxComputeInvocationsPerWorkgroup: 256,
      maxComputeWorkgroupSizeX: 256,
    },
  });
  return {
    adapter,
    device,
    info: adapter.info,
    hasBC: device.features.has('texture-compression-bc'),
    hasTimestamps: device.features.has('timestamp-query'),
    hasF32Filter: device.features.has('float32-filterable'),
  };
}

export const BU = {
  STORAGE: 0x80,
  UNIFORM: 0x40,
  COPY_SRC: 0x4,
  COPY_DST: 0x8,
  INDIRECT: 0x100,
  MAP_READ: 0x1,
  VERTEX: 0x20,
  INDEX: 0x10,
} as const;

/** Binding kinds used in compact layout strings. */
export type Bind = 'u' | 'ud' | 'r' | 'w';

export class Kernel {
  pipeline!: GPUComputePipeline;
  readonly layout: GPUBindGroupLayout;
  constructor(
    readonly device: GPUDevice,
    readonly label: string,
    readonly code: string,
    readonly entry: string,
    readonly binds: Bind[],
    readonly constants?: Record<string, number>,
  ) {
    this.layout = device.createBindGroupLayout({
      label,
      entries: binds.map((b, binding) => ({
        binding,
        visibility: GPUShaderStage.COMPUTE,
        buffer: {
          type: b === 'r' ? 'read-only-storage' : b === 'w' ? 'storage' : 'uniform',
          hasDynamicOffset: b === 'ud',
        } as GPUBufferBindingLayout,
      })),
    });
  }

  async compile(): Promise<this> {
    const module = this.device.createShaderModule({ label: this.label, code: this.code });
    this.pipeline = await this.device.createComputePipelineAsync({
      label: this.label,
      layout: this.device.createPipelineLayout({ bindGroupLayouts: [this.layout] }),
      compute: { module, entryPoint: this.entry, constants: this.constants },
    });
    return this;
  }

  bind(...bufs: (GPUBuffer | GPUBufferBinding)[]): GPUBindGroup {
    if (bufs.length !== this.binds.length) throw new Error(`${this.label}: expected ${this.binds.length} buffers, got ${bufs.length}`);
    return this.device.createBindGroup({
      label: this.label,
      layout: this.layout,
      entries: bufs.map((b, binding) => ({ binding, resource: 'buffer' in b ? b : { buffer: b } })),
    });
  }
}

export function storage(device: GPUDevice, label: string, bytes: number, extra = 0): GPUBuffer {
  return device.createBuffer({
    label,
    size: Math.max(16, Math.ceil(bytes / 16) * 16),
    usage: BU.STORAGE | BU.COPY_DST | BU.COPY_SRC | extra,
  });
}

export function uniform(device: GPUDevice, label: string, bytes: number): GPUBuffer {
  return device.createBuffer({ label, size: Math.ceil(bytes / 256) * 256, usage: BU.UNIFORM | BU.COPY_DST });
}

/** Reads a buffer range back without ever stalling the frame: requests are dropped while all slots are busy. */
export class Readback {
  private slots: { buf: GPUBuffer; busy: boolean }[] = [];
  constructor(private device: GPUDevice, label: string, private bytes: number, count = 3) {
    for (let i = 0; i < count; i++) {
      this.slots.push({ buf: device.createBuffer({ label: `${label}-read${i}`, size: bytes, usage: BU.MAP_READ | BU.COPY_DST }), busy: false });
    }
  }
  /** Records the copy; call the returned function after submit to get the data. */
  copy(enc: GPUCommandEncoder, src: GPUBuffer, srcOffset = 0, bytes = this.bytes): ((cb: (data: ArrayBuffer) => void) => void) | null {
    const slot = this.slots.find((s) => !s.busy);
    if (!slot) return null;
    slot.busy = true;
    enc.copyBufferToBuffer(src, srcOffset, slot.buf, 0, bytes);
    return (cb) => {
      slot.buf.mapAsync(GPUMapMode.READ, 0, bytes).then(
        () => {
          const data = slot.buf.getMappedRange(0, bytes).slice(0);
          slot.buf.unmap();
          slot.busy = false;
          cb(data);
        },
        () => { slot.busy = false; },
      );
    };
  }
  destroy() { for (const s of this.slots) s.buf.destroy(); }
}

/** GPU pass timing, averaged. Silently inert when the feature is missing. */
export class GpuTimer {
  private set?: GPUQuerySet;
  private resolve?: GPUBuffer;
  private rb?: Readback;
  private names: string[] = [];
  private next = 0;
  ms = new Map<string, number>();
  constructor(private device: GPUDevice, enabled: boolean, private max = 64) {
    if (!enabled) return;
    this.set = device.createQuerySet({ type: 'timestamp', count: max * 2 });
    this.resolve = device.createBuffer({ size: max * 16, usage: 0x200 | BU.COPY_SRC });
    this.rb = new Readback(device, 'timer', max * 16, 4);
  }
  begin() { this.names = []; this.next = 0; }
  scope(name: string): GPUComputePassTimestampWrites | undefined {
    if (!this.set || this.next >= this.max) return undefined;
    const i = this.next++;
    this.names.push(name);
    return { querySet: this.set, beginningOfPassWriteIndex: i * 2, endOfPassWriteIndex: i * 2 + 1 };
  }
  end(enc: GPUCommandEncoder): () => void {
    if (!this.set || !this.next) return () => {};
    const n = this.next, names = this.names;
    enc.resolveQuerySet(this.set, 0, n * 2, this.resolve!, 0);
    const done = this.rb!.copy(enc, this.resolve!, 0, n * 16);
    if (!done) return () => {};
    return () => done((data) => {
      const t = new BigUint64Array(data);
      const sums = new Map<string, number>();
      for (let i = 0; i < n; i++) {
        const dt = Number(t[i * 2 + 1] - t[i * 2]) / 1e6;
        if (dt >= 0 && dt < 1000) sums.set(names[i], (sums.get(names[i]) ?? 0) + dt);
      }
      for (const [k, v] of sums) this.ms.set(k, (this.ms.get(k) ?? v) * 0.9 + v * 0.1);
    });
  }
}

/** Time the graphics card spends on a whole frame, from its first pass to its last. */
export class FrameTimer {
  private set?: GPUQuerySet; private resolve?: GPUBuffer; private rb?: Readback; ms = 0;
  constructor(private device: GPUDevice, enabled: boolean) { if (!enabled) return; this.set = device.createQuerySet({ type: 'timestamp', count: 2 }); this.resolve = device.createBuffer({ size: 256, usage: 0x200 | BU.COPY_SRC }); this.rb = new Readback(device, 'frame-time', 16, 4); }
  get works() { return !!this.set; }
  begin(enc: GPUCommandEncoder) { if (this.set) enc.beginComputePass({ timestampWrites: { querySet: this.set, beginningOfPassWriteIndex: 0 } }).end(); }
  end(enc: GPUCommandEncoder, cb: (ms: number) => void): () => void {
    if (!this.set) return () => {}; enc.beginComputePass({ timestampWrites: { querySet: this.set, endOfPassWriteIndex: 1 } }).end(); enc.resolveQuerySet(this.set, 0, 2, this.resolve!, 0); const get = this.rb!.copy(enc, this.resolve!); if (!get) return () => {};
    return () => get((d) => { const t = new BigUint64Array(d), ms = Number(t[1] - t[0]) / 1e6; if (ms > 0 && ms < 500) { this.ms += (ms - this.ms) * (this.ms ? 0.15 : 1); cb(this.ms); } });
  }
}
