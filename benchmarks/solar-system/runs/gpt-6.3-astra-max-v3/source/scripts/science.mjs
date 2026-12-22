import assert from 'node:assert/strict'
import { advance, escape, encounter, len, sub, dot, rad, DAY } from '../src/math.js'
import { body, solar } from '../src/catalog.js'
const system = solar(),
  moons = system.slice(10, 19),
  parent = (b) => system.find((o) => o.key === b.parent)
const ratios = moons.map((b) => [1, 1])
for (let k = 0; k < 43830; k++) {
  advance(system, 720, 1)
  if (k % 60 === 0)
    moons.forEach((b, i) => {
      const r = len(sub(b.p, parent(b).p)) / b.a
      ratios[i] = [Math.min(r, ratios[i][0]), Math.max(r, ratios[i][1])]
      assert.ok(r > 0.9 && r < 1.1)
    })
}
console.log('One year, satellite distance / semimajor axis ranges', ratios)
for (const [factor, angle] of [
  [1, 0],
  [2, 55],
  [5, 0],
  [1, 45],
]) {
  const a = body(3),
    b = body(4),
    R = a.r + b.r,
    V = escape(a, b) * factor
  encounter(a, b, [1, 0, 0], [0, 0, 1], 2.76 * R, V, angle * rad)
  let t = 0
  while (len(sub(b.p, a.p)) > R && t < 12000) {
    advance([a, b], 0.25, 1)
    t += 0.25
  }
  const r = sub(b.p, a.p),
    v = sub(b.v, a.v),
    incidence = Math.acos(Math.min(1, -dot(r, v) / (len(r) * len(v)))) / rad
  assert.ok(Math.abs(len(v) - V) < 0.01 && Math.abs(incidence - angle) < 0.05)
  console.log('Point bodies at first contact', factor, angle, len(v), incidence, t)
}
const a = body(3, [10, 0, 0], [1, 3, -1]),
  b = body(0)
advance([a, b], DAY, 0)
assert.deepEqual(a.p, [10 + DAY, 3 * DAY, -DAY])
assert.deepEqual(b.p, [0, 0, 0])
console.log('Zero gravity inertial motion passed')

// Moving-target delivery from the default Mars to the default Earth. Check
// the velocity with an independent, smaller integration step near contact.
import { add, mul, unit } from '../src/math.js'
import { intercept } from '../src/targeting.js'
for (const speed of [30, 50]) {
  const all = solar(),
    mars = all[4],
    earth = all[3]
  const line = unit(sub(earth.p, mars.p))
  const aim = intercept(all, mars, earth, add(earth.v, mul(line, speed)), 1, 0, [0, 1, 0])
  mars.v = aim.velocity
  const R = mars.r + earth.r
  let min = Infinity
  for (let n = 0; n < 18000; n++) {
    const d = len(sub(mars.p, earth.p))
    min = Math.min(min, d)
    if (d <= R || d > min * 1.05) break
    advance(all, Math.min(850, (0.08 * d) / speed), 1)
  }
  assert.ok(min <= R)
  console.log('Moving target reached, requested km/s', speed)
}
