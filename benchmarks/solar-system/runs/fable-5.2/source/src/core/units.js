// Physical constants, unit conversions and time-scale helpers.
// Pure module: no DOM, no renderer. Everything here is testable in Node.

export const AU_KM = 149597870.7;            // IAU 2012 definition (exact)
export const C_KMS = 299792.458;             // speed of light (exact)
export const G_SI = 6.6743e-11;              // m^3 kg^-1 s^-2 (CODATA 2018)
export const GM_SUN = 1.32712440041279419e11; // km^3/s^2 (JPL DE440)
export const DAY_S = 86400;                  // one day = 86,400 s (definition used by every duration preset)
export const WEEK_S = 7 * DAY_S;
export const MONTH30_S = 30 * DAY_S;         // "demonstration month": 30 days of 86,400 s
export const JULIAN_YEAR_D = 365.25;         // Julian year convention
export const JULIAN_YEAR_S = JULIAN_YEAR_D * DAY_S;
export const J2000_JD = 2451545.0;
export const UNIX_EPOCH_JD = 2440587.5;
export const OBLIQUITY_J2000_DEG = 23.43928; // value quoted by the JPL approximate-positions page
export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;
export const TAU = Math.PI * 2;
export const LIGHT_YEAR_KM = C_KMS * JULIAN_YEAR_S;
export const LIGHT_YEAR_AU = LIGHT_YEAR_KM / AU_KM;
export const EARTH_RADIUS_EQ_KM = 6378.1366;
export const KM_PER_MILE = 1.609344;

// Simulation time is stored as milliseconds on the JavaScript epoch and labelled UTC.
// msToJD / jdToMs are plain calendar conversions. The models (orbits, rotation) are formulated in
// dynamical time, so the simulation converts with simMsToJD, which adds the constant
// TT - UTC = 32.184 s + 37 leap seconds = 69.184 s (the value in force from 2017 through 2026).
// Far from the present the true offset is different and unpredictable, so the rotational phase
// of the Earth relative to the calendar is only approximate there. See IMPLEMENTATION_NOTES.md.
export const TT_MINUS_UTC_S = 69.184;
export const msToJD = (ms) => ms / 86400000 + UNIX_EPOCH_JD;
export const jdToMs = (jd) => (jd - UNIX_EPOCH_JD) * 86400000;
export const simMsToJD = (ms) => ms / 86400000 + UNIX_EPOCH_JD + TT_MINUS_UTC_S / 86400;
export const jdToSimMs = (jd) => (jd - UNIX_EPOCH_JD - TT_MINUS_UTC_S / 86400) * 86400000;
export const centuriesSinceJ2000 = (jd) => (jd - J2000_JD) / 36525;
export const daysSinceJ2000 = (jd) => jd - J2000_JD;

// Supported simulation interval and model tiers.
// primary  = JPL approximate elements Table 1 (stated validity 1800 AD - 2050 AD)
// extended = JPL approximate elements Table 2a/2b (stated validity 3000 BC - 3000 AD); this
//            application restricts itself to 1600-3000 so that every displayed date is a
//            Gregorian calendar date after the 1582 reform.
export const TIME_RANGE = Object.freeze({
  MIN_MS: Date.UTC(1600, 0, 1),
  MAX_MS: Date.UTC(3000, 0, 1),
  PRIMARY_MIN_MS: Date.UTC(1800, 0, 1),
  PRIMARY_MAX_MS: Date.UTC(2051, 0, 1),
  DEFAULT_MS: Date.UTC(2026, 11, 12, 12, 0, 0), // deterministic session-start epoch
});

export function tierOfMs(ms) {
  return ms >= TIME_RANGE.PRIMARY_MIN_MS && ms < TIME_RANGE.PRIMARY_MAX_MS ? 'primary' : 'extended';
}
export const tierOfJD = (jd) => tierOfMs(jdToMs(jd));

export function clampMs(ms) {
  return Math.min(TIME_RANGE.MAX_MS, Math.max(TIME_RANGE.MIN_MS, ms));
}

// ---- small vector helpers on plain [x, y, z] arrays (float64) ----
export const v3 = {
  add: (a, b, o = [0, 0, 0]) => { o[0] = a[0] + b[0]; o[1] = a[1] + b[1]; o[2] = a[2] + b[2]; return o; },
  sub: (a, b, o = [0, 0, 0]) => { o[0] = a[0] - b[0]; o[1] = a[1] - b[1]; o[2] = a[2] - b[2]; return o; },
  scale: (a, s, o = [0, 0, 0]) => { o[0] = a[0] * s; o[1] = a[1] * s; o[2] = a[2] * s; return o; },
  addScaled: (a, b, s, o = [0, 0, 0]) => { o[0] = a[0] + b[0] * s; o[1] = a[1] + b[1] * s; o[2] = a[2] + b[2] * s; return o; },
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b, o = [0, 0, 0]) => {
    const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0];
    o[0] = x; o[1] = y; o[2] = z; return o;
  },
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
  norm: (a, o = [0, 0, 0]) => {
    const l = Math.hypot(a[0], a[1], a[2]);
    if (l === 0) { o[0] = 0; o[1] = 0; o[2] = 0; return o; }
    o[0] = a[0] / l; o[1] = a[1] / l; o[2] = a[2] / l; return o;
  },
  copy: (a, o = [0, 0, 0]) => { o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; return o; },
  lerp: (a, b, t, o = [0, 0, 0]) => { o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = a[2] + (b[2] - a[2]) * t; return o; },
};

/** Robust angle between two vectors in radians (atan2 form; NaN-free for degenerate input). */
export function angleBetween(a, b) {
  const c = v3.cross(a, b);
  const s = v3.len(c), d = v3.dot(a, b);
  if (s === 0 && d === 0) return null; // undefined: one of the vectors has zero length
  return Math.atan2(s, d);
}

export const wrap360 = (d) => ((d % 360) + 360) % 360;
export const wrap180 = (d) => { const w = wrap360(d); return w > 180 ? w - 360 : w; };
export const wrapTau = (r) => ((r % TAU) + TAU) % TAU;
export const wrapPi = (r) => { const w = wrapTau(r); return w > Math.PI ? w - TAU : w; };
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Reference frames. Scientific coordinates are heliocentric ecliptic J2000 (x -> equinox, z -> ecliptic north).
// ICRF/equatorial J2000 -> ecliptic J2000: rotate about +x by the obliquity.
const COS_E = Math.cos(OBLIQUITY_J2000_DEG * DEG), SIN_E = Math.sin(OBLIQUITY_J2000_DEG * DEG);
export function equatorialToEcliptic(v, o = [0, 0, 0]) {
  const x = v[0], y = v[1], z = v[2];
  o[0] = x; o[1] = y * COS_E + z * SIN_E; o[2] = -y * SIN_E + z * COS_E; return o;
}
export function eclipticToEquatorial(v, o = [0, 0, 0]) {
  const x = v[0], y = v[1], z = v[2];
  o[0] = x; o[1] = y * COS_E - z * SIN_E; o[2] = y * SIN_E + z * COS_E; return o;
}
/** Unit vector from right ascension / declination in degrees (ICRF equatorial). */
export function raDecToVec(raDeg, decDeg, o = [0, 0, 0]) {
  const ra = raDeg * DEG, dec = decDeg * DEG, c = Math.cos(dec);
  o[0] = c * Math.cos(ra); o[1] = c * Math.sin(ra); o[2] = Math.sin(dec); return o;
}

// The single place where the astronomical axis convention is converted to the renderer's:
// ecliptic (x, y, z) with z = north  ->  renderer (x, z, -y) with y = up. This is a proper rotation.
export function eclToRender(v, o = [0, 0, 0]) {
  const x = v[0], y = v[1], z = v[2];
  o[0] = x; o[1] = z; o[2] = -y; return o;
}
export function renderToEcl(v, o = [0, 0, 0]) {
  const x = v[0], y = v[1], z = v[2];
  o[0] = x; o[1] = -z; o[2] = y; return o;
}

// Deterministic PRNG (mulberry32) for every seeded procedural element.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
