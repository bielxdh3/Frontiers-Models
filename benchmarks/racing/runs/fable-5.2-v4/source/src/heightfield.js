// Terrain heightfield derived from the track spline (pure module, runs in Node tests).
// Order of derivation (brief §3.1): road profile -> terrain carved/raised to meet it -> same grid used as physics collider.
import { clamp, lerp, smoothstep, fbm, signedDistPolyline, distToSegment } from './util.js';
import { WALL } from './track.js';

export const CELL = 2;            // metres per grid cell
export const FLAT_VERGE = 3.0;    // flat verge beyond the shoulder (= rigid obstacle exclusion zone)
export const ROAD_SINK = 0.10;    // terrain sits this far below the road mesh inside the road width

export function buildHeightfield(T) {
  const json = T.json; const seed = json.seed % 1000;
  let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
  for (let i = 0; i < T.N; i++) { minx = Math.min(minx, T.x[i]); maxx = Math.max(maxx, T.x[i]); minz = Math.min(minz, T.z[i]); maxz = Math.max(maxz, T.z[i]); }
  const x0 = Math.floor((minx - 230) / 32) * 32, x1 = Math.ceil((maxx + 230) / 32) * 32, z0 = Math.floor((minz - 230) / 32) * 32, z1 = Math.ceil((maxz + 250) / 32) * 32;
  const nx = (x1 - x0) / CELL + 1, nz = (z1 - z0) / CELL + 1;
  const H = { x0, z0, x1, z1, nx, nz, cell: CELL, h: new Float32Array(nx * nz), wSand: new Uint8Array(nx * nz), wDirt: new Uint8Array(nx * nz), wGrass: new Uint8Array(nx * nz), wForest: new Uint8Array(nx * nz), roadDist: new Float32Array(nx * nz) };
  // ---- coarse fields: inverse-distance interpolation of track elevation, distance to track, nearest zone
  const C = 16, cnx = Math.ceil((x1 - x0) / C) + 2, cnz = Math.ceil((z1 - z0) / C) + 2;
  const idw = new Float32Array(cnx * cnz), dtr = new Float32Array(cnx * cnz), zf = new Float32Array(cnx * cnz * 4);
  const step = 10; const ks = []; for (let i = 0; i < T.N; i += step) ks.push(i);
  for (let cz = 0; cz < cnz; cz++) for (let cx = 0; cx < cnx; cx++) {
    const px = x0 + cx * C, pz = z0 + cz * C; let sw = 0, sh = 0, md = 1e9; const zw = [0, 0, 0, 0];
    for (const i of ks) { const dx = px - T.x[i], dz = pz - T.z[i]; const d2 = dx * dx + dz * dz; const w = 1 / Math.pow(d2 + 900, 2.2); sw += w; sh += w * T.y[i]; zw[T.zone[i]] += w; if (d2 < md) md = d2; }
    const k = cz * cnx + cx; idw[k] = sh / sw; dtr[k] = Math.sqrt(md); for (let q = 0; q < 4; q++) zf[k * 4 + q] = zw[q] / sw;
  }
  const bil = (arr, px, pz, stride = 1, off = 0) => {
    const fx = clamp((px - x0) / C, 0, cnx - 1.001), fz = clamp((pz - z0) / C, 0, cnz - 1.001); const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz;
    const a = arr[(iz * cnx + ix) * stride + off], b = arr[(iz * cnx + ix + 1) * stride + off], c = arr[((iz + 1) * cnx + ix) * stride + off], d = arr[((iz + 1) * cnx + ix + 1) * stride + off];
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  };
  const coast = json.coastline, rav = json.ravine;
  const ravineDepth = (px, pz) => {
    let best = 1e9, along = 0, acc = 0, bestAlong = 0;
    for (let i = 0; i < rav.path.length - 1; i++) { const a = rav.path[i], b = rav.path[i + 1]; const r = distToSegment(px, pz, a[0], a[1], b[0], b[1]); const segL = Math.hypot(b[0] - a[0], b[1] - a[1]); if (r.d < best) { best = r.d; bestAlong = acc + r.t * segL; } acc += segL; }
    const fadeIn = smoothstep(0, 110, bestAlong); const g = Math.exp(-(best * best) / (rav.width * rav.width));
    return rav.depth * g * fadeIn;
  };
  // natural landscape before the road is cut in
  H.natural = (px, pz) => {
    const c = signedDistPolyline(px, pz, coast); // + inland
    const base = bil(idw, px, pz), d = bil(dtr, px, pz);
    const inland = smoothstep(40, 260, c);
    let land = base + fbm(px / 70, pz / 70, 4, seed) * 4.5 * smoothstep(14, 80, d) + fbm(px / 17, pz / 17, 3, seed + 5) * 0.7 * smoothstep(9, 40, d);
    land += Math.max(0, d - 70) * 0.16 * inland * (0.75 + 0.5 * fbm(px / 210, pz / 210, 3, seed + 9)); // backdrop hills rising away from the circuit
    land -= ravineDepth(px, pz);
    const beach = c >= 0 ? c * 0.048 : c * 0.07 - (c / 46) * (c / 46) * 1.6;
    const bw = 26 + 10 * (fbm(px / 60, pz / 60, 2, seed + 3) * 0.5 + 0.5);
    let y = lerp(beach, Math.max(land, beach), smoothstep(8, 8 + bw, c));
    if (c < 0) y = Math.max(y, -38);
    return y;
  };
  // ---- fine grid
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const px = x0 + ix * CELL, pz = z0 + iz * CELL, k = iz * nx + ix;
    let y = H.natural(px, pz); let rd = 1e3;
    const near = T.nearest(px, pz, 50);
    if (near) {
      const { fi, lat } = near; const side = lat < 0 ? 0 : 1, a = Math.abs(lat); const i = near.i;
      const edge = T.at(T.hw, fi) + T.at(T.shoulder[side], fi); rd = a - T.at(T.hw, fi);
      // rock cut on the inner side of the cliff road
      if (T.wallType[side][i] === WALL.ROCK) y += (7 + 5 * (fbm(px / 23, pz / 23, 2, seed + 11) * 0.5 + 0.5)) * smoothstep(edge + FLAT_VERGE, edge + FLAT_VERGE + 6.5, a) * (1 - smoothstep(30, 48, a));
      const flatEnd = edge + FLAT_VERGE + (T.zone[i] === 2 ? 13 * smoothstep(T.villageRange[0] - 25, T.villageRange[0] + 5, i) * (1 - smoothstep(T.villageRange[1] - 5, T.villageRange[1] + 25, i)) : 0); const embW = T.wallType[side][i] === WALL.ROCK ? 6 : clamp(10 + 5 * fbm(px / 40, pz / 40, 2, seed + 21), 6, 15);
      const w = (1 - smoothstep(flatEnd, flatEnd + embW, a)) * (1 - T.at(T.bridge, fi));
      if (w > 0) {
        const sink = lerp(ROAD_SINK, 0.04, smoothstep(edge - 0.6, edge + 0.4, a));
        const target = T.profileY(fi, lat) - sink - (T.sidewalk[side][i] && a > T.at(T.hw, fi) - 0.2 ? 0.12 * (1 - smoothstep(edge - 1.3, edge - 0.6, a)) : 0);
        y = lerp(y, target, w);
      }
    }
    { const P = T.plaza; const d = Math.hypot(px - P.x, pz - P.z); const w = 1 - smoothstep(P.r + 16, P.r + 30, d); if (w > 0) y = lerp(y, P.y - 0.08, w * smoothstep(4.5, 9.5, rd)); }
    H.h[k] = y; H.roadDist[k] = rd;
  }
  // ---- sampling
  H.heightAt = (px, pz) => {
    const fx = clamp((px - x0) / CELL, 0, nx - 1.001), fz = clamp((pz - z0) / CELL, 0, nz - 1.001); const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz; const k = iz * nx + ix;
    // same triangulation as the render mesh (diagonal from (ix,iz+1) to (ix+1,iz))
    const h00 = H.h[k], h10 = H.h[k + 1], h01 = H.h[k + nx], h11 = H.h[k + nx + 1];
    return u + v <= 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
  };
  H.normalAt = (px, pz, out = { x: 0, y: 1, z: 0 }) => {
    const e = 1.0; const dx = H.heightAt(px + e, pz) - H.heightAt(px - e, pz), dz = H.heightAt(px, pz + e) - H.heightAt(px, pz - e);
    const l = Math.hypot(dx, 2 * e, dz); out.x = -dx / l; out.y = 2 * e / l; out.z = -dz / l; return out;
  };
  // ---- splat weights (vertex blend). rock is slope-driven in the shader (triplanar).
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const px = x0 + ix * CELL, pz = z0 + iz * CELL, k = iz * nx + ix; const y = H.h[k];
    const c = signedDistPolyline(px, pz, coast);
    const n1 = fbm(px / 38, pz / 38, 3, seed + 31) * 0.5 + 0.5, n2 = fbm(px / 11, pz / 11, 2, seed + 41) * 0.5 + 0.5;
    const z = [bil(zf, px, pz, 4, 0), bil(zf, px, pz, 4, 1), bil(zf, px, pz, 4, 2), bil(zf, px, pz, 4, 3)];
    let sand = (1 - smoothstep(34, 80, c + (n1 - 0.5) * 30)) * (1 - smoothstep(4.0, 9, y));
    sand = Math.max(sand, z[0] * (1 - smoothstep(3.5, 7.5, y)) * 0.9);
    let forest = smoothstep(0.35, 0.7, z[3] + (n1 - 0.5) * 0.3);
    let grass = smoothstep(0.35, 0.75, n1 * 0.7 + n2 * 0.3 + z[3] * 0.25 - z[1] * 0.15);
    let dirt = 1;
    forest *= 0.25 + 0.6 * smoothstep(0.45, 0.75, n2);
    forest *= (1 - sand); grass *= (1 - sand) * (1 - forest * 0.75);
    dirt = Math.max(0, 1 - sand - forest - grass);
    const s = sand + forest + grass + dirt;
    H.wSand[k] = 255 * sand / s; H.wForest[k] = 255 * forest / s; H.wGrass[k] = 255 * grass / s; H.wDirt[k] = 255 * dirt / s;
  }
  H.weightAt = (arr, px, pz) => { const ix = clamp(Math.round((px - x0) / CELL), 0, nx - 1), iz = clamp(Math.round((pz - z0) / CELL), 0, nz - 1); return arr[iz * nx + ix] / 255; };
  H.zoneWeights = (px, pz) => [bil(zf, px, pz, 4, 0), bil(zf, px, pz, 4, 1), bil(zf, px, pz, 4, 2), bil(zf, px, pz, 4, 3)];
  H.trackDist = (px, pz) => bil(dtr, px, pz);
  H.coastDist = (px, pz) => signedDistPolyline(px, pz, coast);
  return H;
}

// Unified ground query used by physics, placement and cameras. Road data wins inside the road cross-section.
export function makeGround(T, H) {
  const res = { y: 0, onRoad: false, surface: 'asphalt', lat: 0, fi: 0, i: -1, nx: 0, ny: 1, nz: 0 };
  return function groundAt(px, pz, hint = -1, out = res) {
    const loc = T.locate(px, pz, hint); out.i = -1; out.onRoad = false;
    if (loc) {
      const side = loc.lat < 0 ? 0 : 1, a = Math.abs(loc.lat); const hw = T.at(T.hw, loc.fi), edge = hw + T.at(T.shoulder[side], loc.fi);
      out.i = loc.i; out.fi = loc.fi; out.lat = loc.lat;
      const onBridge = T.at(T.bridge, loc.fi) > 0.5;
      if (a <= edge + (onBridge ? 0.4 : 0)) {
        out.onRoad = true; out.y = T.profileY(loc.fi, loc.lat);
        const i = loc.i;
        if (a <= hw) out.surface = (T.kerb[side][i] && a > hw - 1.0) ? 'kerb' : 'asphalt';
        else out.surface = T.sidewalk[side][i] ? 'kerb' : (T.zone[i] === 0 ? 'sand' : 'dirt');
        // normal from grade + bank
        const g = T.at(T.grade, loc.fi), b = Math.tan(T.at(T.bank, loc.fi)); const tx = T.at(T.tx, loc.fi), tz = T.at(T.tz, loc.fi), rx = T.at(T.rx, loc.fi), rz = T.at(T.rz, loc.fi);
        let nx = -(tx * g) - rx * b, nz = -(tz * g) - rz * b, ny = 1; const l = Math.hypot(nx, ny, nz); out.nx = nx / l; out.ny = ny / l; out.nz = nz / l;
        return out;
      }
    }
    out.y = H.heightAt(px, pz); H.normalAt(px, pz, _n); out.nx = _n.x; out.ny = _n.y; out.nz = _n.z;
    out.surface = out.y < 0.05 ? 'water' : (H.weightAt(H.wSand, px, pz) > 0.45 ? 'sand' : 'grass');
    return out;
  };
}
const _n = { x: 0, y: 1, z: 0 };
