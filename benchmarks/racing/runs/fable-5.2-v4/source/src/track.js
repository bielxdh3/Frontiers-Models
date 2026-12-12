// Track = single source of truth. Pure module (no three.js) so it runs in Node tests too.
// Everything in the world is derived from the closed spline in track.json through this sampler.
import { clamp, lerp, smoothstep, wrap, signedDistPolyline } from './util.js';

export const ZONES = ['Z1', 'Z2', 'Z3', 'Z4'];
export const WALL = { NONE: 0, SEAWALL: 1, LOWWALL: 2, GUARDRAIL: 3, ROCK: 4, FACADE: 5, FENCE: 6, PARAPET: 7 };
export const WALL_HEIGHT = [0, 0.75, 0.8, 0.8, 4, 3, 1.0, 1.1];

function catmullRom(P, i, t, n) {
  // centripetal Catmull-Rom (Barry-Goldman) on generic vectors; knots from xz chord length ^0.5
  const p0 = P[wrap(i - 1, n)], p1 = P[i], p2 = P[wrap(i + 1, n)], p3 = P[wrap(i + 2, n)];
  const d = (a, b) => Math.max(1e-4, Math.pow(Math.hypot(a[0] - b[0], a[1] - b[1]), 0.5));
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
  const tt = lerp(t1, t2, t); const out = new Array(p1.length);
  for (let k = 0; k < p1.length; k++) {
    const A1 = (t1 - tt) / (t1 - t0) * p0[k] + (tt - t0) / (t1 - t0) * p1[k];
    const A2 = (t2 - tt) / (t2 - t1) * p1[k] + (tt - t1) / (t2 - t1) * p2[k];
    const A3 = (t3 - tt) / (t3 - t2) * p2[k] + (tt - t2) / (t3 - t2) * p3[k];
    const B1 = (t2 - tt) / (t2 - t0) * A1 + (tt - t0) / (t2 - t0) * A2;
    const B2 = (t3 - tt) / (t3 - t1) * A2 + (tt - t1) / (t3 - t1) * A3;
    out[k] = (t2 - tt) / (t2 - t1) * B1 + (tt - t1) / (t2 - t1) * B2;
  }
  return out;
}

export function buildTrack(json) {
  const P = json.points.map(p => [p.x, p.z, p.y, p.w, p.bank || 0]);
  const n = P.length;
  // 1) dense evaluation
  const SUB = 80; const dense = []; const denseParam = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < SUB; k++) { dense.push(catmullRom(P, i, k / SUB, n)); denseParam.push(i + k / SUB); }
  const M = dense.length; const cum = new Float64Array(M + 1);
  for (let i = 0; i < M; i++) { const a = dense[i], b = dense[(i + 1) % M]; cum[i + 1] = cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]); }
  const length = cum[M];
  // 2) uniform arc-length resample (~1 m)
  const N = Math.round(length); const ds = length / N;
  const T = {
    json, N, ds, length,
    x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N),
    tx: new Float32Array(N), tz: new Float32Array(N), rx: new Float32Array(N), rz: new Float32Array(N),
    grade: new Float32Array(N), hw: new Float32Array(N), bank: new Float32Array(N), curv: new Float32Array(N),
    zone: new Uint8Array(N), param: new Float32Array(N), bridge: new Float32Array(N),
    shoulder: [new Float32Array(N), new Float32Array(N)], wallOff: [new Float32Array(N), new Float32Array(N)],
    wallType: [new Uint8Array(N), new Uint8Array(N)], sidewalk: [new Uint8Array(N), new Uint8Array(N)], kerb: [new Uint8Array(N), new Uint8Array(N)],
  };
  let j = 0;
  for (let i = 0; i < N; i++) {
    const s = i * ds; while (j < M - 1 && cum[j + 1] < s) j++;
    const f = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]); const a = dense[j], b = dense[(j + 1) % M];
    T.x[i] = lerp(a[0], b[0], f); T.z[i] = lerp(a[1], b[1], f); T.y[i] = lerp(a[2], b[2], f);
    T.hw[i] = lerp(a[3], b[3], f) / 2; T.bank[i] = lerp(a[4], b[4], f) * Math.PI / 180;
    T.param[i] = denseParam[j] + f / SUB;
  }
  // smooth elevation + bank slightly (keeps grades continuous)
  const smoothArr = (arr, r, passes = 2) => { for (let p = 0; p < passes; p++) { const c = Float32Array.from(arr); for (let i = 0; i < N; i++) { let s = 0; for (let k = -r; k <= r; k++) s += c[wrap(i + k, N)]; arr[i] = s / (2 * r + 1); } } };
  smoothArr(T.y, 12); smoothArr(T.bank, 15); smoothArr(T.hw, 10);
  for (let i = 0; i < N; i++) {
    const a = wrap(i - 1, N), b = wrap(i + 1, N); let dx = T.x[b] - T.x[a], dz = T.z[b] - T.z[a]; const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    T.tx[i] = dx; T.tz[i] = dz; T.rx[i] = -dz; T.rz[i] = dx; // right = t x up
    T.grade[i] = (T.y[b] - T.y[a]) / l;
  }
  for (let i = 0; i < N; i++) {
    const a = wrap(i - 3, N), b = wrap(i + 3, N); const cr = T.tx[a] * T.tz[b] - T.tz[a] * T.tx[b]; const dot = T.tx[a] * T.tx[b] + T.tz[a] * T.tz[b];
    T.curv[i] = Math.atan2(cr, dot) / (6 * ds); // + = turning right (clockwise seen from above with z south)
  }
  smoothArr(T.curv, 4, 1);
  // 3) param <-> arc helpers
  T.paramToS = (p) => { p = wrap(p, n); let lo = 0, hi = N - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (T.param[m] < p) lo = m + 1; else hi = m; } return lo * ds; };
  T.idx = (s) => wrap(Math.round(s / ds), N);
  // 4) zones
  const zoneStart = json.zones.map(zn => T.idx(T.paramToS(zn.fromPoint)));
  for (let i = 0; i < N; i++) { let zi = 0; for (let k = 0; k < zoneStart.length; k++) if (i >= zoneStart[k]) zi = k; T.zone[i] = zi; }
  T.zoneStart = zoneStart;
  T.zoneRanges = zoneStart.map((st, k) => ({ id: json.zones[k].id, name: json.zones[k].name, from: st, to: k + 1 < zoneStart.length ? zoneStart[k + 1] : N }));
  // 5) features
  const F = json.features; const rangeIdx = (r) => [T.idx(T.paramToS(r.fromPoint)), T.idx(T.paramToS(r.toPoint))];
  const [b0, b1] = rangeIdx(F.bridge); T.bridgeRange = [b0, b1];
  for (let i = 0; i < N; i++) T.bridge[i] = smoothstep(b0 - 2, b0 + 6, i) * (1 - smoothstep(b1 - 6, b1 + 2, i));
  const openings = (F.beachOpenings || []).map(rangeIdx);
  const [v0, v1] = F.village ? rangeIdx(F.village) : [0, -1]; T.villageRange = [v0, v1]; T.village = new Uint8Array(N); for (let i = v0; i <= v1; i++) T.village[i] = 1;
  { const pi = T.idx(T.paramToS(F.plaza.point)); const sg = F.plaza.side === 'right' ? 1 : -1; const r = F.plaza.radius; const off = T.hw[pi] + 3.4 + r;
    T.plaza = { i: pi, side: sg > 0 ? 1 : 0, sg, r, x: T.x[pi] + T.rx[pi] * sg * off, z: T.z[pi] + T.rz[pi] * sg * off, y: T.y[pi] + 0.1, from: pi - Math.round((r - 3) / ds), to: pi + Math.round((r - 3) / ds) }; }
  T.startIndex = T.idx(T.paramToS(json.start.point));
  // 6) edge profile per zone (derived data: shoulders, sidewalks, physical barriers)
  const coast = json.coastline;
  for (let i = 0; i < N; i++) {
    const zi = T.zone[i], hw = T.hw[i];
    // which side faces the sea (drop side)? compare coast distance at +-30 m
    const cl = signedDistPolyline(T.x[i] - T.rx[i] * 30, T.z[i] - T.rz[i] * 30, coast), cr = signedDistPolyline(T.x[i] + T.rx[i] * 30, T.z[i] + T.rz[i] * 30, coast);
    const seaSide = cl < cr ? 0 : 1;
    for (let side = 0; side < 2; side++) {
      let sh = 2.2, wt = WALL.LOWWALL, off = hw + 2.6, sw = 0;
      if (zi === 0) {
        if (side === seaSide) { sh = 2.4; wt = WALL.SEAWALL; off = hw + 2.7; if (openings.some(([a, b]) => i >= a && i <= b)) { wt = WALL.NONE; } }
        else { sh = 2.2; wt = WALL.LOWWALL; off = hw + 2.6; }
      } else if (zi === 1) {
        if (side === seaSide) { sh = 1.6; wt = WALL.GUARDRAIL; off = hw + 1.5; } else { sh = 2.6; wt = WALL.ROCK; off = hw + 3.2; }
      } else if (zi === 2) {
        if (T.village[i]) { sh = 2.6; sw = 1; wt = WALL.FACADE; off = hw + 2.75; if (side === T.plaza.side && i >= T.plaza.from && i <= T.plaza.to) wt = WALL.LOWWALL; }
        else { sh = 2.4; wt = WALL.LOWWALL; off = hw + 2.6; }
      }
      else { sh = 2.2; wt = (Math.floor(i / 140) + side) % 3 === 0 ? WALL.LOWWALL : WALL.FENCE; off = hw + 2.5; if (side === seaSide && T.y[i] < 14) { wt = WALL.GUARDRAIL; off = hw + 1.6; sh = 1.7; } }
      if (T.bridge[i] > 0.5) { sh = 0.7; wt = WALL.PARAPET; off = hw + 0.75; sw = 0; }
      T.shoulder[side][i] = sh; T.wallType[side][i] = wt; T.wallOff[side][i] = off; T.sidewalk[side][i] = sw;
      // racing kerbs on the inside of real corners (outside the village)
      const inside = (T.curv[i] > 0) === (side === 1); T.kerb[side][i] = (Math.abs(T.curv[i]) > 1 / 130 && inside && zi !== 2 && T.bridge[i] < 0.5) ? 1 : 0;
    }
  }
  for (let side = 0; side < 2; side++) { smoothArr(T.wallOff[side], 6, 2); smoothArr(T.shoulder[side], 6, 2); for (let i = 0; i < N; i++) if (T.wallType[side][i] === WALL.NONE) T.wallOff[side][i] = 1e6; }
  // 7) spatial hash for nearest queries
  const CELL = 16; const hash = new Map(); const key = (cx, cz) => cx * 73856093 ^ cz * 19349663;
  for (let i = 0; i < N; i++) { const k = key(Math.floor(T.x[i] / CELL), Math.floor(T.z[i] / CELL)); let a = hash.get(k); if (!a) hash.set(k, a = []); a.push(i); }
  const refine = (px, pz, i) => {
    // project on segment (i, i+1) / (i-1, i)
    const ax = T.x[i], az = T.z[i]; let u = (px - ax) * T.tx[i] + (pz - az) * T.tz[i]; u = clamp(u / ds, -0.5, 0.5);
    const lat = (px - ax) * T.rx[i] + (pz - az) * T.rz[i];
    return { i, fi: wrap(i + u, N), lat, d: Math.abs(lat) };
  };
  // nearest sample: with a hint (previous index) search a window; without, use the hash (returns null if farther than `maxR`)
  T.locate = (px, pz, hint = -1, win = 40) => {
    let best = -1, bd = 1e18;
    if (hint >= 0) { for (let k = -win; k <= win; k++) { const i = wrap(hint + k, N); const dx = px - T.x[i], dz = pz - T.z[i]; const d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } } if (bd < 60 * 60) return refine(px, pz, best); }
    return T.nearest(px, pz, 96);
  };
  T.nearest = (px, pz, maxR = 48) => {
    let best = -1, bd = maxR * maxR; const r = Math.ceil(maxR / CELL); const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL);
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const arr = hash.get(key(cx + a, cz + b)); if (!arr) continue; for (const i of arr) { const dx = px - T.x[i], dz = pz - T.z[i]; const d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } } }
    return best < 0 ? null : refine(px, pz, best);
  };
  // interpolated scalar along the track at fractional index
  T.at = (arr, fi) => { const i0 = Math.floor(fi), f = fi - i0; return lerp(arr[wrap(i0, N)], arr[wrap(i0 + 1, N)], f); };
  // Road cross-section height (the ONE function used by road mesh, terrain carving and physics).
  // lat: signed lateral offset (+ right). Includes banking, sidewalk step and shoulder fall.
  T.profileY = (fi, lat) => {
    const side = lat < 0 ? 0 : 1, a = Math.abs(lat); const hw = T.at(T.hw, fi), sh = T.at(T.shoulder[side], fi);
    let y = T.at(T.y, fi) + lat * Math.tan(T.at(T.bank, fi));
    const o = a - hw;
    if (o > 0) { if (T.sidewalk[side][wrap(Math.round(fi), N)]) y += 0.14 * smoothstep(0.0, 0.22, o); else y -= 0.05 * clamp(o / sh, 0, 1); }
    return y;
  };
  T.pos = (fi, lat = 0, out = {}) => { out.x = T.at(T.x, fi) + T.at(T.rx, fi) * lat; out.z = T.at(T.z, fi) + T.at(T.rz, fi) * lat; out.y = T.profileY(fi, lat); return out; };
  T.heading = (fi) => Math.atan2(T.at(T.tx, fi), T.at(T.tz, fi)); // yaw such that forward = (sin, 0, cos)
  // checkpoints
  const nCp = Math.round(length / json.checkpointSpacing); T.checkpoints = [];
  for (let k = 0; k < nCp; k++) T.checkpoints.push(wrap(T.startIndex + Math.round(k * N / nCp), N));
  // progress (meters since start line, 0..length)
  T.progress = (fi) => wrap(fi - T.startIndex, N) * ds;
  return T;
}

export function trackMetrics(T) {
  let minR = 1e9, minRi = 0, maxGrade = 0, maxBank = 0, yMin = 1e9, yMax = -1e9;
  for (let i = 0; i < T.N; i++) {
    const r = 1 / Math.max(1e-6, Math.abs(T.curv[i])); if (r < minR) { minR = r; minRi = i; }
    maxGrade = Math.max(maxGrade, Math.abs(T.grade[i])); maxBank = Math.max(maxBank, Math.abs(T.bank[i]) * 180 / Math.PI);
    yMin = Math.min(yMin, T.y[i]); yMax = Math.max(yMax, T.y[i]);
  }
  const z2 = T.zoneRanges[1]; const z2Gain = T.y[z2.to % T.N] - T.y[z2.from];
  return { length: T.length, minRadius: minR, minRadiusAt: minRi, maxGrade, maxBankDeg: maxBank, yMin, yMax, z2Gain, zones: T.zoneRanges.map(z => ({ id: z.id, length: (z.to - z.from) * T.ds })) };
}
