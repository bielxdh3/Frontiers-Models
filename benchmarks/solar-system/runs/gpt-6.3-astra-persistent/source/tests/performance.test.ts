import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AdaptiveQuality } from '../src/scene/quality'
test('Transient frame stalls do not trigger adaptation and sustained performance recovers from low quality', () => {
  const q = new AdaptiveQuality('high')
  const run = (ms: number, count: number, compact = false) => {
    for (let i = 0; i < count; i++) q.sample(ms, compact)
  }
  run(50, 40)
  run(16, 130)
  run(47, 45)
  run(16, 130)
  assert.equal(q.current, 'high')
  run(50, 81)
  assert.equal(q.current, 'medium')
  run(65, 64)
  assert.equal(q.current, 'low')
  run(16, 240)
  assert.equal(q.current, 'low')
  run(16, 275)
  assert.equal(q.current, 'medium')
  run(16, 515, true)
  assert.equal(q.current, 'medium')
  run(16, 515)
  assert.equal(q.current, 'high')
  run(500, 10)
  assert.equal(q.current, 'high')
})
