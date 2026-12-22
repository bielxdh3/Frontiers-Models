// Physical data of the two cars. The renderer reads geometry (track, wheelbase, radius) from here as well,
// so the visible wheels can never disagree with the simulated ones.
export interface CarSpec {
  id: 'coupe' | 'hatch'; name: string; mass: number; inertia: [number, number, number]; // pitch, yaw, roll
  comH: number; wheelbase: number; frontShare: number; trackF: number; trackR: number; rF: number; rR: number; wF: number; wR: number;
  kF: number; kR: number; dampBump: number; dampRebound: number; arbF: number; arbR: number; bump: number; droop: number;
  mu: number; peakF: number; peakR: number; brake: number; brakeBias: number; driveRear: number;
  gears: number[]; final: number; idle: number; redline: number; torque: [number, number][]; shift: number; drag: number; down: number;
  half: [number, number, number]; // collision half extents: x, y, z
  zOff: number; // centre of the collision box relative to the centre of mass, + = rearwards
  /** tailpipes: distances from the centre line, height above the ground, start and length along z; the model and the nitro flames both use them */
  pipes: { x: number[]; y: number; z: number; len: number };
  stats: { speed: number; accel: number; handling: number; drift: number };
}
export const SPECS: Record<'coupe' | 'hatch', CarSpec> = {
  coupe: { id: 'coupe', name: 'Vento GT', mass: 1320, inertia: [1950, 2150, 560], comH: 0.47, wheelbase: 2.66, frontShare: 0.49, trackF: 1.62, trackR: 1.60, rF: 0.338, rR: 0.346, wF: 0.255, wR: 0.295,
    kF: 45000, kR: 47000, dampBump: 4000, dampRebound: 5200, arbF: 11500, arbR: 8000, bump: 0.072, droop: 0.085, mu: 1.56, peakF: 0.118, peakR: 0.122, brake: 18600, brakeBias: 0.60, driveRear: 1,
    gears: [3.35, 2.28, 1.70, 1.33, 1.08, 0.90], final: 3.72, idle: 1000, redline: 7800, torque: [[1000, 160], [2000, 212], [3000, 256], [4000, 284], [5000, 294], [6000, 288], [7000, 264], [7800, 226]], shift: 0.16, drag: 1.17, down: 0.62,
    half: [0.95, 0.60, 2.26], zOff: 0.02, pipes: { x: [0.505, 0.610], y: 0.262, z: 2.215, len: 0.110 }, stats: { speed: 0.9, accel: 0.8, handling: 0.78, drift: 0.88 } },
  hatch: { id: 'hatch', name: 'Rana RS', mass: 1245, inertia: [1620, 1800, 520], comH: 0.50, wheelbase: 2.56, frontShare: 0.55, trackF: 1.61, trackR: 1.60, rF: 0.332, rR: 0.332, wF: 0.255, wR: 0.255,
    kF: 47000, kR: 42000, dampBump: 3900, dampRebound: 5000, arbF: 9500, arbR: 10500, bump: 0.075, droop: 0.09, mu: 1.58, peakF: 0.115, peakR: 0.118, brake: 18000, brakeBias: 0.62, driveRear: 0.55,
    gears: [3.50, 2.36, 1.74, 1.36, 1.09, 0.90], final: 3.78, idle: 900, redline: 7400, torque: [[1000, 146], [2000, 226], [2800, 282], [4000, 292], [5000, 282], [6000, 256], [7000, 216], [7400, 192]], shift: 0.13, drag: 1.17, down: 0.55,
    half: [0.95, 0.68, 2.06], zOff: 0.06, pipes: { x: [0.415, 0.520], y: 0.275, z: 1.955, len: 0.100 }, stats: { speed: 0.82, accel: 0.9, handling: 0.9, drift: 0.7 } },
};
export function torqueAt(spec: CarSpec, rpm: number) { const T = spec.torque; if (rpm <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (rpm <= T[i][0]) { const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (rpm - a[0]) / (b[0] - a[0]); } return T[T.length - 1][1]; }
