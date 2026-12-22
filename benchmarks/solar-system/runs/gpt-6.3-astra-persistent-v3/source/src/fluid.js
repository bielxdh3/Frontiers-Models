import { buffer, shader, group } from './gpu.js'
import { pipeline, alpha } from './render.js'
import { rotate, X, Y, Z, O, mul } from './math.js'
import { STRIDE } from './matter.js'

function rotation(axis, a) {
  const x = rotate(X, axis, a),
    y = rotate(Y, axis, a),
    z = rotate(Z, axis, a)
  return (p, q, r, out, i) => {
    out[i] = p * x[0] + q * y[0] + r * z[0]
    out[i + 1] = p * x[1] + q * y[1] + r * z[1]
    out[i + 2] = p * x[2] + q * y[2] + r * z[2]
  }
}

export class Fluid {
  constructor(renderer) {
    this.r = renderer
    this.g = renderer.g
  }
  async init() {
    const g = this.g,
      r = this.r
    const [build, shading] = await Promise.all([
      shader(g, 'volume'),
      shader(g, 'fluid', r.shared + '\n' + r.surfaces),
    ])
    const size = [96, 96, 96]
    const volume = () =>
      g.createTexture({
        size,
        dimension: '3d',
        format: 'rgba16float',
        usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
      })
    this.field = volume()
    this.delta = volume()
    this.uniform = buffer(g, 256 * 512, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST)
    this.counts = buffer(g, 4096 * 4, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST)
    this.entries = buffer(g, 4096 * 768 * 4, GPUBufferUsage.STORAGE)
    const binding = (descs, visibility) =>
      g.createBindGroupLayout({ entries: descs.map((item, binding) => ({ binding, visibility, ...item })) })
    const storage = { buffer: { type: 'storage' } },
      read = { buffer: { type: 'read-only-storage' } }
    const store = { storageTexture: { access: 'write-only', format: 'rgba16float', viewDimension: '3d' } }
    const tex = { texture: { viewDimension: '3d' } }
    this.computeLayout = binding(
      [read, storage, storage, store, store, { buffer: { type: 'uniform', hasDynamicOffset: true } }],
      GPUShaderStage.COMPUTE,
    )
    const layout = g.createPipelineLayout({ bindGroupLayouts: [this.computeLayout] })
    const surface = binding(
      [read, tex, tex, { sampler: {} }],
      GPUShaderStage.FRAGMENT | GPUShaderStage.VERTEX,
    )
    const paint = g.createPipelineLayout({ bindGroupLayouts: [r.globalLayout, r.surfaceLayout, surface] })
    const compute = (entryPoint) =>
      g.createComputePipelineAsync({ layout, compute: { module: build, entryPoint } })
    const [scatter, fill, liquid, grains] = await Promise.all([
      compute('scatter'),
      compute('sampleField'),
      pipeline(g, paint, shading, 'boxVertex', 'interfaceSurface', alpha, true),
      pipeline(g, paint, shading, 'particleVertex', 'grainFrag', alpha, true),
    ])
    Object.assign(this, { scatter, fill, liquid, grains })
    this.sampler = g.createSampler({ minFilter: 'linear', magFilter: 'linear' })
    this.ensure(32768)
    return this
  }
  ensure(count) {
    if (this.data?.length >= count * 16) return
    const g = this.g
    this.data = new Float32Array(16 * count)
    this.parcels?.destroy()
    this.parcels = buffer(g, this.data.byteLength, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST)
    const field = this.field.createView(),
      delta = this.delta.createView()
    this.compute = g.createBindGroup({
      layout: this.computeLayout,
      entries: [
        { buffer: this.parcels },
        { buffer: this.counts },
        { buffer: this.entries },
        field,
        delta,
        { buffer: this.uniform, size: 32 },
      ].map((resource, binding) => ({ binding, resource })),
    })
    this.material = group(g, this.liquid, [this.parcels, field, delta, this.sampler], 2)
  }
  resize() {}
  prepare(cam, world, options) {
    const frames = cam.frames.filter((f) => f.body.matter)
    this.jobs = []
    this.count = 0
    this.ensure(frames.reduce((n, f) => n + f.body.matter.length / 16, 0))
    const params = new Float32Array(64 * frames.length),
      words = new Uint32Array(params.buffer)
    const out = this.data
    for (const f of frames) {
      const b = f.body,
        d = b.matter
      const offset = mul(b.offset || O, 1 / b.r)
      const grid = f.rad > 110 && d.length > 6000 ? 96 : 64
      const ij = this.jobs.length * 64
      words.set([this.count, d.length / 16, grid, 0], ij)
      const phi = b.angle - (b.surfaceAngle || 0),
        spin = b.frozen ? b.angle - b.freezeAngle : 0
      const rest = rotation(b.axis, phi),
        turn = rotation(b.axis, spin)
      const center = spin ? rotate(offset, b.axis, spin) : offset
      params.set([...center, b.cloud || b.unstructured ? 0 : 1], ij + 4)
      const meta = new Float32Array([...center, grid / 96])
      this.g.queue.writeBuffer(this.r.bodies, f.index * 256 + 224, meta)
      const job = { f, grid, offset: this.jobs.length * 256, n: d.length / 16, start: this.count }
      for (let k = 0, i = this.count * 16; k < d.length; k += STRIDE, i += 16) {
        const radius = 1 / b.r
        turn(d[k] * radius, d[k + 1] * radius, d[k + 2] * radius, out, i)
        const material = Math.floor(d[k + 15])
        out[i + 3] = d[k + 7] * (material === 4 ? 0.046 : material === 2 ? 1.55 : 1)
        rest(d[k + 8], d[k + 9], d[k + 10], out, i + 4)
        out[i + 7] = d[k + 12] * radius
        out[i + 8] = (3.3422538 * d[k + 11]) / d[k + 12] ** 3
        out[i + 9] = d[k + 14]
        out[i + 10] = d[k + 15]
        out[i + 11] = f.index
        out[i + 12] = d[k + 4]
        out[i + 13] = d[k + 5]
        out[i + 14] = d[k + 6]
        out[i + 15] = b.cloud || b.loose ? 1 : 0
      }
      this.jobs.push(job)
      this.count += job.n
    }
    if (this.count) {
      this.g.queue.writeBuffer(this.parcels, 0, out, 0, this.count * 16)
      this.g.queue.writeBuffer(this.uniform, 0, params)
    }
  }
  draw(encoder, cam, world, options) {
    if (!this.count) return
    const r = this.r
    const attachment = {
      colorAttachments: [{ view: r.sceneView, loadOp: 'load', storeOp: 'store' }],
      depthStencilAttachment: { view: r.depthView, depthLoadOp: 'load', depthStoreOp: 'store' },
    }
    const pass = (pipe, key) => {
      const p = encoder.beginRenderPass(attachment)
      p.setPipeline(pipe)
      p.setBindGroup(0, r.global)
      p.setBindGroup(1, r.materials[key] || r.materials.moon)
      p.setBindGroup(2, this.material)
      return p
    }
    if (!options.debug)
      for (const job of this.jobs) {
        if (job.f.body.cloud || job.f.body.loose || job.f.rad < 0.4 || job.f.z <= 0) continue
        encoder.clearBuffer(this.counts)
        const c = encoder.beginComputePass()
        c.setPipeline(this.scatter)
        c.setBindGroup(0, this.compute, [job.offset])
        c.dispatchWorkgroups(Math.ceil(job.n / 128))
        c.setPipeline(this.fill)
        const n = job.grid / 4
        c.dispatchWorkgroups(n, n, n)
        c.end()
        const p = pass(this.liquid, job.f.body.key)
        p.draw(6, 1, 0, job.f.index)
        p.end()
      }
    const p = pass(this.grains, 'earth')
    p.draw(6, this.count * (options.debug ? 1 : 40))
    p.end()
  }
}
