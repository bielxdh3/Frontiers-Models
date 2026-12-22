import { shader, buffer, group } from './gpu.js'
import { add, sub, mul, mad, cross, dot, norm, dist, len, rng, TAU, X, Z, O, rotate, clamp } from './math.js'
import { get, active, drop, activate } from './dynamics.js'
import { angularVelocity } from './reassembly.js'
import { isSink } from './catalog.js'
import { impulse } from './actions.js'

export function ringCloud(world, b, ring, count = 18500) {
  const random = rng(b.id * 121 + 41)
  const data = new Float32Array(count * 12)
  const axis = b.axis,
    base = norm(cross(axis, Math.abs(axis[2]) > 0.9 ? X : Z))
  for (let i = 0; i < data.length; i += 12) {
    const t = random(),
      r = b.r * (ring.inner + t * (ring.outer - ring.inner))
    const unit = rotate(base, axis, random() * TAU)
    const v = mul(cross(axis, unit), Math.sqrt(b.mu / r))
    const mass = (b.mu * (ring.natural ? 6.7e-8 : 2.8e-7)) / count
    data.set(
      [...mul(unit, r), b.r * (0.00011 + 0.0025 * random() ** 5), ...v, 0, mass, b.id, ring.ice ? 2 : 0, 0],
      i,
    )
  }
  const c = {
    kind: 'ring',
    p: b.p.slice(),
    v: b.v.slice(),
    host: b.id,
    r0: b.r,
    mu0: b.mu,
    data,
    ring,
    age: 0,
  }
  world.crowds.push(c)
  return c
}
export function spawnDust(world, kind, p, v, data, host = 0) {
  let bucket = world.crowds.find(
    (c) =>
      c.kind === kind &&
      c.host === host &&
      (kind === 'plume' || kind === 'swarm' || kind === 'ejecta') &&
      c.data.length + data.length < 12 * 18000 &&
      dist(c.p, p) < 3e6,
  )
  if (bucket) {
    const merged = new Float32Array(bucket.data.length + data.length)
    merged.set(bucket.data)
    merged.set(data, bucket.data.length)
    const pos = sub(p, bucket.p),
      vel = sub(v, bucket.v)
    for (let i = bucket.data.length; i < merged.length; i += 12)
      for (let k = 0; k < 3; k++) {
        merged[i + k] += pos[k]
        merged[i + k + 4] += vel[k]
      }
    bucket.data = merged
    bucket.age = 0
    return bucket
  }
  const c = { kind, p: p.slice(), v: v.slice(), data: new Float32Array(data), host, age: 0 }
  world.crowds.push(c)
  return c
}
export function gasPlume(world, b, normal, strength, n = 175) {
  const random = rng(1 + world.time * 1021 + world.crowds.length)
  const data = []
  const speed = Math.sqrt((2 * b.mu) / b.r)
  const base = norm(normal)
  const fraction = Math.min(0.002, 0.000005 * strength)
  for (let i = 0; i < n; i++) {
    const scatter = [random() - 0.5, random() - 0.5, random() - 0.5]
    const unit = norm(mad(base, scatter, 0.176))
    const p = mul(unit, b.r * (1.008 + random() * 0.034))
    const v = mul(mad(unit, scatter, 0.65), speed * (0.08 + random() * 0.67) * strength)
    data.push(
      ...p,
      b.r * (0.0007 + random() * 0.004),
      ...v,
      4 + 15 * random(),
      (fraction * b.mu) / n,
      b.id,
      4,
      0,
    )
  }
  b.mu *= 1 - fraction
  b.flare = { dir: base, energy: 15 * strength }
  spawnDust(world, 'plume', b.p, b.v, data, b.id)
}
export function eject(world, b) {
  const data = []
  for (let i = 0; i < b.matter.length; i += 16) {
    const d = b.matter
    data.push(
      d[i],
      d[i + 1],
      d[i + 2],
      d[i + 12] * 0.061,
      d[i + 4],
      d[i + 5],
      d[i + 6],
      d[i + 7],
      d[i + 3],
      d[i + 14],
      d[i + 15],
      0,
    )
  }
  if (data.length) {
    const host = world.bodies.filter((o) => o !== b && !o.cloud).sort((a, b) => b.mu - a.mu)[0]
    spawnDust(world, 'ejecta', b.p, b.v, data, host?.id || 0)
  }
  drop(world, b)
}
export class Gravity {
  constructor(g) {
    this.g = g
  }
  async init() {
    const g = this.g
    const module = await shader(g, 'gravity')
    this.pipe = await g.createComputePipelineAsync({
      layout: 'auto',
      compute: { module, entryPoint: 'step' },
    })
    this.params = buffer(g, 32, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST)
    this.fields = buffer(g, 32 * 512, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST)
    this.ensure(35000)
    return this
  }
  ensure(n) {
    if (n <= this.n) return
    const g = this.g
    this.n = Math.ceil(n / 4096) * 4096
    this.input?.destroy()
    this.output?.destroy()
    this.input = buffer(
      g,
      this.n * 48,
      GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC,
    )
    this.output = buffer(g, this.n * 48, GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST)
    this.bg = group(g, this.pipe, [this.input, this.fields, this.params])
  }
  async run(data, fields, time, gravity, mode, mu, steps) {
    const g = this.g,
      count = data.length / 12
    if (count === 0) return data
    this.ensure(count)
    const u = new Float32Array([time, gravity, 0, 0, 0, 0, mu || 0, 0])
    new Uint32Array(u.buffer).set([count, fields.length, steps, mode], 2)
    g.queue.writeBuffer(this.params, 0, u)
    g.queue.writeBuffer(this.input, 0, data)
    if (fields.length) g.queue.writeBuffer(this.fields, 0, new Float32Array(fields.flat()))
    const encoder = g.createCommandEncoder()
    const pass = encoder.beginComputePass()
    pass.setPipeline(this.pipe)
    pass.setBindGroup(0, this.bg)
    pass.dispatchWorkgroups(Math.ceil(count / 128))
    pass.end()
    encoder.copyBufferToBuffer(this.input, 0, this.output, 0, data.byteLength)
    g.queue.submit([encoder.finish()])
    await this.output.mapAsync(GPUMapMode.READ, 0, data.byteLength)
    const out = new Float32Array(this.output.getMappedRange(0, data.byteLength).slice(0))
    this.output.unmap()
    return out
  }
  async advance(world, time, templates) {
    if (time === 0) return
    for (const c of world.crowds) {
      const a = get(world, c.host),
        ring = c.ring
      // Apply a front crossing once, before measuring the much smaller
      // gravitational reaction. The impulse comes from the stellar ejecta.
      if (world.shell && c.data.length) {
        const p = sub(world.shell.p, c.p)
        const { previous, r } = world.shell
        const lo = previous * previous,
          hi = r * r
        for (let i = 0; i < c.data.length; i += 12) {
          const dx = c.data[i] - p[0],
            dy = c.data[i + 1] - p[1],
            dz = c.data[i + 2] - p[2]
          const r2 = dx * dx + dy * dy + dz * dz
          if (r2 <= lo || r2 > hi) continue
          if (ring) ring.disturbed = true
          if (c.kind === 'belt') c.disturbed = true
          c.data = await this.run(c.data, [[...p, r, 0, 0, 0, previous]], 0, 0, 2, 0, 1)
          break
        }
      }
      if (ring && !ring.disturbed) {
        const disturbed =
          !a ||
          active(a) ||
          world.gravity !== 1 ||
          a.r !== c.r0 ||
          Math.abs(c.mu0 - a.mu) > a.mu * 1e-6 ||
          world.bodies.some((b) => {
            if (a === b) return false
            const p = sub(b.p, a.p)
            return len(p) < a.r * (ring.outer + 0.38) + b.r && Math.abs(dot(p, a.axis)) < a.r * 0.45 + b.r
          })
        if (disturbed) {
          ring.disturbed = true
          if (a) {
            c.p = mad(a.p, a.v, -time)
            c.v = a.v.slice()
          }
        }
      }
      if (c.kind === 'belt' && !c.disturbed) {
        c.disturbed =
          !a ||
          world.gravity !== 1 ||
          a.mu !== c.mu0 ||
          world.bodies.some(
            (body) => body.r > 550 && body !== a && Math.abs(dist(body.p, a.p) - 4.03e8) < 8.9e7,
          )
      }
      const calm = (ring && !ring.disturbed) || (c.kind === 'belt' && !c.disturbed)
      const bodies = world.bodies
      const fields = calm
        ? []
        : bodies.map((b) => {
            const p = sub(mad(b.p, b.v, -time), c.p)
            return [...p, b.mu, ...sub(b.v, c.v), b.r * (b.matter?.length ? 0.94 : 1)]
          })
      let data = await this.run(
        c.data,
        fields,
        time,
        world.gravity,
        calm ? 1 : 0,
        a?.mu,
        clamp(Math.ceil(time / 95), 1, 128),
      )
      if (!calm) reaction(c, data, bodies, time)
      c.age += time
      if (calm) {
        c.p = a.p.slice()
        c.v = a.v.slice()
      } else {
        c.p = mad(c.p, c.v, time)
        let n = 0
        const impacts = new Map()
        for (let i = 0; i < data.length; i += 12) {
          const sink = bodies[data[i + 11] - 1]
          if (sink) {
            const m = data[i + 8]
            const hit = impacts.get(sink) || { mass: 0, point: O, energy: 0, v0: sink.v.slice(), torque: O }
            const r = sub(add(c.p, data.subarray(i, i + 3)), sink.p)
            const dv = sub(add(c.v, data.subarray(i + 4, i + 7)), sink.v)
            hit.mass += m
            hit.point = mad(hit.point, norm(r), m)
            hit.energy += 0.5 * m * dot(dv, dv)
            hit.torque = mad(hit.torque, cross(r, dv), m)
            sink.v = mad(sink.v, dv, m / (m + sink.mu))
            sink.mu += m
            impacts.set(sink, hit)
          } else if (Number.isFinite(data[i]) && Math.abs(data[i]) < 5e10) {
            if (n !== i) data.copyWithin(n, i, i + 12)
            n += 12
          }
        }
        data = data.subarray(0, n)
        for (const [b, h] of impacts) {
          if (b.kind === 'hole' || ((ring || c.kind === 'belt') && h.mass < b.mu * 1e-7 && !b.matter))
            continue
          if (b.kind === 'anti') continue
          const dir = norm(h.point)
          const e = clamp((h.energy / ((b.mu * b.mu) / b.r)) * 1200, 0.015, 0.46)
          b.flare = { dir, energy: e * 8 }
          if (!isSink(b) && (e > 0.019 || b.matter)) {
            const fresh = !b.matter
            if (fresh || b.frozen) activate(b, templates, 11)
            depositHeat(b, dir, h.energy, fresh ? 0 : h.mass, c.kind === 'swarm', h.torque)
          }
        }
      }
      c.data = data
    }
    world.crowds = world.crowds.filter((c) => c.data.length && (c.ring || c.age < 240000 || len(c.p) < 1e8))
  }
}
export function paintDust(renderer, cam, world, debug) {
  for (const c of world.crowds) {
    if (c.ring && !c.ring.disturbed && !debug) continue
    const d = c.data,
      host = cam.byId.get(c.host)
    const remnant = c.kind === 'ejecta' ? host?.body : null
    const belt = c.kind === 'belt'
    if (belt && !debug && cam.range < 1e7) continue
    const linked = host && !belt && c.kind !== 'swarm'
    const scale = linked ? host.scale : 1
    const base = linked ? mad(host.p, sub(c.p, host.body.p), scale) : cam.chart.map(c.p)
    if (!debug && c.ring && host && host.rad < 2) continue
    for (let j = 0; j < d.length; j += 12) {
      const px = cam.project(
        belt ? cam.chart.map(add(c.p, d.subarray(j, j + 3))) : mad(base, d.subarray(j, j + 3), scale),
      )
      if (belt && !debug) {
        renderer.dot(
          ...px,
          d[j + 3],
          0.21,
          0.183,
          0.146,
          0.24 * ((j * 0.073721) % 1) * clamp(2.4e9 / cam.range, 0.088, 1),
        )
        continue
      }
      const h = d[j + 7],
        ice = Math.floor(d[j + 10]) === 2
      const r = debug ? 1.45 : clamp((d[j + 3] * scale * cam.focal) / px[2], c.ring ? 0.92 : 1.32, 11)
      const a = 0.44 + 0.54 * ((j * 0.013873) % 1)
      let col = ice ? [0.53 * a, 0.64 * a, 0.81 * a] : [0.33 * a, 0.23 * a, 0.164 * a]
      if (h > 0.25) col = [h * 1.22, h * 0.19, h * h * 0.004]
      if (debug) col = [0, 2.094, 4.189].map((a) => (0.52 + 0.48 * Math.cos(a + d[j + 9] * 2.3714)) * 0.73)
      renderer.dot(...px, r, ...col, 1)
      if (!debug && remnant && d.length / 12 < 2000 && renderer.nd < renderer.dots.length - 768) {
        // Resolve an orbit parcel as fine grains along its instantaneous
        // osculating trajectory. This uses only its own current state.
        const p = add(c.p, d.subarray(j, j + 3)),
          rel = sub(remnant.p, p)
        const v = sub(add(c.v, d.subarray(j + 4, j + 7)), remnant.v)
        const radius = len(rel),
          width = Math.min(d[j + 3] * 3.8, remnant.r * 0.035)
        if (radius < remnant.r * 64 && radius > remnant.r * 0.95) {
          const g = mul(rel, (world.gravity * remnant.mu) / radius ** 3)
          const random = rng(j * 1957 + 335)
          const span = Math.min(1180, (radius / Math.max(len(v), 0.01)) * 0.081)
          const light = clamp(0.24 + 0.32 * random(), 0.15, 1)
          const grains = clamp(Math.round(13200 / (d.length / 12)), 6, 70)
          for (let k = 0; k < grains; k++) {
            const t = (random() - 0.5) * span * 1.8
            const q = mad(mad(p, v, t), g, t * t * 0.5)
            for (let axis = 0; axis < 3; axis++) q[axis] += (random() - 0.5) * width * (0.4 + random() * 2)
            const s = cam.project(linked ? mad(host.p, sub(q, host.body.p), scale) : cam.chart.map(q)),
              size = clamp(((0.48 + random() ** 4 * 1.4) * cam.height) / 980, 0.67, 2.8)
            renderer.dot(
              ...s,
              size,
              col[0] * light + 0.051,
              col[1] * light + 0.04,
              col[2] * light + 0.032,
              0.84,
            )
          }
        }
      }
    }
  }
}

// Distribute the measured kinetic energy of each batch over the impacted
// parcels. Normalize by the receiving mass, so splitting a grain into
// smaller grains doesn't inject additional energy.
export function depositHeat(b, dir, energy, dm, swarm, torque = O) {
  const d = b.matter
  const p = mul(dir, b.r),
    width = b.r * (swarm ? 0.15 : 0.26)
  const weights = new Float32Array(d.length / 16)
  let sum = 0
  for (let i = 0; i < d.length; i += 16) {
    const q = dist(p, d.subarray(i, i + 3)) / width
    const w = Math.exp(-q * q)
    weights[i / 16] = w
    sum += w * d[i + 3]
  }
  if (sum < 1e-18) {
    weights.fill(1)
    sum = b.mu - dm
  }
  // A bulk velocity update already accounts for linear momentum.
  // Apply the impact torque without adding spurious spin from the new mass.
  const spin = angularVelocity(d, torque)
  for (let i = 0; i < d.length; i += 16) {
    const f = weights[i / 16] / sum
    d[i + 7] = Math.min(3000, d[i + 7] + energy * f)
    const angular = cross(spin, d.subarray(i, i + 3))
    const dilution = 1 / (1 + dm * f)
    for (let k = 0; k < 3; k++) d[i + 4 + k] = (d[i + 4 + k] + angular[k]) * dilution
    d[i + 3] += d[i + 3] * dm * f
  }
}

// Account for the impulse on solids from ballistic parcels. The GPU
// provides the actual change in each velocity, including substeps. A
// midpoint estimate apportions it when several sources contribute.
function reaction(c, data, bodies, dt) {
  if (!bodies.length) return
  let px = 0,
    py = 0,
    pz = 0
  const impulse = bodies.map(() => [0, 0, 0])
  const src = c.data
  for (let i = 0; i < data.length; i += 12) {
    const mass = src[i + 8]
    const vx = mass * (data[i + 4] - src[i + 4]),
      vy = mass * (data[i + 5] - src[i + 5]),
      vz = mass * (data[i + 6] - src[i + 6])
    px += vx
    py += vy
    pz += vz
    if (bodies.length === 1) continue
    const x = c.p[0] + 0.5 * (src[i] + data[i] + dt * c.v[0])
    const y = c.p[1] + 0.5 * (src[i + 1] + data[i + 1] + dt * c.v[1])
    const z = c.p[2] + 0.5 * (src[i + 2] + data[i + 2] + dt * c.v[2])
    let weight = 0
    for (let j = 0; j < bodies.length; j++) {
      const b = bodies[j]
      const dx = b.p[0] - x - 0.5 * dt * b.v[0],
        dy = b.p[1] - y - 0.5 * dt * b.v[1],
        dz = b.p[2] - z - 0.5 * dt * b.v[2]
      const score = b.mu / Math.max(b.r * b.r, dx * dx + dy * dy + dz * dz)
      impulse[j][3] = score
      weight += score
    }
    for (const row of impulse) {
      const f = row[3] / weight
      row[0] += vx * f
      row[1] += vy * f
      row[2] += vz * f
    }
  }
  if (bodies.length === 1) impulse[0] = [px, py, pz]
  bodies.forEach((b, j) => {
    b.v = mad(b.v, impulse[j], -1 / b.mu)
  })
}

export function beltCloud(world, rocks, star) {
  const data = new Float32Array(rocks.length * 12)
  for (const [j, a] of rocks.entries()) {
    const phase = a.phase + a.n * world.time
    const p = [a.a * Math.cos(phase), a.a * a.slope * Math.sin(phase + a.node), -a.a * Math.sin(phase)]
    const tangent = [-Math.sin(phase), a.slope * Math.cos(phase + a.node), -Math.cos(phase)]
    const v = mul(norm(cross(cross(p, tangent), p)), Math.sqrt(star.mu / len(p)))
    data.set([...p, 0.54 + 0.69 * a.size, ...v, 0, 8e-7, star.id, 0, 0], j * 12)
  }
  const b = spawnDust(world, 'belt', star.p, star.v, data, star.id)
  b.mu0 = star.mu
}
