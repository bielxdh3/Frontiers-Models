import { Solver, settle, realize, pack, STRIDE } from '../src/matter.js'
import { initialPair } from '../src/impact.js'
import { device, group, buffer } from '../src/gpu.js'

const gpu = await device()
gpu.addEventListener('uncapturederror', (e) => console.error(e.error.message))
const canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('webgpu')
const format = navigator.gpu.getPreferredCanvasFormat()
ctx.configure({ device: gpu, format, alphaMode: 'opaque' })
const shader = gpu.createShaderModule({
  code: `
struct V { @builtin(position) p:vec4f, @location(0) c:vec3f }
@group(0) @binding(0) var<storage,read> matter:array<vec4f>;
@vertex fn vert(@builtin(vertex_index) vertex:u32,@builtin(instance_index) i:u32)->V{
 let p=matter[4*i].xyz;
 let h=matter[4*i+1].w;
 let orig=matter[4*i+3].z;
 let corner=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1))[vertex];
 var col=select(vec3f(.26,.55,.88),vec3f(.78,.42,.29),orig>0.);
 col=mix(col,vec3f(1.,.2+.06*h,.035+.012*h),smoothstep(.2,1.5,h));
 return V(vec4f((vec2f(p.x,p.z*.88+p.y*.46)+corner*135.)/vec2f(28800,16875),.5,1.),col);
}
@fragment fn frag(v:V)->@location(0) vec4f{return vec4f(v.c,1.);}`,
})
const pipeline = gpu.createRenderPipeline({
  layout: 'auto',
  vertex: { module: shader, entryPoint: 'vert' },
  fragment: { module: shader, entryPoint: 'frag', targets: [{ format }] },
})
const buf = buffer(gpu, 4e6, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST)
const bg = group(gpu, pipeline, [buf])
function draw(data, title) {
  gpu.queue.writeBuffer(buf, 0, data)
  const cmd = gpu.createCommandEncoder()
  const pass = cmd.beginRenderPass({
    colorAttachments: [
      {
        view: ctx.getCurrentTexture().createView(),
        loadOp: 'clear',
        storeOp: 'store',
        clearValue: [0, 0, 0, 1],
      },
    ],
  })
  pass.setPipeline(pipeline)
  pass.setBindGroup(0, bg)
  pass.draw(6, data.length / 16)
  pass.end()
  gpu.queue.submit([cmd.finish()])
  document.querySelector('output').textContent = title
}
function stats(data) {
  const radii = [],
    speeds = [],
    centres = [0, 0],
    weights = [0, 0]
  let thermal = 0,
    kinetic = 0,
    unbound = 0,
    total = 0,
    molten = 0,
    spin = 0,
    py = 0,
    px = 0,
    pz = 0
  for (let i = 0; i < data.length; i += STRIDE) {
    const [x, y, z, m, vx, vy, vz, e] = data.subarray(i, i + 8)
    const r = Math.hypot(x, y, z),
      v = Math.hypot(vx, vy, vz)
    radii.push(r)
    speeds.push(v)
    thermal += m * e
    kinetic += 0.5 * m * v * v
    total += m
    if (e > 1.3) molten += m
    if (v * v * r > 2 * 441428 && r > 6400) unbound += m
    const tag = data[i + 14]
    centres[tag] += x * m
    weights[tag] += m
    px += m * vx
    py += m * vy
    pz += m * vz
    spin += m * (x * vz - z * vx)
  }
  radii.sort((a, b) => a - b)
  speeds.sort((a, b) => a - b)
  return Object.fromEntries(
    Object.entries({
      R50: radii[radii.length >> 1],
      R98: radii[Math.floor(0.98 * radii.length)],
      maxR: radii.at(-1),
      maxV: speeds.at(-1),
      kin: kinetic / total,
      heat: thermal / total,
      melt: molten / total,
      unbound: unbound / total,
      drift: Math.hypot(px, py, pz) / total,
      x1: centres[0] / weights[0],
      x2: centres[1] / (weights[1] || 1),
      spin: spin / total,
    }).map(([k, v]) => [k, +v.toFixed(4)]),
  )
}
const solver = await new Solver(gpu).init()
let earth,
  mars,
  data,
  time = 0
window.probe = {
  async prepare(a, b) {
    const start = performance.now()
    earth = await settle(solver, a)
    mars = await settle(solver, b)
    return { ms: performance.now() - start, Earth: earth.length / 16, Mars: mars.length / 16 }
  },
  start(speed, angle) {
    time = 0
    const [a, b] = initialPair(speed, angle)
    data =
      speed === 0 ? realize(earth, { r: a.r, mu: a.mu }) : pack([realize(earth, a, 0), realize(mars, b, 1)])
    draw(data, 'start')
    return stats(data)
  },
  async step(seconds, dt) {
    const start = performance.now()
    const steps = Math.ceil(seconds / dt)
    for (let i = 0; i < steps; i += 24)
      data = await solver.run(data, seconds / steps, Math.min(24, steps - i))
    time += seconds
    draw(data, 't = ' + time + ' s')
    return { time, ms: Math.round(performance.now() - start), ...stats(data) }
  },
}
