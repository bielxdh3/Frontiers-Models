export const G = 6.6743e-20; // km^3 kg^-1 s^-2
export const AU = 149597870.7;
export const DAY = 86400;

export type BodyKind = "star" | "rocky" | "ice" | "gas" | "haze" | "comet" | "asteroid" | "blackhole" | "antimatter";
export type Material = "rock" | "iron" | "ice" | "lava" | "gas";

export interface CatalogBody {
  id: string;
  kind: BodyKind;
  parent?: string;
  radius: number; // km
  mass: number; // kg
  tilt: number; // deg
  spinHours: number;
  orbitAU?: number;
  orbitKm?: number;
  periodDays: number;
  ecc: number;
  inc: number;
  phase: number;
  map: string;
  normal?: string;
  atmosphere?: [number, number, number];
  clouds?: boolean;
  night?: boolean;
  rings?: boolean;
  selectable: boolean;
}

export const CATALOG: CatalogBody[] = [
  { id: "sun", kind: "star", radius: 696340, mass: 1.9885e30, tilt: 7.25, spinHours: 609.12, periodDays: 0, ecc: 0, inc: 0, phase: 0, map: "sun_visible.jpg", selectable: true },
  { id: "mercury", kind: "rocky", parent: "sun", radius: 2439.7, mass: 3.3011e23, tilt: 0.03, spinHours: 1407.6, orbitAU: 0.387, periodDays: 87.969, ecc: 0.2056, inc: 7.0, phase: 0.4, map: "mercury.jpg", normal: "mercury_normal.jpg", selectable: true },
  { id: "venus", kind: "haze", parent: "sun", radius: 6051.8, mass: 4.8675e24, tilt: 177.4, spinHours: -5832.5, orbitAU: 0.723, periodDays: 224.701, ecc: 0.0068, inc: 3.39, phase: 1.7, map: "venus.jpg", atmosphere: [0.92, 0.82, 0.55], selectable: true },
  { id: "earth", kind: "rocky", parent: "sun", radius: 6371, mass: 5.9724e24, tilt: 23.44, spinHours: 23.934, orbitAU: 1.0, periodDays: 365.256, ecc: 0.0167, inc: 0.0, phase: 2.2, map: "earth_day.jpg", normal: "earth_normal.jpg", atmosphere: [0.35, 0.55, 1.0], clouds: true, night: true, selectable: true },
  { id: "moon", kind: "rocky", parent: "earth", radius: 1737.4, mass: 7.342e22, tilt: 6.68, spinHours: 655.7, orbitKm: 384400, periodDays: 27.322, ecc: 0.0549, inc: 5.14, phase: 0.8, map: "moon.jpg", normal: "moon_normal.jpg", selectable: true },
  { id: "mars", kind: "rocky", parent: "sun", radius: 3389.5, mass: 6.4171e23, tilt: 25.19, spinHours: 24.623, orbitAU: 1.524, periodDays: 686.98, ecc: 0.0934, inc: 1.85, phase: 3.4, map: "mars.jpg", normal: "mars_normal.jpg", atmosphere: [0.85, 0.45, 0.28], selectable: true },
  { id: "jupiter", kind: "gas", parent: "sun", radius: 69911, mass: 1.8982e27, tilt: 3.13, spinHours: 9.925, orbitAU: 5.203, periodDays: 4332.59, ecc: 0.0489, inc: 1.3, phase: 0.9, map: "jupiter.jpg", selectable: true },
  { id: "io", kind: "rocky", parent: "jupiter", radius: 1821.6, mass: 8.932e22, tilt: 0, spinHours: 42.46, orbitKm: 421700, periodDays: 1.769, ecc: 0.004, inc: 0.04, phase: 0.2, map: "io.jpg", normal: "io_normal.jpg", selectable: true },
  { id: "europa", kind: "ice", parent: "jupiter", radius: 1560.8, mass: 4.8e22, tilt: 0.1, spinHours: 85.23, orbitKm: 671034, periodDays: 3.551, ecc: 0.009, inc: 0.47, phase: 1.4, map: "europa.jpg", normal: "europa_normal.jpg", selectable: true },
  { id: "ganymede", kind: "ice", parent: "jupiter", radius: 2634.1, mass: 1.4819e23, tilt: 0.2, spinHours: 171.7, orbitKm: 1070412, periodDays: 7.155, ecc: 0.001, inc: 0.2, phase: 2.5, map: "ganymede.jpg", selectable: true },
  { id: "callisto", kind: "ice", parent: "jupiter", radius: 2410.3, mass: 1.0759e23, tilt: 0, spinHours: 400.5, orbitKm: 1882709, periodDays: 16.689, ecc: 0.007, inc: 0.19, phase: 4.1, map: "callisto.jpg", selectable: true },
  { id: "saturn", kind: "gas", parent: "sun", radius: 58232, mass: 5.6834e26, tilt: 26.73, spinHours: 10.656, orbitAU: 9.537, periodDays: 10759.22, ecc: 0.0565, inc: 2.49, phase: 5.0, map: "saturn.jpg", rings: true, selectable: true },
  { id: "enceladus", kind: "ice", parent: "saturn", radius: 252.1, mass: 1.08e20, tilt: 0, spinHours: 32.88, orbitKm: 238020, periodDays: 1.370, ecc: 0.0047, inc: 0.02, phase: 0.6, map: "enceladus.jpg", selectable: true },
  { id: "titan", kind: "haze", parent: "saturn", radius: 2574.7, mass: 1.3452e23, tilt: 0, spinHours: 382.7, orbitKm: 1221870, periodDays: 15.945, ecc: 0.0288, inc: 0.35, phase: 2.8, map: "titan.jpg", atmosphere: [0.85, 0.62, 0.28], selectable: true },
  { id: "uranus", kind: "gas", parent: "sun", radius: 25362, mass: 8.681e25, tilt: 97.77, spinHours: -17.24, orbitAU: 19.191, periodDays: 30688.5, ecc: 0.047, inc: 0.77, phase: 1.1, map: "uranus.jpg", atmosphere: [0.55, 0.82, 0.84], selectable: true },
  { id: "neptune", kind: "gas", parent: "sun", radius: 24622, mass: 1.02413e26, tilt: 28.32, spinHours: 16.11, orbitAU: 30.07, periodDays: 60182, ecc: 0.009, inc: 1.77, phase: 4.4, map: "neptune.jpg", atmosphere: [0.35, 0.5, 0.85], selectable: true },
  { id: "triton", kind: "ice", parent: "neptune", radius: 1353.4, mass: 2.14e22, tilt: 0, spinHours: -141.0, orbitKm: 354759, periodDays: 5.877, ecc: 0.000, inc: 157, phase: 1.9, map: "triton.jpg", selectable: true },
  { id: "pluto", kind: "ice", parent: "sun", radius: 1188.3, mass: 1.303e22, tilt: 122.5, spinHours: -153.3, orbitAU: 39.48, periodDays: 90560, ecc: 0.249, inc: 17.16, phase: 2.0, map: "pluto.jpg", selectable: true },
  { id: "charon", kind: "ice", parent: "pluto", radius: 606, mass: 1.586e21, tilt: 0, spinHours: 153.3, orbitKm: 19591, periodDays: 6.387, ecc: 0.0002, inc: 0.08, phase: 0.3, map: "charon.jpg", selectable: true },
  { id: "vesta", kind: "asteroid", parent: "sun", radius: 262.7, mass: 2.59e20, tilt: 29, spinHours: 5.342, orbitAU: 2.362, periodDays: 1325.4, ecc: 0.089, inc: 7.14, phase: 5.5, map: "vesta.jpg", normal: "vesta_normal.jpg", selectable: true },
  { id: "comet", kind: "comet", parent: "sun", radius: 5, mass: 2.2e14, tilt: 0, spinHours: 12, orbitAU: 3.2, periodDays: 2400, ecc: 0.82, inc: 18, phase: 0.15, map: "vesta.jpg", selectable: true },
];

export const BELT_IDS = ["vesta", "ceres", "pallas", "hygiea"];

export function catalogById(id: string): CatalogBody | undefined {
  return CATALOG.find((b) => b.id === id);
}

export function particleBudget(radiusKm: number, kind: BodyKind): number {
  if (kind === "star" || kind === "blackhole") return 0;
  const spacing = kind === "gas" ? 980 : 310;
  const n = Math.round(((radiusKm / spacing) ** 3) * 1.35);
  if (kind === "gas") return Math.max(1600, Math.min(4200, n));
  return Math.max(900, Math.min(7800, n));
}
