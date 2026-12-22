// Vento GT: low front-engined coupe with a long bonnet, fastback roof and Kamm tail. All dimensions in metres.
import { SPECS } from '../physics/specs.ts';
import { BodyShop, GAP, hitX, hitY } from './builder.ts';
import { clamp01, clip, cmax, cmin, gauss, hem, mesh, offset, outline, rmax, sp, ss } from './solid.ts';
import type { Fn3, P2, Shell, V3 } from './solid.ts';
import { extrude, flipX, lathe, merge, move, tube } from './prims.ts';
import type { Geo } from './prims.ts';

import type { BodyModel, Part } from './types.ts';
const ZA = 1.33, RF = 0.338, RR = 0.346, AF = RF + 0.058, AR = RR + 0.056;

// --- upper body lines ------------------------------------------------------------------------------------
const yc = sp([[-2.24, 0.505], [-2.08, 0.592], [-1.80, 0.678], [-1.33, 0.776], [-0.90, 0.855], [-0.50, 0.912], [0, 0.936], [0.8, 0.934], [1.4, 0.922], [1.9, 0.916], [2.28, 0.930]]);
const wz = sp([[-2.24, 0.70], [-2.05, 0.815], [-1.85, 0.885], [-1.6, 0.925], [-1.33, 0.938], [-0.95, 0.920], [-0.45, 0.897], [0.15, 0.893], [0.65, 0.908], [1.05, 0.944], [1.40, 0.966], [1.75, 0.955], [2.05, 0.915], [2.30, 0.845]]);
const yl = sp([[-2.2, 0.585], [-1.6, 0.625], [-1.0, 0.655], [-0.2, 0.690], [0.6, 0.728], [1.33, 0.765], [2.0, 0.790], [2.3, 0.795]]);
const domeX = sp([[-2.1, 0.19], [-1.6, 0.30], [-1.0, 0.40], [-0.5, 0.455]]);
export const topY = (x: number, z: number) => { const xh = domeX(z), dome = z < -0.4 ? 0.014 * ss(xh + 0.105, xh - 0.045, x) * ss(-2.12, -1.85, z) : 0; return yc(z) - 0.045 * (x * x) / 0.49 + dome + 0.066 * gauss(z + 1.30, 0.60) * gauss(x - 0.735, 0.150) + 0.082 * gauss(z - 1.34, 0.62) * gauss(x - 0.790, 0.165); };
/** Flank as a distance field: shoulder and door skin meet in a crisp line, the sill catches light below a hollow. */
const fSide = (x: number, y: number, z: number) => {
  const w = wz(z), l = yl(z), d = y - l, mid = ss(-1.02, -0.72, z) * ss(1.00, 0.74, z), fl = 0.020 * ss(0.56, AF + 0.012, Math.hypot(z + ZA, y - RF)) + 0.020 * ss(0.58, AR + 0.012, Math.hypot(z - ZA, y - RR)), X = x - fl;
  const up = (X - (w - 0.20 * d - 0.85 * Math.max(0, d) ** 2)) * 0.95, lo = X - (w + 0.006 + 0.085 * d - mid * 0.030 * gauss(y - 0.475, 0.12));
  const k = y - 0.295, sk = k > 0 ? (X - (w - 0.004 - (1 - mid) * 0.05) + 2.1 * k) * 0.43 : (X - (w - 0.004 - (1 - mid) * 0.05) - 0.35 * k) * 0.94; return cmin(cmax(up, lo, 0.022), sk, 0.024);
};
const nose = (x: number, y: number) => -2.245 + 0.075 * x * x + 1.75 * Math.max(0, x - 0.40) ** 2.2 + 1.25 * Math.max(0, y - 0.47) ** 2 + 0.9 * Math.max(0, 0.27 - y) ** 1.5;
const tail = (x: number, y: number) => 2.305 - 0.055 * x * x - 1.45 * Math.max(0, x - 0.52) ** 2.2 - 0.060 * ss(0.915, 0.835, y) * ss(0.60, 0.70, y) - 0.022 * ss(0.62, 0.70, y) - 0.62 * Math.max(0, 0.37 - y);
const fBody: Fn3 = (x, y, z) => {
  const a = (y - topY(x, z)) * 0.965, b = fSide(x, y, z), nq = 3.85 * Math.max(0, x - 0.40) ** 1.2, c = (nose(x, y) - z) / Math.sqrt(1 + nq * nq + (y > 0.47 ? (2.5 * (y - 0.47)) ** 2 : 0)), tq = 3.19 * Math.max(0, x - 0.52) ** 1.2, d = (z - tail(x, y)) / Math.sqrt(1.03 + tq * tq + (y < 0.37 ? 0.38 : 0)), e = 0.150 + 0.10 * ss(1.55, 2.25, z) - y;
  let r = cmax(a, b, 0.115); r = cmax(r, c, 0.135); r = rmax(r, d, 0.016); return cmax(r, e, 0.05);
};
// --- greenhouse ------------------------------------------------------------------------------------------
const yr = sp([[-0.78, 0.850], [-0.45, 1.000], [-0.15, 1.121], [0.10, 1.206], [0.35, 1.262], [0.60, 1.276], [0.95, 1.240], [1.30, 1.160], [1.65, 1.054], [2.0, 0.940], [2.2, 0.872]]);
const wb = sp([[-0.85, 0.585], [-0.45, 0.722], [0, 0.782], [0.5, 0.790], [1.0, 0.742], [1.5, 0.610], [2.0, 0.420]]);
const crown = sp([[-0.8, 0.20], [-0.2, 0.165], [0.4, 0.115], [1.0, 0.13], [1.8, 0.19]]);
const fHouse: Fn3 = (x, y, z) => { const q = y - 0.93, a = (y - (yr(z) - crown(z) * x * x)) * 0.90, b = (x - (wb(z) - 0.50 * q - 0.42 * Math.max(0, q) ** 2)) * 0.88; return Math.max(cmax(a, b, 0.105), 0.80 - y, z - 2.10); }; // the cabin ends inside the body
export const coupeF: Fn3 = (x, y, z) => cmin(fBody(x, y, z), fHouse(x, y, z), 0.034);

// --- outlines --------------------------------------------------------------------------------------------
const symm = (P: (P2 | [number, number, number])[]) => [...P, ...P.slice().reverse().filter(p => p[0] > 1e-6).map(p => [-p[0], p[1], ...(p.length > 2 ? [p[2]] : [])] as any)];
const windshield = outline(symm([[0, -0.628], [0.52, -0.578], [0.655, -0.490, 0.05], [0.560, 0.150, 0.05], [0, 0.192]]), 0.10);
const dlo = outline([[-0.425, 0.972, 0.025], [-0.12, 1.104, 0.3], [0.20, 1.186, 0.3], [0.58, 1.211, 0.3], [0.96, 1.166, 0.12], [1.235, 1.066, 0.035], [1.130, 1.000, 0.05], [0.55, 0.985, 0.2]], 0.05);
const backlight = outline(symm([[0, 0.985], [0.505, 1.010, 0.05], [0.440, 1.715, 0.06], [0, 1.760]]), 0.08);
const hood = outline(symm([[0, -2.050], [0.40, -2.010], [0.600, -1.900, 0.10], [0.655, -1.35, 0.3], [0.705, -0.740, 0.05], [0.560, -0.655, 0.05], [0, -0.705]]), 0.12);
const door = outline([[-0.52, 0.318, 0.05], [0.47, 0.318, 0.10], [0.675, 0.56, 0.16], [0.670, 0.962, 0.03], [-0.455, 0.962, 0.05], [-0.60, 0.77, 0.12], [-0.60, 0.50, 0.12]], 0.05);
const frontCut = outline([[-2.6, 0.02], [-1.60, 0.02], [-1.685, 0.535, 0.05], [-1.90, 0.600, 0.08], [-2.06, 0.612, 0.05], [-2.6, 0.560]], 0.0);
const rearCut = outline([[1.62, 0.02], [1.690, 0.520, 0.05], [1.95, 0.600, 0.06], [2.7, 0.612], [2.7, 0.02]], 0.0);
const lampU = (x: number, z: number) => (z + 2.075) * 0.62 + (x - 0.50) * 0.785;
const lamp = outline([[0.030, -0.012, 0.012], [0.16, -0.026, 0.05], [0.46, 0.010, 0.02], [0.520, 0.050, 0.012], [0.30, 0.046, 0.08], [0.05, 0.022, 0.012]], 0.02);
const grille = outline(symm([[0, 0.212], [0.47, 0.212, 0.03], [0.585, 0.300, 0.04], [0.520, 0.425, 0.05], [0.28, 0.462, 0.08], [0, 0.468]]), 0.04);
const intake = outline([[0.665, 0.232, 0.02], [0.795, 0.262, 0.03], [0.835, 0.405, 0.02], [0.700, 0.420, 0.03]], 0.02);
const tailLamp = outline(symm([[0, 0.742], [0.70, 0.742, 0.03], [0.93, 0.752, 0.01], [0.93, 0.812, 0.01], [0.62, 0.794, 0.04], [0, 0.790]]), 0.012);
const diffuser = outline(symm([[0, 0.02], [0.735, 0.02], [0.660, 0.352, 0.05], [0, 0.360]]), 0.05);
const vent = outline([[-0.905, 0.560, 0.012], [-0.835, 0.500, 0.02], [-0.770, 0.690, 0.012], [-0.838, 0.722, 0.012]], 0.012);
const fuel = (y: number, z: number) => 0.068 - Math.hypot(z - 1.02, y - 0.835);

/** Outline in plan view (x, z) extruded upwards from y0 to y1. */
const plan = (id: string, P: P2[], y0: number, y1: number, bev = 0.003): Geo => move(extrude(id, P.map(([x, z]) => [x, -z] as P2), y0, y1, bev), 0, 0, 0, -Math.PI / 2);
const sidePlate = (id: string, P: P2[], x: number, th: number): Geo => move(extrude(id, P.map(([z, y]) => [-z, y] as P2), -th / 2, th / 2, 0.002), x, 0, 0, 0, Math.PI / 2, 0);

export function buildCoupe(h = 0.025, detail = true): BodyModel {
  const f = coupeF, S = new BodyShop(f, { x1: 1.02, y0: 0.10, y1: 1.33, z0: -2.32, z1: 2.36 }, h), add = S.add.bind(S), cut = S.cut.bind(S), recess = S.recess.bind(S); S.arch(-ZA, RF, AF); S.arch(ZA, RR, AR);
  S.glaze((x, y, z) => (y > 0.90 ? windshield(x, z) : -1), 'windshield', 0.020, 'windshield'); S.glaze((x, y, z) => Math.min(dlo(z, y), (x - 0.42) * 2), 'sideGlass', 0.014); S.glaze((x, y, z) => (y > 0.94 ? backlight(x, z) : -1), 'rearGlass', 0.022);
  // openings with depth: lamps, intakes, vents
  const lampP = recess((x, y, z) => (z < -1.45 && x > 0.4 ? lamp(lampU(x, z), y - (0.588 + 0.150 * lampU(x, z))) : -1), 'headlamp', 0.055); add('lens', offset(lampP, -0.002, 'lens')); add('lampBack', offset(lampP, -0.052, 'lampBack'));
  const lampG: Fn3 = (x, y, z) => lamp(lampU(x, z), y - (0.588 + 0.150 * lampU(x, z))); if (detail) { const ring = clip(clip(offset(lampP, -0.012), (x, y, z) => lampG(x, y, z), 0.0025, null), (x, y, z) => -lampG(x, y, z), -0.0085, null, 'drl'); add('drl', clip(ring, (x, y, z) => 0.33 - lampU(x, z) + Math.max(0, (0.60 + 0.15 * lampU(x, z) - y)) * 40, 0, null, 'drl')); }
  const gr = recess((x, y, z) => Math.min(grille(x, y), -1.95 - z), 'grille', 0.06); add('mesh', offset(gr, -0.045, 'grilleMesh')); const inn = recess((x, y, z) => Math.min(intake(x, y), -1.55 - z), 'intake', 0.05); add('mesh', offset(inn, -0.045, 'intakeMesh'));
  const tl = recess((x, y, z) => Math.min(tailLamp(x, y), z - 1.92), 'taillamp', 0.02); add('tailLens', offset(tl, -0.002, 'tailLens')); add('lampBack', offset(tl, -0.018, 'tailBack')); const tg: Fn3 = (x, y) => tailLamp(x, y); add('tail', clip(clip(offset(tl, -0.010), (x, y, z) => tg(x, y, z), 0.010, null), (x, y, z) => -tg(x, y, z), -0.0185, null, 'tailBar')); add('brake', clip(clip(offset(tl, -0.012), (x, y, z) => tg(x, y, z), 0.0205, null), x => x - 0.44, 0, null, 'brakeBar'));
  const vt = recess((x, y, z) => Math.min(vent(z, y), (x - 0.7) * 2), 'vent', 0.035); add('mesh', offset(vt, -0.03, 'ventBack'));
  const df = cut((x, y, z) => Math.min(diffuser(x, y), z - 1.9), GAP * 0.6, 'diffuser'); add('carbon', df); add('black', hem(df, 0.01));
  if (detail) { // shut lines
    const panel = S.panel.bind(S);
    panel((x, y, z) => (y > 0.45 && z < -0.6 ? hood(x, z) : -1), 'hood'); panel((x, y, z) => Math.min(door(z, y), (x - 0.64) * 2), 'door'); panel((x, y, z) => frontCut(z, y), 'frontBumper'); panel((x, y, z) => rearCut(z, y), 'rearBumper'); panel((x, y, z) => Math.min(z - 1.80, 0.635 - x, y - 0.625, 0.2), 'bootLid'); panel((x, y, z) => (x > 0.6 && z > 0.8 ? fuel(y, z) : -1), 'fuelDoor');
  }
  add('paint', S.body); S.parts.push(...extras(f, detail ? 1 : h < 0.08 ? 2.1 : 3.4).filter(p => detail || KEEP.has(p.shell.id) && !(h > 0.08 && p.shell.id === 'pipe'))); return { parts: S.parts, f, za: [-ZA, ZA], arch: [AF, AR], info: { RF, RR, cuts: [(x: number, y: number, z: number) => (y > 0.90 ? windshield(x, z) : -1), (x: number, y: number, z: number) => Math.min(dlo(z, y), (x - 0.42) * 2), (x: number, y: number, z: number) => (y > 0.94 ? backlight(x, z) : -1)] } };
}

/** Splitter, skirts, diffuser fins, exhausts, mirrors, handles, wipers, projectors: separate parts bolted to the shell. */
/** bolted-on parts that shape the silhouette; they stay at every distance, bolts, handles and badges do not */
const KEEP = new Set(['mirrorCap', 'mirrorBase', 'mirrorGlass', 'boxFlare', 'flareWall', 'flareLip', 'wing', 'endplate', 'wingStrut', 'canard', 'splitter', 'strut', 'skirt', 'skirtFin', 'fin', 'pipe']);
function extras(f: Fn3, q = 1): Part[] {
  const out: Part[] = [], both = (mat: string, g: Geo) => { out.push({ mat, shell: g }, { mat, shell: flipX(g) }); }, one = (mat: string, g: Geo) => out.push({ mat, shell: g });
  { const E: P2[] = []; for (let i = 0; i <= 16; i++) { const x = 0.905 * i / 16; E.push([x, nose(x, 0.17) - 0.052 + 0.03 * (x / 0.9) ** 4]); } const half: P2[] = [...E, [0.90, -1.76], [0.70, -1.70]]; one('carbon', plan('splitter', [...half.slice().reverse().map(p => [-p[0], p[1]] as P2), ...half.slice(1)], 0.098, 0.111)); for (const x of [0.36, 0.62]) both('carbon', sidePlate('strut', [[nose(x, 0.16) - 0.030, 0.108], [nose(x, 0.16) + 0.05, 0.108], [nose(x, 0.2) + 0.02, 0.19], [nose(x, 0.2) - 0.002, 0.19]], x, 0.006)); }
  { const O: P2[] = []; for (let i = 0; i <= 14; i++) { const z = -0.885 + 1.79 * i / 14; O.push([wz(z) - 0.010 + 0.030 * Math.sin(Math.PI * Math.min(1, i / 14 * 1.0)) ** 0.5, z]); } both('carbon', plan('skirt', [...O, [0.78, 0.905], [0.78, -0.885]], 0.106, 0.121)); both('carbon', sidePlate('skirtFin', [[0.74, 0.12], [0.905, 0.12], [0.905, 0.225], [0.86, 0.225]], wz(0.85) + 0.012, 0.007)); }
  for (const x of [0.150, 0.330]) both('carbon', sidePlate('fin', [[1.93, 0.118], [2.285, 0.150], [2.300, 0.315], [2.20, 0.285], [1.93, 0.170]], x, 0.009));
  for (const x of SPECS.coupe.pipes.x) { const { y, z } = SPECS.coupe.pipes, p = (prof: P2[], flip = false) => move(lathe('pipe', prof, 32, { flip, crease: 0.8 }), x, y, z, 0, -Math.PI / 2, 0); both('chrome', p([[-0.02, 0.047], [0.105, 0.047], [0.110, 0.044], [0.108, 0.040]])); both('burnt', p([[-0.02, 0.030], [0.07, 0.036], [0.108, 0.040]], true)); both('exhaust', p([[-0.018, 0.034], [-0.018, 0.0]])); }
  { // mirrors: teardrop housing on a slim blade, flat glass facing back
    const c: V3 = [0.985, 0.992, -0.405], shellF: Fn3 = (x, y, z) => { const a = (x - c[0]) / 0.112, b = (y - c[1] + 0.012 * (x - c[0]) / 0.11) / 0.060, d = (z - c[2]) / (z < c[2] ? 0.098 : 0.16), q = (Math.abs(a) ** 2.7 + Math.abs(b) ** 2.5 + Math.abs(d) ** 2.2) ** (1 / 2.4) - 1, e = q * 0.058; return rmax(e, z - (c[2] + 0.062), 0.007); }, arm: Fn3 = (x, y, z) => { const t = clamp01((x - 0.775) / 0.16), py = 0.915 + 0.052 * t, pz = -0.415 + 0.02 * t; return Math.max(Math.hypot((y - py) / 0.34, z - pz) - 0.034, 0.775 - x, x - 0.96) * 0.5; };
    let m = mesh((x, y, z) => cmin(shellF(x, y, z), arm(x, y, z), 0.014), { x1: 1.13, y0: 0.86, y1: 1.08, z0: -0.53, z1: -0.31 }, 0.0098 * q, 'mirror'); both('mirrorGlass', move(extrude('mirrorGlass', Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, u = Math.cos(a), v = Math.sin(a); return [Math.sign(u) * Math.abs(u) ** 0.78 * 0.094, Math.sign(v) * Math.abs(v) ** 0.78 * 0.045] as P2; }), 0, 0.002, 0.0006), c[0], c[1] - 0.002, c[2] + 0.0618)); const top = clip(m, (_x, y) => y - 0.978, 0, null, 'mirrorCap'), low = clip(m, (_x, y) => 0.978 - y, 0, null, 'mirrorBase'); for (const [mat, sh] of [['paint', top], ['black', low]] as [string, Shell][]) both(mat, sh); }
  { const P: V3[] = [], n = 12; for (let i = 0; i <= n; i++) { const z = 0.405 + 0.185 * i / n, y = 0.822 + 0.012 * i / n, e = Math.sin(Math.PI * i / n) ** 0.35; P.push([hitX(f, y, z) - 0.004 + 0.012 * e, y, z]); } both('handle', tube('handle', P, 0.0105, 10, { flat: 0.55, caps: true })); }
  for (const [x0, x1, l] of [[-0.44, 0.05, 1], [0.09, 0.45, 1]]) { const P: V3[] = []; for (let i = 0; i <= 14; i++) { const t = i / 14, x = x0 + (x1 - x0) * t, z = -0.602 + 0.055 * t * l + 0.13 * Math.abs(x) ** 3 * 0.5; P.push([x, hitY(f, Math.abs(x), z) + 0.010, z]); } one('rubber', tube('wiper', P, 0.0048, 6, { caps: true })); }
  { // projector units sit behind the lens, found on the lamp surface itself
    for (const u of [0.135, 0.285]) { let best = 9, q: V3 = [0, 0, 0]; for (let z = -2.12; z < -1.5; z += 0.012) for (let x = 0.45; x < 0.93; x += 0.012) { if (Math.abs(lampU(x, z) - u) > 0.012) continue; const y = hitY(f, x, z), d = Math.abs(y - (0.590 + 0.15 * u)); if (d < best) { best = d; q = [x, y, z]; } } const r = u < 0.2 ? 0.021 : 0.024, at = (prof: P2[], flip = false) => move(lathe('proj', prof, 28, { flip, crease: 0.8 }), q[0] - 0.006, q[1] - 0.020, q[2] + 0.030, 0, Math.PI / 2, 0); both('chrome', at([[-0.01, r + 0.004], [0.010, r + 0.005], [0.012, r]])); both('beam', at([[0.004, r], [0.012, r * 0.86], [0.018, r * 0.5], [0.020, 0]])); } }
  one('chrome', move(lathe('badge', [[-0.004, 0.034], [0.004, 0.034], [0.006, 0.030], [0.0045, 0.027], [0.0045, 0]], 36, { crease: 0.8 }), 0, 0.535, nose(0, 0.535) - 0.004, 0, Math.PI / 2, 0)); return out.map(p => ({ ...p, shell: p.shell })); void merge;
}

import type { CabinSpec } from './interior.ts';
export const COUPE_CABIN: CabinSpec = { eye: [-0.355, 1.082, 0.345], wheel: [-0.355, 0.808, -0.100], wheelR: 0.168, tilt: 0.38, dashY: 0.898, dashBack: -0.58, dashFront: -0.255, half: 0.745, seatZ: 0.335, seatY: 0.270, roofY: 1.262, beltY: 0.935, hoopZ: 0.72, doorZ: [-0.52, 0.68], mirror: [-0.03, 1.142, 0.030],
  cuts: [(x, y, z) => (y > 0.90 ? windshield(x, z) : -1), (x, y, z) => Math.min(dlo(z, y), (x - 0.42) * 2), (x, y, z) => (y > 0.94 ? backlight(x, z) : -1)], doorX: (y, z) => hitX(coupeF, Math.min(y, 0.90), z) };
