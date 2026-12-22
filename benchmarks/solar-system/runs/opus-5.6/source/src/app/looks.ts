// How each catalogue body is drawn and photographed: maps, relief, air, and the best place to stand.
import type { V3 } from '../math.ts';
import { DEG, dot, len, mul, norm } from '../math.ts';
import type { Body } from './world.ts';

export interface Look {
  look: number; // surface shader branch
  tex: string;
  relief: number; air: number; airScale: number; night: number; lump: number; flag: number;
  tint: [number, number, number, number];
  /** arrival: angle Sun-body-camera, height above the equator, distance in radii */
  phase: number; elev: number; dist: number;
  /** which side of the equator to stand on */
  pole: (b: Body, sun: V3) => number;
  /** preferred side of the body, in its own axes */
  face?: V3;
  /** 1: the view's up follows the body's pole, 0: ecliptic north */
  upright: number;
  /** typical brightness, for the exposure meter */
  bright: number;
  /** where the body sits in the frame on arrival, in half-screens right and up of the centre */
  shift?: [number, number];
  /** lowest camera height in radii: where the maps still look sharp */
  minAlt: number;
}
const base: Look = { look: 10, tex: 'none', relief: 1, air: 0, airScale: 1, night: 0, lump: 0, flag: 0, tint: [1, 1, 0.45, 0], phase: 62, elev: 12, dist: 4.7, pole: () => 1, upright: 1, minAlt: 0.09, bright: 0.42 };
const lonLat = (lon: number, lat: number): V3 => [Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG)];
const litPole = (b: Body, sun: V3) => { const w = len(b.omega); return w && dot(mul(b.omega, 1 / w), sun) * (b.omega[2] < 0 ? -1 : 1) < 0 ? -1 : 1; };

const L = (o: Partial<Look>): Look => ({ ...base, ...o });
export const LOOKS: Record<string, Look> = {
  sun: L({ look: 100, phase: 0, elev: 10, dist: 4.3, upright: 0.6, minAlt: 0.32 }),
  mercury: L({ look: 0, tex: 'mercury', relief: 1.7, tint: [1, 1, 0.5, 0], phase: 66 }),
  venus: L({ bright: 0.8, look: 4, tex: 'venus', air: 3, phase: 58, elev: 8, minAlt: 0.12 }),
  earth: L({ look: 1, tex: 'earth', relief: 2.4, air: 1, night: 1, phase: 66, elev: 14, dist: 4.5, minAlt: 0.10 }),
  moon: L({ look: 0, tex: 'moon', relief: 1.6, tint: [1, 1, 0.55, 0], phase: 64, minAlt: 0.07 }),
  mars: L({ look: 0, tex: 'mars', relief: 2.3, air: 2, tint: [0.30, 0.42, 0.22, 0], flag: 1, phase: 70, elev: 4, face: lonLat(-62, -8), minAlt: 0.045 }),
  jupiter: L({ bright: 0.6, look: 2, tex: 'jupiter', air: 6, phase: 60, elev: 5, dist: 4.6, minAlt: 0.10 }),
  io: L({ look: 8, tex: 'io', tint: [0.8, 0.9, 0.15, 0], phase: 72, elev: 6 }),
  europa: L({ bright: 0.78, look: 8, tex: 'europa', tint: [0.75, 0.8, 0.2, 0], phase: 66 }),
  ganymede: L({ look: 8, tex: 'ganymede', tint: [0.8, 1, 0.9, 0], phase: 64 }),
  callisto: L({ bright: 0.3, look: 8, tex: 'callisto', tint: [0.8, 1, 1.4, 0], phase: 64 }),
  saturn: L({ bright: 0.62, look: 3, tex: 'saturn', air: 6, phase: 48, elev: 17, dist: 6.3, pole: litPole, upright: 0.86, minAlt: 0.12 }),
  titan: L({ bright: 0.5, look: 5, tex: 'none', air: 4, phase: 66, elev: 6, dist: 5.0, minAlt: 0.2 }),
  enceladus: L({ bright: 0.95, look: 8, tex: 'enceladus', tint: [0.42, 0.8, 0.35, 0], phase: 112, elev: 7, pole: () => -1, dist: 5.4, shift: [0, 0.20] }),
  uranus: L({ bright: 0.62, look: 6, tex: 'none', air: 7, phase: 56, elev: 8, upright: 0, minAlt: 0.12 }),
  neptune: L({ look: 7, tex: 'neptune', air: 7, phase: 60, elev: 8, minAlt: 0.12 }),
  triton: L({ bright: 0.58, look: 8, tex: 'triton', air: 8, tint: [0.9, 1, 0.3, 0], phase: 62, elev: 22, pole: () => -1 }),
  pluto: L({ bright: 0.55, look: 8, tex: 'pluto', air: 5, tint: [0.9, 1, 0.6, 0], phase: 58, elev: 12, face: lonLat(178, 20) }),
  charon: L({ bright: 0.45, look: 8, tex: 'charon', tint: [0.9, 1, 0.8, 0], phase: 60, elev: 26, face: lonLat(150, 15) }),
  ceres: L({ bright: 0.18, look: 9, tex: 'ceres', relief: 1.6, flag: 2, tint: [0.115, 0.108, 0.10, 3], phase: 62, dist: 4.8 }),
  vesta: L({ bright: 0.4, look: 0, tex: 'vesta', relief: 0.5, lump: 1, flag: 3, tint: [1.2, 1.1, 0.5, 5], phase: 66, dist: 5.0 }),
  pallas: L({ bright: 0.22, look: 9, tex: 'none', lump: 0.20, tint: [0.19, 0.19, 0.20, 11], phase: 66, dist: 5.0 }),
  hygiea: L({ bright: 0.15, look: 9, tex: 'none', lump: 0.10, tint: [0.095, 0.09, 0.085, 17], phase: 66, dist: 5.0 }),
  encke: L({ bright: 0.12, look: 9, tex: 'none', lump: 0.42, tint: [0.075, 0.07, 0.066, 23], phase: 84, elev: 14, upright: 0, dist: 13, shift: [0.36, -0.06], minAlt: 0.3 }),
};
LOOKS.theia = { ...LOOKS.mars, air: 0, flag: 0 };
const GENERIC: Record<string, Look> = { asteroid: L({ look: 9, lump: 0.34, tint: [0.16, 0.145, 0.13, 1] }), star: LOOKS.sun, blackhole: L({ look: 101, dist: 14, minAlt: 1.2 }) };
export function looksOf(b: Body): Look {
  const l = LOOKS[b.id] ?? GENERIC[b.kind] ?? base;
  return b.material === null || b.kind === 'star' ? l : { ...l, look: 10, tex: 'none', air: b.material === 3 ? 6 : 0, night: 0, flag: 0, lump: l.lump > 0.5 ? 0.12 : l.lump, tint: [1, 1, 1, b.seed] };
}
void norm;
