// Implicit-surface toolkit for the car bodies: C2 splines, blends, 2D outline distances and a feature-preserving mesher.
// Car space: x right, y up from the ground, z backwards (front axle at negative z). Only x >= 0 is modelled, then mirrored.
export type V3 = [number, number, number]; export type P2 = [number, number]; export type Fn3 = (x: number, y: number, z: number) => number;

/** Natural cubic spline through (t, v) pairs with linear extrapolation. */
export function sp(P: P2[]) {
  const n = P.length, x = P.map(p => p[0]), y = P.map(p => p[1]), m = new Float64Array(n), u = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) { const s = (x[i] - x[i - 1]) / (x[i + 1] - x[i - 1]), p = s * m[i - 1] + 2; m[i] = (s - 1) / p; u[i] = (6 * ((y[i + 1] - y[i]) / (x[i + 1] - x[i]) - (y[i] - y[i - 1]) / (x[i] - x[i - 1])) / (x[i + 1] - x[i - 1]) - s * u[i - 1]) / p; }
  for (let i = n - 2; i >= 0; i--) m[i] = m[i] * m[i + 1] + u[i]; const h0 = x[1] - x[0], s0 = (y[1] - y[0]) / h0 - h0 * (2 * m[0] + m[1]) / 6, h1 = x[n - 1] - x[n - 2], s1 = (y[n - 1] - y[n - 2]) / h1 + h1 * (m[n - 2] + 2 * m[n - 1]) / 6;
  return (t: number) => { if (t <= x[0]) return y[0] + s0 * (t - x[0]); if (t >= x[n - 1]) return y[n - 1] + s1 * (t - x[n - 1]); let i = 0; while (x[i + 1] < t) i++; const h = x[i + 1] - x[i], a = (x[i + 1] - t) / h, b = (t - x[i]) / h; return a * y[i] + b * y[i + 1] + ((a * a * a - a) * m[i] + (b * b * b - b) * m[i + 1]) * h * h / 6; };
}
/** Cubic smooth minimum / maximum (curvature continuous). k = blend width. */
export const cmin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * h * k / 6; };
export const cmax = (a: number, b: number, k: number) => -cmin(-a, -b, k);
/** Circular fillet of radius r on the edge of an intersection. */
export const rmax = (a: number, b: number, r: number) => { const u = Math.max(r + a, 0), v = Math.max(r + b, 0); return Math.min(-r, Math.max(a, b)) + Math.sqrt(u * u + v * v); };
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const ss = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const gauss = (v: number, w: number) => Math.exp(-(v * v) / (w * w));

/** Closed outline with rounded corners; returns a signed distance, positive inside. */
export function outline(pts: (P2 | [number, number, number])[], round = 0.02) {
  const n = pts.length, Q: P2[] = []; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], r = (b as number[])[2] ?? round, d0 = Math.hypot(a[0] - b[0], a[1] - b[1]), d1 = Math.hypot(c[0] - b[0], c[1] - b[1]), u: P2 = [(a[0] - b[0]) / d0, (a[1] - b[1]) / d0], v: P2 = [(c[0] - b[0]) / d1, (c[1] - b[1]) / d1], cs = u[0] * v[0] + u[1] * v[1], ang = Math.acos(Math.max(-1, Math.min(1, cs))); let t = r / Math.tan(ang / 2); t = Math.min(t, d0 * 0.49, d1 * 0.49); if (r <= 0 || t < 1e-4 || ang > 3.12) { Q.push([b[0], b[1]]); continue; } const p: P2 = [b[0] + u[0] * t, b[1] + u[1] * t], q: P2 = [b[0] + v[0] * t, b[1] + v[1] * t], m = Math.max(3, Math.ceil((Math.PI - ang) / 0.16)); for (let k = 0; k <= m; k++) { const s = k / m, w = 1 - s; Q.push([p[0] * w * w + 2 * b[0] * s * w + q[0] * s * s, p[1] * w * w + 2 * b[1] * s * w + q[1] * s * s]); } }
  const N = Q.length; const f = (x: number, y: number) => { let d = Infinity, c = false; for (let i = 0, j = N - 1; i < N; j = i++) { const a = Q[j], b = Q[i], dx = b[0] - a[0], dy = b[1] - a[1], px = x - a[0], py = y - a[1], t = clamp01((px * dx + py * dy) / (dx * dx + dy * dy + 1e-12)), ex = px - dx * t, ey = py - dy * t; d = Math.min(d, ex * ex + ey * ey); if (b[1] > y !== a[1] > y && x < (a[0] - b[0]) * (y - b[1]) / (a[1] - b[1]) + b[0]) c = !c; } return (c ? 1 : -1) * Math.sqrt(d); };
  return Object.assign(f, { pts: Q });
}

export interface Shell { pos: number[]; nor: number[]; idx: number[]; id: string }
export const shell = (id: string): Shell => ({ id, pos: [], nor: [], idx: [] });
const E = 0.0006;
export function grad(f: Fn3, x: number, y: number, z: number): V3 { return [(f(x + E, y, z) - f(x - E, y, z)) / (2 * E), (f(x, y + E, z) - f(x, y - E, z)) / (2 * E), (f(x, y, z + E) - f(x, y, z - E)) / (2 * E)]; }
export function normalAt(f: Fn3, x: number, y: number, z: number): V3 { const g = grad(f, x, y, z); if (x < 1e-6) g[0] = 0; const l = Math.hypot(g[0], g[1], g[2]) || 1; return [g[0] / l, g[1] / l, g[2] / l]; }
/** Newton projection onto f = level; vertices on the centre plane stay there. */
export function project(f: Fn3, p: V3, it = 3, level = 0): V3 { let [x, y, z] = p; const c = x < 1e-6; for (let i = 0; i < it; i++) { const v = f(x, y, z) - level; if (Math.abs(v) < 1e-6) break; const g = grad(f, x, y, z); if (c) g[0] = 0; const l2 = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] + 1e-9, k = Math.max(-0.05, Math.min(0.05, v / Math.sqrt(l2))) / Math.sqrt(l2); x -= g[0] * k; y -= g[1] * k; z -= g[2] * k; } return [c ? 0 : x, y, z]; }

/** Dual contouring on a uniform grid: smooth regions are projected onto the surface, creases are placed by a small QEF. */
export function mesh(f: Fn3, box: { x1: number; y0: number; y1: number; z0: number; z1: number }, h: number, id = 'body'): Shell {
  // the first cell layer straddles x = 0, so its vertices land on the symmetry plane
  const nx = Math.ceil(box.x1 / h) + 2, ny = Math.ceil((box.y1 - box.y0) / h) + 1, nz = Math.ceil((box.z1 - box.z0) / h) + 1, X = (i: number) => (i - 0.5) * h, Y = (j: number) => box.y0 + j * h, Z = (k: number) => box.z0 + k * h; const D = new Float32Array(nx * ny * nz), at = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
  const c = 4; for (let k0 = 0; k0 < nz; k0 += c) for (let j0 = 0; j0 < ny; j0 += c) for (let i0 = 0; i0 < nx; i0 += c) { const v = f(Math.abs(X(i0 + 1.5)), Y(j0 + 1.5), Z(k0 + 1.5)), far = Math.abs(v) > h * 8; for (let k = k0; k < Math.min(nz, k0 + c); k++) for (let j = j0; j < Math.min(ny, j0 + c); j++) for (let i = i0; i < Math.min(nx, i0 + c); i++) D[at(i, j, k)] = far ? v : f(Math.abs(X(i)), Y(j), Z(k)); }
  const out = shell(id), cell = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0; const d: number[] = []; for (let q = 0; q < 8; q++) { const v = D[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; d.push(v); if (v < 0) mask |= 1 << q; } if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; const P: V3[] = []; for (const [a, b] of EDGES) { const u = d[a], v = d[b]; if (u < 0 === v < 0) continue; const t = u / (u - v), x = X(i + (a & 1) + ((b & 1) - (a & 1)) * t), y = Y(j + ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t), z = Z(k + (a >> 2) + ((b >> 2) - (a >> 2)) * t); P.push([x, y, z]); sx += x; sy += y; sz += z; n++; }
    const mid: V3 = [sx / n, sy / n, sz / n], sym = i === 0; if (sym) mid[0] = 0; let v: V3 = mid; const g0 = normalAt(f, Math.abs(mid[0]), mid[1], mid[2]); let spread = 1; const N: V3[] = []; for (const p of P) { const g = normalAt(f, Math.abs(p[0]), p[1], p[2]); if (p[0] < 0) g[0] = -g[0]; N.push(g); spread = Math.min(spread, g[0] * g0[0] + g[1] * g0[1] + g[2] * g0[2]); }
    if (spread < 0.965) { // crease: least-squares point on all tangent planes, regularised towards the centre
      let a = 0.06, b = 0, c0 = 0, e = 0.06, g = 0, l = 0.06, r0 = 0, r1 = 0, r2 = 0; for (let q = 0; q < P.length; q++) { const m = N[q], w = m[0] * (P[q][0] - mid[0]) + m[1] * (P[q][1] - mid[1]) + m[2] * (P[q][2] - mid[2]); a += m[0] * m[0]; b += m[0] * m[1]; c0 += m[0] * m[2]; e += m[1] * m[1]; g += m[1] * m[2]; l += m[2] * m[2]; r0 += m[0] * w; r1 += m[1] * w; r2 += m[2] * w; }
      const det = a * (e * l - g * g) - b * (b * l - g * c0) + c0 * (b * g - e * c0); let dx = (r0 * (e * l - g * g) - b * (r1 * l - g * r2) + c0 * (r1 * g - e * r2)) / det, dy = (a * (r1 * l - r2 * g) - r0 * (b * l - g * c0) + c0 * (b * r2 - r1 * c0)) / det, dz = (a * (e * r2 - g * r1) - b * (b * r2 - r1 * c0) + r0 * (b * g - e * c0)) / det; const m = Math.hypot(dx, dy, dz), lim = h * 0.9; if (m > lim) { dx *= lim / m; dy *= lim / m; dz *= lim / m; } v = [sym ? 0 : Math.max(mid[0] + dx, 0.0), mid[1] + dy, mid[2] + dz]; v = project(f, v, 2);
    } else v = project(f, [Math.max(0, mid[0]), mid[1], mid[2]], 3);
    if (sym) v[0] = 0; const nn = normalAt(f, v[0], v[1], v[2]); cell[at(i, j, k)] = out.pos.length / 3; out.pos.push(...v); out.nor.push(...nn);
  }
  const quad = (a: number, b: number, c1: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c1 < 0 || d < 0) return; const p = (q: number) => [out.pos[q * 3], out.pos[q * 3 + 1], out.pos[q * 3 + 2]], A = p(a), B = p(b), C = p(c1), Q = p(d), l1 = (A[0] - C[0]) ** 2 + (A[1] - C[1]) ** 2 + (A[2] - C[2]) ** 2, l2 = (B[0] - Q[0]) ** 2 + (B[1] - Q[1]) ** 2 + (B[2] - Q[2]) ** 2; const t = l1 <= l2 ? [a, b, c1, a, c1, d] : [a, b, d, b, c1, d]; if (flip) for (let i = 0; i < 6; i += 3) { const s = t[i]; t[i] = t[i + 1]; t[i + 1] = s; } out.idx.push(...t); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const v = D[at(i, j, k)] < 0; if (D[at(i + 1, j, k)] < 0 !== v) quad(cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i, j - 1, k)], !v); if (i > 0) { if (D[at(i, j + 1, k)] < 0 !== v) quad(cell[at(i - 1, j, k - 1)], cell[at(i - 1, j, k)], cell[at(i, j, k)], cell[at(i, j, k - 1)], !v); if (D[at(i, j, k + 1)] < 0 !== v) quad(cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i, j, k)], cell[at(i - 1, j, k)], !v); } }
  return out;
}
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

/** Keeps the part of a shell where g >= level. New vertices are refined onto both the surface and the cut curve. */
export function clip(s: Shell, g: Fn3, level: number, f: Fn3 | null, id = s.id): Shell {
  const n = s.pos.length / 3, v = new Float64Array(n); for (let i = 0; i < n; i++) v[i] = g(s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]) - level; const o = shell(id), map = new Int32Array(n).fill(-1), cut = new Map<number, number>();
  const keep = (i: number) => { if (map[i] < 0) { map[i] = o.pos.length / 3; o.pos.push(s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]); o.nor.push(s.nor[i * 3], s.nor[i * 3 + 1], s.nor[i * 3 + 2]); } return map[i]; };
  const mid = (a: number, b: number) => { const k = a < b ? a * n + b : b * n + a; let r = cut.get(k); if (r !== undefined) return r; let t0 = 0, t1 = 1, va = v[a], vb = v[b], p: V3 = [0, 0, 0]; const A: V3 = [s.pos[a * 3], s.pos[a * 3 + 1], s.pos[a * 3 + 2]], B: V3 = [s.pos[b * 3], s.pos[b * 3 + 1], s.pos[b * 3 + 2]]; for (let it = 0; it < 6; it++) { const t = Math.abs(va - vb) > 1e-12 ? t0 + (t1 - t0) * va / (va - vb) : (t0 + t1) / 2; p = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; if (f) p = project(f, p, 2); const w = g(p[0], p[1], p[2]) - level; if (Math.abs(w) < 2e-5) break; if (w > 0 === va > 0) { t0 = t; va = w; } else { t1 = t; vb = w; } }
    r = o.pos.length / 3; o.pos.push(...p); const N = f ? normalAt(f, p[0], p[1], p[2]) : null; if (N) o.nor.push(...N); else { let x = s.nor[a * 3] + s.nor[b * 3], y = s.nor[a * 3 + 1] + s.nor[b * 3 + 1], z = s.nor[a * 3 + 2] + s.nor[b * 3 + 2]; const l = Math.hypot(x, y, z) || 1; o.nor.push(x / l, y / l, z / l); } cut.set(k, r); return r; };
  for (let t = 0; t < s.idx.length; t += 3) { const I = [s.idx[t], s.idx[t + 1], s.idx[t + 2]], c = (v[I[0]] >= 0 ? 1 : 0) + (v[I[1]] >= 0 ? 1 : 0) + (v[I[2]] >= 0 ? 1 : 0); if (c === 0) continue; if (c === 3) { o.idx.push(keep(I[0]), keep(I[1]), keep(I[2])); continue; } while ((c === 1) !== (v[I[0]] >= 0) || (c === 2 && v[I[0]] >= 0)) I.push(I.shift()!); if (c === 1) o.idx.push(keep(I[0]), mid(I[0], I[1]), mid(I[0], I[2])); else { const a = mid(I[0], I[1]), b = mid(I[0], I[2]); o.idx.push(a, keep(I[1]), keep(I[2]), a, keep(I[2]), b); } }
  return o;
}
/** Boundary edges (directed so the surface is on their left), without the symmetry seam. */
export function boundary(s: Shell): [number, number][] { const m = new Map<string, [number, number]>(); for (let t = 0; t < s.idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = s.idx[t + e], b = s.idx[t + (e + 1) % 3]; if (a === b) continue; if (m.has(b + ',' + a)) m.delete(b + ',' + a); else m.set(a + ',' + b, [a, b]); } return [...m.values()].filter(([a, b]) => !(s.pos[a * 3] < 1e-6 && s.pos[b * 3] < 1e-6)); }
/** Folds the edges of a panel inwards: gives sheet metal its thickness and closes the shut line behind it. */
export function hem(s: Shell, depth: number, ret = 0, id = 'hem', where?: Fn3): Shell {
  const o = shell(id), B = boundary(s), vn = new Map<number, V3>(); for (const [a, b] of B) { const e: V3 = [s.pos[b * 3] - s.pos[a * 3], s.pos[b * 3 + 1] - s.pos[a * 3 + 1], s.pos[b * 3 + 2] - s.pos[a * 3 + 2]], N: V3 = [s.nor[a * 3], s.nor[a * 3 + 1], s.nor[a * 3 + 2]]; const w: V3 = [e[1] * N[2] - e[2] * N[1], e[2] * N[0] - e[0] * N[2], e[0] * N[1] - e[1] * N[0]]; for (const q of [a, b]) { const c = vn.get(q) ?? [0, 0, 0]; c[0] += w[0]; c[1] += w[1]; c[2] += w[2]; vn.set(q, c); } } // outward direction in the panel's tangent plane
  for (const [a, b] of B) { if (where && where(s.pos[a * 3], s.pos[a * 3 + 1], s.pos[a * 3 + 2]) < 0) continue; const base = o.pos.length / 3; for (const q of [a, b]) { const c = vn.get(q)!, l = Math.hypot(...c) || 1, u = c.map(v => v / l), N = [s.nor[q * 3], s.nor[q * 3 + 1], s.nor[q * 3 + 2]], p = [s.pos[q * 3], s.pos[q * 3 + 1], s.pos[q * 3 + 2]]; if (p[0] < 1e-6) u[0] = 0; o.pos.push(p[0], p[1], p[2], p[0] - N[0] * depth, p[1] - N[1] * depth, p[2] - N[2] * depth); o.nor.push(u[0], u[1], u[2], u[0], u[1], u[2]); if (ret) { o.pos.push(p[0] - N[0] * depth, p[1] - N[1] * depth, p[2] - N[2] * depth, p[0] - N[0] * depth * 1.15 + u[0] * ret, p[1] - N[1] * depth * 1.15 + u[1] * ret, p[2] - N[2] * depth * 1.15 + u[2] * ret); o.nor.push(...N, ...N); } } const k = ret ? 4 : 2; o.idx.push(base, base + 1, base + k, base + k, base + 1, base + k + 1); if (ret) o.idx.push(base + 2, base + 3, base + 6, base + 6, base + 3, base + 7); }
  return o;
}
/** Copies a shell shifted along its normals (glass behind the frame, trim in front of it). */
export function offset(s: Shell, d: number, id = s.id): Shell { const o: Shell = { id, pos: s.pos.slice(), nor: s.nor.slice(), idx: s.idx.slice() }; for (let i = 0; i < o.pos.length; i++) o.pos[i] += s.nor[i] * d; for (let i = 0; i < o.pos.length; i += 3) if (s.pos[i] < 1e-6) o.pos[i] = 0; return o; }
export function join(id: string, ...L: Shell[]): Shell { const o = shell(id); for (const s of L) { const b = o.pos.length / 3; for (const v of s.pos) o.pos.push(v); for (const v of s.nor) o.nor.push(v); for (const v of s.idx) o.idx.push(v + b); } return o; }
/** Mirrors the half model and welds it on the centre plane. */
export function mirror(s: Shell): Shell { const n = s.pos.length / 3, o: Shell = { id: s.id, pos: s.pos.slice(), nor: s.nor.slice(), idx: s.idx.slice() }, m = new Int32Array(n); for (let i = 0; i < n; i++) { if (s.pos[i * 3] < 1e-6) { m[i] = i; continue; } m[i] = o.pos.length / 3; o.pos.push(-s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]); o.nor.push(-s.nor[i * 3], s.nor[i * 3 + 1], s.nor[i * 3 + 2]); } for (let t = 0; t < s.idx.length; t += 3) o.idx.push(m[s.idx[t]], m[s.idx[t + 2]], m[s.idx[t + 1]]); return o; }
