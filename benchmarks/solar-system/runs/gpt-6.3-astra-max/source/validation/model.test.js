import test from 'node:test'
import assert from 'node:assert/strict'
import { AU, DAY, C, G, MIN, MAX, J2000, YEAR } from '../src/elements.js'
import { byId as B, catalog, bodies, major } from '../src/catalog.js'
import {
  tick,
  parseRate,
  solve,
  point,
  orbit,
  evaluate,
  measure,
  display,
  world,
  length,
  mul,
  add,
  sub,
  unit,
  gravity,
  lunar,
  season,
  experiment,
  fmt,
  tau,
} from '../src/model.js'
const near = (x, y, eps) => assert.ok(Math.abs(x - y) < eps, x + ' expected ' + y)
test('catalog keys, units, URLs and distinct content', () => {
  assert.equal(new Set(catalog.map((b) => b.id)).size, catalog.length)
  assert.equal(new Set(catalog.map((b) => b.story)).size, catalog.length)
  for (const b of catalog) {
    assert.ok(b.url.startsWith('https://'))
    assert.equal(b.story.split('|').length, 2)
    if (b.parent) assert.ok(B[b.parent].children.includes(b.id))
    if (b.r) {
      assert.equal(b.r * 2, b.d)
      assert.ok(b.r > 0)
      if (b.period) assert.ok(b.a > 0 && b.period > 0)
    }
    if (b.count != null) assert.ok(b.children.length <= b.count)
  }
})
test('Kepler residuals, circular, eccentric and bounded failure', () => {
  for (let e of [0, 0.0167, 0.205, 0.54, 0.84, 0.9])
    for (let m of [-8, -1, 0, 0.3, 3.1, 6, 9]) {
      const E = solve(m, e)
      near(E - e * Math.sin(E), m % tau, 1e-10)
    }
  assert.throws(() => solve(1, 1))
  assert.throws(() => solve(2, 0.84, 1))
  assert.throws(() => solve(NaN, 0))
})
test('finite positions across JPL time interval, independent of visit order', () => {
  for (let t of [MIN, J2000, Date.UTC(2026, 9, 3), MAX]) {
    const model = evaluate(t)
    evaluate(MAX)
    assert.deepEqual(evaluate(t), model)
    for (const { p, local, v, r } of Object.values(model))
      assert.ok([...p, ...local, ...v, r].every(Number.isFinite))
  }
})
test('J2000 EMB and Mars, broad JPL heliocentric checkpoints in AU', () => {
  const e = evaluate(J2000)
  near(e.earth.p[0] / AU, -0.177, 0.001)
  near(e.earth.p[1] / AU, 0.967, 0.001)
  near(e.mars.p[0] / AU, 1.391, 0.002)
  near(e.mars.p[1] / AU, -0.013, 0.002)
  near(length(e.earth.p) / AU, 0.9833, 0.0004)
  near(length(e.moon.local), 400000, 8000)
})
test('JPL orbital periods, satellite hierarchy independent of parent spin', () => {
  for (let b of [B.moon, B.io, B.titan, B.triton, B.charon]) {
    const t = Date.UTC(2020, 4, 14),
      p = evaluate(t),
      q = evaluate(t + b.period * 86400000)
    near(length(sub(p[b.id].local, q[b.id].local)), 0, 0.002)
    near(length(sub(sub(p[b.id].p, p[b.parent].p), p[b.id].local)), 0, 0.00001)
    const parent = B[b.parent],
      spin = parent.spin
    parent.spin = 42
    try {
      assert.deepEqual(evaluate(t)[b.id].p, p[b.id].p)
    } finally {
      parent.spin = spin
    }
  }
  const p = evaluate(J2000),
    q = evaluate(J2000 + B.earth.period * 86400000)
  near(length(sub(p.earth.p, q.earth.p)) / AU, 0, 0.0005)
  near(B.mercury.period, 87.969, 0.01)
})
test('one scale is a coordinate conversion, the other cannot change measurements', () => {
  for (let t of [MIN, J2000, MAX]) {
    const a = evaluate(t, true),
      b = evaluate(t, false)
    for (const id of ['earth', 'moon', 'io', 'saturn', 'comet']) {
      assert.deepEqual(measure(a, id, 'sun', 'mars'), measure(b, id, 'sun', 'mars'))
      near(length(sub(a[id].v, world(mul(a[id].p, 1 / AU)))), 0, 1e-12)
      assert.deepEqual(a[id].light, unit(world(mul(a[id].p, -1))))
    }
    near(a.jupiter.r / a.earth.r, B.jupiter.d / B.earth.d, 1e-12)
    near(gravity(B.earth.mass, B.earth.eq), 9.8, 0.01)
    near(gravity(B.jupiter.mass, B.jupiter.eq), 24.79, 0.02)
  }
})
test('speed, 1x, elapsed bound, reverse, zero, finite input and date limits', () => {
  let c = { playing: true, t: J2000, dir: 1, rate: 1 }
  tick(c, 500)
  tick(c, 500)
  assert.equal(c.t, J2000 + 1000)
  c.rate = DAY
  const p = evaluate(c.t)
  tick(c, 300)
  c.dir = -1
  tick(c, 300)
  assert.deepEqual(evaluate(c.t), p)
  c.playing = false
  const t = c.t
  tick(c, 250)
  assert.equal(t, c.t)
  for (let raw of ['', ' ', '1e20', 'NaN', 'Infinity', '-31557601', '4x', '0.001', null])
    assert.equal(parseRate(raw), null)
  for (let v of [0, 1, 10, 100, 1000, 3600, DAY, -DAY, 7 * DAY, 30 * DAY, 365.25 * DAY])
    assert.equal(parseRate(v), v)
  assert.equal(parseRate('-3,2'), -3.2)
  c.playing = true
  c.t = MIN + 1
  assert.equal(tick(c, 200), true)
  assert.equal(c.t, MIN)
  assert.equal(c.playing, false)
  c.t = MAX - 1
  c.dir = 1
  c.playing = true
  tick(c, 1)
  assert.equal(c.t, MAX)
  c.t = J2000
  c.playing = true
  tick(c, 99999)
  assert.equal(c.t - J2000, 500 * DAY)
})
test('measurements reject degenerate endpoints, true units and angle', () => {
  const s = { x: { p: [AU, 0, 0] }, y: { p: [0, AU, 0] }, o: { p: [0, 0, 0] } }
  assert.equal(measure(s, 'x', 'x'), null)
  assert.equal(measure(s, 'x', 'o', 'o').angle, null)
  near(measure(s, 'o', 'x', 'y').seconds, 499.00478, 0.0001)
  near(measure(s, 'x', 'y', 'o').angle, 90, 0.00001)
  assert.equal(DAY, 86400)
  assert.equal(YEAR * DAY, 31557600)
  assert.match(fmt(B.earth.mass, 'en'), /E24/)
  assert.match(fmt(0.125, 'pt-BR', 3), /0,125/)
})
test('light, alignment, summer, polar day and night', () => {
  near(lunar(0, false).fraction, 0, 1e-10)
  near(lunar(90, true).fraction, 0.5, 1e-10)
  near(lunar(180, false).fraction, 1, 1e-10)
  near(lunar(180, true).offset, -5.16, 0.0001)
  near(season(0, 180, -85).hours, 12, 0.00001)
  assert.equal(season(23.44, 90, 70).hours, 24)
  assert.equal(season(23.44, 90, -70).hours, 0)
})
test('isolated SI gravity experiment, third law and periapsis speed', () => {
  const x = experiment(1, 1, 0.5, 0),
    y = experiment(1, 2, 0.5, 0),
    z = experiment(4, 1, 0.5, Math.PI)
  near(x.T, 365.26, 0.03)
  near(y.T / x.T, Math.sqrt(8), 1e-10)
  near(z.T / x.T, 0.5, 1e-10)
  near(x.v / z.v, 1.5, 1e-10)
  assert.equal(x.q, 0.5)
  assert.equal(x.Q, 1.5)
})
