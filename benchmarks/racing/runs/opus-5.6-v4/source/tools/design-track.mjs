// Authoring source of public/track.json. Run after editing: node tools/design-track.mjs
// The road is described by corner vertices with fillet radii; the tool converts them to the spline control points
// (position, width, banking) stored in the JSON. Borders and features are given in vertex numbers and converted too.
import fs from 'node:fs';
//        x     z     r    y    width
const V = [
  [ 424,   -8, 120,  4.9, 11.6], //  0 waterfront begins, heading west into the sun
  [ -30,    9, 900,  4.3, 12.0],
  [-388,  -12,  42,  6.6, 11.6], //  2 T1, right-hander into the climb
  [-416, -160,  40, 14.0, 10.8], //  3 left around the cove
  [-524, -236,  44, 21.0, 10.8], //  4 right
  [-522, -374,  34, 28.2, 11.2], //  5 hairpin above the point, first apex
  [-434, -380,  34, 33.0, 11.2], //  6 hairpin, second apex
  [-354, -206,  34, 42.6, 11.2], //  7 left-hand hairpin after the overlook
  [-262, -198,  34, 46.2, 11.0], //  8
  [-266, -410,  34, 52.0, 10.2], //  9 village: right into the main street
  [-104, -418,  34, 52.9, 10.2], // 10 right, down past the church
  [ -72, -304,  34, 53.3, 10.4], // 11 left to the plaza
  [  84, -300,  34, 53.2, 10.6], // 12 left, uphill
  [ 104, -438,  35, 52.2, 10.2], // 13 right, upper street
  [ 306, -426, 150, 49.6, 10.4], // 14 end of the village
  [ 416, -374,  70, 45.0, 11.0], // 15 woods
  [ 454, -226,  66, 36.6, 11.0], // 16 left towards the bridge
  [ 656, -180,  66, 24.6, 11.0], // 17 right after the bridge
  [ 668,  -34, 110, 14.6, 11.0], // 18
  [ 636,  120,  36,  7.4, 11.4], // 19 last bend
];
const BANK = { Z3: 0.35, other: 1 };
// ---- fillet path -------------------------------------------------------------------------------------
const n = V.length, seg = []; // straight and arc pieces with length
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = a => Math.hypot(a[0], a[1]), nrm = a => { const l = len(a); return [a[0] / l, a[1] / l]; };
const cor = V.map((v, i) => { const a = nrm(sub(v, V[(i + n - 1) % n])), b = nrm(sub(V[(i + 1) % n], v)), c = a[0] * b[1] - a[1] * b[0], d = a[0] * b[0] + a[1] * b[1], ang = Math.atan2(c, d), t = v[2] * Math.tan(Math.abs(ang) / 2); return { a, b, ang, t, p0: [v[0] - a[0] * t, v[1] - a[1] * t], p1: [v[0] + b[0] * t, v[1] + b[1] * t] }; });
let S = 0; const vs = [];
for (let i = 0; i < n; i++) { const c = cor[i], q = cor[(i + 1) % n], arc = V[i][2] * Math.abs(c.ang); vs.push(S + arc / 2); seg.push({ type: 'arc', i, s: S, l: arc }); S += arc; const d = sub(q.p0, c.p1), l = d[0] * c.b[0] + d[1] * c.b[1]; if (l < 0) console.warn(`vertex ${i}-${(i + 1) % n}: fillets overlap by ${(-l).toFixed(1)} m`); seg.push({ type: 'line', i, s: S, l: Math.max(l, 0) }); S += Math.max(l, 0); }
const at = s => { s = ((s % S) + S) % S; const g = seg.find(g => s < g.s + g.l) || seg[seg.length - 1], c = cor[g.i], u = s - g.s; if (g.type === 'line') return [c.p1[0] + c.b[0] * u, c.p1[1] + c.b[1] * u, 0]; const r = V[g.i][2], sg = Math.sign(c.ang), th = u / r, nx = -c.a[1] * sg, nz = c.a[0] * sg; return [c.p0[0] + c.a[0] * r * Math.sin(th) + nx * r * (1 - Math.cos(th)), c.p0[1] + c.a[1] * r * Math.sin(th) + nz * r * (1 - Math.cos(th)), sg / r]; };
/** periodic monotone cubic through the vertex values */
const curve = k => { const y = V.map(v => v[k]), h = vs.map((v, i) => (i < n - 1 ? vs[i + 1] : S + vs[0]) - v), d = y.map((v, i) => (y[(i + 1) % n] - v) / h[i]), m = d.map((v, i) => { const p = d[(i + n - 1) % n]; return p * v <= 0 ? 0 : 2 * p * v / (p + v); }); return s => { s = ((s - vs[0]) % S + S) % S + vs[0]; let i = n - 1; while (vs[i] > s) i--; const t = (s - vs[i]) / h[i], j = (i + 1) % n, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (3 * t2 - 2 * t3) * y[j] + (t3 - t2) * h[i] * m[j]; }; };
const Y = curve(3), W = curve(4), M = Math.round(S / 15), P = [], uOf = v => { const i = Math.floor(v) % n, f = v - Math.floor(v), a = vs[i], b = i < n - 1 ? vs[i + 1] : S + vs[0]; return ((a + (b - a) * f) / S * M + M) % M; };
const inVillage = s => { const a = (vs[8] + vs[9]) / 2, b = vs[14]; return s > a && s < b; };
for (let i = 0; i < M; i++) { const s = i * S / M, p = at(s); let k = 0; for (let j = -3; j <= 3; j++) k += at(s + j * 5)[2] / 7; const bank = Math.max(-5.5, Math.min(5.5, k * 180 * (inVillage(s) ? BANK.Z3 : BANK.other))); P.push([p[0], p[1], Y(s), W(s), bank]); }
const u = v => +uOf(v).toFixed(3), range = (from, to) => ({ from: u(from), to: u(to) });
/** Sea cliff that follows the climb at a varying distance on the left of the road. */
const cliffLine = (from, to) => { const out = []; for (let k = 0; k <= 22; k++) { const v = from + (to - from) * k / 22, i = Math.floor(v), f = v - i, s = vs[i] + (vs[i + 1] - vs[i]) * f, a = at(s - 1), b = at(s + 1), tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz), d = 27 + 5 * Math.sin(k * 1.9) + 3 * Math.sin(k * 0.7 + 1); out.push([+(a[0] + tz / l * d).toFixed(1), +(a[1] - tx / l * d).toFixed(1), 1]); } return out; };
const track = {
  name: 'Costa Brisa', seed: 41277, version: 2, startLine: u(0.86),
  points: P.map(([x, z, y, w, bank]) => ({ x: +x.toFixed(2), z: +z.toFixed(2), y: +y.toFixed(2), w: +w.toFixed(2), bank: +bank.toFixed(2) })),
  zones: [
    { id: 'Z1', name: 'Waterfront', ...range(19.62, 1.88) },
    { id: 'Z2', name: 'Cliffside', ...range(1.88, 8.35) },
    { id: 'Z3', name: 'Village', ...range(8.35, 14.1) },
    { id: 'Z4', name: 'Coastal Woods', ...range(14.1, 19.62) },
  ],
  features: {
    bridge: range(16.42, 16.74), overlook: range(6.25, 6.85), plaza: range(11.265, 11.646), belvedere: range(11.34, 11.60), church: u(9.987),
    // side streets that open off the village road
    alleys: [['L', 9.36], ['L', 9.67], ['R', 8.72], ['R', 9.42], ['R', 9.74], ['R', 10.42], ['L', 10.62], ['R', 11.13], ['R', 11.77], ['L', 12.36], ['R', 12.5], ['L', 13.36], ['L', 13.72], ['R', 13.27], ['R', 13.6], ['R', 13.86]].map(([side, v]) => ({ side, at: u(v) })),
  },
  checkpoints: 16,
  // coast line from the north-west cliffs around the beach to the eastern headland; third value: 0 beach .. 1 rock face
  coast: [[-1150,-1050,1],[-900,-800,1],[-740,-620,1],[-640,-500,1], ...cliffLine(5.35, 2.02), [-404,38,0.7],[-352,56,0.15],[-280,62,0],[-190,66,0],[-80,64,0],[50,57,0],[180,52,0],[310,56,0],[404,66,0.05],[462,104,0.35],[520,148,0.8],[600,168,1],[672,152,1],[738,150,1],[820,214,1],[910,246,1],[990,214,1],[1060,130,0.7],[1150,50,0.2],[1260,10,0.3],[1420,-90,0.9],[1500,-200,1]],
  terrain: {
    // what lies directly beside the asphalt, by control-point index
    edges: [
      { side: 'L', type: 'sand', ...range(19.75, 0.3) }, { side: 'L', type: 'promenade', ...range(0.3, 1.35) }, { side: 'L', type: 'sand', ...range(1.35, 1.82) },
      { side: 'R', type: 'walk', ...range(0.12, 1.5) },
      { side: 'L', type: 'walk', ...range(8.42, 14.05) }, { side: 'R', type: 'walk', ...range(8.38, 14.0) },
      { side: 'L', type: 'bridge', ...range(16.42, 16.74) }, { side: 'R', type: 'bridge', ...range(16.42, 16.74) },
    ],
    // hillside the road is cut into: extra height (m) on one side, fading out over width (m)
    cuts: [
      { side: 'R', ...range(2.12, 4.75), height: 11, width: 40, fade: 26 },
      { side: 'L', ...range(6.1, 6.9), height: 9, width: 38, fade: 24 },
      { side: 'R', ...range(7.8, 8.3), height: 3, width: 40, fade: 18 },
      { side: 'L', ...range(15.0, 15.8), height: 6, width: 60, fade: 40 },
      { side: 'L', ...range(17.1, 18.7), height: 7, width: 80, fade: 50 },
    ],
    hills: [
      { x: -60, z: -800, rx: 560, rz: 340, h: 88 }, { x: 420, z: -840, rx: 520, rz: 380, h: 118 }, { x: -470, z: -640, rx: 260, rz: 230, h: 64 },
      { x: 960, z: -560, rx: 460, rz: 330, h: 92 }, { x: 900, z: 30, rx: 230, rz: 190, h: 40 }, { x: 40, z: -1500, rx: 1700, rz: 700, h: 260 }, { x: 1500, z: -1300, rx: 1300, rz: 900, h: 300 }, { x: -900, z: -1700, rx: 1100, rz: 760, h: 240 },
      { x: -170, z: -540, rx: 190, rz: 120, h: 24 }, { x: 4, z: -402, rx: 62, rz: 54, h: 9 }, { x: 215, z: -560, rx: 210, rz: 125, h: 26 },
    ],
    // stream bed under the bridge: x, z, floor height, half width
    ravine: [[436,-66,24,9],[500,-132,17,12],[565,-196,12.5,16],[640,-286,8.5,18],[770,-338,5.5,22],[930,-282,3,26],[1080,-110,1,30],[1190,30,-1.5,40]],
    // stepped building ground of the village: [from, to, rise] in metres measured from the centre line
    tiers: [
      { side: 'L', ...range(9.152, 9.854), fade: 12, reach: 76, steps: [[21, 23.4, 4.3], [40.5, 43, 4.8], [60, 63.5, 5.4]] },
      { side: 'L', ...range(9.854, 10.234), fade: 12, reach: 74, steps: [[51, 54, 4.2], [66, 69, 4.6]] },
      { side: 'L', ...range(10.234, 11.185), fade: 12, reach: 76, steps: [[21, 23.4, 3.6], [40.5, 43, 4.4], [60, 63.5, 4.8]] },
      { side: 'L', ...range(11.185, 11.735), fade: 10, reach: 82, steps: [[50, 52.6, 4.6], [69, 72, 4.8]] },
      { side: 'L', ...range(11.735, 14.05), fade: 10, reach: 76, steps: [[21, 23.4, 4.1], [40.5, 43, 4.6], [60, 63.5, 5.2]] },
      { side: 'R', ...range(6.2, 7.35), fade: 44, reach: 12, steps: [[9.6, 15.5, -4.4]] }, // the ground falls away below the overlook
      { side: 'R', ...range(8.515, 10.955), fade: 12, reach: 68, steps: [[21, 23.4, 3.7], [40.5, 43, 4.2]] },
      { side: 'R', ...range(10.955, 14.05), fade: 12, reach: 68, steps: [[21, 23.2, -2.4], [39.5, 42, -3.2]] },
    ],
    terrace: { x0: -200, x1: 380, z0: -300, z1: -70, step: 3.4, blend: 60 },
  },
};
fs.mkdirSync('public', { recursive: true });
const j = JSON.stringify(track, null, 1).replace(/\{\s+"x": ([^,]+),\s+"z": ([^,]+),\s+"y": ([^,]+),\s+"w": ([^,]+),\s+"bank": ([^\s]+)\s+\}/g, '{ "x": $1, "z": $2, "y": $3, "w": $4, "bank": $5 }').replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, '[$1, $2]');
fs.writeFileSync('public/track.json', j); console.log(`track.json written (${P.length} control points, ${S.toFixed(0)} m)`);
