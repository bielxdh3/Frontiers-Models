// Real values. Sources: JPL SSD approximate planetary positions (1800-2050), planetary and satellite physical
// parameters, satellite mean elements, IAU/WGCCRE rotation models. Units: Mm, ks, 1e24 kg unless noted.
import { G, Mat } from './materials.ts';
import type { Layer, ThermalSpec } from './profile.ts';
import { DEG, type Q4, type V3, add, cross, norm, qAxis, qFromBasis, qMul, qRot, v3 } from '../math.ts';

export const AU = 149597.8707; // Mm
export const DAY = 86.4; // ks
const J2000 = 2451545.0;

export type BodyKind = 'star' | 'rock' | 'ice' | 'gas' | 'blackhole' | 'comet' | 'asteroid';

export interface Spec {
  id: string;
  kind: BodyKind;
  GM: number; // km3/s2
  R: number; // mean radius, km
  Rp?: number; // polar / equatorial radius
  day: number; // sidereal rotation, hours (negative = retrograde)
  pole: [number, number]; // RA, Dec of the north pole, degrees
  W0?: number; // prime meridian at J2000, degrees
  parent?: string;
  /** a [AU or km for moons], e, i, L, long. of perihelion, node [deg], and rates per century for planets */
  el?: number[];
  rate?: number[];
  /** moons: a km, e, i deg, period days, longitude at J2000 deg, node deg, periapsis deg; plane 'eq' = planet equator */
  sat?: { a: number; e: number; i: number; L0: number; node?: number; peri?: number; plane: 'eq' | 'ecl'; rateL?: number };
  layers: Layer[];
  thermal: ThermalSpec;
}

const rocky = (core: number): Layer[] => [{ mat: Mat.Iron, to: core }, { mat: Mat.Rock, to: 1 }];
const icy = (core: number): Layer[] => [{ mat: Mat.Rock, to: core }, { mat: Mat.Ice, to: 1 }];
const gas: Layer[] = [{ mat: Mat.Gas, to: 1 }];

export const SPECS: Spec[] = [
  { id: 'sun', kind: 'star', GM: 132712440041.9, R: 695700, day: 609.12, pole: [286.13, 63.87], W0: 84.176, layers: gas, thermal: { surface: 5.77, mantle: 2000, core: 15000 } },
  { id: 'mercury', kind: 'rock', GM: 22031.86855, R: 2439.4, day: 1407.51, pole: [281.0103, 61.4155], W0: 329.5988,
    el: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593], rate: [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081], layers: rocky(0.82), thermal: { surface: 0.44, mantle: 1.35, core: 2.2 } },
  { id: 'venus', kind: 'rock', GM: 324858.592, R: 6051.8, day: -5832.6, pole: [272.76, 67.16], W0: 160.2,
    el: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255], rate: [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418], layers: rocky(0.53), thermal: { surface: 0.73, mantle: 1.4, core: 4.3 } },
  { id: 'earth', kind: 'rock', GM: 398600.435507, R: 6371.0084, Rp: 0.99665, day: 23.93447, pole: [0, 90], W0: 190.147,
    el: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], rate: [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0], layers: rocky(0.546), thermal: { surface: 0.29, mantle: 1.4, core: 4.6 } },
  { id: 'moon', kind: 'rock', GM: 4902.800118, R: 1737.4, day: 655.72, pole: [269.9949, 66.5392], parent: 'earth',
    sat: { a: 384400, e: 0.0554, i: 5.16, L0: 218.3164477, node: 125.0445479, peri: 83.3532465, plane: 'ecl', rateL: 13.17639648 }, layers: rocky(0.2), thermal: { surface: 0.25, mantle: 1.1, core: 1.6 } },
  { id: 'mars', kind: 'rock', GM: 42828.375816, R: 3389.5, Rp: 0.99411, day: 24.6229, pole: [317.68143, 52.8865], W0: 176.63,
    el: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], rate: [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343], layers: rocky(0.52), thermal: { surface: 0.21, mantle: 1.3, core: 2.4 } },
  { id: 'jupiter', kind: 'gas', GM: 126686531.9, R: 69911, Rp: 0.93513, day: 9.925, pole: [268.056595, 64.495303], W0: 284.95,
    el: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], rate: [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106], layers: gas, thermal: { surface: 0.165, mantle: 1.2, core: 18 } },
  { id: 'io', kind: 'rock', GM: 5959.9155, R: 1821.49, day: 42.459, pole: [268.05, 64.5], parent: 'jupiter', sat: { a: 421800, e: 0.0041, i: 0.036, L0: 106.07719, plane: 'eq', rateL: 203.48895579 }, layers: rocky(0.5), thermal: { surface: 0.13, mantle: 1.45, core: 2.0 } },
  { id: 'europa', kind: 'ice', GM: 3202.7121, R: 1560.8, day: 85.228, pole: [268.08, 64.51], parent: 'jupiter', sat: { a: 671100, e: 0.0094, i: 0.466, L0: 175.73161, plane: 'eq', rateL: 101.374724735 }, layers: [{ mat: Mat.Iron, to: 0.4 }, { mat: Mat.Rock, to: 0.92 }, { mat: Mat.Ice, to: 1 }], thermal: { surface: 0.1, mantle: 0.24, core: 1.3 } },
  { id: 'ganymede', kind: 'ice', GM: 9887.8328, R: 2631.2, day: 171.71, pole: [268.2, 64.57], parent: 'jupiter', sat: { a: 1070400, e: 0.0013, i: 0.177, L0: 120.55883, plane: 'eq', rateL: 50.317609207 }, layers: icy(0.68), thermal: { surface: 0.11, mantle: 0.24, core: 1.2 } },
  { id: 'callisto', kind: 'ice', GM: 7179.2834, R: 2410.3, day: 400.54, pole: [268.72, 64.83], parent: 'jupiter', sat: { a: 1882700, e: 0.0074, i: 0.192, L0: 84.44459, plane: 'eq', rateL: 21.571071177 }, layers: icy(0.6), thermal: { surface: 0.13, mantle: 0.22, core: 0.8 } },
  { id: 'saturn', kind: 'gas', GM: 37931206.2, R: 58232, Rp: 0.90204, day: 10.656, pole: [40.589, 83.537], W0: 38.9,
    el: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], rate: [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794], layers: gas, thermal: { surface: 0.134, mantle: 1.0, core: 11 } },
  { id: 'enceladus', kind: 'ice', GM: 7.2104, R: 252.1, day: 32.885, pole: [40.66, 83.52], parent: 'saturn', sat: { a: 238040, e: 0.0047, i: 0.009, L0: 199.7, plane: 'eq', rateL: 262.7318996 }, layers: icy(0.72), thermal: { surface: 0.075, mantle: 0.2, core: 0.45 } },
  { id: 'titan', kind: 'ice', GM: 8978.1371, R: 2574.7, day: 382.69, pole: [39.4827, 83.4279], parent: 'saturn', sat: { a: 1221870, e: 0.0288, i: 0.31, L0: 261.6, plane: 'eq', rateL: 22.5769768 }, layers: icy(0.79), thermal: { surface: 0.094, mantle: 0.23, core: 0.9 } },
  { id: 'uranus', kind: 'gas', GM: 5793951.256, R: 25362, Rp: 0.97707, day: -17.24, pole: [257.311, -15.175], W0: 203.81,
    el: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503], rate: [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589], layers: gas, thermal: { surface: 0.076, mantle: 0.7, core: 5 } },
  { id: 'neptune', kind: 'gas', GM: 6835099.97, R: 24622, Rp: 0.98292, day: 16.11, pole: [299.36, 43.46], W0: 249.978,
    el: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], rate: [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664], layers: gas, thermal: { surface: 0.072, mantle: 0.7, core: 5.4 } },
  { id: 'triton', kind: 'ice', GM: 1428.495, R: 1352.6, day: 141.05, pole: [299.36, 41.17], parent: 'neptune', sat: { a: 354759, e: 0.00002, i: 156.87, L0: 296.5, node: 177.6, plane: 'eq', rateL: 61.2572637 }, layers: icy(0.75), thermal: { surface: 0.038, mantle: 0.18, core: 0.7 } },
  { id: 'pluto', kind: 'ice', GM: 869.3, R: 1188.3, day: 153.2935, pole: [132.993, -6.163], W0: 302.695,
    el: [39.48211675, 0.2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684], rate: [-0.00031596, 0.0000517, 0.00004818, 145.20780515, -0.04062942, -0.01183482], layers: icy(0.72), thermal: { surface: 0.044, mantle: 0.18, core: 0.7 } },
  { id: 'charon', kind: 'ice', GM: 106.1, R: 606, day: 153.2935, pole: [132.993, -6.163], parent: 'pluto', sat: { a: 19595.76, e: 0.0002, i: 0.08, L0: 122.7, plane: 'eq', rateL: 56.3625225 }, layers: icy(0.66), thermal: { surface: 0.053, mantle: 0.15, core: 0.4 } },
  { id: 'ceres', kind: 'asteroid', GM: 62.6288, R: 469.7, Rp: 0.924, day: 9.07417, pole: [291.418, 66.764], el: [2.7675, 0.0758, 10.594, 0, 153.902, 80.305], layers: icy(0.8), thermal: { surface: 0.168, mantle: 0.21, core: 0.3 } },
  { id: 'vesta', kind: 'asteroid', GM: 17.2882, R: 261.4, day: 5.34213, pole: [309.031, 42.235], el: [2.3615, 0.0887, 7.14, 0, 254.54, 103.81], layers: rocky(0.42), thermal: { surface: 0.17, mantle: 0.3, core: 0.5 } },
  { id: 'pallas', kind: 'asteroid', GM: 13.6659, R: 256, day: 7.81322, pole: [33, -3], el: [2.7724, 0.2299, 34.83, 0, 123.13, 173.08], layers: rocky(0.2), thermal: { surface: 0.164, mantle: 0.25, core: 0.35 } },
  { id: 'hygiea', kind: 'asteroid', GM: 5.56, R: 216.5, day: 13.8256, pole: [319, -46], el: [3.1415, 0.1125, 3.8316, 0, 235.52, 283.2], layers: rocky(0.2), thermal: { surface: 0.164, mantle: 0.23, core: 0.3 } },
  { id: 'encke', kind: 'comet', GM: 2.1e-6, R: 2.4, day: 11.08, pole: [205, 2], el: [2.2168, 0.8483, 11.76, 0, 161.11, 334.57], layers: [{ mat: Mat.Ice, to: 1 }], thermal: { surface: 0.2, mantle: 0.15, core: 0.12 } },
];
export const SPEC = new Map(SPECS.map((s) => [s.id, s]));

/** Mean anomaly in degrees at a reference date, for bodies whose table has no mean longitude. */
const MEAN_ANOMALY: Record<string, { jd: number; M: number; n: number }> = {
  ceres: { jd: 2460200.5, M: 60.08, n: 0.214 }, vesta: { jd: 2460200.5, M: 169.35, n: 0.27157 },
  pallas: { jd: 2460200.5, M: 40.6, n: 0.21351 }, hygiea: { jd: 2460200.5, M: 152.2, n: 0.17702 },
  encke: { jd: 2461446.1, M: 0, n: 0.29862 }, // perihelion 2027 Feb 9.6
};

const OBLIQ = 23.4392911 * DEG;
export function poleToEcliptic(ra: number, dec: number): V3 {
  const a = ra * DEG, d = dec * DEG, x = Math.cos(d) * Math.cos(a), y = Math.cos(d) * Math.sin(a), z = Math.sin(d);
  return [x, y * Math.cos(OBLIQ) + z * Math.sin(OBLIQ), -y * Math.sin(OBLIQ) + z * Math.cos(OBLIQ)];
}
/** Body axes at zero rotation: z = north pole, x = ascending node of the equator on the J2000 equator. */
export function poleFrame(pole: [number, number]): Q4 {
  const z = poleToEcliptic(pole[0], pole[1]);
  const north = poleToEcliptic(0, 90);
  let x = cross(north, z);
  x = Math.hypot(...x) < 1e-6 ? poleToEcliptic(0, 0) : norm(x);
  return qFromBasis(x, cross(z, x), z);
}

export function kepler(M: number, e: number): number {
  let E = e < 0.8 ? M : Math.PI * Math.sign(M || 1);
  for (let k = 0; k < 40; k++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-13) break; }
  return E;
}
/** Position and velocity from classical elements (angles in degrees, a in Mm, mu in Mm3/ks2). */
export function elementsToState(a: number, e: number, i: number, node: number, argPeri: number, M: number, mu: number): { pos: V3; vel: V3 } {
  const m = ((M % 360) + 540) % 360 - 180, E = kepler(m * DEG, e), c = Math.cos(E), s = Math.sin(E), f = Math.sqrt(1 - e * e);
  const n = Math.sqrt(mu / (a * a * a)), x = a * (c - e), y = a * f * s, k = (n * a) / (1 - e * c), vx = -k * s, vy = k * f * c;
  const w = argPeri * DEG, O = node * DEG, I = i * DEG;
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I), sI = Math.sin(I);
  const P: V3 = [cO * cw - sO * sw * cI, sO * cw + cO * sw * cI, sw * sI], Q: V3 = [-cO * sw - sO * cw * cI, -sO * sw + cO * cw * cI, cw * sI];
  return { pos: [P[0] * x + Q[0] * y, P[1] * x + Q[1] * y, P[2] * x + Q[2] * y], vel: [P[0] * vx + Q[0] * vy, P[1] * vx + Q[1] * vy, P[2] * vx + Q[2] * vy] };
}

export interface InitialBody { spec: Spec; mass: number; radius: number; pos: V3; vel: V3; q: Q4; omega: V3 }

/** The whole system at a Julian date, in the barycentric frame. */
export function solarSystemAt(jd: number): InitialBody[] {
  const T = (jd - J2000) / 36525, d = jd - J2000, muSun = 132712440041.9 * 1e-3;
  const state = new Map<string, { pos: V3; vel: V3 }>([['sun', { pos: v3(), vel: v3() }]]);
  const systemGM = (id: string) => (SPEC.get(id)!.GM + SPECS.filter((s) => s.parent === id).reduce((a, s) => a + s.GM, 0)) * 1e-3;
  for (const s of SPECS) {
    if (!s.el) continue;
    const r = s.rate ?? [0, 0, 0, 0, 0, 0], [a, e, i, L, peri, node] = s.el.map((x, k) => x + r[k] * T);
    const ma = MEAN_ANOMALY[s.id], M = ma ? ma.M + ma.n * (jd - ma.jd) : L - peri;
    state.set(s.id, elementsToState(a * AU, e, i, node, peri - node, M, muSun + systemGM(s.id)));
  }
  // moons: relative to their planet; the planet is shifted so the system barycentre follows the tabulated orbit
  for (const p of SPECS.filter((s) => !s.parent && s.el)) {
    const moons = SPECS.filter((s) => s.parent === p.id);
    if (!moons.length) continue;
    const base = state.get(p.id)!, tot = systemGM(p.id);
    let shiftP = v3(), shiftV = v3();
    const rel = new Map<string, { pos: V3; vel: V3 }>();
    for (const m of moons) {
      const o = m.sat!, node = (o.node ?? 0) + (m.id === 'moon' ? -1934.1362891 * T : 0), peri = (o.peri ?? 0) + (m.id === 'moon' ? 4069.0137287 * T : 0);
      const t0 = ['io', 'europa', 'ganymede', 'callisto'].includes(m.id) ? jd - 2443000.5 : d;
      const L = o.L0 + o.rateL! * t0, mu = (p.GM + m.GM) * 1e-3;
      const st = elementsToState(o.a * 1e-3, o.e, o.i, node, peri - node, L - peri, mu);
      if (o.plane === 'eq') { const q = poleFrame(p.pole); st.pos = qRot(q, st.pos); st.vel = qRot(q, st.vel); }
      rel.set(m.id, st);
      const f = (m.GM * 1e-3) / tot;
      shiftP = add(shiftP, [st.pos[0] * f, st.pos[1] * f, st.pos[2] * f]); shiftV = add(shiftV, [st.vel[0] * f, st.vel[1] * f, st.vel[2] * f]);
    }
    const P: V3 = [base.pos[0] - shiftP[0], base.pos[1] - shiftP[1], base.pos[2] - shiftP[2]], V: V3 = [base.vel[0] - shiftV[0], base.vel[1] - shiftV[1], base.vel[2] - shiftV[2]];
    state.set(p.id, { pos: P, vel: V });
    for (const [id, st] of rel) state.set(id, { pos: add(P, st.pos), vel: add(V, st.vel) });
  }
  const out: InitialBody[] = [];
  for (const s of SPECS) {
    const st = state.get(s.id)!, mass = (s.GM * 1e-3) / G, radius = s.R * 1e-3;
    const frame = poleFrame(s.pole), axis = qRot(frame, [0, 0, 1]), rate = (2 * Math.PI) / (s.day * 3.6);
    let q: Q4;
    if (s.parent && s.id !== 'charon' || s.id === 'charon') {
      // tidally locked: prime meridian towards the planet
      const par = state.get(s.parent!)!, to = norm([par.pos[0] - st.pos[0], par.pos[1] - st.pos[1], par.pos[2] - st.pos[2]]);
      const rv: V3 = [st.vel[0] - par.vel[0], st.vel[1] - par.vel[1], st.vel[2] - par.vel[2]], n = norm(cross([-to[0], -to[1], -to[2]], rv));
      const y = norm(cross(n, to));
      q = qFromBasis(to, y, n);
      const w = Math.sqrt((G * (mass + (SPEC.get(s.parent!)!.GM * 1e-3) / G)) / Math.pow(s.sat!.a * 1e-3, 3));
      out.push({ spec: s, mass, radius, pos: st.pos, vel: st.vel, q, omega: [n[0] * w, n[1] * w, n[2] * w] });
      continue;
    }
    const W = ((s.W0 ?? 0) * DEG + rate * d * DAY) % (2 * Math.PI);
    q = qMul(frame, qAxis([0, 0, 1], W));
    out.push({ spec: s, mass, radius, pos: st.pos, vel: st.vel, q, omega: [axis[0] * rate, axis[1] * rate, axis[2] * rate] });
  }
  // barycentric frame
  let M = 0; const c = v3(), v = v3();
  for (const b of out) { M += b.mass; for (let k = 0; k < 3; k++) { c[k] += b.mass * b.pos[k]; v[k] += b.mass * b.vel[k]; } }
  for (const b of out) for (let k = 0; k < 3; k++) { b.pos[k] -= c[k] / M; b.vel[k] -= v[k] / M; }
  return out;
}
