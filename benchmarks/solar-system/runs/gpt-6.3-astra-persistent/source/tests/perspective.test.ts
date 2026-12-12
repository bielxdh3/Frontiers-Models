import assert from 'node:assert/strict'
import test from 'node:test'
import { MAX, MIN, planetIds } from '../src/science/catalog'
import { START } from '../src/science/clock'
import { cross, dot, elements, norm, position, sub, unit } from '../src/science/orbit'
import { eclipticNodes, reversal, skyTrack, turn } from '../src/science/perspective'

test('Ecliptic nodes lie on the ellipse in the correct crossing directions', () => {
  for (const time of [MIN, START, MAX]) {
    for (const id of [...planetIds, 'pluto', 'vesta', 'comet'] as const) {
      const orbit = elements(id, time)
      const nodes = eclipticNodes(orbit)
      if (id === 'earth') {
        assert.equal(nodes, undefined)
        continue
      }
      assert.ok(nodes)
      for (const sign of [1, -1]) {
        const point = sign === 1 ? nodes.ascending : nodes.descending
        const normal = cross(orbit.u, orbit.v)
        assert.ok(Math.abs(point[2]) < 0.00001)
        assert.ok(Math.abs(dot(unit(point), normal)) < 1e-12)
        assert.ok(sign * cross(normal, point)[2] > 0)
        const x = dot(orbit.u, point) / orbit.a + orbit.e
        const y = dot(orbit.v, point) / orbit.a / Math.sqrt(1 - orbit.e ** 2)
        assert.ok(Math.abs(x * x + y * y - 1) < 1e-10)
      }
    }
  }
})

test('Geometric apparent motion preserves time and handles crossing the longitude origin', () => {
  assert.equal(turn(359, 2), 3)
  assert.equal(turn(0.75, 359.75), -1)
  for (const id of planetIds) {
    if (id === 'earth') continue
    for (const time of [MIN, START, MAX]) {
      const center = reversal(id, time)
      const e = skyTrack(id, 'earth', center),
        s = skyTrack(id, 'sun', center)
      assert.ok(e[0].time >= MIN && s.at(-1)!.time <= MAX, id)
      assert.ok(e[90].rate < 0, id + ' ' + new Date(time).toISOString())
      assert.ok(e.some(q => q.rate > 0))
      assert.ok(s.every(q => q.rate > 0 && q.advance < 10))
      for (let k = 0; k < e.length; k += 13) {
        assert.equal(e[k].time, s[k].time)
        assert.deepEqual(e[k].body, s[k].body)
        assert.deepEqual(e[k].ray, sub(position(id, e[k].time), position('earth', e[k].time)))
        assert.equal(norm(e[k].ray), e[k].distance)
        assert.ok(Math.abs(e[k].advance) < 5)
      }
    }
  }
})
