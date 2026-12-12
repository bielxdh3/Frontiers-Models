// Catalog integrity and formatting tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BODIES, BODY, SOURCES, SIM_IDS, childrenOf, drawRadiusKm, RING_FEATURES, NA, UNAVAILABLE, UNKNOWN } from '../src/data/catalog.js';
import { PARENT, BODY_IDS, positionKm } from '../src/core/ephemeris.js';
import { ROTATION, SATELLITE_ELEMENTS, SMALL_BODY_ELEMENTS, GM } from '../src/data/elements.js';
import { massFromGM, meanDensity, surfaceGravity } from '../src/core/astro.js';
import { setLang } from '../src/i18n.js';
import * as F from '../src/core/format.js';

const REQUIRED = ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'moon', 'phobos', 'deimos', 'io', 'europa',
  'ganymede', 'callisto', 'titan', 'enceladus', 'miranda', 'ariel', 'umbriel', 'titania', 'oberon', 'triton', 'charon', 'pluto', 'ceres', 'eris',
  'haumea', 'makemake', 'vesta', 'comet', 'asteroidBelt', 'kuiperBelt', 'oortCloud'];

test('catalog: every required object exists with a unique stable identifier', () => {
  const ids = BODIES.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length, 'identifiers are unique');
  for (const id of REQUIRED) assert.ok(BODY[id], `missing ${id}`);
  assert.deepEqual([...SIM_IDS].sort(), [...BODY_IDS].sort(), 'every simulated catalog body has an ephemeris and vice versa');
});

test('catalog: classification, hierarchy, sources and physical values validate', () => {
  const kinds = new Set(['star', 'planet', 'moon', 'dwarf', 'asteroid', 'comet', 'region']);
  for (const b of BODIES) {
    assert.ok(kinds.has(b.kind), `${b.id} kind`);
    assert.match(b.color, /^#[0-9a-f]{6}$/i, `${b.id} colour`);
    if (b.parent !== null) assert.ok(BODY[b.parent], `${b.id} parent ${b.parent} exists`);
    assert.ok(Array.isArray(b.src) && b.src.length > 0, `${b.id} has sources`);
    for (const s of b.src) assert.ok(SOURCES[s], `${b.id} cites unknown source ${s}`);
    if (b.sim === 'full') {
      assert.equal(PARENT[b.id], b.parent, `${b.id} catalog parent matches the ephemeris hierarchy`);
      assert.ok(drawRadiusKm(b) > 0 && Number.isFinite(drawRadiusKm(b)), `${b.id} radius`);
      assert.ok(b.visual && typeof b.visual.recipe === 'string', `${b.id} has a visual recipe`);
      if (typeof b.density === 'number') assert.ok(b.density > 0.3 && b.density < 8, `${b.id} density ${b.density}`);
      if (typeof b.albedo === 'number') assert.ok(b.albedo > 0 && b.albedo <= 1, `${b.id} albedo`);
      assert.ok(ROTATION[b.id] || SATELLITE_ELEMENTS[b.id], `${b.id} has a rotation model`);
    } else {
      assert.ok(Array.isArray(b.extentAu) && b.extentAu[0] < b.extentAu[1], `${b.id} extent`);
    }
  }
  assert.equal(BODY.moon.parent, 'earth'); assert.equal(BODY.charon.parent, 'pluto'); assert.equal(BODY.triton.parent, 'neptune');
  assert.equal(BODY.comet.hypothetical, true); assert.equal(BODY.oortCloud.sim, 'schematic');
});

test('catalog: rendered moons are distinguished from sourced known-moon counts', () => {
  for (const b of BODIES) {
    if (!b.moons || b.moons.state) continue;
    assert.ok(Number.isInteger(b.moons.known) && b.moons.known >= 0, `${b.id} known count`);
    assert.ok(b.moons.shown.length <= b.moons.known, `${b.id} shows no more moons than are known`);
    assert.deepEqual([...b.moons.shown].sort(), childrenOf(b.id).sort(), `${b.id} shown list equals its simulated children`);
  }
  assert.equal(BODY.saturn.moons.known, 293); assert.equal(BODY.saturn.moons.shown.length, 2);
  assert.equal(BODY.jupiter.moons.known, 115); assert.equal(BODY.earth.moons.known, 1); assert.equal(BODY.mercury.moons.known, 0);
});

test('catalog: tabulated values are consistent with values derived from GM', () => {
  for (const id of ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) {
    const b = BODY[id];
    assert.ok(Math.abs(massFromGM(GM[id]) / b.massKg - 1) < 2e-3, `${id} mass`);
    assert.ok(Math.abs(meanDensity(GM[id], b.R.mean) / b.density - 1) < 5e-3, `${id} density`);
  }
  assert.ok(Math.abs(surfaceGravity(GM.jupiter, BODY.jupiter.R.eq) - 24.79) < 0.02);
  for (const id of Object.keys(SATELLITE_ELEMENTS)) assert.ok(Math.abs(meanDensity(GM[id], BODY[id].R.mean) / BODY[id].density - 1) < 0.02, `${id} density`);
});

test('catalog: rings sit inside the innermost displayed moon and small-body elements are sane', () => {
  for (const [id, f] of Object.entries(RING_FEATURES)) {
    const r = BODY[id].visual.rings;
    const radii = f.flatMap((x) => (typeof x === 'number' ? [x] : [x.inner, x.outer]));
    assert.ok(Math.min(...radii) >= r.inner - 1e-9 && Math.max(...radii) <= r.outer + 1e-9, `${id} ring features inside the ring extent`);
    const innermost = Math.min(...childrenOf(id).map((m) => SATELLITE_ELEMENTS[m].a)) / BODY[id].R.eq;
    assert.ok(r.outer < innermost, `${id} rings end before its innermost shown moon`);
  }
  for (const [id, s] of Object.entries(SMALL_BODY_ELEMENTS)) {
    assert.ok(s.e >= 0 && s.e < 1 && s.a > 0, id);
    assert.ok(Math.abs(0.9856076686 / s.a ** 1.5 / s.n - 1) < 2e-3, `${id}: mean motion matches a^-1.5`);
  }
  const eris = Math.hypot(...positionKm('eris', 2461200.5)) / 149597870.7;
  assert.ok(eris > 90 && eris < 98, `Eris is near aphelion (${eris.toFixed(1)} au)`);
});

test('format: locale-aware numbers, units and honest value states', () => {
  setLang('pt');
  assert.equal(F.fixed(384400, 0), '384.400'); assert.equal(F.sig(1.2345678, 4), '1,235');
  assert.equal(F.km(149597870.7), '149,6 milhões de km'); assert.equal(F.km(384400), '384.400 km');
  assert.equal(F.au(149597870.7), '1 UA'); assert.equal(F.sci(5.97217e24, 4), '5,972 × 10²⁴');
  assert.equal(F.lightTime(499.004784), '8 min 19 s'); assert.equal(F.lightTime(1.2822), '1,28 s');
  assert.equal(F.dateUTC(Date.UTC(2026, 11, 12, 12)), '12 dez 2026 · 12:00 UTC');
  assert.equal(F.value(NA, String), 'Não se aplica'); assert.equal(F.value(UNKNOWN, String), 'Desconhecido');
  assert.equal(F.value(UNAVAILABLE, String), 'Não incluído neste conjunto de dados'); assert.equal(F.value(0, (x) => F.fixed(x, 0)), '0');
  assert.equal(F.rateText(86400), '1 dia/s (86.400×)'); assert.equal(F.rateText(1), '1×');
  assert.equal(F.duration(0.99726968), '23 h 56 min'); assert.equal(F.temperature(288), '288 K (15 °C)');
  setLang('en');
  assert.equal(F.fixed(384400, 0), '384,400'); assert.equal(F.km(149597870.7), '149.6 million km'); assert.equal(F.au(149597870.7), '1 AU');
  assert.equal(F.dateUTC(Date.UTC(2026, 11, 12, 12)), '12 Dec 2026 · 12:00 UTC'); assert.equal(F.value(NA, String), 'Not applicable');
  assert.equal(F.rateText(86400), '1 day/s (86,400×)'); assert.equal(F.duration(4332.59), '11.86 years');
  assert.equal(F.isoUTC(Date.UTC(2026, 11, 12, 12)), '2026-12-12T12:00:00Z');
  assert.equal(F.parseDateUTC('2026-12-12', '12:00'), Date.UTC(2026, 11, 12, 12)); assert.equal(F.parseDateUTC('2026-02-30'), null);
  assert.equal(F.parseDateUTC('1600-01-01'), Date.UTC(1600, 0, 1)); assert.equal(F.parseDateUTC('abc'), null); assert.equal(F.parseDateUTC('2024-02-29') !== null, true);
  setLang('pt');
});
