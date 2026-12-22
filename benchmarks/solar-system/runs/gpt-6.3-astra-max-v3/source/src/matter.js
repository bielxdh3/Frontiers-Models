import { add, sub, mul, len, cross, dot, clamp, advance, zero, rotate, unit } from './math.js'
export const stride = 16,
  CAP = 32768
export const sound = (b) =>
  clamp(Math.sqrt(b.mu / b.r), 0.75, 80) * ([1.7, 2.05, 1.45, 1.28, 1.07][b.mat] || 1.7)
export function lattice(d) {
  const sites = [],
    h = 2 / d,
    n = Math.ceil(d / Math.SQRT2)
  // Face centred cubic packing, sorted into spatially local groups.
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++)
      for (let k = -n; k <= n; k++) {
        if ((i + j + k) & 1) continue
        const r = (Math.hypot(i, j, k) * h) / Math.SQRT2
        if (r > 1 - h * 0.46) continue
        let key = 0
        for (let bit = 0; bit < 7; bit++)
          key |=
            ((((i + 48) >> bit) & 1) | ((((j + 48) >> bit) & 1) << 1) | ((((k + 48) >> bit) & 1) << 2)) <<
            (bit * 3)
        sites.push({ key, p: mul([i, j, k], (h / Math.SQRT2) * (1 - 0.021 * (1 - r * r))) })
      }
  return { h, sites: sites.sort((a, b) => a.key - b.key).map((s) => s.p) }
}
function spread(x) {
  x = (x | (x << 16)) & 0x30000ff
  x = (x | (x << 8)) & 0x300f00f
  x = (x | (x << 4)) & 0x30c30c3
  return (x | (x << 2)) & 0x9249249
}
function spatialOrder(q) {
  const n = q.length / 16,
    keys = new Uint32Array(n),
    order = new Uint32Array(n)
  let bound = 1
  for (let j = 0; j < q.length; j += 16)
    bound = Math.max(bound, Math.abs(q[j]), Math.abs(q[j + 1]), Math.abs(q[j + 2]))
  const scale = 510 / bound
  for (let j = 0; j < n; j++) {
    const k = j * 16
    keys[j] =
      spread(512 + scale * q[k]) |
      (spread(512 + scale * q[k + 1]) << 1) |
      (spread(512 + scale * q[k + 2]) << 2)
    order[j] = j
  }
  return order.sort((a, b) => keys[a] - keys[b])
}
export function fill(b, seed) {
  const { sites, h } = seed,
    data = new Float32Array(sites.length * stride)
  for (let j = 0; j < sites.length; j++) {
    const v = sites[j],
      x = mul(v, b.r),
      vel = cross(mul(b.axis, b.spin), x)
    data.set(
      [
        ...x,
        b.mu / sites.length,
        ...vel,
        b.mat === 3 ? 0.98 : 0,
        ...v,
        h * b.r,
        0,
        len(v) < 0.51 ? 1.1 : 0.1,
        b.mat,
        b.id,
      ],
      stride * j,
    )
  }
  b.cloud = data
}
export function cloudOf(b, points, h) {
  const data = new Float32Array(points.length * stride)
  points.forEach(({ p, v = zero(), t = 0 }, i) =>
    data.set([...p, b.mu / points.length, ...v, t, ...mul(p, 1 / b.r), h, 0, 0, b.mat, b.id], stride * i),
  )
  b.cloud = data
}
export async function shader(device, path, prepend = '') {
  const code = prepend + (await (await fetch(new URL(path, import.meta.url))).text())
  const m = device.createShaderModule({ code, label: path }),
    info = await m.getCompilationInfo()
  const errors = info.messages.filter((m) => m.type === 'error')
  if (errors.length) throw Error(path + ' ' + errors.map((m) => m.lineNum + ' ' + m.message).join('\n'))
  return m
}
export class Solver {
  constructor(device) {
    this.device = device
    this.seeds = new Map()
    this.count = 0
  }
  async init() {
    const d = this.device,
      m = await shader(d, 'matter.wgsl'),
      U = GPUBufferUsage
    const buffer = (size, usage) => d.createBuffer({ size, usage }),
      rw = U.STORAGE | U.COPY_DST | U.COPY_SRC
    this.inputs = [buffer(256 * 96, U.UNIFORM | U.COPY_DST), buffer(64 * 128 * 96, rw)]
    this.io = [buffer(CAP * 64, rw), buffer(CAP * 64, rw)]
    this.grid = buffer((32768 + CAP) * 4, rw)
    this.nodes = buffer(CAP, rw)
    this.order = new Uint32Array(CAP)
    this.permutation = buffer(CAP * 4, rw)
    this.back = buffer(CAP * 64, U.MAP_READ | U.COPY_DST)
    this.data = new Float32Array(CAP * stride)
    this.params = new Float32Array(64 * 96)
    this.params32 = new Uint32Array(this.params.buffer)
    this.frame = new Float32Array(16 * 128 * 96)
    const group = d.createBindGroupLayout({
      entries: [
        'uniform',
        'read-only-storage',
        'read-only-storage',
        'storage',
        'storage',
        'storage',
        'read-only-storage',
      ].map((type, binding) => ({
        binding,
        visibility: GPUShaderStage.COMPUTE,
        buffer: { type, hasDynamicOffset: binding === 0 },
      })),
    })
    const layout = d.createPipelineLayout({ bindGroupLayouts: [group] })
    this.bind = [0, 1].map((i) =>
      d.createBindGroup({
        layout: group,
        entries: [...this.inputs, this.io[i], this.io[1 - i], this.grid, this.nodes, this.permutation].map(
          (buffer, binding) => ({ binding, resource: binding ? { buffer } : { buffer, size: 32 } }),
        ),
      }),
    )
    this.pipes = await Promise.all(
      ['clearGrid', 'build', 'integrate'].map((entryPoint) =>
        d.createComputePipelineAsync({ layout, compute: { module: m, entryPoint } }),
      ),
    )
    return this
  }
  async prep(d) {
    const b = { p: zero(), v: zero(), r: 6371, mu: 398600, phase: 0, spin: 0, axis: [0, 1, 0], mat: 0, id: 1 }
    const s = lattice(d)
    fill(b, s)
    await this.step([b], 12, 65, 1, true)
    s.sites = s.sites.map((_, i) => mul(Array.from(b.cloud.subarray(i * stride, i * stride + 3)), 1 / b.r))
    this.seeds.set(d, s)
  }
  populate(b, d = 20) {
    if (b.cloud) return
    if (!this.seeds.has(d)) this.seeds.set(d, lattice(d))
    const seed = this.seeds.get(d)
    fill(b, seed)
    b.skin = seed.offset
    b.phase0 = b.phase
    b.initial = b.cloud.length
  }
  async step(bodies, dt, steps, g, settle = false) {
    let n = 0,
      cell = 0
    const list = [],
      q = this.device.queue
    for (const [index, b] of bodies.entries())
      if (b.cloud) {
        const end = n + b.cloud.length / stride
        if (end > CAP) throw Error('Particle capacity')
        list.push({ b, n, end })
        this.data.set(b.cloud, n * stride)
        for (let j = n; j < end; j++) this.data[j * stride + 12] = index
        // Rebuild local monopoles as material moves, keeping particle IDs stable for skinning.
        const padded = Math.ceil(end / 32) * 32
        if (!b.spatial || b.spatial.length !== end - n || (b.spatialClock || 0) >= 120) {
          b.spatialClock = 0
          b.spatial = spatialOrder(b.cloud)
        }
        b.spatialClock = (b.spatialClock || 0) + dt * steps
        for (let j = n; j < padded; j++) this.order[j] = j < end ? n + b.spatial[j - n] : j
        n = padded
        this.data.fill(0, end * stride, n * stride)
        cell = Math.max(cell, b.cloud[11] * 1.25)
      }
    this.count = list.reduce((s, l) => s + l.end - l.n, 0)
    if (!n || !steps) return
    let p = this.params,
      f = this.frame
    for (let k = 0; k < steps; k++) {
      const o = k * 64
      p.set([dt, g, cell], o)
      this.params32.set([n, n / 32, bodies.length, Number(settle), k * bodies.length], o + 3)
      const origin = list[0].b,
        loc = origin.p,
        vel = origin.v
      for (const [j, b] of bodies.entries()) {
        const off = (k * bodies.length + j) * 16
        f.set(
          [
            ...sub(b.p, loc),
            b.mu,
            ...sub(b.v, vel),
            b.r,
            0,
            0,
            0,
            +!!b.cloud,
            sound(b),
            b.hole ? 2 : b.star ? 1 : b.frozen ? 3 : 0,
            +(b.loose || b.dust || b.stream || 0),
            b.mat,
          ],
          off,
        )
      }
      const a = advance(bodies, dt, g)
      for (let j = 0; j < bodies.length; j++) f.set(a[j], (k * bodies.length + j) * 16 + 8)
    }
    q.writeBuffer(this.inputs[0], 0, p, 0, steps * 64)
    q.writeBuffer(this.inputs[1], 0, f, 0, steps * bodies.length * 16)
    q.writeBuffer(this.io[0], 0, this.data, 0, n * stride)
    q.writeBuffer(this.permutation, 0, this.order, 0, n)
    const e = this.device.createCommandEncoder(),
      pass = e.beginComputePass()
    for (let k = 0; k < steps; k++) {
      pass.setBindGroup(0, this.bind[k % 2], [k * 256])
      pass.setPipeline(this.pipes[0])
      pass.dispatchWorkgroups(256)
      pass.setPipeline(this.pipes[1])
      pass.dispatchWorkgroups(n / 32)
      pass.setPipeline(this.pipes[2])
      pass.dispatchWorkgroups(Math.ceil(n / 64))
    }
    pass.end()
    e.copyBufferToBuffer(this.io[steps % 2], 0, this.back, 0, n * 64)
    q.submit([e.finish()])
    await this.back.mapAsync(GPUMapMode.READ, 0, n * 64)
    try {
      const result = new Float32Array(this.back.getMappedRange(0, n * 64))
      for (const { b, n, end } of list) {
        b.cloud.set(result.subarray(n * stride, end * stride))
        recenter(b, bodies)
      }
    } finally {
      this.back.unmap()
    }
  }
}
export function recenter(b, bodies) {
  const a = b.cloud
  let mass = 0,
    px = 0,
    py = 0,
    pz = 0,
    vx = 0,
    vy = 0,
    vz = 0,
    out = 0,
    hot = 0
  for (let i = 0; i < a.length; i += stride) {
    const m = a[i + 3]
    if (m <= 0) {
      const sink = bodies[-1 - a[i + 13]]
      if (sink) {
        const dm = a[i + 14] || b.mu / (a.length / stride)
        const incoming = add(b.v, [a[i + 4], a[i + 5], a[i + 6]])
        sink.v = add(sink.v, mul(sub(incoming, sink.v), dm / (sink.mu + dm)))
        const surface = unit(add(sub(b.p, sink.p), a.subarray(i, i + 3)))
        sink.flareDir = surface
        sink.flare = 1
        sink.ripple = 0
        if (sink.cache) {
          const q = sink.cache
          let distance = Infinity,
            index = 0
          for (let j = 0; j < q.length; j += 16) {
            const x = q[j] - surface[0] * sink.r,
              y = q[j + 1] - surface[1] * sink.r,
              z = q[j + 2] - surface[2] * sink.r
            const d = x * x + y * y + z * z
            if (d < distance) {
              index = j
              distance = d
            }
          }
          q[index + 3] += dm
          q[index + 7] = Math.min(3, q[index + 7] + 0.7 + a[i + 7] * 0.5)
          const dv = sub(incoming, sink.v)
          const angular = mul(cross(surface, dv), (2.5 * dm) / (sink.mu * sink.r))
          const spin = add(mul(sink.axis, sink.spin), angular)
          sink.spin = len(spin)
          if (sink.spin > 0) sink.axis = unit(spin)
        }
        sink.mu += dm
      }
      continue
    }
    if (i !== out) a.copyWithin(out, i, i + stride)
    mass += m
    px += a[i] * m
    py += a[i + 1] * m
    pz += a[i + 2] * m
    vx += a[i + 4] * m
    vy += a[i + 5] * m
    vz += a[i + 6] * m
    hot += a[i + 7] * m
    out += stride
  }
  if (out !== a.length) b.cloud = a.slice(0, out)
  if (mass < 1e-21) {
    b.dead = true
    return
  }
  b.mu = mass
  b.hot = hot / mass
  px /= mass
  py /= mass
  pz /= mass
  vx /= mass
  vy /= mass
  vz /= mass
  b.p = add(b.p, [px, py, pz])
  b.v = add(b.v, [vx, vy, vz])
  for (let i = 0; i < out; i += stride) {
    a[i] -= px
    a[i + 1] -= py
    a[i + 2] -= pz
    a[i + 4] -= vx
    a[i + 5] -= vy
    a[i + 6] -= vz
  }
}

// Cache four nearest surface samples per texture vertex for each settled seed.
export function anchors(seeds) {
  const count = 73 * 37,
    values = new Float32Array(seeds.size * count * 12)
  const integers = new Uint32Array(values.buffer)
  let start = 0
  for (const seed of seeds.values()) {
    seed.offset = start + 1
    const candidates = []
    seed.sites.forEach((p, j) => {
      if (len(p) > 1 - 1.48 * seed.h) candidates.push({ p, j })
    })
    for (let y = 0; y <= 36; y++)
      for (let x = 0; x <= 72; x++) {
        const lon = (x * Math.PI) / 36,
          lat = (y * Math.PI) / 36 - Math.PI / 2
        const normal = [Math.cos(lon) * Math.cos(lat), Math.sin(lon) * Math.cos(lat), Math.sin(lat)]
        let best = [10, 10, 10, 10],
          idx = [0, 0, 0, 0]
        for (const { p, j } of candidates) {
          const d = (normal[0] - p[0]) ** 2 + (normal[1] - p[1]) ** 2 + (normal[2] - p[2]) ** 2
          if (d >= best[3]) continue
          let k = 3
          while (k > 0 && best[k - 1] > d) {
            best[k] = best[k - 1]
            idx[k] = idx[k - 1]
            k--
          }
          best[k] = d
          idx[k] = j
        }
        const w = best.map((d) => 1 / d),
          off = start++ * 12
        values.set(normal, off)
        integers.set(idx, off + 4)
        values.set(mul4(w, 1 / w.reduce((a, b) => a + b)), off + 8)
      }
  }
  return values
}
function mul4(v, s) {
  return v.map((x) => x * s)
}
