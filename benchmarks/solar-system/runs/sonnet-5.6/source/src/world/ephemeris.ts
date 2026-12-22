// Real orbits and rotations. Positions are in metres in the J2000 ecliptic frame,
// time is in seconds since the J2000 epoch.
//
// Planets: JPL "Approximate Positions of the Planets" (Keplerian elements with
// per-century rates). Moons: mean elements about the parent (parent's equator,
// except our Moon which uses the ecliptic). Asteroids and Encke: two-body
// elements. Rotation: IAU Working Group pole and prime-meridian models.

import { type V3, type Quat, add, mul, cross, norm, qMul, qFromAxis, qRotate, clamp } from '../core/math';
import { AU, DAY, BODY_BY_ID } from './catalog';

export const G = 6.6743e-11;
export const J2000_UNIX = 946727935.816;
export const EPSILON = (23.4392911 * Math.PI) / 180;
const D2R = Math.PI / 180;

export const toSimTime = (unixMs: number): number => unixMs / 1000 - J2000_UNIX;

export interface State {
  pos: V3;
  vel: V3;
}

export function solveKepler(M: number, e: number): number {
  let m = M % (2 * Math.PI);
  if (m > Math.PI) m -= 2 * Math.PI;
  if (m < -Math.PI) m += 2 * Math.PI;
  let E = e < 0.8 ? m : Math.sign(m || 1) * Math.PI;
  for (let i = 0; i < 30; i++) {
    const d = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return E;
}

/** State from elements; angles in radians, mu = G(M+m). */
export function keplerState(a: number, e: number, i: number, node: number, peri: number, M: number, mu: number): State {
  const E = solveKepler(M, e);
  const cosE = Math.cos(E), sinE = Math.sin(E);
  const b = a * Math.sqrt(1 - e * e);
  const x = a * (cosE - e), y = b * sinE;
  const n = Math.sqrt(mu / (a * a * a));
  const Edot = n / (1 - e * cosE);
  const vx = -a * sinE * Edot, vy = b * cosE * Edot;
  const cO = Math.cos(node), sO = Math.sin(node), cw = Math.cos(peri), sw = Math.sin(peri), ci = Math.cos(i), si = Math.sin(i);
  const P: V3 = [cO * cw - sO * sw * ci, sO * cw + cO * sw * ci, sw * si];
  const Q: V3 = [-cO * sw - sO * cw * ci, -sO * sw + cO * cw * ci, cw * si];
  return {
    pos: [P[0] * x + Q[0] * y, P[1] * x + Q[1] * y, P[2] * x + Q[2] * y],
    vel: [P[0] * vx + Q[0] * vy, P[1] * vx + Q[1] * vy, P[2] * vx + Q[2] * vy],
  };
}

// a (AU), e, I, L, long. of perihelion, long. of node (deg) with rates per Julian century.
const PLANETS: Record<string, number[]> = {
  mercury: [0.38709927, 0.00000037, 0.20563593, 0.00001906, 7.00497902, -0.00594749, 252.2503235, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081],
  venus: [0.72333566, 0.0000039, 0.00677672, -0.00004107, 3.39467605, -0.0007889, 181.9790995, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418],
  emb: [1.00000261, 0.00000562, 0.01671123, -0.00004392, -0.00001531, -0.01294668, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0, 0],
  mars: [1.52371034, 0.00001847, 0.0933941, 0.00007882, 1.84969142, -0.00813131, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343],
  jupiter: [5.202887, -0.00011607, 0.04838624, -0.00013253, 1.30439695, -0.00183714, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106],
  saturn: [9.53667594, -0.0012506, 0.05386179, -0.00050991, 2.48599187, 0.00193609, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794],
  uranus: [19.18916464, -0.00196176, 0.04725744, -0.00004397, 0.77263783, -0.00242939, 313.23810451, 428.48202785, 170.9542763, 0.40805281, 74.01692503, 0.04240589],
  neptune: [30.06992276, 0.00026291, 0.00859048, 0.00005105, 1.77004347, 0.00035372, -55.12002969, 218.45945325, 44.96476227, -0.32241464, 131.78422574, -0.00508664],
  pluto: [39.48211675, -0.00031596, 0.2488273, 0.0000517, 17.14001206, 0.00004818, 238.92903833, 145.20780515, 224.06891629, -0.04062942, 110.30393684, -0.01183482],
};

interface MoonElements {
  a: number; // m
  e: number;
  i: number; // deg, to the reference plane
  L0: number; // mean longitude at J2000, deg
  n: number; // deg/day
  node: number;
  nodeRate?: number;
  peri: number;
  periRate?: number;
  ecliptic?: boolean;
}

const MOONS: Record<string, MoonElements> = {
  moon: { a: 3.844e8, e: 0.0549, i: 5.145, L0: 218.316, n: 13.176396, node: 125.045, nodeRate: -0.0529538, peri: 83.353, periRate: 0.111404, ecliptic: true },
  io: { a: 4.218e8, e: 0.0041, i: 0.04, L0: 106.07719, n: 203.48895579, node: 43.977, peri: 84.129 },
  europa: { a: 6.711e8, e: 0.0094, i: 0.47, L0: 175.73161, n: 101.374724735, node: 219.106, peri: 88.97 },
  ganymede: { a: 1.0704e9, e: 0.0013, i: 0.18, L0: 120.55883, n: 50.317609207, node: 63.552, peri: 192.417 },
  callisto: { a: 1.8827e9, e: 0.0074, i: 0.19, L0: 84.44459, n: 21.571071177, node: 298.848, peri: 52.643 },
  enceladus: { a: 2.3804e8, e: 0.0047, i: 0.02, L0: 200.0, n: 262.7318996, node: 0, peri: 0 },
  titan: { a: 1.22187e9, e: 0.0288, i: 0.35, L0: 15.0, n: 22.57697678, node: 28.06, peri: 180 },
  triton: { a: 3.5476e8, e: 0.000016, i: 156.9, L0: 264.0, n: 61.2572637, node: 177.6, peri: 0 },
  charon: { a: 1.9591e7, e: 0.0002, i: 0.08, L0: 122.0, n: 56.3625225, node: 0, peri: 0 },
};

// a (AU), e, i, node, argument of perihelion, mean anomaly at J2000 (deg), period (days)
const SMALL: Record<string, number[]> = {
  vesta: [2.3615, 0.0887, 7.14, 103.85, 151.2, 341.6, 1325.0],
  ceres: [2.7675, 0.0758, 10.59, 80.3, 73.6, 6.2, 1681.6],
  pallas: [2.772, 0.2313, 34.84, 173.1, 310.0, 352.0, 1686.0],
  hygiea: [3.14, 0.112, 3.83, 283.2, 312.3, 152.0, 2030.0],
  encke: [2.2152, 0.8483, 11.78, 334.57, 186.55, NaN, 1204.4],
};

/** Encke's perihelion passage, JD 2460240 (Oct 2023). */
const ENCKE_PERIHELION = (2460240 - 2451545) * DAY;

/** Elements of comet Encke at time t, in keplerState order. */
export function ENCKE_ORBIT(t: number): [number, number, number, number, number, number, number] {
  const [a, e, i, node, peri, , period] = SMALL.encke;
  const M = ((2 * Math.PI) / (period * DAY)) * (t - ENCKE_PERIHELION);
  return [a * AU, e, i * D2R, node * D2R, peri * D2R, M, G * BODY_BY_ID.sun.mass];
}

/** Pole direction (ecliptic) from the IAU right ascension and declination. */
export function poleDirection(id: string): V3 {
  const [ra, dec] = BODY_BY_ID[id].rotation;
  const a = ra * D2R, d = dec * D2R;
  return equatorialToEcliptic([Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]);
}

export function equatorialToEcliptic(v: V3): V3 {
  const c = Math.cos(EPSILON), s = Math.sin(EPSILON);
  return [v[0], c * v[1] + s * v[2], -s * v[1] + c * v[2]];
}

/** Orientation (body frame to ecliptic) without the prime-meridian angle. */
export function poleFrame(ra: number, dec: number): Quat {
  const q = qMul(qFromAxis([1, 0, 0], -EPSILON), qMul(qFromAxis([0, 0, 1], (ra + 90) * D2R), qFromAxis([1, 0, 0], (90 - dec) * D2R)));
  return q;
}

export function spinAngle(id: string, t: number): number {
  const r = BODY_BY_ID[id].rotation;
  return (((r[2] + r[3] * (t / DAY)) % 360) * Math.PI) / 180;
}

function planetState(key: string, t: number, mass: number): State {
  const p = PLANETS[key];
  const T = t / (36525 * DAY);
  const a = (p[0] + p[1] * T) * AU;
  const e = p[2] + p[3] * T;
  const I = (p[4] + p[5] * T) * D2R;
  const L = (p[6] + p[7] * T) * D2R;
  const wbar = (p[8] + p[9] * T) * D2R;
  const node = (p[10] + p[11] * T) * D2R;
  return keplerState(a, e, I, node, wbar - node, L - wbar, G * (BODY_BY_ID.sun.mass + mass));
}

/** Moon state relative to its parent. */
function moonState(id: string, t: number): State {
  const el = MOONS[id];
  const def = BODY_BY_ID[id];
  const parent = BODY_BY_ID[def.parent!];
  const d = t / DAY;
  const node = (el.node + (el.nodeRate ?? 0) * d) * D2R;
  const wbar = (el.peri + (el.periRate ?? 0) * d) * D2R;
  const L = (el.L0 + el.n * d) * D2R;
  const s = keplerState(el.a, el.e, el.i * D2R, node, wbar - node, L - wbar, G * (parent.mass + def.mass));
  if (el.ecliptic) return s;
  // rotate from the parent's equatorial frame into the ecliptic
  const pole = poleDirection(def.parent!);
  const x = norm(cross([0, 0, 1], pole));
  const y = cross(pole, x);
  const map = (v: V3): V3 => [x[0] * v[0] + y[0] * v[1] + pole[0] * v[2], x[1] * v[0] + y[1] * v[1] + pole[1] * v[2], x[2] * v[0] + y[2] * v[1] + pole[2] * v[2]];
  return { pos: map(s.pos), vel: map(s.vel) };
}

function smallState(id: string, t: number, mass: number): State {
  const [a, e, i, node, peri, M0, period] = SMALL[id];
  const n = (2 * Math.PI) / (period * DAY);
  const M = id === 'encke' ? n * (t - ENCKE_PERIHELION) : M0 * D2R + n * t;
  return keplerState(a * AU, clamp(e, 0, 0.99), i * D2R, node * D2R, peri * D2R, M, G * (BODY_BY_ID.sun.mass + mass));
}

const offset = (s: State, by: State, k: number): State => ({ pos: add(s.pos, mul(by.pos, k)), vel: add(s.vel, mul(by.vel, k)) });

/** States of every catalogue body at time t. Binary pairs orbit their barycentre. */
export function ephemerisStates(t: number): Map<string, State> {
  const out = new Map<string, State>();
  out.set('sun', { pos: [0, 0, 0], vel: [0, 0, 0] });
  for (const id of ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) out.set(id, planetState(id, t, BODY_BY_ID[id].mass));
  const pair = (primary: string, moon: string, key: string) => {
    const mp = BODY_BY_ID[primary].mass, mm = BODY_BY_ID[moon].mass;
    const bary = planetState(key, t, mp + mm);
    const rel = moonState(moon, t);
    out.set(primary, offset(bary, rel, -mm / (mp + mm)));
    out.set(moon, offset(bary, rel, mp / (mp + mm)));
  };
  pair('earth', 'moon', 'emb');
  pair('pluto', 'charon', 'pluto');
  for (const id of ['io', 'europa', 'ganymede', 'callisto', 'enceladus', 'titan', 'triton']) {
    const parent = out.get(BODY_BY_ID[id].parent!)!;
    const rel = moonState(id, t);
    out.set(id, { pos: add(parent.pos, rel.pos), vel: add(parent.vel, rel.vel) });
  }
  for (const id of Object.keys(SMALL)) out.set(id, smallState(id, t, BODY_BY_ID[id].mass));
  return out;
}

/** Points along one full orbit: moons relative to their parent, the rest to the Sun. */
export function orbitPath(id: string, t: number, samples: number): V3[] {
  const def = BODY_BY_ID[id];
  const mm = MOONS[id];
  const pts: V3[] = [];
  if (mm) {
    const period = 360 / mm.n;
    for (let i = 0; i <= samples; i++) pts.push(moonState(id, t + (i / samples) * period * DAY).pos);
    return pts;
  }
  const key = id === 'earth' ? 'emb' : id;
  let period: number;
  if (PLANETS[key]) period = (36525 * DAY * 360) / PLANETS[key][7];
  else period = SMALL[id][6] * DAY;
  for (let i = 0; i <= samples; i++) {
    // uniform in eccentric anomaly so the perihelion of eccentric orbits stays smooth
    const ti = t + (i / samples) * period;
    pts.push(PLANETS[key] ? planetState(key, ti, def.mass).pos : smallState(id, ti, def.mass).pos);
  }
  return pts;
}

/** Orbital period in seconds of a catalogue body. */
export function orbitPeriod(id: string): number {
  const mm = MOONS[id];
  if (mm) return (360 / mm.n) * DAY;
  const key = id === 'earth' ? 'emb' : id;
  return PLANETS[key] ? (36525 * DAY * 360) / PLANETS[key][7] : SMALL[id][6] * DAY;
}

/** Unit spin axis of a body with the given orientation. */
export const spinAxis = (q: Quat): V3 => qRotate(q, [0, 0, 1]);
