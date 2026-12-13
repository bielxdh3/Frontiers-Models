// Analytic ephemeris: physical positions (km, heliocentric ecliptic J2000) as a pure function of
// the Julian date. No rendering state, no display scaling. The same (body, jd) always gives the
// same position, whatever path the simulation took to reach that instant.
import {
  AU_KM, DEG, TAU, J2000_JD, centuriesSinceJ2000, tierOfJD, wrap180, raDecToVec, equatorialToEcliptic, v3, UNIX_EPOCH_JD,
} from './units.js';
import { positionFromElements, pointAtTrueAnomaly, solveKepler, trueFromEccentric } from './kepler.js';
import {
  PLANET_T1, PLANET_T2A, PLANET_T2B, SMALL_BODY_ELEMENTS, EDU_COMET, SATELLITE_ELEMENTS, BARY_FRACTION, MOON_MEAN,
} from '../data/elements.js';

export const PLANET_IDS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
export const PARENT = {
  sun: null, mercury: 'sun', venus: 'sun', earth: 'sun', mars: 'sun', jupiter: 'sun', saturn: 'sun', uranus: 'sun', neptune: 'sun',
  moon: 'earth', phobos: 'mars', deimos: 'mars', io: 'jupiter', europa: 'jupiter', ganymede: 'jupiter', callisto: 'jupiter',
  enceladus: 'saturn', titan: 'saturn', miranda: 'uranus', ariel: 'uranus', umbriel: 'uranus', titania: 'uranus', oberon: 'uranus',
  triton: 'neptune', charon: 'pluto', pluto: 'sun', ceres: 'sun', vesta: 'sun', eris: 'sun', haumea: 'sun', makemake: 'sun', comet: 'sun',
};
export const BODY_IDS = Object.keys(PARENT);
const GAUSS_K = 0.01720209895; // rad/day, Gaussian gravitational constant (heliocentric two-body mean motion)
const COMET_TP_JD = Date.parse(EDU_COMET.tpISO) / 86400000 + UNIX_EPOCH_JD;

/** Which orbit model describes each body (shown to the user in the inspector and model notes). */
export function modelOf(id) {
  if (id === 'sun') return 'origin';
  if (id === 'moon') return 'lunar-series';
  if (id === 'comet') return 'hypothetical';
  if (PLANET_IDS.includes(id)) return 'jpl-approx';
  if (SMALL_BODY_ELEMENTS[id]) return 'sbdb-osculating';
  if (SATELLITE_ELEMENTS[id]) return 'jpl-sat-mean';
  return 'unknown';
}

// ---------------------------------------------------------------------------------------------
// Planets: JPL approximate Keplerian elements with linear rates.
// ---------------------------------------------------------------------------------------------
/** Elements of a planet row ("emb" for the Earth-Moon barycenter) in au / degrees at jd. */
export function planetElements(key, jd) {
  const T = centuriesSinceJ2000(jd);
  const primary = tierOfJD(jd) === 'primary';
  const row = (primary ? PLANET_T1 : PLANET_T2A)[key];
  const el = row[0], rate = row[1];
  const a = el[0] + rate[0] * T, e = el[1] + rate[1] * T, I = el[2] + rate[2] * T;
  const L = el[3] + rate[3] * T, peri = el[4] + rate[4] * T, node = el[5] + rate[5] * T;
  let M = L - peri;
  const extra = !primary && PLANET_T2B[key];
  if (extra) M += extra[0] * T * T + extra[1] * Math.cos(extra[3] * T * DEG) + extra[2] * Math.sin(extra[3] * T * DEG);
  return { a, e, I, L, peri, node, w: peri - node, M: wrap180(M), nDegPerDay: rate[3] / 36525, tier: primary ? 'primary' : 'extended' };
}

function planetRowPosition(key, jd, out) {
  const p = planetElements(key, jd);
  return positionFromElements(p.a * AU_KM, p.e, p.I * DEG, p.node * DEG, p.w * DEG, p.M * DEG, out);
}

// ---------------------------------------------------------------------------------------------
// Earth's Moon: truncated lunar series ("low-precision formulae for geocentric coordinates of
// the Moon", The Astronomical Almanac). Stated accuracy about 0.3 deg in longitude, 0.2 deg in
// latitude and 0.003 deg in parallax for dates near the present; it degrades away from 1900-2100.
// The series is referred to the mean equinox of date, so longitude is reduced to J2000 with the
// general precession. This is a lunar-specific model, not a borrowed planetary approximation.
// ---------------------------------------------------------------------------------------------
const sinD = (d) => Math.sin(d * DEG), cosD = (d) => Math.cos(d * DEG);
const precessionDeg = (T) => 1.396971 * T + 0.0003086 * T * T;

export function moonGeocentricKm(jd, out = [0, 0, 0]) {
  const T = centuriesSinceJ2000(jd);
  const lon = 218.32 + 481267.881 * T
    + 6.29 * sinD(135.0 + 477198.87 * T) - 1.27 * sinD(259.3 - 413335.36 * T)
    + 0.66 * sinD(235.7 + 890534.22 * T) + 0.21 * sinD(269.9 + 954397.74 * T)
    - 0.19 * sinD(357.5 + 35999.05 * T) - 0.11 * sinD(186.5 + 966404.03 * T);
  const lat = 5.13 * sinD(93.3 + 483202.02 * T) + 0.28 * sinD(228.2 + 960400.89 * T)
    - 0.28 * sinD(318.3 + 6003.15 * T) - 0.17 * sinD(217.6 - 407332.21 * T);
  const par = 0.9508 + 0.0518 * cosD(135.0 + 477198.87 * T) + 0.0095 * cosD(259.3 - 413335.36 * T)
    + 0.0078 * cosD(235.7 + 890534.22 * T) + 0.0028 * cosD(269.9 + 954397.74 * T);
  const r = 6378.14 / sinD(par);
  const l = (lon - precessionDeg(T)) * DEG, b = lat * DEG, cb = Math.cos(b);
  out[0] = r * cb * Math.cos(l); out[1] = r * cb * Math.sin(l); out[2] = r * Math.sin(b);
  return out;
}
/** Mean longitude of the ascending node of the Moon's orbit on the ecliptic (J2000 equinox), radians. */
export function moonNodeLongitude(jd) {
  const T = centuriesSinceJ2000(jd);
  return (125.0445479 - 1934.1362891 * T + 0.0020754 * T * T - precessionDeg(T)) * DEG;
}
/** Mean ecliptic longitude of the Moon (J2000 equinox), radians. Drives the uniform synchronous spin. */
export function moonMeanLongitude(jd) {
  const T = centuriesSinceJ2000(jd);
  return (218.3164477 + 481267.88123421 * T - precessionDeg(T)) * DEG;
}

// ---------------------------------------------------------------------------------------------
// Other satellites: JPL mean elements in their own reference planes.
// ---------------------------------------------------------------------------------------------
const SAT = {};
for (const [id, s] of Object.entries(SATELLITE_ELEMENTS)) {
  const poleEq = raDecToVec(s.pole[0], s.pole[1]);
  const nodeEq = v3.norm(v3.cross([0, 0, 1], poleEq));   // ascending node of the plane on the ICRF equator
  const bz = equatorialToEcliptic(poleEq), bx = equatorialToEcliptic(nodeEq), by = v3.cross(bz, bx);
  SAT[id] = {
    a: s.a, e: s.e, i: s.i * DEG, node: s.node * DEG, w: s.w * DEG, M0: s.M * DEG,
    n: TAU / s.periodD, periodD: s.periodD, bx, by, bz,
  };
}
const tmpA = [0, 0, 0], tmpB = [0, 0, 0], tmpC = [0, 0, 0];

function satFrameToEcliptic(s, p, out) {
  const x = p[0], y = p[1], z = p[2];
  out[0] = s.bx[0] * x + s.by[0] * y + s.bz[0] * z;
  out[1] = s.bx[1] * x + s.by[1] * y + s.bz[1] * z;
  out[2] = s.bx[2] * x + s.by[2] * y + s.bz[2] * z;
  return out;
}
function satelliteRelativeKm(id, jd, out) {
  const s = SAT[id];
  positionFromElements(s.a, s.e, s.i, s.node, s.w, s.M0 + s.n * (jd - J2000_JD), tmpA);
  return satFrameToEcliptic(s, tmpA, out);
}
/** Orbit normal (ecliptic unit vector) of a satellite's mean orbit. */
export function satelliteOrbitNormal(id, out = [0, 0, 0], jd = J2000_JD) {
  if (id === 'moon') { // mean orbit plane: inclination 5.145 deg, regressing node
    const node = moonNodeLongitude(jd), i = MOON_MEAN.i * DEG;
    out[0] = Math.sin(i) * Math.sin(node); out[1] = -Math.sin(i) * Math.cos(node); out[2] = Math.cos(i);
    return out;
  }
  const s = SAT[id];
  const nx = Math.sin(s.i) * Math.sin(s.node), ny = -Math.sin(s.i) * Math.cos(s.node), nz = Math.cos(s.i);
  return satFrameToEcliptic(s, [nx, ny, nz], out);
}
/** Direction from the parent to the satellite's MEAN position (uniform motion on a circle). */
export function satelliteMeanDirection(id, jd, out = [0, 0, 0]) {
  if (id === 'moon') {
    const l = moonMeanLongitude(jd);
    out[0] = Math.cos(l); out[1] = Math.sin(l); out[2] = 0; return out;
  }
  const s = SAT[id];
  positionFromElements(1, 0, s.i, s.node, s.w, s.M0 + s.n * (jd - J2000_JD), tmpA);
  return satFrameToEcliptic(s, tmpA, out);
}

// ---------------------------------------------------------------------------------------------
// Small bodies and the educational comet: fixed two-body heliocentric orbits.
// ---------------------------------------------------------------------------------------------
function smallBodyElements(id, jd) {
  if (id === 'comet') {
    const c = EDU_COMET, n = GAUSS_K / Math.pow(c.a, 1.5);
    return { a: c.a, e: c.e, i: c.i * DEG, node: c.node * DEG, w: c.peri * DEG, M: n * (jd - COMET_TP_JD), n };
  }
  const s = SMALL_BODY_ELEMENTS[id];
  return { a: s.a, e: s.e, i: s.i * DEG, node: s.node * DEG, w: s.peri * DEG, M: (s.M + s.n * (jd - s.epochJD)) * DEG, n: s.n * DEG };
}

/**
 * Heliocentric classical elements (a in km, angles in radians, n in rad/day) for every body that
 * has a Keplerian heliocentric description. For Earth this is the Earth-Moon barycenter and for
 * Pluto the Pluto-system orbit; `barycentric` flags that. Returns null for the Sun and satellites.
 */
export function helioElements(id, jd) {
  if (PLANET_IDS.includes(id)) {
    const p = planetElements(id === 'earth' ? 'emb' : id, jd);
    return { a: p.a * AU_KM, e: p.e, i: p.I * DEG, node: p.node * DEG, w: p.w * DEG, M: p.M * DEG, n: p.nDegPerDay * DEG, barycentric: id === 'earth' };
  }
  if (id === 'comet' || SMALL_BODY_ELEMENTS[id]) {
    const s = smallBodyElements(id, jd);
    return { a: s.a * AU_KM, e: s.e, i: s.i, node: s.node, w: s.w, M: s.M, n: s.n, barycentric: id === 'pluto' };
  }
  return null;
}
/** Parent-relative mean elements of a satellite (km, radians, rad/day) in its own reference plane. */
export function satelliteElements(id) {
  if (id === 'moon') return { a: MOON_MEAN.a, e: MOON_MEAN.e, i: MOON_MEAN.i * DEG, n: TAU / MOON_MEAN.periodD, periodD: MOON_MEAN.periodD, plane: 'ecliptic' };
  const s = SAT[id];
  return s ? { a: s.a, e: s.e, i: s.i, node: s.node, w: s.w, n: s.n, periodD: s.periodD, plane: SATELLITE_ELEMENTS[id].plane } : null;
}

/** Sidereal orbital period in days about the parent (heliocentric for planets and small bodies). */
export function orbitalPeriodDays(id, jd = J2000_JD) {
  if (id === 'sun') return null;
  if (id === 'moon') return MOON_MEAN.periodD;
  if (SAT[id]) return SAT[id].periodD;
  return TAU / helioElements(id, jd).n;
}

// ---------------------------------------------------------------------------------------------
// Positions
// ---------------------------------------------------------------------------------------------
/** Position of the barycenter that a heliocentric orbit describes (EMB for Earth, system for Pluto). */
export function systemBarycenterKm(id, jd, out = [0, 0, 0]) {
  if (id === 'earth') return planetRowPosition('emb', jd, out);
  const s = smallBodyElements(id, jd);
  return positionFromElements(s.a * AU_KM, s.e, s.i, s.node, s.w, s.M, out);
}

/** Position relative to the parent body's centre, km, ecliptic J2000 axes. Sun -> [0,0,0]. */
export function relativeKm(id, jd, out = [0, 0, 0]) {
  if (id === 'sun') { out[0] = 0; out[1] = 0; out[2] = 0; return out; }
  if (id === 'moon') return moonGeocentricKm(jd, out);
  if (SAT[id]) return satelliteRelativeKm(id, jd, out);
  return positionKm(id, jd, out);
}

/** Heliocentric position, km, ecliptic J2000. */
export function positionKm(id, jd, out = [0, 0, 0]) {
  switch (id) {
    case 'sun': out[0] = 0; out[1] = 0; out[2] = 0; return out;
    case 'earth': { // Earth = Earth-Moon barycenter minus the Moon's share of the separation
      planetRowPosition('emb', jd, out); moonGeocentricKm(jd, tmpB);
      return v3.addScaled(out, tmpB, -BARY_FRACTION.moon, out);
    }
    case 'moon': {
      planetRowPosition('emb', jd, out); moonGeocentricKm(jd, tmpB);
      return v3.addScaled(out, tmpB, 1 - BARY_FRACTION.moon, out);
    }
    case 'pluto': {
      systemBarycenterKm('pluto', jd, out); satelliteRelativeKm('charon', jd, tmpB);
      return v3.addScaled(out, tmpB, -BARY_FRACTION.charon, out);
    }
    case 'charon': {
      systemBarycenterKm('pluto', jd, out); satelliteRelativeKm('charon', jd, tmpB);
      return v3.addScaled(out, tmpB, 1 - BARY_FRACTION.charon, out);
    }
    default:
  }
  if (SAT[id]) {
    positionKm(PARENT[id], jd, out); satelliteRelativeKm(id, jd, tmpC);
    return v3.add(out, tmpC, out);
  }
  if (PLANET_IDS.includes(id)) return planetRowPosition(id, jd, out);
  if (id === 'comet' || SMALL_BODY_ELEMENTS[id]) return systemBarycenterKm(id, jd, out);
  throw new Error(`positionKm: unknown body "${id}"`);
}

const VEL_H = 0.0005; // days (43.2 s) central difference
/** Heliocentric velocity in km/s by central difference of the position model. */
export function velocityKms(id, jd, out = [0, 0, 0]) {
  const a = positionKm(id, jd + VEL_H, [0, 0, 0]), b = positionKm(id, jd - VEL_H, [0, 0, 0]);
  return v3.scale(v3.sub(a, b, out), 1 / (2 * VEL_H * 86400), out);
}
/** Velocity relative to the parent (km/s). */
export function relativeVelocityKms(id, jd, out = [0, 0, 0]) {
  const a = relativeKm(id, jd + VEL_H, [0, 0, 0]), b = relativeKm(id, jd - VEL_H, [0, 0, 0]);
  return v3.scale(v3.sub(a, b, out), 1 / (2 * VEL_H * 86400), out);
}

/**
 * Sample the orbit path of `id` at instant jd, in the same model that moves the body.
 * Returns { points: Float64Array(3n) relative to `center`, params: Float32Array(n) in [0,1),
 * phase: current parameter of the body, center: 'sun' | parent id | 'bary:<id>', closed }.
 */
export function sampleOrbit(id, jd, n = 256) {
  const points = new Float64Array(n * 3), params = new Float32Array(n), p = [0, 0, 0];
  if (id === 'moon') { // sampled trajectory of the series over one sidereal month centred on jd
    const P = MOON_MEAN.periodD;
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1);
      moonGeocentricKm(jd + (u - 0.5) * P, p);
      points.set(p, k * 3); params[k] = u;
    }
    return { points, params, phase: 0.5, center: 'earth', closed: false };
  }
  if (SAT[id]) {
    const s = SAT[id];
    for (let k = 0; k < n; k++) {
      const u = k / n;
      pointAtTrueAnomaly(s.a, s.e, s.i, s.node, s.w, u * TAU, tmpA);
      satFrameToEcliptic(s, tmpA, p); points.set(p, k * 3); params[k] = u;
    }
    const E = solveKepler(s.M0 + s.n * (jd - J2000_JD), s.e);
    const nu = trueFromEccentric(E, s.e);
    return { points, params, phase: ((nu / TAU) % 1 + 1) % 1, center: PARENT[id], closed: true };
  }
  const el = helioElements(id, jd);
  if (!el) return null;
  for (let k = 0; k < n; k++) {
    const u = k / n;
    pointAtTrueAnomaly(el.a, el.e, el.i, el.node, el.w, u * TAU, p);
    points.set(p, k * 3); params[k] = u;
  }
  const nu = trueFromEccentric(solveKepler(el.M, el.e), el.e);
  return { points, params, phase: ((nu / TAU) % 1 + 1) % 1, center: 'sun', closed: true, elements: el };
}

/** Current parameter of a body along its sampleOrbit() path (true anomaly / 2 pi; 0.5 for the Moon). */
export function orbitPhase(id, jd) {
  if (id === 'moon') return 0.5;
  let M, e;
  if (SAT[id]) { M = SAT[id].M0 + SAT[id].n * (jd - J2000_JD); e = SAT[id].e; }
  else { const el = helioElements(id, jd); if (!el) return 0; M = el.M; e = el.e; }
  const nu = trueFromEccentric(solveKepler(M, e), e);
  return ((nu / TAU) % 1 + 1) % 1;
}

/** Perihelion and aphelion points (km, heliocentric) of a Keplerian heliocentric orbit. */
export function apsides(id, jd) {
  const el = helioElements(id, jd);
  if (!el) return null;
  return {
    periapsis: pointAtTrueAnomaly(el.a, el.e, el.i, el.node, el.w, 0),
    apoapsis: pointAtTrueAnomaly(el.a, el.e, el.i, el.node, el.w, Math.PI),
    ascendingNode: pointAtTrueAnomaly(el.a, el.e, el.i, el.node, el.w, -el.w),
    descendingNode: pointAtTrueAnomaly(el.a, el.e, el.i, el.node, el.w, Math.PI - el.w),
    q: el.a * (1 - el.e), Q: el.a * (1 + el.e), elements: el,
  };
}

/** Unit normal of the heliocentric orbit plane (ecliptic axes). */
export function orbitNormal(id, jd, out = [0, 0, 0]) {
  if (PARENT[id] && PARENT[id] !== 'sun') return satelliteOrbitNormal(id, out, jd);
  const el = helioElements(id, jd);
  if (!el) { out[0] = 0; out[1] = 0; out[2] = 1; return out; }
  out[0] = Math.sin(el.i) * Math.sin(el.node); out[1] = -Math.sin(el.i) * Math.cos(el.node); out[2] = Math.cos(el.i);
  return out;
}

/** Illustrative comet activity (0..1) as a function of heliocentric distance in au. */
export function cometActivity(rAu) {
  const q = EDU_COMET.a * (1 - EDU_COMET.e), onset = 3.0; // activity switches on inside ~3 au (water-ice sublimation)
  const x = (1 / (rAu * rAu) - 1 / (onset * onset)) / (1 / (q * q) - 1 / (onset * onset));
  return Math.min(1, Math.max(0, x));
}
