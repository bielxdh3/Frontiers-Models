// Kepler's equation and two-body geometry. Radians throughout; pure functions.
import { TAU, wrapPi } from './units.js';

export const keplerStats = { calls: 0, fallbacks: 0, maxIterations: 0 };
const MAX_NEWTON = 40;

/**
 * Solve M = E - e sin(E) for the eccentric anomaly E (elliptic orbits, 0 <= e < 1).
 * Newton iteration started from E0 = M + e sin(M) (the JPL recipe); if it has not converged
 * within MAX_NEWTON steps the function falls back to bisection, which cannot fail on [-pi, pi].
 * Returns E in (-pi, pi]. Throws on unsupported eccentricity or non-finite input.
 */
export function solveKepler(M, e, tol = 1e-13) {
  if (!(e >= 0 && e < 1)) throw new RangeError(`solveKepler: eccentricity ${e} outside the supported bound orbit range [0, 1)`);
  if (!Number.isFinite(M)) throw new RangeError('solveKepler: non-finite mean anomaly');
  keplerStats.calls++;
  M = wrapPi(M);
  if (e === 0) return M;
  let E = e < 0.8 ? M + e * Math.sin(M) : (M < 0 ? -Math.PI : Math.PI);
  for (let k = 1; k <= MAX_NEWTON; k++) {
    const f = E - e * Math.sin(E) - M;
    const dE = f / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < tol) {
      if (k > keplerStats.maxIterations) keplerStats.maxIterations = k;
      return E;
    }
  }
  keplerStats.fallbacks++;
  let lo = -Math.PI, hi = Math.PI;
  for (let k = 0; k < 80; k++) {
    const mid = 0.5 * (lo + hi);
    if (mid - e * Math.sin(mid) - M < 0) lo = mid; else hi = mid;
  }
  return 0.5 * (lo + hi);
}

export function trueFromEccentric(E, e) {
  return 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
}
export function eccentricFromTrue(nu, e) {
  return 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(nu / 2), Math.sqrt(1 + e) * Math.cos(nu / 2));
}
export const meanFromEccentric = (E, e) => E - e * Math.sin(E);

/** Rotation from the orbital plane (x toward periapsis) to the reference frame of the elements. */
export function orbitBasis(i, node, peri) {
  const co = Math.cos(node), so = Math.sin(node), ci = Math.cos(i), si = Math.sin(i), cw = Math.cos(peri), sw = Math.sin(peri);
  return [
    cw * co - sw * so * ci, -sw * co - cw * so * ci,
    cw * so + sw * co * ci, -sw * so + cw * co * ci,
    sw * si, cw * si,
  ];
}

/** Position for classical elements. a in any length unit; angles in radians; result in the same unit. */
export function positionFromElements(a, e, i, node, peri, M, out = [0, 0, 0]) {
  const E = solveKepler(M, e);
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const b = orbitBasis(i, node, peri);
  out[0] = b[0] * xp + b[1] * yp;
  out[1] = b[2] * xp + b[3] * yp;
  out[2] = b[4] * xp + b[5] * yp;
  return out;
}

/** Point of the orbit at true anomaly nu (used to draw orbit paths with the same geometry as the motion). */
export function pointAtTrueAnomaly(a, e, i, node, peri, nu, out = [0, 0, 0]) {
  const r = a * (1 - e * e) / (1 + e * Math.cos(nu));
  const xp = r * Math.cos(nu), yp = r * Math.sin(nu);
  const b = orbitBasis(i, node, peri);
  out[0] = b[0] * xp + b[1] * yp;
  out[1] = b[2] * xp + b[3] * yp;
  out[2] = b[4] * xp + b[5] * yp;
  return out;
}

// ---- idealized two-body relations used by the laboratories (SI-consistent inputs) ----
/** Orbital period T = 2 pi sqrt(a^3 / GM). a in km, GM in km^3/s^2 -> seconds. */
export const orbitalPeriod = (aKm, gm) => TAU * Math.sqrt((aKm * aKm * aKm) / gm);
/** Vis-viva speed at distance r for semi-major axis a. km/s. */
export const visVivaSpeed = (rKm, aKm, gm) => Math.sqrt(gm * (2 / rKm - 1 / aKm));
export const periapsis = (a, e) => a * (1 - e);
export const apoapsis = (a, e) => a * (1 + e);
/** Area swept per unit time (constant, Kepler's second law): 0.5 * sqrt(GM a (1 - e^2)). */
export const arealVelocity = (aKm, e, gm) => 0.5 * Math.sqrt(gm * aKm * (1 - e * e));
