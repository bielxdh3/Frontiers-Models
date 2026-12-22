import { shader, buffer } from './gpu.js'
import { PI, mul, cross, dot, add, rng, Y, O } from './math.js'

export const STRIDE = 16
export const MATERIALS = ['rock', 'iron', 'ice', 'lava', 'gas']
export class Solver {
  constructor(gpu) {
    this.gpu = gpu
    this.capacity = 0
  }
  async init() {
    const gpu = this.gpu,
      module = await shader(gpu, 'matter')
    const visibility = GPUShaderStage.COMPUTE
    const layout = gpu.createBindGroupLayout({
      entries: ['read-only-storage', 'storage', 'storage', 'storage', 'uniform', 'read-only-storage'].map(
        (type, binding) => ({ binding, visibility, buffer: { type, hasDynamicOffset: binding === 4 } }),
      ),
    })
    const desc = { layout: gpu.createPipelineLayout({ bindGroupLayouts: [layout] }) }
    this.layout = layout
    this.pipes = await Promise.all(
      ['density', 'integrate'].map((entryPoint) =>
        gpu.createComputePipelineAsync({ ...desc, compute: { module, entryPoint } }),
      ),
    )
    this.params = buffer(gpu, 256 * 512, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST)
    this.env = buffer(gpu, 48 * 512, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST)
    this.ensure(16384)
    return this
  }
  ensure(n) {
    if (this.capacity >= n) return
    const g = this.gpu
    this.disposeBuffers()
    n = this.capacity = Math.ceil(n / 1024) * 1024
    const flags = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST
    this.particles = [0, 1].map(() => buffer(g, n * 64, flags, 'matter'))
    this.states = buffer(g, n * 32, GPUBufferUsage.STORAGE, 'density')
    this.list = buffer(g, n * 96 * 4, GPUBufferUsage.STORAGE, 'neighbors')
    this.result = buffer(g, n * 64, GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST, 'readback')
    this.bindings = [0, 1].map((i) =>
      g.createBindGroup({
        layout: this.layout,
        entries: [
          this.particles[i],
          this.particles[1 - i],
          this.states,
          this.list,
          this.params,
          this.env,
        ].map((b, binding) => ({ binding, resource: { buffer: b, size: binding === 4 ? 32 : b.size } })),
      }),
    )
  }
  disposeBuffers() {
    for (const b of [...(this.particles || []), this.states, this.list, this.result]) b?.destroy()
    this.capacity = 0
  }
  destroy() {
    this.disposeBuffers()
    this.params?.destroy()
    this.env?.destroy()
  }
  async run(data, dt, steps, gravity = 1, fields = [], drag = 1) {
    if (!data.length || !steps) return data
    if (steps > 512 || fields.length > 512) throw Error('Solver batch too large')
    const n = data.length / STRIDE,
      g = this.gpu,
      q = g.queue
    this.ensure(n)
    const params = new Float32Array(steps * 64)
    for (let i = 0; i < steps; i++) params.set([dt, gravity, n, fields.length, drag, dt * i], i * 64)
    q.writeBuffer(this.params, 0, params)
    q.writeBuffer(this.particles[0], 0, data)
    if (fields.length) q.writeBuffer(this.env, 0, new Float32Array(fields.flat()))
    const encoder = g.createCommandEncoder()
    const pass = encoder.beginComputePass()
    for (let i = 0; i < steps; i++) {
      pass.setBindGroup(0, this.bindings[i % 2], [i * 256])
      for (const pipe of this.pipes) {
        pass.setPipeline(pipe)
        pass.dispatchWorkgroups(Math.ceil(n / 128))
      }
    }
    pass.end()
    encoder.copyBufferToBuffer(this.particles[steps % 2], 0, this.result, 0, data.byteLength)
    q.submit([encoder.finish()])
    await this.result.mapAsync(GPUMapMode.READ, 0, data.byteLength)
    const result = new Float32Array(this.result.getMappedRange(0, data.byteLength).slice(0))
    this.result.unmap()
    return result
  }
}

// Packed, layered prototypes. Length and dynamical time are normalized
// during relaxation, then scaled to the requested mass and radius.
export function lattice(resolution) {
  const pts = [],
    random = rng(5257)
  for (let x = -resolution; x <= resolution; x++)
    for (let y = -resolution; y <= resolution; y++)
      for (let z = -resolution; z <= resolution; z++) {
        if ((x + y + z) & 1 || x * x + y * y + z * z > resolution ** 2) continue
        const r = [x, y, z].map((k) => (k + (random() - 0.5) * 0.12) / resolution)
        pts.push(r)
      }
  const data = new Float32Array(pts.length * STRIDE),
    volume = (4 * PI) / 3 / pts.length
  let total = 0
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i],
      core = dot(p, p) < 0.515 ** 2
    const m = core ? 2.15 : 1
    total += m
    data.set(
      [...p, m, 0, 0, 0, 0, ...p, volume, 1.94 * Math.cbrt(volume), core ? 2.25 : 1.9, 0, core ? 1 : 0],
      i * STRIDE,
    )
  }
  for (let j = 3; j < data.length; j += STRIDE) data[j] /= total
  return data
}

export async function settle(gpu, res) {
  const start = lattice(res)
  const dt = start[12] * 0.058
  let data = await gpu.run(start, dt, 200, 1, [], 0.955)
  const radii = []
  for (let j = 0; j < data.length; j += STRIDE) radii.push(Math.hypot(data[j], data[j + 1], data[j + 2]))
  radii.sort((a, b) => a - b)
  const radius = radii[Math.floor(radii.length * 0.995)] + 0.17 * start[12]
  for (let i = 0; i < data.length; i += STRIDE) {
    for (let k = 0; k < 3; k++) {
      data[i + k] /= radius
      data[i + 4 + k] = 0
      data[i + 8 + k] = data[i + k]
    }
    data[i + 7] = 0
    data[i + 11] /= radius ** 3
    data[i + 12] /= radius
    data[i + 13] *= Math.sqrt(radius)
  }
  return data
}

export function realize(template, body, tag = 0) {
  const data = template.slice(),
    { r, mu, p = O, v = O, axis = Y, spin = 0, heat = 0 } = body
  for (let i = 0; i < data.length; i += STRIDE) {
    const local = mul(data.subarray(i, i + 3), r)
    data.set(add(local, p), i)
    data[i + 3] *= mu
    data.set(add(v, cross(mul(axis, spin), local)), i + 4)
    data[i + 7] = heat
    data[i + 11] *= r ** 3
    data[i + 12] *= r
    data[i + 13] *= Math.sqrt(mu / r)
    data[i + 14] = tag
    if (body.mat != null) data[i + 15] = body.mat
    else if (body.kind === 'gas') data[i + 15] = 4
    else if (body.kind === 'ice' && data[i + 15] !== 1) data[i + 15] = 2
  }
  return data
}
export function pack(parts) {
  const result = new Float32Array(parts.reduce((n, p) => n + p.length, 0))
  let offset = 0
  for (const p of parts) {
    result.set(p, offset)
    offset += p.length
  }
  return result
}
