import { shader, CAP } from './matter.js'
import {
  TAU,
  AU,
  add,
  mul,
  sub,
  unit,
  len,
  dot,
  cross,
  clamp,
  rotate,
  rng,
  smooth,
  mix,
  zero,
} from './math.js'
import { orbit, Z } from './catalog.js'
const alpha = {
  color: { operation: 'add', srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
  alpha: { operation: 'add', srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
}
const plus = { ...alpha, color: { ...alpha.color, dstFactor: 'one' } }
const hdr = 'rgba16float',
  depth = 'depth32float'
const usage = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST
const colors = (view, loadOp = 'clear') => [{ view, loadOp, storeOp: 'store', clearValue: [0, 0, 0, 1] }]
const pass = (enc, view, pipeline, group) => {
  const r = enc.beginRenderPass({ colorAttachments: colors(view) })
  r.setPipeline(pipeline)
  r.setBindGroup(0, group)
  r.draw(3)
  r.end()
}
const mip = (t, i, k = 0) =>
  t.createView({ dimension: '2d', baseMipLevel: i, mipLevelCount: 1, baseArrayLayer: k, arrayLayerCount: 1 })
export class Renderer {
  constructor(device, canvas) {
    this.d = device
    this.canvas = canvas
    this.ctx = canvas.getContext('webgpu')
    this.format = navigator.gpu.getPreferredCanvasFormat()
    this.ctx.configure({ device, format: this.format, alphaMode: 'opaque' })
    this.uniform = new Float32Array(32)
    this.worlds = new Float32Array(128 * 32)
    this.points = new Float32Array(8 * 120000)
    this.grains = new Float32Array(CAP * 16)
    this.exposure = 1
    this.orbits = new Map()
    this.illumination = new Map()
  }
  async init(progress, anchors) {
    const d = this.d
    const buf = (a, u = GPUBufferUsage.STORAGE) =>
      d.createBuffer({ size: a.byteLength, usage: u | GPUBufferUsage.COPY_DST })
    this.U = buf(this.uniform, GPUBufferUsage.UNIFORM)
    this.W = buf(this.worlds)
    this.P = buf(this.points)
    this.G = buf(this.grains)
    this.anchorStart = anchors.length / 12
    this.A = buf(new Float32Array(anchors.length + 96 * 73 * 37 * 12))
    this.uploaded = new Map()
    d.queue.writeBuffer(this.A, 0, anchors)
    const [scene, post] = await Promise.all([shader(d, 'scene.wgsl'), shader(d, 'post.wgsl')])
    const tex = (w, h, n, k = 1) =>
      d.createTexture({ size: [w, h, n], format: 'rgba8unorm', mipLevelCount: k, usage })
    this.low = tex(2048, 1024, 22, 10)
    this.hi = tex(4096, 2048, 9, 11)
    this.flat = tex(4096, 4, 1)
    const sampler = d.createSampler({
      addressModeU: 'repeat',
      magFilter: 'linear',
      minFilter: 'linear',
      mipmapFilter: 'linear',
    })
    this.sm = d.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' })
    const group = d.createBindGroupLayout({
      entries: [
        'uniform',
        'read-only-storage',
        '2d-array',
        '2d-array',
        '2d',
        'sm',
        'read-only-storage',
        'read-only-storage',
        'read-only-storage',
      ].map((s, binding) => ({
        binding,
        visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
        ...(s[0] === '2'
          ? { texture: { viewDimension: s } }
          : s === 'sm'
            ? { sampler: {} }
            : { buffer: { type: s } }),
      })),
    })
    const layout = d.createPipelineLayout({ bindGroupLayouts: [group] })
    this.resources = d.createBindGroup({
      layout: group,
      entries: [
        { buffer: this.U },
        { buffer: this.W },
        this.low.createView(),
        this.hi.createView(),
        this.flat.createView(),
        sampler,
        { buffer: this.P },
        { buffer: this.G },
        { buffer: this.A },
      ].map((resource, binding) => ({ binding, resource })),
    })
    const make = (vertex, fragment, blend = alpha, write = true, topology = 'triangle-list') =>
      d.createRenderPipelineAsync({
        layout,
        vertex: { module: scene, entryPoint: vertex },
        fragment: { module: scene, entryPoint: fragment, targets: [{ format: hdr, blend }] },
        primitive: { topology },
        depthStencil: { format: depth, depthWriteEnabled: write, depthCompare: 'less-equal' },
      })
    const plane = (format, entryPoint = 'shrink') =>
      d.createRenderPipelineAsync({
        layout: 'auto',
        vertex: { module: post, entryPoint: 'full' },
        fragment: { module: post, entryPoint, targets: [{ format }] },
      })
    const list = {
      skin: make('skinV', 'skinF'),
      grain: make('grainV', 'grainF'),
      grit: make('gritV', 'glint', plus, false),
      sky: make('fullscreen', 'sky', alpha, false),
      planet: make('globe', 'surface'),
      halo: make('aura', 'flare', plus, false),
      ring: make('ringVertex', 'rings', alpha, false),
      wave: make('fullscreen', 'wave', plus, false),
      lines: make('track', 'glint', alpha, false, 'line-list'),
      dots: make('splat', 'glint', alpha, false),
      lights: make('splat', 'glint', plus, false),
      mip: plane('rgba8unorm'),
      shrink: plane(hdr),
      finish: plane(this.format, 'finish'),
    }

    await Promise.all(Object.entries(list).map(async ([k, v]) => (this[k] = await v)))
    progress(0.18)
    const large = [0, 3, 4, 5, 9, 11, 12, 13, 'mola']
    const names = [...Array(22).keys(), 'ring', 'mola']
    let count = 0,
      namesTotal = names.length
    const next = async () => {
      while (names.length) {
        const idx = names.shift()
        const response = await fetch(
          new URL('../assets/' + idx + (idx === 'ring' || idx === 'mola' ? '.png' : '.jpg'), import.meta.url),
        )
        const bm = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' })
        const m = large.indexOf(idx),
          layer = m >= 0 ? m : idx === 'ring' ? 0 : idx,
          t = m >= 0 ? this.hi : idx === 'ring' ? this.flat : this.low
        d.queue.copyExternalImageToTexture({ source: bm }, { texture: t, origin: [0, 0, layer] }, [
          bm.width,
          bm.height,
        ])
        bm.close()
        const enc = d.createCommandEncoder()
        for (let i = 1; i < t.mipLevelCount; i++)
          pass(enc, mip(t, i, layer), this.mip, this.downGroup(this.mip, mip(t, i - 1, layer)))
        d.queue.submit([enc.finish()])
        progress(0.18 + (0.81 * ++count) / namesTotal)
      }
    }
    await Promise.all([next(), next(), next()])
    await d.queue.onSubmittedWorkDone()
    progress(1)
  }
  downGroup(pipe, view) {
    return this.d.createBindGroup({
      layout: pipe.getBindGroupLayout(0),
      entries: [
        { binding: 1, resource: view },
        { binding: 3, resource: this.sm },
      ],
    })
  }
  resize() {
    const w = innerWidth,
      h = innerHeight
    if (this.hdr && this.canvas.width === w && this.canvas.height === h) return
    this.canvas.width = w
    this.canvas.height = h
    for (const t of [this.hdr, this.depth, this.glow]) t?.destroy()
    const tex = (format, w, h, mipLevelCount = 1) =>
      this.d.createTexture({ format, size: [w, h], usage, mipLevelCount })
    this.hdr = tex(hdr, w, h)
    this.depth = tex(depth, w, h)
    this.glow = tex(hdr, Math.floor(w / 2), Math.floor(h / 2), 6)
    this.blur = Array.from({ length: 6 }, (_, i) => [
      mip(this.glow, i),
      this.downGroup(this.shrink, i === 0 ? this.hdr.createView() : mip(this.glow, i - 1)),
    ])
    this.finalGroup = this.d.createBindGroup({
      layout: this.finish.getBindGroupLayout(0),
      entries: [{ buffer: this.U }, this.hdr.createView(), this.glow.createView(), this.sm].map(
        (resource, binding) => ({ binding, resource }),
      ),
    })
  }
  dot(p, r, c, a) {
    if (this.n >= 120000) return
    const v = this.points,
      j = this.n++ * 8,
      x = this.cam.eye,
      s = 1 / this.cam.dist
    v[j] = (p[0] - x[0]) * s
    v[j + 1] = (p[1] - x[1]) * s
    v[j + 2] = (p[2] - x[2]) * s
    v[j + 3] = r < 0 ? r : r * s
    v[j + 4] = c[0]
    v[j + 5] = c[1]
    v[j + 6] = c[2]
    v[j + 7] = a
  }
  paths(bodies, game) {
    const cam = this.cam,
      alpha = 0.195 * smooth(Math.log(cam.span / 1e8) * 0.53)
    if (alpha && !game.edited)
      for (const b of bodies) {
        const parent = bodies.find((x) => x.key === b.parent)
        if (!parent?.star || (b.id >= 19 && b.id !== 22)) continue
        let path = this.orbits.get(b.key)
        if (!path) {
          path = Array.from({ length: 321 }, (_, i) => orbit(b, parent, (TAU * i) / 320)[0])
          this.orbits.set(b.key, path)
        }
        let prev
        for (const p of path) {
          const pt = cam.map(add(parent.p, p))
          if (prev) {
            this.dot(prev, 0, [0.18, 0.23, 0.29], alpha)
            this.dot(pt, 0, [0.18, 0.23, 0.29], alpha)
          }
          prev = pt
        }
      }
    if (game.path)
      for (let i = 1; i < game.path.length; i++) {
        this.dot(game.path[i - 1], 0, [1, 0.63, 0.25], 0.84)
        this.dot(game.path[i], 0, [1, 0.63, 0.25], 0.84)
      }
    this.lineEnd = this.n
  }
  features(bodies, game) {
    const cam = this.cam,
      rand = rng(),
      clock = game.time
    const sun = bodies.find((o) => o.star)
    this.rockEnd = this.n
    if (game.rocks) {
      const q = game.rocks,
        opacity = smooth((cam.span - 8e7) / 8e8) * (1 - 0.83 * cam.scale)
      if (opacity || game.debug)
        for (let j = 0; j < q.length; j += 12)
          if (q[j + 3] > 0) {
            const point = cam.map([q[j] + q[j + 8], q[j + 1] + q[j + 9], q[j + 2] + q[j + 10]])
            this.dot(
              point,
              game.debug ? -1.44 : -q[j + 7],
              game.debug ? [0.23, 0.48, 1] : [0.65, 0.58, 0.5],
              game.debug ? 1 : q[j + 3] * opacity,
            )
          }
      this.rockEnd = this.n
    } else if (game.belt && sun && cam.span > 8e7) {
      const opacity = smooth((cam.span - 8e7) / 8e8) * (1 - 0.83 * cam.scale)
      for (let i = 0; i < 5600; i++) {
        const d = AU * (2.08 + 0.97 * rand() + 0.32 * rand()),
          a = rand() * TAU + clock * Math.sqrt(sun.mu / (d * d * d))
        const p = cam.map(add(sun.p, [d * Math.cos(a), d * Math.sin(a), d * 0.041 * (rand() + rand() - 1)]))
        this.dot(p, -(0.53 + rand() ** 4 * 1.36), [0.65, 0.58, 0.5], (0.045 + 0.31 * rand()) * opacity)
      }
    }
    for (const b of bodies) {
      if (!b.ring || !b.visible || b.px < 4 || b.disrupted) continue
      const delta = sub(cam.eye, b.pos)
      const altitude = Math.abs(dot(delta, b.axis)) / b.draw
      if (altitude > 0.14) continue
      const ex = unit(cross(b.axis, Z)),
        ey = cross(b.axis, ex)
      const range = len(delta) / b.draw,
        phi = Math.atan2(dot(delta, ey), dot(delta, ex))
      const rand = rng(b.key + 230)
      for (let j = 0; j < 42000; j++) {
        const R = mix(b.ring[0], b.ring[1], rand())
        if (R > 2.01 && R < 2.07) continue
        const t = TAU * rand() + clock * Math.sqrt(b.mu / (R * b.r) ** 3)
        const size = (0.00034 + 0.0044 * rand() ** 9) * b.draw
        const p = add(
          b.pos,
          add(
            mul(add(mul(ex, Math.cos(t)), mul(ey, Math.sin(t))), b.draw * R),
            mul(b.axis, b.draw * (rand() - 0.5) * 0.005),
          ),
        )
        const c = rand() * 0.63 + 0.105
        this.dot(p, size, [c * 0.89, c * 0.92, c], -1)
      }
    }
    this.pointEnd = this.n
    for (const b of bodies) {
      if (!b.visible || b.px < 1 || b.cloud) continue
      const R = b.draw
      if ([11, 16].includes(b.id) && b.px > 28) {
        const io = b.id === 11
        let axis = io ? unit(add(mul(cam.right, -0.83), mul(cam.up, 0.6))) : mul(b.axis, -1)
        const a = unit(cross(axis, cam.fwd)),
          k = cross(axis, a)
        const rand = rng(120)
        for (let i = 0; i < 9900; i++) {
          let u = (rand() + clock * 0.00096) % 1
          const branch = i % 8
          const v = io ? 0.146 * (4 * u * (1 - u)) * (0.6 + rand() * 0.4) : u * (0.1 + 0.23 * rand())
          const s = io
            ? (rand() + rand() - 1) * 0.37 * u
            : (branch - 3.5) * (0.037 + v * 0.076) +
              0.019 * Math.sin(branch * 9 + v * 11) +
              (rand() + rand() - 1) * (0.014 + 0.31 * v)
          const p = add(b.pos, mul(add(mul(axis, 1 + v), add(mul(a, s), mul(k, (rand() - 0.5) * 0.08))), R))
          this.dot(
            p,
            -(0.78 + rand() * 2.6),
            io ? [0.29, 0.6, 1] : [0.67, 0.86, 1],
            (1 - u) ** 1.5 * (io ? 0.038 : 0.026) * (io ? 1 : 0.73 + 0.32 * Math.sin(branch * 11)),
          )
        }
      }
      if (b.id === 22 && sun) {
        const dir = unit(sub(b.pos, sun.pos)),
          normal = unit(cross(dir, Z))
        const scale = Math.max(b.draw, cam.span * 0.003)
        for (let i = 0; i < 5200; i++) {
          const t = rand(),
            blue = i % 2 === 0
          const s = (rand() + rand() - 1) * t * (blue ? 0.8 : 3.2)
          const p = add(
            b.pos,
            mul(
              add(
                mul(dir, t * (blue ? 21 : 14)),
                add(mul(normal, s + (blue ? 0 : 4 * t * t)), mul(Z, s * rand())),
              ),
              scale,
            ),
          )
          this.dot(p, -2.7, blue ? [0.15, 0.5, 1] : [1, 0.78, 0.47], 0.1 * (1 - t))
        }
      }
    }
  }
  draw(game) {
    this.resize()
    const { bodies, cam } = game,
      d = this.d
    this.cam = cam
    this.n = 0
    this.ng = 0
    const visibleKeys = new Set(bodies.map((b) => b.key))
    for (const k of this.illumination.keys()) if (!visibleKeys.has(k)) this.illumination.delete(k)
    for (const k of this.orbits.keys()) if (!visibleKeys.has(k)) this.orbits.delete(k)
    const stars = bodies.filter((o) => o.star),
      hole = bodies.find((b) => b.hole && b.visible)
    let exposure = 1.07
    for (const [i, b] of bodies.entries()) {
      const sun = stars.find((o) => o !== b)
      const dir = sun ? unit(sub(sun.p, b.p)) : unit([-1, -0.86, 0.44])
      const prev = this.illumination.get(b.key)
      const source = sun?.key || 0
      if (!prev || prev.source !== source)
        this.illumination.set(b.key, { source, start: game.elapsed, dir: prev?.last || dir })
      const state = this.illumination.get(b.key)
      const f = smooth((game.elapsed - state.start) / 0.72)
      const l = (state.last = unit(add(mul(state.dir, 1 - f), mul(dir, f))))
      const rel = mul(sub(b.pos, cam.eye), 1 / cam.dist)
      if (b.star && b.visible) exposure = Math.min(exposure, mix(1.02, 0.73, smooth(b.px / 286)))
      const tool = b.xray
        ? add(mul(cam.right, Math.sin(b.xray)), mul(cam.fwd, -Math.cos(b.xray)))
        : b.flareDir || Z
      const base = i * 32
      if (b.shape && b.cloud?.length === b.initial) {
        b.skin = 1 + this.anchorStart + i * 73 * 37
        if (this.uploaded.get(i) !== b.shape) {
          d.queue.writeBuffer(this.A, (b.skin - 1) * 48, b.shape)
          this.uploaded.set(i, b.shape)
        }
      }
      this.worlds.set(
        [
          ...rel,
          b.draw / cam.dist,
          ...b.axis,
          b.phase,
          ...l,
          b.star ? b.ripple || 0 : b.phase0 || 0,
          b.id,
          b.map,
          b.star ? 1 : b.hole ? 2 : 0,
          +!!b.cloud,
          ...(b.disrupted ? [0, 0, 0] : b.ring || [0, 0, 0]),
          this.ng,
          b.mat,
          +!!b.changed,
          game.paused ? 0 : (b.spin * game.rate) / 60,
          b.px,
          ...tool,
          b.xray ? (b.star ? 1 : -1) : b.cloud && b.cloud.length === b.initial ? b.skin || 0 : 0,
          b.flare,
          b.collapse ?? 1,
          b.star ? b.flat || 0 : b.settled ? 1 : b.loose ? 2 : 0,
          b.r,
        ],
        base,
      )
      if (b.cloud) {
        this.grains.set(b.cloud, this.ng * 16)
        for (let k = this.ng * 16; k < this.ng * 16 + b.cloud.length; k += 16) this.grains[k + 12] = i
        this.ng += b.cloud.length / 16
      }
    }
    if (game.debug)
      for (const [i, b] of bodies.entries())
        if (b.band && this.ng + b.band.length / 16 <= CAP) {
          this.grains.set(b.band, this.ng * 16)
          for (let k = this.ng * 16; k < this.ng * 16 + b.band.length; k += 16) this.grains[k + 12] = i
          this.ng += b.band.length / 16
        }
    this.exposure = mix(this.exposure, exposure, 0.058)
    this.paths(bodies, game)
    this.features(bodies, game)
    this.physical = this.ng + this.rockEnd - this.lineEnd
    const U = this.uniform,
      nova = game.nova
    U.set([
      ...cam.right,
      cam.tan * cam.aspect,
      ...cam.up,
      cam.tan,
      ...cam.fwd,
      cam.dist,
      innerWidth,
      innerHeight,
      cam.focal,
      this.exposure,
      bodies.length,
      +game.debug,
      cam.span,
      game.rate,
      ...(hole && !game.debug ? [hole.sx, hole.sy, Math.max(hole.px, 1), 1] : [0, 0, 1, 0]),
      ...(nova
        ? [...mul(sub(cam.map(nova.p), cam.eye), 1 / cam.dist), len(cam.map([nova.r, 0, 0])) / cam.dist]
        : [0, 0, 0, 0]),
      game.time / 600,
      game.elapsed,
      0,
      0,
    ])
    d.queue.writeBuffer(this.U, 0, U)
    if (bodies.length) d.queue.writeBuffer(this.W, 0, this.worlds, 0, bodies.length * 32)
    if (this.n) d.queue.writeBuffer(this.P, 0, this.points, 0, this.n * 8)
    if (this.ng) d.queue.writeBuffer(this.G, 0, this.grains, 0, this.ng * 16)
    const e = d.createCommandEncoder()
    const draw = e.beginRenderPass({
      colorAttachments: colors(this.hdr.createView()),
      depthStencilAttachment: {
        view: this.depth.createView(),
        depthLoadOp: 'clear',
        depthClearValue: 1,
        depthStoreOp: 'store',
      },
    })
    draw.setBindGroup(0, this.resources)
    const run = (pipe, vertices, n = 1, start = 0) => {
      if (!n) return
      draw.setPipeline(pipe)
      draw.draw(vertices, n, 0, start)
    }
    if (!game.debug) {
      run(this.sky, 3)
      if (this.lineEnd) run(this.lines, this.lineEnd)
      run(this.halo, 6, bodies.length)
      run(this.planet, 6, bodies.length)
      run(this.ring, 6, bodies.length)
      run(this.dots, 6, this.pointEnd - this.lineEnd, this.lineEnd)
      run(this.lights, 6, this.n - this.pointEnd, this.pointEnd)
      if (nova?.r > 0) run(this.wave, 3)
    }
    if (game.debug) run(this.dots, 6, this.rockEnd - this.lineEnd, this.lineEnd)
    if (this.ng) {
      if (!game.debug)
        for (const [i, b] of bodies.entries())
          if (b.cloud && b.skin && b.cloud.length === b.initial && !b.xray) run(this.skin, 72 * 36 * 6, 1, i)
      run(this.grain, 6, this.ng)
      if (!game.debug) run(this.grit, 6, this.ng * 14)
    }
    draw.end()
    for (const [view, g] of this.blur) pass(e, view, this.shrink, g)
    pass(e, this.ctx.getCurrentTexture().createView(), this.finish, this.finalGroup)
    d.queue.submit([e.finish()])
  }
}
