// Numerical tests for the scientific core. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AU_KM, C_KMS, DEG, RAD, TAU, DAY_S, J2000_JD, LIGHT_YEAR_AU, TIME_RANGE, msToJD, jdToMs, v3, wrap180, eclToRender, renderToEcl,
  EARTH_RADIUS_EQ_KM, tierOfMs, simMsToJD, jdToSimMs, TT_MINUS_UTC_S,
} from '../src/core/units.js';
import { solveKepler, trueFromEccentric, eccentricFromTrue, positionFromElements, pointAtTrueAnomaly, keplerStats, orbitalPeriod, visVivaSpeed } from '../src/core/kepler.js';
import {
  positionKm, relativeKm, velocityKms, planetElements, systemBarycenterKm, BODY_IDS, PARENT, PLANET_IDS, orbitalPeriodDays, helioElements,
  satelliteOrbitNormal, sampleOrbit, apsides, modelOf, moonGeocentricKm, cometActivity,
} from '../src/core/ephemeris.js';
import { bodyAxes, obliquityDeg, subsolarPoint, solarDay, rotationPeriodHours, isLocked } from '../src/core/orientation.js';
import { ScaleMapper, KM_PER_DU_TRUE, HELIO_DU_AT_1AU } from '../src/core/scale.js';
import {
  lightTimeSeconds, distanceKm, phaseAngle, illuminatedFraction, surfaceGravity, weightNewton, massFromGM, meanDensity, escapeVelocityKms,
  moonElongationDeg, nextMoonPhase, nextOpposition, phaseIndex, PHASE_NAMES, solarDeclination, dayLength, noonAltitude,
  shadowRadii, lunarEclipseType, solarEclipseType, apparentSizes, sandboxOrbit, sandboxState, eclipticLatitudeFrom, LAB_BODIES, SANDBOX_LIMITS,
} from '../src/core/astro.js';
import { SimClock, RATE_PRESETS, DEFAULT_RATE, MAX_FRAME_MS, rateFromSlider, sliderFromRate, RATE_MIN, RATE_MAX } from '../src/core/clock.js';
import { BARY_FRACTION, GM, SATELLITE_ELEMENTS } from '../src/data/elements.js';
import { BODY, drawRadiusKm, childrenOf } from '../src/data/catalog.js';

const utc = (...a) => Date.UTC(...a);
const jdOf = (...a) => msToJD(utc(...a));
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} ± ${tol}, got ${a}`);
const J2000 = J2000_JD;

test('units: epochs, light time and conversions', () => {
  assert.equal(msToJD(utc(2000, 0, 1, 12)), 2451545);
  assert.equal(jdToMs(2451545), utc(2000, 0, 1, 12));
  close((simMsToJD(utc(2026, 11, 12, 12)) - msToJD(utc(2026, 11, 12, 12))) * 86400, TT_MINUS_UTC_S, 1e-4, 'TT - UTC');
  close(jdToSimMs(simMsToJD(utc(2026, 11, 12, 12))), utc(2026, 11, 12, 12), 0.1, 'round trip (a Julian date resolves ~0.04 ms)');
  close(AU_KM / C_KMS, 499.004784, 1e-5, 'light time for 1 au');
  close(LIGHT_YEAR_AU, 63241.077, 0.01, 'light-year in au');
  const v = [1.5, -2.25, 3.75];
  assert.deepEqual(renderToEcl(eclToRender(v)), v);
  // the axis conversion is a proper rotation: handedness is preserved
  const x = eclToRender([1, 0, 0]), y = eclToRender([0, 1, 0]), z = eclToRender([0, 0, 1]);
  close(v3.dot(v3.cross(x, y), z), 1, 1e-12, 'determinant');
});

test('kepler: solver converges for the whole bound range and rejects unbound input', () => {
  let worst = 0;
  for (const e of [0, 1e-6, 0.0167, 0.2056, 0.5, 0.85, 0.95, 0.99, 0.999]) {
    for (let k = -720; k <= 720; k += 7) {
      const M = k * DEG, E = solveKepler(M, e);
      const res = Math.abs(wrap180((E - e * Math.sin(E) - M) * RAD));
      worst = Math.max(worst, res);
      close(eccentricFromTrue(trueFromEccentric(E, e), e), E, 1e-9, 'anomaly round trip');
    }
  }
  assert.ok(worst < 1e-9, `worst residual ${worst} deg`);
  assert.ok(keplerStats.maxIterations <= 40);
  assert.throws(() => solveKepler(1, 1.0), RangeError);
  assert.throws(() => solveKepler(1, -0.1), RangeError);
  assert.throws(() => solveKepler(NaN, 0.1), RangeError);
});

test('kepler: position and orbit-path geometry are the same curve', () => {
  const a = 2.5, e = 0.3, i = 20 * DEG, node = 50 * DEG, w = 70 * DEG;
  for (let k = 0; k < 24; k++) {
    const M = (k / 24) * TAU, E = solveKepler(M, e), nu = trueFromEccentric(E, e);
    const p = positionFromElements(a, e, i, node, w, M), q = pointAtTrueAnomaly(a, e, i, node, w, nu);
    assert.ok(v3.dist(p, q) < 1e-12);
    close(v3.len(p), a * (1 - e * Math.cos(E)), 1e-12, 'radius');
  }
});

test('planets: J2000 positions agree with commonly cited ephemeris values (loose sanity)', () => {
  const ref = { earth: [-0.1771, 0.9672, 0.0], mars: [1.3907, -0.0134, -0.0345], jupiter: [4.0012, 2.9385, -0.1018], venus: [-0.7183, -0.0326, 0.0410] };
  for (const [id, r] of Object.entries(ref)) {
    const p = v3.scale(positionKm(id, J2000), 1 / AU_KM);
    assert.ok(v3.dist(p, r) < 0.02, `${id}: ${p.map((x) => x.toFixed(4))} vs ${r}`);
  }
});

test('planets: sidereal period returns each planet to the same heliocentric direction', () => {
  for (const id of PLANET_IDS) {
    const P = orbitalPeriodDays(id, J2000);
    const a = positionKm(id, J2000), b = positionKm(id, J2000 + P);
    const ang = Math.acos(Math.min(1, v3.dot(v3.norm(a), v3.norm(b)))) * RAD;
    assert.ok(ang < 0.6, `${id}: ${ang.toFixed(3)} deg after one period of ${P.toFixed(3)} d`);
    close(P / 365.25, BODY[id].orbitYears, BODY[id].orbitYears * 0.004, `${id} period vs catalog`);
    const el = helioElements(id, J2000);
    close((el.a / AU_KM) ** 1.5, P / 365.25636, (P / 365.25636) * 0.005, `${id} Kepler third law`);
  }
});

test('determinism: a position depends only on the instant, never on the path taken', () => {
  const jd = jdOf(2031, 6, 4, 7, 30);
  const first = BODY_IDS.map((id) => positionKm(id, jd).slice());
  for (const other of [J2000, jdOf(1700, 0, 1), jdOf(2990, 5, 5), jd + 1e-9, jd - 400]) for (const id of BODY_IDS) positionKm(id, other);
  BODY_IDS.forEach((id, k) => assert.deepEqual(positionKm(id, jd), first[k], id));
});

test('all bodies: finite positions across the whole supported interval, both model tiers', () => {
  const jd0 = msToJD(TIME_RANGE.MIN_MS), jd1 = msToJD(TIME_RANGE.MAX_MS);
  for (const id of BODY_IDS) {
    const el = helioElements(id, J2000);
    for (let jd = jd0; jd <= jd1; jd += 733.7) {
      const p = positionKm(id, jd);
      assert.ok(p.every(Number.isFinite), `${id} at ${jd}`);
      if (el && id !== 'earth' && id !== 'pluto') {
        const r = v3.len(p), e2 = helioElements(id, jd);
        assert.ok(r > e2.a * (1 - e2.e) * 0.999 && r < e2.a * (1 + e2.e) * 1.001, `${id} radius ${r / AU_KM} au out of its own ellipse`);
      }
    }
  }
});

test('model tiers: the 1800 and 2051 hand-over is a small, bounded discontinuity', () => {
  for (const b of [TIME_RANGE.PRIMARY_MIN_MS, TIME_RANGE.PRIMARY_MAX_MS]) {
    assert.notEqual(tierOfMs(b - 1), tierOfMs(b));
    for (const id of PLANET_IDS) {
      const jump = v3.dist(positionKm(id, msToJD(b - 1)), positionKm(id, msToJD(b))) / AU_KM;
      assert.ok(jump < 0.12, `${id} jumps ${jump.toFixed(4)} au at the tier boundary`);
    }
  }
});

test('Earth and Moon: both are placed around the Earth-Moon barycenter, Earth is not the barycenter', () => {
  for (const jd of [J2000, jdOf(2026, 11, 12, 12), jdOf(1650, 3, 3), jdOf(2500, 8, 20)]) {
    const e = positionKm('earth', jd), m = positionKm('moon', jd), emb = systemBarycenterKm('earth', jd);
    const mu = BARY_FRACTION.moon;
    const bary = v3.add(v3.scale(e, 1 - mu), v3.scale(m, mu));
    assert.ok(v3.dist(bary, emb) < 1e-3, 'mass-weighted mean equals the EMB orbit');
    const off = v3.dist(e, emb);
    assert.ok(off > 4300 && off < 5100, `Earth is ${off.toFixed(0)} km from the barycenter`);
    const rel = relativeKm('moon', jd);
    assert.ok(v3.dist(v3.sub(m, e), rel) < 1e-3, 'world - parent == parent-relative');
    const d = v3.len(rel);
    assert.ok(d > 354000 && d < 408500, `Moon distance ${d.toFixed(0)} km`);
  }
  close(1 / BARY_FRACTION.moon - 1, 81.3006, 0.001, 'Earth/Moon mass ratio');
});

test('Moon: synodic and sidereal months come out of the model', () => {
  let t = nextMoonPhase(0, jdOf(2026, 0, 1)), first = t;
  for (let k = 0; k < 235; k++) t = nextMoonPhase(0, t + 20); // 235 lunations = one 19-year Metonic cycle
  close((t - first) / 235, 29.5306, 0.004, 'mean synodic month');
  close((t - first) / 365.2422, 19, 0.01, 'Metonic cycle: 235 lunations in 19 tropical years');
  // sidereal: mean rate of ecliptic longitude over 20 years
  const lon = (jd) => { const r = moonGeocentricKm(jd); return Math.atan2(r[1], r[0]); };
  let acc = 0, prev = lon(J2000);
  for (let jd = J2000 + 0.5; jd <= J2000 + 7305; jd += 0.5) { const l = lon(jd); acc += wrap180((l - prev) * RAD); prev = l; }
  close(360 / (acc / 7305), 27.3217, 0.002, 'sidereal month');
});

test('Moon: real eclipses line up in the model (phase time and node)', () => {
  const cases = [
    { ms: utc(2024, 3, 8, 18, 17), elong: 0, name: 'total solar eclipse 2024-04-08' },
    { ms: utc(2025, 2, 14, 6, 59), elong: 180, name: 'total lunar eclipse 2025-03-14' },
    { ms: utc(2026, 7, 12, 17, 46), elong: 0, name: 'total solar eclipse 2026-08-12' },
  ];
  for (const c of cases) {
    const jd = msToJD(c.ms);
    const t = nextMoonPhase(c.elong, jd - 3);
    assert.ok(Math.abs(t - jd) * 24 < 1.5, `${c.name}: model syzygy ${((t - jd) * 24).toFixed(2)} h from the real event`);
    const beta = eclipticLatitudeFrom(positionKm('moon', t), positionKm('earth', t));
    assert.ok(Math.abs(beta) < 1.3, `${c.name}: Moon latitude ${beta.toFixed(2)} deg should be near a node`);
  }
  // and an ordinary full moon is NOT near a node
  const t = nextMoonPhase(180, jdOf(2026, 5, 20));
  assert.ok(Math.abs(eclipticLatitudeFrom(positionKm('moon', t), positionKm('earth', t))) > 1.6);
});

test('satellites: world position is parent position plus the parent-relative offset', () => {
  const jd = jdOf(2026, 11, 12, 12);
  for (const id of Object.keys(SATELLITE_ELEMENTS)) {
    const rel = relativeKm(id, jd), world = positionKm(id, jd), par = positionKm(PARENT[id], jd);
    assert.ok(v3.dist(v3.sub(world, par), rel) < 1e-2, id);
    const s = SATELLITE_ELEMENTS[id], d = v3.len(rel);
    assert.ok(d >= s.a * (1 - s.e) - 1e-6 && d <= s.a * (1 + s.e) + 1e-6, `${id} distance ${d}`);
    // one sidereal period later the moon is back in the same parent-relative direction
    const again = relativeKm(id, jd + s.periodD);
    assert.ok(Math.acos(Math.min(1, v3.dot(v3.norm(rel), v3.norm(again)))) * RAD < 1e-3, `${id} period`);
  }
});

test('satellites: Io laps Europa laps Ganymede in the 4:2:1 Laplace resonance', () => {
  const n = (id) => 360 / SATELLITE_ELEMENTS[id].periodD;
  close(n('io') - 3 * n('europa') + 2 * n('ganymede'), 0, 1e-6, 'Laplace relation');
  const lam = (id) => { const s = SATELLITE_ELEMENTS[id]; return s.node + s.w + s.M; };
  close(Math.abs(wrap180(lam('io') - 3 * lam('europa') + 2 * lam('ganymede'))), 180, 1.5, 'Laplace angle librates about 180 deg');
});

test('satellites: orbit sense relative to the parent spin (Triton retrograde, Uranian moons prograde in the tilted equator)', () => {
  const jd = J2000;
  for (const id of Object.keys(SATELLITE_ELEMENTS)) {
    const parent = PARENT[id], ax = bodyAxes(parent, jd);
    const spin = v3.scale(ax.pole, ax.spin);
    const r0 = relativeKm(id, jd), r1 = relativeKm(id, jd + SATELLITE_ELEMENTS[id].periodD / 200);
    const h = v3.norm(v3.cross(r0, r1));
    const c = v3.dot(h, spin);
    if (id === 'triton') assert.ok(c < -0.85, `Triton should be retrograde (cos ${c.toFixed(3)})`);
    else assert.ok(c > 0.99, `${id} should be prograde near the equator (cos ${c.toFixed(4)})`);
    assert.ok(v3.dot(h, satelliteOrbitNormal(id)) > 0.999999, `${id} orbit normal`);
  }
});

test('Pluto and Charon orbit a barycenter that lies outside Pluto', () => {
  const jd = jdOf(2015, 6, 14, 11, 49);
  const p = positionKm('pluto', jd), c = positionKm('charon', jd), b = systemBarycenterKm('pluto', jd);
  const off = v3.dist(p, b);
  assert.ok(off > BODY.pluto.R.mean, `barycenter is ${off.toFixed(0)} km from Pluto's centre`);
  close(v3.dist(p, c), 19600, 1, 'separation');
  close(v3.len(p) / AU_KM, 32.9, 0.3, 'Pluto heliocentric distance at the New Horizons flyby');
});

test('rotation: obliquities follow from pole, spin sense and orbit plane', () => {
  const expected = { mercury: 0.03, venus: 177.36, earth: 23.44, mars: 25.19, jupiter: 3.13, saturn: 26.73, uranus: 97.77, neptune: 28.32 };
  for (const [id, deg] of Object.entries(expected)) close(obliquityDeg(id, J2000), deg, 0.25, `${id} obliquity`);
  close(obliquityDeg('moon', J2000), 6.68, 0.05, 'Moon obliquity to its orbit (Cassini state)');
  close(obliquityDeg('pluto', J2000), 119.6, 3.5, 'Pluto obliquity');
  close(obliquityDeg('sun', J2000), 7.25, 0.05, 'Sun');
  assert.ok(rotationPeriodHours('venus') < 0 && rotationPeriodHours('uranus') < 0 && rotationPeriodHours('earth') > 0);
  close(rotationPeriodHours('earth'), 23.9345, 0.0005, 'sidereal day');
  assert.ok(isLocked('moon') && isLocked('io') && !isLocked('earth'));
});

test('rotation: orientation basis is orthonormal and right-handed for every body', () => {
  for (const jd of [J2000, jdOf(2026, 11, 12, 12), jdOf(1700, 2, 2)]) {
    for (const id of BODY_IDS) {
      const ax = bodyAxes(id, jd);
      close(v3.len(ax.pole), 1, 1e-9); close(v3.len(ax.pm), 1, 1e-9); close(v3.dot(ax.pole, ax.pm), 0, 1e-9, id);
      assert.ok(v3.dist(v3.cross(ax.pole, ax.pm), ax.east) < 1e-12);
    }
  }
});

test('Earth: seasons and the prime meridian come out right', () => {
  const tt = (...a) => simMsToJD(utc(...a)); // UTC-labelled instant -> the dynamical time the models use
  close(subsolarPoint('earth', tt(2026, 5, 21, 8, 24)).lat, 23.44, 0.03, 'June solstice 2026');
  close(subsolarPoint('earth', tt(2026, 11, 21, 20, 50)).lat, -23.44, 0.03, 'December solstice 2026');
  close(subsolarPoint('earth', tt(2026, 2, 20, 14, 46)).lat, 0, 0.06, 'March equinox 2026');
  close(subsolarPoint('earth', tt(2026, 8, 23, 0, 5)).lat, 0, 0.06, 'September equinox 2026');
  // at 12:00 UTC the Sun is over Greenwich to within the equation of time (at most ~16.5 min = 4.1 deg)
  for (let d = 0; d < 365; d += 9) assert.ok(Math.abs(subsolarPoint('earth', tt(2026, 0, 1 + d, 12)).lon) < 4.3);
  assert.ok(Math.abs(subsolarPoint('earth', tt(2026, 3, 15, 12)).lon) < 0.3, 'equation of time is ~0 in mid April');
  // early November: the Sun crosses the meridian ~16.4 min before 12:00, so at 12:00 UTC it stands 4.1 deg WEST of Greenwich
  close(subsolarPoint('earth', tt(2026, 10, 3, 12)).lon, -4.1, 0.15, 'equation of time in early November');
  // mid February: the Sun is ~14.2 min late, so at 12:00 UTC it is still 3.5 deg EAST
  close(subsolarPoint('earth', tt(2026, 1, 11, 12)).lon, 3.55, 0.15, 'equation of time in mid February');
});

test('tidal locking: the Moon keeps one face toward Earth (libration only)', () => {
  let maxLon = 0, maxLat = 0;
  for (let k = 0; k < 400; k++) {
    const jd = jdOf(2026, 0, 1) + k * 1.37;
    const ax = bodyAxes('moon', jd), toEarth = v3.norm(v3.scale(relativeKm('moon', jd), -1));
    const lon = Math.atan2(v3.dot(toEarth, ax.east), v3.dot(toEarth, ax.pm)) * RAD, lat = Math.asin(v3.dot(toEarth, ax.pole)) * RAD;
    maxLon = Math.max(maxLon, Math.abs(lon)); maxLat = Math.max(maxLat, Math.abs(lat));
  }
  assert.ok(maxLon > 4 && maxLon < 9, `libration in longitude ${maxLon.toFixed(2)} deg`);
  assert.ok(maxLat > 5 && maxLat < 7.5, `libration in latitude ${maxLat.toFixed(2)} deg`);
});

test('solar day from sidereal rotation and orbital period', () => {
  close(solarDay(0.99726968, 365.25636), 1.0, 2e-5, 'Earth');
  close(Math.abs(solarDay(-243.018, 224.701)), 116.75, 0.02, 'Venus (retrograde)');
  close(solarDay(58.6462, 87.9691), 175.94, 0.05, 'Mercury (3:2 resonance)');
  assert.equal(solarDay(10, 10), null);
});

test('scale: physical state is independent of the display scale, and both modes are self-consistent', () => {
  const s = new ScaleMapper(), jd = jdOf(2026, 11, 12, 12);
  const before = BODY_IDS.map((id) => positionKm(id, jd).slice());
  s.mix = 1;
  BODY_IDS.forEach((id, k) => assert.deepEqual(positionKm(id, jd), before[k]));
  close(s.radius(EARTH_RADIUS_EQ_KM), 2, 1e-12); s.mix = 0; close(s.radius(EARTH_RADIUS_EQ_KM), 2, 1e-12);
  close(s.helioDistance(AU_KM), HELIO_DU_AT_1AU, 1e-9);
  // Relative Scale is one linear scale: parent + local offset equals the mapped world position
  s.mix = 1;
  for (const id of Object.keys(SATELLITE_ELEMENTS).concat('moon')) {
    const par = PARENT[id], world = s.helio(positionKm(id, jd));
    const viaParent = v3.add(s.helio(positionKm(par, jd)), s.local(relativeKm(id, jd), drawRadiusKm(BODY[par])));
    assert.ok(v3.dist(world, viaParent) / v3.len(world) < 1e-12, id);
  }
  close(s.radius(BODY.sun.R.mean) / s.radius(BODY.earth.R.mean), BODY.sun.R.mean / BODY.earth.R.mean, 1e-9, 'true size ratio');
  close(s.helioDistance(AU_KM) / s.radius(BODY.earth.R.eq), AU_KM / BODY.earth.R.eq, 1e-6, 'true distance ratio');
  for (const mix of [0, 0.37, 1]) { s.mix = mix; close(s.helioDistanceInverseKm(s.helioDistance(3.3 * AU_KM)) / AU_KM, 3.3, 1e-6, 'inverse'); }
  close(KM_PER_DU_TRUE, EARTH_RADIUS_EQ_KM / 2, 1e-12);
});

test('Exploration Scale: nothing interpenetrates, even at extreme orbital distances', () => {
  const s = new ScaleMapper();
  const reach = {}; // outermost displayed extent of each planet system
  for (const id of ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']) {
    const b = BODY[id], R = drawRadiusKm(b), rho = s.radius(R);
    let inner = rho * (b.visual.rings ? b.visual.rings.outer : 1), extent = inner;
    const kids = childrenOf(id).map((m) => ({ id: m, el: m === 'moon' ? { a: 384400, e: 0.0658 } : SATELLITE_ELEMENTS[m] })).sort((x, y) => x.el.a - y.el.a);
    let prevOuter = inner;
    for (const k of kids) {
      const rm = s.radius(drawRadiusKm(BODY[k.id]));
      const near = s.localDistance(k.el.a * (1 - k.el.e), R) - rm, far = s.localDistance(k.el.a * (1 + k.el.e), R) + rm;
      assert.ok(near > prevOuter, `${k.id} (${near.toFixed(2)} du) overlaps what is inside it (${prevOuter.toFixed(2)} du)`);
      prevOuter = far; extent = far;
    }
    reach[id] = extent;
  }
  const order = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
  const ext = (id, sign) => { const el = helioElements(id, J2000); return s.helioDistance(el.a * (1 + sign * (el.e + 0.01))) + sign * reach[id]; };
  assert.ok(ext('mercury', -1) > s.radius(BODY.sun.R.mean), 'Mercury clears the Sun');
  for (let k = 0; k + 1 < order.length; k++) {
    const gap = ext(order[k + 1], -1) - ext(order[k], +1);
    assert.ok(gap > 0.5, `${order[k]} and ${order[k + 1]} systems are separated by ${gap.toFixed(2)} du`);
  }
});

test('derived quantities: light time, gravity, weight, density, phase', () => {
  close(lightTimeSeconds(AU_KM), 499.0048, 1e-3);
  close(lightTimeSeconds(384400), 1.2822, 1e-3, 'Earth-Moon light time');
  close(surfaceGravity(GM.earth, 6378.1366), 9.798, 0.002);
  close(surfaceGravity(GM.moon, 1737.4), 1.624, 0.002);
  close(weightNewton(70, surfaceGravity(GM.mars, 3396.19)), 70 * 3.713, 0.2);
  close(massFromGM(GM.earth), 5.9722e24, 2e21);
  close(meanDensity(GM.earth, 6371.0084), 5.513, 0.005);
  close(escapeVelocityKms(GM.earth, 6378.1366), 11.18, 0.01);
  close(illuminatedFraction(0), 1, 1e-12); close(illuminatedFraction(Math.PI), 0, 1e-12); close(illuminatedFraction(Math.PI / 2), 0.5, 1e-12);
  assert.equal(phaseAngle([0, 0, 0], [1, 0, 0]), null, 'undefined geometry is reported as null, not NaN');
  const jd = jdOf(2026, 11, 12, 12);
  const d = distanceKm('earth', 'sun', jd);
  assert.ok(d > 0.983 * AU_KM && d < 0.986 * AU_KM, `Earth-Sun in mid December: ${(d / AU_KM).toFixed(4)} au`);
  close(distanceKm('earth', 'moon', jd), v3.len(relativeKm('moon', jd)), 1e-3);
  const v = v3.len(velocityKms('earth', jd));
  assert.ok(v > 29.2 && v < 30.4, `Earth speed ${v.toFixed(2)} km/s`);
});

test('Moon phases: eight named phases from elongation', () => {
  assert.equal(PHASE_NAMES.length, 8);
  assert.deepEqual([0, 45, 90, 135, 180, 225, 270, 315].map((e) => PHASE_NAMES[phaseIndex(e)]),
    ['new', 'waxingCrescent', 'firstQuarter', 'waxingGibbous', 'full', 'waningGibbous', 'lastQuarter', 'waningCrescent']);
  assert.equal(PHASE_NAMES[phaseIndex(358)], 'new');
  const jd = jdOf(2026, 11, 12, 12), e = moonElongationDeg(jd);
  assert.ok(e >= 0 && e < 360);
  const opp = nextOpposition('mars', jdOf(2026, 11, 12));
  assert.ok(opp > jdOf(2027, 0, 20) && opp < jdOf(2027, 2, 20), `Mars opposition found ${new Date(jdToMs(opp)).toISOString()}`);
});

test('seasons laboratory: declination, day length and polar edge cases', () => {
  close(solarDeclination(23.44, 90), 23.44, 1e-9); close(solarDeclination(23.44, 0), 0, 1e-12); close(solarDeclination(0, 90), 0, 1e-12);
  for (const decl of [-23.44, 0, 12, 23.44]) close(dayLength(0, decl).hours, 12, 1e-9, 'equator');
  for (const lat of [-80, -30, 0, 45, 80]) close(dayLength(lat, 0).hours, 12, 1e-9, 'equinox');
  assert.equal(dayLength(70, 23.44).state, 'polarDay'); assert.equal(dayLength(70, -23.44).state, 'polarNight');
  assert.equal(dayLength(-70, 23.44).state, 'polarNight');
  assert.equal(dayLength(90, 0).state, 'horizon'); assert.equal(dayLength(90, 5).state, 'polarDay'); assert.equal(dayLength(-90, 5).state, 'polarNight');
  const d = dayLength(51.5, 23.44); assert.ok(d.hours > 16 && d.hours < 16.6, `London at the June solstice (geometric): ${d.hours.toFixed(2)} h`);
  close(noonAltitude(23.44, 23.44), 90, 1e-9); close(noonAltitude(-23.44, 23.44), 43.12, 1e-9);
  for (const lat of [-90, -66.56, 0, 66.56, 90]) for (const decl of [-23.44, 0, 23.44]) assert.ok(Number.isFinite(dayLength(lat, decl).hours));
  // no tilt -> no seasonal change anywhere
  for (let L = 0; L < 360; L += 30) close(dayLength(50, solarDeclination(0, L)).hours, 12, 1e-9);
});

test('eclipse laboratory: shadow geometry and classification', () => {
  const B = LAB_BODIES;
  const s = shadowRadii(B.rSun, B.rEarth, B.dSunMean, B.dMoonMean);
  close(s.umbra, 4600, 60, 'Earth umbra radius at the Moon'); close(s.penumbra, 8175, 60);
  assert.equal(lunarEclipseType(0).type, 'total'); assert.equal(lunarEclipseType(0.9).type, 'partial');
  assert.equal(lunarEclipseType(1.2).type, 'penumbral'); assert.equal(lunarEclipseType(1.7).type, 'none');
  assert.equal(lunarEclipseType(5.145).type, 'none', 'at maximum latitude there is no eclipse');
  assert.equal(solarEclipseType(0, B.dMoonMin).type, 'total', 'near perigee the Moon covers the Sun');
  assert.equal(solarEclipseType(0, B.dMoonMax).type, 'annular', 'near apogee it does not');
  assert.equal(solarEclipseType(1.2).type, 'partial'); assert.equal(solarEclipseType(2.0).type, 'none');
  const a = apparentSizes(B.dMoonMin), b = apparentSizes(B.dMoonMax);
  assert.ok(a.ratio > 1 && b.ratio < 1); close(apparentSizes().sunDeg, 0.533, 0.003);
});

test('Kepler sandbox: periods, speeds and limits', () => {
  close(sandboxOrbit(1, 1, 0).periodYears, 1, 1e-4, 'one au around one solar mass');
  close(sandboxOrbit(1, 5.2, 0).periodYears, 11.86, 0.01); close(sandboxOrbit(4, 1, 0).periodYears, 0.5, 1e-4, 'four times the mass halves the period');
  close(sandboxOrbit(1, 1, 0).vMean, 29.785, 0.005);
  const o = sandboxOrbit(1, 3, 0.6);
  assert.ok(o.vPeri > o.vApo); close(o.vPeri * o.periapsisAu, o.vApo * o.apoapsisAu, 1e-9, 'angular momentum at the apsides');
  close(o.periapsisAu, 1.2, 1e-12); close(o.apoapsisAu, 4.8, 1e-12);
  // equal areas in equal times: sector area from finite steps is constant around the orbit
  const areas = [];
  for (let k = 0; k < 12; k++) {
    let A = 0;
    for (let j = 0; j < 50; j++) {
      const p = sandboxState(1, 3, 0.6, (k + j / 50) / 12), q = sandboxState(1, 3, 0.6, (k + (j + 1) / 50) / 12);
      A += 0.5 * Math.abs(p.x * q.y - p.y * q.x);
    }
    areas.push(A);
  }
  for (const A of areas) close(A / areas[0], 1, 2e-3, 'swept area');
  assert.throws(() => sandboxOrbit(1, 1, 0.95), RangeError); assert.throws(() => sandboxOrbit(0, 1, 0), RangeError);
  assert.throws(() => sandboxOrbit(1, NaN, 0), RangeError); assert.throws(() => sandboxOrbit(1, 1000, 0), RangeError);
  assert.ok(SANDBOX_LIMITS.eMax < 1);
  close(orbitalPeriod(384400, GM.earth + GM.moon) / DAY_S, 27.28, 0.1, 'two-body Moon period from GM');
  close(visVivaSpeed(AU_KM, AU_KM, GM.sun), 29.785, 0.005);
});

test('orbit paths: sampled path passes through the body and apsides are consistent', () => {
  const jd = jdOf(2026, 11, 12, 12);
  for (const id of BODY_IDS) {
    if (id === 'sun') continue;
    const o = sampleOrbit(id, jd, 720);
    assert.ok(o && o.points.length === 720 * 3, id);
    const target = o.center === 'sun' ? (id === 'earth' || id === 'pluto' ? systemBarycenterKm(id, jd) : positionKm(id, jd)) : relativeKm(id, jd);
    let best = Infinity;
    for (let k = 0; k < 720; k++) best = Math.min(best, Math.hypot(o.points[k * 3] - target[0], o.points[k * 3 + 1] - target[1], o.points[k * 3 + 2] - target[2]));
    assert.ok(best / v3.len(target) < 0.006, `${id}: path misses the body by ${(best / v3.len(target)).toExponential(2)}`);
  }
  const ap = apsides('mars', jd);
  close(ap.q / AU_KM, 1.381, 0.003); close(ap.Q / AU_KM, 1.666, 0.003); close(v3.len(ap.periapsis), ap.q, 1e-3); close(ap.ascendingNode[2], 0, 1e-3);
  assert.equal(modelOf('moon'), 'lunar-series'); assert.equal(modelOf('earth'), 'jpl-approx'); assert.equal(modelOf('comet'), 'hypothetical');
  assert.ok(cometActivity(0.9) === 1 && cometActivity(5) === 0 && cometActivity(1.5) > 0 && cometActivity(1.5) < 1);
});

test('clock: 1x is real time, presets use exact definitions, pause/direction/magnitude are independent', () => {
  const c = new SimClock({ playing: true, rate: 1 });
  const t0 = c.simMs;
  c.advance(100); assert.equal(c.simMs - t0, 100, '1x: 100 ms of real time = 100 ms of simulation');
  c.setRate(DEFAULT_RATE); c.advance(100); assert.equal(c.simMs - t0, 100 + 8640000, '86,400x: 100 ms real = 2.4 h');
  const rates = Object.fromEntries(RATE_PRESETS.map((p) => [p.id, p.rate]));
  assert.deepEqual([rates.x1, rates.x10, rates.x100, rates.x1000, rates.hour, rates.day, rates.week, rates.month], [1, 10, 100, 1000, 3600, 86400, 604800, 2592000]);
  c.pause(); const frozen = c.simMs; c.advance(1000); assert.equal(c.simMs, frozen); assert.equal(c.rate, DEFAULT_RATE, 'pausing keeps the chosen speed');
  c.reverse(); assert.equal(c.rate, DEFAULT_RATE); assert.equal(c.direction, -1); c.play(); c.advance(100); assert.equal(c.simMs, frozen - 8640000);
  c.setSuspended(true); c.advance(100); assert.equal(c.simMs, frozen - 8640000, 'hidden page integrates nothing'); c.setSuspended(false);
  const before = c.simMs; c.advance(60000); assert.equal(Math.abs(c.simMs - before), MAX_FRAME_MS * DEFAULT_RATE, 'a long stall is bounded to one frame budget');
  close(rateFromSlider(sliderFromRate(86400)), 86400, 1e-6); close(rateFromSlider(0), RATE_MIN, 1e-9); close(rateFromSlider(1), RATE_MAX, 1e-3);
});

test('clock: forward then reverse returns to the same instant and the same sky', () => {
  const c = new SimClock({ playing: true, rate: 604800 });
  const start = c.simMs, frames = [16.7, 33.4, 8.3, 16.6, 100, 16.7, 250, 4.1];
  for (let k = 0; k < 400; k++) c.advance(frames[k % frames.length]);
  assert.ok(c.simMs > start); c.reverse();
  for (let k = 399; k >= 0; k--) c.advance(frames[k % frames.length]);
  assert.ok(Math.abs(c.simMs - start) < 1, `returned within ${Math.abs(c.simMs - start)} ms`);
  c.setTime(start);
  assert.deepEqual(positionKm('mars', msToJD(c.simMs)), positionKm('mars', msToJD(start)));
});

test('clock: stops exactly on the supported limits and explains the model boundary once per crossing', () => {
  const c = new SimClock({ playing: true, rate: RATE_MAX });
  const events = []; c.on((e) => events.push(e));
  c.setTime(TIME_RANGE.PRIMARY_MAX_MS - 1000 * 86400 * 20);
  for (let k = 0; k < 50 && c.playing; k++) c.advance(250);
  assert.equal(c.simMs, TIME_RANGE.PRIMARY_MAX_MS); assert.equal(c.playing, false);
  assert.equal(events.at(-1).type, 'auto-stop'); assert.equal(events.at(-1).kind, 'model-boundary'); assert.equal(events.at(-1).boundaryMs, TIME_RANGE.PRIMARY_MAX_MS);
  assert.ok(c.resume()); c.advance(250); assert.ok(c.playing && c.simMs > TIME_RANGE.PRIMARY_MAX_MS, 'resuming continues into the extended model');
  c.reverse(); for (let k = 0; k < 50 && c.playing; k++) c.advance(250);
  assert.equal(c.simMs, TIME_RANGE.PRIMARY_MAX_MS, 'coming back also stops on the boundary'); c.play(); c.advance(250); assert.ok(c.simMs < TIME_RANGE.PRIMARY_MAX_MS);
  c.pauseAtModelBoundary = false; c.setDirection(1); c.setTime(TIME_RANGE.MAX_MS - 86400000);
  for (let k = 0; k < 10; k++) c.advance(250);
  assert.equal(c.simMs, TIME_RANGE.MAX_MS); assert.equal(c.playing, false); assert.equal(c.lastStop.kind, 'range-end');
  assert.equal(c.resume(), false, 'cannot play forward past the end'); c.reverse(); assert.ok(c.resume());
  assert.equal(c.setTime(Date.UTC(1200, 0, 1)).clamped, true); assert.equal(c.simMs, TIME_RANGE.MIN_MS);
  assert.equal(c.setTime(NaN).rejected, true);
  c.reset(); assert.equal(c.simMs, TIME_RANGE.DEFAULT_MS); assert.equal(c.rate, DEFAULT_RATE); assert.equal(c.direction, 1);
});
