// Derived astronomical quantities and laboratory geometry. Pure functions, explicit inputs, SI-consistent.
import { AU_KM, C_KMS, DEG, RAD, TAU, G_SI, GM_SUN, DAY_S, JULIAN_YEAR_S, v3, angleBetween, wrap360, clamp } from './units.js';
import { positionKm } from './ephemeris.js';
import { solveKepler, trueFromEccentric } from './kepler.js';

// ---- distances, light, angles ----------------------------------------------------------------
export const lightTimeSeconds = (km) => km / C_KMS;
export const kmToAu = (km) => km / AU_KM;

/** Centre-to-centre distance in km between two bodies at jd (physical model, never display coordinates). */
export function distanceKm(a, b, jd) {
  return v3.dist(positionKm(a, jd), positionKm(b, jd));
}
/** Phase angle Sun-body-observer in radians (0 = fully lit as seen by the observer). null if degenerate. */
export function phaseAngle(bodyPos, observerPos) {
  return angleBetween(v3.scale(bodyPos, -1), v3.sub(observerPos, bodyPos));
}
export const illuminatedFraction = (phaseRad) => (1 + Math.cos(phaseRad)) / 2;
/** Elongation Sun-observer-body in radians. */
export function elongation(bodyPos, observerPos) {
  return angleBetween(v3.scale(observerPos, -1), v3.sub(bodyPos, observerPos));
}
/** Geometric angular separation of a and b seen from observer (all km vectors). Radians or null. */
export function angularSeparation(aPos, bPos, observerPos) {
  return angleBetween(v3.sub(aPos, observerPos), v3.sub(bPos, observerPos));
}
/** Geocentric-style ecliptic longitude of `target` seen from `observer`, degrees [0, 360). */
export function eclipticLongitudeFrom(targetPos, observerPos) {
  return wrap360(Math.atan2(targetPos[1] - observerPos[1], targetPos[0] - observerPos[0]) * RAD);
}
export function eclipticLatitudeFrom(targetPos, observerPos) {
  const d = v3.sub(targetPos, observerPos);
  return Math.atan2(d[2], Math.hypot(d[0], d[1])) * RAD;
}

// ---- gravity ----------------------------------------------------------------------------------
/** g = GM / r^2 with GM in km^3/s^2 and r in km -> m/s^2 (spherical, non-rotating approximation). */
export const surfaceGravity = (gmKm3, rKm) => (gmKm3 * 1e3) / (rKm * rKm);
/** Weight in newtons of a test mass (kg) where gravity is g (m/s^2). W = m g. */
export const weightNewton = (massKg, g) => massKg * g;
export const massFromGM = (gmKm3) => (gmKm3 * 1e9) / G_SI;
export const escapeVelocityKms = (gmKm3, rKm) => Math.sqrt((2 * gmKm3) / rKm);
/** Mean density in g/cm^3 from GM (km^3/s^2) and the volumetric mean radius (km). */
export const meanDensity = (gmKm3, rKm) => (massFromGM(gmKm3) / ((4 / 3) * Math.PI * (rKm * 1e3) ** 3)) / 1000;

// ---- Moon phase from the model ----------------------------------------------------------------
export const PHASE_NAMES = ['new', 'waxingCrescent', 'firstQuarter', 'waxingGibbous', 'full', 'waningGibbous', 'lastQuarter', 'waningCrescent'];
/** Phase index for an elongation in ecliptic longitude (deg, Moon minus Sun). Quarter phases get +-6 deg windows. */
export function phaseIndex(elongDeg, tol = 6) {
  const e = wrap360(elongDeg);
  const near = (c) => Math.abs(((e - c + 540) % 360) - 180) <= tol;
  if (near(0)) return 0; if (near(90)) return 2; if (near(180)) return 4; if (near(270)) return 6;
  return e < 90 ? 1 : e < 180 ? 3 : e < 270 ? 5 : 7;
}
/** Moon-minus-Sun geocentric ecliptic longitude at jd from the simulation model, degrees [0,360). */
export function moonElongationDeg(jd) {
  const e = positionKm('earth', jd), m = positionKm('moon', jd);
  return wrap360(eclipticLongitudeFrom(m, e) - eclipticLongitudeFrom([0, 0, 0], e));
}

// ---- generic event search on the model --------------------------------------------------------
/**
 * Find the next zero crossing of f(jd) (f returns a signed angle in degrees wrapped to +-180)
 * scanning from jd0 in `dir` (+1/-1) with step `stepD`, refined by bisection. Returns jd or null.
 * Results are events OF THE APPROXIMATE MODEL and are labelled as such in the interface.
 */
export function findCrossing(f, jd0, dir = 1, stepD = 1, maxSteps = 4000) {
  let t0 = jd0, f0 = f(t0);
  for (let k = 0; k < maxSteps; k++) {
    const t1 = t0 + dir * stepD, f1 = f(t1);
    if (f0 === 0) return t0;
    if (f0 * f1 < 0 && Math.abs(f0 - f1) < 180) { // genuine sign change, not the +-180 wrap
      let lo = t0, hi = t1, flo = f0;
      for (let j = 0; j < 50; j++) {
        const mid = 0.5 * (lo + hi), fm = f(mid);
        if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; }
      }
      return 0.5 * (lo + hi);
    }
    t0 = t1; f0 = f1;
  }
  return null;
}
const wrapPM180 = (d) => ((d + 540) % 360) - 180;
/** Opposition of an outer planet seen from Earth: geocentric longitude difference from the Sun = 180 deg. */
export function nextOpposition(id, jd, dir = 1) {
  return findCrossing((t) => {
    const e = positionKm('earth', t), p = positionKm(id, t);
    return wrapPM180(eclipticLongitudeFrom(p, e) - eclipticLongitudeFrom([0, 0, 0], e) - 180);
  }, jd, dir, 2);
}
export function nextMoonPhase(targetElongDeg, jd, dir = 1) {
  return findCrossing((t) => wrapPM180(moonElongationDeg(t) - targetElongDeg), jd, dir, 0.5);
}
/** Next perihelion of a heliocentric body in the model (radial velocity changes sign from - to +). */
export function nextPerihelion(id, jd, dir = 1, stepD = 2) {
  const rdot = (t) => v3.len(positionKm(id, t + 0.01)) - v3.len(positionKm(id, t - 0.01));
  let t0 = jd, f0 = rdot(t0);
  for (let k = 0; k < 200000; k++) {
    const t1 = t0 + dir * stepD, f1 = rdot(t1);
    const [a, b, fa, fb] = dir > 0 ? [t0, t1, f0, f1] : [t1, t0, f1, f0];
    if (fa < 0 && fb >= 0) {
      let lo = a, hi = b;
      for (let j = 0; j < 50; j++) { const mid = 0.5 * (lo + hi); if (rdot(mid) < 0) lo = mid; else hi = mid; }
      return 0.5 * (lo + hi);
    }
    t0 = t1; f0 = f1;
  }
  return null;
}

// ---- seasons laboratory -------------------------------------------------------------------------
/** Solar declination (deg) for axial tilt (deg) and orbital longitude L (deg) measured from the March equinox. */
export const solarDeclination = (tiltDeg, lonDeg) => Math.asin(Math.sin(tiltDeg * DEG) * Math.sin(lonDeg * DEG)) * RAD;
/**
 * Geometric day length for a spherical planet: Sun's centre, flat horizon, no refraction, no
 * equation-of-time effects. Returns { hours, state } with state in normal | polarDay | polarNight | horizon.
 * `dayHours` is the length of one solar day in hours (24 for Earth).
 */
export function dayLength(latDeg, declDeg, dayHours = 24) {
  const lat = clamp(latDeg, -90, 90);
  if (Math.abs(lat) > 89.999) {
    const s = Math.sign(lat) * declDeg;
    if (Math.abs(declDeg) < 1e-9) return { hours: dayHours / 2, state: 'horizon' };
    return s > 0 ? { hours: dayHours, state: 'polarDay' } : { hours: 0, state: 'polarNight' };
  }
  const x = -Math.tan(lat * DEG) * Math.tan(declDeg * DEG);
  if (x <= -1) return { hours: dayHours, state: 'polarDay' };
  if (x >= 1) return { hours: 0, state: 'polarNight' };
  return { hours: (dayHours * Math.acos(x)) / Math.PI, state: 'normal' };
}
/** Noon altitude of the Sun (deg above the horizon; negative = below) at latitude for a declination. */
export const noonAltitude = (latDeg, declDeg) => 90 - Math.abs(latDeg - declDeg);
/** Relative noon insolation on a horizontal surface (1 = Sun overhead), no atmosphere. */
export const noonInsolation = (latDeg, declDeg) => Math.max(0, Math.sin(noonAltitude(latDeg, declDeg) * DEG));

// ---- Sun-Earth-Moon laboratory (spherical bodies, no atmosphere, geocentric alignment) ---------
export const LAB_BODIES = { rSun: 695700, rEarth: 6371.0084, rMoon: 1737.4, dMoonMean: 384400, dMoonMin: 356500, dMoonMax: 406700, dSunMean: AU_KM, dSunMin: 147.1e6, dSunMax: 152.1e6, moonInclination: 5.145 };

/** Umbra and penumbra radii (km) of a body's shadow at distance d behind it. Negative umbra = antumbra. */
export function shadowRadii(rSource, rBody, dSource, d) {
  return { umbra: rBody - (d * (rSource - rBody)) / dSource, penumbra: rBody + (d * (rSource + rBody)) / dSource };
}
/** Length of the umbral cone behind a body (km). */
export const umbraLength = (rSource, rBody, dSource) => (rBody * dSource) / (rSource - rBody);
/** Apparent angular diameter in degrees of a sphere of radius r seen from distance d (centre). */
export const angularDiameterDeg = (r, d) => (d > r ? 2 * Math.asin(r / d) * RAD : 180);
/** Ecliptic latitude (deg) of the Moon for orbital inclination i and argument of latitude u (deg from the node). */
export const moonLatitude = (inclDeg, uDeg) => Math.asin(Math.sin(inclDeg * DEG) * Math.sin(uDeg * DEG)) * RAD;

/**
 * Lunar eclipse classification at full moon for the Moon's ecliptic latitude (deg).
 * Model output of this simplified geometry: 'total' | 'partial' | 'penumbral' | 'none'.
 */
export function lunarEclipseType(betaDeg, dMoon = LAB_BODIES.dMoonMean, dSun = LAB_BODIES.dSunMean) {
  const B = LAB_BODIES, z = Math.abs(dMoon * Math.sin(betaDeg * DEG));
  const s = shadowRadii(B.rSun, B.rEarth, dSun, dMoon);
  const type = z < s.umbra - B.rMoon ? 'total' : z < s.umbra + B.rMoon ? 'partial' : z < s.penumbra + B.rMoon ? 'penumbral' : 'none';
  return { type, offsetKm: z, umbraKm: s.umbra, penumbraKm: s.penumbra };
}
/**
 * Solar eclipse classification at new moon somewhere on Earth for the Moon's ecliptic latitude (deg).
 * 'total' | 'annular' | 'partial' | 'none'. Central eclipses require the shadow axis to meet the globe.
 */
export function solarEclipseType(betaDeg, dMoon = LAB_BODIES.dMoonMean, dSun = LAB_BODIES.dSunMean) {
  const B = LAB_BODIES, z = Math.abs(dMoon * Math.sin(betaDeg * DEG));
  const dSunMoon = dSun - dMoon;
  const pen = shadowRadii(B.rSun, B.rMoon, dSunMoon, dMoon).penumbra;
  if (z < B.rEarth) {
    const dSurface = dMoon - Math.sqrt(B.rEarth * B.rEarth - z * z);
    const umbra = shadowRadii(B.rSun, B.rMoon, dSunMoon, dSurface).umbra;
    return { type: umbra > 0 ? 'total' : 'annular', offsetKm: z, umbraKm: umbra, penumbraKm: pen, pathWidthKm: Math.abs(umbra) * 2 };
  }
  return { type: z < B.rEarth + pen ? 'partial' : 'none', offsetKm: z, umbraKm: null, penumbraKm: pen, pathWidthKm: 0 };
}
/** Apparent sizes for an observer with the Moon overhead (distance to Moon reduced by one Earth radius). */
export function apparentSizes(dMoon = LAB_BODIES.dMoonMean, dSun = LAB_BODIES.dSunMean) {
  const B = LAB_BODIES;
  const sun = angularDiameterDeg(B.rSun, dSun), moon = angularDiameterDeg(B.rMoon, dMoon - B.rEarth);
  return { sunDeg: sun, moonDeg: moon, ratio: moon / sun };
}

// ---- Kepler / gravity sandbox (idealized two-body, negligible test mass) ------------------------
export const SANDBOX_LIMITS = { massMin: 0.1, massMax: 10, aMin: 0.2, aMax: 40, eMin: 0, eMax: 0.9 };
/**
 * Bound elliptical orbit around a central mass (solar masses) with semi-major axis a (au) and e.
 * Returns period, apsides and speeds; throws RangeError outside the supported bound range.
 */
export function sandboxOrbit(massSolar, aAu, e) {
  const L = SANDBOX_LIMITS;
  if (![massSolar, aAu, e].every(Number.isFinite)) throw new RangeError('non-finite sandbox parameter');
  if (massSolar < L.massMin || massSolar > L.massMax || aAu < L.aMin || aAu > L.aMax || e < L.eMin || e > L.eMax) throw new RangeError('sandbox parameter outside the supported range');
  const gm = GM_SUN * massSolar, a = aAu * AU_KM;
  const T = TAU * Math.sqrt((a * a * a) / gm);
  const q = a * (1 - e), Q = a * (1 + e);
  return {
    gm, aKm: a, periodS: T, periodYears: T / JULIAN_YEAR_S, periodDays: T / DAY_S,
    periapsisAu: q / AU_KM, apoapsisAu: Q / AU_KM,
    vPeri: Math.sqrt(gm * (2 / q - 1 / a)), vApo: Math.sqrt(gm * (2 / Q - 1 / a)), vMean: (TAU * a) / T,
  };
}
/** State on a sandbox orbit at a fraction of the period since periapsis: position (au, orbital plane) and speed. */
export function sandboxState(massSolar, aAu, e, fraction) {
  const E = solveKepler(fraction * TAU, e), nu = trueFromEccentric(E, e);
  const r = aAu * (1 - e * Math.cos(E));
  const gm = GM_SUN * massSolar;
  return { x: aAu * (Math.cos(E) - e), y: aAu * Math.sqrt(1 - e * e) * Math.sin(E), rAu: r, nu, E, speed: Math.sqrt(gm * (2 / (r * AU_KM) - 1 / (aAu * AU_KM))) };
}

// ---- scale-model arithmetic ("if Earth were this size") -----------------------------------------
/** Scale factor (model metres per real km) when a reference body of real diameter (km) is shrunk to modelDiameterM. */
export const scaleFactor = (modelDiameterM, realDiameterKm) => modelDiameterM / realDiameterKm;
