// From the cursor to the world and back: what is under it, where a point on screen really is, and where a throw will go.
import type { Line } from '../render/renderer.ts';
import { AU } from '../sim/catalog.ts';
import { G } from '../sim/materials.ts';
import { type V3, add, clamp, cross, dist, dot, len, lerp, mad, mul, norm, perp, sub } from '../math.ts';
import type { App } from './app.ts';
import { ScaleMap } from './scale.ts';
import type { Body } from './world.ts';

export interface Hit { body: Body; /** true position of the point, and the outward normal there */ at: V3; n: V3; /** the same point as drawn, relative to the camera */ seen: V3 }
export interface Flight { /** positions relative to the frame body, which stands where it is now */ points: V3[]; frame: Body | null; hit: { body: Body; speed: number; angle: number; time: number; at: V3; u: V3 } | null; /** closest approach to the wanted target */ near: { d: number; r: V3; u: V3; time: number } | null; time: number }

interface Mote { x: V3; v: V3; m: number; r: number; b: Body | null }

export class Aim {
  constructor(private app: App) {}
  private get world() { return this.app.world; }

  /** The body under the cursor and the point touched on it. */
  hit(x: number, y: number, slack = 14): Hit | null {
    const { app } = this, b = app.pick(x, y, slack); if (!b) return null; const d = app.scale.drawn.get(b)!, c = sub(d.x, app.camPos), r = app.ray(x, y), t = dot(c, r), q = t * t - dot(c, c) + d.R * d.R;
    // beside the disc the nearest point of its edge counts
    const seen = q > 0 ? mul(r, t - Math.sqrt(q)) : add(c, mul(norm(sub(mul(r, t), c)), d.R)), n = norm(sub(seen, c)); return { body: b, at: mad(b.pos, n, b.radius), n, seen };
  }
  /** Where the cursor meets a plane given in drawn space, relative to the camera. */
  plane(x: number, y: number, p: V3, n: V3): V3 | null { const r = this.app.ray(x, y), k = dot(r, n); if (Math.abs(k) < 0.02) return null; const t = dot(p, n) / k; return t > 0 && t < 400 * AU ? mul(r, t) : null; }
  /** Point under the cursor in the plane facing the viewer at the depth of a drawn point. */
  facing(x: number, y: number, p: V3): V3 { return this.plane(x, y, p, this.app.cam.fwd) ?? p; }
  /** Point under the cursor in the plane of the orbits at the height of a drawn point; at grazing views the facing plane helps out. */
  level(x: number, y: number, p: V3): V3 {
    const a = this.plane(x, y, p, [0, 0, 1]), f = this.facing(x, y, p), k = Math.abs(this.app.cam.fwd[2]); if (!a || k < 0.12) return [f[0], f[1], p[2]]; const D = len(p) * 4 + 1; return len(a) > D ? mul(norm(a), D) : a;
  }

  /** True position of a point given relative to the camera as drawn. Exact near bodies, consistent with their drawing far away. */
  truth(seen: V3, radius = 0, drawnR = 0): V3 {
    const { scale } = this.app, o = this.world.origin, x = add(seen, this.app.camPos); if (scale.w < 1e-4) { const n = this.nearest(x); if (n) { const d = scale.drawn.get(n)!; return mad(n.pos, sub(x, d.x), 1 / d.k); } return add(o, x); }
    const r = len(x); let lo = 0, hi = 500 * AU; const f = (t: number) => t * Math.exp(scale.w * Math.log(Math.max(ScaleMap.compress(t), 1e-9) / Math.max(t, 1e-9))); for (let i = 0; i < 60; i++) { const m = i < 20 ? Math.sqrt(Math.max(lo, 1e-3) * hi) : (lo + hi) / 2; if (f(m) < r) lo = m; else hi = m; }
    let p = add(o, mul(x, r > 0 ? (lo + hi) / 2 / r : 1)); const host = this.nearest(x); if (!host) return p;
    // close to a body its neighbours are spread out: walk towards the place that is drawn under the cursor
    for (let i = 0; i < 14; i++) { const q = scale.point(p, o, [host], radius, drawnR), e = sub(x, q), dp = sub(p, host.pos), dq = sub(q, scale.drawn.get(host)!.x), k = clamp(len(dp) / Math.max(len(dq), 1e-9), 1e-6, 1e6); p = mad(p, e, 0.8 * k); if (len(e) < 1e-4 * len(seen)) break; } return p;
  }
  private nearest(x: V3): Body | undefined { let b: Body | undefined, s = Infinity; for (const o of this.world.bodies) { if (!o.alive || o.leaving) continue; const d = this.app.scale.drawn.get(o); if (!d) continue; const q = dist(d.x, x) / Math.max(d.R, 1e-9); if (q < s) { s = q; b = o; } } return s < 60 ? b : undefined; }

  // ---------------------------------------------------------------- where will it go
  /** The bodies that matter for a flight: everything heavy, and the whole family of whatever is aimed at. */
  private cast(p: { pos: V3; vel: V3; mass: number; radius: number }, self: Body | null, target: Body | null, horizon: number): Mote[] {
    const w = this.world, host = target ? w.hostOf(target) : undefined, out: Mote[] = [], here = w.bodies.filter((b) => b.alive && !b.leaving && b !== self);
    // a moon counts if it makes its planet swing by a noticeable part of the planet's radius, and if following it so long is affordable
    const swings = (b: Body, t: Body) => { const a = dist(b.pos, t.pos); return (b.mass / t.mass) * a > 0.03 * t.radius && horizon < 3200 * 0.1 * Math.sqrt(a ** 3 / (G * this.app.nbody.gravity * (t.mass + b.mass) + 1e-12)); };
    const family = (b: Body) => b === target || b === host || (target && w.hostOf(b) === target && swings(b, target)) || (host && host.kind !== 'star' && w.hostOf(b) === host && horizon < 3e3); let top = 0; for (const b of here) top = Math.max(top, b.mass / dist(b.pos, p.pos) ** 2);
    for (const b of here) if (family(b) || b.kind === 'star' || b.kind === 'blackhole' || b.mass / dist(b.pos, p.pos) ** 2 > 2e-5 * top || b.mass > 0.3) out.push({ x: [...b.pos] as V3, v: [...b.vel] as V3, m: G * this.app.nbody.gravity * b.mass, r: b.radius, b }); out.push({ x: [...p.pos] as V3, v: [...p.vel] as V3, m: G * this.app.nbody.gravity * p.mass, r: p.radius, b: null }); return out;
  }
  /** Flies the throw ahead of time under the same gravity. Stops at contact, or when the horizon is reached. */
  predict(p: { pos: V3; vel: V3; mass: number; radius: number }, self: Body | null, target: Body | null, horizon: number, wantPoints = true): Flight {
    const s = this.cast(p, self, target, horizon), n = s.length, P = s[n - 1], T = target ? s.findIndex((m) => m.b === target) : -1, points: V3[] = [], a: V3[] = s.map(() => [0, 0, 0]); let t = 0, frame: Body | null = target; if (!frame) { let best = 0; for (const m of s) if (m.b) { const g = m.m / Math.max(dist(m.x, P.x), 1e-9) ** 3; if (g > best) { best = g; frame = m.b; } } }
    const F = frame ? s.findIndex((m) => m.b === frame) : -1, f0: V3 = F >= 0 ? [...s[F].x] as V3 : [0, 0, 0], acc = () => { for (const v of a) v[0] = v[1] = v[2] = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const X = s[i], Y = s[j], dx = Y.x[0] - X.x[0], dy = Y.x[1] - X.x[1], dz = Y.x[2] - X.x[2], soft = (X.r + Y.r) * 0.5, r2 = Math.max(dx * dx + dy * dy + dz * dz, soft * soft), k = 1 / (r2 * Math.sqrt(r2)), gi = X.m * k, gj = Y.m * k; a[i][0] += gj * dx; a[i][1] += gj * dy; a[i][2] += gj * dz; a[j][0] -= gi * dx; a[j][1] -= gi * dy; a[j][2] -= gi * dz; } };
    let near: Flight['near'] = null, hit: Flight['hit'] = null, last = -1; acc();
    for (let step = 0; step < 6000 && t < horizon; step++) {
      let h = horizon / 60; for (let i = 0; i < n - 1; i++) { const X = s[i], d = Math.max(dist(X.x, P.x), X.r), vr = len(sub(X.v, P.v)); h = Math.min(h, 0.05 * Math.sqrt(d ** 3 / (X.m + P.m + 1e-12)), (0.10 * Math.max(d - X.r - P.r, 0.12 * (X.r + P.r))) / Math.max(vr, 1e-9)); if (X.b && T >= 0 && i !== T && X.m > 1e-4 * s[T].m) { const q = dist(X.x, s[T].x); h = Math.min(h, 0.1 * Math.sqrt(q ** 3 / (X.m + s[T].m))); } } h = Math.max(h, horizon * 1e-7);
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { s[i].v[k] += a[i][k] * h * 0.5; s[i].x[k] += s[i].v[k] * h; } acc(); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) s[i].v[k] += a[i][k] * h * 0.5; t += h;
      if (wantPoints && t - last > horizon / 400) { last = t; points.push(F >= 0 ? add(sub(P.x, s[F].x), f0) : ([...P.x] as V3)); }
      if (T >= 0) { const r = sub(P.x, s[T].x), d = len(r); if (!near || d < near.d) near = { d, r, u: sub(P.v, s[T].v), time: t }; else if (d > near.d * 3 && d > 8 * (s[T].r + P.r) && t > near.time * 1.05) break; }
      for (let i = 0; i < n - 1; i++) { const X = s[i], r = sub(P.x, X.x), d = len(r); if (d < X.r + P.r) { const u = sub(P.v, X.v), sp = len(u); hit = { body: X.b!, speed: sp, angle: (Math.acos(clamp(-dot(r, u) / (d * Math.max(sp, 1e-9)), -1, 1)) * 180) / Math.PI, time: t, at: r, u }; if (wantPoints) points.push(F >= 0 ? add(sub(P.x, s[F].x), f0) : ([...P.x] as V3)); break; } } if (hit) break;
    }
    return { points, frame, hit, near, time: t };
  }

  /**
   * Finds the launch velocity, at a given speed relative to the target, whose free flight ends where the person wants:
   * `edge` runs from 0, dead centre, to 1, the very rim, on the side given by `side`. If nothing that slow ever arrives,
   * the slowest throw that does is used instead.
   */
  solve(p: { pos: V3; vel: V3; mass: number; radius: number }, self: Body | null, target: Body, speed: number, edge: number, side: V3): { vel: V3; flight: Flight; speed: number } | null {
    const T = target, r = sub(T.pos, p.pos), d = len(r), sum = T.radius + p.radius, mu = G * this.app.nbody.gravity * (T.mass + p.mass), fall = Math.sqrt((2 * mu) / Math.max(d, sum)), far = this.transfer(p, self, T, Math.max(speed, 0.12 * fall));
    let v = far ? far.v : mul(norm(r), Math.max(speed, 0.12 * fall, 1e-4)), best: { vel: V3; flight: Flight; e: number } | null = null; const s = len(v);
    const horizon = far ? far.time * 1.15 : Math.max((d / s) * 2.4, 6 * Math.sqrt(sum ** 3 / Math.max(mu, 1e-9))), B = clamp(edge, 0, 0.97) * sum;
    let shift: V3 = [0, 0, 0]; for (let k = 0; k < 14; k++) {
      const f = this.predict({ ...p, vel: add(T.vel, v) }, self, T, horizon, false), h = f.hit && f.hit.body === T ? f.hit : null, u = h ? h.u : f.near?.u, x = h ? h.at : f.near?.r; if (!u || !x) break; const un = norm(u), got = mad(x, un, -dot(x, un)); let e2 = mad(side, un, -dot(side, un)); e2 = len(e2) > 1e-6 ? norm(e2) : perp(un);
      const err = sub(mul(e2, B), got), size = len(err); if (h && (!best || size < best.e)) best = { vel: add(T.vel, v), flight: f, e: size }; if (h && size < 0.015 * sum) break;
      // the pull of the target focuses the path: near the target the same turn of the aim moves the landing point less
      const gain = h ? len(u) / s : 1; if (far) { shift = mad(shift, err, h ? 0.9 * gain : 1); const w = far.aim(shift); if (!w) break; v = w; continue; } // the long way round: aim beside the target by what the last flight missed
      const tof = Math.max(f.hit?.time ?? f.near!.time, 1e-9), step = mul(err, (gain * (h ? 0.9 : 0.75)) / tof), m = len(step); v = mul(norm(add(v, m > 0.6 * s ? mul(step, (0.6 * s) / m) : step)), s);
    }
    if (!best) return null; best.flight = this.predict({ ...p, vel: best.vel }, self, T, horizon); return { ...best, speed: len(sub(best.vel, T.vel)) };
  }
  /** Both bodies circle something heavier: the launch that reaches the target's future place with the wanted speed, or the slowest that does. */
  private transfer(p: { pos: V3; vel: V3; mass: number }, self: Body | null, T: Body, speed: number): { v: V3; time: number; aim: (off: V3) => V3 | null } | null {
    const w = this.world, g = G * this.app.nbody.gravity; let C = w.hostOf(T); // from far away the way leads around whatever rules both places: from Mars to the Moon that is the Sun, not the Earth
    for (let up = C && w.hostOf(C); C && up && dist(p.pos, C.pos) > 0.7 * dist(C.pos, up.pos) * Math.cbrt(C.mass / (3 * up.mass)); up = w.hostOf(C)) C = up; if (!C || C === self) return null; const mu = G * this.app.nbody.gravity * C.mass, r1 = sub(p.pos, C.pos), r2 = sub(T.pos, C.pos), v2 = sub(T.vel, C.vel), d = dist(p.pos, T.pos), R1 = len(r1), R2 = len(r2); if (mu <= 0 || T.mass / (d * d) > (3 * C.mass) / (R1 * R1)) return null;
    // while the target is close compared with the size of the orbits, a straight aim is already right
    if (d < 0.02 * Math.min(R1, R2)) return null; const longest = 0.40 * 2 * Math.PI * Math.sqrt(((R1 + R2) / 2) ** 3 / mu), first = d / Math.max(140, speed * 3);
    const ahead = (b: Body, t: number): V3 | null => { const H = w.hostOf(b); if (!H || b === C) return [0, 0, 0]; const s = kepler(sub(b.pos, H.pos), sub(b.vel, H.vel), t, g * (H.mass + b.mass)), o = s && ahead(H, t); return o ? add(o, s!.r) : null; };
    const need = (t: number, long: boolean, off?: V3): V3 | null => { const at = ahead(T, t), v = at && lambert(r1, off ? add(at, off) : at, t, mu, long); return v ? sub(v, v2) : null; }, done = (v: V3, time: number, long: boolean) => ({ v, time, aim: (off: V3) => need(time, long, off) }); let least: ReturnType<typeof done> | null = null;
    for (const long of [false, true]) {
      let was = first, over = Infinity; for (let i = 0; i <= 44; i++) {
        const t = first * Math.pow(longest / first, i / 44), v = need(t, long); if (!v) continue; const s = len(v); if (!least || s < len(least.v) * 0.97) least = done(v, t, long);
        if (s <= speed && over > speed) { let lo = was, hi = t, out = v; for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2, x = need(m, long); if (x && len(x) <= speed) { hi = m; out = x; } else lo = m; } return done(out, hi, long); } was = t; over = s;
      }
    }
    return least;
  }

  /** The path as a line on screen, in the frame of the body it belongs to. */
  line(f: Flight, radius: number, drawnR: number, color: [number, number, number], width = 1.7, dash = 0.12): Line | null {
    const { scale, camPos } = this.app, o = this.world.origin; if (f.points.length < 2) return null; const near = f.frame ? [f.frame] : [], n = Math.min(f.points.length, 400), out = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const p = f.points[Math.floor((i * (f.points.length - 1)) / (n - 1))]; const x = scale.w < 1e-4 && f.frame && scale.drawn.get(f.frame) ? mad(scale.drawn.get(f.frame)!.x, sub(p, f.frame.pos), scale.drawn.get(f.frame)!.k) : scale.point(p, o, near, radius, drawnR); out.set([...sub(x, camPos), lerp(1, 0.55, i / n)], i * 4); }
    return { points: out, color: [...color, 1], width, dash };
  }
  /** A circle in space, as seen: brush outlines, rings, reach of a tool. */
  circle(c: V3, r: number, n: V3, color: [number, number, number], width = 1.5, dash = 0): Line { const a = perp(n), b = cross(norm(n), a), out = new Float32Array(97 * 4); for (let i = 0; i <= 96; i++) { const t = (i / 96) * 2 * Math.PI; out.set([...add(c, add(mul(a, Math.cos(t) * r), mul(b, Math.sin(t) * r))), 1], i * 4); } return { points: out, color: [...color, 1], width, dash }; }
  segment(a: V3, b: V3, color: [number, number, number], width = 1.6, dash = 0, steps = 24): Line { const out = new Float32Array((steps + 1) * 4); for (let i = 0; i <= steps; i++) out.set([...add(a, mul(sub(b, a), i / steps)), 1], i * 4); return { points: out, color: [...color, 1], width, dash }; }
}

const stumpC = (z: number) => (z > 1e-6 ? (1 - Math.cos(Math.sqrt(z))) / z : z < -1e-6 ? (Math.cosh(Math.sqrt(-z)) - 1) / -z : 0.5 - z / 24), stumpS = (z: number) => (z > 1e-6 ? (Math.sqrt(z) - Math.sin(Math.sqrt(z))) / Math.sqrt(z) ** 3 : z < -1e-6 ? (Math.sinh(Math.sqrt(-z)) - Math.sqrt(-z)) / Math.sqrt(-z) ** 3 : 1 / 6 - z / 120);
/** Where a body on a two-body orbit will be after a time t. Universal variables, so circles, ellipses and flybys are one case. */
export function kepler(r: V3, v: V3, t: number, mu: number): { r: V3; v: V3 } | null {
  const R = len(r), vr = dot(r, v) / R, al = 2 / R - dot(v, v) / mu, q = Math.sqrt(mu); let x = al > 1e-9 / R ? q * Math.abs(al) * t : (q * t) / R; if (al > 0) { const P = (2 * Math.PI) / (q * al ** 1.5); x = q * al * (t % P); t %= P; }
  for (let i = 0; i < 40; i++) { const z = al * x * x, c = stumpC(z), s = stumpS(z), F = ((R * vr) / q) * x * x * c + (1 - al * R) * x ** 3 * s + R * x - q * t, D = ((R * vr) / q) * x * (1 - z * s) + (1 - al * R) * x * x * c + R, h = F / D; x -= h; if (Math.abs(h) < 1e-9 * Math.max(1, Math.abs(x))) break; }
  const z = al * x * x, f = 1 - (x * x * stumpC(z)) / R, g = t - (x ** 3 * stumpS(z)) / q, r2 = add(mul(r, f), mul(v, g)), R2 = len(r2); if (!isFinite(R2)) return null; const fd = (q / (R * R2)) * (z * stumpS(z) - 1) * x, gd = 1 - (x * x * stumpC(z)) / R2; return { r: r2, v: add(mul(r, fd), mul(v, gd)) };
}
/** The departure velocity that leads from one place to another in a given time around a central mass (Lambert's problem). */
export function lambert(r1: V3, r2: V3, t: number, mu: number, long: boolean): V3 | null {
  const a = len(r1), b = len(r2), c = clamp(dot(r1, r2) / (a * b), -1, 1); let th = Math.acos(c); if (long) th = 2 * Math.PI - th; const A = Math.sin(th) * Math.sqrt((a * b) / Math.max(1 - c, 1e-12)); if (Math.abs(A) < 1e-9 * Math.sqrt(a * b)) return null; const q = Math.sqrt(mu), y = (z: number) => a + b + (A * (z * stumpS(z) - 1)) / Math.sqrt(stumpC(z));
  let lo = -4 * Math.PI * Math.PI * 30, hi = 4 * Math.PI * Math.PI * 0.999; for (let i = 0; i < 70; i++) { const z = (lo + hi) / 2, Y = y(z); if (Y < 0) { lo = z; continue; } const F = (Y / stumpC(z)) ** 1.5 * stumpS(z) + A * Math.sqrt(Y) - q * t; if (!isFinite(F) || F > 0) hi = z; else lo = z; } const Y = y((lo + hi) / 2); if (!(Y > 0)) return null;
  const f = 1 - Y / a, g = A * Math.sqrt(Y / mu); return mul(sub(r2, mul(r1, f)), 1 / g);
}
