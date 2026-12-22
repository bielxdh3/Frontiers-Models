import { rng, TAU, AU, add, sub, mul, dot, unit } from './math.js'
import { shader } from './matter.js'
export const rockCount = 5600
export function populateBelt(sun, time) {
  const rand = rng(),
    q = new Float32Array(rockCount * 12)
  for (let i = 0; i < q.length; i += 12) {
    const r = AU * (2.08 + 0.97 * rand() + 0.32 * rand()),
      theta = rand() * TAU + time * Math.sqrt(sun.mu / r ** 3)
    const lat = 0.041 * (rand() + rand() - 1),
      h = Math.sqrt(1 - lat * lat)
    const p = add(sun.p, mul([Math.cos(theta) * h, Math.sin(theta) * h, lat], r))
    const v = add(sun.v, mul([-Math.sin(theta), Math.cos(theta), 0], Math.sqrt(sun.mu / r)))
    const size = 0.53 + rand() ** 4 * 1.36,
      albedo = 0.045 + 0.31 * rand()
    q.set([...p, albedo, ...v, size, ...sub(p, p.map(Math.fround)), 0], i)
  }
  return q
}
export class Belt {
  async init(d) {
    this.d = d
    const U = GPUBufferUsage,
      size = rockCount * 48
    const buf = (size, usage) => d.createBuffer({ size, usage })
    this.q = buf(size, U.COPY_DST | U.STORAGE | U.COPY_SRC)
    this.m = buf(128 * 32, U.COPY_DST | U.STORAGE)
    this.tick = buf(16, U.COPY_DST | U.UNIFORM)
    this.result = buf(size, U.COPY_DST | U.MAP_READ)
    this.mass = new Float32Array(128 * 8)
    this.pipeline = await d.createComputePipelineAsync({
      layout: 'auto',
      compute: { module: await shader(d, 'orbits.wgsl'), entryPoint: 'drift' },
    })
    this.resources = d.createBindGroup({
      layout: this.pipeline.getBindGroupLayout(0),
      entries: [this.q, this.m, this.tick].map((buffer, binding) => ({ binding, resource: { buffer } })),
    })
    return this
  }
  async step(q, bodies, dt, gravity) {
    if (!dt || !q) return
    const d = this.d
    bodies.forEach((b, i) => this.mass.set([...b.p, b.mu, ...b.v, b.r], i * 8))
    const t = new Float32Array([dt, gravity, 0, 0])
    new Uint32Array(t.buffer).set([bodies.length, Math.max(1, Math.ceil(dt / 3600))], 2)
    d.queue.writeBuffer(this.tick, 0, t)
    d.queue.writeBuffer(this.q, 0, q)
    d.queue.writeBuffer(this.m, 0, this.mass)
    const e = d.createCommandEncoder(),
      pass = e.beginComputePass()
    pass.setPipeline(this.pipeline)
    pass.setBindGroup(0, this.resources)
    pass.dispatchWorkgroups(Math.ceil(rockCount / 64))
    pass.end()
    e.copyBufferToBuffer(this.q, 0, this.result, 0, q.byteLength)
    d.queue.submit([e.finish()])
    await this.result.mapAsync(GPUMapMode.READ)
    try {
      q.set(new Float32Array(this.result.getMappedRange()))
    } finally {
      this.result.unmap()
    }
    for (let i = 0; i < q.length; i += 12)
      if (q[i + 3] < 0) {
        const host = bodies[-1 - q[i + 3]],
          m = 0.0000012 * q[i + 7] ** 3
        if (host) {
          host.v = add(host.v, mul(sub(q.subarray(i + 4, i + 7), host.v), m / (m + host.mu)))
          host.mu += m
          host.flareDir = mul(q.subarray(i + 8, i + 11), -1)
          host.flare = 0.35
          host.ripple = 0
        }
        q[i + 3] = 0
      }
  }
}
