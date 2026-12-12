import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AU,
  C,
  catalog,
  children,
  DAY,
  diameter,
  ids,
  J2000,
  MAX,
  MIN,
  planetIds,
} from '../src/science/catalog'
import { Clock, MAX_RATE, parseRate, START, timelineWindow } from '../src/science/clock'
import { daylight, gravity, phase, twoBody } from '../src/science/labs'
import {
  angle,
  atE,
  days,
  elements,
  kepler,
  lightDirection,
  measure,
  mod,
  norm,
  position,
  relative,
  solarSystem,
  spin,
  sub,
  TAU,
  unit,
  velocity,
  world,
} from '../src/science/orbit'
import { compress, KM, knots, miniature, project, radius, scenePositions } from '../src/science/scale'
const close = (a: number, b: number, tolerance = 1e-6) =>
  assert.ok(Math.abs(a - b) < tolerance, a + ' vs ' + b)
test('Physical records and dates are finite and parent-ordered', () => {
  assert.equal(new Set(ids).size, 32)
  for (const id of ids) {
    const b = catalog[id]
    assert.ok(b.name.every(s => s.trim()) && b.radius > 0)
    if (b.parent)
      assert.ok(
        ids.indexOf(b.parent) >= 0 &&
          ids.indexOf(b.parent) < ids.indexOf(id) &&
          b.e! >= 0 &&
          b.e! < 1 &&
          b.a! > 0 &&
          b.period! > 0,
        id,
      )
    for (const n of [b.mass, b.density, b.kelvin, b.gravity])
      if (n !== undefined) assert.ok(n > 0 && Number.isFinite(n))
    if (b.known !== undefined) assert.ok(children(id).length <= b.known)
    close(diameter(id) / 2, b.radius)
    for (const t of [MIN, START, J2000, MAX]) {
      assert.ok(position(id, t).every(Number.isFinite))
      assert.deepEqual(position(id, t), solarSystem(t).helio[id])
    }
  }
})
test('Bounded Kepler solver gives small residuals and rejects non-elliptic or nonfinite inputs', () => {
  for (const e of [0, 0.1, 0.72, 0.9, 0.9999])
    for (const m of [0, 0.003, -2, Math.PI, 5.4, 192.35]) {
      const E = kepler(m, e)
      close(E - e * Math.sin(E), mod(m + Math.PI, TAU) - Math.PI, 1e-10)
    }
  assert.throws(() => kepler(1, 0.9, 1))
  assert.throws(() => kepler(1, 1))
  assert.throws(() => kepler(NaN, 0))
  assert.throws(() => kepler(0, -1))
})
// JPL Horizons geometric vectors, JDTDB 2451545.0, 500@10, ecliptic J2000, AU-D.
// Targets 199,299,3 (EMB),499,599,699,799,899. Broad educational checks only.
test('Heliocentric directions and radii agree with independent J2000 Horizons vectors within teaching tolerances', () => {
  const vectors = [
    [-0.1300936054, -0.4472876181, -0.024598307],
    [-0.718302296, -0.032654308, 0.04101418],
    [-0.1771587842, 0.9672193525, -0.000001139],
    [1.39071592, -0.013416318, -0.03446766],
    [4.00117744, 2.93857578, -0.10178528],
    [6.40641043, 6.56998845, -0.36907597],
    [14.43185528, -13.7343234, -0.23814177],
    [16.8120476, -24.99176325, 0.12722251],
  ]
  for (const [i, id] of planetIds.entries()) {
    const v = position(id, J2000),
      q = vectors[i] as [number, number, number]
    assert.ok(angle(v, q)! < (i < 4 ? 0.02 : 0.25), id)
    close(norm(v) / AU, norm(q), i < 4 ? 0.00025 : 0.02)
  }
})
test('Moon and Galilean systems are additive, time reversible and independent of parent spin', () => {
  for (const id of ['moon', 'io', 'triton', 'charon'] as const) {
    const parent = catalog[id].parent!,
      t = START
    const delta = sub(position(id, t), position(parent, t))
    close(norm(sub(delta, relative(id, t))), 0, 0.00001)
    const later = t + catalog[id].period! * DAY * 1000
    close(norm(sub(delta, relative(id, later))), 0, 0.001)
    assert.notEqual(spin(parent, t), spin(parent, t + DAY * 123))
    const initial = catalog[parent].spin
    try {
      catalog[parent].spin = 2.32
      assert.deepEqual(position(id, t), solarSystem(t).helio[id])
      close(norm(sub(delta, sub(position(id, t), position(parent, t)))), 0)
    } finally {
      catalog[parent].spin = initial
    }
  }
  const clock = new Clock()
  clock.tick(0)
  clock.tick(123)
  clock.reverse()
  clock.tick(246)
  assert.deepEqual(position('moon', clock.time), position('moon', START))
})
test('Scale and display mappings preserve physical state and common true-scale ratios', () => {
  const physical = solarSystem(START),
    before = measure('moon', 'earth', START)!
  const snapshot = structuredClone(physical)
  for (const blend of [0, 0.5, 1]) {
    const visual = scenePositions(physical.local, blend)
    assert.ok(visual.earth.every(Number.isFinite))
    assert.deepEqual(physical, snapshot)
    assert.equal(measure('moon', 'earth', START)!.km, before.km)
    const o = elements('earth', START)
    assert.deepEqual(project('earth', atE(o, kepler(o.M, o.e)), blend), visual.earth)
  }
  close(before.km / AU, before.au)
  close(before.km / C, before.light)
  close(radius('sun', 1) / radius('moon', 1), diameter('sun') / diameter('moon'))
  close(norm(project('venus', physical.local.venus, 1)), norm(physical.local.venus) * KM)
  for (const [a, r] of knots) close(compress(a), r)
  close(miniature('earth', 'earth', 1).distanceM, 117.4, 0.1)
  assert.equal(measure('moon', 'moon', START), undefined)
  assert.equal(measure('earth', 'moon', START, 'moon')?.degrees, undefined)
})
test('Clock rates, manual pause, visibility, bounds and real seconds', () => {
  const clock = new Clock()
  assert.equal(days(J2000), 0)
  for (const invalid of [
    '',
    ' ',
    '-',
    '0x10',
    'NaN',
    '--2',
    '1,2.3',
    'Infinity',
    '1e999',
    '1_000',
    '0.00001',
    String(MAX_RATE + 1),
  ])
    assert.equal(parseRate(invalid), null)
  assert.equal(parseRate('-1,5'), -1.5)
  assert.equal(clock.speed(NaN), false)
  clock.speed(1)
  clock.tick(0)
  clock.tick(500)
  clock.tick(1000)
  assert.equal(clock.time, START + 1000)
  clock.speed(0)
  clock.reverse()
  assert.ok(clock.paused && clock.rate === 1)
  clock.visibility(true, 1000)
  clock.visibility(false, 1e9)
  clock.tick(1e9 + 1)
  assert.equal(clock.time, START + 1000)
  clock.paused = false
  clock.tick(1e9 + 4001)
  assert.equal(clock.time, START + 500)
  clock.visibility(true, 1e9 + 4001)
  clock.tick(2e9)
  clock.visibility(false, 2e9)
  clock.tick(2e9 + 1)
  assert.equal(clock.time, START + 499)
  clock.jump(MIN + 1, false)
  clock.tick(0)
  clock.tick(25)
  assert.ok(clock.time === MIN && clock.paused && clock.boundary)
  clock.jump(MAX - 1, false)
  clock.reverse()
  clock.tick(45)
  clock.tick(70)
  assert.ok(Number(clock.time) === MAX && clock.paused && clock.boundary)
  assert.ok(!clock.jump(MAX + 1))
  clock.reset()
  assert.equal(clock.time, START)
  assert.ok(clock.observe('mercury', catalog.mercury.period!))
  clock.tick(0)
  for (let i = 1; i <= 25; i++) clock.tick(i * 500)
  close(clock.time, START + catalog.mercury.period! * DAY * 1000, 1)
  assert.equal(clock.paused, true)
})
test('Timeline spans slide within the model boundary and cover the entire interval at maximum zoom out', () => {
  for (const t of [MIN, MIN + 1e5, J2000, START, MAX - 1e5, MAX]) {
    for (const span of [1, 30, 365.25, 3652.5, 91312.5]) {
      const { lo, hi } = timelineWindow(t, span)
      assert.ok(lo >= MIN && hi <= MAX && lo <= t && t <= hi)
      assert.equal(hi - lo, Math.min(MAX - MIN, span * DAY * 1000))
      if (span === 91312.5) assert.deepEqual({ lo, hi }, { lo: MIN, hi: MAX })
    }
  }
  assert.throws(() => timelineWindow(NaN, 1))
  assert.throws(() => timelineWindow(START, -1))
})
test('Hemispheres, axial tilt, polar boundaries and phases', () => {
  for (const id of ['earth', 'moon', 'neptune'] as const) {
    const p = position(id, START)
    close(angle(world(p), world(lightDirection(p)))!, 180)
    close(norm(unit(p)), 1)
  }
  close(norm(velocity('earth', START)), 29.78, 1)
  close(daylight(23.44, 0, 40).hours!, 12)
  close(daylight(23.44, 90, 70).hours!, 24)
  close(daylight(23.44, 270, 70).hours!, 0)
  assert.equal(daylight(0, 0, 90).hours, undefined)
  close(daylight(0, 212, -81).hours!, 12)
  close(phase(0, false).frac, 0)
  close(phase(180, false).frac, 1)
  close(phase(90, false).frac, 0.5)
  assert.ok(phase(90, false).waxing && !phase(270, false).waxing)
  assert.ok(phase(0, true).z > 0.08)
  close(phase(0, false).z, 0)
  close(phase(0, false).sunDeg, 0.533, 0.002)
})
test('SI gravity, inverse square law, Kepler periods and test-mass independence', () => {
  const g = gravity(catalog.earth.mass!, catalog.earth.radius, 70)
  close(g.g, 9.82, 0.01)
  close(g.weight, g.g * 70)
  close(gravity(catalog.earth.mass!, catalog.earth.radius * 2, 50).g, g.g / 4)
  const earth = twoBody(1, 1, 0, 0)
  close(earth.period, 365.256, 0.04)
  close(twoBody(1, 4, 0.5, 0).period / earth.period, 8)
  close(twoBody(4, 1, 0, 0).period / earth.period, 0.5)
  assert.ok(twoBody(1, 1, 0.75, 0).v > twoBody(1, 1, 0.75, 0.5).v)
  assert.throws(() => twoBody(1, 1, 1, 0))
  assert.throws(() => gravity(NaN, 1, 0))
})
