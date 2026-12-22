// Owns the cars and everything they can touch. Fixed 120 Hz steps; every rare event (impact, scrape, reset) is logged.
import { clamp, mod, sat, smooth } from '../core/math.ts';
import { Barriers, SURF, TriGrid } from '../world/collider.ts';
import type { WallKind } from '../world/collider.ts';
import { Terrain } from '../world/terrain.ts';
import { Track } from '../world/track.ts';
import type { Projection } from '../world/track.ts';
import { Vehicle } from './vehicle.ts';
import type { GroundHit } from './vehicle.ts';

export const DT = 1 / 120;
export interface PhysEvent { type: 'impact' | 'car' | 'reset' | 'land'; car: number; other?: number; speed: number; kind?: WallKind; x: number; y: number; z: number; reason?: string; time: number }
export interface CarTrackState { s: number; t: number; lastS: number; lastValidS: number; offT: number; stuckT: number; flipT: number; scrape: number; scrapeKind: WallKind; scrapeX: number; scrapeZ: number; wrongWay: number; /** kind of barrier the car got through in this step */ through: string }

/** Does the piece from (x,z) to (x+dx,z+dz), given in body axes, pass through the body rectangle? */
function cuts(x: number, z: number, dx: number, dz: number, hx: number, hz: number) { let a = 0, b = 1; for (const [p, d, h] of [[x, dx, hx], [z, dz, hz]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p) >= h) return false; continue; } let u = (-h - p) / d, v = (h - p) / d; if (u > v) { const t = u; u = v; v = t; } a = Math.max(a, u); b = Math.min(b, v); if (a >= b) return false; } return true; }
const ROUND = 0.42; // radius of the body corners seen from above
export class PhysicsWorld {
  track: Track; terrain: Terrain; tris: TriGrid; bars: Barriers; cars: Vehicle[] = []; state: CarTrackState[] = []; time = 0; events: PhysEvent[] = []; onEvent: ((e: PhysEvent) => void) | null = null;
  autoReset = true; stats = { safetyResets: 0, autoResets: 0, maxWheelGap: 0, minClearance: 9, steps: 0, tunnels: 0, maxWallPen: 0, /** closest any barrier came to the middle of a car */ minCore: 9 };
  private surfCache = new Map<number, number>(); private o2: GroundHit = { x: 0, y: 1, z: 0, surf: 0 }; private n = { x: 0, y: 1, z: 0 }; private wl: number[] = []; private pl: number[] = []; private pr: Projection | undefined;
  constructor(track: Track, terrain: Terrain, tris: TriGrid, bars: Barriers) { this.track = track; this.terrain = terrain; this.tris = tris; this.bars = bars; }

  /** Dominant ground type of the open terrain, cached on a 1.5 m lattice. */
  terrainSurf(x: number, z: number) {
    const i = Math.round(x / 1.5), j = Math.round(z / 1.5), k = (i + 8192) * 16384 + j + 8192; let v = this.surfCache.get(k); if (v !== undefined) return v; const X = i * 1.5, Z = j * 1.5, p = this.track.project(X, Z), n = this.terrain.normal(X, Z), w = this.terrain.splat(X, this.terrain.height(X, Z), Z, n.y, p.s, p.t);
    const g = [w[0] + w[1], w[2] + w[3], w[4] + w[5] + w[6], w[7]]; let b = 0; for (let q = 1; q < 4; q++) if (g[q] > g[b]) b = q; v = [SURF.sand, SURF.gravel, SURF.grass, SURF.rock][b]; this.surfCache.set(k, v); return v;
  }
  /** Highest drivable surface at (x,z) not above yTop. */
  ground = (x: number, z: number, yTop: number, o: GroundHit) => {
    const y = this.terrain.height(x, z, this.n), r = this.tris.height(x, z, yTop, this.o2); if (r > y - 0.02) { o.x = this.o2.x; o.y = this.o2.y; o.z = this.o2.z; o.surf = this.o2.surf; return r; }
    o.x = this.n.x; o.y = this.n.y; o.z = this.n.z; o.surf = this.terrainSurf(x, z); return y;
  };
  /** Raycast from above the road at spline coordinates. */
  roadY(s: number, t: number) { const p = this.track.point(s, t); return this.ground(p.x, p.z, p.y + 2, { x: 0, y: 1, z: 0, surf: 0 }); }
  add(v: Vehicle) { this.cars.push(v); this.state.push({ s: 0, t: 0, lastS: 0, lastValidS: 0, offT: 0, stuckT: 0, flipT: 0, scrape: 0, scrapeKind: 'rail', scrapeX: 0, scrapeZ: 0, wrongWay: 0, through: '' }); return v; }
  spawn(i: number, s: number, t: number, speed = 0) { const c = this.cars[i], p = this.track.point(s, t); c.place(p.x, p.z, this.track.heading(s), this.ground, p.y + 2, speed); const st = this.state[i]; Object.assign(st, { s: mod(s, this.track.length), t, lastS: mod(s, this.track.length), lastValidS: mod(s, this.track.length), offT: 0, stuckT: 0, flipT: 0, scrape: 0, wrongWay: 0, through: '' }); }

  step() {
    this.time += DT; this.stats.steps++; for (const c of this.cars) c.step(DT, this.ground);
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) this.carCar(this.cars[i], this.cars[j]);
    for (const c of this.cars) this.walls(c); for (let i = 0; i < this.cars.length; i++) this.monitor(i);
  }
  private emit(e: Omit<PhysEvent, 'time'>) { const f = { ...e, time: this.time }; this.events.push(f); if (this.events.length > 4000) this.events.splice(0, 2000); this.onEvent?.(f); }

  // ---- static contacts ---------------------------------------------------------------------------------
  private walls(c: Vehicle) {
    const st = this.state[this.cars.indexOf(c)], S = c.spec, R = c.R; let rx = R[0], rz = R[6]; let l = Math.hypot(rx, rz) || 1; rx /= l; rz /= l; const bx = -rz, bz = rx; // flattened right / back axes
    const cx = c.px + bx * S.zOff, cz = c.pz + bz * S.zOff, hx = S.half[0], hz = S.half[2]; this.bars.near(cx, cz, 3.2, this.wl, this.pl); st.scrape = Math.max(0, st.scrape - DT * 9);
    const lo = c.py - S.comH + 0.15, hi = c.py + 0.7;
    // Every body corner behind a wall is noted first. A corner belongs to the walls it has just crossed; one that was behind a line all along merely passed its end.
    const V = c.prev; let r0x = 1 - 2 * (V.qy * V.qy + V.qz * V.qz), r0z = 2 * (V.qx * V.qz - V.qw * V.qy); l = Math.hypot(r0x, r0z) || 1; r0x /= l; r0z /= l; const c0x = V.px - r0z * S.zOff, c0z = V.pz + r0x * S.zOff, H = this.found; H.length = 0;
    for (const id of this.wl) {
      const w = this.bars.walls[id]; if (hi < w.y0 || lo > w.y1) continue; let nx = w.nx, nz = w.nz; if ((V.px - w.ax) * nx + (V.pz - w.az) * nz < 0) { if (w.kind === 'building') continue; nx = -nx; nz = -nz; } // houses are met from outside only const dc = (cx - w.ax) * nx + (cz - w.az) * nz, reach = Math.abs(rx * nx + rz * nz) * hx + Math.abs(bx * nx + bz * nz) * hz; if (dc - reach >= 0 || dc < -1.4) continue;
      const pax = (w.ax - cx) * rx + (w.az - cz) * rz, paz = (w.ax - cx) * bx + (w.az - cz) * bz, tx = w.bx - w.ax, tz = w.bz - w.az, L = Math.hypot(tx, tz), ux = tx / L, uz = tz / L; if (!cuts(pax, paz, tx * rx + tz * rz, tx * bx + tz * bz, hx, hz)) continue; const ea = -this.bars.reach(w, 0, V.px, V.pz), eb = L + this.bars.reach(w, 1, V.px, V.pz);
      for (let k = 0; k < 4; k++) { const a = k & 1 ? hx : -hx, b = k & 2 ? hz : -hz, X = cx + rx * a + bx * b, Z = cz + rz * a + bz * b, d = -((X - w.ax) * nx + (Z - w.az) * nz), e = (X - w.ax) * ux + (Z - w.az) * uz; if (d <= 0 || e < ea || e > eb) continue; const was = -((c0x + r0x * a - r0z * b - w.ax) * nx + (c0z + r0z * a + r0x * b - w.az) * nz); H.push({ id, k, X, Z, d, nx, nz, fresh: was < 0.25 }); }
    }
    for (const id of this.wl) {
      let sx = 0, sz = 0, sw = 0, pen = 0, nx = 0, nz = 0; for (const h of H) { if (h.id !== id || H.some(o => o !== h && o.k === h.k && (h.fresh ? false : o.fresh || o.d < h.d))) continue; const q = h.d + 0.004; sx += h.X * q; sz += h.Z * q; sw += q; pen = Math.max(pen, h.d); nx = h.nx; nz = h.nz; }
      if (sw > 0) { this.stats.maxWallPen = Math.max(this.stats.maxWallPen, pen); this.hitStatic(c, st, sx / sw, sz / sw, nx, nz, pen, this.bars.walls[id].kind); }
    }
    for (const id of this.pl) {
      const p = this.bars.posts[id]; if (hi < p.y0 || lo > p.y1) continue; const dx = p.x - cx, dz = p.z - cz, a = dx * rx + dz * rz, b = dx * bx + dz * bz, ix = hx - ROUND, iz = hz - ROUND, qa = clamp(a, -ix, ix), qb = clamp(b, -iz, iz); let ea = a - qa, eb = b - qb, d = Math.hypot(ea, eb), pen: number; // the bumper corners are round: a post that clips one pushes the car aside
      if (d > 1e-5) { pen = p.r + ROUND - d; if (pen <= 0) continue; ea /= d; eb /= d; } else { const da = hx - Math.abs(a), db = hz - Math.abs(b); if (da < db) { ea = Math.sign(a) || 1; eb = 0; pen = da + p.r; } else { ea = 0; eb = Math.sign(b) || 1; pen = db + p.r; } }
      const ra = qa + (d > 1e-5 ? ea * ROUND : 0), rb = qb + (d > 1e-5 ? eb * ROUND : 0); this.hitStatic(c, st, cx + rx * ra + bx * rb, cz + rz * ra + bz * rb, -(rx * ea + bx * eb), -(rz * ea + bz * eb), pen, p.kind);
    }
    st.through ||= this.crossed(c, lo, hi);
  }
  private found: { id: number; k: number; X: number; Z: number; d: number; nx: number; nz: number; fresh: boolean }[] = [];
  /** Runs after every contact of the step is resolved: did the middle of the car still get across a barrier that stands in its way?
   *  Whoever comes down on an obstacle from above did not go through it. */
  private crossed(c: Vehicle, lo: number, hi: number) {
    const x0 = c.prev.px, z0 = c.prev.pz, dx = c.px - x0, dz = c.pz - z0, q = dx * dx + dz * dz, S = this.stats, lo0 = c.prev.py - c.spec.comH + 0.15; if (q < 1e-12) return '';
    for (const id of this.wl) { const w = this.bars.walls[id]; if (hi < w.y0 || lo > w.y1) continue; const ex = w.bx - w.ax, ez = w.bz - w.az, d = dx * ez - dz * ex, m = clamp(((c.px - w.ax) * ex + (c.pz - w.az) * ez) / (ex * ex + ez * ez), 0, 1); S.minCore = Math.min(S.minCore, Math.hypot(c.px - w.ax - ex * m, c.pz - w.az - ez * m)); if (Math.abs(d) < 1e-12) continue; const t = ((w.ax - x0) * ez - (w.az - z0) * ex) / d, u = ((w.ax - x0) * dz - (w.az - z0) * dx) / d; if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && lo0 <= w.y1) return w.kind; }
    for (const id of this.pl) { const p = this.bars.posts[id]; if (hi < p.y0 || lo > p.y1 || lo0 > p.y1 || Math.hypot(p.x - x0, p.z - z0) < p.r) continue; const k = clamp(((p.x - x0) * dx + (p.z - z0) * dz) / q, 0, 1); if (Math.hypot(p.x - x0 - dx * k, p.z - z0 - dz * k) < p.r) return p.kind; }
    return '';
  }
  private hitStatic(c: Vehicle, st: CarTrackState, x: number, z: number, nx: number, nz: number, pen: number, kind: WallKind) {
    const soft = kind === 'rail' ? 0.12 : 0.2, tang = Math.abs(c.vx * -nz + c.vz * nx), v = c.contact(x - c.px, 0.0, z - c.pz, nx, 0, nz, Math.min(pen, 0.5), 0.12, soft); c.wallContact = 0.5; if (tang > 1.5) { st.scrape = clamp(tang / 25, st.scrape, 1); st.scrapeKind = kind; st.scrapeX = x; st.scrapeZ = z; }
    if (v > 1.4) { c.lastImpact = this.time; this.emit({ type: 'impact', car: c.id, speed: v, kind, x, y: c.py, z }); }
  }

  // ---- car against car ----------------------------------------------------------------------------------
  private carCar(a: Vehicle, b: Vehicle) {
    const dx0 = b.px - a.px, dz0 = b.pz - a.pz; if (dx0 * dx0 + dz0 * dz0 > 26 || Math.abs(a.py - b.py) > 1.5) return; const box = (c: Vehicle) => { let rx = c.R[0], rz = c.R[6]; const l = Math.hypot(rx, rz) || 1; rx /= l; rz /= l; return { rx, rz, bx: -rz, bz: rx, x: c.px - rz * c.spec.zOff, z: c.pz + rx * c.spec.zOff, h: c.spec.half }; }; const A = box(a), B = box(b), dx = B.x - A.x, dz = B.z - A.z;
    let pen = Infinity, nx = 0, nz = 0; for (const [ex, ez] of [[A.rx, A.rz], [A.bx, A.bz], [B.rx, B.rz], [B.bx, B.bz]]) { const ra = Math.abs(A.rx * ex + A.rz * ez) * A.h[0] + Math.abs(A.bx * ex + A.bz * ez) * A.h[2], rb = Math.abs(B.rx * ex + B.rz * ez) * B.h[0] + Math.abs(B.bx * ex + B.bz * ez) * B.h[2], d = dx * ex + dz * ez, o = ra + rb - Math.abs(d); if (o <= 0) return; if (o < pen) { pen = o; const s = d < 0 ? -1 : 1; nx = ex * s; nz = ez * s; } }
    let sx = 0, sz = 0, n = 0; for (const [P, Q] of [[A, B], [B, A]]) for (let k = 0; k < 4; k++) { const u = (k & 1 ? 1 : -1) * P.h[0], v = (k & 2 ? 1 : -1) * P.h[2], X = P.x + P.rx * u + P.bx * v, Z = P.z + P.rz * u + P.bz * v, ex = X - Q.x, ez = Z - Q.z; if (Math.abs(ex * Q.rx + ez * Q.rz) <= Q.h[0] + 0.02 && Math.abs(ex * Q.bx + ez * Q.bz) <= Q.h[2] + 0.02) { sx += X; sz += Z; n++; } } if (!n) { sx = (A.x + B.x) / 2; sz = (A.z + B.z) / 2; n = 1; } sx /= n; sz /= n;
    const ma = 1 / a.spec.mass, mb = 1 / b.spec.mass, k = pen / (ma + mb) * 0.9; a.px -= nx * k * ma; a.pz -= nz * k * ma; b.px += nx * k * mb; b.pz += nz * k * mb; const ax = sx - a.px, az = sz - a.pz, bx = sx - b.px, bz = sz - b.pz, va = a.velAt(ax, 0, az), vax = va[0], vaz = va[2], vb = b.velAt(bx, 0, bz), rvx = vb[0] - vax, rvz = vb[2] - vaz, vn = rvx * nx + rvz * nz; if (vn >= 0) return;
    const ca = az * nx - ax * nz, cb = bz * nx - bx * nz, K = ma + mb + ca * ca / a.spec.inertia[1] + cb * cb / b.spec.inertia[1], j = -(1.12) * vn / K; a.impulse(ax, 0, az, -nx * j, 0, -nz * j); b.impulse(bx, 0, bz, nx * j, 0, nz * j); const tx = -nz, tz = nx, vt = rvx * tx + rvz * tz, jt = clamp(-vt / K, -0.16 * j, 0.16 * j); a.impulse(ax, 0, az, -tx * jt, 0, -tz * jt); b.impulse(bx, 0, bz, tx * jt, 0, tz * jt);
    if (-vn > 0.9) this.emit({ type: 'car', car: a.id, other: b.id, speed: -vn, x: sx, y: a.py, z: sz });
  }

  // ---- runtime invariants and automatic recovery -----------------------------------------------------------
  private monitor(i: number) {
    const c = this.cars[i], st = this.state[i], T = this.track, p = this.pr = T.project(c.px, c.pz, st.s, 40, this.pr); st.lastS = st.s; st.s = p.s; st.t = p.t; const o = this.o2; const gy = this.ground(c.px, c.pz, c.py + 1.2, o), clear = c.py - gy; const bad = !Number.isFinite(c.px + c.py + c.pz + c.vx + c.vy + c.vz + c.qw);
    if (this.stats.steps % 4 === 0) { this.stats.minClearance = Math.min(this.stats.minClearance, clear); if (c.airT < 0.05) for (const w of c.wheels) this.stats.maxWheelGap = Math.max(this.stats.maxWheelGap, w.grounded ? 0 : w.airY); }
    if (bad || clear < -0.5 || c.py < -6 || Math.abs(c.px) > 2500 || Math.abs(c.pz) > 2500) { this.stats.safetyResets++; this.recover(i, 'below-ground'); return; }
    if (st.through) { this.stats.tunnels++; this.stats.safetyResets++; this.recover(i, 'through-' + st.through); return; }
    const off = Math.abs(p.t) - p.f.hw, up = c.R[4]; if (off < 1.5 && up > 0.6) st.lastValidS = p.s; st.offT = off > 4 ? st.offT + DT : 0; st.flipT = up < 0.35 ? st.flipT + DT : 0; const moving = Math.hypot(c.vx, c.vz); st.stuckT = !c.frozen && moving < 0.8 && c.ctl.throttle > 0.3 ? st.stuckT + DT : 0;
    const f = p.f, along = c.vx * f.tx + c.vz * f.tz; st.wrongWay = along < -4 ? st.wrongWay + DT : 0; if (!this.autoReset) return; const why = st.offT > 3 ? 'off-track' : st.flipT > 2 ? 'flipped' : st.stuckT > 3 ? 'stuck' : ''; if (why) { this.stats.autoResets++; this.recover(i, why); }
  }
  recover(i: number, reason: string) {
    const st = this.state[i], c = this.cars[i]; let s = st.lastValidS; for (let k = 0; k < 12; k++) { const p = this.track.point(s, 0); if (!this.cars.some((o, j) => j !== i && Math.hypot(o.px - p.x, o.pz - p.z) < 7)) break; s -= 8; } const nitro = c.nitro; this.spawn(i, s, 0, 9); c.nitro = nitro; const p = this.track.point(s, 0); this.emit({ type: 'reset', car: c.id, speed: 0, reason, x: p.x, y: p.y, z: p.z });
  }
}
export { sat, smooth };
