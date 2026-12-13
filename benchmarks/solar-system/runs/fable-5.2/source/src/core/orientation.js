// Body orientation: spin axis and prime meridian as pure functions of the Julian date.
// One convention everywhere: `pole` is the IAU reference pole, `pm` the prime-meridian direction,
// and the SIGN of wRate carries the rotation sense (no separate retrograde flag, so a reversal can
// never be applied twice). All vectors are unit vectors in ecliptic J2000 axes.
import { DEG, RAD, J2000_JD, centuriesSinceJ2000, raDecToVec, equatorialToEcliptic, v3 } from './units.js';
import { ROTATION, SATELLITE_ELEMENTS } from '../data/elements.js';
import { PARENT, positionKm, orbitNormal, satelliteOrbitNormal, satelliteMeanDirection, orbitalPeriodDays, moonNodeLongitude } from './ephemeris.js';

const Z_ICRF = [0, 0, 1];

function iauPole(rot, jd, out) {
  const T = centuriesSinceJ2000(jd), p = rot.pole;
  return equatorialToEcliptic(raDecToVec(p[0] + p[1] * T, p[2] + p[3] * T), out);
}

/** True when the body's spin is modelled as synchronous with its orbit (uniform rate = mean motion). */
export function isLocked(id) {
  const r = ROTATION[id];
  return !!(r && r.locked) || (!r && !!SATELLITE_ELEMENTS[id]);
}
export function isIllustrativeOrientation(id) {
  const r = ROTATION[id];
  return !!(r && r.illustrative);
}

/**
 * Orientation basis at jd: { pole, pm, east } where east = pole x pm (the direction of +90 deg east
 * longitude on the equator). `spin` is +1 when the body turns counter-clockwise about `pole`.
 */
export function bodyAxes(id, jd, out = { pole: [0, 0, 1], pm: [1, 0, 0], east: [0, 1, 0], spin: 1 }) {
  const rot = ROTATION[id];
  const d = jd - J2000_JD;
  if (isLocked(id)) {
    // Synchronous rotation: the prime meridian faces the parent's MEAN direction, so optical
    // libration in longitude appears naturally from orbital eccentricity. Physical libration is not modelled.
    if (rot && rot.cassiniDeg) {
      const node = moonNodeLongitude(jd), I = rot.cassiniDeg * DEG;
      out.pole[0] = -Math.sin(I) * Math.sin(node); out.pole[1] = Math.sin(I) * Math.cos(node); out.pole[2] = Math.cos(I);
    } else if (rot && rot.pole) iauPole(rot, jd, out.pole);
    else satelliteOrbitNormal(id, out.pole, jd);
    const m = satelliteMeanDirection(id, jd, out.pm);            // parent -> moon
    v3.scale(m, -1, out.pm);                                      // moon -> parent
    v3.addScaled(out.pm, out.pole, -v3.dot(out.pm, out.pole), out.pm);
    v3.norm(out.pm, out.pm);
    out.spin = v3.dot(out.pole, satelliteOrbitNormal(id, [0, 0, 0], jd)) >= 0 ? 1 : -1;
  } else if (rot && rot.pole) {
    const T = centuriesSinceJ2000(jd), p = rot.pole;
    let ra = p[0] + p[1] * T, dec = p[2] + p[3] * T, wDeg = rot.w0 + rot.wRate * d;
    if (rot.nut) {
      const N = (rot.nut[0] + rot.nut[1] * T) * DEG;
      ra += rot.nut[2] * Math.sin(N); dec += rot.nut[3] * Math.cos(N); wDeg += rot.nut[4] * Math.sin(N);
    }
    const poleEq = raDecToVec(ra, dec);
    const nodeEq = v3.norm(v3.cross(Z_ICRF, poleEq));            // Q: ascending node of the body equator on the ICRF equator
    const W = wDeg * DEG;
    const qEq = v3.cross(poleEq, nodeEq);
    const pmEq = [
      nodeEq[0] * Math.cos(W) + qEq[0] * Math.sin(W),
      nodeEq[1] * Math.cos(W) + qEq[1] * Math.sin(W),
      nodeEq[2] * Math.cos(W) + qEq[2] * Math.sin(W),
    ];
    equatorialToEcliptic(poleEq, out.pole); equatorialToEcliptic(pmEq, out.pm);
    out.spin = rot.wRate >= 0 ? 1 : -1;
  } else {
    // Illustrative orientation: spin axis = orbit normal, uniform rotation with the catalogued period.
    orbitNormal(id, jd, out.pole);
    const ref = Math.abs(out.pole[2]) < 0.99 ? [0, 0, 1] : [1, 0, 0];
    const a = v3.norm(v3.cross(ref, out.pole)), b = v3.cross(out.pole, a);
    const W = rot && rot.periodH ? (d * 24 / rot.periodH) * 2 * Math.PI : 0;
    for (let k = 0; k < 3; k++) out.pm[k] = a[k] * Math.cos(W) + b[k] * Math.sin(W);
    out.spin = 1;
  }
  v3.cross(out.pole, out.pm, out.east);
  return out;
}

/** Signed sidereal rotation period in hours (negative = clockwise about the IAU reference pole). */
export function rotationPeriodHours(id) {
  const rot = ROTATION[id];
  if (isLocked(id)) return orbitalPeriodDays(id) * 24;
  if (rot && rot.wRate) return 360 / rot.wRate * 24;
  if (rot && rot.periodH) return rot.periodH;
  return null;
}

/** Obliquity: angle between the spin angular-momentum vector and the body's orbit normal, degrees. */
export function obliquityDeg(id, jd) {
  if (id === 'sun') { // conventional: to the ecliptic
    const ax = bodyAxes(id, jd);
    return Math.acos(Math.max(-1, Math.min(1, ax.pole[2]))) * RAD;
  }
  const ax = bodyAxes(id, jd), n = orbitNormal(id, jd);
  const c = v3.dot(ax.pole, n) * ax.spin;
  return Math.acos(Math.max(-1, Math.min(1, c))) * RAD;
}

/** Unit vector from the body toward the Sun (ecliptic axes), from physical positions. */
export function sunDirection(id, jd, out = [0, 0, 0]) {
  if (id === 'sun') { out[0] = 0; out[1] = 0; out[2] = 1; return out; }
  positionKm(id, jd, out);
  return v3.norm(v3.scale(out, -1, out), out);
}

/** Sub-solar point in body coordinates: east longitude and latitude in degrees. */
export function subsolarPoint(id, jd) {
  const ax = bodyAxes(id, jd), s = sunDirection(id, jd);
  return {
    lat: Math.asin(Math.max(-1, Math.min(1, v3.dot(s, ax.pole)))) * RAD,
    lon: Math.atan2(v3.dot(s, ax.east), v3.dot(s, ax.pm)) * RAD,
  };
}

/**
 * Solar day from signed sidereal rotation and orbital periods (same time unit):
 * 1/T_sol = 1/T_rot - 1/T_orb. Returns null when the two cancel (no solar day, e.g. tidal lock to the Sun).
 */
export function solarDay(rotSigned, orbital) {
  const f = 1 / rotSigned - 1 / orbital;
  if (Math.abs(f) < 1e-12) return null;
  return 1 / f;
}

export { PARENT };
