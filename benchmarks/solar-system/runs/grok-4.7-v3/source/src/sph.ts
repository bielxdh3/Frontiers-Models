import { SPH_WGSL } from "./sphShader";
import { G, particleBudget, type BodyKind, type Material } from "./catalog";

export const PARTICLE_STRIDE = 20;
export const MAX_PARTICLES = 24576;

export interface GravBody {
  px: number; py: number; pz: number; mass: number;
  vx: number; vy: number; vz: number; radius: number;
  kind: number;
  id?: number;
}

const MAT_INDEX: Record<Material, number> = { rock: 0, iron: 1, ice: 2, lava: 3, gas: 4 };

interface Template {
  key: string;
  radius: number;
  mass: number;
  material: Material;
  kind: BodyKind;
  spin: number;
  data: Float32Array;
  count: number;
  h: number;
  rest: number;
}

export class SphSolver {
  device: GPUDevice;
  count = 0;
  particles: Float32Array;
  origin = { x: 0, y: 0, z: 0 };
  h = 400;
  rest = { rock: 4.2e12, iron: 7.8e12, ice: 0.93e12, lava: 2.8e12, gas: 0.7e12 };
  settling = false;
  private particleBuf: GPUBuffer;
  private bodyBuf: GPUBuffer;
  private paramBuf: GPUBuffer;
  private readBuf: GPUBuffer;
  private densBuf: GPUBuffer;
  private accelBuf: GPUBuffer;
  private bind: GPUBindGroup;
  private pipeDens: GPUComputePipeline;
  private pipeForce: GPUComputePipeline;
  private pipeInt: GPUComputePipeline;
  private mapping = false;
  private epoch = 0;
  private templates = new Map<string, Template>();

  constructor(device: GPUDevice) {
    this.device = device;
    this.particles = new Float32Array(MAX_PARTICLES * PARTICLE_STRIDE);
    this.h = 640;
    const module = device.createShaderModule({ code: SPH_WGSL });
    const layout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: "read-only-storage" } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: "uniform" } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } },
        { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } },
      ],
    });
    const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] });
    this.pipeDens = device.createComputePipeline({ layout: pipelineLayout, compute: { module, entryPoint: "density" } });
    this.pipeForce = device.createComputePipeline({ layout: pipelineLayout, compute: { module, entryPoint: "forces" } });
    this.pipeInt = device.createComputePipeline({ layout: pipelineLayout, compute: { module, entryPoint: "integrate" } });
    this.particleBuf = device.createBuffer({
      size: this.particles.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC,
    });
    this.bodyBuf = device.createBuffer({
      size: 64 * 48,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });
    this.paramBuf = device.createBuffer({
      size: 128,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    this.readBuf = device.createBuffer({
      size: this.particles.byteLength,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    });
    this.densBuf = device.createBuffer({
      size: MAX_PARTICLES * 8,
      usage: GPUBufferUsage.STORAGE,
    });
    this.accelBuf = device.createBuffer({
      size: MAX_PARTICLES * 16,
      usage: GPUBufferUsage.STORAGE,
    });
    this.bind = device.createBindGroup({
      layout,
      entries: [
        { binding: 0, resource: { buffer: this.particleBuf } },
        { binding: 1, resource: { buffer: this.bodyBuf } },
        { binding: 2, resource: { buffer: this.paramBuf } },
        { binding: 3, resource: { buffer: this.densBuf } },
        { binding: 4, resource: { buffer: this.accelBuf } },
      ],
    });
  }

  clear(): void {
    this.count = 0;
    this.epoch++;
  }

  templateKey(radius: number, mass: number, material: Material, kind: BodyKind): string {
    return `${kind}:${material}:${Math.round(radius)}:${mass.toExponential(4)}`;
  }

  async prepareTemplate(opts: {
    radius: number;
    mass: number;
    kind: BodyKind;
    material: Material;
  }): Promise<void> {
    const key = this.templateKey(opts.radius, opts.mass, opts.material, opts.kind);
    if (this.templates.has(key)) return;
    this.clear();
    this.origin = { x: 0, y: 0, z: 0 };
    this.addSphere({
      bodyId: 1, cx: 0, cy: 0, cz: 0, vx: 0, vy: 0, vz: 0,
      radius: opts.radius, mass: opts.mass, kind: opts.kind, material: opts.material, spin: 0, temp: 280,
    });
    this.upload();
    this.writeBodies([]);
    const rest0 = await this.measureRest();
    this.rest[opts.material] = rest0;
    for (let i = 0; i < this.count; i++) this.particles[i * PARTICLE_STRIDE + 16] = rest0;
    this.upload();
    this.settling = true;
    for (let i = 0; i < 220; i++) {
      this.step({ dt: 0.35, gravityScale: 1, damping: 0.82, bodyCount: 0, origin: [0, 0, 0] });
    }
    await this.device.queue.onSubmittedWorkDone();
    await this.download();
    this.recentre();
    const rest = await this.measureRest();
    this.rest[opts.material] = rest;
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      this.particles[o + 4] = 0;
      this.particles[o + 5] = 0;
      this.particles[o + 6] = 0;
      this.particles[o + 7] = 280;
      this.particles[o + 16] = rest;
    }
    this.upload();
    const data = this.particles.slice(0, this.count * PARTICLE_STRIDE);
    this.templates.set(key, {
      key, radius: opts.radius, mass: opts.mass, material: opts.material, kind: opts.kind,
      spin: 0, data, count: this.count, h: this.h, rest,
    });
    this.settling = false;
    this.clear();
  }

  addSphere(opts: {
    bodyId: number;
    cx: number; cy: number; cz: number;
    vx: number; vy: number; vz: number;
    radius: number;
    mass: number;
    kind: BodyKind;
    material: Material;
    spin: number;
    temp?: number;
  }): number {
    const key = this.templateKey(opts.radius, opts.mass, opts.material, opts.kind);
    const templ = this.templates.get(key);
    if (templ && this.count + templ.count <= MAX_PARTICLES) {
      return this.stampTemplate(templ, opts);
    }
    const nWanted = Math.min(particleBudget(opts.radius, opts.kind), MAX_PARTICLES - this.count);
    if (nWanted <= 0) return 0;
    const pts = fillSphere(nWanted, opts.radius * 0.97);
    const pMass = opts.mass / pts.length;
    const spacing = opts.radius / Math.cbrt(pts.length);
    this.h = Math.max(640, spacing * 2.55);
    if (this.count === 0) this.origin = { x: opts.cx, y: opts.cy, z: opts.cz };
    const start = this.count;
    for (let i = 0; i < pts.length; i++) {
      const [x, y, z] = pts[i];
      this.writeParticle(this.count, {
        x: opts.cx + x, y: opts.cy + y, z: opts.cz + z,
        mass: pMass,
        vx: opts.vx - opts.spin * z, vy: opts.vy, vz: opts.vz + opts.spin * x,
        temp: opts.temp ?? (opts.kind === "gas" ? 140 : 280),
        body: opts.bodyId, mat: MAT_INDEX[opts.material],
        rx: x, ry: y, rz: z, flags: 1, rest: this.rest.rock,
      });
      this.count++;
    }
    return start;
  }

  private stampTemplate(templ: Template, opts: {
    bodyId: number; cx: number; cy: number; cz: number; vx: number; vy: number; vz: number; spin: number; temp?: number;
  }): number {
    if (this.count === 0) this.origin = { x: opts.cx, y: opts.cy, z: opts.cz };
    this.h = templ.h;
    this.rest.rock = templ.rest;
    const start = this.count;
    for (let i = 0; i < templ.count; i++) {
      const o = i * PARTICLE_STRIDE;
      const lx = templ.data[o], ly = templ.data[o + 1], lz = templ.data[o + 2];
      this.writeParticle(this.count, {
        x: opts.cx + lx, y: opts.cy + ly, z: opts.cz + lz,
        mass: templ.data[o + 3],
        vx: opts.vx - opts.spin * lz, vy: opts.vy, vz: opts.vz + opts.spin * lx,
        temp: opts.temp ?? 280,
        body: opts.bodyId, mat: templ.data[o + 11],
        rx: templ.data[o + 12], ry: templ.data[o + 13], rz: templ.data[o + 14], flags: 1,
        rest: templ.rest, h: templ.h,
      });
      this.count++;
    }
    return start;
  }

  addSwarm(opts: {
    bodyId: number;
    points: { x: number; y: number; z: number; vx: number; vy: number; vz: number }[];
    massEach: number;
    material: Material;
  }): void {
    if (this.count === 0 && opts.points[0]) this.origin = { x: opts.points[0].x, y: opts.points[0].y, z: opts.points[0].z };
    const swarmH = 520;
    this.h = this.count === 0 ? swarmH : Math.min(this.h, swarmH);
    for (const pt of opts.points) {
      if (this.count >= MAX_PARTICLES) break;
      this.writeParticle(this.count, {
        x: pt.x, y: pt.y, z: pt.z, mass: opts.massEach,
        vx: pt.vx, vy: pt.vy, vz: pt.vz, temp: 260,
        body: opts.bodyId, mat: MAT_INDEX[opts.material],
        rx: 0, ry: 0, rz: 0, flags: 2, rest: this.rest.rock, h: swarmH,
      });
      this.count++;
    }
  }

  private writeParticle(i: number, p: {
    x: number; y: number; z: number; mass: number;
    vx: number; vy: number; vz: number; temp: number;
    body: number; mat: number;     rx: number; ry: number; rz: number; flags: number; rest: number; h?: number;
  }): void {
    const o = i * PARTICLE_STRIDE;
    const a = this.particles;
    a[o] = p.x - this.origin.x;
    a[o + 1] = p.y - this.origin.y;
    a[o + 2] = p.z - this.origin.z;
    a[o + 3] = p.mass;
    a[o + 4] = p.vx; a[o + 5] = p.vy; a[o + 6] = p.vz; a[o + 7] = p.temp;
    a[o + 8] = 4000; a[o + 9] = 0; a[o + 10] = p.body; a[o + 11] = p.mat;
    a[o + 12] = p.rx; a[o + 13] = p.ry; a[o + 14] = p.rz; a[o + 15] = p.flags;
    a[o + 16] = p.rest;
    a[o + 17] = p.h ?? this.h; a[o + 18] = 0; a[o + 19] = 0;
  }

  upload(): void {
    this.epoch++;
    this.device.queue.writeBuffer(this.particleBuf, 0, this.particles.buffer, 0, Math.max(1, this.count) * PARTICLE_STRIDE * 4);
  }

  writeBodies(bodies: GravBody[]): void {
    const data = new Float32Array(Math.max(1, bodies.length) * 12);
    bodies.forEach((b, i) => {
      const o = i * 12;
      data[o] = b.px - this.origin.x;
      data[o + 1] = b.py - this.origin.y;
      data[o + 2] = b.pz - this.origin.z;
      data[o + 3] = b.mass;
      data[o + 4] = b.vx; data[o + 5] = b.vy; data[o + 6] = b.vz; data[o + 7] = b.radius;
      data[o + 8] = b.kind;
      data[o + 9] = b.id ?? 0;
    });
    this.device.queue.writeBuffer(this.bodyBuf, 0, data);
  }

  step(opts: {
    dt: number;
    gravityScale: number;
    damping: number;
    bodyCount: number;
    origin: [number, number, number];
    tool?: { kind: number; x: number; y: number; z: number; r: number; s: number };
  }): void {
    if (this.count === 0) return;
    const params = new ArrayBuffer(112);
    const u32 = new Uint32Array(params);
    const f32 = new Float32Array(params);
    u32[0] = this.count;
    u32[1] = opts.bodyCount;
    u32[2] = opts.tool?.kind ?? 0;
    u32[3] = opts.tool ? 1 : 0;
    f32[4] = opts.dt;
    f32[5] = this.h;
    f32[6] = G;
    f32[7] = opts.gravityScale;
    f32[8] = opts.damping;
    f32[9] = 860;
    f32[10] = 2.2;
    f32[11] = 4200;
    f32[12] = this.rest.rock;
    f32[13] = this.rest.iron;
    f32[14] = this.rest.ice;
    f32[15] = this.rest.lava;
    f32[16] = this.rest.gas;
    f32[17] = 0;
    f32[18] = 0;
    f32[19] = 0;
    f32[20] = (opts.tool?.x ?? 0) - this.origin.x;
    f32[21] = (opts.tool?.y ?? 0) - this.origin.y;
    f32[22] = (opts.tool?.z ?? 0) - this.origin.z;
    f32[23] = opts.tool?.r ?? 0;
    f32[24] = opts.tool?.kind ?? 0;
    f32[25] = opts.tool?.s ?? 0;
    f32[26] = 0;
    f32[27] = 0;
    this.device.queue.writeBuffer(this.paramBuf, 0, params);

    const groups = Math.ceil(this.count / 64);
    const encoder = this.device.createCommandEncoder();
    const run = (pipe: GPUComputePipeline) => {
      const pass = encoder.beginComputePass();
      pass.setBindGroup(0, this.bind);
      pass.setPipeline(pipe);
      pass.dispatchWorkgroups(groups);
      pass.end();
    };
    run(this.pipeDens);
    run(this.pipeForce);
    run(this.pipeInt);
    this.device.queue.submit([encoder.finish()]);
  }

  async download(): Promise<void> {
    if (this.count === 0 || this.mapping) return;
    this.mapping = true;
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        const epoch = this.epoch;
        const n = this.count;
        const bytes = n * PARTICLE_STRIDE * 4;
        const encoder = this.device.createCommandEncoder();
        encoder.copyBufferToBuffer(this.particleBuf, 0, this.readBuf, 0, bytes);
        this.device.queue.submit([encoder.finish()]);
        await this.readBuf.mapAsync(GPUMapMode.READ, 0, bytes);
        const copy = new Float32Array(this.readBuf.getMappedRange(0, bytes).slice(0));
        this.readBuf.unmap();
        if (epoch === this.epoch && n === this.count) {
          this.particles.set(copy);
          break;
        }
      }
    } finally {
      this.mapping = false;
    }
  }

  worldPos(i: number): [number, number, number] {
    const o = i * PARTICLE_STRIDE;
    return [this.particles[o] + this.origin.x, this.particles[o + 1] + this.origin.y, this.particles[o + 2] + this.origin.z];
  }

  recentre(): void {
    const com = this.comAll();
    if (com.n < 1) return;
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      this.particles[o] -= com.x;
      this.particles[o + 1] -= com.y;
      this.particles[o + 2] -= com.z;
    }
    this.origin.x += com.x;
    this.origin.y += com.y;
    this.origin.z += com.z;
    this.upload();
  }

  com(bodyId: number): { x: number; y: number; z: number; vx: number; vy: number; vz: number; mass: number; n: number } {
    let x = 0, y = 0, z = 0, vx = 0, vy = 0, vz = 0, mass = 0, n = 0;
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      if ((this.particles[o + 10] | 0) !== bodyId || this.particles[o + 3] <= 0) continue;
      const m = this.particles[o + 3];
      x += (this.particles[o] + this.origin.x) * m;
      y += (this.particles[o + 1] + this.origin.y) * m;
      z += (this.particles[o + 2] + this.origin.z) * m;
      vx += this.particles[o + 4] * m;
      vy += this.particles[o + 5] * m;
      vz += this.particles[o + 6] * m;
      mass += m;
      n++;
    }
    if (mass <= 0) return { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, mass: 0, n: 0 };
    return { x: x / mass, y: y / mass, z: z / mass, vx: vx / mass, vy: vy / mass, vz: vz / mass, mass, n };
  }

  private comAll(): { x: number; y: number; z: number; n: number } {
    let x = 0, y = 0, z = 0, mass = 0, n = 0;
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      const m = this.particles[o + 3];
      if (m <= 0) continue;
      x += this.particles[o] * m;
      y += this.particles[o + 1] * m;
      z += this.particles[o + 2] * m;
      mass += m;
      n++;
    }
    if (mass <= 0) return { x: 0, y: 0, z: 0, n: 0 };
    return { x: x / mass, y: y / mass, z: z / mass, n };
  }

  async measureRest(): Promise<number> {
    this.step({ dt: 0.0001, gravityScale: 0, damping: 1, bodyCount: 0, origin: [0, 0, 0] });
    await this.device.queue.onSubmittedWorkDone();
    await this.download();
    const dens: number[] = [];
    let minR = 1e9;
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      const r = Math.hypot(this.particles[o], this.particles[o + 1], this.particles[o + 2]);
      minR = Math.min(minR, r);
      if (r < this.h * 1.6) dens.push(this.particles[o + 8]);
    }
    dens.sort((a, b) => a - b);
    if (dens.length === 0) {
      for (let i = 0; i < this.count; i++) dens.push(this.particles[i * PARTICLE_STRIDE + 8]);
      dens.sort((a, b) => a - b);
    }
    return dens[Math.floor(dens.length * 0.5)] ?? this.rest.rock;
  }

  shiftBody(bodyId: number, dx: number, dy: number, dz: number): void {
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      if ((this.particles[o + 10] | 0) !== bodyId || this.particles[o + 3] <= 0) continue;
      this.particles[o] += dx;
      this.particles[o + 1] += dy;
      this.particles[o + 2] += dz;
    }
    this.upload();
  }

  setBodyVelocity(bodyId: number, vx: number, vy: number, vz: number): void {
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      if ((this.particles[o + 10] | 0) !== bodyId || this.particles[o + 3] <= 0) continue;
      this.particles[o + 4] = vx;
      this.particles[o + 5] = vy;
      this.particles[o + 6] = vz;
    }
    this.upload();
  }

  heatBody(bodyId: number, delta: number): void {
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      if (bodyId !== 0 && (this.particles[o + 10] | 0) !== bodyId) continue;
      this.particles[o + 7] = Math.max(40, this.particles[o + 7] + delta);
    }
    this.upload();
  }

  setMaterial(bodyId: number, mat: number, massScale: number): void {
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      if ((this.particles[o + 10] | 0) !== bodyId || this.particles[o + 3] <= 0) continue;
      this.particles[o + 11] = mat;
      this.particles[o + 3] *= massScale;
    }
    this.upload();
  }

  sliceBody(bodyId: number, nx: number, ny: number, nz: number, push: number, cx: number, cy: number, cz: number, gap: number): void {
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      if ((this.particles[o + 10] | 0) !== bodyId || this.particles[o + 3] <= 0) continue;
      const px = this.particles[o] + this.origin.x;
      const py = this.particles[o + 1] + this.origin.y;
      const pz = this.particles[o + 2] + this.origin.z;
      const side = Math.sign((px - cx) * nx + (py - cy) * ny + (pz - cz) * nz) || 1;
      this.particles[o] += nx * side * gap;
      this.particles[o + 1] += ny * side * gap;
      this.particles[o + 2] += nz * side * gap;
      this.particles[o + 4] += nx * side * push;
      this.particles[o + 5] += ny * side * push;
      this.particles[o + 6] += nz * side * push;
      this.particles[o + 7] += 420;
    }
    this.upload();
  }

  blast(bodyId: number, x: number, y: number, z: number, radius: number, speed: number): void {
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      if ((this.particles[o + 10] | 0) !== bodyId || this.particles[o + 3] <= 0) continue;
      const px = this.particles[o] + this.origin.x;
      const py = this.particles[o + 1] + this.origin.y;
      const pz = this.particles[o + 2] + this.origin.z;
      const dx = px - x, dy = py - y, dz = pz - z;
      const d = Math.hypot(dx, dy, dz) || 1;
      const fall = Math.max(0.15, 1 - d / Math.max(radius, 1));
      this.particles[o + 4] += (dx / d) * speed * fall;
      this.particles[o + 5] += (dy / d) * speed * fall;
      this.particles[o + 6] += (dz / d) * speed * fall;
      this.particles[o + 7] = Math.max(this.particles[o + 7], 1800 + 1600 * fall);
    }
    this.upload();
  }

  cloneBody(bodyId: number, newId: number, dx: number, dy: number, dz: number): number {
    const start = this.count;
    const n0 = this.count;
    for (let i = 0; i < n0; i++) {
      if (this.count >= MAX_PARTICLES) break;
      const o = i * PARTICLE_STRIDE;
      if ((this.particles[o + 10] | 0) !== bodyId || this.particles[o + 3] <= 0) continue;
      const d = this.count * PARTICLE_STRIDE;
      this.particles.copyWithin(d, o, o + PARTICLE_STRIDE);
      this.particles[d] += dx;
      this.particles[d + 1] += dy;
      this.particles[d + 2] += dz;
      this.particles[d + 10] = newId;
      this.count++;
    }
    this.upload();
    return this.count - start;
  }

  carve(bodyId: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, radius: number): void {
    const abx = bx - ax, aby = by - ay, abz = bz - az;
    const ab2 = abx * abx + aby * aby + abz * abz || 1;
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      if ((this.particles[o + 10] | 0) !== bodyId || this.particles[o + 3] <= 0) continue;
      const px = this.particles[o] + this.origin.x;
      const py = this.particles[o + 1] + this.origin.y;
      const pz = this.particles[o + 2] + this.origin.z;
      let t = ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / ab2;
      t = Math.max(0, Math.min(1, t));
      const dx = px - (ax + abx * t), dy = py - (ay + aby * t), dz = pz - (az + abz * t);
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < radius * radius) {
        const d = Math.sqrt(d2) || 1;
        this.particles[o + 4] += (dx / d) * 22;
        this.particles[o + 5] += (dy / d) * 22;
        this.particles[o + 6] += (dz / d) * 22;
        this.particles[o + 7] = Math.max(this.particles[o + 7], 2400);
        if (d2 < radius * radius * 0.78) this.particles[o + 3] = 0;
      } else if (d2 < radius * radius * 2.4) {
        this.particles[o + 7] = Math.max(this.particles[o + 7], 1400);
      }
    }
    this.upload();
  }

  eatNear(x: number, y: number, z: number, radius: number): number {
    let eaten = 0;
    const lx = x - this.origin.x, ly = y - this.origin.y, lz = z - this.origin.z;
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      if (this.particles[o + 3] <= 0) continue;
      const dx = this.particles[o] - lx, dy = this.particles[o + 1] - ly, dz = this.particles[o + 2] - lz;
      if (dx * dx + dy * dy + dz * dz < radius * radius) {
        this.particles[o + 3] = 0;
        this.particles[o + 7] += 1200;
        eaten++;
      }
    }
    if (eaten) this.upload();
    return eaten;
  }

  radiusRms(bodyId: number): number {
    const c = this.com(bodyId);
    let s = 0, n = 0;
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      if ((this.particles[o + 10] | 0) !== bodyId || this.particles[o + 3] <= 0) continue;
      const dx = this.particles[o] + this.origin.x - c.x;
      const dy = this.particles[o + 1] + this.origin.y - c.y;
      const dz = this.particles[o + 2] + this.origin.z - c.z;
      s += dx * dx + dy * dy + dz * dz;
      n++;
    }
    return n ? Math.sqrt(s / n) : 0;
  }

  bodyShape(bodyId: number, radius: number): {
    n: number; rms: number; escaped: number; maxR: number;
    ax: number; ay: number; az: number; stretch: number;
    cx: number; cy: number; cz: number;
  } {
    const c = this.com(bodyId);
    let s = 0, n = 0, escaped = 0, maxR = 0;
    let xx = 0, yy = 0, zz = 0, xy = 0, xz = 0, yz = 0;
    const cut = radius * 1.22;
    for (let i = 0; i < this.count; i++) {
      const o = i * PARTICLE_STRIDE;
      if ((this.particles[o + 10] | 0) !== bodyId || this.particles[o + 3] <= 0) continue;
      if ((this.particles[o + 15] | 0) === 2) continue;
      const dx = this.particles[o] + this.origin.x - c.x;
      const dy = this.particles[o + 1] + this.origin.y - c.y;
      const dz = this.particles[o + 2] + this.origin.z - c.z;
      const r = Math.hypot(dx, dy, dz);
      s += r * r;
      n++;
      if (r > cut) escaped++;
      if (r > maxR) maxR = r;
      xx += dx * dx; yy += dy * dy; zz += dz * dz;
      xy += dx * dy; xz += dx * dz; yz += dy * dz;
    }
    let ax = 1, ay = 0, az = 0;
    if (n > 8) {
      for (let k = 0; k < 8; k++) {
        const nx = xx * ax + xy * ay + xz * az;
        const ny = xy * ax + yy * ay + yz * az;
        const nz = xz * ax + yz * ay + zz * az;
        const len = Math.hypot(nx, ny, nz) || 1;
        ax = nx / len; ay = ny / len; az = nz / len;
      }
    }
    const rms = n ? Math.sqrt(s / n) : 0;
    const stretch = radius > 0 ? Math.max(1, maxR / radius) : 1;
    return { n, rms, escaped: n ? escaped / n : 0, maxR, ax, ay, az, stretch, cx: c.x, cy: c.y, cz: c.z };
  }
}

function fillSphere(n: number, radius: number): [number, number, number][] {
  let spacing = radius / Math.max(2, Math.cbrt(n * 0.72));
  let pts: [number, number, number][] = [];
  for (let attempt = 0; attempt < 10; attempt++) {
    pts = [];
    const lim = Math.ceil(radius / spacing) + 1;
    for (let ix = -lim; ix <= lim; ix++) {
      for (let iy = -lim; iy <= lim; iy++) {
        for (let iz = -lim; iz <= lim; iz++) {
          const x = ix * spacing;
          const y = iy * spacing;
          const z = iz * spacing;
          if (x * x + y * y + z * z <= radius * radius) pts.push([x, y, z]);
        }
      }
    }
    if (pts.length >= n) break;
    spacing *= 0.9;
  }
  if (pts.length > n) {
    const step = pts.length / n;
    const picked: [number, number, number][] = [];
    for (let i = 0; i < n; i++) picked.push(pts[Math.min(pts.length - 1, Math.floor(i * step))]);
    pts = picked;
  }
  while (pts.length < n) {
    const rr = radius * Math.cbrt(Math.random());
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    pts.push([rr * Math.sin(phi) * Math.cos(theta), rr * Math.cos(phi), rr * Math.sin(phi) * Math.sin(theta)]);
  }
  return pts;
}
