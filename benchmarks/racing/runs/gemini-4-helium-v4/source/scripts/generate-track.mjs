import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

// Single Source of Truth closed coastal circuit: "Costa Aurelia"
// Target: ~3.05 km, 4 zones in order (Z1 Waterfront -> Z2 Cliffside -> Z3 Coastal Village -> Z4 Coastal Woods & Descent)
// Coordinate convention: Y-up, 1 unit = 1m. Sea level y = 0. Sea lies toward -X and -Z/+Z outer bay.
// Grid & Z1 straight head toward -Z (straight into the low Golden Hour sun over the sea!).

const controlPoints = [
  // Z1: Waterfront Start/Finish straight (s ~ 0 -> 660 m) — heading -Z along bay beach
  { p: [  0,  4.0,  220], width: 12.0, bank:  0.0, zone: 'Z1' },
  { p: [  0,  4.0,   80], width: 12.0, bank:  0.0, zone: 'Z1' }, // Start/Finish line near z=100
  { p: [  0,  4.0,  -80], width: 11.5, bank:  0.0, zone: 'Z1' },
  { p: [  4,  4.0, -240], width: 11.0, bank:  0.5, zone: 'Z1' },
  { p: [ 28,  4.5, -360], width: 11.0, bank:  2.0, zone: 'Z1' },
  { p: [ 90,  5.5, -455], width: 11.0, bank:  2.5, zone: 'Z1' },

  // Z2: Cliffside climb (s ~ 660 -> 1460 m) — elevation gain 5.5m -> 52.0m (+46.5m >= 40m!)
  { p: [185, 11.5, -500], width: 10.6, bank:  3.0, zone: 'Z2' },
  { p: [285, 19.5, -455], width: 10.5, bank:  3.5, zone: 'Z2' },
  { p: [330, 27.5, -355], width: 10.5, bank: -2.0, zone: 'Z2' },
  { p: [295, 35.0, -255], width: 10.5, bank:  2.0, zone: 'Z2' },
  { p: [335, 42.5, -165], width: 10.5, bank:  2.5, zone: 'Z2' },
  { p: [435, 49.0, -145], width: 10.5, bank:  2.0, zone: 'Z2' },
  { p: [535, 52.0,  -85], width: 10.5, bank:  1.5, zone: 'Z2' }, // High cliffside overlook!

  // Z3: Coastal Village (s ~ 1460 -> 2120 m, ~660m >= 400m!) — open-air hillside town & plaza
  { p: [580, 50.0,   30], width: 10.5, bank:  0.0, zone: 'Z3' },
  { p: [565, 46.5,  160], width: 10.5, bank:  0.0, zone: 'Z3' },
  { p: [535, 43.0,  295], width: 11.5, bank:  0.0, zone: 'Z3' }, // Village plaza area!
  { p: [475, 39.5,  415], width: 10.5, bank:  0.0, zone: 'Z3' },
  { p: [385, 36.0,  495], width: 10.5, bank:  0.0, zone: 'Z3' },
  { p: [280, 32.5,  535], width: 10.5, bank:  0.0, zone: 'Z3' },

  // Z4: Coastal Woods & Descent + Stone Viaduct Bridge (s ~ 2300 -> 3100 m)
  { p: [200, 29.0,  575], width: 10.8, bank:  2.0, zone: 'Z4' },
  { p: [110, 25.0,  610], width: 10.8, bank:  2.5, zone: 'Z4' },
  { p: [ 25, 20.5,  575], width: 10.8, bank:  2.0, zone: 'Z4' },
  { p: [-10, 16.0,  495], width: 10.8, bank:  1.0, zone: 'Z4' },
  { p: [-14, 12.2,  415], width: 10.8, bank:  0.0, zone: 'Z4' }, // Bridge entry
  { p: [-16,  9.2,  355], width: 10.8, bank:  0.0, zone: 'Z4' }, // Bridge center spanning ravine
  { p: [-12,  6.4,  295], width: 11.2, bank:  0.0, zone: 'Z4' }, // Bridge exit
];

// Build CatmullRomCurve3 (closed, centripetal for zero overshoot/loops!)
const pts3 = controlPoints.map(cp => new THREE.Vector3(cp.p[0], cp.p[1], cp.p[2]));
const curve = new THREE.CatmullRomCurve3(pts3, true, 'centripetal', 0.5);
const totalLength = curve.getLength();

// Sample uniform arc-length points (every ~5m for diagnostics & track.json compact spine)
const N = Math.round(totalLength / 4);
const samples = [];

function interpolateControlProp(u, key) {
  const n = controlPoints.length;
  const f = ((u % 1) + 1) % 1 * n;
  const i0 = Math.floor(f) % n;
  const i1 = (i0 + 1) % n;
  const t = f - Math.floor(f);
  // smoothstep
  const st = t * t * (3 - 2 * t);
  return controlPoints[i0][key] * (1 - st) + controlPoints[i1][key] * st;
}

function zoneAtS(s) {
  // Exact arc-length zone boundaries
  const f = s / totalLength;
  if (f < 0.22) return 'Z1';
  if (f < 0.49) return 'Z2';
  if (f < 0.72) return 'Z3';
  return 'Z4';
}

// First measure actual arc-length positions of control points for exact zone labeling
const cpArcS = [];
for (let ci = 0; ci < controlPoints.length; ci++) {
  const target = pts3[ci];
  let bestU = 0, bestD = Infinity;
  for (let k = 0; k <= 2000; k++) {
    const u = k / 2000;
    const d = curve.getPointAt(u).distanceToSquared(target);
    if (d < bestD) { bestD = d; bestU = u; }
  }
  cpArcS.push(bestU * totalLength);
}

const z1End = cpArcS[6];
const z2End = cpArcS[13];
const z3End = cpArcS[19];
const bridgeStart = cpArcS[23] - 4;
const bridgeEnd = cpArcS[25] + 4;
const z1ElevMin = Math.min(...controlPoints.slice(0, 6).map(c => c.p[1]));
const z2ElevMax = Math.max(...controlPoints.slice(6, 13).map(c => c.p[1]));

let maxGrade = 0;
let minRadius = Infinity;
let maxBank = 0;

for (let i = 0; i < N; i++) {
  const u = i / N;
  const s = u * totalLength;
  const pt = curve.getPointAt(u);
  const tan = curve.getTangentAt(u).normalize();
  const prev = curve.getPointAt(((i - 1 + N) % N) / N);
  const next = curve.getPointAt(((i + 1) % N) / N);
  const prevTan = curve.getTangentAt(((i - 1 + N) % N) / N).normalize();
  const nextTan = curve.getTangentAt(((i + 1) % N) / N).normalize();

  const ds = (next.distanceTo(pt) + pt.distanceTo(prev));
  const dy = next.y - prev.y;
  const horizDist = Math.hypot(next.x - prev.x, next.z - prev.z);
  const grade = Math.abs(dy / Math.max(0.001, horizDist)) * 100;
  if (grade > maxGrade) maxGrade = grade;

  // Horizontal curvature radius
  const a1 = Math.atan2(prevTan.x, prevTan.z);
  const a2 = Math.atan2(nextTan.x, nextTan.z);
  let da = a2 - a1;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;
  const curv = Math.abs(da) / Math.max(0.001, ds);
  const radius = curv > 1e-4 ? 1 / curv : 9999;
  if (radius < minRadius) minRadius = radius;

  const bank = interpolateControlProp(u, 'bank');
  if (Math.abs(bank) > maxBank) maxBank = Math.abs(bank);

  samples.push({
    s: Number(s.toFixed(2)),
    x: Number(pt.x.toFixed(3)),
    y: Number(pt.y.toFixed(3)),
    z: Number(pt.z.toFixed(3)),
    tx: Number(tan.x.toFixed(5)),
    ty: Number(tan.y.toFixed(5)),
    tz: Number(tan.z.toFixed(5)),
    width: Number(interpolateControlProp(u, 'width').toFixed(2)),
    bankDeg: Number(bank.toFixed(2)),
  });
}

// Check for near self-intersections (non-adjacent segments)
let minNonAdjDist = Infinity;
for (let i = 0; i < N; i++) {
  for (let j = i + 20; j < N; j++) {
    if (N - (j - i) < 20) continue;
    const dx = samples[i].x - samples[j].x;
    const dz = samples[i].z - samples[j].z;
    const d = Math.hypot(dx, dz);
    if (d < minNonAdjDist) minNonAdjDist = d;
  }
}

const checkpoints = [];
const cpCount = 12;
for (let i = 0; i < cpCount; i++) {
  const s = (i / cpCount) * totalLength;
  const idx = Math.round((i / cpCount) * N) % N;
  checkpoints.push({ index: i, s: Number(s.toFixed(1)), x: samples[idx].x, y: samples[idx].y, z: samples[idx].z });
}

const trackData = {
  name: 'Costa Aurelia',
  seed: 20261227,
  totalLength: Number(totalLength.toFixed(2)),
  seaLevel: 0.0,
  startFinishS: Number((cpArcS[1] - 20).toFixed(2)),
  zones: {
    Z1: { name: 'Waterfront', startS: 0, endS: Number(z1End.toFixed(1)) },
    Z2: { name: 'Cliffside', startS: Number(z1End.toFixed(1)), endS: Number(z2End.toFixed(1)) },
    Z3: { name: 'Coastal Village', startS: Number(z2End.toFixed(1)), endS: Number(z3End.toFixed(1)) },
    Z4: { name: 'Coastal Woods', startS: Number(z3End.toFixed(1)), endS: Number(totalLength.toFixed(1)) },
  },
  bridge: {
    startS: Number(bridgeStart.toFixed(1)),
    endS: Number(bridgeEnd.toFixed(1)),
    archCount: 4,
    ravineBottomY: 1.5,
  },
  landmarks: {
    plazaS: Number(cpArcS[15].toFixed(1)),
    lighthouse: { x: -75, y: 11, z: -435 },
    churchS: Number(cpArcS[15].toFixed(1)),
  },
  controlPoints: controlPoints.map((c, i) => ({
    x: c.p[0], y: c.p[1], z: c.p[2], width: c.width, bankDeg: c.bank, zone: c.zone, s: Number(cpArcS[i].toFixed(1)),
  })),
  checkpoints,
};

console.log(`=== TRACK STATS: ${trackData.name} ===`);
console.log(`Total length: ${totalLength.toFixed(1)} m (target 2500-3500 m)`);
console.log(`Z1 Waterfront: 0 - ${z1End.toFixed(1)} m (${z1End.toFixed(1)} m)`);
console.log(`Z2 Cliffside: ${z1End.toFixed(1)} - ${z2End.toFixed(1)} m (${(z2End - z1End).toFixed(1)} m), elev gain ${(z2ElevMax - z1ElevMin).toFixed(1)} m (>=40 m)`);
console.log(`Z3 Village: ${z2End.toFixed(1)} - ${z3End.toFixed(1)} m (${(z3End - z2End).toFixed(1)} m >= 400 m)`);
console.log(`Z4 Woods: ${z3End.toFixed(1)} - ${totalLength.toFixed(1)} m (${(totalLength - z3End).toFixed(1)} m), bridge ${bridgeStart.toFixed(1)}-${bridgeEnd.toFixed(1)} (${(bridgeEnd - bridgeStart).toFixed(1)} m)`);
console.log(`Max grade: ${maxGrade.toFixed(2)}% (limit 14%)`);
console.log(`Min corner radius: ${minRadius.toFixed(1)} m (limit 25 m)`);
console.log(`Max bank: ${maxBank.toFixed(1)} deg (limit 12 deg)`);
console.log(`Min non-adjacent XZ separation: ${minNonAdjDist.toFixed(1)} m`);

const json = JSON.stringify(trackData, null, 2);
fs.writeFileSync(path.join(process.cwd(), 'track.json'), json);
fs.mkdirSync(path.join(process.cwd(), 'public'), { recursive: true });
fs.writeFileSync(path.join(process.cwd(), 'public', 'track.json'), json);
console.log('Wrote track.json and public/track.json');
