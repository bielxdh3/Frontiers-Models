import { chromium } from 'playwright'
import { serve } from './serve.js'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const { server, url } = await serve()
const browser = await chromium.launch({ channel: 'chrome', headless: false })
try {
  const p = await browser.newPage()
  await p.route('**/favicon.ico', (r) => r.fulfill({ status: 204 }))
  await p.goto(url + 'src/math.js')
  const result = await p.evaluate(async () => {
    const { device } = await import('/src/gpu.js')
    const { Solver, settle } = await import('/src/matter.js')
    const { addBody, empty, fire, rigid, stableStep, evolve, active } = await import('/src/dynamics.js')
    const { relax } = await import('/src/reassembly.js')
    const { Gravity, eject } = await import('/src/grains.js')
    const { O, X, Y, Z, dist } = await import('/src/math.js')
    const { escape } = await import('/src/impact.js')
    const g = await device()
    const solver = await new Solver(g).init(),
      dust = await new Gravity(g).init()
    const templates = {}
    for (const k of [6, 8, 11, 15]) templates[k] = await settle(solver, k)
    const world = empty(),
      planet = addBody(world, 'earth', O)
    let startMass = planet.mu
    const out = []
    for (const [index, dir] of [X, Y, Z].entries()) {
      const shot = addBody(world, 'moon', O)
      startMass += shot.mu
      const speed = escape(shot.mu + planet.mu, planet.r + shot.r)
      fire(world, planet, shot, speed * 1.15, 13, dir, dir === X ? Y : X)
      const start = world.time
      let minD = Infinity,
        maxHeat = 0,
        awoke = false
      while (world.time - start < 13800) {
        const req = Math.min(56, 13800 - world.time + start)
        let elapsed = rigid(world, req, templates)
        if (world.bodies.some(active) && req - elapsed > 1e-7) {
          const h = stableStep(world),
            span = Math.min(h * 9, req - elapsed),
            steps = Math.ceil(span / h)
          elapsed += await evolve(world, solver, span / steps, steps)
        }
        if (elapsed <= 0) throw Error('stalled')
        relax(world, elapsed)
        if (active(planet)) awoke = true
        for (const b of [...world.bodies]) if (b.cloud && b.age > 1800) eject(world, b)
        if (world.crowds.length) await dust.advance(world, elapsed, templates)
        minD = Math.min(minD, dist(planet.p, shot.p))
        maxHeat = Math.max(maxHeat, planet.thermal || 0)
        if (planet.frozen && !world.bodies.includes(shot)) break
      }
      let sum = world.bodies.reduce((total, b) => total + b.mu, 0)
      for (const c of world.crowds) for (let i = 8; i < c.data.length; i += 12) sum += c.data[i]
      out.push({
        impact: index + 1,
        awoke,
        time: world.time,
        minD,
        maxHeat,
        retainedMass: sum / startMass,
        sleeping: !!planet.frozen,
        activeCount: world.bodies.filter(active).length,
        coreParticles: planet.matter?.length / 16,
      })
    }
    return out
  })
  console.log(result)
  await writeFile('output/playwright/repeat-impact.json', JSON.stringify(result, null, 2))
  assert.ok(
    result.every((r) => r.awoke && r.minD < 8108 && r.maxHeat > 0.03 && Math.abs(r.retainedMass - 1) < 0.001),
  )
} finally {
  await browser.close()
  server.close()
}
