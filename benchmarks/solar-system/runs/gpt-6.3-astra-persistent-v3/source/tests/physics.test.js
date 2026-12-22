import test from 'node:test'
import assert from 'node:assert/strict'
import { sub, dot, len, dist, cross, norm, DEG, X, Y, Z, AU, O } from '../src/math.js'
import { solarSystem, catalog, birth, isMoon } from '../src/catalog.js'
import { approach, leapfrog, encounter, empty, addBody, orbitalVelocity } from '../src/dynamics.js'
import { inbound, escape, elements } from '../src/impact.js'
import { Chart, Camera } from '../src/camera.js'
import { resizeBody, convert, impulse } from '../src/actions.js'
import { realize, lattice } from '../src/matter.js'
import { angularVelocity } from '../src/reassembly.js'

function close(a, b, tol) {
  assert.ok(Math.abs(a - b) <= tol, a + ' differs from ' + b)
}
for (const [mult, angle] of [
  [1, 0],
  [2, 55],
  [5, 0],
  [1, 45],
]) {
  test('contact energy and angular momentum ' + mult + ' ×, ' + angle + ' deg', () => {
    const w = encounter(mult, angle),
      [a, b] = w.bodies
    let last
    for (let j = 0; j < 20000; j++) {
      const q = approach(a, b)
      if (q.r <= q.touch) {
        last = q
        break
      }
      leapfrog(w, Math.min(0.5, Math.max(0.0001, (q.r - q.touch) / q.vc)))
    }
    assert.ok(last)
    close(last.speed, mult * escape(a.mu + b.mu, a.r + b.r), 0.001)
    close(Math.acos(Math.min(1, last.inbound / last.speed)) / DEG, angle, 0.002)
  })
}
test('the parabolic encounter reaches the specified periapsis', () => {
  const mu = catalog.sun.mu,
    d = 895000,
    q = 265000
  const v = inbound(mu, q, d, escape(mu, q), 90, X, Z)
  const k = elements([d, 0, 0], v, mu)
  close(k.e, 1, 1e-11)
  close(k.l / (1 + k.e), q, 1e-6)
})
test('a year with all pair forces keeps the named satellites bound', () => {
  const w = solarSystem()
  const orbits = w.bodies.filter(isMoon).map((b) => [b, w.bodies[b.parent - 1], catalog[b.key].orbit[0]])
  for (let i = 0; i < 365 * 360; i++) {
    leapfrog(w, 240)
    if (i % 360 === 0)
      for (const [moon, parent, r] of orbits) {
        const ratio = dist(moon.p, parent.p) / r
        assert.ok(ratio > 0.87 && ratio < 1.13, moon.key + ' at ' + ratio)
      }
  }
})
test('changing the chart never changes any physical state', () => {
  const w = solarSystem()
  const before = structuredClone(w)
  const c = new Camera()
  c.skip()
  for (const range of [50, 1e5, 5e6, 3e8, 2e9, 1e10]) {
    c.set(
      w.bodies[3].p,
      Y.map((k, j) => (j === 0 ? 1 : 0)),
      range,
    )
    for (const v of [true, false]) {
      c.trueScale = v
      c.update(0.5, w, 1920, 1080)
    }
  }
  assert.deepEqual(w, before)
})
test('projection inverse for large and small orbits', () => {
  for (const v of [0, 0.25, 0.6, 1])
    for (const d of [6700, 1e7, AU, 38 * AU]) {
      const p = [d * 0.5, d * 0.5, d * 0.7],
        c = new Chart(v)
      assert.ok(dist(c.inverse(c.map(p)), p) < 0.1)
    }
})
test('zero gravity keeps a freely launched moon on a straight line', () => {
  const w = empty(),
    a = addBody(w, 'earth', O),
    b = addBody(w, 'moon', [10000, 0, 0])
  b.v = orbitalVelocity(a, b.p)
  w.gravity = 0
  const initial = b.v.slice()
  for (let i = 0; i < 1000; i++) leapfrog(w, 60)
  close(b.p[0], 10000, 1e-10)
  close(b.p[2], 60000 * initial[2], 1e-5)
})
test('mass and volume are conserved by particle scaling and material density', () => {
  const b = birth('earth')
  b.matter = realize(lattice(8), b)
  const m = b.mu
  resizeBody(b, b.mu * 3, b.r * 0.4)
  let mass = 0
  for (let i = 3; i < b.matter.length; i += 16) mass += b.matter[i]
  close(mass, 3 * m, 1)
  convert(b, 1)
  const iron = b.mu
  convert(b, 2)
  close(iron / b.mu, 7.85 / 0.92, 1e-6)
})
test('a cut deposits heat locally and gives opposite signed momentum', () => {
  const b = birth('earth')
  b.matter = realize(lattice(8), b)
  impulse(b, 'slice', O, X, 0.08, 0.75)
  let far = 0,
    near = 0
  for (let i = 0; i < b.matter.length; i += 16) {
    const d = b.matter
    assert.ok(d[i] * d[i + 4] > 0)
    if (Math.abs(d[i]) > b.r * 0.5) far += d[i + 7]
    else near += d[i + 7]
  }
  assert.ok(near > 10 && far < near * 0.005)
})
test('rigid angular fit retains the sign and orientation of spin', () => {
  const b = birth('earth'),
    d = realize(lattice(11), b)
  const w = angularVelocity(d)
  close(dot(norm(w), b.axis), 1, 0.00002)
  close(len(w), b.spin, b.spin * 0.012)
})

test('a long throw reaches an offset intercept with no guidance after launch', async () => {
  const { solveTransfer } = await import('../src/transfer.js')
  const { rigid } = await import('../src/dynamics.js')
  const w = solarSystem(),
    target = w.bodies.find((b) => b.key === 'earth'),
    source = w.bodies.find((b) => b.key === 'mars')
  const solve = solveTransfer(w, source, target, 41, 0.45, [0, -0.43, -0.9], true)
  source.v = solve.velocity
  const templates = { 6: lattice(6), 8: lattice(8), 11: lattice(11), 15: lattice(15) }
  for (let k = 0; k < 360 && !source.matter; k++) rigid(w, 28800, templates)
  const q = approach(target, source)
  assert.ok(source.matter && target.matter)
  assert.ok(q.inbound > 0 && q.peri < q.touch)
  close(solve.speed, 41, 0.1)
  close(len(cross(sub(source.p, target.p), sub(source.v, target.v))) / (q.vc * q.touch), 0.45, 0.06)
})

test('subdividing falling material adds its impulse and energy without a second explosion', async () => {
  const { depositHeat } = await import('../src/grains.js')
  const make = () => {
    const b = birth('earth')
    b.spin = 0
    b.matter = realize(lattice(8), b)
    return b
  }
  const b = make(),
    mass = 22,
    energy = 88
  depositHeat(b, X, energy, mass, false, [0, 0, 12000])
  const p = O.slice(),
    L = O.slice()
  let thermal = 0,
    m = 0
  const d = b.matter
  for (let j = 0; j < d.length; j += 16) {
    const v = d.subarray(j + 4, j + 7),
      r = d.subarray(j, j + 3)
    const moment = cross(r, v)
    for (let k = 0; k < 3; k++) {
      p[k] += d[j + 3] * v[k]
      L[k] += d[j + 3] * moment[k]
    }
    thermal += d[j + 3] * d[j + 7]
    m += d[j + 3]
  }
  close(m, b.mu + mass, 1)
  close(thermal, energy, 2)
  close(len(p), 0, 0.01)
  close(L[2], 12000, 220)
})

test('at close range both scales preserve pre-contact radii', () => {
  for (const gap of [1100, 37, 0.25, 0]) {
    const w = empty(),
      a = addBody(w, 'earth', O),
      b = addBody(w, 'mars', [a.r + 3389.5 + gap, 0, 0])
    for (const prop of [true, false]) {
      const c = new Camera()
      c.skip()
      c.set(O, Z, 47000)
      c.trueScale = prop
      c.update(1, w, 1920, 1080)
      const [u, v] = c.frames
      close(u.r, a.r, 1e-7)
      close(v.r, b.r, 1e-7)
      close(dist(u.p, v.p) - u.r - v.r, gap, 1e-6)
    }
  }
})
test('ballistic grains can be selected, copied and returned to the pressure solver', async () => {
  const { spawnDust } = await import('../src/grains.js')
  const { pickGrains, reclaim, convert, impulse, rotateBody, copyBody } = await import('../src/actions.js')
  const w = empty(),
    rows = []
  for (let i = 0; i < 32; i++) rows.push(i * 5, 0, 0, 6, 0, 0, -4, 0.2, 0.0007, 33, 2, 0)
  const group = spawnDust(w, 'ejecta', O, O, rows)
  const c = new Camera()
  c.skip()
  c.set(O, Z, 7300)
  c.update(1, w, 1920, 1080)
  const hit = pickGrains(w, c, 960, 540)
  assert.equal(hit.idx, 0)
  assert.equal(pickGrains(w, c, 800, 540), null)
  assert.equal(pickGrains(w, c, 800, 540, 8, [1100, 540]).crowd, group)
  assert.equal(pickGrains(w, c, 800, 540, 8, [930, 540]), null)
  const clone = reclaim(w, hit, true)
  assert.equal(group.data.length, 32 * 12)
  const b = reclaim(w, hit)
  assert.equal(clone.matter.length, b.matter.length)
  close(b.mu + (group.data.length / 12) * 0.0007, 32 * 0.0007, 1e-6)
  convert(b, 1)
  rotateBody(b, Y, 0.35)
  impulse(b, 'heat', O, X, 0.8, 1, 0.5)
  const fresh = copyBody(w, b)
  assert.deepEqual(
    b.matter.filter((_, i) => i % 16 !== 14),
    fresh.matter.filter((_, i) => i % 16 !== 14),
  )
  assert.ok(fresh.matter.some((v, i) => i % 16 === 7 && v > 0.5))
})
test('the mass-weighted solver template uses the requested gravitational parameter', () => {
  for (const b of [birth('moon'), birth('earth'), birth('jupiter')]) {
    const d = realize(lattice(6), b)
    const mu = d.filter((_, i) => i % 16 === 3).reduce((a, m) => a + m, 0)
    close(mu / b.mu, 1, 0.000001)
  }
})

test('destinations stay on screen through the entire chart transition', () => {
  const w = solarSystem()
  for (const key of ['earth', 'moon', 'jupiter', 'saturn', 'pluto', 'uranus', 'io', 'halley', 'enceladus']) {
    const cam = new Camera()
    cam.skip()
    cam.update(0, w, 1920, 1080)
    const b = w.bodies.find((t) => t.key === key)
    cam.fly(b, w)
    let last
    for (let j = 0; j <= 165; j++) {
      cam.update(1 / 60, w, 1920, 1080)
      const f = cam.byId.get(b.id)
      assert.ok(f.visible, key + ' hidden on frame ' + j)
      if (last) assert.ok(Math.hypot(f.x - last.x, f.y - last.y) < 28, key + ' jumped on frame ' + j)
      assert.ok(dist(f.p, cam.eye) > f.r)
      last = f
    }
    close(last.x, 960, 0.01)
    close(last.y, 540, 0.01)
  }
})
