import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { stories } from '../src/content/bodies'
import { tours } from '../src/content/tours'
import { calendar, convert, fold, language, sci } from '../src/locale'
import {
  bodyLink,
  catalog,
  diameter,
  ids,
  major,
  mapped,
  planetIds,
  regions,
  sources,
} from '../src/science/catalog'
import { START } from '../src/science/clock'
import { daylight, gravity, phase, twoBody } from '../src/science/labs'
import { norm, pole, relative, solarSystem, sub, world } from '../src/science/orbit'
import { extent, KM, miniature, radius, ringRatio, scenePositions } from '../src/science/scale'
import { decodeImport, defaults, emptyLibrary, overlays, overview, type Entry } from '../src/state'
test('Catalog coverage, localized names and distinct sourced articles', () => {
  for (const i of [0, 1]) {
    const storiesSet = new Set()
    for (const id of ids) {
      const b = catalog[id]
      assert.ok(b.name[i].length >= 2 && stories[id][i].split(' | ').length === 3)
      assert.equal(storiesSet.has(stories[id][i]), false)
      storiesSet.add(stories[id][i])
      assert.ok(bodyLink(id).startsWith('https://science.nasa.gov/'))
      assert.equal(b.id, id)
      assert.ok(!b.ring || (b.ring[0] > b.radius && b.ring[1] > b.ring[0]))
    }
  }
  for (const url of [...Object.values(sources), ...regions.map(bodyLink)])
    assert.equal(new URL(url).protocol, 'https:')
  assert.equal(tours.length, 6)
  for (const tour of tours) {
    assert.ok(tour.stops.length >= 4)
    for (const s of tour.stops) assert.ok(ids.includes(s.id) && s.text.every(t => t.length > 40))
  }
  assert.ok(major.every(id => tours[0].stops.some(s => s.id === id)))
})
test('Local attribution and progressive map files cover all textured bodies', () => {
  const manifest = JSON.parse(readFileSync('public/asset-manifest.json', 'utf8'))
  assert.ok(manifest.license === 'CC BY 4.0')
  for (const key of [...mapped, 'clouds', 'lights', 'rings'].map(k => (k === 'lights' ? 'night' : k))) {
    assert.ok(manifest.maps[key].source && manifest.maps[key].role && manifest.maps[key].fallback)
    for (const type of key === 'rings' ? [''] : ['', '-small'])
      assert.ok(existsSync('public/maps/' + key + type + '.webp'))
  }
})
test('Locale formatting and unit conversions survive switches', () => {
  assert.equal(fold('  JÚPITER '), 'jupiter')
  assert.equal(convert(1.609344, 'mi'), 1)
  assert.equal(sci(5.97217e24, 'pt'), '5,9722 × 10²⁴')
  assert.equal(sci(0.00005, 'en'), '5 × 10⁻⁵')
  assert.equal(calendar(Date.UTC(2020, 0, 1, 0), 'pt', 'iso'), '2020-01-01')
  assert.equal(language('en').duration(3600), '1 h')
  assert.equal(language('pt').duration(86400), '1 d')
  assert.equal(language('en').duration(365.25 * 86400), '1 yr')
  assert.ok(Math.abs(catalog.earth.kelvin! - 288.15) < 1e-8)
  assert.equal(catalog.sun.kelvin, 5772)
})
test('Reference ratios, thermal limits and scale invariance including satellites', () => {
  const t = START,
    sys = solarSystem(t)
  const g = gravity(catalog.earth.mass!, catalog.earth.radius, 70)
  const ratio = diameter('jupiter') / diameter('earth')
  const T = twoBody(1, 1, 0.2, 0).period
  const before = structuredClone(catalog)
  for (const scale of [0, 0.17, 1, 0.28, 0]) {
    const positions = scenePositions(sys.local, scale)
    assert.equal(gravity(catalog.earth.mass!, catalog.earth.radius, 70).weight, g.weight)
    assert.equal(diameter('jupiter') / diameter('earth'), ratio)
    assert.equal(twoBody(1, 1, 0.2, 0.4).period, T)
    for (const id of ids) {
      const r = radius(id, scale)
      assert.ok(r > 0 && Number.isFinite(extent(id, scale, true)))
      if (catalog[id].kind === 'moon') {
        const host = catalog[id].parent!
        const separation = norm(sub(positions[id], positions[host]))
        assert.ok(separation > radius(host, scale) * ringRatio(host) + r, id)
        if (scale === 1) assert.ok(Math.abs(norm(relative(id, t)) * KM - separation) < 1e-10)
      }
      assert.ok(Math.abs(miniature(id, id, 2.5).cm - 2.5) < 1e-9)
    }
  }
  assert.deepEqual(before, catalog)
  for (const id of ['venus', 'uranus', 'pluto'] as const) assert.ok(pole(id)[2] < 0)
  for (const id of planetIds) {
    assert.ok(Math.abs(norm(world(pole(id))) - 1) < 1e-6)
    if (catalog[id].ring) assert.ok(Math.abs(extent(id, 1) - catalog[id].ring![1] * KM) < 1e-10)
  }
})
test('Polar geometry and hypothetical orbital boundaries', () => {
  for (const lat of [-90, -65, -23.44, 0, 60, 90]) {
    const a = daylight(23.44, 90, lat),
      b = daylight(23.44, 90, -lat)
    assert.ok(Math.abs(a.hours! + b.hours! - 24) < 1e-6)
  }
  for (const tilt of [true, false])
    for (const angle of [0, 30, 90, 129, 180, 275, 360]) {
      const q = phase(angle, tilt)
      assert.ok(q.frac >= 0 && q.frac <= 1)
      assert.ok(Math.abs(q.x ** 2 + q.y ** 2 + q.z ** 2 - 1) < 1e-10)
    }
  const c = twoBody(0.1, 0.2, 0.9, 0),
    d = twoBody(0.1, 0.2, 0.9, 0.5)
  assert.ok(Math.abs(c.peri - c.x) < 1e-8 && Math.abs(c.apo + d.x) < 1e-8)
  assert.ok(Math.abs(c.v * c.peri - d.v * c.apo) < 1e-7)
})
test('Portable data validates all nested bounds and public scenes cannot carry private content', () => {
  const scene = {
    version: 1,
    type: 'scene',
    time: START,
    overlays: overlays(defaults()),
    camera: { ...overview(), target: 'moon', mode: 'follow' },
    selected: 'moon',
  }
  const data = emptyLibrary(),
    note: Entry = {
      type: 'note',
      id: 'moon',
      key: 'my-key',
      note: 'Private',
      title: 'Moon',
      time: START,
      scale: 'explore',
    }
  data.entries.push(note)
  const round = (v: unknown) => decodeImport(JSON.stringify(v))
  assert.deepEqual(round(data), data)
  assert.deepEqual(round(scene), scene)
  assert.ok(!JSON.stringify(scene).includes(note.note!))
  for (const obj of [
    { ...data, version: 999 },
    { ...data, entries: [note, note] },
    { ...scene, selected: 'bad id' },
    { ...scene, time: -1e17 },
    { ...scene, overlays: { ...scene.overlays, scale: 'fake' } },
    { ...scene, entries: data.entries },
    { ...scene, camera: { ...scene.camera, pan: [0, 0, 1e10] } },
    { ...scene, camera: { ...scene.camera, zoom: -1 } },
    { ...data, entries: [{ ...note, note: '<script>alert(1)</script>' }] },
    { ...data, prefs: { ...data.prefs, bg: NaN } },
    { ...data, prefs: { ...data.prefs, opacity: 1.5 } },
    { ...data, entries: [{ ...note, note: 'x'.repeat(2401) }] },
  ])
    assert.throws(() => round(obj))
  assert.throws(() => decodeImport(' '.repeat(2000001)))
})
