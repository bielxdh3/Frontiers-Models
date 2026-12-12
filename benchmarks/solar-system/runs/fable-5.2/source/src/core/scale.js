// Display-scale mapping. Physical state (km) never changes with the scale mode; this module only
// decides where things are DRAWN. Output vectors are in renderer axes (y up) and display units (du).
//
// Exploration Scale (mix = 0), one consistent strategy for every object:
//   body radius       rho(R)   = 2 * sqrt(R / R_earth)                 [du]
//   heliocentric dist d(r)     = 140 * sqrt(r / 1 au)                  [du]
//   satellite dist    d_s(r)   = rho(parent) * (1.3 + 0.7 * sqrt(r / R_parent))   for r > R_parent
//                              = rho(parent) * r / R_parent                        for r <= R_parent (barycenter markers)
//   rings             true multiples of the planet's own displayed radius
// Relative Scale (mix = 1): one linear scale for everything, 1 du = R_earth / 2 (= 3189.07 km).
// Earth therefore has the same displayed radius (2 du) in both modes.
// Intermediate mix values interpolate logarithmically and exist only to animate the transition.
import { AU_KM, EARTH_RADIUS_EQ_KM, eclToRender, v3 } from './units.js';

export const DU_PER_EARTH_RADIUS = 2;
export const KM_PER_DU_TRUE = EARTH_RADIUS_EQ_KM / DU_PER_EARTH_RADIUS;
export const HELIO_DU_AT_1AU = 140; // 140 keeps the Moon's exaggerated orbit clear of Venus in the worst case (tested)
export const LOCAL_BASE = 1.3;
export const LOCAL_GAIN = 0.7;
export const AU_IN_DU_TRUE = AU_KM / KM_PER_DU_TRUE;

const logLerp = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : (a <= 0 || b <= 0 ? a + (b - a) * t : Math.exp(Math.log(a) * (1 - t) + Math.log(b) * t)));

export class ScaleMapper {
  constructor() { this.mix = 0; }

  /** Displayed radius (du) of a body whose physical radius is rKm. */
  radius(rKm) {
    return logLerp(DU_PER_EARTH_RADIUS * Math.sqrt(rKm / EARTH_RADIUS_EQ_KM), rKm / KM_PER_DU_TRUE, this.mix);
  }
  /** Displayed heliocentric distance (du) for a physical distance in km. */
  helioDistance(rKm) {
    return logLerp(HELIO_DU_AT_1AU * Math.sqrt(rKm / AU_KM), rKm / KM_PER_DU_TRUE, this.mix);
  }
  /** Inverse of helioDistance in the current mode (used by the map and the distance rings). */
  helioDistanceInverseKm(du) {
    if (this.mix >= 1) return du * KM_PER_DU_TRUE;
    if (this.mix <= 0) return AU_KM * (du / HELIO_DU_AT_1AU) ** 2;
    let lo = 0, hi = 1e14;
    for (let k = 0; k < 80; k++) { const mid = 0.5 * (lo + hi); if (this.helioDistance(mid) < du) lo = mid; else hi = mid; }
    return 0.5 * (lo + hi);
  }
  /** Displayed distance from a parent's centre (du) for a satellite at rKm from a parent of radius parentKm. */
  localDistance(rKm, parentKm) {
    if (rKm <= 0) return 0;
    const rho = DU_PER_EARTH_RADIUS * Math.sqrt(parentKm / EARTH_RADIUS_EQ_KM);
    const expl = rKm <= parentKm ? rho * (rKm / parentKm) : rho * (LOCAL_BASE + LOCAL_GAIN * Math.sqrt(rKm / parentKm));
    return logLerp(expl, rKm / KM_PER_DU_TRUE, this.mix);
  }
  /** Heliocentric physical position (ecliptic km) -> display position (renderer axes, du). */
  helio(posKm, out = [0, 0, 0]) {
    const r = v3.len(posKm);
    if (r === 0) { out[0] = 0; out[1] = 0; out[2] = 0; return out; }
    const s = this.helioDistance(r) / r;
    out[0] = posKm[0] * s; out[1] = posKm[1] * s; out[2] = posKm[2] * s;
    return eclToRender(out, out);
  }
  /** Parent-relative physical offset (ecliptic km) -> display offset from the parent's centre. */
  local(relKm, parentKm, out = [0, 0, 0]) {
    const r = v3.len(relKm);
    if (r === 0) { out[0] = 0; out[1] = 0; out[2] = 0; return out; }
    const s = this.localDistance(r, parentKm) / r;
    out[0] = relKm[0] * s; out[1] = relKm[1] * s; out[2] = relKm[2] * s;
    return eclToRender(out, out);
  }
  /** Human-readable numbers describing the active mapping (for the scale badge and the model notes). */
  describe() {
    return {
      mode: this.mix >= 0.5 ? 'relative' : 'exploration',
      kmPerDuTrue: KM_PER_DU_TRUE,
      helioAt1Au: this.helioDistance(AU_KM),
      earthRadius: this.radius(EARTH_RADIUS_EQ_KM),
    };
  }
}
