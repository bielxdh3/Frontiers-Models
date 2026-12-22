import { encounter, escape, zero, len, sub } from '/src/math.js'
import { Solver, stride } from '/src/matter.js'
const log = (...s) => {
  document.querySelector('pre').textContent += s.join(' ') + '\n'
  console.log(...s)
}
try {
  const gpu = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }),
    d = await gpu.requestDevice()
  d.onuncapturederror = (e) => log(e.error.message)
  const solver = await new Solver(d).init()
  await solver.prep(24)
  await solver.prep(14)
  const ctx = document.querySelector('canvas').getContext('2d')
  for (const [row, [speed, theta]] of [
    [0, 0],
    [1, 0],
    [2, 55],
    [5, 0],
  ].entries()) {
    const base = { p: zero(), v: zero(), phase: 0, spin: 0, axis: [0, 1, 0], mat: 0 }
    const a = { ...base, id: 1, r: 6371, mu: 398600 },
      b = { ...base, id: 2, r: 3390, mu: 42828 }
    const bodies = speed ? [a, b] : [a]
    solver.populate(a, 24)
    solver.populate(b, 14)
    encounter(a, b, [1, 0, 0], [0, 1, 0], 26500, speed * escape(a, b), (theta * Math.PI) / 180)
    let start = performance.now(),
      time = 0
    for (let j = 0; j < 4; j++) {
      const t1 = [0, 1, 1.6, 5][j] * [1800, 2820, 1100, 350][row]
      const dt = speed > 3 ? 3 : 7
      while (time < t1) {
        let k = Math.min(42, Math.ceil((t1 - time) / dt))
        await solver.step(bodies, dt, k, 1)
        time += dt * k
      }
      let loss = 0,
        N = 0,
        radius = 0,
        vmax = 0,
        heat = 0
      const ref = a.p
      for (let body of bodies) {
        const c = body.cloud
        for (let i = 0; i < c.length; i += stride) {
          let x = c[i] + body.p[0] - ref[0],
            y = c[i + 1] + body.p[1] - ref[1],
            z = c[i + 2] + body.p[2] - ref[2]
          let v = Math.hypot(...sub([c[i + 4] + body.v[0], c[i + 5] + body.v[1], c[i + 6] + body.v[2]], a.v))
          let r = Math.hypot(x, y, z)
          if (v > Math.sqrt((2 * (a.mu + b.mu)) / r)) loss++
          vmax = Math.max(vmax, v)
          heat = Math.max(heat, c[i + 7])
          N++
          radius = Math.max(radius, r)
          ctx.fillStyle = c[i + 7] > 0.12 ? '#ff8130' : body === a ? '#5ec1ef' : '#e75672'
          const sx = (x - 7000) / 155 + 150,
            sy = 100 - y / 155
          if (sx > 0 && sx < 300 && sy > 0 && sy < 200) ctx.fillRect(sx + j * 300, row * 200 + sy, 2, 2)
        }
      }
      log(
        speed,
        time,
        N,
        'max radius',
        radius.toFixed(0),
        'vmax',
        vmax.toFixed(2),
        'escaping %',
        ((loss / N) * 100).toFixed(1),
        'Tmax',
        heat.toFixed(2),
        'ms',
        (performance.now() - start).toFixed(),
      )
    }
  }
} catch (e) {
  log(String(e), e.stack)
}
document.title = 'Finished'
