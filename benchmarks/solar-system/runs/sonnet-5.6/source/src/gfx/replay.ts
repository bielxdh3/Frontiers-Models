// GPU side of the replay. Each kept moment packs every particle into sixteen
// bytes; playing back spreads a blend of two moments into buffers of its own,
// which the matter shaders draw exactly as they draw the living simulation.

import { ASLEEP } from '../physics/sph.wgsl';
import { DUST } from './shaders/matter';
import type { ParticleSim } from '../physics/sim';
import type { MatterSource } from './matter';

/** Particle state at one instant: a GPU slot and how many particles it holds. */
export interface Packed {
  slot: number;
  count: number;
}

// position (3 floats), then heat (16 bits, kJ/kg), compression (7 bits, 1/64),
// frame or sleeping group (6), asleep (1), loose dust (1), present (1)
const WGSL = /* wgsl */ `
const ASLEEP: u32 = ${ASLEEP}u;
const DUST: u32 = ${DUST}u;

struct Pack { count: u32 }
@group(0) @binding(0) var<storage, read> posm: array<vec4f>;
@group(0) @binding(1) var<storage, read> velu: array<vec4f>;
@group(0) @binding(2) var<storage, read> pinfo: array<vec4u>;
@group(0) @binding(3) var<storage, read> dens: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> packed: array<vec4u>;
@group(0) @binding(5) var<uniform> pk: Pack;

@compute @workgroup_size(64)
fn pack(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= pk.count) { return; }
  let m = posm[i];
  let x = pinfo[i].x;
  let asleep = (x & ASLEEP) != 0u;
  let field = select((x >> 16u) & 15u, (x >> 25u) & 63u, asleep);
  let heat = u32(clamp(velu[i].w / 1000.0, 0.0, 65535.0));
  let tight = u32(clamp(dens[i].x * 64.0, 0.0, 127.0));
  var w = heat | (tight << 16u) | (field << 23u);
  if (asleep) { w |= 1u << 29u; }
  if ((x & DUST) != 0u) { w |= 1u << 30u; }
  if (m.w > 0.0) { w |= 1u << 31u; }
  packed[i] = vec4u(bitcast<vec3u>(m.xyz), w);
}

struct Blend { count: u32, countA: u32, countB: u32, alpha: f32 }
@group(0) @binding(6) var<storage, read> first: array<vec4u>;
@group(0) @binding(7) var<storage, read> second: array<vec4u>;
@group(0) @binding(8) var<storage, read> live: array<vec4u>;
@group(0) @binding(9) var<storage, read_write> outPos: array<vec4f>;
@group(0) @binding(10) var<storage, read_write> outVel: array<vec4f>;
@group(0) @binding(11) var<storage, read_write> outInfo: array<vec4u>;
@group(0) @binding(12) var<storage, read_write> outDens: array<vec4f>;
@group(0) @binding(13) var<uniform> bl: Blend;

@compute @workgroup_size(64)
fn unpack(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= bl.count) { return; }
  var a = vec4u(0u);
  var b = vec4u(0u);
  if (i < bl.countA) { a = first[i]; }
  if (i < bl.countB) { b = second[i]; }
  var near = a;
  if (bl.alpha >= 0.5) { near = b; }
  var pos = bitcast<vec3f>(near.xyz);
  var heat = f32(near.w & 0xffffu);
  var tight = f32((near.w >> 16u) & 127u);
  // blend only when both moments hold the particle in the same frame or group.
  // Positions are relative to their frame's origin, which is blended the same way.
  if ((a.w >> 23u) == (b.w >> 23u) && (a.w >> 31u) == 1u) {
    pos = mix(bitcast<vec3f>(a.xyz), bitcast<vec3f>(b.xyz), bl.alpha);
    heat = mix(f32(a.w & 0xffffu), f32(b.w & 0xffffu), bl.alpha);
    tight = mix(f32((a.w >> 16u) & 127u), f32((b.w >> 16u) & 127u), bl.alpha);
  }
  let present = (near.w >> 31u) == 1u;
  let field = (near.w >> 23u) & 63u;
  // material and layer never change for a particle: take those bits from the live word
  var x = live[i].x & 0x00f0ffffu;
  if (((near.w >> 29u) & 1u) == 1u) { x |= ASLEEP | (field << 25u); } else { x |= (field & 15u) << 16u; }
  if (((near.w >> 30u) & 1u) == 1u) { x |= DUST; }
  outPos[i] = vec4f(pos, select(0.0, 1.0, present));
  outVel[i] = vec4f(0.0, 0.0, 0.0, heat * 1000.0);
  outInfo[i] = vec4u(x, live[i].yzw);
  outDens[i] = vec4f(tight / 64.0, 0.0, 0.0, 0.0);
}
`;

export class ReplayBuffers {
  private slots: (GPUBuffer | undefined)[] = [];
  private spread: MatterSource | null = null;
  private packPipe: GPUComputePipeline;
  private unpackPipe: GPUComputePipeline;
  private packUniform: GPUBuffer;
  private blendUniform: GPUBuffer;
  private empty: GPUBuffer;

  constructor(private device: GPUDevice, private sim: ParticleSim) {
    const module = device.createShaderModule({ code: WGSL, label: 'replay' });
    this.packPipe = device.createComputePipeline({ layout: 'auto', label: 'replay pack', compute: { module, entryPoint: 'pack' } });
    this.unpackPipe = device.createComputePipeline({ layout: 'auto', label: 'replay unpack', compute: { module, entryPoint: 'unpack' } });
    this.packUniform = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.blendUniform = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.empty = device.createBuffer({ size: 16, usage: GPUBufferUsage.STORAGE, label: 'replay empty' });
  }

  /** The buffers a moment being replayed is drawn from. */
  get source(): MatterSource {
    if (!this.spread) {
      const buf = (label: string) => this.device.createBuffer({ size: this.sim.max * 16, usage: GPUBufferUsage.STORAGE, label });
      this.spread = { posm: buf('replay posm'), velu: buf('replay velu'), info: buf('replay info'), dens: buf('replay dens') };
    }
    return this.spread;
  }

  /** Encodes a copy of the first `count` particles into `slot`. */
  pack(enc: GPUCommandEncoder, slot: number, count: number): void {
    const size = Math.ceil(count / 8192) * 8192 * 16;
    let buffer = this.slots[slot];
    if (!buffer || buffer.size < size) {
      buffer?.destroy();
      buffer = this.slots[slot] = this.device.createBuffer({ size, usage: GPUBufferUsage.STORAGE, label: `replay slot ${slot}` });
    }
    this.device.queue.writeBuffer(this.packUniform, 0, new Uint32Array([count, 0, 0, 0]));
    const at = (binding: number, b: GPUBuffer): GPUBindGroupEntry => ({ binding, resource: { buffer: b } });
    const s = this.sim;
    const bind = this.device.createBindGroup({
      layout: this.packPipe.getBindGroupLayout(0),
      entries: [at(0, s.posm), at(1, s.velu), at(2, s.info), at(3, s.dens), at(4, buffer), at(5, this.packUniform)],
    });
    const pass = enc.beginComputePass();
    pass.setPipeline(this.packPipe);
    pass.setBindGroup(0, bind);
    pass.dispatchWorkgroups(Math.ceil(count / 64));
    pass.end();
  }

  /** Encodes the blend `alpha` of the way from moment `a` to moment `b` into `source`. */
  blend(enc: GPUCommandEncoder, a: Packed, b: Packed, alpha: number): void {
    const count = Math.max(a.count, b.count);
    if (!count) return;
    const out = this.source;
    this.device.queue.writeBuffer(this.blendUniform, 0, new Uint32Array([count, a.count, b.count, 0]));
    this.device.queue.writeBuffer(this.blendUniform, 12, new Float32Array([alpha]));
    const at = (binding: number, buffer: GPUBuffer): GPUBindGroupEntry => ({ binding, resource: { buffer } });
    const bind = this.device.createBindGroup({
      layout: this.unpackPipe.getBindGroupLayout(0),
      entries: [
        at(6, (a.count && this.slots[a.slot]) || this.empty), at(7, (b.count && this.slots[b.slot]) || this.empty),
        at(8, this.sim.info), at(9, out.posm), at(10, out.velu), at(11, out.info), at(12, out.dens), at(13, this.blendUniform),
      ],
    });
    const pass = enc.beginComputePass();
    pass.setPipeline(this.unpackPipe);
    pass.setBindGroup(0, bind);
    pass.dispatchWorkgroups(Math.ceil(count / 64));
    pass.end();
  }

  /** Gives the recorded moments' memory back. */
  free(): void {
    for (const b of this.slots) b?.destroy();
    this.slots = [];
  }
}
