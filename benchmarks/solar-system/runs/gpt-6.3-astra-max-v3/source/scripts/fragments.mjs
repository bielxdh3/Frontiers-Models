import assert from 'node:assert/strict'
import { body } from '../src/catalog.js'
import { fill, lattice } from '../src/matter.js'
import { islands, partition } from '../src/fragments.js'
import { overflow } from '../src/stellar.js'
import { add, sub, dot, mul, cross, len, zero } from '../src/math.js'
import { captureFrame, seek } from '../src/playback.js'

function totals(list) {
  let m = 0,
    p = zero(),
    l = zero(),
    n = 0
  for (const b of list) {
    if (!b.cloud) {
      m += b.mu
      p = add(p, mul(b.v, b.mu))
      continue
    }
    const cloud = b.cloud
    for (let i = 0; i < cloud.length; i += 16) {
      n++
      const w = cloud[i + 3],
        x = add(b.p, cloud.subarray(i, i + 3)),
        v = add(b.v, cloud.subarray(i + 4, i + 7))
      m += w
      p = add(p, mul(v, w))
      l = add(l, mul(cross(x, v), w))
    }
  }
  return { m, p, l, n }
}
const ratio = (a, b) => len(sub(a, b)) / Math.max(1, len(a))
const world = body(3, [0, 0, 0], [0, 1, 0]),
  companion = body(10, [22000, 0, 0], [0, 5.25, 0])
fill(world, lattice(12))
fill(companion, lattice(8))
const pts = new Float32Array(world.cloud.length + companion.cloud.length + 16)
pts.set(world.cloud)
for (let i = 0; i < companion.cloud.length; i += 16) {
  const k = world.cloud.length + i
  pts.set(companion.cloud.subarray(i, i + 16), k)
  pts[k] += 22000
  pts[k + 5] += 4.25
}
pts.set([100000, 0, 0, 2, 30, 0, 0, 0.4, 1, 0, 0, 900, 0, 0, 0, 3], pts.length - 16)
world.cloud = pts
const before = totals([world])
assert.equal(islands([world]).length, 3)
const pieces = partition([world])
const after = totals(pieces)
assert.equal(before.n, after.n)
assert.ok(Math.abs(before.m - after.m) < 1e-6)
assert.ok(ratio(before.p, after.p) < 1e-6)
assert.ok(ratio(before.l, after.l) < 1e-6)
assert.equal(pieces.filter((b) => b.frozen).length, 2)
assert.equal(pieces.filter((b) => b.loose).length, 1)
assert.ok(pieces[0].shape && pieces[1].shape)
assert.equal(partition([world], 0), null)
console.log(
  'Two bound components and one independent escaping particle, all mass, linear and angular momentum retained',
)
const star = body(0),
  hole = body(26, [1450000, 0, 0], [0, 170, 0])
const list = [star, hole],
  original = totals(list)
overflow(list, star, hole, 90, 32000, 1)
assert.ok(list[2].cloud && star.mu < original.m - hole.mu)
const end = totals(list)
assert.ok(Math.abs(end.m - original.m) / original.m < 1e-7)
assert.ok(ratio(original.p, end.p) < 1e-6)
console.log('Stellar overflow transferred gas, mass and linear momentum')
const game = { time: 0, elapsed: 0, bodies: pieces, cam: { center: zero(), span: 90000 } }
const initial = captureFrame(game)
game.time = 100
game.elapsed = 0.1
game.bodies[0].cloud[0] += 200
const next = captureFrame(game)
game.history = [initial, next]
game.cursor = 0.05
const frozen = initial.bodies[0].cloud[0]
seek(game)
assert.ok(Math.abs(game.bodies[0].cloud[0] - frozen - 100) < 0.001)
assert.equal(initial.bodies[0].cloud[0], frozen)
console.log('Replay interpolation without history mutation')
