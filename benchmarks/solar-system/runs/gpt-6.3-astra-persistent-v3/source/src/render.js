import { paintDust } from './grains.js'
import {
  TAU,
  AU,
  DAY,
  X,
  Y,
  Z,
  add,
  sub,
  len,
  mul,
  dot,
  norm,
  cross,
  dist,
  mad,
  rotate,
  clamp,
  smooth,
  mix,
  rng,
} from './math.js'
import { catalog, isStar, isMinor, isMoon } from './catalog.js'
import { elements } from './impact.js'
import { textures, alias, MAPKEYS, sampleFlags } from './textures.js'
import { shader, buffer, group } from './gpu.js'

export const hdr = 'rgba16float'
export const alpha = {
  color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
  alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
}
export const additive = {
  color: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
  alpha: { srcFactor: 'zero', dstFactor: 'one', operation: 'add' },
}
export const depth = (write = false) => ({
  format: 'depth32float',
  depthWriteEnabled: write,
  depthCompare: 'less-equal',
})
export const attr = (n, stepMode = 'instance') => ({
  arrayStride: n * 16,
  stepMode,
  attributes: Array.from({ length: n }, (_, i) => ({
    shaderLocation: i,
    format: 'float32x4',
    offset: 16 * i,
  })),
})
export function pipeline(g, layout, module, vert, frag, blend, write = false, buffers = [], format = hdr) {
  return g.createRenderPipelineAsync({
    layout,
    vertex: { module, entryPoint: vert, buffers },
    fragment: { module, entryPoint: frag, targets: [{ format, blend }] },
    ...(write === null ? {} : { depthStencil: depth(write) }),
  })
}
const skyTints = {
  earth: [0.15, 0.41, 1.15, 1.24],
  venus: [0.86, 0.67, 0.36, 1.35],
  mars: [0.82, 0.35, 0.13, 0.24],
  jupiter: [0.9, 0.76, 0.68, 0.23],
  saturn: [0.9, 0.78, 0.57, 0.32],
  uranus: [0.41, 0.77, 1, 0.48],
  neptune: [0.26, 0.62, 1, 0.53],
  titan: [1, 0.52, 0.14, 1.28],
  pluto: [0.26, 0.47, 0.86, 0.25],
}
import { program as source } from './resources.js'
const store = (g, n) => buffer(g, n, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST)
const vb = (g, n) => buffer(g, n, GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST)
function bindLayout(g, defs) {
  return g.createBindGroupLayout({
    entries: defs.map((desc, binding) => ({
      binding,
      visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
      ...desc,
    })),
  })
}
export function viewAt(tex, i = 0) {
  return tex.createView({ baseMipLevel: i, mipLevelCount: 1 })
}
export class Renderer {
  constructor(gpu, canvas) {
    this.g = gpu
    this.canvas = canvas
    this.ctx = canvas.getContext('webgpu')
    this.format = navigator.gpu.getPreferredCanvasFormat()
    this.ctx.configure({ device: gpu, format: this.format, alphaMode: 'opaque' })
    this.lines = new Float32Array(12 * 14000)
    this.dots = new Float32Array(8 * 80000)
    this.exposure = 1
    this.starlight = null
    this.makeBelt()
  }
  async init(progress = () => {}) {
    const g = this.g
    this.frame = buffer(g, 128, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST)
    this.bodies = store(g, 256 * 1024)
    this.lineBuffer = vb(g, this.lines.byteLength)
    this.dotBuffer = vb(g, this.dots.byteLength)
    this.postSample = g.createSampler({ minFilter: 'linear', magFilter: 'linear', mipmapFilter: 'linear' })
    const imagesPromise = textures(g, progress)
    const global = bindLayout(g, [
      { buffer: { type: 'uniform' } },
      { buffer: { type: 'read-only-storage' } },
      { sampler: {} },
      ...Array(5).fill({ texture: {} }),
    ])
    const local = bindLayout(g, [{ texture: {} }])
    this.globalLayout = global
    this.surfaceLayout = local
    const layout = g.createPipelineLayout({ bindGroupLayouts: [global, local] })
    const [shared, surfaces] = await Promise.all([source('common'), source('surfaces')])
    this.shared = shared
    this.surfaces = surfaces
    const [space, planet, post, ice] = await Promise.all([
      shader(g, 'sky', shared),
      shader(g, 'planet', shared + '\n' + surfaces),
      shader(g, 'reduce'),
      shader(g, 'ice', shared),
    ])
    this.shell = await pipeline(g, layout, planet, 'blastCard', 'blast', additive, false)
    this.ice = pipeline(g, layout, ice, 'iceVertex', 'iceFragment', alpha, true)
    const skyPipe = (vs, fs, blend, count = 0) =>
      pipeline(g, layout, space, vs, fs, blend, false, count ? [attr(count)] : [])
    const worldPipe = (vs, fs, write) => pipeline(g, layout, planet, vs, fs, alpha, write)
    const [sky, stars, globe, ring, trail, mote, tail, down, finish, tex] = await Promise.all([
      skyPipe('full', 'space'),
      skyPipe('starVertex', 'spark', additive),
      worldPipe('disk', 'globe', true),
      worldPipe('ringCard', 'ringBand', false),
      skyPipe('trail', 'trailColor', alpha, 3),
      skyPipe('mote', 'pebble', alpha, 2),
      skyPipe('tailVertex', 'tailColor', additive),
      pipeline(g, 'auto', post, 'full', 'reduce', undefined, null),
      pipeline(g, 'auto', post, 'full', 'finish', undefined, null, [], this.format),
      imagesPromise,
    ])
    Object.assign(this, { sky, stars, globe, ring, trail, mote, tail, down, finish })
    const { images, sampler } = tex
    this.ice = await this.ice
    this.images = images
    this.global = group(g, sky, [
      this.frame,
      this.bodies,
      sampler,
      images.sky,
      images.night,
      images.clouds,
      images.mola,
      images.rings,
    ])
    this.materials = {}
    for (const key of MAPKEYS) this.materials[key] = group(g, globe, [images[alias[key] || key]], 1)
    this.resize()
    return this
  }
  resize() {
    let width = this.canvas.clientWidth,
      height = this.canvas.clientHeight
    const ratio = Math.min(1.5, window.devicePixelRatio || 1, 3072 / Math.max(width, height))
    width = Math.max(1, Math.round(width * ratio))
    height = Math.max(1, Math.round(height * ratio))
    if (this.width === width && this.height === height) return
    this.canvas.width = this.width = width
    this.canvas.height = this.height = height
    const g = this.g
    this.color?.destroy()
    this.depthTex?.destroy()
    this.blur?.destroy()
    const dim = { size: [width, height], format: hdr, usage: sampleFlags() }
    this.color = g.createTexture(dim)
    this.depthTex = g.createTexture({
      size: dim.size,
      format: 'depth32float',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    const lw = Math.max(1, width >> 1),
      lh = Math.max(1, height >> 1)
    const levels = Math.min(7, Math.floor(Math.log2(Math.max(lw, lh))) + 1)
    this.blur = g.createTexture({ ...dim, size: [lw, lh], mipLevelCount: levels })
    this.sceneView = this.color.createView()
    this.depthView = this.depthTex.createView()
    this.layers = []
    let prev = this.sceneView
    for (let k = 0; k < levels; k++) {
      const view = viewAt(this.blur, k)
      this.layers.push({ view, bg: group(g, this.down, [this.postSample, prev]) })
      prev = view
    }
    this.final = group(g, this.finish, [
      this.postSample,
      this.sceneView,
      this.blur.createView(),
      this.frame,
      this.depthView,
    ])
    this.effects?.resize()
  }
  makeBelt() {
    const next = rng(3456)
    this.belt = Array.from({ length: 5300 }, () => {
      const a = 2.06 + (1.24 * (next() + next() + next())) / 3
      const phi = TAU * next(),
        i = (next() + next() - 1) * 0.23
      return {
        a: a * AU,
        n: TAU / (365.25 * DAY * a ** 1.5),
        phase: phi,
        slope: i,
        node: TAU * next(),
        lum: next(),
        size: next(),
      }
    })
  }
  dot(x, y, z, size, r, g, b, a) {
    if (
      x < -size ||
      x > this.width + size ||
      y < -size ||
      y > this.height + size ||
      z <= 0 ||
      this.nd + 8 > this.dots.length
    )
      return
    this.dots.set([x, y, z, size, r, g, b, a], this.nd)
    this.nd += 8
  }
  segment(p, q, brightness, w = 1) {
    if (!p || !q || p[2] <= 0 || q[2] <= 0 || this.nl >= this.lines.length) return
    const tint = brightness
    this.lines.set(
      [p[0], p[1], p[2], w, q[0], q[1], q[2], w, 0.147 * tint, 0.181 * tint, 0.24 * tint, 0.64],
      this.nl,
    )
    this.nl += 12
  }
  tracks(cam, world, debug) {
    this.nl = this.nd = 0
    if (debug) return
    const overview = smooth(1e7, 2.6e8, cam.range)
    const sun = world.bodies.find(isStar)
    for (const f of cam.frames) {
      const b = f.body,
        parent = cam.byId.get(b.parent)
      if (!parent || b.cloud || b.matter || b.kind === 'comet' || !world.gravity) continue
      const sat = isMoon(b)
      let alpha = sat
        ? smooth(parent.r * 5, parent.r * 28, cam.range) *
          (1 - smooth(parent.r * 350, parent.r * 650, cam.range))
        : overview
      if (alpha < 0.004) continue
      if (isMinor(b)) alpha *= 0.14
      const delta = sub(b.p, parent.body.p)
      const o = elements(delta, sub(b.v, parent.body.v), (b.mu + parent.body.mu) * world.gravity)
      if (!Number.isFinite(o.e) || o.e > 0.988 || o.a <= 0 || o.l < 1 || o.a > AU * 100) continue
      const px = norm(o.e > 1e-6 ? o.peri : delta),
        py = cross(o.normal, px)
      const ratio = sat ? dist(f.p, parent.p) / len(delta) : 1
      const steps = sat ? 128 : 256
      let last
      for (let j = 0; j <= steps; j++) {
        const angle = (j / steps) * TAU,
          x = Math.cos(angle),
          y = Math.sin(angle)
        const d = o.l / (1 + o.e * x)
        const off = mul(mad(mul(px, x), py, y), d)
        const p = cam.project(sat ? mad(parent.p, off, ratio) : cam.chart.map(add(parent.body.p, off)))
        const bright = alpha * (sat ? 0.19 : 0.278) * clamp(1.35 - (p[2] / cam.range) * 0.62, 0.2, 1)
        this.segment(last, p, bright, 0.88)
        last = p
      }
    }
    if (
      world.solar &&
      overview > 0 &&
      sun &&
      !world.crowds.some((population) => population.kind === 'belt')
    ) {
      for (const a of this.belt) {
        const ang = a.phase + a.n * world.time
        const pos = add(sun.p, [
          a.a * Math.cos(ang),
          a.a * a.slope * Math.sin(ang + a.node),
          -a.a * Math.sin(ang),
        ])
        const p = cam.project(cam.chart.map(pos))
        this.dot(
          ...p,
          0.54 + 0.69 * a.size,
          0.21,
          0.183,
          0.146,
          overview * a.lum * mix(0.27, 0.026, smooth(20 * AU, 80 * AU, cam.range)),
        )
      }
    }
  }
  upload(cam, world, options) {
    const bodies = cam.frames
    const lights = bodies.filter((f) => isStar(f.body))
    this.starlight = mix(this.starlight ?? Number(!!lights.length), Number(!!lights.length), 0.082)
    const sun = lights.slice().sort((a, b) => b.rad - a.rad)[0]
    const hole = !options.debug && bodies.find((f) => f.body.kind === 'hole' && f.visible)
    const buffer = new Float32Array(64 * Math.max(1, bodies.length))
    let sunData = [0, 0, 0, 0],
      air = 0
    if (!options.debug && sun && sun.z > 0 && sun.visible) {
      let visible = 1
      for (const other of bodies) {
        if (other === sun || other.z < 0 || other.z >= sun.z || other.body.cloud) continue
        const angle = Math.acos(clamp(dot(norm(other.c), norm(sun.c)), -1, 1))
        const gap = angle - Math.asin(Math.min(1, other.r / len(other.c)))
        const span = Math.max(0.0003, Math.asin(Math.min(1, sun.r / len(sun.c))))
        visible = Math.min(visible, smooth(-span, span, gap))
        if (other.body.key === 'earth' && other.rad > cam.height * 0.4)
          air = 1 - smooth(0.015, 0.13, Math.abs(gap))
      }
      sunData = [
        sun.x,
        sun.y,
        sun.rad,
        visible * (1 - 0.989 * smooth(13, 340, sun.rad)) * smooth(0.08, 2, sun.rad),
      ]
    }
    const intro = cam.opening ? Math.max(0, 1 - smooth(3.5, 5, cam.intro)) : 0
    const globals = [
      cam.width,
      cam.height,
      cam.focal,
      world.time % 1e7,
      ...cam.right,
      cam.cx,
      ...cam.up,
      cam.cy,
      ...cam.forward,
      this.exposure,
      ...sunData,
      air,
      intro,
      cam.range,
      options.debug ? 1 : 0,
      ...(hole ? [hole.x, hole.y, hole.rad, Math.log2(1 + hole.z) * 0.0222] : [0, 0, 0, 0]),
      ...(options.cut || [0, 0, -1]),
      options.xray || 0,
    ]
    this.g.queue.writeBuffer(this.frame, 0, new Float32Array(globals))
    this.visible = []
    for (const [i, f] of bodies.entries()) {
      const b = f.body
      let light = null,
        score = -1
      for (const c of lights) {
        if (b === c.body) continue
        const l = c.body.mu / Math.max(1, dist(c.body.p, b.p) ** 2)
        if (l > score) {
          light = c
          score = l
        }
      }
      const toLight = light ? norm(sub(light.body.p, b.p)) : norm([-0.65, 0.53, 0.53])
      const neutral = norm([-0.76, 0.44, -0.64])
      const lightDir = light
        ? norm(add(mul(neutral, 1 - this.starlight), mul(cam.view(toLight), this.starlight)))
        : neutral
      const apparentSun = light ? light.body.r / dist(light.body.p, b.p) : 0
      const axis = b.axis
      const base = norm(cross(axis, Math.abs(dot(axis, Z)) < 0.95 ? Z : Y))
      const prime = rotate(base, axis, b.angle + (b.phase || 0))
      const east = cross(axis, prime)
      const blockers = []
      if (light && f.rad > 7)
        for (const m of bodies) {
          if (f === m || light === m || m.body.cloud) continue
          const v = sub(m.body.p, b.p),
            t = dot(v, toLight)
          if (t <= 0 || t > dist(b.p, light.body.p)) continue
          if (len(mad(v, toLight, -t)) > b.r + m.body.r + apparentSun * t) continue
          blockers.push([...cam.view(mul(v, 1 / b.r)), m.body.r / b.r])
        }
      blockers.length = Math.min(4, blockers.length)
      while (blockers.length < 4) blockers.push([0, 0, 0, 0])
      const ring = b.rings[0]
      const blur = clamp(Math.abs(b.spin * options.seconds) / TAU, 0, 0.65)
      const scan = options.xray === b.id ? 1 : 0
      const flare = b.flare ? [...cam.view(b.flare.dir), b.flare.energy] : [0, 0, 0, 0]
      const flatten = isStar(b)
        ? clamp(((b.spin * b.spin * b.r ** 3) / b.mu) * 0.55, 0, 0.54)
        : b.key === 'jupiter'
          ? 0.065
          : b.key === 'saturn'
            ? 0.096
            : 0
      let event = [0, 0, 0, 0]
      if (world.shell && b.key === 'remnant') {
        const radius = dist(cam.chart.map(mad(world.shell.p, X, world.shell.r)), f.p)
        event = [...f.c, radius]
      }
      const data = [
        ...f.c,
        f.r,
        ...lightDir,
        light ? 1.14 : 1.04,
        ...cam.view(axis),
        f.rad,
        ...cam.view(prime),
        MAPKEYS.indexOf(b.key),
        ...cam.view(east),
        blur,
        flatten,
        b.heat,
        b.mat ?? -1,
        scan,
        ...(ring ? [ring.inner, ring.outer, +ring.ice, +ring.natural] : [0, 0, 0, 0]),
        ...(skyTints[b.key] || [0, 0, 0, 0]),
        ...blockers.flat(),
        ...flare,
        ...event,
        0,
        0,
        0,
        0,
        apparentSun,
        b.spin,
        Math.sqrt(b.mu / b.r ** 3),
        0,
      ]
      buffer.set(data, i * 64)
      f.index = i
      if ((f.visible || (f.body.rings.length && len(f.c) < 3 * f.r)) && f.rad > 0.08) this.visible.push(f)
    }
    this.g.queue.writeBuffer(this.bodies, 0, buffer)
  }
  draw(cam, world, options = {}) {
    const g = this.g
    // Keep room for every solver point in P mode, including stacked
    // rings and debris populations, without reallocating per frame.
    const needed = world.crowds.reduce((n, c) => n + c.data.length / 12, 5300)
    if (needed * 8 > this.dots.length) {
      this.dotBuffer.destroy()
      this.dots = new Float32Array(Math.ceil(needed / 16384) * 16384 * 8)
      this.dotBuffer = vb(g, this.dots.byteLength)
    }
    this.upload(cam, world, options)
    this.tracks(cam, world, options.debug)
    paintDust(this, cam, world, options.debug)
    this.effects?.prepare(cam, world, options)
    if (this.nd) g.queue.writeBuffer(this.dotBuffer, 0, this.dots, 0, this.nd)
    if (this.nl) g.queue.writeBuffer(this.lineBuffer, 0, this.lines, 0, this.nl)
    const encoder = g.createCommandEncoder()
    const pass = encoder.beginRenderPass({
      colorAttachments: [
        { view: this.sceneView, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] },
      ],
      depthStencilAttachment: {
        view: this.depthView,
        depthLoadOp: 'clear',
        depthStoreOp: 'store',
        depthClearValue: 1,
      },
    })
    pass.setBindGroup(0, this.global)
    pass.setBindGroup(1, this.materials.sun)
    if (!options.debug) {
      pass.setPipeline(this.sky)
      pass.draw(3)
      pass.setPipeline(this.stars)
      pass.draw(6, 42400)
      if (this.nl) {
        pass.setPipeline(this.trail)
        pass.setVertexBuffer(0, this.lineBuffer)
        pass.draw(6, this.nl / 12)
      }
      if (this.nd) {
        pass.setPipeline(this.mote)
        pass.setVertexBuffer(0, this.dotBuffer)
        pass.draw(6, this.nd / 8)
      }
      pass.setPipeline(this.globe)
      for (const f of this.visible) {
        if (f.body.cloud || f.body.matter || f.body.kind === 'hole') continue
        pass.setBindGroup(1, this.materials[f.body.key])
        pass.draw(6, 1, 0, f.index)
      }
      pass.setPipeline(this.ring)
      for (const f of this.visible)
        if (f.body.rings.length && !f.body.rings[0].disturbed) pass.draw(6, 1, 0, f.index)
      pass.setPipeline(this.ice)
      for (const f of this.visible)
        if (
          f.body.rings.length &&
          !f.body.rings[0].disturbed &&
          f.rad > 110 &&
          Math.abs(dot(f.body.axis, sub(cam.eye, f.p))) < f.r * 0.63
        )
          pass.draw(6, 262144, 0, f.index * 262144)
      if (world.shell) {
        pass.setPipeline(this.shell)
        for (const f of cam.frames) if (f.body.key === 'remnant') pass.draw(6, 1, 0, f.index)
      }
      pass.setPipeline(this.tail)
      for (const f of this.visible) if (f.body.kind === 'comet') pass.draw(6, 1, 0, f.index)
    }
    if (options.debug && this.nd) {
      pass.setPipeline(this.mote)
      pass.setVertexBuffer(0, this.dotBuffer)
      pass.draw(6, this.nd / 8)
    }
    pass.end()
    this.effects?.draw(encoder, cam, world, options)
    for (const { view, bg } of this.layers) {
      const p = encoder.beginRenderPass({ colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store' }] })
      p.setPipeline(this.down)
      p.setBindGroup(0, bg)
      p.draw(3)
      p.end()
    }
    const post = encoder.beginRenderPass({
      colorAttachments: [
        { view: this.ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' },
      ],
    })
    post.setPipeline(this.finish)
    post.setBindGroup(0, this.final)
    post.draw(3)
    post.end()
    g.queue.submit([encoder.finish()])
  }
}
