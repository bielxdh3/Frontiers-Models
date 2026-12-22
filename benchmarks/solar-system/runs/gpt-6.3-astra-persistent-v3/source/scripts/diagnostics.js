import { chromium } from 'playwright'
import { serve } from './serve.js'
import { mkdir, writeFile } from 'node:fs/promises'

const { server, url } = await serve()
const browser = await chromium.launch({ channel: 'chrome', headless: false })
const p = await browser.newPage()
p.on('console', (m) => console.log(m.type(), m.text().slice(0, 520)))
p.on('pageerror', (e) => console.error(e))
try {
  await p.route('**/favicon.ico', (r) => r.fulfill({ status: 204 }))
  await p.goto(url + 'src/impact.js')
  const requested = process.argv.slice(2).map(Number)
  const metrics = await p.evaluate(
    async (selected) => {
      const { device } = await import('/src/gpu.js')
      const { Solver, settle } = await import('/src/matter.js')
      const { activate, rigid, stableStep, evolve, active } = await import('/src/dynamics.js')
      const { makeScene } = await import('/src/scenes.js')
      const { relax } = await import('/src/reassembly.js')
      const { Gravity, eject } = await import('/src/grains.js')
      const { dist, mul, sub, mad, norm, len, add, cross, dot, O } = await import('/src/math.js')
      const gpu = await device()
      const solver = await new Solver(gpu).init(),
        dust = await new Gravity(gpu).init()
      const templates = {}
      for (const k of [6, 8, 11, 15]) templates[k] = await settle(solver, k)
      const records = []
      for (const index of selected) {
        const { w } = makeScene(index)
        const total = w.bodies.reduce((n, b) => n + b.mu, 0)
        const first = w.bodies[0]
        let t = 0
        const sample =
          index === 4
            ? [500, 1000, 1450, 2000, 3200, 5500]
            : index === 3
              ? [2600, 4500, 7900, 13000, 18500, 26200]
              : [1500, 4000, 8000, 12500]
        for (const end of sample) {
          while (w.time < end - 0.00000001) {
            const before = w.time,
              dt = Math.min(60, end - w.time)
            let consumed = rigid(w, dt, templates)
            if (w.bodies.some(active) && dt - consumed > 1e-7) {
              const h = stableStep(w),
                span = Math.min(h * 9, dt - consumed),
                steps = Math.ceil(span / h)
              consumed += await evolve(w, solver, span / steps, steps)
            }
            relax(w, consumed)
            for (const b of [...w.bodies]) if (b.cloud && b.age > 1800) eject(w, b)
            if (w.crowds.length) await dust.advance(w, consumed, templates)
            if (w.time === before) throw Error('Stalled at ' + w.time)
          }
          let M = 0,
            fast = 0,
            outside = 0,
            heat = 0,
            orbit = 0,
            count = 0,
            L = O,
            P = O
          const center = add(first.p, first.offset || O)
          const parcel = (a, d, i, grain) => {
            const m = d[i + (grain ? 8 : 3)],
              p = add(a.p, d.subarray(i, i + 3)),
              v = add(a.v, d.subarray(i + 4, i + 7))
            const r = dist(p, center),
              speed = dist(v, first.v)
            M += m
            count++
            heat += m * d[i + 7]
            L = mad(L, cross(p, v), m)
            P = mad(P, v, m)
            if (r > first.r * 1.4) outside += m
            if (dot(v, v) * len(p) > 2 * total && len(p) > first.r * 1.7) fast += m
            const h = len(cross(sub(p, center), sub(v, first.v)))
            if (r > first.r * 1.4 && speed * speed * r < 2 * first.mu && (h * h) / first.mu > first.r)
              orbit += m
          }
          for (const b of w.bodies)
            if (b.matter) {
              for (let j = 0; j < b.matter.length; j += 16) parcel(b, b.matter, j, false)
            } else {
              M += b.mu
              L = mad(L, cross(b.p, b.v), b.mu)
              P = mad(P, b.v, b.mu)
            }
          for (const c of w.crowds) for (let j = 0; j < c.data.length; j += 12) parcel(c, c.data, j, true)
          const rec = {
            scene: index,
            t: end,
            count,
            massRatio: M / total,
            meanHeat: heat / M,
            unboundEstimate: fast / M,
            outer: outside / M,
            orbitEstimate: orbit / M,
            comSpeed: len(P) / M,
            angular: len(L) / M,
            groups: w.bodies.map((a) => [
              a.key,
              +a.mu.toFixed(3),
              Math.round(a.bound || a.r),
              +a.thermal?.toFixed(2) || 0,
              !!a.frozen,
            ]),
          }
          records.push(rec)
          console.log(JSON.stringify(rec, (k, v) => (typeof v === 'number' ? +v.toFixed(5) : v)))
          if (!Number.isFinite(M + heat)) throw Error('Nonfinite')
        }
      }
      return records
    },
    requested.length ? requested : [0, 1, 2, 3, 4],
  )
  await mkdir('output/playwright', { recursive: true })
  await writeFile(
    'output/playwright/diagnostics' + requested.join('-') + '.json',
    JSON.stringify(metrics, null, 2),
  )
  if (!requested.length) {
    await mkdir('verification', { recursive: true })
    await writeFile('verification/trajectories.json', JSON.stringify(metrics, null, 2))
  }
} finally {
  await browser.close()
  server.close()
}
